// Livro de aprendizado da conta, por idioma (sem DOM, sem rede). Duas camadas, alimentadas pelo mesmo fluxo de
// evidências (conversa livre, cenas de missão, prática do Caderno, revisão):
// - Índice (compacto, vai com a partida para o aparelho): por item, contagens por grau, primeira e última vez,
//   canais em que já saiu sozinho e o maior intervalo vencido por uma recuperação independente.
// - Livro (detalhe, fica na conta): marcos com o trecho que os prova, exemplos consultáveis, contagens por dia,
//   episódios e amostras por habilidade. Sobrevive à janela de evidências cruas do motor.
// Regra honesta (T-15): resposta pertinente sugere compreensão; domínio de uma forma exige a forma na produção.
import type { EvidenciaNivel } from '../curriculo.ts'
import type { CanalEvidencia, Evidencia, OrigemEvidencia } from './tipos.ts'

export const DIA_MS = 86_400_000

/** contato = viu/ouviu · apoio = usou com ajuda · recuperacao = disse sozinho · reutilizacao = sozinho, em outro contexto. */
export type Grau = 'contato' | 'apoio' | 'recuperacao' | 'reutilizacao'
export const GRAUS: readonly Grau[] = ['contato', 'apoio', 'recuperacao', 'reutilizacao']
export type Habilidade = 'leitura' | 'escuta' | 'fala' | 'escrita' | 'interacao'
export const HABILIDADES: readonly Habilidade[] = ['leitura', 'escuta', 'fala', 'escrita', 'interacao']
export const ORIGENS: readonly OrigemEvidencia[] = ['conversa', 'missao', 'caderno', 'revisao']
/** Dias que uma recuperação independente precisa vencer para o jogo dizer "lembrou depois de sete dias". */
export const DIAS_LEMBROU = 7

/** Idioma de uma evidência: id do currículo (`de.lex.Milch`) ou item próprio (`v:de:tüte`, `x:de:…`, `m:de:…`). */
export const langDe = (e: Pick<Evidencia, 'item' | 'lang'>): string => e.lang ?? langDoItem(e.item)
export const langDoItem = (item: string): string => (/^[vxm]:/.test(item) ? item.split(':')[1] : item.split('.')[0]) ?? ''
export const grauDe = (e: Pick<Evidencia, 'modo' | 'nivel'>): Grau =>
  e.modo === 'exposicao' ? 'contato' : e.modo === 'assistida' ? 'apoio' : e.nivel === 'reutilizado' ? 'reutilizacao' : 'recuperacao'
/** Modalidade real. Registro antigo (só conversa livre, que só tinha teclado): o que o jogador produziu foi escrito. */
export const canalDe = (e: Pick<Evidencia, 'canal' | 'iniciativa'>): CanalEvidencia => e.canal ?? (e.iniciativa === 'jogador' ? 'escrita' : 'leitura')
export const origemDe = (e: Pick<Evidencia, 'origem'>): OrigemEvidencia => e.origem ?? 'conversa'
/** Identidade estável; registro antigo ganha uma derivada do que ele guarda (a mesma do reenvio antigo). */
export const idEvidencia = (e: Evidencia): string => e.id ?? `l:${e.t}:${e.item}:${e.nivel}:${e.npc}`
export const tentativaDe = (e: Evidencia): string => e.tentativa ?? `l:${e.conversa || e.npc}:${e.t}`
const contexto = (e: Evidencia) => `${e.npc}|${e.onde}`

// ───────────────────────── Índice ─────────────────────────

export interface IndiceItem {
  /** Contagens: contato, apoio, recuperação, reutilização. */
  n: [number, number, number, number]
  /** Primeiro e último encontro (ms). */
  t0: number
  t: number
  /** Já respondeu ao sentido de uma fala que trazia o item (compreensão sugerida, não domínio). */
  e?: 1
  /** Última recuperação independente e maior intervalo (dias) entre um encontro e a recuperação seguinte. */
  tr?: number
  i?: number
  /** Canais em que já produziu sozinho. */
  c?: CanalEvidencia[]
  /** Contextos (morador|lugar) das recuperações independentes, os mais recentes. */
  x?: string[]
  /** Item fora do currículo: rótulo, sentido e objetivo a que serve. */
  f?: string
  p?: string
  o?: string
}
export type Indice = Record<string, IndiceItem>

const TETO_CONTEXTOS = 6

/** Soma uma evidência ao índice. Devolve se o item chegou a este grau agora e o intervalo vencido (dias). */
export function indexar(ind: Indice, e: Evidencia): { novo: boolean; intervalo: number } {
  const g = GRAUS.indexOf(grauDe(e))
  const it = (ind[e.item] ??= { n: [0, 0, 0, 0], t0: e.t, t: 0 })
  const tinha = it.n[0] + it.n[1] + it.n[2] + it.n[3] > 0
  const novo = it.n[g] === 0
  it.n[g]++
  let intervalo = 0
  if (g === 0 && e.nivel === 'entendido') it.e = 1
  if (g >= 2) {
    // Intervalo vencido: do último encontro (qualquer grau) até esta recuperação observada.
    intervalo = tinha && e.t > it.t ? Math.floor((e.t - it.t) / DIA_MS) : 0
    it.i = Math.max(it.i ?? 0, intervalo)
    it.tr = Math.max(it.tr ?? 0, e.t)
    const canal = canalDe(e)
    if (!it.c?.includes(canal)) it.c = [...(it.c ?? []), canal]
    const ctx = contexto(e)
    if (!it.x?.includes(ctx)) it.x = [...(it.x ?? []), ctx].slice(-TETO_CONTEXTOS)
  }
  it.t0 = Math.min(it.t0, e.t)
  it.t = Math.max(it.t, e.t)
  if (e.rotulo) it.f = e.rotulo.slice(0, 80)
  if (e.pt) it.p = e.pt.slice(0, 120)
  if (e.objetivo && /^x:/.test(e.item)) it.o = e.objetivo
  return { novo, intervalo }
}

export const grauDoIndice = (it: IndiceItem): Grau => (it.n[3] ? 'reutilizacao' : it.n[2] ? 'recuperacao' : it.n[1] ? 'apoio' : 'contato')
export const nivelDoIndice = (it: IndiceItem): EvidenciaNivel =>
  it.n[3] ? 'reutilizado' : it.n[2] ? 'recuperado' : it.n[1] || it.e ? 'entendido' : 'visto'
/** Já disse sozinho em outro contexto que não este? (reutilização = outro morador ou outro assunto). */
export const jaDisseEmOutroContexto = (it: IndiceItem | undefined, npc: string, onde: string): boolean =>
  Boolean(it?.x?.length) && !it!.x!.includes(`${npc}|${onde}`)
export const lembrouDepoisDe = (it: IndiceItem | undefined, dias = DIAS_LEMBROU): boolean => (it?.i ?? 0) >= dias

// ───────────────────────── Livro (detalhe) ─────────────────────────

export interface Marco {
  t: number
  /** Id da evidência que o prova. */
  ev: string
  trecho: string
  onde: string
  npc: string
  canal: CanalEvidencia
  origem: OrigemEvidencia
  apoios: string[]
  /** Para `lembrou7`: intervalo vencido, em dias. */
  dias?: number
  /** 'modelo' = o morador reconheceu a intenção sem a frase-modelo (não prova forma nenhuma). */
  juiz?: 'modelo'
}
export type NomeMarco = Grau | 'lembrou7'
export const MARCOS: readonly NomeMarco[] = ['contato', 'apoio', 'recuperacao', 'reutilizacao', 'lembrou7']

export interface Exemplo {
  ev: string
  tentativa: string
  t: number
  grau: Grau
  canal: CanalEvidencia
  origem: OrigemEvidencia
  npc: string
  onde: string
  trecho: string
  apoios: string[]
  natural?: string
  pista?: string
  objetivo?: string
  resolveu?: boolean
  acao?: string
  juiz?: 'modelo'
}
export interface DetalheItem {
  /** Último encontro (para medir o intervalo vencido pela recuperação seguinte). */
  u: number
  marcos: Partial<Record<NomeMarco, Marco>>
  exemplos: Exemplo[]
}

/** Uma ação do jogador com tudo que ela provou (ou só mostrou). */
export interface Episodio {
  id: string
  t: number
  origem: OrigemEvidencia
  canal: CanalEvidencia
  npc: string
  onde: string
  trecho: string
  acao?: string
  apoios: string[]
  objetivo?: string
  resolveu?: boolean
  natural?: string
  pista?: string
  itens: [string, Grau][]
}

export interface Dia {
  /** Tentativas do dia e por origem. */
  t: number
  o: Partial<Record<OrigemEvidencia, number>>
  /** Evidências por grau. */
  g: [number, number, number, number]
  /** Itens que chegaram ao grau pela primeira vez neste dia. */
  n: [number, number, number, number]
  /** Recuperações que venceram sete dias ou mais. */
  l7: number
}

export interface Amostras { contato: number; apoio: number; sozinho: number; ultimo: number }

export interface Livro {
  v: 1
  lang: string
  itens: Record<string, DetalheItem>
  /** Chave: dia (t / DIA_MS, inteiro). */
  dias: Record<string, Dia>
  episodios: Episodio[]
  /** Tentativas já aplicadas (reenvio não conta de novo). */
  vistos: string[]
  hab: Record<Habilidade, Amostras>
  evidencias: number
  tentativas: number
}

const TETO_EXEMPLOS = 6
const TETO_EPISODIOS = 1500
const TETO_VISTOS = 4000
const amostrasVazias = (): Amostras => ({ contato: 0, apoio: 0, sozinho: 0, ultimo: 0 })
const diaVazio = (): Dia => ({ t: 0, o: {}, g: [0, 0, 0, 0], n: [0, 0, 0, 0], l7: 0 })

export const livroVazio = (lang: string): Livro => ({
  v: 1, lang, itens: {}, dias: {}, episodios: [], vistos: [],
  hab: { leitura: amostrasVazias(), escuta: amostrasVazias(), fala: amostrasVazias(), escrita: amostrasVazias(), interacao: amostrasVazias() },
  evidencias: 0, tentativas: 0,
})

export function normalizarLivro(raw: unknown, lang: string): Livro {
  const o = raw as Partial<Livro> | null
  const v = livroVazio(lang)
  if (!o || o.v !== 1 || typeof o.itens !== 'object') return v
  for (const h of HABILIDADES) v.hab[h] = { ...v.hab[h], ...(o.hab?.[h] ?? {}) }
  return { ...v, itens: o.itens ?? {}, dias: o.dias ?? {}, episodios: [...(o.episodios ?? [])], vistos: [...(o.vistos ?? [])], evidencias: o.evidencias ?? 0, tentativas: o.tentativas ?? 0 }
}

const cortar = (s: string | undefined, n: number) => (s ?? '').slice(0, n)

function exemploDe(e: Evidencia): Exemplo {
  return {
    ev: idEvidencia(e), tentativa: tentativaDe(e), t: e.t, grau: grauDe(e), canal: canalDe(e), origem: origemDe(e), npc: e.npc, onde: e.onde,
    trecho: cortar(e.trecho, 200), apoios: e.apoios.slice(0, 6),
    ...(e.natural ? { natural: cortar(e.natural, 200) } : {}), ...(e.pista ? { pista: cortar(e.pista, 160) } : {}),
    ...(e.objetivo ? { objetivo: e.objetivo } : {}), ...(e.resolveu !== undefined ? { resolveu: e.resolveu } : {}), ...(e.acao ? { acao: e.acao } : {}),
    ...(e.juiz ? { juiz: e.juiz } : {}),
  }
}
const marcoDe = (e: Evidencia, dias?: number): Marco => ({
  t: e.t, ev: idEvidencia(e), trecho: cortar(e.trecho, 200), onde: e.onde, npc: e.npc, canal: canalDe(e), origem: origemDe(e), apoios: e.apoios.slice(0, 6),
  ...(dias !== undefined ? { dias } : {}), ...(e.juiz ? { juiz: e.juiz } : {}),
})

/** Que habilidade a tentativa amostrou, e com que força (0 contato, 1 apoio, 2 sozinho). */
function amostrasDaTentativa(evs: readonly Evidencia[]): Partial<Record<Habilidade, number>> {
  const out: Partial<Record<Habilidade, number>> = {}
  const subir = (h: Habilidade, n: number) => { out[h] = Math.max(out[h] ?? 0, n) }
  for (const e of evs) {
    const canal = canalDe(e), g = grauDe(e)
    const forca = g === 'contato' ? 0 : g === 'apoio' ? 1 : 2
    if (e.iniciativa === 'jogador') {
      if (canal === 'escrita' || canal === 'fala') {
        subir(canal, forca)
        // Interação: produziu numa troca ao vivo com um morador (não numa ficha de prática).
        if (origemDe(e) === 'conversa' || (origemDe(e) === 'missao' && e.npc)) subir('interacao', forca)
      } else if (canal === 'escolha') subir('leitura', Math.min(forca, 1)) // escolher entre opções lidas é reconhecimento
      else subir(canal, forca)
    } else if (canal === 'escuta') subir('escuta', e.nivel === 'entendido' ? (e.apoios.length ? 1 : 2) : 0)
    // Leu a fala do morador: respondeu ao sentido sem tradução à vista = leu sozinho; com tradução = apoio.
    else subir('leitura', e.nivel === 'entendido' ? (e.apoios.includes('traducao') ? 1 : 2) : 0)
  }
  return out
}

/**
 * Aplica evidências ao livro. Tentativa já vista é ignorada inteira (reenvio, dois aparelhos, reinício).
 * Devolve só as evidências aceitas, para o chamador indexar e guardar na janela do motor.
 */
export function registrarNoLivro(livro: Livro, evs: readonly Evidencia[]): Evidencia[] {
  const vistos = new Set(livro.vistos)
  const grupos = new Map<string, Evidencia[]>()
  for (const e of evs) {
    if (langDe(e) !== livro.lang) continue
    const k = tentativaDe(e)
    if (vistos.has(k)) continue
    const g = grupos.get(k) ?? []
    g.push(e)
    grupos.set(k, g)
  }
  const aceitas: Evidencia[] = []
  for (const [k, grupo] of [...grupos].sort((a, b) => a[1][0].t - b[1][0].t)) {
    livro.vistos.push(k)
    livro.tentativas++
    const principal = grupo.find(e => e.iniciativa === 'jogador') ?? grupo[0]
    const dia = (livro.dias[String(Math.floor(principal.t / DIA_MS))] ??= diaVazio())
    dia.t++
    dia.o[origemDe(principal)] = (dia.o[origemDe(principal)] ?? 0) + 1
    const itens: [string, Grau][] = []
    for (const e of grupo) {
      const grau = grauDe(e), g = GRAUS.indexOf(grau)
      const d = (livro.itens[e.item] ??= { u: 0, marcos: {}, exemplos: [] })
      livro.evidencias++
      dia.g[g]++
      if (!d.marcos[grau]) { d.marcos[grau] = marcoDe(e); dia.n[g]++ }
      if (g >= 2 && d.u && e.t > d.u) {
        const dias = Math.floor((e.t - d.u) / DIA_MS)
        if (dias >= DIAS_LEMBROU) {
          dia.l7++
          if (!d.marcos.lembrou7 || dias > (d.marcos.lembrou7.dias ?? 0)) d.marcos.lembrou7 = marcoDe(e, dias)
        }
      }
      d.u = Math.max(d.u, e.t)
      d.exemplos.push(exemploDe(e))
      while (d.exemplos.length > TETO_EXEMPLOS) {
        // Sai primeiro o contato mais antigo (sobram os dois mais recentes); depois a produção mais antiga.
        const contatos = d.exemplos.filter(x => x.grau === 'contato')
        const sai = contatos.length > 2 ? contatos[0] : d.exemplos.find(x => x.grau !== 'contato') ?? d.exemplos[0]
        d.exemplos.splice(d.exemplos.indexOf(sai), 1)
      }
      if (itens.length < 12 && !itens.some(([id, gr]) => id === e.item && gr === grau)) itens.push([e.item, grau])
      aceitas.push(e)
    }
    for (const [h, forca] of Object.entries(amostrasDaTentativa(grupo)) as [Habilidade, number][]) {
      const a = livro.hab[h]
      if (forca === 2) a.sozinho++; else if (forca === 1) a.apoio++; else a.contato++
      a.ultimo = Math.max(a.ultimo, principal.t)
    }
    livro.episodios.push({
      id: k, t: principal.t, origem: origemDe(principal), canal: canalDe(principal), npc: principal.npc, onde: principal.onde,
      trecho: cortar(principal.trecho, 200), apoios: principal.apoios.slice(0, 6), itens,
      ...(principal.acao ? { acao: principal.acao } : {}), ...(principal.objetivo ? { objetivo: principal.objetivo } : {}),
      ...(principal.resolveu !== undefined ? { resolveu: principal.resolveu } : {}),
      ...(principal.natural ? { natural: cortar(principal.natural, 200) } : {}), ...(principal.pista ? { pista: cortar(principal.pista, 160) } : {}),
    })
  }
  if (grupos.size) {
    const fora = livro.episodios.length > 1 && livro.episodios.at(-1)!.t < livro.episodios.at(-2)!.t
    if (fora || grupos.size > 1) livro.episodios.sort((a, b) => a.t - b.t)
    if (livro.episodios.length > TETO_EPISODIOS) livro.episodios.splice(0, livro.episodios.length - TETO_EPISODIOS)
    if (livro.vistos.length > TETO_VISTOS) livro.vistos.splice(0, livro.vistos.length - TETO_VISTOS)
  }
  return aceitas
}

/** Quais tentativas destas evidências o livro ainda não tem (para o servidor responder o que aceitou). */
export function tentativasNovas(livro: Livro, evs: readonly Evidencia[]): Set<string> {
  const vistos = new Set(livro.vistos)
  return new Set(evs.filter(e => langDe(e) === livro.lang).map(tentativaDe).filter(k => !vistos.has(k)))
}

// ───────────────────────── Leituras ─────────────────────────

export interface Conquista { item: string; marco: NomeMarco; m: Marco }
export interface ResumoPeriodo {
  dias: number
  diasAtivos: number
  tentativas: number
  porOrigem: Record<OrigemEvidencia, number>
  /** Evidências por grau e itens que chegaram a cada grau pela primeira vez. */
  graus: [number, number, number, number]
  novos: [number, number, number, number]
  lembrou7: number
  /** Marcos do período, do mais recente ao mais antigo (cada um abre "Como o jogo sabe?"). */
  conquistas: Conquista[]
}

/** O que mudou nos últimos `dias` dias (7 ou 30): contagens dos baldes diários e marcos datados no período. */
export function resumoPeriodo(livro: Livro, agora: number, dias: number, teto = 12): ResumoPeriodo {
  const hoje = Math.floor(agora / DIA_MS)
  const r: ResumoPeriodo = { dias, diasAtivos: 0, tentativas: 0, porOrigem: { conversa: 0, missao: 0, caderno: 0, revisao: 0 }, graus: [0, 0, 0, 0], novos: [0, 0, 0, 0], lembrou7: 0, conquistas: [] }
  for (const [k, d] of Object.entries(livro.dias)) {
    const n = Number(k)
    if (n <= hoje - dias || n > hoje) continue
    r.diasAtivos++
    r.tentativas += d.t
    r.lembrou7 += d.l7
    for (const o of ORIGENS) r.porOrigem[o] += d.o[o] ?? 0
    for (let i = 0; i < 4; i++) { r.graus[i] += d.g[i]; r.novos[i] += d.n[i] }
  }
  const inicio = (hoje - dias + 1) * DIA_MS
  for (const [item, d] of Object.entries(livro.itens)) {
    for (const marco of ['lembrou7', 'reutilizacao', 'recuperacao', 'apoio'] as const) {
      const m = d.marcos[marco]
      if (m && m.t >= inicio && m.t <= agora + DIA_MS) r.conquistas.push({ item, marco, m })
    }
  }
  const peso: Record<NomeMarco, number> = { lembrou7: 4, reutilizacao: 3, recuperacao: 2, apoio: 1, contato: 0 }
  r.conquistas.sort((a, b) => b.m.t - a.m.t || peso[b.marco] - peso[a.marco])
  r.conquistas = r.conquistas.slice(0, teto)
  return r
}

/** Página do histórico: episódios do mais recente ao mais antigo, antes de `antes` (ms). */
export function paginaDoHistorico(livro: Livro, o: { antes?: number; limite?: number; origem?: OrigemEvidencia; item?: string } = {}): { episodios: Episodio[]; proximo: number | null } {
  const limite = Math.min(60, Math.max(1, o.limite ?? 20))
  const out: Episodio[] = []
  let proximo: number | null = null
  for (let i = livro.episodios.length - 1; i >= 0; i--) {
    const ep = livro.episodios[i]
    if (o.antes !== undefined && ep.t >= o.antes) continue
    if (o.origem && ep.origem !== o.origem) continue
    if (o.item && !ep.itens.some(([id]) => id === o.item)) continue
    if (out.length === limite) { proximo = out.at(-1)!.t; break }
    out.push(ep)
  }
  return { episodios: out, proximo }
}

/** Junta episódios vindos da conta nos do aparelho (por id), em ordem de tempo. */
export function juntarEpisodios(livro: Livro, novos: readonly Episodio[], teto = 400) {
  const ids = new Set(livro.episodios.map(e => e.id))
  for (const e of novos) if (!ids.has(e.id)) livro.episodios.push(e)
  livro.episodios.sort((a, b) => a.t - b.t)
  if (livro.episodios.length > teto) livro.episodios.splice(0, livro.episodios.length - teto)
}
