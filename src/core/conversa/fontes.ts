// Evidências que nascem fora da conversa livre (sem DOM, sem rede, sem chamada paga): resposta numa cena de
// missão, prática do Caderno ("tentar em outra situação") e revisão. Mesmo formato do motor, com identidade
// estável (`tentativa`), modalidade real e o que explica o resultado: objetivo, situação, pista e ação.
// Três coisas ficam separadas: o objetivo comunicativo (item `can`, resolveu ou não), a expressão empregada
// (itens achados NA frase do jogador) e a conclusão da missão (`m:`), que não prova expressão nenhuma.
import type { ItemCurriculo } from '../curriculo.ts'
import { ehLatino, normalizar, normalizarLatino } from './escrita.ts'
import { acharItens, nivelAutonomo, type RegistroAprendizado } from './motor.ts'
import type { CanalEvidencia, Evidencia, Fala, Ficha, OrigemEvidencia } from './tipos.ts'
import type { CityContent, Level } from '../types.ts'
import { LEVELS } from '../types.ts'
import { contemFrase, idVariante } from './adaptacao.ts'
import type { Grau } from './livro.ts'
import { avaliarCloze, criarClozeDeVocab, type ClozeExercise } from '../cloze.ts'
import type { VocabEntry } from '../vocab.ts'

/** Ajudas que mostram a forma pedida: com elas, produzir não é recuperar. Tradução da fala do morador não mostra. */
const REVELAM = new Set(['escolha-guiada', 'painel', 'escolha', 'copiou-opcao', 'sugestao', 'eco', 'revelou', 'copiou', 'viu-alvo'])
/** Janela em que ter acabado de ver a forma-alvo ainda é contexto da tentativa (2 min). */
export const VIU_ALVO_MS = 120_000

export interface CenaRespondida {
  t: number
  cena: string
  npc: string
  texto: string
  entrada: 'escolha' | 'escrita' | 'fala'
  producao: boolean
  ok: boolean
  assists: string[]
}

const carimbar = (evs: Evidencia[], tentativa: string): Evidencia[] => evs.map((e, k) => ({ ...e, tentativa, id: `${tentativa}#${k}` }))

/**
 * Resposta do jogador numa cena de missão. Tocar numa opção é uso com apoio (ele leu e escolheu); digitar ou
 * dizer uma variante que não estava na tela é recuperação, no canal em que ela de fato entrou.
 */
export function evidenciasDeCena(reg: RegistroAprendizado, c: CenaRespondida, o: {
  lang: string; itens: readonly ItemCurriculo[]; cidade: string; objetivos: readonly string[]; tentativa: string
}): Evidencia[] {
  const onde = `${o.cidade}/${c.cena}`
  const canal: CanalEvidencia = c.entrada
  const objetivos = o.objetivos.filter(id => id.includes('.can.')).slice(0, 2)
  const base = {
    t: c.t, onde, npc: c.npc, conversa: '', trecho: c.texto, iniciativa: 'jogador' as const, origem: 'missao' as const, canal,
    acao: c.entrada === 'escolha' ? 'escolheu' : c.entrada === 'fala' ? 'falou' : 'escreveu', ...(objetivos[0] ? { objetivo: objetivos[0] } : {}),
  }
  if (!c.ok) {
    // Não resolveu: fica o contato com o objetivo (a tentativa aparece no histórico), sem evidência de forma.
    return carimbar(objetivos.map(item => ({ ...base, item, nivel: 'visto' as const, modo: 'exposicao' as const, apoios: c.assists, resolveu: false })), o.tentativa)
  }
  const tocou = c.entrada === 'escolha'
  const assistida = tocou || !c.producao
  const apoios = [...new Set([...(tocou ? ['escolha'] : !c.producao ? ['copiou-opcao'] : []), ...c.assists.filter(a => assistida || !REVELAM.has(a))])]
  const achados = acharItens(o.lang, o.itens, c.texto).slice(0, 8)
  const um = (item: string): Evidencia => ({
    ...base, item, resolveu: true, apoios,
    ...(assistida ? { nivel: 'entendido' as const, modo: 'assistida' as const } : { nivel: nivelAutonomo(reg, o.lang, item, c.npc, onde), modo: 'autonoma' as const }),
  })
  return carimbar([...achados.map(um), ...objetivos.filter(id => !achados.includes(id)).map(um)], o.tentativa)
}

/** Capítulo ou missão concluída: fato do jogo, guardado à parte do que o jogador disse para chegar lá. */
export function evidenciaDeMissao(o: { lang: string; cidade: string; missao: string; titulo: string; t: number }): Evidencia[] {
  const tentativa = `m-${o.cidade}-${o.missao}`
  return carimbar([{
    item: `m:${o.lang}:${o.cidade}:${o.missao}`, lang: o.lang, nivel: 'visto', modo: 'exposicao', iniciativa: 'jogador', apoios: [], t: o.t,
    onde: `${o.cidade}/${o.missao}`, npc: '', conversa: '', trecho: o.titulo, origem: 'missao', canal: 'escolha', acao: 'concluiu', rotulo: o.titulo,
  }], tentativa)
}

/**
 * Prática de palavras da lista do nível (core/lista-alvo.ts), que já alimenta a revisão espaçada: aqui ela
 * entra também no perfil da conta. Ver o sentido de uma palavra nova é contato; escolher o sentido certo entre
 * opções é reconhecimento (apoio); escrever a palavra a partir do português é recuperação por escrito.
 */
export function evidenciaDePalavra(reg: RegistroAprendizado, o: {
  lang: string; chave: string; termo: string; pt: string; tipo: 'conhecer' | 'reconhecer' | 'lembrar'; acertou: boolean; t: number; tentativa: string
}): Evidencia[] {
  const item = `v:${o.chave}`
  const base = {
    item, lang: o.lang, t: o.t, onde: 'caderno:lista', npc: 'caderno', conversa: '', trecho: o.termo, rotulo: o.termo, pt: o.pt, origem: 'revisao' as const,
    iniciativa: 'jogador' as const, resolveu: o.acertou,
  }
  const ev: Evidencia = o.tipo === 'lembrar' && o.acertou
    ? { ...base, nivel: nivelAutonomo(reg, o.lang, item, 'caderno', 'caderno:lista'), modo: 'autonoma', apoios: [], canal: 'escrita', acao: 'escreveu', pista: o.pt }
    : o.tipo === 'reconhecer' && o.acertou
      ? { ...base, nivel: 'entendido', modo: 'assistida', apoios: ['escolha'], canal: 'escolha', acao: 'escolheu' }
      : { ...base, nivel: 'visto', modo: 'exposicao', apoios: [], canal: o.tipo === 'lembrar' ? 'escrita' : 'leitura', acao: o.tipo === 'conhecer' ? 'leu' : 'tentou' }
  return carimbar([ev], o.tentativa)
}

// ───────────────────────── Prática do Caderno ─────────────────────────

export interface Situacao {
  /** Estável: `<cidade>/<nó>`, `op:<morador>:<objetivo>`, `item:<id>` ou o id do cloze (`lacuna`). */
  id: string
  tipo: 'cena' | 'oportunidade' | 'traducao' | 'lacuna'
  cidade: string
  npc: string
  /** O que o morador diz antes (conteúdo real da cidade); nulo quando o pedido é só "diga em…". */
  deixa: Fala | null
  /** Pedido em português, mostrado acima do campo. */
  pedido: string
  objetivo?: string
  /** Item praticado. */
  alvo: string
  /** Quem fala a deixa (id do conteúdo), para tocar o áudio que já existe. */
  quem?: string
  /** Respostas que resolvem a intenção (da cena, da oportunidade ou as formas do item). */
  aceitas: Fala[]
  /**
   * Só em `lacuna`: o exercício de cloze (`cloze.ts`) tirado de uma frase real da palavra. A tela mostra
   * `frase` (com `___`) e `traducao`; o resto é gabarito. A correção é a do cloze: trema e artigo contam.
   */
  cloze?: ClozeExercise
}

/**
 * Revisão de uma palavra do vocabulário (`v:<chave>`) como lacuna numa frase que o jogador já ouviu ou leu
 * (fala gravada ou encontro da própria entrada). Sem frase real, devolve nulo: nada de contexto inventado.
 */
export function situacaoDeLacuna(entry: VocabEntry, o: { cidade?: string } = {}): Situacao | null {
  const ex = criarClozeDeVocab(entry)
  if (!ex) return null
  const pt = entry.pt || ex.traducao || ''
  return {
    id: ex.id, tipo: 'lacuna', cidade: o.cidade ?? '', npc: '', deixa: null,
    pedido: 'Complete a frase com a palavra que falta.', alvo: `v:${entry.key}`,
    aceitas: ex.aceitas.map(orig => ({ orig, rom: '', pt })), cloze: ex,
  }
}

const comparavel = (lang: string, t: string) => (ehLatino(lang) ? normalizarLatino(t).trim() : normalizar(lang, t))

/**
 * Onde mais este item cabe, com conteúdo que já existe: cenas da cidade em que uma resposta certa usa a forma,
 * oportunidades dos moradores e, por último, o pedido direto ("diga em alemão…"). A primeira é a mais distante
 * de onde o jogador já usou (`evitar` = moradores com quem já disse).
 */
export function situacoesPara(alvo: ItemCurriculo | { id: string; formas: string[]; pt?: string; titulo: string }, o: {
  lang: string; city?: CityContent; nivel?: Level; fichas?: Record<string, Ficha>; evitar?: readonly string[]; nomeIdioma: string
}): Situacao[] {
  const out: Situacao[] = []
  const item = alvo as ItemCurriculo
  const ehObjetivo = item.id.includes('.can.')
  const temForma = (texto: string) => acharItens(o.lang, [item], texto).length > 0
  // A resposta revelada é a primeira aceita: que seja uma com a forma praticada.
  const alvoPrimeiro = (xs: Fala[]) => [...xs].sort((a, b) => Number(temForma(b.orig)) - Number(temForma(a.orig)))
  const city = o.city
  if (city) {
    const niveis = [o.nivel ?? 'A1', ...LEVELS.filter(l => l !== (o.nivel ?? 'A1'))]
    const vistos = new Set<string>()
    for (const nivel of niveis) for (const [no, node] of Object.entries(city.dialog[nivel] ?? {})) {
      if (vistos.has(no) || !node.lines.length) continue
      const certas = node.choices.filter(c => c.ok && !c.info)
      const serve = ehObjetivo ? (node.curriculo ?? []).includes(item.id) : certas.some(c => [c.de, ...(c.producoes ?? [])].some(temForma))
      // A deixa é a última fala que o morador sempre diz (falas com `if` são do dia, da semana ou do elo).
      const deixa = node.lines.filter(l => !l.if).at(-1)
      if (!serve || !certas.length || !deixa) continue
      vistos.add(no)
      out.push({
        id: `${city.id}/${no}`, tipo: 'cena', cidade: city.id, npc: deixa.who, quem: deixa.who, deixa: { orig: deixa.de, rom: '', pt: deixa.pt },
        pedido: `${city.speakers[deixa.who] ?? deixa.who} diz isto. Responda com as suas palavras.`,
        objetivo: ehObjetivo ? item.id : (node.curriculo ?? []).find(id => id.includes('.can.')), alvo: item.id,
        aceitas: alvoPrimeiro(certas.flatMap(c => [c.de, ...(c.producoes ?? [])].map(orig => ({ orig, rom: '', pt: c.pt })))),
      })
    }
  }
  for (const f of Object.values(o.fichas ?? {})) for (const op of f.oportunidades ?? []) {
    // Sem exemplo de pergunta na ficha não há deixa para praticar fora da conversa (lá, quem pergunta é o modelo).
    if ((op.objetivo !== item.id && !op.expressoes.includes(item.id)) || !op.fechada) continue
    out.push({
      id: `op:${f.id}:${op.objetivo}`, tipo: 'oportunidade', cidade: f.cidade, npc: f.id, deixa: op.fechada,
      pedido: `${f.nome} pergunta. Responda com as suas palavras.`, objetivo: op.objetivo, alvo: item.id,
      aceitas: alvoPrimeiro([...(ehObjetivo ? [] : (item.formas ?? []).map(orig => ({ orig, rom: '', pt: item.pt ?? item.titulo }))), ...(op.alternativas ?? [])]),
    })
  }
  const evitar = new Set(o.evitar ?? [])
  out.sort((a, b) => Number(evitar.has(a.npc)) - Number(evitar.has(b.npc)))
  if (item.formas?.length) {
    out.push({
      id: `item:${item.id}`, tipo: 'traducao', cidade: city?.id ?? '', npc: '', deixa: null,
      pedido: `Diga em ${o.nomeIdioma}: ${item.pt ?? item.titulo}`, alvo: item.id,
      aceitas: item.formas.map(orig => ({ orig, rom: '', pt: item.pt ?? item.titulo })),
    })
  }
  return out
}

export interface RespostaPratica {
  texto: string
  canal: 'escrita' | 'fala'
  /** Revelou a resposta antes de responder; copiou a resposta revelada para o campo. */
  revelou: boolean
  copiou: boolean
  /** Há quanto tempo a forma-alvo esteve na tela (ficha, exemplo); nulo = não esteve nesta sessão. */
  viuAlvoHaMs: number | null
}

export interface ResultadoPratica {
  /** sozinho · apoio · outra-expressao (resolveu sem o alvo) · nao-reconheci */
  veredito: 'sozinho' | 'apoio' | 'outra-expressao' | 'nao-reconheci'
  resolveu: boolean
  usouAlvo: boolean
  grau: Grau | null
  /** Resposta aceita com que a frase bateu (ou a primeira, para mostrar como seria). */
  aceita: Fala | null
  apoios: string[]
  evidencias: Evidencia[]
  /** Só em `lacuna`: o retorno do cloze (diagnóstico do erro, sem entregar a resposta). */
  feedback?: string
}

/** Apoios que estavam em jogo quando ele respondeu: revelar e copiar registram ajuda; ter acabado de ver a forma também. */
export function apoiosDaPratica(r: Pick<RespostaPratica, 'revelou' | 'copiou' | 'viuAlvoHaMs'>): string[] {
  return [...(r.revelou ? ['revelou'] : []), ...(r.copiou ? ['copiou'] : []), ...(!r.revelou && r.viuAlvoHaMs !== null && r.viuAlvoHaMs < VIU_ALVO_MS ? ['viu-alvo'] : [])]
}

/**
 * Confere a resposta sem modelo: bate com uma resposta aceita da situação (resolveu a intenção) e/ou traz a
 * forma do item-alvo. "Schwarz, bitte" resolve o pedido sem `ohne`: vira variante do jogador e a evidência de
 * `ohne` fica como estava. Resposta com apoio (revelada, copiada, forma recém-vista) nunca vira recuperação.
 */
export function avaliarPratica(reg: RegistroAprendizado, sit: Situacao, r: RespostaPratica, o: {
  lang: string; itens: readonly ItemCurriculo[]; t: number; tentativa: string; origem: Extract<OrigemEvidencia, 'caderno' | 'revisao'>
}): ResultadoPratica {
  const texto = r.texto.trim().slice(0, 300)
  const apoios = apoiosDaPratica(r)
  const npc = sit.npc || 'caderno'
  const onde = `caderno:${sit.id}`
  const achados = acharItens(o.lang, o.itens, texto).slice(0, 8)
  const alvoItem = o.itens.find(i => i.id === sit.alvo)
  let usouAlvo = achados.includes(sit.alvo) || (!alvoItem && sit.aceitas.some(a => comparavel(o.lang, a.orig) === comparavel(o.lang, texto)))
  const assistida = apoios.length > 0
  // Lacuna: corrige o cloze (trema, artigo e letra trocada contam), não a comparação frouxa das situações.
  const lacuna = sit.cloze ? avaliarCloze(sit.cloze, texto, { firstTry: true, t: o.t, input: r.canal, assists: assistida ? ['painel'] : [] }) : null
  if (lacuna) usouAlvo = lacuna.ok
  const cmp = comparavel(o.lang, texto)
  const aceita = lacuna ? (lacuna.ok ? sit.aceitas[0] ?? null : null)
    : !cmp ? null : sit.aceitas.find(a => comparavel(o.lang, a.orig) === cmp) ?? sit.aceitas.find(a => contemFrase(o.lang, texto, a.orig)) ?? null
  const resolveu = Boolean(aceita) || usouAlvo
  const base = {
    t: o.t, onde, npc, conversa: '', trecho: texto, iniciativa: 'jogador' as const, origem: o.origem, canal: r.canal as CanalEvidencia,
    acao: r.copiou ? 'copiou' : r.canal === 'fala' ? 'falou' : 'escreveu', resolveu, ...(sit.objetivo ? { objetivo: sit.objetivo } : {}),
    ...(assistida ? { pista: (r.revelou ? sit.aceitas[0]?.orig : alvoItem?.formas?.[0]) ?? sit.aceitas[0]?.orig ?? '' } : sit.deixa ? { pista: sit.deixa.orig } : sit.cloze ? { pista: sit.cloze.frase } : {}),
  }
  const um = (item: string, extra: Partial<Evidencia> = {}): Evidencia => ({
    ...base, item, apoios,
    ...(assistida ? { nivel: 'entendido' as const, modo: 'assistida' as const } : { nivel: nivelAutonomo(reg, o.lang, item, npc, onde), modo: 'autonoma' as const }),
    ...extra,
  })
  // Item fora do currículo (palavra do vocabulário, erro corrigido, variante): leva o próprio rótulo e sentido.
  const proprio: Partial<Evidencia> = alvoItem ? {} : { lang: o.lang, rotulo: sit.aceitas[0]?.orig ?? '', pt: sit.aceitas[0]?.pt ?? '' }
  let evs: Evidencia[]
  if (!resolveu) {
    // Tentou e não saiu: contato com o alvo (aparece no histórico), nenhuma evidência de produção.
    evs = [{ ...base, item: sit.alvo, nivel: 'visto', modo: 'exposicao', apoios, ...proprio }]
  } else {
    const itens = [...achados]
    // Item fora do currículo (palavra do vocabulário) não é achado por forma: bateu com a aceita, conta.
    if (usouAlvo && !itens.includes(sit.alvo)) itens.push(sit.alvo)
    evs = itens.map(id => um(id, id === sit.alvo ? proprio : {}))
    if (sit.objetivo && !itens.includes(sit.objetivo)) evs.push(um(sit.objetivo))
    if (!usouAlvo && aceita) evs.push(um(idVariante(o.lang, aceita.orig), { lang: o.lang, rotulo: aceita.orig, pt: aceita.pt }))
  }
  const doAlvo = evs.find(e => e.item === sit.alvo && e.modo !== 'exposicao')
  return {
    veredito: !resolveu ? 'nao-reconheci' : !usouAlvo ? 'outra-expressao' : assistida ? 'apoio' : 'sozinho',
    resolveu, usouAlvo, apoios, aceita: aceita ?? sit.aceitas[0] ?? null,
    grau: !doAlvo ? null : doAlvo.modo === 'assistida' ? 'apoio' : doAlvo.nivel === 'reutilizado' ? 'reutilizacao' : 'recuperacao',
    evidencias: carimbar(evs, o.tentativa),
    ...(lacuna ? { feedback: lacuna.feedback } : {}),
  }
}

/** Revelar a resposta, por si só, já registra a ajuda (contato com a forma, com o apoio anotado). */
export function evidenciaDeRevelar(sit: Situacao, o: { lang: string; t: number; tentativa: string; origem: Extract<OrigemEvidencia, 'caderno' | 'revisao'>; temItem: boolean }): Evidencia[] {
  return carimbar([{
    item: sit.alvo, nivel: 'visto', modo: 'exposicao', iniciativa: 'jogador', apoios: ['revelou'], t: o.t, onde: `caderno:${sit.id}`, npc: sit.npc || 'caderno',
    conversa: '', trecho: sit.aceitas[0]?.orig ?? '', origem: o.origem, canal: 'leitura', acao: 'revelou', pista: sit.aceitas[0]?.orig ?? '',
    ...(sit.objetivo ? { objetivo: sit.objetivo } : {}), ...(o.temItem ? {} : { lang: o.lang }),
  }], o.tentativa)
}
