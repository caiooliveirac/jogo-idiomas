// Um turno da conversa livre, do jeito que o servidor processa (e o aparelho, se estiver sem rede).
// Entrada: a partida da conta + o pedido do aparelho. Saída: resposta do morador, evidências, venda validada.
// O modelo só escreve; quem decide memória, evidência, venda e idempotência é este arquivo (sem DOM, sem rede).
import type { ItemCurriculo } from '../curriculo.ts'
import { conferirAcertos, correcoesValidas, errosParaRever, juntarErros, registrarErros } from './erros.ts'
import { normalizar } from './escrita.ts'
import { fracaoNativa, nomeIdioma, parecePortuguesBr, SAUDACAO_LOCAL } from './escrita.ts'
import { respostaLocal, sugestoesDosItens } from './local.ts'
import {
  acharItens, aplicarMemoria, boatosDentroDoMundo, lacunas, lembrancasPertinentes, memoriaVazia, nivelIndex,
  normalizarMemoria, normalizarRegistro, observarTurno, registrar, registroVazio, repertorio, unidadeAtual, validarAcao,
  type RegistroAprendizado,
} from './motor.ts'
import type { Contexto, Fala, Ficha, MemoriaNpc, Metricas, PedidoTurno, Percurso, RespostaNpc, ResultadoTurno } from './tipos.ts'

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
  for (const [k, m] of Object.entries(o.relacoes ?? {})) relacoes[k] = normalizarMemoria(m)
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
    r: respostaLocal({ ficha: f, memoria: m, entrada: abrir ? (SAUDACAO_LOCAL[f.lang] ?? 'こんにちは') : entrada, turno: m.turnos, sugestoes: sugestoesLocais(p, deps, ped), itens: deps.itens }),
    m: { modelo: 'local', latenciaMs: Date.now() - t0, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'local' as const },
  }

  // Correção de frase já certa ("já estava certa") não chega ao jogador nem vira erro.
  const r: RespostaNpc = { ...r0, correcao: abrir ? [] : correcoesValidas(f.lang, r0.correcao, entrada) }
  if (!r.sugestoes.length) r.sugestoes = sugestoesLocais(p, deps, ped)

  const emPortugues = !abrir && fracaoNativa(f.lang, entrada) < 0.3 && parecePortuguesBr(entrada, f.lang)
  const evidencias = observarTurno(p.registro, {
    lang: f.lang, itens: deps.itens, conversa: '', npc: f.id, assunto: r.assunto || m.assuntos[0] || '', t: deps.agora,
    entrada: abrir ? '' : entrada, falasAnteriores: abrir ? [] : m.ultimasFalas, sugestoesMostradas: abrir ? [] : ped.sugestoesMostradas,
    camadas: ped.camadas, entendeu: r.entendeu, emPortugues, falasNovas: r.fala,
  })
  // Erros: acerto do que antes errou (sozinho) e correções novas deste turno.
  const corrigidoAgora = r.correcao.map(c => normalizar(f.lang, c.natural.orig))
  const acertou = abrir ? [] : conferirAcertos(p.registro, entrada, { lang: f.lang, t: deps.agora, assistida: evidencias.some(e => e.iniciativa === 'jogador' && e.modo === 'assistida'), corrigidoAgora })
  const novos = abrir ? [] : registrarErros(p.registro, r.correcao, { lang: f.lang, npc: f.id, t: deps.agora, itens: deps.itens })
  const venda = abrir ? null : validarAcao(f, r, acharItens(f.lang, deps.itens, entrada), ped.dinheiro)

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

/** Junta a partida feita sem rede (aparelho) na da conta: evidências e conversas por id, lembranças por texto. */
export function juntarPartidas(conta: Partida, local: Partida): Partida {
  const visto = new Set(conta.registro.evidencias.map(e => `${e.t}|${e.item}|${e.nivel}|${e.npc}`))
  for (const e of local.registro.evidencias) if (!visto.has(`${e.t}|${e.item}|${e.nivel}|${e.npc}`)) conta.registro.evidencias.push(e)
  conta.registro.evidencias.sort((a, b) => a.t - b.t)
  for (const [lang, s] of Object.entries(local.registro.segundos)) conta.registro.segundos[lang] = Math.max(conta.registro.segundos[lang] ?? 0, s)
  for (const d of local.registro.dispensadas) if (!conta.registro.dispensadas.includes(d)) conta.registro.dispensadas.push(d)
  juntarErros(conta.registro, local.registro)
  if (local.registro.licaoFoco) conta.registro.licaoFoco = { ...local.registro.licaoFoco, ...conta.registro.licaoFoco }
  for (const [k, ml] of Object.entries(local.relacoes)) {
    const mc = conta.relacoes[k]
    if (!mc) { conta.relacoes[k] = ml; continue }
    mc.visitas = Math.max(mc.visitas, ml.visitas)
    for (const l of ml.lembrancas) if (!mc.lembrancas.some(x => x.texto === l.texto)) mc.lembrancas.push({ ...l, id: `m${mc.lembrancas.length + 100}` })
  }
  const ids = new Set(conta.conversas.map(c => c.id))
  for (const c of local.conversas) if (!ids.has(c.id)) conta.conversas.push(c)
  for (const [id, t] of Object.entries(local.turnos)) conta.turnos[id] ??= t
  return conta
}
