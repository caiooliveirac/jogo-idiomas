// API do assistente, voz TTS, memória persistente por conta e fila offline idempotente (#721).
// Cobre: 401 sem sessão, tradutor (auto/manual/simplificar), todas as 6 ações + naturalidade, "parecido" sem
// histórico vs histórico real, TTS com cache e degradação 503, honestidade pedagógica em ajudasDoTurno,
// modelo LLM com teto diário e fallback local, idempotência em retry/sync, isolamento entre duas contas,
// persistência após reinício nos recortes (zh A1, zh A2, de A1) e cliente criarConta (offline + vincular).
import type Anthropic from '@anthropic-ai/sdk'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { FICHAS } from '../src/content/conversa/index.ts'
import type { EventoAjuda, TurnoElegivel } from '../src/core/conversa/memoria-ajudas.ts'
import { PRECO_HAIKU_55 } from '../src/core/conversa/resposta.ts'
import { criarConta } from '../src/ui/conta.ts'
import { criarApp, type DepsApp } from './app.ts'
import { criarArmazem } from './armazem.ts'
import { criarAssistenteModelo } from './modelo.ts'
import { MUNDO } from './teste-api.ts'
import { criarVoz, type ConfigVoz } from './voz.ts'
import { VOZ_POR_MORADOR } from './vozes.ts'

const T0 = Date.UTC(2026, 11, 8, 12)
const MP3 = Buffer.from('ID3-assistente-audio-teste')

const abertos: Server[] = []
const pastas: string[] = []
afterEach(() => {
  for (const s of abertos.splice(0)) s.close()
  for (const p of pastas.splice(0)) rmSync(p, { recursive: true, force: true })
})

const pasta = () => {
  const p = mkdtempSync(join(tmpdir(), 'jogo-assistente-'))
  pastas.push(p)
  return p
}

async function subir(opts: { dir?: string; extra?: Partial<DepsApp> } = {}) {
  let t = T0
  const armazem = opts.dir
    ? criarArmazem(opts.dir, { agora: () => t })
    : criarArmazem('/tmp/nao-usado', { memoria: true, agora: () => t })
  const srv = createServer(criarApp({
    armazem,
    modelo: async () => null,
    mundo: MUNDO,
    agora: () => (t += 1000),
    info: {},
    cookieSeguro: false,
    ...(opts.extra ?? {}),
  }))
  abertos.push(srv)
  await new Promise<void>(r => srv.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}/jogo/api`
  const novoAparelho = (baseDinamica?: () => string) => {
    let cookie = ''
    const raw = async (metodo: string, rota: string, corpo?: unknown) => {
      const r = await fetch((baseDinamica ? baseDinamica() : base) + rota, {
        method: metodo,
        headers: { 'content-type': 'application/json', cookie },
        body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
      })
      const sc = r.headers.get('set-cookie')
      if (sc) cookie = sc.split(';')[0]
      return r
    }
    const json = async (metodo: string, rota: string, corpo?: unknown) => {
      const r = await raw(metodo, rota, corpo)
      return { status: r.status, corpo: await r.json().catch(() => null) as Record<string, any>, headers: r.headers }
    }
    return { raw, json, cookie: () => cookie }
  }
  return { base, armazem, novoAparelho, parar: () => new Promise<void>(r => srv.close(() => r())) }
}

function eleven(responder: (corpo: { text: string; model_id: string }) => { status: number; json?: unknown } = () => ({ status: 200 })) {
  const pedidos: { url: string; corpo: { text: string; model_id: string; language_code: string } }[] = []
  const f = (async (url: string, init: RequestInit) => {
    const corpo = JSON.parse(String(init.body))
    pedidos.push({ url: String(url), corpo })
    const r = responder(corpo)
    return r.status === 200
      ? new Response(MP3, { status: 200, headers: { 'content-type': 'audio/mpeg' } })
      : new Response(JSON.stringify(r.json ?? {}), { status: r.status, headers: { 'content-type': 'application/json' } })
  }) as unknown as typeof fetch
  return { f, pedidos }
}

const cfgVoz = (extra: Partial<ConfigVoz> = {}): ConfigVoz => ({
  chave: 'k-teste',
  modelo: 'eleven_v4_turbo',
  reserva: 'eleven_v4',
  formato: 'mp3_44100_64',
  dir: '/tmp/nao-usado',
  tetoCaracteresDia: 500,
  agora: () => T0,
  registrar: () => undefined,
  memoria: true,
  ...extra,
})

const evento = (id: string, extra: Partial<EventoAjuda> = {}): EventoAjuda => ({
  id,
  t: T0 + 1000,
  lang: 'zh',
  nivel: 'A1',
  funcao: 'ideias',
  subacao: 'escolher_ideia',
  classe: 'consulta_intencao',
  desfecho: 'consultou',
  conversa: 'conv-1',
  turno: 't-zh-a1-1',
  cidade: 'xian',
  npc: 'xiaoyun',
  falaMotivadora: '你喜欢鼓楼的夜景吗？',
  trechoOuIntencao: 'pedir para ver o ponto da foto',
  ...extra,
})

const turnoEl = (turno: string, extra: Partial<TurnoElegivel> = {}): TurnoElegivel => ({
  turno,
  conversa: 'conv-1',
  t: T0 + 1000,
  lang: 'zh',
  nivel: 'A1',
  cidade: 'xian',
  npc: 'xiaoyun',
  ...extra,
})

describe('API do assistente: autenticação, tradutor, 6 ações e naturalidade', () => {
  it('exige sessão autenticada (401) em todas as novas rotas', async () => {
    const s = await subir()
    const anon = s.novoAparelho()
    expect((await anon.json('POST', '/conversa/assistente', { tipo: 'ideias', cidade: 'xian', npc: 'xiaoyun' })).status).toBe(401)
    expect((await anon.json('POST', '/conversa/assistente/voz', { cidade: 'xian', npc: 'xiaoyun', texto: '你好' })).status).toBe(401)
    expect((await anon.json('POST', '/conta/ajudas', { eventos: [], turnosElegiveis: [] })).status).toBe(401)
    expect((await anon.json('GET', '/conta/ajudas')).status).toBe(401)
  })

  it('traduz com detecção automática, seleção manual de idioma e simplificação em Xi’an (zh)', async () => {
    const s = await subir()
    const ap = s.novoAparelho()
    await ap.json('POST', '/conta', { aparelho: 'celular' })

    const auto = await ap.json('POST', '/conversa/assistente', {
      tipo: 'traduzir', cidade: 'xian', npc: 'xiaoyun', nivel: 'A2',
      origemIdioma: 'auto', rascunho: 'Eu também gosto de tirar fotos da Torre do Tambor à noite',
    })
    expect(auto.status).toBe(200)
    expect(auto.corpo.resultado).toMatchObject({
      acao: 'traduzir', langAlvo: 'zh', idiomaOrigemDetectado: 'pt', idiomaOrigemEfetivo: 'pt', origemManual: false,
      textoOriginal: 'Eu também gosto de tirar fotos da Torre do Tambor à noite',
      simplificado: false,
    })
    expect(auto.corpo.resultado.fala.orig).toMatch(/[\u4e00-\u9fff]/)
    expect(auto.corpo.resultado.fala.rom).toMatch(/[āáǎàēéěèīíǐìōóǒòūúǔù]/)
    expect(auto.corpo.resultado.apoioEscrita.rotuloRomanizacao).toBe('pinyin tonal')

    const manual = await ap.json('POST', '/conversa/assistente', {
      tipo: 'traduzir', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1',
      origemIdioma: 'en', rascunho: 'I want to take photos there',
    })
    expect(manual.status).toBe(200)
    expect(manual.corpo.resultado.idiomaOrigemEfetivo).toBe('en')
    expect(manual.corpo.resultado.origemManual).toBe(true)
    expect(manual.corpo.resultado.textoOriginal).toBe('I want to take photos there')

    const simp = await ap.json('POST', '/conversa/assistente', {
      tipo: 'simplificar', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1',
      rascunho: 'Eu também gosto de tirar fotos da Torre do Tambor à noite',
    })
    expect(simp.status).toBe(200)
    expect(simp.corpo.resultado.acao).toBe('traduzir')
    expect(simp.corpo.resultado.simplificado).toBe(true)
    expect(simp.corpo.resultado.fala.orig.length).toBeLessThanOrEqual(auto.corpo.resultado.fala.orig.length)

    const composta = await ap.json('POST', '/conversa/assistente', {
      tipo: 'simplificar', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1',
      rascunho: 'Eu também gosto de tirar fotos da Torre do Tambor à noite, pode me mostrar o ponto',
    })
    expect(composta.corpo.resultado.fala.orig).toContain('鼓楼')
    expect(composta.corpo.resultado.fala.orig).toContain('晚上')
    expect(composta.corpo.resultado.fala.pt).toContain('Pode me levar')
    const desconhecida = await ap.json('POST', '/conversa/assistente', {
      tipo: 'traduzir', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1',
      rascunho: 'Não gosto de tirar fotos quando estou com pressa',
    })
    expect(desconhecida.corpo.resultado.fala.orig).toBe('')
    expect(desconhecida.corpo.resultado.textoOriginal).toBe('Não gosto de tirar fotos quando estou com pressa')

    // Também aceita o contrato direto de PedidoAssistente (`acao` + `texto` + `simplificar: true`)
    const simpContrato = await ap.json('POST', '/conversa/assistente', {
      acao: 'traduzir', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1',
      simplificar: true, texto: 'Eu também gosto de tirar fotos da Torre do Tambor à noite',
    })
    expect(simpContrato.status).toBe(200)
    expect(simpContrato.corpo.resultado.simplificado).toBe(true)

    // Validação de entrada
    expect((await ap.json('POST', '/conversa/assistente', { tipo: 'invalida', cidade: 'xian', npc: 'xiaoyun' })).status).toBe(400)
    expect((await ap.json('POST', '/conversa/assistente', { tipo: 'traduzir', cidade: 'xian', npc: 'xiaoyun', rascunho: '' })).status).toBe(400)
    expect((await ap.json('POST', '/conversa/assistente', { tipo: 'ideias', cidade: 'xian', npc: 'ninguem' })).status).toBe(404)
  })

  it('atende todas as 6 ações e naturalidade sem avançar o turno no ensaio', async () => {
    const s = await subir()
    const ap = s.novoAparelho()
    await ap.json('POST', '/conta', { aparelho: 'celular' })
    await ap.json('POST', '/conversa/turno', {
      turno: 't-open-0001', cidade: 'xian', npc: 'xiaoyun', entrada: '', nivel: 'A1', hora: 20, tJogo: 1, dinheiro: 300,
    })

    // 1. O que ela quis dizer?
    const ent = await ap.json('POST', '/conversa/assistente', {
      tipo: 'entender', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1',
      ultimaFala: { orig: '你看我晚上拍的鼓楼照片！好看吧？', rom: 'Nǐ kàn wǒ wǎnshang pāi de Gǔlóu zhàopiàn! Hǎokàn ba?', pt: 'Olha a foto da Torre do Tambor que tirei à noite! Bonita, né?' },
    })
    expect(ent.status).toBe(200)
    expect(ent.corpo.resultado.acao).toBe('entender')
    expect(ent.corpo.resultado.tipoIntencao).toBe('ambiguo')
    expect(ent.corpo.resultado.intencaoPt).toContain('Xiǎo Yún')
    expect(ent.corpo.resultado.leiturasPlausiveis.length).toBeGreaterThanOrEqual(2)

    // 2. Me dá uma ideia
    const id = await ap.json('POST', '/conversa/assistente', {
      tipo: 'ideias', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1',
      ultimaFala: { orig: '你看我晚上拍的鼓楼照片！', rom: '', pt: 'Olha minha foto da Torre do Tambor!' },
    })
    expect(id.status).toBe(200)
    expect(id.corpo.resultado.acao).toBe('ideias')
    expect(id.corpo.resultado.ideias).toHaveLength(3)
    expect(id.corpo.resultado.conviteAutoralPt).toBeTruthy()

    // 3. Só me falta uma palavra (lacuna marcada e inserção só no trecho escolhido)
    const fp = await ap.json('POST', '/conversa/assistente', {
      tipo: 'falta_palavra', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1',
      rascunho: '我也喜欢 [tirar fotos]',
    })
    expect(fp.status).toBe(200)
    expect(fp.corpo.resultado.acao).toBe('falta_palavra')
    expect(fp.corpo.resultado.alvo.consulta).toBe('tirar fotos')
    expect(fp.corpo.resultado.sugestoes[0].fala).toMatchObject({ orig: '拍照', rom: 'pāizhào' })
    expect(fp.corpo.resultado.sugestoes[0].previa).toMatchObject({ texto: '我也喜欢 拍照', cursor: 7 })

    // 4. Me dá só o começo (devolve os 3 degraus progressivos: abertura, pista extra e frase inteira)
    const com = await ap.json('POST', '/conversa/assistente', {
      tipo: 'comeco', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1', intencao: 'ir ver o ponto da foto',
    })
    expect(com.status).toBe(200)
    expect(com.corpo.resultado.acao).toBe('comeco')
    expect(com.corpo.resultado.comeco.orig).toBe('我们一起…')
    expect(com.corpo.resultado.pistaExtra.orig).toBeTruthy()
    expect(com.corpo.resultado.fraseInteira.orig).toBeTruthy()

    // 5. Já sei dizer algo parecido? (histórico vazio vs real testado abaixo)
    // 6. Quero ensaiar antes de falar — privado, nunca avança turno nem altera contagem da relação
    const antesTurnos = (await ap.json('GET', '/conta/partida')).corpo.partida.relacoes['xian:xiaoyun'].turnos
    const ens = await ap.json('POST', '/conversa/assistente', {
      tipo: 'ensaiar', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1',
      rascunho: '我也喜欢拍照！', microfoneDisponivel: false,
    })
    expect(ens.status).toBe(200)
    expect(ens.corpo.resultado.acao).toBe('ensaiar')
    expect(ens.corpo.resultado.estado.privado).toBe(true)
    expect(ens.corpo.resultado.estado.fala.orig).toBe('我也喜欢拍照！')
    expect(ens.corpo.resultado.estado.microfoneDisponivel).toBe(false)
    expect(ens.corpo.resultado.estado.avisoMicrofonePt).toBeTruthy()
    const depoisTurnos = (await ap.json('GET', '/conta/partida')).corpo.partida.relacoes['xian:xiaoyun'].turnos
    expect(depoisTurnos).toBe(antesTurnos)

    // 7. Soa natural para falar com ela?
    const nat = await ap.json('POST', '/conversa/assistente', {
      tipo: 'naturalidade', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1',
      rascunho: '我也喜欢拍照', tom: 'mais-educado',
    })
    expect(nat.status).toBe(200)
    expect(nat.corpo.resultado.acao).toBe('naturalidade')
    expect(['natural', 'compreensivel', 'ajustar']).toContain(nat.corpo.resultado.veredito)
    expect(nat.corpo.resultado.versaoRecomendada.orig).toBeTruthy()
    expect(nat.corpo.resultado.alternativasTom).toHaveLength(3)
    expect(nat.corpo.resultado.alternativasTom.map((a: { tom: string }) => a.tom)).toEqual(['casual', 'educado', 'direto'])
  })

  it('parecido: informa ausência sem inventar quando histórico está vazio e usa memória real quando há registro', async () => {
    const s = await subir()
    const contaA = s.novoAparelho()
    const contaB = s.novoAparelho()
    await contaA.json('POST', '/conta', { aparelho: 'mac' })
    await contaB.json('POST', '/conta', { aparelho: 'outro' })

    // Conta A ainda sem histórico nenhum em zh -> NUNCA inventa lembrança
    const vazio = await contaA.json('POST', '/conversa/assistente', {
      tipo: 'parecido', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1', intencao: 'perguntar o caminho até a foto',
    })
    expect(vazio.status).toBe(200)
    expect(vazio.corpo.resultado.encontrou).toBe(false)
    expect(vazio.corpo.resultado.melhor).toBeNull()
    expect(vazio.corpo.resultado.memorias).toEqual([])
    expect(vazio.corpo.resultado.explicacaoPt).toBeTruthy()
    expect(vazio.corpo.resultado.aprenderNova.disponivel).toBe(true)
    expect(vazio.corpo.resultado.aprenderNova.sugestaoNova.orig).toBeTruthy()

    // Conta A vive uma conversa real com Lǎo Mǎ
    await contaA.json('POST', '/conversa/turno', {
      turno: 't-laoma-001', cidade: 'xian', npc: 'laoma', entrada: '', nivel: 'A1', hora: 12, tJogo: 1, dinheiro: 300,
    })
    await contaA.json('POST', '/conversa/turno', {
      turno: 't-laoma-002', cidade: 'xian', npc: 'laoma', entrada: '请问，去车站怎么走？', nivel: 'A1', hora: 12, tJogo: 2, dinheiro: 300,
    })

    const real = await contaA.json('POST', '/conversa/assistente', {
      tipo: 'parecido', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1', intencao: 'perguntar o caminho até o ponto da foto',
    })
    expect(real.status).toBe(200)
    expect(real.corpo.resultado.encontrou).toBe(true)
    expect(real.corpo.resultado.melhor.trechoOriginal).toContain('怎么走')
    expect(real.corpo.resultado.melhor.npc).toBe('laoma')
    expect(real.corpo.resultado.melhor.npcNome).toBe(FICHAS.xian.laoma.nome)
    expect(real.corpo.resultado.melhor.adaptacao.orig).toBeTruthy()

    // Conta B continua com histórico vazio e NUNCA enxerga a lembrança da Conta A
    const isolada = await contaB.json('POST', '/conversa/assistente', {
      tipo: 'parecido', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1', intencao: 'perguntar o caminho até o ponto da foto',
    })
    expect(isolada.status).toBe(200)
    expect(isolada.corpo.resultado.encontrou).toBe(false)
    expect(isolada.corpo.resultado.melhor).toBeNull()

    // Conta B salva um item real no vocabulário (c.vocab) -> parecido encontra via vocab da própria conta
    await contaB.json('PUT', '/conta/vocab', {
      vocab: {
        v: 1,
        entries: {
          'zh:拍照': {
            key: 'zh:拍照', lang: 'zh', termo: '拍照', pt: 'tirar fotos',
            encontros: [{ t: T0, contexto: 'Torre do Tambor à noite', fonte: 'dialogo' }],
            saved: true, heard: 1, understood: 1, said: 0, reconhecimentos: 1, recuperacoes: 0, erros: 0,
            intervaloDias: 1, ease: 2, due: T0, ultimo: T0,
          },
        },
      },
    })
    const viaVocab = await contaB.json('POST', '/conversa/assistente', {
      tipo: 'parecido', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1', intencao: 'tirar fotos',
    })
    expect(viaVocab.status).toBe(200)
    expect(viaVocab.corpo.resultado.encontrou).toBe(true)
    expect(viaVocab.corpo.resultado.melhor).toMatchObject({ fonte: 'vocab', trechoOriginal: '拍照' })
  })

  it('bloqueia alucinação do modelo em parecido quando a conta não tem lembranças reais', async () => {
    const clienteAlucinado = {
      messages: {
        create: async () => ({
          model: 'claude-haiku-5-5',
          stop_reason: 'end_turn',
          content: [{
            type: 'text',
            text: JSON.stringify({
              refIdEscolhido: 'id-inventado',
              explicacaoPt: 'Você falou isso ontem',
              adaptacao: { orig: '去那儿怎么走？', rom: 'Qù nàr zěnme zǒu?', pt: 'Como chegar lá?' },
              comoAdaptarPt: 'Troque o lugar pelo ponto da foto.',
              sugestaoNova: { orig: '请问，去那儿怎么走？', rom: 'Qǐngwèn, qù nàr zěnme zǒu?', pt: 'Com licença, como chego lá?' },
              notaNovaPt: 'Expressão nova para perguntar o caminho.',
            }),
          }],
          usage: { input_tokens: 50, output_tokens: 40, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
        }),
      },
    } as unknown as Anthropic
    const assistenteModelo = criarAssistenteModelo({
      modelo: 'claude-haiku-5-5', raciocinio: false, maxTokens: 900, precos: PRECO_HAIKU_55,
      registrar: () => undefined, podeGastar: () => true, gastou: () => undefined,
    }, clienteAlucinado)
    const s = await subir({ extra: { assistenteModelo } })
    const ap = s.novoAparelho()
    await ap.json('POST', '/conta', {})
    const r = await ap.json('POST', '/conversa/assistente', {
      tipo: 'parecido', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1', intencao: 'perguntar o caminho',
    })
    expect(r.status).toBe(200)
    expect(r.corpo.resultado.encontrou).toBe(false)
    expect(r.corpo.resultado.melhor).toBeNull()
    expect(r.corpo.resultado.memorias).toEqual([])
    expect(r.corpo.resultado.aprenderNova.disponivel).toBe(true)
  })

  it('usa assistenteModelo respeitando teto diário, log JSONL, rate-limit e fallback limpo para local', async () => {
    const linhas: Record<string, unknown>[] = []
    let podeGastar = true
    let gastoUsd = 0
    const cliente = {
      messages: {
        create: async () => ({
          model: 'claude-haiku-5-5',
          stop_reason: 'end_turn',
          content: [{
            type: 'text',
            text: JSON.stringify({
              fala: { orig: '请问，你可以带我去拍鼓楼吗？', rom: 'Qǐngwèn, nǐ kěyǐ dài wǒ qù pāi Gǔlóu ma?', pt: 'Com licença, você pode me levar para fotografar a Torre do Tambor?' },
              notas: ['Usa 请问 para começar com educação.'],
            }),
          }],
          usage: { input_tokens: 120, output_tokens: 60, cache_creation_input_tokens: 0, cache_read_input_tokens: 500 },
        }),
      },
    } as unknown as Anthropic

    const assistenteModelo = criarAssistenteModelo({
      modelo: 'claude-haiku-5-5', raciocinio: false, maxTokens: 900, precos: PRECO_HAIKU_55,
      registrar: l => { linhas.push(l) },
      podeGastar: () => podeGastar,
      gastou: u => { gastoUsd += u },
    }, cliente)

    const s = await subir({ extra: { assistenteModelo, assistentePorMinuto: 3 } })
    const ap = s.novoAparelho()
    await ap.json('POST', '/conta', { aparelho: 'mac' })

    // 1. Dentro do teto: responde via API e registra custo
    const rApi = await ap.json('POST', '/conversa/assistente', {
      tipo: 'traduzir', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1', rascunho: 'pode me levar na torre?',
    })
    expect(rApi.status).toBe(200)
    expect(rApi.corpo.metricas.origem).toBe('api')
    expect(rApi.corpo.resultado.fala.orig).toBe('请问，你可以带我去拍鼓楼吗？')
    expect(gastoUsd).toBeGreaterThan(0)
    expect(linhas.some(l => l.assistente === 'traduzir' && l.ok === true)).toBe(true)

    // 2. Teto diário atingido: cai limpo para local sem erro
    podeGastar = false
    const rLocal = await ap.json('POST', '/conversa/assistente', {
      tipo: 'traduzir', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1', rascunho: 'pode me levar na torre?',
    })
    expect(rLocal.status).toBe(200)
    expect(rLocal.corpo.metricas.origem).toBe('local')
    expect(linhas.some(l => l.erro === 'teto-diario')).toBe(true)

    // 3. Rate-limit por conta (3/min -> 4ª chamada retorna 429)
    await ap.json('POST', '/conversa/assistente', { tipo: 'ideias', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1' })
    const r429 = await ap.json('POST', '/conversa/assistente', { tipo: 'ideias', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1' })
    expect(r429.status).toBe(429)
  })
})

describe('API TTS do assistente: cache, validação e degradação 503', () => {
  it('sintetiza fala curta com voz do morador, reaproveita cache e valida limite de 220 chars', async () => {
    const e = eleven()
    const s = await subir({ extra: { voz: criarVoz(cfgVoz({ fetch: e.f })) } })
    const ap = s.novoAparelho()
    await ap.json('POST', '/conta', { aparelho: 'celular' })

    const r1 = await ap.raw('POST', '/conversa/assistente/voz', {
      cidade: 'xian', npc: 'xiaoyun', texto: '我也喜欢拍照！', finalidade: 'ensaio',
    })
    expect(r1.status).toBe(200)
    expect(r1.headers.get('content-type')).toBe('audio/mpeg')
    expect(r1.headers.get('x-voz-origem')).toBe('api')
    expect(Buffer.from(await r1.arrayBuffer()).equals(MP3)).toBe(true)
    expect(e.pedidos).toHaveLength(1)
    expect(e.pedidos[0].url).toContain(VOZ_POR_MORADOR.xian.xiaoyun.id)
    expect(e.pedidos[0].corpo.language_code).toBe('zh')

    // Segunda chamada idêntica sai do cache sem chamar ElevenLabs
    const r2 = await ap.raw('POST', '/conversa/assistente/voz', {
      cidade: 'xian', npc: 'xiaoyun', texto: '我也喜欢拍照！', finalidade: 'ensaio',
    })
    expect(r2.status).toBe(200)
    expect(r2.headers.get('x-voz-origem')).toBe('cache')
    expect(e.pedidos).toHaveLength(1)

    // Limites de validação: texto vazio e texto acima de 220 caracteres
    expect((await ap.json('POST', '/conversa/assistente/voz', { cidade: 'xian', npc: 'xiaoyun', texto: '   ' })).status).toBe(400)
    expect((await ap.json('POST', '/conversa/assistente/voz', { cidade: 'xian', npc: 'xiaoyun', texto: 'a'.repeat(221) })).status).toBe(400)
  })

  it('degrada limpo com 503 sem chave, sem crédito ou acima do teto diário', async () => {
    // Sem voz configurada -> 503
    const sDesligada = await subir()
    const a1 = sDesligada.novoAparelho()
    await a1.json('POST', '/conta', {})
    const rDes = await a1.json('POST', '/conversa/assistente/voz', { cidade: 'xian', npc: 'xiaoyun', texto: '你好' })
    expect(rDes.status).toBe(503)
    expect(rDes.corpo.erro).toBe('voz-desligada')

    // Acima do teto diário -> 503 voz-teto
    const eTeto = eleven()
    const sTeto = await subir({ extra: { voz: criarVoz(cfgVoz({ fetch: eTeto.f, tetoCaracteresDia: 4 })) } })
    const a2 = sTeto.novoAparelho()
    await a2.json('POST', '/conta', {})
    const rTeto = await a2.json('POST', '/conversa/assistente/voz', { cidade: 'xian', npc: 'xiaoyun', texto: '我也喜欢拍照！' })
    expect(rTeto.status).toBe(503)
    expect(rTeto.corpo.erro).toBe('voz-teto')

    // Sem crédito -> 503 voz-sem-credito
    const eCred = eleven(() => ({ status: 401, json: { detail: { status: 'quota_exceeded' } } }))
    const sCred = await subir({ extra: { voz: criarVoz(cfgVoz({ fetch: eCred.f })) } })
    const a3 = sCred.novoAparelho()
    await a3.json('POST', '/conta', {})
    const rCred = await a3.json('POST', '/conversa/assistente/voz', { cidade: 'xian', npc: 'xiaoyun', texto: '你好' })
    expect(rCred.status).toBe(503)
    expect(rCred.corpo.erro).toBe('voz-sem-credito')
  })
})

describe('Honestidade pedagógica (ajudasDoTurno em /conversa/turno)', () => {
  it('frase traduzida enviada no turno fica como assistida (nunca domínio autônomo); consulta de ideias preserva autonomia', async () => {
    const s = await subir()
    const ap = s.novoAparelho()
    await ap.json('POST', '/conta', {})
    await ap.json('POST', '/conversa/turno', {
      turno: 't-de-0001', cidade: 'freiburg', npc: 'nico', entrada: '', nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 500,
    })

    // Com tradutor: "Ohne Milch" não conta como recuperação autônoma
    const comTrad = await ap.json('POST', '/conversa/turno', {
      turno: 't-de-0002', cidade: 'freiburg', npc: 'nico', entrada: 'Ohne Milch, bitte', nivel: 'A1', hora: 10, tJogo: 2, dinheiro: 500,
      ajudasDoTurno: { exposicoes: [{ funcao: 'traduzir', texto: 'Ohne Milch, bitte' }] },
    })
    const evOhne = comTrad.corpo.resultado.evidencias.find((e: { item: string; iniciativa: string }) => e.item === 'de.gram.preposicao-ohne-acusativo' && e.iniciativa === 'jogador')
    expect(evOhne).toMatchObject({ modo: 'assistida', nivel: 'entendido', apoios: ['tradutor'] })

    // Apenas consulta de intenção ('ideias'): formulação própria segue autônoma
    const soIdeia = await ap.json('POST', '/conversa/turno', {
      turno: 't-de-0003', cidade: 'freiburg', npc: 'nico', entrada: 'Eine Brezel, bitte', nivel: 'A1', hora: 10, tJogo: 3, dinheiro: 500,
      ajudasDoTurno: { exposicoes: [], intencoesConsultadas: ['ideias'] },
    })
    const evBrezel = soIdeia.corpo.resultado.evidencias.find((e: { item: string; iniciativa: string }) => e.item === 'de.lex.Brezel' && e.iniciativa === 'jogador')
    expect(evBrezel).toMatchObject({ modo: 'autonoma', nivel: 'recuperado' })
  })
})

describe('Persistência de ajudas: idempotência, isolamento entre contas e recortes após reinício', () => {
  it('persiste em disco nos recortes (zh A1, zh A2, de A1), é idempotente em reenvio e isola estritamente duas contas', async () => {
    const dir = pasta()
    let s = await subir({ dir })
    const contaA = s.novoAparelho(() => s.base)
    const contaB = s.novoAparelho(() => s.base)
    await contaA.json('POST', '/conta', { aparelho: 'mac' })
    await contaB.json('POST', '/conta', { aparelho: 'outro' })

    const lote = {
      eventos: [
        // Recorte zh A1: abertura de painel + falha + 2 ajudas distintas no MESMO turno t-zh-a1-1
        evento('ev-zh-a1-painel', { lang: 'zh', nivel: 'A1', funcao: 'ideias', subacao: 'abrir_painel', classe: 'abertura_painel', desfecho: 'consultou', turno: 't-zh-a1-1' }),
        evento('ev-zh-a1-falha', { lang: 'zh', nivel: 'A1', funcao: 'traduzir', subacao: 'traduzir_auto', classe: 'falha', desfecho: 'falhou', turno: 't-zh-a1-1' }),
        evento('ev-zh-a1-ideia', { lang: 'zh', nivel: 'A1', funcao: 'ideias', subacao: 'escolher_ideia', classe: 'consulta_intencao', desfecho: 'inseriu', turno: 't-zh-a1-1' }),
        evento('ev-zh-a1-palavra', { lang: 'zh', nivel: 'A1', funcao: 'falta_palavra', subacao: 'inserir_palavra', classe: 'exposicao_forma', desfecho: 'enviou', pistaRevelada: '拍照', turno: 't-zh-a1-1' }),
        // Recorte zh A2: tradutor + dois ensaios deliberados distintos
        evento('ev-zh-a2-trad', { lang: 'zh', nivel: 'A2', funcao: 'traduzir', subacao: 'traduzir_manual', classe: 'exposicao_forma', desfecho: 'enviou', turno: 't-zh-a2-1' }),
        evento('ev-zh-a2-ens1', { lang: 'zh', nivel: 'A2', funcao: 'ensaiar', subacao: 'ensaio_ouvir_normal', classe: 'exposicao_forma', desfecho: 'consultou', turno: 't-zh-a2-1', ensaioSeq: 1 }),
        evento('ev-zh-a2-ens2', { lang: 'zh', nivel: 'A2', funcao: 'ensaiar', subacao: 'ensaio_gravar', classe: 'exposicao_forma', desfecho: 'enviou', turno: 't-zh-a2-2', ensaioSeq: 2 }),
        // Recorte de A1: naturalidade em Freiburg
        evento('ev-de-a1-nat', { lang: 'de', nivel: 'A1', cidade: 'freiburg', npc: 'nico', funcao: 'naturalidade', subacao: 'naturalidade_ajustar_tom', classe: 'exposicao_forma', desfecho: 'editou', turno: 't-de-a1-1' }),
      ],
      turnosElegiveis: [
        turnoEl('t-zh-a1-1', { lang: 'zh', nivel: 'A1' }),
        turnoEl('t-zh-a1-2', { lang: 'zh', nivel: 'A1' }),
        turnoEl('t-zh-a2-1', { lang: 'zh', nivel: 'A2' }),
        turnoEl('t-zh-a2-2', { lang: 'zh', nivel: 'A2' }),
        turnoEl('t-de-a1-1', { lang: 'de', nivel: 'A1', cidade: 'freiburg', npc: 'nico' }),
      ],
    }

    const r1 = await contaA.json('POST', '/conta/ajudas', lote)
    expect(r1.status).toBe(200)
    expect(r1.corpo.aceitos).toBe(13)
    expect(r1.corpo.repetidos).toBe(0)

    // Reenvio idêntico e simultâneo (retry / sincronização offline repetida) não altera nenhuma contagem
    const [r2, r3] = await Promise.all([
      contaA.json('POST', '/conta/ajudas', lote),
      contaA.json('POST', '/conta/ajudas', lote),
    ])
    expect(r2.corpo.aceitos).toBe(0)
    expect(r2.corpo.repetidos).toBe(13)
    expect(r3.corpo.aceitos).toBe(0)

    // Reinicia o servidor sobre a mesma pasta em disco (simula recarregar / restart)
    await s.parar()
    s = await subir({ dir })

    const zhA1 = await contaA.json('GET', '/conta/ajudas?lang=zh&nivel=A1')
    expect(zhA1.status).toBe(200)
    expect(zhA1.corpo.estatisticas).toMatchObject({
      aberturasPainel: 1,
      falhas: 1,
      usosEfetivos: 2,
      consultasIntencao: 1,
      exposicoesForma: 1,
      producoesAssistidas: 1,
      turnosElegiveis: 2,
      turnosAssistidos: 1, // duas ajudas no mesmo turno = 1 turno assistido no total
      percentualTurnosAssistidos: 50,
    })
    expect(zhA1.corpo.estatisticas.porFuncao.ideias).toMatchObject({ usos: 1, turnosDistintos: 1, percentualSobreElegiveis: 50 })
    expect(zhA1.corpo.estatisticas.porFuncao.falta_palavra).toMatchObject({ usos: 1, turnosDistintos: 1, percentualSobreElegiveis: 50 })
    expect(zhA1.corpo.memoria.eventos).toHaveLength(4)

    const zhA2 = await contaA.json('GET', '/conta/ajudas?lang=zh&nivel=A2')
    expect(zhA2.corpo.estatisticas).toMatchObject({
      usosEfetivos: 3,
      turnosElegiveis: 2,
      turnosAssistidos: 2,
      percentualTurnosAssistidos: 100,
    })
    expect(zhA2.corpo.estatisticas.porFuncao.ensaiar.usos).toBe(2)

    const deA1 = await contaA.json('GET', '/conta/ajudas?lang=de&nivel=A1')
    expect(deA1.corpo.estatisticas).toMatchObject({
      usosEfetivos: 1,
      turnosElegiveis: 1,
      turnosAssistidos: 1,
      percentualTurnosAssistidos: 100,
    })
    expect(deA1.corpo.estatisticas.porFuncao.naturalidade.usos).toBe(1)

    // Segunda conta (contaB) nunca vê nada da contaA
    const bTudo = await contaB.json('GET', '/conta/ajudas')
    expect(bTudo.status).toBe(200)
    expect(bTudo.corpo.memoria.eventos).toEqual([])
    expect(bTudo.corpo.memoria.turnosElegiveis).toEqual([])
    expect(bTudo.corpo.estatisticas.usosEfetivos).toBe(0)

    // Retrocompatibilidade: conta antiga gravada sem `ajudas` carrega limpa
    const antiga = await s.armazem.criarConta()
    await s.armazem.alterar(antiga.id, c => { delete (c as { ajudas?: unknown }).ajudas })
    const lida = (await criarArmazem(dir, { agora: () => T0 }).ler(antiga.id))!
    expect(lida.ajudas).toEqual({ v: 1, eventos: [], turnosElegiveis: [], vistos: [] })
  })
})

describe('Cliente criarConta: fila offline idempotente e isolamento em vincular()', () => {
  it('enfileira offline, sincroniza em fatias idempotentes, carrega da conta e isola ao trocar de conta em vincular()', async () => {
    const s = await subir()
    const criarCliente = (rede: { ligada: boolean }, mem = new Map<string, string>()) => {
      let cookie = ''
      const fetchMock: typeof fetch = async (url, init) => {
        if (!rede.ligada) throw new Error('sem rede')
        const rota = String(url).replace('/jogo/api', '')
        const headers: Record<string, string> = { ...(init?.headers as Record<string, string> ?? {}), ...(cookie ? { cookie } : {}) }
        const r = await fetch(s.base + rota, { ...init, headers })
        const sc = r.headers.get('set-cookie')
        if (sc) cookie = sc.split(';')[0]
        return r
      }
      const conta = criarConta({
        vocabLocal: () => ({ v: 1, entries: {} }),
        aoVocabDaConta: () => undefined,
        armazenamento: { getItem: k => mem.get(k) ?? null, setItem: (k, v) => { mem.set(k, v) } },
        fetch: fetchMock,
        agora: () => T0,
      })
      return { conta, mem }
    }

    // 1. Aparelho 1 (Conta A) registra ajudas offline com chamada repetida (idempotente)
    const redeA = { ligada: false }
    const { conta: devA, mem: memA } = criarCliente(redeA)
    const ev1 = evento('ev-off-0001', { lang: 'zh', nivel: 'A1', funcao: 'traduzir', subacao: 'traduzir_auto', classe: 'exposicao_forma', desfecho: 'consultou', turno: 't-off-1' })
    const t1 = turnoEl('t-off-1', { lang: 'zh', nivel: 'A1' })
    devA.registrarAjuda(ev1)
    devA.registrarAjuda(ev1) // rerender/duplicata local ignorada
    devA.registrarTurnosElegiveis([t1, t1])

    expect(devA.memoriaAjudas().eventos).toHaveLength(1)
    expect(devA.memoriaAjudas().turnosElegiveis).toHaveLength(1)
    expect(devA.estatisticasAjudas({ lang: 'zh', nivel: 'A1' })).toMatchObject({ usosEfetivos: 1, turnosAssistidos: 1, percentualTurnosAssistidos: 100, producoesAssistidas: 0 })
    expect(JSON.parse(memA.get('jogo-idiomas:fila-ajudas')!).eventos).toHaveLength(1)
    expect(devA.estado()).toBe('aparelho')

    // 2. Volta a rede -> conecta, sobe a fila e zera pendentes
    redeA.ligada = true
    expect(await devA.sincronizar()).toBe(true)
    expect(devA.estado()).toBe('sincronizado')
    expect(JSON.parse(memA.get('jogo-idiomas:fila-ajudas')!).eventos).toHaveLength(0)

    // 2b. Progressão de desfecho (consultou -> enviou) sincroniza sem duplicar contagem
    devA.atualizarDesfechoAjuda('ev-off-0001', 'enviou')
    expect(await devA.sincronizar()).toBe(true)
    expect(await devA.carregarAjudas()).toBe(true)
    expect(devA.memoriaAjudas().eventos).toHaveLength(1)
    expect(devA.memoriaAjudas().eventos[0].desfecho).toBe('enviou')
    expect(devA.estatisticasAjudas({ lang: 'zh', nivel: 'A1' }).producoesAssistidas).toBe(1)

    // 3. Novo aparelho (Conta B) cria sua própria conta com outro evento e gera código
    const { conta: devB } = criarCliente({ ligada: true })
    devB.registrarAjuda(evento('ev-b-0001', { lang: 'de', nivel: 'A1', cidade: 'freiburg', npc: 'nico', funcao: 'comeco', subacao: 'comeco_continuar', classe: 'exposicao_forma', turno: 't-b-1' }))
    devB.registrarTurnosElegiveis([turnoEl('t-b-1', { lang: 'de', nivel: 'A1', cidade: 'freiburg', npc: 'nico' })])
    expect(await devB.sincronizar()).toBe(true)
    const codigoB = (await devB.codigo())!
    expect(codigoB).toMatch(/^[A-Z0-9]{6}$/)

    // 4. Aparelho 1 (que estava na Conta A) vincula-se à Conta B -> limpa dados da Conta A e adota apenas Conta B
    expect(await devA.vincular(codigoB)).toBe(true)
    expect(await devA.carregarAjudas()).toBe(true)
    const idsDepois = devA.memoriaAjudas().eventos.map(e => e.id)
    expect(idsDepois).toEqual(['ev-b-0001'])
    expect(idsDepois).not.toContain('ev-off-0001')

    // Conta B no servidor também NÃO recebeu nenhum evento vazado da Conta A
    expect(await devB.carregarAjudas()).toBe(true)
    expect(devB.memoriaAjudas().eventos.map(e => e.id)).toEqual(['ev-b-0001'])
    expect(FICHAS.xian.xiaoyun.lang).toBe('zh')
  })

  it('POST /conta e POST /conta/vincular fazem merge de ajudas; fila grande sobe em fatias < 64 KB e despachar() usa keepalive', async () => {
    const s = await subir()
    const ap1 = s.novoAparelho()
    const ap2 = s.novoAparelho()

    // Merge direto no POST /conta
    const evC1 = evento('ev-merge-1', { lang: 'zh', nivel: 'A1', funcao: 'traduzir', subacao: 'traduzir_auto', classe: 'exposicao_forma', turno: 't-m-1' })
    const c1 = await ap1.json('POST', '/conta', {
      aparelho: 'mac',
      ajudas: { eventos: [evC1], turnosElegiveis: [turnoEl('t-m-1')] },
    })
    expect(c1.status).toBe(200)
    expect(c1.corpo.ajudas.eventos.map((e: EventoAjuda) => e.id)).toEqual(['ev-merge-1'])

    // Outro aparelho se vincula trazendo um evento novo + o mesmo evento repetido -> merge idempotente
    const { corpo: { codigo } } = await ap1.json('POST', '/conta/codigo')
    const evC2 = evento('ev-merge-2', { lang: 'zh', nivel: 'A1', funcao: 'comeco', subacao: 'comeco_continuar', classe: 'exposicao_forma', turno: 't-m-2' })
    const vinc = await ap2.json('POST', '/conta/vincular', {
      codigo,
      aparelho: 'celular',
      ajudas: { eventos: [evC1, evC2], turnosElegiveis: [turnoEl('t-m-1'), turnoEl('t-m-2')] },
    })
    expect(vinc.status).toBe(200)
    expect(vinc.corpo.ajudas.eventos.map((e: EventoAjuda) => e.id)).toEqual(['ev-merge-1', 'ev-merge-2'])

    // Fatiamento < 64 KB e despachar() com keepalive no cliente criarConta
    const tamanhos: number[] = []
    const keepalives: string[] = []
    const mem = new Map<string, string>()
    const conta = criarConta({
      vocabLocal: () => ({ v: 1, entries: {} }),
      aoVocabDaConta: () => undefined,
      armazenamento: { getItem: k => mem.get(k) ?? null, setItem: (k, v) => { mem.set(k, v) } },
      agora: () => T0,
      fetch: (async (url: string, init?: RequestInit) => {
        const rota = String(url).replace('/jogo/api', '')
        const body = init?.body ? String(init.body) : ''
        tamanhos.push(new TextEncoder().encode(body).length)
        if (init?.keepalive) keepalives.push(rota)
        return { ok: true, status: 200, json: async () => (rota === '/conta' || rota === '/conta/partida' ? { conta: 'c-fatia', partida: null, vocab: null } : { ok: true }) } as Response
      }) as typeof fetch,
    })
    for (let i = 0; i < 180; i++) {
      conta.registrarAjuda(evento(`ev-fatia-${String(i).padStart(4, '0')}`, {
        falaMotivadora: '你看我晚上拍的鼓楼照片！'.repeat(6),
        trechoOuIntencao: 'texto de contexto longo '.repeat(6),
        turno: `t-f-${i}`,
      }))
    }
    expect(await conta.sincronizar()).toBe(true)
    expect(tamanhos.length).toBeGreaterThan(2)
    expect(Math.max(...tamanhos)).toBeLessThan(64 * 1024)

    // Novo evento pendente -> despachar() dispara /conta/ajudas com keepalive: true
    conta.registrarAjuda(evento('ev-keepalive-1', { turno: 't-ka-1' }))
    conta.despachar()
    expect(keepalives).toContain('/conta/ajudas')
  })
})
