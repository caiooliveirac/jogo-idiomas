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
import type { Contexto, Evidencia, Fala, Ficha, MemoriaNpc, Metricas, PedidoEscutaTurno, PedidoTurno, Percurso, RespostaNpc, ResultadoEscutaTurno, ResultadoTurno } from './tipos.ts'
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

/** Turno guardado para idempotência e confirmação posterior de escuta no modo voz. */
export interface TurnoGuardado {
  t: number
  resultado: ResultadoTurno
  cidade?: string
  npc?: string
  conversa?: string
  modoVoz?: boolean
  escutasRegistradas?: number[]
  escutaCortada?: boolean
  trechoOuvido?: string
}

/** O que a conta guarda da partida (o servidor persiste; o aparelho espelha). */
export interface Partida {
  v: 1
  registro: RegistroAprendizado
  /** Chave `cidade:npc`. */
  relacoes: Record<string, MemoriaNpc>
  conversas: ResumoConversa[]
  /** Resultados recentes por id de turno (repetir o pedido devolve o mesmo, sem novo registro). */
  turnos: Record<string, TurnoGuardado>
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

/** Trecho aproximado é só contexto; deve ser prefixo da fala original validada. */
function prefixoOuvido(fala: Fala | undefined, trecho: unknown): string {
  const t = typeof trecho === 'string' ? trecho.trim().slice(0, 200) : ''
  return t && fala?.orig.startsWith(t) && t !== fala.orig ? t : ''
}

function falasOuvidasNaInterrupcao(ant: TurnoGuardado, int: NonNullable<PedidoTurno['interrompeu']>): Fala[] {
  const falas = ant.resultado.resposta.fala
  const n = ant.escutaCortada ? (ant.escutasRegistradas?.length ?? 0)
    : Math.max(0, Math.min(Math.floor(Number.isFinite(int.falasOuvidas) ? int.falasOuvidas : 0), falas.length))
  const trecho = prefixoOuvido(falas[n], ant.escutaCortada ? ant.trechoOuvido : int.trechoOuvido)
  return [...falas.slice(0, n), ...(trecho ? [{ orig: trecho, rom: '', pt: '' }] : [])]
}

function ajustarRecenteNpc(m: MemoriaNpc, texto: string) {
  for (let i = m.recentes.length - 1; i >= 0; i--) {
    if (m.recentes[i].quem !== 'npc') continue
    if (texto) m.recentes[i] = { quem: 'npc', texto }
    else m.recentes.splice(i, 1)
    return
  }
}

function ehUltimoTurnoDoNpc(p: Partida, cidade: string, npc: string, turnoId: string): boolean {
  let ultimo: string | undefined
  for (const [id, t] of Object.entries(p.turnos)) {
    if (t.cidade === cidade && t.npc === npc) ultimo = id
  }
  return ultimo === turnoId
}

function descreverInterrupcao(p: Partida, f: Ficha, ped: PedidoTurno): string | undefined {
  const int = ped.interrompeu
  if (!int) return undefined
  const ant = p.turnos[int.turno]
  if (!ant?.modoVoz || ant.cidade !== f.cidade || ant.npc !== f.id || !ehUltimoTurnoDoNpc(p, f.cidade, f.id, int.turno)) return undefined
  const texto = falasOuvidasNaInterrupcao(ant, int).map(x => x.orig).join(' ').trim()
  return texto
    ? `o jogador interrompeu sua fala anterior depois de ouvir "${texto}". Reaja ao que ele disse agora sem supor que ele ouviu o resto.`
    : 'o jogador interrompeu sua fala anterior logo no início, antes de ouvir o fim. Reaja ao que ele disse agora sem supor que ele ouviu o que você ia dizer.'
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
  const interrupcaoAnterior = descreverInterrupcao(p, f, ped)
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
    adaptacao: adaptacaoPara(f, p.registro.indice?.[f.lang] ?? {}, deps.itens, { agora: deps.agora ?? 0, percurso: deps.percurso }),
    ...(ped.modoVoz ? { modoVoz: true } : {}),
    ...(interrupcaoAnterior ? { interrupcaoAnterior } : {}),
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

  let escutaAnterior: Evidencia[] = []
  // Se o jogador interrompeu o turno anterior deste NPC, descarta a parte cortada antes de montar contexto e observar eco/compreensão.
  if (ped.interrompeu) {
    const ant = p.turnos[ped.interrompeu.turno]
    if (ant?.modoVoz && !ant.escutaCortada && ant.cidade === f.cidade && ant.npc === f.id && ehUltimoTurnoDoNpc(p, f.cidade, f.id, ped.interrompeu.turno)) {
      const n = Math.max(0, Math.min(ant.resultado.resposta.fala.length - 1, Math.floor(ped.interrompeu.falasOuvidas)))
      escutaAnterior = registrarEscutaTurno(p, {
        turno: ped.interrompeu.turno, cidade: f.cidade, npc: f.id,
        indicesOuvidos: Array.from({ length: n }, (_, i) => i),
        cortada: true, trechoOuvido: ped.interrompeu.trechoOuvido,
      }, deps).evidencias
    }
  }

  const contexto = montarContexto(p, f, ped, deps)
  const t0 = Date.now()
  const doModelo = await deps.modelo({ ficha: f, historico: m.recentes.filter(x => x.texto).slice(-12), contexto, entrada: abrir ? ABRIR : entrada }).catch(() => null)
  const { r: r0, m: metricas } = doModelo ?? {
    r: respostaLocal({ ficha: f, memoria: m, entrada: abrir ? (SAUDACAO_LOCAL[f.lang] ?? 'こんにちは') : entrada, turno: m.turnos, sugestoes: sugestoesLocais(p, deps, ped), itens: deps.itens, pergunta: contexto.adaptacao?.pergunta ?? undefined }),
    m: { modelo: 'local', latenciaMs: Date.now() - t0, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'local' as const },
  }

  // Correção de frase já certa ("já estava certa") não chega ao jogador nem vira erro.
  const r: RespostaNpc = { ...r0, correcao: abrir ? [] : correcoesValidas(f.lang, r0.correcao, entrada) }
  if (!r.sugestoes.length) r.sugestoes = sugestoesLocais(p, deps, ped)

  const emPortugues = !abrir && fracaoNativa(f.lang, entrada) < 0.3 && parecePortuguesBr(entrada, f.lang)
  const evidencias = observarTurno(p.registro, {
    lang: f.lang, itens: deps.itens, conversa: '', npc: f.id, assunto: r.assunto || m.assuntos[0] || '', t: deps.agora,
    entrada: abrir ? '' : entrada, falasAnteriores: abrir ? [] : m.ultimasFalas, sugestoesMostradas: abrir ? [] : ped.sugestoesMostradas,
    camadas: ped.camadas, entendeu: r.entendeu, emPortugues, falasNovas: ped.modoVoz ? [] : r.fala,
  })
  if (!abrir) evidencias.push(...evidenciasDeOportunidade(p, f, entrada, evidencias, ped, deps))
  // Identidade e modalidade real de cada evidência do turno: o jogador digitou (ou falou); a fala do morador foi lida (ou ouvida no modo voz).
  const natural = r.reformulacao[0]?.orig || r.correcao[0]?.natural.orig || ''
  evidencias.forEach((e, k) => {
    e.tentativa = ped.turno
    e.id = `${ped.turno}#${k}`
    e.origem = 'conversa'
    e.canal = e.iniciativa === 'jogador' ? (ped.canal ?? 'escrita') : (ped.modoVoz ? 'escuta' : 'leitura')
    if (e.iniciativa === 'jogador') {
      e.acao = e.canal === 'fala' ? 'falou' : 'escreveu'
      if (e.apoios.includes('sugestao')) e.pista = ped.sugestoesMostradas.map(s => s.orig).join(' · ').slice(0, 160)
      else if (e.apoios.includes('eco')) e.pista = m.ultimasFalas.map(x => x.orig).join(' ').slice(0, 160)
      if (natural && natural !== entrada) e.natural = natural
    } else if (ped.modoVoz) {
      e.acao = 'ouviu'
    }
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
  m.recentes.push({ quem: 'npc', texto: ped.modoVoz ? '' : r.fala.map(x => x.orig).join(' ') })
  m.recentes.splice(0, Math.max(0, m.recentes.length - 12))
  // Em modo voz, ultimasFalas só é preenchido com o que for efetivamente ouvido (registrarEscutaTurno / interrompeu).
  m.ultimasFalas = ped.modoVoz ? [] : [...r.fala, ...r.reformulacao, ...r.ensino.map(({ orig, rom, pt }) => ({ orig, rom, pt }))]
  m.ultimoTurno = deps.agora
  conv.resumo = m.resumo

  const resultado: ResultadoTurno = { turno: ped.turno, resposta: r, evidencias: [...escutaAnterior, ...evidencias], venda, metricas, erros: { novos: structuredClone(novos), acertou: structuredClone(acertou) }, repetido: false }
  p.turnos[ped.turno] = {
    t: deps.agora,
    resultado,
    cidade: f.cidade,
    npc: f.id,
    conversa: conv.id,
    ...(ped.modoVoz ? { modoVoz: true, escutasRegistradas: [] } : {}),
  }
  const ids = Object.keys(p.turnos)
  if (ids.length > TETO_TURNOS_GUARDADOS) {
    for (const id of ids.sort((a, b) => p.turnos[a].t - p.turnos[b].t).slice(0, ids.length - TETO_TURNOS_GUARDADOS)) delete p.turnos[id]
  }
  return resultado
}

/**
 * Confirma os balões efetivamente ouvidos em um turno de voz (puro e idempotente).
 * Regra honesta: balão cortado no meio e balões seguintes da fila nunca viram evidência de escuta nem ultimasFalas.
 */
export function registrarEscutaTurno(
  p: Partida,
  escuta: PedidoEscutaTurno,
  deps: Pick<DepsTurno, 'fichas' | 'itens' | 'agora'>,
): ResultadoEscutaTurno {
  const salvo = p.turnos[escuta.turno]
  const f = deps.fichas[escuta.npc]
  if (!salvo || !salvo.modoVoz || !f || salvo.cidade !== escuta.cidade || salvo.npc !== escuta.npc || f.cidade !== escuta.cidade) {
    return { turno: escuta.turno, evidencias: [], repetido: false }
  }
  const falas = salvo.resultado.resposta.fala
  const jaRegistrados = new Set(salvo.escutasRegistradas ?? [])
  const jaCortada = Boolean(salvo.escutaCortada)
  const cortada = Boolean(escuta.cortada)
  const limite = cortada ? Math.max(0, falas.length - 1) : falas.length
  const solicitados = [...new Set(
    (Array.isArray(escuta.indicesOuvidos) ? escuta.indicesOuvidos : [])
      .filter(i => Number.isInteger(i) && i >= 0 && i < limite),
  )].sort((a, b) => a - b)

  const aceitos: number[] = []
  if (!jaCortada) {
    const combinados = new Set([...jaRegistrados, ...solicitados])
    for (let i = 0; i < limite; i++) {
      if (!combinados.has(i)) break
      if (!jaRegistrados.has(i)) aceitos.push(i)
    }
  }

  const m = relacao(p, f.cidade, f.id)
  const onde = `conversa:${f.id}:${salvo.resultado.resposta.assunto || m.assuntos[0] || 'livre'}`
  const conversa = salvo.conversa ?? ''
  const evidencias: Evidencia[] = []

  for (const indice of aceitos) {
    const fala = falas[indice]
    const tentativa = `${escuta.turno}:escuta:${indice}`
    const ids = acharItens(f.lang, deps.itens, fala.orig)
    ids.forEach((item, k) => {
      evidencias.push({
        item,
        nivel: 'visto',
        iniciativa: 'npc',
        apoios: [],
        t: deps.agora,
        onde,
        modo: 'exposicao',
        npc: f.id,
        trecho: fala.orig,
        conversa,
        tentativa,
        id: `${tentativa}#${k}`,
        origem: 'conversa',
        canal: 'escuta',
        acao: 'ouviu',
      })
    })
    jaRegistrados.add(indice)
  }

  salvo.escutasRegistradas = [...jaRegistrados].sort((a, b) => a - b)
  if (cortada && !jaCortada) {
    salvo.escutaCortada = true
    salvo.trechoOuvido = prefixoOuvido(falas[salvo.escutasRegistradas.length], escuta.trechoOuvido)
  }

  if (evidencias.length) {
    registrar(p.registro, evidencias)
    const conv = conversa ? p.conversas.find(c => c.id === conversa) : undefined
    if (conv) {
      for (const e of evidencias) {
        if (!conv.progresso.includes(e.item) && !conv.revisar.includes(e.item)) conv.revisar.push(e.item)
      }
    }
  }

  if (!jaCortada && ehUltimoTurnoDoNpc(p, f.cidade, f.id, escuta.turno)) {
    const completas = salvo.escutasRegistradas.map(i => falas[i]).filter(Boolean)
    const trecho = salvo.trechoOuvido ?? ''
    const ouvidas: Fala[] = [...completas, ...(trecho ? [{ orig: trecho, rom: '', pt: '' }] : [])]
    // A estimativa de um trecho parcial ajuda o contexto narrativo, mas não é
    // confirmação de escuta para o detector de eco/compreensão pedagógica.
    m.ultimasFalas = completas
    if (cortada || completas.length) ajustarRecenteNpc(m, ouvidas.map(x => x.orig).join(' ').trim())
  }

  const repetido = aceitos.length === 0 && (solicitados.some(i => jaRegistrados.has(i)) || (jaCortada && cortada))
  return { turno: escuta.turno, evidencias, repetido }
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
    // Apoio da frase inteira: estava numa sugestão aberta ou na fala anterior do morador?
    const alvo = a.alternativa?.orig ?? ''
    const apoios = !alvo ? [] : ped.sugestoesMostradas.some(s => contemFrase(f.lang, s.orig, alvo)) ? ['sugestao']
      : m.ultimasFalas.some(x => contemFrase(f.lang, x.orig, alvo)) ? ['eco'] : []
    const assistida = a.alternativa ? apoios.length > 0 : a.expressoes.every(id => doJogador.find(e => e.item === id)?.modo === 'assistida')
    const novo = (item: string, extra: Partial<Evidencia> = {}): Evidencia => ({
      item, iniciativa: 'jogador', t: deps.agora, onde, npc: f.id, conversa: '', trecho: entrada, objetivo: a.op.objetivo, resolveu: true,
      ...(assistida
        ? { nivel: 'entendido' as const, modo: 'assistida' as const, apoios: apoios.length ? apoios : ['sugestao'] }
        : { nivel: nivelAutonomo(p.registro, f.lang, item, f.id, onde), modo: 'autonoma' as const, apoios: [] }),
      ...extra,
    })
    if (!doJogador.some(e => e.item === a.op.objetivo)) out.push(novo(a.op.objetivo))
    if (a.alternativa) out.push(novo(idVariante(f.lang, a.alternativa.orig), { lang: f.lang, rotulo: a.alternativa.orig, pt: a.alternativa.pt }))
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
    mc.visitas = Math.max(mc.visitas, ml.visitas)
    for (const l of ml.lembrancas) if (!mc.lembrancas.some(x => x.texto === l.texto)) mc.lembrancas.push({ ...l, id: `m${mc.lembrancas.length + 100}` })
  }
  const ids = new Set(conta.conversas.map(c => c.id))
  for (const c of local.conversas) if (!ids.has(c.id)) conta.conversas.push(c)
  for (const [id, t] of Object.entries(local.turnos)) conta.turnos[id] ??= t
  return conta
}
