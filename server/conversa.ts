import { tarefasDaCidade } from '../src/core/conversa/tarefa-estado.ts'
// Serviço da conversa livre: `node /var/www/jogo/conversa/atual/conversa.mjs` (systemd jogo-conversa, 127.0.0.1:4181).
// Configuração por env (ver deploy/jogo-conversa.service): chaves em /etc/jogo-idiomas/conversa.env (nunca saem do servidor).
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import Anthropic from '@anthropic-ai/sdk'
import { join } from 'node:path'
import { FICHAS, PERCURSOS } from '../src/content/conversa/index.ts'
import { world } from '../src/content/world.ts'
import { CANONICAL_KNOWLEDGE } from '../src/core/conhecimento.ts'
import { fichasDaCidade } from '../src/core/conversa/ficha-derivada.ts'
import { CURRICULOS } from '../src/content/curriculo/index.ts'
import { REGRAS_VERSAO } from '../src/core/conversa/prompt.ts'
import { criarVerificadorAccess } from './access.ts'
import { criarApp } from './app.ts'
import { criarArmazem } from './armazem.ts'
import {
  criarAssistenteModelo, criarControleOrcamento, criarModelo,
  ESFORCO_PADRAO_ASSISTENTE, ESFORCO_PADRAO_CONVERSA,
  gastoNoLog as gastoNoLogDir,
  resolverEsforco, resolverPensamento, resolverTetoUsd,
  TETO_PADRAO_ASSISTENTE_USD_DIA, TETO_PADRAO_CONVERSA_USD_DIA,
  type ConfigModelo, type EscopoOrcamento, type ModoPensamento,
} from './modelo.ts'
import { criarServicoStt } from './stt.ts'
import { charsTtsNoLog, criarServicoTts } from './tts.ts'
import { criarVoz } from './voz.ts'
import { MODELO_TTS_CONVERSA, precosDoModeloCompat } from './voz-compat.ts'

const env = process.env
const DADOS = env.CONVERSA_DADOS ?? '/var/www/jogo/dados'
const LOG = join(DADOS, 'log')
mkdirSync(LOG, { recursive: true })

const modelo = env.CONVERSA_MODELO ?? 'claude-opus-5-5'
const raciocinio = env.CONVERSA_RACIOCINIO === 'on'
const esforcoConversa = resolverEsforco(env.CONVERSA_ESFORCO, ESFORCO_PADRAO_CONVERSA)
const esforcoAssistente = resolverEsforco(env.ASSISTENTE_ESFORCO, ESFORCO_PADRAO_ASSISTENTE)
const pensamentoCfg: ModoPensamento | undefined = (['disabled', 'adaptive', 'between_tools', 'omitir'] as const).find(e => e === env.CONVERSA_PENSAMENTO)
const pensamento = resolverPensamento({ modelo, raciocinio, pensamento: pensamentoCfg })
const tetoConversa = resolverTetoUsd(env.CONVERSA_TETO_USD_DIA, TETO_PADRAO_CONVERSA_USD_DIA)
const tetoAssistente = resolverTetoUsd(env.ASSISTENTE_TETO_USD_DIA, TETO_PADRAO_ASSISTENTE_USD_DIA)
const precos = { ...precosDoModeloCompat(modelo), ...(env.CONVERSA_PRECOS ? JSON.parse(env.CONVERSA_PRECOS) : {}) }
const hoje = () => new Date().toISOString().slice(0, 10)

/** Gasto do dia lido do log separadamente por escopo: reiniciar o serviço (deploy) não zera o teto. */
const gastoNoLog = (dia: string, escopo: EscopoOrcamento): number => gastoNoLogDir(LOG, dia, escopo)
const diaInicial = hoje()
const gastoConversa = criarControleOrcamento({
  tetoUsdDia: tetoConversa,
  diaInicial,
  gastoInicial: gastoNoLog(diaInicial, 'conversa'),
  hoje,
})
const gastoAssistente = criarControleOrcamento({
  tetoUsdDia: tetoAssistente,
  diaInicial,
  gastoInicial: gastoNoLog(diaInicial, 'assistente'),
  hoje,
})

/** Caracteres de voz já gerados hoje, lidos do log: reiniciar o serviço (deploy) não zera o teto. */
function vozNoLog(dia: string): number {
  try {
    return readFileSync(join(LOG, `${dia}.jsonl`), 'utf8').split('\n').reduce((s, l) => {
      try { return s + (Number(JSON.parse(l).vozCaracteres) || 0) } catch { return s }
    }, 0)
  } catch { return 0 }
}

const registrar = (linha: Record<string, unknown>) => {
  try { appendFileSync(join(LOG, `${hoje()}.jsonl`), JSON.stringify({ t: Date.now(), ...linha }) + '\n') } catch { /* log não derruba */ }
}

// Identidade Cloudflare Access (opcional): sem ACCESS_TEAM_DOMAIN ou ACCESS_AUD, fica inativo e ignora o header.
const access = criarVerificadorAccess({
  teamDomain: env.ACCESS_TEAM_DOMAIN,
  aud: env.ACCESS_AUD,
  certsUrl: env.ACCESS_CERTS_URL,
  serviceTokens: env.ACCESS_SERVICE_TOKENS,
})
const apiKey = (env.CONVERSA_API_KEY ?? env.ANTHROPIC_API_KEY ?? '').trim()
const elevenKey = (env.ELEVENLABS_API_KEY ?? env.VOZ_API_KEY ?? '').trim()
const clienteAnthropic = apiKey ? new Anthropic({ apiKey, ...(env.CONVERSA_BASE_URL ? { baseURL: env.CONVERSA_BASE_URL } : {}) }) : null
const cfgBase = {
  modelo, raciocinio, maxTokens: Number(env.CONVERSA_MAX_TOKENS ?? '1200'), precos, registrar,
  formato: (env.CONVERSA_FORMATO === 'texto' ? 'texto' : 'schema') as 'schema' | 'texto',
  pensamento: pensamentoCfg,
}
const cfgModeloConversa: ConfigModelo = {
  ...cfgBase,
  podeGastar: () => gastoConversa.podeGastar(),
  gastou: usd => gastoConversa.gastou(usd),
  esforco: esforcoConversa,
}
const cfgModeloAssistente: ConfigModelo = {
  ...cfgBase,
  podeGastar: () => gastoAssistente.podeGastar(),
  gastou: usd => gastoAssistente.gastou(usd),
  esforco: esforcoAssistente,
}

const tts = elevenKey ? criarServicoTts({
  apiKey: elevenKey,
  modelo: env.CONVERSA_TTS_MODELO ?? MODELO_TTS_CONVERSA,
  formato: env.CONVERSA_TTS_FORMATO ?? 'mp3_44100_128',
  dirCache: join(DADOS, 'voz-cache'),
  dirAmostras: join(DADOS, 'voz-amostras'),
  maxCharsDia: Number(env.CONVERSA_TTS_MAX_CHARS_DIA ?? '100000'),
  charsIniciaisHoje: charsTtsNoLog(LOG, hoje()),
  registrar,
}) : undefined

const stt = elevenKey ? criarServicoStt({
  apiKey: elevenKey,
  modelo: env.CONVERSA_STT_MODELO ?? 'scribe_v1',
  registrar,
}) : undefined

const app = criarApp({
  armazem: criarArmazem(DADOS),
  access,
  // Registro único de quem conversa: fichas autorais mais as derivadas pelo motor (as mesmas que o jogo monta).
  mundo: {
    fichas: Object.fromEntries(Object.entries(world.cities).map(([id, c]) => [id, fichasDaCidade(c.content, FICHAS[id], CANONICAL_KNOWLEDGE.npcs)])),
    tarefas: Object.fromEntries(Object.entries(world.cities).map(([id, c]) => [id, tarefasDaCidade(c.content)])),
    percursos: PERCURSOS,
    itens: Object.fromEntries(Object.entries(CURRICULOS).map(([l, c]) => [l, c.itens])),
    pautas: Object.fromEntries(Object.entries(world.cities).flatMap(([id, c]) => (c.content.pautas?.length ? [[id, c.content.pautas]] : []))),
  },
  agora: Date.now,
  info: {
    modelo,
    raciocinio,
    esforco: esforcoConversa,
    esforcoAssistente,
    tetoUsdDia: tetoConversa,
    tetoAssistenteUsdDia: tetoAssistente,
    pensamento,
    regras: REGRAS_VERSAO,
    apiConfigurada: Boolean(apiKey),
    ttsConfigurado: Boolean(tts),
    ttsModelo: tts?.modelo ?? MODELO_TTS_CONVERSA,
    sttConfigurado: Boolean(stt),
    base: env.CONVERSA_BASE_URL ? 'compatível' : 'anthropic',
    accessAtivo: access.ativo(),
  },
  modelo: criarModelo(cfgModeloConversa, clienteAnthropic),
  assistenteModelo: clienteAnthropic ? criarAssistenteModelo(cfgModeloAssistente, clienteAnthropic) : async () => null,
  registrar,
  tts,
  stt,
  // Voz dos moradores (assistente / modo texto): ELEVENLABS_API_KEY no mesmo arquivo de ambiente.
  // Opcionais: VOZ_MODELO, VOZ_MODELO_RESERVA, VOZ_FORMATO, VOZ_TETO_CARACTERES_DIA, VOZ_BASE_URL. Sem chave, só texto.
  voz: criarVoz({
    chave: elevenKey || undefined,
    modelo: env.VOZ_MODELO ?? 'eleven_v4_turbo', reserva: env.VOZ_MODELO_RESERVA ?? 'eleven_v4', formato: env.VOZ_FORMATO ?? 'mp3_44100_64',
    ...(env.VOZ_BASE_URL ? { base: env.VOZ_BASE_URL } : {}),
    dir: join(DADOS, 'voz'), tetoCaracteresDia: Number(env.VOZ_TETO_CARACTERES_DIA ?? '20000'), caracteresHoje: vozNoLog(hoje()),
    agora: Date.now, registrar,
  }),
  cookieSeguro: env.CONVERSA_COOKIE_INSEGURO !== '1',
  relogioTeste: env.CONVERSA_RELOGIO_TESTE === '1',
})

const porta = Number(env.CONVERSA_PORTA ?? '4181')
createServer((req, res) => { void app(req, res) }).listen(porta, '127.0.0.1', () => {
  console.log(`conversa livre em 127.0.0.1:${porta} · ${modelo} (effort=${esforcoConversa}, assistente=${esforcoAssistente}, thinking=${pensamento}) · teto US$ ${tetoConversa}/dia (assistente US$ ${tetoAssistente}/dia) · tts ${tts ? tts.modelo : 'desligado'} · stt ${stt ? stt.modelo : 'desligado'}`)
})
