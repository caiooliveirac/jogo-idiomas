// Um turno da conversa livre, do jeito que o servidor processa (e o aparelho, se estiver sem rede).
// Entrada: a partida da conta + o pedido do aparelho. Saída: resposta do morador, evidências, venda validada.
// O modelo só escreve; quem decide memória, evidência, venda e idempotência é este arquivo (sem DOM, sem rede).
import type { ItemCurriculo } from '../curriculo.ts'
import { conferirAcertos, correcoesValidas, errosParaRever, juntarErros, registrarErros } from './erros.ts'
import { normalizar } from './escrita.ts'
import { fracaoNativa, nomeIdioma, parecePortuguesBr, SAUDACAO_LOCAL } from './escrita.ts'
import { pedidoLocalNaoLatino, respostaLocal, sugestoesDosItens } from './local.ts'
import {
  acharItens, APOIO_POR_FUNCAO_AJUDA, aplicarMemoria, boatosDentroDoMundo, lacunas, lembrancasPertinentes, memoriaVazia, nivelIndex,
  normalizarMemoria, normalizarRegistro, observarTurno, registrar, registroVazio, repertorio, unidadeAtual, validarAcao,
  type RegistroAprendizado,
} from './motor.ts'
import type { AjudasDoTurno, Contexto, Evidencia, Fala, Ficha, MemoriaNpc, Metricas, PedidoTurno, Percurso, RespostaNpc, ResultadoTurno } from './tipos.ts'
import { adaptacaoPara, avaliarOportunidades, contemFrase, idVariante } from './adaptacao.ts'
import { idEvidencia, langDe } from './livro.ts'
import { nivelAutonomo, TETO_EVIDENCIAS_IDIOMA } from './motor.ts'

export interface ResumoConversa {
  id: string
  cidade: string
  npc: string
  inicio: number
  fim: number
  turnos: number
  custoUsd: number
  turnosLocais: number
  /** Itens que o jogador recuperou ou reutilizou sozinho nesta conversa (progresso). */
  progresso: string[]
  /** Itens que apareceram e ainda pedem revisão (viu, entendeu com apoio ou usou com ajuda). */
  revisar: string[]
  /** Resumo da relação ao fim do último turno. */
  resumo: string
}

/** O que a conta guarda da partida (o servidor persiste; o aparelho espelha). */
export interface Partida {
  v: 1
  registro: RegistroAprendizado
  /** Chave `cidade:npc`. */
  relacoes: Record<string, MemoriaNpc>
  conversas: ResumoConversa[]
  /** Resultados recentes por id de turno (repetir o pedido devolve o mesmo, sem novo registro). */
  turnos: Record<string, { t: number; resultado: ResultadoTurno }>
}

export const partidaVazia = (): Partida => ({ v: 1, registro: registroVazio(), relacoes: {}, conversas: [], turnos: {} })
export function normalizarPartida(raw: unknown): Partida {
  const o = raw as Partial<Partida> | null
  if (!o || o.v !== 1) return partidaVazia()
  const relacoes: Record<string, MemoriaNpc> = {}
  for (const [k, m] of Object.entries(o.relacoes ?? {})) {
    if (k.includes(':') && !Object.hasOwn(Object.prototype, k)) relacoes[k] = normalizarMemoria(m)
  }
  return { v: 1, registro: normalizarRegistro(o.registro), relacoes, conversas: [...(o.conversas ?? [])].slice(-300), turnos: { ...(o.turnos ?? {}) } }
}

export interface ChamadaModelo { ficha: Ficha; historico: { quem: 'jogador' | 'npc'; texto: string }[]; contexto: Contexto; entrada: string }
export type Modelo = (c: ChamadaModelo) => Promise<{ r: RespostaNpc; m: Metricas } | null>

export interface DepsTurno {
  fichas: Record<string, Ficha>
  percurso: Percurso
  itens: readonly ItemCurriculo[]
  agora: number
  modelo: Modelo
}

const TETO_TURNOS_GUARDADOS = 120
const NOVA_CONVERSA_MS = 30 * 60_000
const ABRIR = '[o jogador chegou perto e ainda não disse nada]'
const chave = (cidade: string, npc: string) => `${cidade}:${npc}`
const periodo = (h: number): Contexto['periodo'] => (h >= 5 && h < 12 ? 'manha' : h >= 12 && h < 18 ? 'tarde' : 'noite')

export function relacao(p: Partida, cidade: string, npc: string): MemoriaNpc {
  return (p.relacoes[chave(cidade, npc)] ??= memoriaVazia())
}

/** "há 3 dias", "ontem", "hoje mais cedo" (relógio real entre conversas); '' sem contato anterior. */
export function tempoDesde(antes: number, agora: number): string {
  if (!antes || !agora || agora - antes < 30 * 60_000) return ''
  const h = (agora - antes) / 3_600_000
  if (h < 20) return 'hoje mais cedo'
  const d = Math.round(h / 24)
  return d <= 1 ? 'ontem' : `há ${d} dias`
}

/** Monta o contexto curto: só o pertinente desta relação + o que chegou por outros moradores dentro do mundo. */
export function montarContexto(p: Partida, f: Ficha, ped: PedidoTurno, deps: Pick<DepsTurno, 'fichas' | 'percurso' | 'itens'> & { agora?: number }): Contexto {
  const m = relacao(p, f.cidade, f.id)
  const forma = (id: string) => deps.itens.find(i => i.id === id)?.formas?.[0] ?? id
  const boatos = f.encontros.flatMap(e => {
    const amigo = deps.fichas[e.com]
    const mem = p.relacoes[chave(f.cidade, e.com)]
    return amigo && mem ? boatosDentroDoMundo({ nome: amigo.nome, memoria: mem, horaEncontro: e.hora }, ped.tJogo, ped.hora) : []
  })
  const u = unidadeAtual(deps.percurso, p.registro, ped.nivel)
  return {
    hora: ped.hora, periodo: periodo(ped.hora), nivel: ped.nivel,
    repertorio: repertorio(p.registro, deps.itens, f.lang, ped.nivel),
    relacao: {
      visitas: m.visitas, primeiraVez: m.visitas <= 1, apelido: m.apelido, resumo: m.resumo, improvisos: m.improvisos.slice(0, 5), assuntos: m.assuntos.slice(0, 4),
      // Quem é o jogador: o que ele contou de importante fica sempre à vista (nome, profissão, de onde vem).
      perfil: m.lembrancas.filter(l => l.tipo === 'contou' && l.importancia >= 2).slice(-5).map(l => l.texto),
      desde: tempoDesde(m.ultimoTurno, deps.agora ?? 0),
    },
    lembrancas: lembrancasPertinentes([...m.lembrancas, ...boatos], ped.entrada, m.assuntos[0] ?? '', m.turnos, 6, f.lang),
    missao: [f.rotina[periodo(ped.hora)], ped.missao].filter(Boolean).join('. '),
    unidade: u ? { titulo: u.titulo, objetivo: u.objetivo, alvos: u.alvos.map(forma) } : null,
    revisar: [...new Set([...ped.revisar, ...lacunas(p.registro, f.lang).map(forma)])].slice(0, 4),
    erros: errosParaRever(p.registro, f.lang, deps.agora ?? 0).map(e => ({ natural: e.natural, porque: e.porque, vezes: e.vezes })),
    // Perfil do idioma da conta (comum a todos os moradores): só formas, apoios e dias; nada de lembrança pessoal.
    adaptacao: adaptacaoPara(f, p.registro.indice?.[f.lang] ?? {}, deps.itens, { agora: deps.agora ?? 0, percurso: deps.percurso, assuntos: ped.assuntos }),
    // Enredo com este jogador (capítulos vividos, fios abertos): vem do jogo, como fato; o modelo cita, não inventa.
    ...(ped.enredo ? { enredo: ped.enredo } : {}),
  }
}

function sugestoesLocais(p: Partida, deps: DepsTurno, ped: PedidoTurno): Fala[] {
  const u = unidadeAtual(deps.percurso, p.registro, ped.nivel)
  return sugestoesDosItens(deps.itens, u?.alvos ?? [])
}

/** Processa um turno. Mesmo `ped.turno` duas vezes = mesmo resultado e nenhum registro novo. */
export async function processarTurno(p: Partida, ped: PedidoTurno, deps: DepsTurno): Promise<ResultadoTurno> {
  const salvo = p.turnos[ped.turno]
  if (salvo) return { ...salvo.resultado, repetido: true }
  const f = deps.fichas[ped.npc]
  if (!f) throw new Error(`morador desconhecido: ${ped.npc}`)
  const m = relacao(p, f.cidade, f.id)
  const abrir = !ped.entrada.trim()
  const entrada = ped.entrada.trim().slice(0, 300)
  if (abrir) { m.visitas++; m.ultimaVisita = deps.agora }

  const contexto = montarContexto(p, f, ped, deps)
  const t0 = Date.now()
  const doModelo = await deps.modelo({ ficha: f, historico: m.recentes.slice(-12), contexto, entrada: abrir ? ABRIR : entrada }).catch(() => null)
  const { r: r0, m: metricas } = doModelo ?? {
    r: respostaLocal({ ficha: f, memoria: m, entrada: abrir ? (SAUDACAO_LOCAL[f.lang] ?? 'こんにちは') : entrada, turno: m.turnos, sugestoes: sugestoesLocais(p, deps, ped), itens: deps.itens, pergunta: perguntaLocal(contexto) }),
    m: { modelo: 'local', latenciaMs: Date.now() - t0, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'local' as const },
  }

  // Correção de frase já certa ("já estava certa") não chega ao jogador nem vira erro.
  const r: RespostaNpc = { ...r0, correcao: abrir ? [] : correcoesValidas(f.lang, r0.correcao, entrada) }
  if (!r.sugestoes.length) r.sugestoes = sugestoesLocais(p, deps, ped)

  const emPortugues = !abrir && fracaoNativa(f.lang, entrada) < 0.3 && parecePortuguesBr(entrada, f.lang)
  const evidencias = observarTurno(p.registro, {
    lang: f.lang, itens: deps.itens, conversa: '', npc: f.id, assunto: r.assunto || m.assuntos[0] || '', t: deps.agora,
    entrada: abrir ? '' : entrada, falasAnteriores: abrir ? [] : m.ultimasFalas, sugestoesMostradas: abrir ? [] : ped.sugestoesMostradas,
    ajudasDoTurno: abrir ? undefined : ped.ajudasDoTurno,
    camadas: ped.camadas, entendeu: r.entendeu, emPortugues, falasNovas: r.fala,
  })
  if (!abrir) evidencias.push(...evidenciasDeOportunidade(p, f, entrada, evidencias, ped, deps))
  if (!abrir && !emPortugues) evidencias.push(...evidenciasJulgadas(p, f, entrada, evidencias, r, contexto, ped, deps))
  // Identidade e modalidade real de cada evidência do turno: o jogador digitou (ou falou); a fala do morador foi lida.
  const natural = r.reformulacao[0]?.orig || r.correcao[0]?.natural.orig || ''
  evidencias.forEach((e, k) => {
    e.tentativa = ped.turno
    e.id = `${ped.turno}#${k}`
    e.origem = 'conversa'
    e.canal = e.iniciativa === 'jogador' ? (ped.canal ?? 'escrita') : 'leitura'
    if (e.iniciativa === 'jogador') {
      e.acao = e.canal === 'fala' ? 'falou' : 'escreveu'
      const pistaAjuda = pistaDasAjudas(e.apoios, ped.ajudasDoTurno)
      if (pistaAjuda) e.pista = pistaAjuda
      else if (e.apoios.includes('sugestao')) e.pista = ped.sugestoesMostradas.map(s => s.orig).join(' · ').slice(0, 160)
      else if (e.apoios.includes('eco')) e.pista = m.ultimasFalas.map(x => x.orig).join(' ').slice(0, 160)
      if (natural && natural !== entrada) e.natural = natural
    }
  })
  // Erros: acerto do que antes errou (sozinho) e correções novas deste turno.
  const corrigidoAgora = r.correcao.map(c => normalizar(f.lang, c.natural.orig))
  const turnoAssistido = evidencias.some(e => e.iniciativa === 'jogador' && e.modo === 'assistida')
    || apoiosNaFrase(f.lang, entrada, ped.ajudasDoTurno).length > 0
  const acertou = abrir ? [] : conferirAcertos(p.registro, entrada, { lang: f.lang, t: deps.agora, assistida: turnoAssistido, corrigidoAgora })
  const novos = abrir ? [] : registrarErros(p.registro, r.correcao, { lang: f.lang, npc: f.id, t: deps.agora, itens: deps.itens })
  const itensDaVenda = abrir ? [] : [...new Set([
    ...acharItens(f.lang, deps.itens, entrada),
    ...evidencias.filter(e => e.iniciativa === 'jogador' && e.resolveu).map(e => e.item),
  ])]
  // Ocorrência lexical ou objetivo julgado não prova intenção de compra.
  const exigePedido = ['zh', 'arz', 'ja'].includes(f.lang)
  const pedido = exigePedido && !abrir
    ? pedidoLocalNaoLatino(f, normalizar(f.lang, entrada), entrada.toLowerCase(), entrada, deps.itens)
    : null
  // "عايز" sozinho não informa o que deseja; nem um julgamento do modelo completa o pedido.
  const arzIncompleto = f.lang === 'arz' && /^(?:عايز|عايزه|عاوز|عاوزه)$/.test(normalizar(f.lang, entrada))
  const venda = abrir || arzIncompleto || (exigePedido && (!r.entendeu || !pedido || pedido.item !== r.item))
    ? null : validarAcao(f, r, itensDaVenda, ped.dinheiro)

  // Conversa: turnos com intervalo < 30 min fazem parte da mesma; abrir sempre começa outra.
  let conv = [...p.conversas].reverse().find(c => c.npc === f.id && c.cidade === f.cidade)
  if (abrir || !conv || deps.agora - conv.fim > NOVA_CONVERSA_MS) {
    conv = { id: `${f.id}-${deps.agora.toString(36)}`, cidade: f.cidade, npc: f.id, inicio: deps.agora, fim: deps.agora, turnos: 0, custoUsd: 0, turnosLocais: 0, progresso: [], revisar: [], resumo: '' }
    p.conversas.push(conv)
    p.conversas.splice(0, Math.max(0, p.conversas.length - 300))
  }
  for (const e of evidencias) e.conversa = conv.id
  registrar(p.registro, evidencias)
  if (!abrir) {
    p.registro.segundos[f.lang] = (p.registro.segundos[f.lang] ?? 0) + Math.max(0, Math.min(120, (deps.agora - m.ultimoTurno) / 1000))
    conv.turnos++
  }
  conv.fim = deps.agora
  conv.custoUsd = Math.round((conv.custoUsd + metricas.custoUsd) * 1e8) / 1e8
  if (metricas.origem === 'local') conv.turnosLocais++
  for (const e of evidencias) {
    if (e.iniciativa === 'jogador' && nivelIndex(e.nivel) >= nivelIndex('recuperado')) { if (!conv.progresso.includes(e.item)) conv.progresso.push(e.item) }
    else if (!conv.revisar.includes(e.item) && !conv.progresso.includes(e.item)) conv.revisar.push(e.item)
  }
  conv.revisar = conv.revisar.filter(id => !conv!.progresso.includes(id))

  aplicarMemoria(m, r, { t: deps.agora, tJogo: ped.tJogo, confirmados: venda ? [`o jogador comprou ${venda.pt} e pediu em ${nomeIdioma(f.lang)}`] : [] })
  if (!abrir) m.recentes.push({ quem: 'jogador', texto: entrada })
  m.recentes.push({ quem: 'npc', texto: r.fala.map(x => x.orig).join(' ') })
  m.recentes.splice(0, Math.max(0, m.recentes.length - 12))
  m.ultimasFalas = [...r.fala, ...r.reformulacao, ...r.ensino.map(({ orig, rom, pt }) => ({ orig, rom, pt }))]
  m.ultimoTurno = deps.agora
  conv.resumo = m.resumo

  const resultado: ResultadoTurno = { turno: ped.turno, resposta: r, evidencias, venda, metricas, erros: { novos: structuredClone(novos), acertou: structuredClone(acertou) }, repetido: false }
  p.turnos[ped.turno] = { t: deps.agora, resultado }
  const ids = Object.keys(p.turnos)
  if (ids.length > TETO_TURNOS_GUARDADOS) {
    for (const id of ids.sort((a, b) => p.turnos[a].t - p.turnos[b].t).slice(0, ids.length - TETO_TURNOS_GUARDADOS)) delete p.turnos[id]
  }
  return resultado
}

/** Apoios de exposição à forma (`tradutor`, `falta-palavra`, `comeco`, `parecido`, `ensaio`, `naturalidade`) presentes na frase. */
function apoiosNaFrase(lang: string, frase: string, ajudas?: AjudasDoTurno): string[] {
  const out: string[] = []
  if (!frase.trim() || !ajudas?.exposicoes?.length) return out
  for (const ex of ajudas.exposicoes) {
    const apoio = APOIO_POR_FUNCAO_AJUDA[ex.funcao]
    if (!apoio || !ex.texto?.trim() || out.includes(apoio)) continue
    const partes = [ex.texto, ...ex.texto.split(/\s*·\s*/)]
      .map(s => s.replace(/[…]+|\.{3}$/g, '').trim())
      .filter(s => normalizar(lang, s).length >= 2)
    if (partes.some(p => contemFrase(lang, p, frase) || contemFrase(lang, frase, p))) out.push(apoio)
  }
  return out
}

function pistaDasAjudas(apoios: readonly string[], ajudas?: AjudasDoTurno): string {
  if (!ajudas?.exposicoes?.length) return ''
  const textos = ajudas.exposicoes
    .filter(ex => { const a = APOIO_POR_FUNCAO_AJUDA[ex.funcao]; return Boolean(a && apoios.includes(a) && ex.texto?.trim()) })
    .map(ex => ex.texto.trim())
  return [...new Set(textos)].join(' · ').slice(0, 160)
}

/**
 * A frase resolveu a intenção de uma oportunidade do morador? Então o objetivo ganha evidência própria
 * (o `can`), separada da expressão empregada: "Schwarz, bitte" resolve "pedir uma bebida" e vira variante do
 * jogador, sem tocar na evidência de "ohne", que ele não usou.
 */
function evidenciasDeOportunidade(p: Partida, f: Ficha, entrada: string, doTurno: Evidencia[], ped: PedidoTurno, deps: DepsTurno): Evidencia[] {
  const out: Evidencia[] = []
  const doJogador = doTurno.filter(e => e.iniciativa === 'jogador')
  const m = relacao(p, f.cidade, f.id)
  for (const a of avaliarOportunidades(f, entrada, doJogador.map(e => e.item))) {
    for (const e of doJogador) if (e.item === a.op.objetivo || a.expressoes.includes(e.item)) { e.objetivo = a.op.objetivo; e.resolveu = true }
    const base = doJogador[0] ?? doTurno[0]
    const onde = base?.onde ?? `conversa:${f.id}:livre`
    // Apoio da frase inteira: estava em exposição de ajuda, sugestão aberta ou fala anterior do morador?
    const alvo = a.alternativa?.orig ?? ''
    const apoios = !alvo ? [] : [
      ...apoiosNaFrase(f.lang, alvo, ped.ajudasDoTurno),
      ...(ped.sugestoesMostradas.some(s => contemFrase(f.lang, s.orig, alvo)) ? ['sugestao'] : []),
    ]
    if (alvo && !apoios.length && m.ultimasFalas.some(x => contemFrase(f.lang, x.orig, alvo))) apoios.push('eco')
    const apoiosExpressoes = [...new Set(a.expressoes.flatMap(id => doJogador.find(e => e.item === id)?.apoios ?? []))]
    const assistida = a.alternativa ? apoios.length > 0 : a.expressoes.every(id => doJogador.find(e => e.item === id)?.modo === 'assistida')
    const apoiosFinais = apoios.length ? apoios : apoiosExpressoes.length ? apoiosExpressoes : ['sugestao']
    const novo = (item: string, extra: Partial<Evidencia> = {}): Evidencia => ({
      item, iniciativa: 'jogador', t: deps.agora, onde, npc: f.id, conversa: '', trecho: entrada, objetivo: a.op.objetivo, resolveu: true,
      ...(assistida
        ? { nivel: 'entendido' as const, modo: 'assistida' as const, apoios: apoiosFinais }
        : { nivel: nivelAutonomo(p.registro, f.lang, item, f.id, onde), modo: 'autonoma' as const, apoios: [] }),
      ...extra,
    })
    if (!doJogador.some(e => e.item === a.op.objetivo)) out.push(novo(a.op.objetivo))
    if (a.alternativa) out.push(novo(idVariante(f.lang, a.alternativa.orig), { lang: f.lang, rotulo: a.alternativa.orig, pt: a.alternativa.pt }))
  }
  return out
}

/** Conversa local (sem modelo): só há pergunta pronta quando a ficha declara as falas. */
function perguntaLocal(c: Contexto) {
  const q = c.adaptacao?.pergunta
  return q?.fala ? { fala: q.fala, simples: q.simples ?? q.fala } : undefined
}

/**
 * Intenção julgada pelo modelo: o morador entendeu que a mensagem cumpriu um objetivo do contexto, mesmo sem a
 * frase-modelo. O motor aceita como objetivo resolvido (nunca como domínio de forma) e guarda a frase do jogador
 * como variante dele. Só vale id que o contexto ofereceu, frase no idioma da cidade e que não seja cópia de uma
 * sugestão aberta ou exposição de ajuda de forma (aí é apoio).
 */
function evidenciasJulgadas(p: Partida, f: Ficha, entrada: string, doTurno: Evidencia[], r: RespostaNpc, c: Contexto, ped: PedidoTurno, deps: DepsTurno): Evidencia[] {
  const oferecidos = new Set((c.adaptacao?.objetivos ?? []).map(o => o.id))
  const ja = new Set(doTurno.filter(e => e.iniciativa === 'jogador').map(e => e.item))
  const out: Evidencia[] = []
  if (!r.entendeu || fracaoNativa(f.lang, entrada) < 0.5) return out
  const onde = doTurno[0]?.onde ?? `conversa:${f.id}:livre`
  const apoios = [
    ...apoiosNaFrase(f.lang, entrada, ped.ajudasDoTurno),
    ...(ped.sugestoesMostradas.some(s => contemFrase(f.lang, s.orig, entrada) || contemFrase(f.lang, entrada, s.orig)) ? ['sugestao'] : []),
  ]
  const assistida = apoios.length > 0
  // Um objetivo por turno: nas conversas reais (07/12) o modelo marcava dois por assunto parecido.
  for (const id of [...new Set(r.resolveu ?? [])].filter(x => oferecidos.has(x) && !ja.has(x)).slice(0, 1)) {
    const novo = (item: string, extra: Partial<Evidencia> = {}): Evidencia => ({
      item, iniciativa: 'jogador', t: deps.agora, onde, npc: f.id, conversa: '', trecho: entrada, objetivo: id, resolveu: true, juiz: 'modelo',
      ...(assistida
        ? { nivel: 'entendido' as const, modo: 'assistida' as const, apoios }
        : { nivel: nivelAutonomo(p.registro, f.lang, item, f.id, onde), modo: 'autonoma' as const, apoios: [] }),
      ...extra,
    })
    out.push(novo(id))
    // Frase curta vira variante própria do objetivo (com o que o morador entendeu, em português); frase inteira
    // de conversa não entra no repertório como se fosse expressão.
    if (entrada.length <= 40 && entrada.trim().split(/\s+/).length <= 4) out.push(novo(idVariante(f.lang, entrada), { lang: f.lang, rotulo: entrada, pt: r.sentido.slice(0, 120) }))
  }
  return out
}

/** Junta a partida feita sem rede (aparelho) na da conta: evidências e conversas por id, lembranças por texto. */
export function juntarPartidas(conta: Partida, local: Partida, aoNovas?: (evs: Evidencia[]) => void): Partida {
  // Evidência com `tentativa` (aparelho novo) chega pela fila de envio, que não conta duas vezes; aqui só entra
  // o registro antigo (sem identidade), pela mesma chave de sempre, e já passa pelo índice.
  const visto = new Set(conta.registro.evidencias.map(idEvidencia))
  // Janela cheia: o que é mais antigo que ela já foi contado e saiu; um espelho velho não o traz de volta.
  const janela = new Map<string, { n: number; min: number }>()
  for (const e of conta.registro.evidencias) { const j = janela.get(langDe(e)) ?? { n: 0, min: Infinity }; j.n++; j.min = Math.min(j.min, e.t); janela.set(langDe(e), j) }
  const antiga = (e: Evidencia) => { const j = janela.get(langDe(e)); return Boolean(j && j.n >= TETO_EVIDENCIAS_IDIOMA && e.t < j.min) }
  const novas = local.registro.evidencias.filter(e => !e.tentativa && !visto.has(idEvidencia(e)) && !antiga(e))
  registrar(conta.registro, novas)
  aoNovas?.(novas)
  conta.registro.evidencias.sort((a, b) => a.t - b.t)
  for (const [lang, s] of Object.entries(local.registro.segundos)) conta.registro.segundos[lang] = Math.max(conta.registro.segundos[lang] ?? 0, s)
  for (const d of local.registro.dispensadas) if (!conta.registro.dispensadas.includes(d)) conta.registro.dispensadas.push(d)
  juntarErros(conta.registro, local.registro)
  if (local.registro.licaoFoco) conta.registro.licaoFoco = { ...local.registro.licaoFoco, ...conta.registro.licaoFoco }
  for (const [k, ml] of Object.entries(local.relacoes)) {
    const mc = conta.relacoes[k]
    if (!mc) { conta.relacoes[k] = ml; continue }
    const maisNova = ml.ultimoTurno > mc.ultimoTurno
    mc.visitas = Math.max(mc.visitas, ml.visitas)
    mc.ultimaVisita = Math.max(mc.ultimaVisita, ml.ultimaVisita)
    mc.turnos = Math.max(mc.turnos, ml.turnos)
    mc.apelido = (maisNova ? ml.apelido || mc.apelido : mc.apelido || ml.apelido)
    const unirRecentes = (a: string[], b: string[], max: number) => [...new Set([...a, ...b])].slice(0, max)
    mc.improvisos = unirRecentes(maisNova ? ml.improvisos : mc.improvisos, maisNova ? mc.improvisos : ml.improvisos, 10)
    mc.assuntos = unirRecentes(maisNova ? ml.assuntos : mc.assuntos, maisNova ? mc.assuntos : ml.assuntos, 8)
    if (maisNova) {
      mc.ultimoTurno = ml.ultimoTurno
      mc.resumo = ml.resumo
      mc.recentes = structuredClone(ml.recentes)
      mc.ultimasFalas = structuredClone(ml.ultimasFalas)
    }
    for (const l of ml.lembrancas) {
      const existente = mc.lembrancas.find(x => x.texto.toLowerCase() === l.texto.toLowerCase())
      if (existente) {
        // Uma promessa cumprida não volta a ficar aberta; uma memória privada nunca vira boato.
        if (l.estado === 'cumprida') existente.estado = 'cumprida'
        existente.privada ||= l.privada
        existente.mencionadaEm = Math.max(existente.mencionadaEm, l.mencionadaEm)
        continue
      }
      const id = `m${mc.lembrancas.reduce((max, x) => Math.max(max, Number(x.id.slice(1)) || 0), 0) + 1}`
      mc.lembrancas.push({ ...l, id })
    }
  }
  const porId = new Map(conta.conversas.map(c => [c.id, c]))
  for (const c of local.conversas) {
    const anterior = porId.get(c.id)
    if (!anterior) { porId.set(c.id, structuredClone(c)); continue }
    const progresso = [...new Set([...(anterior.progresso ?? []), ...(c.progresso ?? [])])]
    porId.set(c.id, {
      ...(c.fim > anterior.fim ? c : anterior),
      inicio: Math.min(anterior.inicio, c.inicio),
      fim: Math.max(anterior.fim, c.fim),
      turnos: Math.max(anterior.turnos, c.turnos),
      turnosLocais: Math.max(anterior.turnosLocais, c.turnosLocais),
      custoUsd: Math.max(anterior.custoUsd, c.custoUsd),
      progresso,
      revisar: [...new Set([...(anterior.revisar ?? []), ...(c.revisar ?? [])])].filter(id => !progresso.includes(id)),
    })
  }
  conta.conversas = [...porId.values()].sort((a, b) => a.inicio - b.inicio).slice(-300)
  for (const [id, t] of Object.entries(local.turnos)) conta.turnos[id] ??= t
  return conta
}
