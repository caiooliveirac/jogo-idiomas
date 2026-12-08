// O que o perfil do idioma (da conta, comum a todos os moradores) pede a UM morador agora (sem DOM, sem rede).
// Entra no contexto curto do motor (turno.ts → prompt.ts) e na conversa local, pela mesma regra:
// repertório útil, dificuldade ou revisão pertinente, ocasião de novidade e a pergunta na medida.
// Privacidade: daqui só saem fatos do idioma (forma, apoio, dias). O que o jogador contou a outro morador
// continua na relação dele (memória por relação, motor.ts) e nunca passa por aqui.
import type { ItemCurriculo } from '../curriculo.ts'
import { contemPalavras, ehLatino, normalizar } from './escrita.ts'
import type { Adaptacao, Fala, Ficha, Oportunidade, Percurso } from './tipos.ts'
import { DIA_MS, type Indice, type IndiceItem } from './livro.ts'

const sozinho = (it?: IndiceItem) => Boolean(it && it.n[2] + it.n[3] > 0)

/** A frase contém a expressão? Alfabeto latino: palavra inteira; demais escritas: texto comparável. */
export function contemFrase(lang: string, texto: string, alvo: string): boolean {
  if (ehLatino(lang)) return contemPalavras(texto, alvo)
  const t = normalizar(lang, texto), a = normalizar(lang, alvo)
  return Boolean(a) && t.includes(a)
}

/** Itens da variante que o jogador criou ao resolver um objetivo com outras palavras (`x:<lang>:<frase>`). */
export const idVariante = (lang: string, frase: string) => `x:${lang}:${frase.normalize('NFC').toLowerCase().replace(/[\s.,!?;:«»"„“”'’、。！？،؟]+/gu, ' ').trim().slice(0, 60)}`

/** O jogador já faz isto sozinho? Vale o objetivo, uma das expressões ou uma variante dele para o mesmo objetivo. */
export function fazSozinho(ind: Indice, op: Oportunidade): boolean {
  if (sozinho(ind[op.objetivo]) || op.expressoes.some(id => sozinho(ind[id]))) return true
  return Object.entries(ind).some(([id, it]) => id.startsWith('x:') && it.o === op.objetivo && sozinho(it))
}

export interface AvaliacaoOportunidade {
  op: Oportunidade
  /** Expressões-alvo que apareceram na frase (ids). */
  expressoes: string[]
  /** Alternativa válida que resolveu a intenção sem a expressão-alvo. */
  alternativa: Fala | null
}

/**
 * A frase do jogador resolveu a intenção de alguma oportunidade deste morador? Resolve com a expressão-alvo
 * (item achado na frase) ou com uma alternativa válida ("Schwarz, bitte"): a intenção conta, a evidência da
 * expressão que ele NÃO usou fica como estava.
 */
export function avaliarOportunidades(f: Ficha, entrada: string, itensNaEntrada: readonly string[]): AvaliacaoOportunidade[] {
  const out: AvaliacaoOportunidade[] = []
  for (const op of f.oportunidades ?? []) {
    const expressoes = op.expressoes.filter(id => itensNaEntrada.includes(id))
    const alternativa = (op.alternativas ?? []).find(a => contemFrase(f.lang, entrada, a.orig)) ?? null
    if (expressoes.length || alternativa) out.push({ op, expressoes, alternativa: expressoes.length ? null : alternativa })
  }
  return out
}

/**
 * Assuntos deste morador, sem ninguém escrever frase por personagem: o que a ficha já diz (oportunidades, o que
 * ele vende), as unidades do percurso que ele abre e os objetivos que a cidade declara para ele (`assuntos`).
 */
function assuntosDe(f: Ficha, percurso?: Percurso, assuntos: readonly string[] = []) {
  const cans = new Set<string>()
  const diretos = new Set<string>()
  for (const op of f.oportunidades ?? []) { cans.add(op.objetivo); for (const e of op.expressoes) diretos.add(e) }
  for (const o of f.oferece ?? []) for (const id of o.exige) (id.includes('.can.') ? cans : diretos).add(id)
  for (const u of percurso?.unidades ?? []) if (u.npc === f.id) { for (const c of u.can) cans.add(c); for (const a of u.alvos) diretos.add(a) }
  for (const id of assuntos) if (id.includes('.can.')) cans.add(id)
  return { cans, diretos }
}

/** O jogador já cumpriu este objetivo sozinho? Vale o objetivo em si ou uma variante dele (frase própria). */
export function cumpreSozinho(ind: Indice, objetivo: string): boolean {
  return sozinho(ind[objetivo]) || Object.entries(ind).some(([id, it]) => id.startsWith('x:') && it.o === objetivo && sozinho(it))
}

export function adaptacaoPara(f: Ficha, ind: Indice, itens: readonly ItemCurriculo[], o: { agora: number; percurso?: Percurso; assuntos?: readonly string[] }): Adaptacao {
  const { cans, diretos } = assuntosDe(f, o.percurso, o.assuntos)
  const meus = itens.filter(i => !i.obsoleto && i.formas?.length && i.tipo !== 'can' && (diretos.has(i.id) || i.serve?.some(c => cans.has(c))))
    .sort((a, b) => a.ordem - b.ordem)
  // Objetivos que ele pode ver o jogador cumprir: primeiro o que ainda não sai sozinho, na ordem do currículo.
  const objetivos = itens.filter(i => i.tipo === 'can' && !i.obsoleto && cans.has(i.id))
    .sort((a, b) => Number(cumpreSozinho(ind, a.id)) - Number(cumpreSozinho(ind, b.id)) || a.ordem - b.ordem).slice(0, 4)
  const forma = (i: ItemCurriculo) => i.formas![0]
  const util = meus.filter(i => sozinho(ind[i.id])).sort((a, b) => (ind[b.id].tr ?? 0) - (ind[a.id].tr ?? 0)).slice(0, 6).map(forma)
  const rever: Adaptacao['rever'] = []
  for (const i of meus) {
    const it = ind[i.id]
    if (!it || rever.length >= 2) continue
    if (!sozinho(it) && it.n[1] > 0) rever.push({ forma: forma(i), porque: 'só usou com ajuda; dê a chance de dizer sozinho' })
    else if (sozinho(it) && o.agora - it.t >= 7 * DIA_MS) rever.push({ forma: forma(i), porque: `disse sozinho, mas não reencontra há ${Math.floor((o.agora - it.t) / DIA_MS)} dias` })
  }
  // Novidade só quando a base do assunto já sai sozinha: senão o morador consolida o que está em curso.
  const nova = util.length ? meus.find(i => !ind[i.id]) : undefined
  const ops = f.oportunidades ?? []
  // Puxa primeiro o que ele ainda não faz sozinho; depois, o que faz (com pergunta aberta).
  const op = ops.find(x => !fazSozinho(ind, x)) ?? ops[0]
  const porque = (ja: boolean) => (ja ? 'ele já faz isso sozinho' : 'ele ainda não fez isso sozinho')
  let pergunta: Adaptacao['pergunta'] = null
  if (op) {
    // A ficha declarou exemplos: servem de referência ao modelo e de fala à conversa local.
    const ja = fazSozinho(ind, op)
    pergunta = { objetivo: op.objetivo, situacao: op.situacao, estilo: ja ? 'aberta' : 'fechada', fala: ja ? op.aberta : op.fechada, simples: op.fechada, porque: porque(ja) }
  } else if (objetivos[0]) {
    // Sem exemplo escrito: o motor diz o objetivo e o estilo; a pergunta é do modelo, na voz do morador.
    const ja = cumpreSozinho(ind, objetivos[0].id)
    pergunta = { objetivo: objetivos[0].id, situacao: objetivos[0].titulo, estilo: ja ? 'aberta' : 'fechada', porque: porque(ja) }
  }
  return {
    util, rever, pergunta,
    novidade: nova ? { forma: forma(nova), pt: nova.pt ?? nova.titulo } : null,
    objetivos: objetivos.map(i => ({ id: i.id, titulo: i.titulo })),
  }
}
