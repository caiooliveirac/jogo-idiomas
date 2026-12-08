// Currículo versionado por idioma (07/12): o que o jogo se compromete a ensinar, com fonte, edição e seção.
// Sem DOM (T-03). Os dados ficam em `src/content/curriculo/<idioma>.ts`; a matriz em `docs/curriculo/`.
// Mede o que o jogo oferece, não certifica o jogador (T-15). Associação a exame feita por nós: `interpretacao: true`.
import type { Skill } from './pedagogia.ts'
import type { CityContent } from './types.ts'
import { LEVELS } from './types.ts'

/** de alemão · ja japonês · zh mandarim · arz árabe egípcio falado · ar árabe padrão (fuṣḥā) · fr francês · en inglês. */
export type IdiomaCurriculo = 'de' | 'ja' | 'zh' | 'arz' | 'ar' | 'fr' | 'en'

/**
 * can objetivo comunicativo · gram construção · voc grupo temático · esc escrita (kana, kanji, hanzi, alfabeto)
 * · pron pronúncia/tons · hab habilidade que se pratica fora do chat · lex palavra solta.
 */
export type TipoItem = 'can' | 'gram' | 'voc' | 'esc' | 'pron' | 'hab' | 'lex'
export const TIPOS_ITEM: readonly TipoItem[] = ['can', 'gram', 'voc', 'esc', 'pron', 'hab', 'lex']

/**
 * Id estável: `<idioma>.<tipo>.<slug>` (slug ascii kebab; em `lex` o lema na escrita nativa, ex. `ja.lex.駅`).
 * Nunca renomear nem reaproveitar: item retirado fica com `obsoleto: true`.
 */
export const ID_CURRICULO = /^(de|ja|zh|arz|ar|fr|en)\.(can|gram|voc|esc|pron|hab)\.[a-z0-9]+(-[a-z0-9]+)*$|^(de|ja|zh|arz|ar|fr|en)\.lex\.\S+$/u

export interface Fonte {
  id: string
  obra: string
  edicao: string
  editora: string
  /** Ausente quando não foi possível confirmar o ano na web. */
  ano?: number
  url?: string
  /** Para que serve aqui (ex.: "sequência principal", "exame", "referência oral"). */
  papel: string
}

/** Onde, na fonte, está o que o item cobre. `secao` é a unidade/lição/seção como a fonte a nomeia. */
export interface RefFonte { fonte: string; secao: string; nota?: string }

export type Exame = 'JLPT' | 'HSK' | 'ACTFL' | 'CEFR' | 'Goethe' | 'DELF' | 'Cambridge'

export interface RefExame {
  exame: Exame
  nivel: string
  /** Seção do exame ou do descritor (ex.: "聴解", "听力", "Speaking Novice High"). */
  secao?: string
  /** true = o exame não lista isso; a associação é leitura nossa. */
  interpretacao: boolean
  nota?: string
}

export type NivelCurriculo = 'A1' | 'A2' | 'B1'

export interface ItemCurriculo {
  id: string
  tipo: TipoItem
  /** O que o jogador consegue fazer/saber, em português, escrito por nós. */
  titulo: string
  nivel: NivelCurriculo
  /** Posição na sequência do idioma (sobe com a fonte principal). */
  ordem: number
  habilidades: Skill[]
  fontes: RefFonte[]
  exames?: RefExame[]
  /** Formas que contam como ocorrência (escrita nativa), romanização e sentido. Exemplos originais do jogo. */
  formas?: string[]
  romanizacao?: string[]
  pt?: string
  /** Itens `can` que este item serve. */
  serve?: string[]
  /** Conta para "preparação para viagem/vida no lugar". */
  viagem?: boolean
  /** Precisa de prática fora do chat (escuta sem legenda, leitura de placas reais, caligrafia). */
  foraDoChat?: boolean
  obsoleto?: true
}

export interface CurriculoIdioma {
  lang: IdiomaCurriculo
  /** `<lang>-AAAA.MM.n`; sobe a cada mudança de dados. */
  versao: string
  /** Cidade do jogo que serve este idioma. */
  cidade: string
  fontes: Fonte[]
  itens: ItemCurriculo[]
}

/** Grau de evidência de um item, do mais fraco ao mais forte. */
export type EvidenciaNivel = 'visto' | 'entendido' | 'recuperado' | 'reutilizado'
export const EVIDENCIA_NIVEIS: readonly EvidenciaNivel[] = ['visto', 'entendido', 'recuperado', 'reutilizado']
export type Iniciativa = 'jogador' | 'npc'

/** Registro de uma ocorrência de item (quem grava é o jogo; aqui só o formato). */
export interface EvidenciaCurriculo {
  item: string
  nivel: EvidenciaNivel
  iniciativa: Iniciativa
  /** Apoios usados naquele turno (glosa, romanização, sugestão, explicação em português). */
  apoios: string[]
  t: number
  /** Onde aconteceu: npc, nó ou conversa livre. */
  onde: string
}

/** Problemas de forma do currículo (ids, fontes citadas, duplicatas). Vazio = ok. */
export function validarCurriculo(c: CurriculoIdioma): string[] {
  const erros: string[] = []
  const fontes = new Set(c.fontes.map(f => f.id))
  const ids = new Set<string>()
  if (!new RegExp(`^${c.lang}-\\d{4}\\.\\d{2}\\.\\d+$`).test(c.versao)) erros.push(`versao fora do formato: ${c.versao}`)
  for (const it of c.itens) {
    if (!ID_CURRICULO.test(it.id)) erros.push(`id fora do formato: ${it.id}`)
    if (!it.id.startsWith(`${c.lang}.`)) erros.push(`id de outro idioma: ${it.id}`)
    if (it.id.split('.')[1] !== it.tipo) erros.push(`tipo não bate com o id: ${it.id}`)
    if (ids.has(it.id)) erros.push(`id repetido: ${it.id}`)
    ids.add(it.id)
    if (!it.fontes.length) erros.push(`sem fonte: ${it.id}`)
    for (const r of it.fontes) {
      if (!fontes.has(r.fonte)) erros.push(`fonte desconhecida em ${it.id}: ${r.fonte}`)
      if (!r.secao.trim()) erros.push(`fonte sem seção em ${it.id}`)
    }
  }
  for (const it of c.itens) for (const s of it.serve ?? []) if (!ids.has(s)) erros.push(`${it.id} serve item inexistente: ${s}`)
  return erros
}

/** Itens ativos de um tipo, na ordem da sequência. */
export const itensDe = (c: CurriculoIdioma, tipo?: TipoItem) =>
  c.itens.filter(i => !i.obsoleto && (!tipo || i.tipo === tipo)).sort((a, b) => a.ordem - b.ordem)

/** Um trecho de texto do jogo no idioma: quem fala e onde. */
export interface TrechoJogo { texto: string; onde: string; quem: Iniciativa }

/** Trechos de uma cidade (todas as falas, respostas, produções aceitas, lexicon e ajudas), sem DOM. */
export function trechosDaCidade(city: CityContent): TrechoJogo[] {
  const out: TrechoJogo[] = []
  for (const nivel of LEVELS) for (const [no, node] of Object.entries(city.dialog[nivel] ?? {})) {
    const onde = `${city.id}/${no}`
    for (const l of node.lines) out.push({ texto: l.de, onde, quem: 'npc' })
    for (const ch of node.choices) {
      out.push({ texto: ch.de, onde, quem: 'jogador' })
      for (const p of ch.producoes ?? []) out.push({ texto: p, onde, quem: 'jogador' })
      for (const r of ch.reply ?? []) out.push({ texto: r.de, onde, quem: 'npc' })
    }
  }
  for (const w of city.lexicon) out.push({ texto: w.de, onde: `${city.id}/lexicon`, quem: 'npc' })
  for (const t of Object.values(city.helpers)) if (t) out.push({ texto: t, onde: `${city.id}/ajuda`, quem: 'jogador' })
  return out
}

export interface Cobertura {
  item: string
  /** Lugares (cidade/nó) onde alguma forma aparece. */
  onde: string[]
  /** Alguma forma está numa resposta ou produção do jogador. */
  jogadorDiz: boolean
  /** Só casou por forma de 1 caractere (partícula, kanji solto): contagem aproximada. */
  aproximado: boolean
  /** Item sem `formas`: o jogo não consegue medir pelo texto. */
  semForma: boolean
}

/** Tira pontuação e espaços para comparar forma com fala ("はるとさんは、どこですか" contém "さんはどこですか"). */
export const normalizar = (s: string) => s.normalize('NFC').toLowerCase().replace(/[\s、。，,.！？!?「」『』…„“”"':;–—\-()«»،؟\u064b-\u0652\u0640’‘]/gu, '')
/**
 * Escrita com espaço entre palavras (alfabeto latino: alemão, francês…): a forma só conta como palavra inteira.
 * Sem isso, tirar os espaços faz "Rot, bitte" casar em "Brot, bitte" e "morgens" em "Morgen spielen".
 */
const LATINO = /\p{Script=Latin}/u
/**
 * Fronteira latino↔não-latino também separa palavra (#485): japonês não usa espaços, mas "ATMは駅の横…"
 * precisa oferecer " atm " como palavra inteira. Entre latinos (Brot/Rot) nada muda: a proteção continua.
 */
const FRONTEIRA_LATINA = /(?<=\p{Script=Latin})(?=\p{L})(?=\P{Script=Latin})|(?<=\p{L})(?<=\P{Script=Latin})(?=\p{Script=Latin})/gu
export const normalizarPalavras = (s: string) => ` ${s.normalize('NFC').toLowerCase().replace(FRONTEIRA_LATINA, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `
/** Fragmento pronto para comparar: latino vira " palavras ", o resto fica compacto. */
const prepararFragmento = (f: string) => LATINO.test(f) ? normalizarPalavras(f) : normalizar(f)
const tamanho = (f: string) => [...f.trim()].length
const fragmentos = (forma: string) => forma.split(/[〜~…]+/u).filter(f => normalizar(f)).map(prepararFragmento)
/** A fala (texto cru ou já preparado por `textoComparavel`) contém o fragmento preparado? */
export const textoComparavel = (s: string) => ({ compacto: normalizar(s), palavras: normalizarPalavras(s) })
const contem = (t: { compacto: string; palavras: string }, f: string) => f.startsWith(' ') ? t.palavras.includes(f) : t.compacto.includes(f)
/** A fala crua contém o fragmento preparado? Mesma regra da cobertura e do norte, para os testes de conteúdo. */
export const contemFragmento = (texto: string, f: string) => contem(textoComparavel(texto), f)

/** O que o texto do jogo já oferece de cada item (por forma escrita). Mede o texto, não o jogador (T-15). */
export function cobertura(c: CurriculoIdioma, trechos: TrechoJogo[]): Cobertura[] {
  const comparaveis = trechos.map(t => ({ t, cmp: textoComparavel(t.texto) }))
  return c.itens.filter(i => !i.obsoleto).map(it => {
    const frags = (it.formas ?? []).flatMap(fragmentos)
    // Objetivo (can) só conta por expressão de 3+ caracteres: pedaço curto de frase-modelo casa com qualquer fala.
    const longos = frags.filter(f => tamanho(f) > (it.tipo === 'can' ? 2 : 1))
    const usar = longos.length ? longos : frags
    const onde = new Set<string>()
    let jogadorDiz = false
    for (const { t, cmp } of comparaveis) if (usar.some(f => contem(cmp, f))) {
      onde.add(t.onde)
      if (t.quem === 'jogador') jogadorDiz = true
    }
    return { item: it.id, onde: [...onde].sort(), jogadorDiz, aproximado: !longos.length && frags.length > 0 && onde.size > 0, semForma: !frags.length }
  })
}

/** Lição = uma lição/unidade/módulo da fonte, com os itens que ela introduz. Derivada dos dados, nunca gravada. */
export interface LicaoCurriculo {
  /** `<idioma>.licao.<fonte>-<nn>` (ex.: `ja.licao.irodori-a1-05`). Estável enquanto a fonte não mudar de seção. */
  id: string
  fonte: string
  /** Seção da fonte sem o detalhe ("Lesson 5", "Módulo 3 · tópico 1"). */
  secao: string
  nivel: NivelCurriculo
  ordem: number
  itens: string[]
}

const secaoDaLicao = (s: string) => s.split(' · ').filter(p => !/^(Can-do|gramática|escrita|objetivo)/.test(p)).join(' · ')
const slugSecao = (s: string) => (s.match(/\d+/g) ?? ['0']).map(n => n.padStart(2, '0')).join('-')

/** Lições na ordem da sequência: agrupa os itens pela primeira fonte e pela seção dela. */
export function licoesDe(c: CurriculoIdioma): LicaoCurriculo[] {
  const porChave = new Map<string, LicaoCurriculo>()
  for (const it of itensDe(c)) {
    const ref = it.fontes[0]
    const secao = secaoDaLicao(ref.secao)
    const id = `${c.lang}.licao.${ref.fonte}-${slugSecao(secao)}`
    const l = porChave.get(id) ?? { id, fonte: ref.fonte, secao, nivel: it.nivel, ordem: it.ordem, itens: [] }
    l.itens.push(it.id)
    l.ordem = Math.min(l.ordem, it.ordem)
    porChave.set(id, l)
  }
  return [...porChave.values()].sort((a, b) => a.ordem - b.ordem)
}

export type EstadoLicao = 'nova' | 'em-curso' | 'firme'
export interface ProgressoLicao {
  licao: string
  estado: EstadoLicao
  /** Itens medidos pela conversa (sem os de prática fora do chat). */
  medidos: number
  porNivel: Record<EvidenciaNivel | 'nada', number>
  /** Itens ainda não recuperados sozinho: o que pedir ao mundo. */
  faltam: string[]
}

/** Fração de itens recuperados ou reutilizados para a lição contar como firme. */
export const FIRME = 0.8
const ORDEM_NIVEL: Record<EvidenciaNivel, number> = { visto: 1, entendido: 2, recuperado: 3, reutilizado: 4 }

/**
 * Progresso por lição a partir do maior nível de evidência de cada item (vem do registro da conta).
 * Aceita o `Map` de `niveisPorItem` (conversa/motor.ts) direto. Nada bloqueia (T-15): `proxima` é só a sugestão, a primeira lição ainda não firme na sequência.
 */
export function progressoLicoes(c: CurriculoIdioma, entrada: Record<string, EvidenciaNivel> | Map<string, EvidenciaNivel>) {
  const niveis: Record<string, EvidenciaNivel> = entrada instanceof Map ? Object.fromEntries(entrada) : entrada
  const foraDoChat = new Set(c.itens.filter(i => i.foraDoChat).map(i => i.id))
  const licoes = licoesDe(c).map((l): ProgressoLicao => {
    const medidos = l.itens.filter(i => !foraDoChat.has(i))
    const porNivel = { nada: 0, visto: 0, entendido: 0, recuperado: 0, reutilizado: 0 }
    for (const i of medidos) porNivel[niveis[i] ?? 'nada']++
    const firmes = porNivel.recuperado + porNivel.reutilizado
    const estado: EstadoLicao = medidos.length && firmes / medidos.length >= FIRME ? 'firme' : porNivel.nada === medidos.length ? 'nova' : 'em-curso'
    const faltam = medidos.filter(i => (ORDEM_NIVEL[niveis[i] as EvidenciaNivel] ?? 0) < ORDEM_NIVEL.recuperado)
    return { licao: l.id, estado, medidos: medidos.length, porNivel, faltam }
  })
  return { licoes, proxima: licoes.find(l => l.estado !== 'firme' && l.medidos > 0)?.licao }
}

/** Fragmentos que contam como presença de um item numa fala (a mesma regra da cobertura). */
export function fragmentosDoItem(it: ItemCurriculo): string[] {
  const frags = (it.formas ?? []).flatMap(fragmentos)
  const longos = frags.filter(f => tamanho(f) > (it.tipo === 'can' ? 2 : 1))
  return longos.length ? longos : frags
}

/** Cenas e moradores de uma cidade que declaram itens do currículo, por item. */
export function servidoPor(city: CityContent): Map<string, string[]> {
  const out = new Map<string, string[]>()
  const add = (id: string, onde: string) => { const l = out.get(id) ?? []; if (!l.includes(onde)) l.push(onde); out.set(id, l) }
  for (const nivel of LEVELS) for (const [no, node] of Object.entries(city.dialog[nivel] ?? {})) for (const id of node.curriculo ?? []) add(id, `${city.id}/${no}`)
  for (const npc of city.npcs) for (const id of npc.curriculo ?? []) add(id, `${city.id}/morador:${npc.id}`)
  return out
}

/**
 * O norte é verificável: toda cena da cidade declara o que ensina, todo id existe e, quando o item tem forma
 * escrita, a cena de fato a usa (em algum nível). Vazio = ok.
 */
export function conferirNorte(city: CityContent, c: CurriculoIdioma, extras: readonly CurriculoIdioma[] = []): string[] {
  const erros: string[] = []
  const porId = new Map([c, ...extras.filter(e => e.cidade === city.id)].flatMap(cur => cur.itens.map(i => [i.id, i] as const)))
  const nos = new Set(LEVELS.flatMap(n => Object.keys(city.dialog[n] ?? {})))
  for (const no of nos) {
    const ids = new Set(LEVELS.flatMap(n => city.dialog[n]?.[no]?.curriculo ?? []))
    if (!ids.size) { erros.push(`${city.id}/${no}: cena sem \`curriculo\` (o que ela ensina?)`); continue }
    const cmps = trechosDaCidade({ ...city, lexicon: [], helpers: { repeat: '', slow: '' },
      dialog: Object.fromEntries(LEVELS.map(n => [n, city.dialog[n]?.[no] ? { [no]: city.dialog[n][no] } : {}])) as CityContent['dialog'] }).map(t => textoComparavel(t.texto))
    // Cada fala separada ("\n" não é espaço): forma latina não casa emendando o fim de uma fala com o começo da outra.
    const texto = { compacto: cmps.map(t => t.compacto).join('|'), palavras: cmps.map(t => t.palavras).join('\n') }
    for (const id of ids) {
      const it = porId.get(id)
      if (!it) { erros.push(`${city.id}/${no}: item inexistente ${id}`); continue }
      const frags = fragmentosDoItem(it)
      if (frags.length && !frags.some(f => contem(texto, f))) erros.push(`${city.id}/${no}: declara ${id} mas nenhuma forma dele aparece na cena`)
    }
  }
  for (const npc of city.npcs) for (const id of npc.curriculo ?? []) if (!porId.has(id)) erros.push(`${city.id}/morador:${npc.id}: item inexistente ${id}`)
  return erros
}
