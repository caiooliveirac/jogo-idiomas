// Serviço da conversa livre: `node /var/www/jogo/conversa/atual/conversa.mjs` (systemd jogo-conversa, 127.0.0.1:4181).
// Configuração por env (ver deploy/jogo-conversa.service): chaves em /etc/jogo-idiomas/conversa.env (nunca saem do servidor).
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import Anthropic from '@anthropic-ai/sdk'
import { join } from 'node:path'
import { FICHAS, PERCURSOS } from '../src/content/conversa/index.ts'
import { CURRICULOS } from '../src/content/curriculo/index.ts'
import { REGRAS_VERSAO } from '../src/core/conversa/prompt.ts'
import { criarApp } from './app.ts'
import { criarArmazem } from './armazem.ts'
import { criarModelo, resolverPensamento, type EsforcoModelo, type ModoPensamento } from './modelo.ts'
import { criarServicoStt } from './stt.ts'
import { charsTtsNoLog, criarServicoTts } from './tts.ts'
import { MODELO_TTS_CONVERSA, precosDoModeloCompat } from './voz-compat.ts'

const env = process.env
const DADOS = env.CONVERSA_DADOS ?? '/var/www/jogo/dados'
const LOG = join(DADOS, 'log')
mkdirSync(LOG, { recursive: true })

const modelo = env.CONVERSA_MODELO ?? 'claude-opus-5-5'
const raciocinio = env.CONVERSA_RACIOCINIO === 'on'
const esforco: EsforcoModelo = (['low', 'medium', 'high', 'xhigh', 'max'] as const).find(e => e === env.CONVERSA_ESFORCO) ?? 'low'
const pensamentoCfg: ModoPensamento | undefined = (['disabled', 'adaptive', 'between_tools', 'omitir'] as const).find(e => e === env.CONVERSA_PENSAMENTO)
const pensamento = resolverPensamento({ modelo, raciocinio, pensamento: pensamentoCfg })
const teto = Number(env.CONVERSA_TETO_USD_DIA ?? '3')
const precos = { ...precosDoModeloCompat(modelo), ...(env.CONVERSA_PRECOS ? JSON.parse(env.CONVERSA_PRECOS) : {}) }
const hoje = () => new Date().toISOString().slice(0, 10)

/** Gasto do dia lido do log: reiniciar o serviço (deploy) não zera o teto. */
function gastoNoLog(dia: string): number {
  try {
    return readFileSync(join(LOG, `${dia}.jsonl`), 'utf8').split('\n').reduce((s, l) => {
      try { return s + (Number(JSON.parse(l).custoUsd) || 0) } catch { return s }
    }, 0)
  } catch { return 0 }
}
const gasto = { dia: hoje(), usd: gastoNoLog(hoje()) }

const registrar = (linha: Record<string, unknown>) => {
  try { appendFileSync(join(LOG, `${hoje()}.jsonl`), JSON.stringify({ t: Date.now(), ...linha }) + '\n') } catch { /* log não derruba */ }
}

const apiKey = (env.CONVERSA_API_KEY ?? env.ANTHROPIC_API_KEY ?? '').trim()
const elevenKey = (env.ELEVENLABS_API_KEY ?? '').trim()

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
  mundo: { fichas: FICHAS, percursos: PERCURSOS, itens: Object.fromEntries(Object.entries(CURRICULOS).map(([l, c]) => [l, c.itens])) },
  agora: Date.now,
  info: {
    modelo,
    raciocinio,
    esforco,
    pensamento,
    regras: REGRAS_VERSAO,
    apiConfigurada: Boolean(apiKey),
    ttsConfigurado: Boolean(tts),
    ttsModelo: tts?.modelo ?? MODELO_TTS_CONVERSA,
    sttConfigurado: Boolean(stt),
    base: env.CONVERSA_BASE_URL ? 'compatível' : 'anthropic',
  },
  modelo: apiKey ? criarModelo({
    modelo, raciocinio, maxTokens: Number(env.CONVERSA_MAX_TOKENS ?? '1200'), precos, registrar,
    podeGastar: () => { if (gasto.dia !== hoje()) { gasto.dia = hoje(); gasto.usd = 0 } return gasto.usd < teto },
    gastou: usd => { gasto.usd += usd },
    formato: env.CONVERSA_FORMATO === 'texto' ? 'texto' : 'schema',
    esforco,
    pensamento: pensamentoCfg,
  }, new Anthropic({ apiKey, ...(env.CONVERSA_BASE_URL ? { baseURL: env.CONVERSA_BASE_URL } : {}) })) : async () => null,
  tts,
  stt,
  cookieSeguro: env.CONVERSA_COOKIE_INSEGURO !== '1',
  relogioTeste: env.CONVERSA_RELOGIO_TESTE === '1',
})

const porta = Number(env.CONVERSA_PORTA ?? '4181')
createServer((req, res) => { void app(req, res) }).listen(porta, '127.0.0.1', () => {
  console.log(`conversa livre em 127.0.0.1:${porta} · ${modelo} (effort=${esforco}, thinking=${pensamento}) · teto US$ ${teto}/dia · tts ${tts ? tts.modelo : 'desligado'} · stt ${stt ? stt.modelo : 'desligado'}`)
})
