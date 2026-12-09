// Motor da conversa livre (sem DOM, sem rede). O modelo só escreve falas; aqui se decide, de forma verificável:
// - que itens do currículo apareceram, por iniciativa de quem e com que apoio (evidência);
// - o repertório real do jogador (para o morador falar na medida);
// - a unidade em foco, a memória do morador e se uma ação proposta (vender dango) vale.
import type { EvidenciaNivel, ItemCurriculo } from '../curriculo.ts'
import { EVIDENCIA_NIVEIS } from '../curriculo.ts'
import type { Level } from '../types.ts'
import { segmentar } from '../segmentar.ts'
import { ehFormaAr, ehLatino, grafiaAr, normalizar, palavrasAr, normalizarLatino, pinyinCompativel, temTomPinyin, variantesLatinas } from './escrita.ts'
import type { AjudasDoTurno, ErroRegistrado, Estagio, Evidencia, Fala, Ficha, Lembranca, MemoriaNpc, Percurso, Repertorio, RespostaNpc, Unidade } from './tipos.ts'
import { indexar, jaDisseEmOutroContexto, langDe, nivelDoIndice, type Indice } from './livro.ts'

export interface RegistroAprendizado {
  v: 1
  evidencias: Evidencia[]
  /** Segundos de conversa livre por idioma. */
  segundos: Record<string, number>
  /** Unidades dispensadas por nível (perfil A2 não refaz o A1, mas isso não conta como demonstrado). */
  dispensadas: string[]
  /** Lição que o jogador escolheu seguir, por idioma (lida pelo progresso de lições do currículo). */
  licaoFoco?: Record<string, string>
  /** Erros corrigidos pelos moradores, como itens de revisão (erros.ts). */
  erros?: ErroRegistrado[]
  /**
   * Índice permanente por idioma e item (livro.ts): contagens por grau, primeira e última vez,
   * canais e intervalo vencido. `evidencias` é só a janela recente de cada idioma; o que saiu dela continua aqui.
   */
  indice?: Record<string, Indice>
}

export const registroVazio = (): RegistroAprendizado => ({ v: 1, evidencias: [], segundos: {}, dispensadas: [], indice: {} })
/** Janela de evidências cruas POR IDIOMA (antes: 4000 somando todos, e um idioma novo apagava o antigo). */
export const TETO_EVIDENCIAS_IDIOMA = 2000

/** Corta a janela por idioma, do mais antigo: o índice já guardou o que sai. */
function aparar(evs: Evidencia[]): Evidencia[] {
  const total = new Map<string, number>()
  for (const e of evs) total.set(langDe(e), (total.get(langDe(e)) ?? 0) + 1)
  if (![...total.values()].some(n => n > TETO_EVIDENCIAS_IDIOMA)) return evs
  const sobra = new Map([...total].map(([l, n]) => [l, n - TETO_EVIDENCIAS_IDIOMA]))
  return evs.filter(e => { const l = langDe(e), n = sobra.get(l) ?? 0; if (n > 0) { sobra.set(l, n - 1); return false } return true })
}

/** Índice de um idioma (cria se faltar). */
export const indiceDe = (reg: RegistroAprendizado, lang: string): Indice => ((reg.indice ??= {})[lang] ??= {})

export function normalizarRegistro(raw: unknown): RegistroAprendizado {
  const r = raw as Partial<RegistroAprendizado> | null
  if (!r || r.v !== 1 || !Array.isArray(r.evidencias)) return registroVazio()
  const reg: RegistroAprendizado = { v: 1, evidencias: r.evidencias, segundos: { ...(r.segundos ?? {}) }, dispensadas: [...(r.dispensadas ?? [])], ...(r.licaoFoco ? { licaoFoco: { ...r.licaoFoco } } : {}), erros: Array.isArray(r.erros) ? r.erros.slice(-300) : [] }
  if (r.indice && typeof r.indice === 'object') reg.indice = r.indice
  // Conta ou save de antes do índice: tudo que a janela guardada prova entra nele (antes de aparar).
  else for (const e of reg.evidencias) indexar(indiceDe(reg, langDe(e)), e)
  reg.evidencias = aparar(reg.evidencias)
  return reg
}

/** Partes comparáveis de cada forma: "わたしは〜です" vira ["わたしは", "です"] (todas precisam aparecer). */
function partes(lang: string, f: string): string[] {
  return f.split(/[〜~…]+/).map(x => ehArabe(lang) ? espacadoAr(x) : normalizar(lang, x)).filter(Boolean)
}

/** #526: árabe comparável COM o espaço entre palavras ("الساعه كام"). Sem espaço, uma forma casava atravessando
 *  palavras: "عندك هنا" (عندكهنا) trazia arz.lex.دكة (دكه). A forma ainda casa dentro da palavra (الدكه، بالكيلو). */
const ehArabe = (lang: string) => lang === 'ar' || lang === 'arz'
const espacadoAr = (x: string) => grafiaAr(x).split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(' ')

/** Latim comparável por palavra: "Kore wa nan desu ka?" → "kore wa nan desu ka". */
const latim = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim()

/** Formas comparáveis de um item. Partícula solta (の, に, は) não conta: casaria com qualquer frase. Gramática
 *  pede ≥ 3 caracteres (から, です ficam de fora); palavra de uma letra (木) só casa na escrita nativa.
 *  Romanização casa por palavra inteira (sem isso, "o que é" vira う+え e acha 上). Escrita (kanji) só na nativa. */
function formasDe(lang: string, it: ItemCurriculo): { nativas: string[][]; rom: string[][] } {
  // Gramática e pedaço de forma com 〜 ("〜から") pedem ≥ 3 caracteres: から, の, です soltos casariam com tudo.
  // Em mandarim (`zh`), 2 hanzi de item não gramatical com … ("我要…", "我叫…", "…在吗", "…坏了") já são
  // duas palavras/morfemas inteiros; `zh.gram.*` e formas de 1 hanzi ("…块", "…里") seguem bloqueados.
  const minNativa = (f: string) => it.tipo === 'gram' || (lang !== 'zh' && /[〜~…]/.test(f)) ? 3 : 2
  const minRom = (f: string) => (it.tipo === 'gram' || /[〜~…]/.test(f) ? 3 : 2) + 2
  const nativas = (it.formas ?? []).map(f => ({ f, ps: partes(lang, f) })).filter(({ f, ps }) => ps.length > 0 && ps.join('').replace(/ /g, '').length >= minNativa(f)).map(x => x.ps)
  // Romanização: em latim a régua é maior (kara, kore, made e fragmentos curtos de pinyin como "… kuài" ficam de fora).
  const rom = it.tipo === 'esc' ? [] : (it.romanizacao ?? []).map(f => ({ f, ps: f.split(/[〜~…]+/).map(latim).filter(Boolean) }))
    .filter(({ f, ps }) => ps.length > 0 && ps.join('').replace(/ /g, '').length >= minRom(f)).map(x => x.ps)
  return { nativas, rom }
}

/** Escrita (kana, kanji) só conta quando o jogador usou a própria escrita, não romaji convertido. */
const usouEscritaNativa = (texto: string) => /[^\u0000-\u024f\s\p{P}\p{S}\d]/u.test(texto)

/** "なんですか" não é んです: forma que começa em ん precisa de outra coisa antes de な. */
const contemParte = (t: string, p: string) => {
  if (!p.startsWith('ん')) return t.includes(p)
  for (let i = t.indexOf(p); i >= 0; i = t.indexOf(p, i + 1)) if (i === 0 || t[i - 1] !== 'な') return true
  return false
}

/** Alfabeto latino (de, fr): cada forma casa por palavra inteira, com ou sem trema/ß/acento.
 *  "Ein Brot, bitte" não traz "Rot, bitte"; "Morgen spielen" não traz "morgens". */
function acharItensLatinos(itens: readonly ItemCurriculo[], texto: string): string[] {
  const t = normalizarLatino(texto)
  if (!t) return []
  const achados: string[] = []
  for (const it of itens) {
    if (it.obsoleto || !it.formas?.length) continue
    // Gramática e pedaço de forma com 〜 pedem ≥ 3 letras (o mesmo piso das outras escritas).
    const ok = it.formas.some(f => {
      const ps = f.split(/[〜~…]+/).map(x => x.trim()).filter(x => normalizarLatino(x))
      const letras = ps.join('').replace(/[^\p{L}]/gu, '').length
      if (!ps.length || letras < (it.tipo === 'gram' || ps.length > 1 ? 3 : 2)) return false
      return ps.every(p => variantesLatinas(p).some(v => t.includes(v)))
    })
    if (ok) achados.push(it.id)
  }
  return achados
}

/** Ids dos itens que ocorrem no texto. */
export function acharItens(lang: string, itens: readonly ItemCurriculo[], texto: string): string[] {
  if (ehLatino(lang)) return acharItensLatinos(itens, texto)
  const t = ehArabe(lang) ? ` ${espacadoAr(texto)} ` : normalizar(lang, texto)
  if (!t) return []
  const lat = ` ${latim(texto)} `
  const latJunto = lat.replace(/ /g, '')
  const casaLatim = (p: string) => lat.includes(` ${p} `) || (p.replace(/ /g, '').length >= 6 && latJunto.includes(p.replace(/ /g, '')))
  const nativo = usouEscritaNativa(texto)
  const arPalavras = ehArabe(lang) ? palavrasAr(texto) : null
  const tons = lang === 'zh' && temTomPinyin(texto)
  const achados: string[] = []
  for (const it of itens) {
    if (it.obsoleto || !(it.formas?.length || it.romanizacao?.length)) continue
    if (it.tipo === 'esc' && !nativo) continue
    const { nativas, rom } = formasDe(lang, it)
    // Palavra de um caractere (木, 魚) casa no texto cru. #492: vale também quando o item tem outras formas
    // (さかな/魚, つくえ/机) — antes só o item de forma única casava, e o kanji da fala da Fumiko (魚) não gerava evidência.
    const curta = it.tipo === 'lex' && (it.formas ?? []).some(f => [...f].length === 1 && texto.includes(f))
    // #524: pinyin com tom que contradiz o item é outra palavra (dǎ gǔ 打鼓 ≠ dàgǔ 大鼓; yào diǎn 要点 ≠ yàodiàn 药店).
    const casaRom = () => rom.some(ps => ps.every(casaLatim)) && (!tons || (it.romanizacao ?? []).some(r => pinyinCompativel(texto, r)))
    // #552: item lex árabe de uma palavra casa por palavra com clíticos (الدوا، بالكيلو، شنطتي), não dentro de outra
    // palavra: الجامعة não é جامع, أهمية/كمية não são مية, الدوام não é دوا.
    const casaNativa = (ps: string[]) => arPalavras && it.tipo === 'lex' && ps.length === 1 && !ps[0].includes(' ')
      ? arPalavras.some(p => ehFormaAr(p, ps[0])) : ps.every(p => contemParte(t, p))
    const casou = curta || nativas.some(casaNativa) || casaRom()
    if (casou) achados.push(it.id)
  }
  return achados
}

export const nivelIndex = (n: EvidenciaNivel) => EVIDENCIA_NIVEIS.indexOf(n)

/** Maior nível alcançado por item: o índice (tudo que a conta já provou) e a janela recente. */
export function niveisPorItem(reg: RegistroAprendizado, lang?: string): Map<string, EvidenciaNivel> {
  const m = new Map<string, EvidenciaNivel>()
  for (const [l, ind] of Object.entries(reg.indice ?? {})) {
    if (lang && l !== lang) continue
    for (const [id, it] of Object.entries(ind)) if (!lang || id.startsWith(lang + '.')) m.set(id, nivelDoIndice(it))
  }
  for (const e of reg.evidencias) {
    if (lang && !e.item.startsWith(lang + '.')) continue
    const atual = m.get(e.item)
    if (!atual || nivelIndex(e.nivel) > nivelIndex(atual)) m.set(e.item, e.nivel)
  }
  return m
}

/** Mapeamento das funções que expõem forma linguística para o marcador de apoio na evidência.
 *  Consultas apenas de intenção (`entender`, `ideias`) ficam de fora e nunca impedem recuperação autônoma. */
export const APOIO_POR_FUNCAO_AJUDA: Readonly<Record<string, string>> = {
  traduzir: 'tradutor',
  tradutor: 'tradutor',
  falta_palavra: 'falta-palavra',
  'falta-palavra': 'falta-palavra',
  comeco: 'comeco',
  parecido: 'parecido',
  ensaiar: 'ensaio',
  ensaio: 'ensaio',
  naturalidade: 'naturalidade',
}

export interface ObservarTurno {
  lang: string
  itens: readonly ItemCurriculo[]
  conversa: string
  npc: string
  assunto: string
  t: number
  entrada: string
  /** Falas do morador que o jogador tinha à vista quando escreveu. */
  falasAnteriores: Fala[]
  /** Sugestões de "me ajuda a responder" mostradas neste turno (vazio = não pediu ajuda). */
  sugestoesMostradas: Fala[]
  /** Ajudas do novo assistente neste turno: exposição à forma vira apoio específico; consulta de intenção não rebaixa. */
  ajudasDoTurno?: AjudasDoTurno
  /** Camadas que estavam visíveis nas falas anteriores. */
  camadas: { rom: boolean; pt: boolean }
  /** O modelo (ou o modo local) julgou que a mensagem do jogador fez sentido. */
  entendeu: boolean
  /** O jogador escreveu em português (ponte). */
  emPortugues: boolean
  /** Falas novas do morador neste turno. */
  falasNovas: Fala[]
}

/**
 * Disse sozinho: recuperado, ou reutilizado se já tinha recuperado com outro morador ou sobre outro assunto.
 * Vale o que a janela mostra e o que o índice lembra (recuperação antiga que já saiu da janela).
 */
export function nivelAutonomo(reg: RegistroAprendizado, lang: string, id: string, npc: string, onde: string): 'recuperado' | 'reutilizado' {
  const prev = reg.evidencias.filter(e => e.item === id && e.modo === 'autonoma')
  const outroContexto = (prev.length > 0 && prev.every(e => e.npc !== npc || e.onde !== onde))
    || (prev.length === 0 && jaDisseEmOutroContexto(reg.indice?.[lang]?.[id], npc, onde))
  return outroContexto ? 'reutilizado' : 'recuperado'
}

/**
 * Evidências de um turno, em ordem: o que o jogador produziu, o que entendeu da fala anterior e o que viu agora.
 * Regra honesta: item na sugestão aberta, em ajuda que expôs a forma (tradutor, falta_palavra, comeco, parecido,
 * ensaiar, naturalidade) ou na fala anterior do morador = resposta assistida, nunca recuperação.
 * Consulta apenas de intenção (`entender`, `ideias`) não bloqueia recuperação autônoma.
 */
export function observarTurno(reg: RegistroAprendizado, o: ObservarTurno): Evidencia[] {
  const out: Evidencia[] = []
  const base = { conversa: o.conversa, npc: o.npc, t: o.t, onde: `conversa:${o.npc}:${o.assunto || 'livre'}` }
  const naEntrada = acharItens(o.lang, o.itens, o.entrada)
  const naSugestao = new Set(acharItens(o.lang, o.itens, o.sugestoesMostradas.map(s => s.orig).join(' ')))
  const naFalaAnterior = new Set(acharItens(o.lang, o.itens, o.falasAnteriores.map(f => f.orig).join(' ')))
  const apoiosPorItem = new Map<string, string[]>()
  for (const ex of o.ajudasDoTurno?.exposicoes ?? []) {
    const apoio = APOIO_POR_FUNCAO_AJUDA[ex.funcao]
    if (!apoio || !ex.texto?.trim()) continue
    for (const id of acharItens(o.lang, o.itens, ex.texto)) {
      const lista = apoiosPorItem.get(id)
      if (!lista) apoiosPorItem.set(id, [apoio])
      else if (!lista.includes(apoio)) lista.push(apoio)
    }
  }
  for (const id of naEntrada) {
    const daAjuda = apoiosPorItem.get(id) ?? []
    const apoios = [...daAjuda, ...(naSugestao.has(id) ? ['sugestao'] : [])]
    if (apoios.length) {
      out.push({ ...base, item: id, nivel: 'entendido', iniciativa: 'jogador', apoios, modo: 'assistida', trecho: o.entrada })
    } else if (naFalaAnterior.has(id)) {
      out.push({ ...base, item: id, nivel: 'entendido', iniciativa: 'jogador', apoios: ['eco'], modo: 'assistida', trecho: o.entrada })
    } else {
      out.push({ ...base, item: id, nivel: nivelAutonomo(reg, o.lang, id, o.npc, base.onde), iniciativa: 'jogador', apoios: [], modo: 'autonoma', trecho: o.entrada })
    }
  }
  // Entendeu a fala anterior: respondeu ao sentido, sem pedir explicação em português.
  if (o.entendeu && !o.emPortugues && o.falasAnteriores.length) {
    const apoios = [...(o.camadas.pt ? ['traducao'] : []), ...(o.camadas.rom ? ['romanizacao'] : [])]
    for (const id of naFalaAnterior) {
      if (naEntrada.includes(id)) continue
      out.push({ ...base, item: id, nivel: 'entendido', iniciativa: 'npc', apoios, modo: 'exposicao', trecho: o.falasAnteriores.map(f => f.orig).join(' ') })
    }
  }
  for (const id of acharItens(o.lang, o.itens, o.falasNovas.map(f => f.orig).join(' '))) {
    out.push({ ...base, item: id, nivel: 'visto', iniciativa: 'npc', apoios: [], modo: 'exposicao', trecho: o.falasNovas.map(f => f.orig).join(' ') })
  }
  return out
}

/** Guarda evidências novas: soma ao índice permanente do idioma e mantém a janela recente de cada idioma. */
export function registrar(reg: RegistroAprendizado, evs: readonly Evidencia[]) {
  for (const e of evs) indexar(indiceDe(reg, langDe(e)), e)
  reg.evidencias.push(...evs)
  reg.evidencias = aparar(reg.evidencias)
}

const ESTAGIOS: Record<Estagio, { palavras: number; novidades: number }> = {
  'recem-chegado': { palavras: 6, novidades: 1 },
  'primeiros-passos': { palavras: 8, novidades: 1 },
  conversando: { palavras: 10, novidades: 2 },
  'a1-solto': { palavras: 14, novidades: 2 },
  a2: { palavras: 18, novidades: 3 },
}

/** Repertório real: o que o jogador já recuperou sozinho e quanto tempo conversou, não só o nível escolhido. */
export function repertorio(reg: RegistroAprendizado, itens: readonly ItemCurriculo[], lang: string, nivel: Level): Repertorio {
  const niveis = niveisPorItem(reg, lang)
  const forma = (id: string) => itens.find(i => i.id === id)?.formas?.[0]
  const domina: string[] = [], conhece: string[] = []
  for (const [id, n] of niveis) {
    const f = forma(id)
    if (!f) continue
    if (nivelIndex(n) >= nivelIndex('recuperado')) domina.push(f)
    else conhece.push(f)
  }
  const horas = (reg.segundos[lang] ?? 0) / 3600
  let estagio: Estagio
  if (nivel !== 'A1') estagio = 'a2'
  else if (domina.length === 0 && horas < 0.2) estagio = 'recem-chegado'
  else if (domina.length < 8) estagio = 'primeiros-passos'
  else if (domina.length < 25 && horas < 8) estagio = 'conversando'
  else estagio = 'a1-solto'
  const e = ESTAGIOS[estagio]
  return { estagio, horas: Math.round(horas * 10) / 10, domina: domina.slice(0, 40), conhece: conhece.slice(0, 40), novidadesPorFala: e.novidades, palavrasPorFala: e.palavras }
}

/** Alvo usado pelo jogador (assistido ou sozinho) conta para concluir a unidade. */
export function alvosUsados(reg: RegistroAprendizado, u: Unidade): string[] {
  const usados = new Set(reg.evidencias.filter(e => e.iniciativa === 'jogador').map(e => e.item))
  // Uso antigo que já saiu da janela continua valendo (apoio, recuperação ou reutilização no índice).
  const ind = reg.indice?.[u.lang] ?? {}
  return u.alvos.filter(a => usados.has(a) || (ind[a] ? ind[a].n[1] + ind[a].n[2] + ind[a].n[3] > 0 : false))
}
export const unidadeConcluida = (reg: RegistroAprendizado, u: Unidade) => alvosUsados(reg, u).length === u.alvos.length

/**
 * Unidade em foco: a primeira do nível do jogador ainda não concluída. Perfil A1 novo começa da primeira;
 * quem já usou os alvos (mesmo fora de ordem) segue adiante; A2 começa no A2 e o A1 fica "dispensado".
 * Nunca tranca morador nem lugar: só muda o que o morador tem vontade de ensinar.
 */
export function unidadeAtual(p: Percurso, reg: RegistroAprendizado, nivel: Level): Unidade | null {
  const ordem = [...p.unidades].sort((a, b) => a.ordem - b.ordem)
  const doNivel = nivel === 'A1' ? ordem : ordem.filter(u => u.nivel !== 'A1')
  return doNivel.find(u => !unidadeConcluida(reg, u) && !reg.dispensadas.includes(u.id)) ?? null
}

/** Perfil A2 entra no A2: as unidades A1 ficam dispensadas (não viram evidência). */
export function dispensarPorNivel(p: Percurso, reg: RegistroAprendizado, nivel: Level) {
  if (nivel === 'A1') return
  for (const u of p.unidades) if (u.nivel === 'A1' && !reg.dispensadas.includes(u.id)) reg.dispensadas.push(u.id)
}

export const memoriaVazia = (): MemoriaNpc => ({ visitas: 0, ultimaVisita: 0, turnos: 0, apelido: '', lembrancas: [], improvisos: [], assuntos: [], resumo: '', recentes: [], ultimasFalas: [], ultimoTurno: 0 })

export function normalizarMemoria(raw: unknown): MemoriaNpc {
  const o = raw as Partial<MemoriaNpc> | null
  const v = memoriaVazia()
  if (!o || typeof o !== 'object') return v
  return { ...v, ...o, lembrancas: [...(o.lembrancas ?? [])], improvisos: [...(o.improvisos ?? [])], assuntos: [...(o.assuntos ?? [])], recentes: [...(o.recentes ?? [])], ultimasFalas: [...(o.ultimasFalas ?? [])] }
}

function juntar(lista: string[], novos: string[], teto: number) {
  for (const n of novos.map(s => s.trim()).filter(Boolean)) {
    const i = lista.findIndex(x => x.toLowerCase() === n.toLowerCase())
    if (i >= 0) lista.splice(i, 1)
    lista.unshift(n.slice(0, 140))
  }
  lista.splice(teto)
}

const TETO_LEMBRANCAS = 40
/** Palavras-chave para a pertinência de lembranças. Em mandarim (`lang: 'zh'`), o bloco CJK inteiro
 * não é palavra: o Intl.Segmenter('zh') separa (我要|一个|羊肉|泡|馍) e o pedaço de 1 hanzi é gramática.
 * #517: em árabe, a faixa U+0600..U+06FF entrava como separador e nenhuma palavra árabe virava chave;
 * agora o bloco árabe é normalizado com `grafiaAr` (sem harakat, ta marbuta = ha, alef com hamza = alef)
 * e separado em palavras de 2+ letras — a mesma grafia comparável dos dois lados (entrada e lembrança).
 * Sem o idioma, fica o comportamento antigo (blocos de 3+ letras), que vale para de/fr/ja. */
const palavras = (t: string, lang?: string) => {
  const norm = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const out = new Set<string>()
  for (const run of norm.split(/[^a-z0-9\u3040-\u9fff\u0600-\u06ff]+/)) {
    if (!run) continue
    if (lang === 'zh' && /[\u4e00-\u9fff]/.test(run)) {
      for (const w of segmentar(run, 'zh')) if (w.length >= 2) out.add(w)
    } else if (/[\u0600-\u06ff]/.test(run)) {
      // #526: sem o artigo (الموز = موز, بالكيلو = كيلو) e com 3+ letras, como o latim: يا، ده، دي، في، من
      // não são assunto e puxavam qualquer lembrança que os tivesse ("يا سلمى" ganhava de "الموز").
      for (const w of grafiaAr(run).split(/[^\u0621-\u064A]+/)) {
        const sem = w.replace(/^(?:[وفبك]?ال|لل)(?=.{3,})/u, '')
        if (sem.length >= 3) out.add(sem)
      }
    } else if (run.length >= 3) out.add(run)
  }
  return out
}

/**
 * Aplica o que o turno trouxe para a relação: lembranças novas (com origem), correções, promessas cumpridas,
 * menções (recência), apelido, improvisos, assunto e o que o jogo confirmou. Mesmo texto não duplica.
 */
export function aplicarMemoria(m: MemoriaNpc, r: RespostaNpc, ctx: { t: number; tJogo: number; confirmados?: string[] }) {
  m.turnos++
  const novoId = () => `m${m.lembrancas.reduce((a, l) => Math.max(a, Number(l.id.slice(1)) || 0), 0) + 1}`
  for (const n of r.lembrar.slice(0, 3)) {
    const texto = n.texto.trim().slice(0, 160)
    if (!texto) continue
    const alvo = n.corrige ? m.lembrancas.find(l => l.id === n.corrige) : undefined
    if (alvo) { alvo.texto = texto; alvo.corrigiu = alvo.corrigiu ?? alvo.id; alvo.t = ctx.t; alvo.mencionadaEm = m.turnos; continue }
    if (m.lembrancas.some(l => l.texto.toLowerCase() === texto.toLowerCase())) continue
    m.lembrancas.push({
      id: novoId(), tipo: n.tipo, texto, importancia: n.importancia, privada: n.privada,
      ...(n.tipo === 'prometeu' ? { quem: n.quem === 'jogador' ? 'jogador' as const : 'npc' as const, estado: 'aberta' as const } : {}),
      t: ctx.t, tJogo: ctx.tJogo, mencionadaEm: m.turnos,
    })
  }
  for (const texto of ctx.confirmados ?? []) {
    m.lembrancas.push({ id: novoId(), tipo: 'confirmado', texto, importancia: 2, privada: false, t: ctx.t, tJogo: ctx.tJogo, mencionadaEm: m.turnos })
  }
  for (const id of r.cumpridas) { const l = m.lembrancas.find(l => l.id === id && l.tipo === 'prometeu'); if (l) l.estado = 'cumprida' }
  for (const id of r.mencionadas) { const l = m.lembrancas.find(l => l.id === id); if (l) l.mencionadaEm = m.turnos }
  if (r.apelido) m.apelido = r.apelido.slice(0, 30)
  juntar(m.improvisos, r.improvisos.slice(0, 2), 10)
  if (r.assunto) juntar(m.assuntos, [r.assunto], 8)
  // Teto: some primeiro a menos importante e mais antiga; promessa aberta nunca some.
  while (m.lembrancas.length > TETO_LEMBRANCAS) {
    const descartavel = m.lembrancas.filter(l => !(l.tipo === 'prometeu' && l.estado === 'aberta'))
      .sort((a, b) => a.importancia - b.importancia || a.t - b.t)[0]
    if (!descartavel) break
    m.lembrancas.splice(m.lembrancas.indexOf(descartavel), 1)
  }
  m.resumo = resumoRelacao(m)
}

/** Menor resumo que permite continuar a relação (sem modelo: determinístico). */
export function resumoRelacao(m: MemoriaNpc): string {
  const top = [...m.lembrancas].sort((a, b) => b.importancia - a.importancia || b.t - a.t).slice(0, 4).map(l => l.texto)
  const abertas = m.lembrancas.filter(l => l.tipo === 'prometeu' && l.estado === 'aberta').map(l => `promessa aberta: ${l.texto}`)
  return [`${m.visitas} visita(s)`, m.apelido && `chama o jogador de ${m.apelido}`, m.assuntos[0] && `último assunto: ${m.assuntos[0]}`, ...abertas, ...top]
    .filter(Boolean).join('; ').slice(0, 400)
}

/**
 * Só as lembranças pertinentes para este turno: importância, assunto que o jogador acabou de puxar,
 * promessa aberta e se já foi mencionada há pouco (para não repetir). Teto pequeno: contexto curto.
 */
export function lembrancasPertinentes(lembrancas: readonly Lembranca[], entrada: string, assunto: string, turnoAtual: number, teto = 6, lang?: string): Lembranca[] {
  const chave = palavras(`${entrada} ${assunto}`, lang)
  const nota = (l: Lembranca) => {
    let n = l.importancia * 2
    for (const w of palavras(l.texto, lang)) if (chave.has(w)) n += 3
    if (l.tipo === 'prometeu' && l.estado === 'aberta') n += 3
    if (turnoAtual - l.mencionadaEm <= 3) n -= 4
    return n
  }
  return [...lembrancas].map(l => ({ l, n: nota(l) })).sort((a, b) => b.n - a.n || b.l.t - a.l.t).slice(0, teto).map(x => x.l)
}

/**
 * O que um morador sabe do jogador por outro, dentro do mundo: só lembranças não privadas do amigo que já
 * existiam no último encontro dos dois (ex.: o Haruto vai ao dango da Tanaka às 15h).
 */
export function boatosDentroDoMundo(amigo: { nome: string; memoria: MemoriaNpc; horaEncontro: number }, tJogoAgora: number, horaAgora: number): Lembranca[] {
  // Fuso do aparelho não importa: a hora do mundo vem junto com o instante.
  const horasDesde = ((horaAgora - amigo.horaEncontro) % 24 + 24) % 24
  const encontro = tJogoAgora - horasDesde * 3_600_000
  return amigo.memoria.lembrancas
    .filter(l => !l.privada && l.importancia >= 2 && (l.tipo === 'contou' || l.tipo === 'confirmado') && l.tJogo <= encontro)
    .map(l => ({ ...l, id: `b-${amigo.nome}-${l.id}`, tipo: 'ouviu' as const, fonte: amigo.nome, mencionadaEm: -99 }))
}

/** O motor decide se a ação proposta vale: item só sai se a fala do jogador trouxe um pedido e há dinheiro. */
export function validarAcao(f: Ficha, r: RespostaNpc, itensDaEntrada: string[], dinheiro: number): { item: string; preco: number; pt: string } | null {
  if (r.acao !== 'oferecer_item') return null
  const of = f.oferece?.find(o => o.item === r.item) ?? f.oferece?.[0]
  if (!of) return null
  if (!of.exige.some(id => itensDaEntrada.includes(id))) return null
  if (dinheiro < of.preco) return null
  return { item: of.item, preco: of.preco, pt: of.pt }
}

export interface ResumoItem { id: string; nivel: EvidenciaNivel | null; exposicao: number; assistida: number; autonoma: number; apoios: string[]; npcs: string[] }

export function resumoItens(reg: RegistroAprendizado, ids: readonly string[]): ResumoItem[] {
  return ids.map(id => {
    const evs = reg.evidencias.filter(e => e.item === id)
    const it = reg.indice?.[langDe({ item: id })]?.[id]
    const daJanela = evs.reduce<EvidenciaNivel | null>((a, e) => !a || nivelIndex(e.nivel) > nivelIndex(a) ? e.nivel : a, null)
    const doIndice = it ? nivelDoIndice(it) : null
    const niv = daJanela && doIndice ? (nivelIndex(daJanela) > nivelIndex(doIndice) ? daJanela : doIndice) : daJanela ?? doIndice
    return {
      id, nivel: niv,
      exposicao: Math.max(it?.n[0] ?? 0, evs.filter(e => e.modo === 'exposicao').length),
      assistida: Math.max(it?.n[1] ?? 0, evs.filter(e => e.modo === 'assistida').length),
      autonoma: Math.max(it ? it.n[2] + it.n[3] : 0, evs.filter(e => e.modo === 'autonoma').length),
      apoios: [...new Set(evs.flatMap(e => e.apoios))],
      npcs: [...new Set(evs.map(e => e.npc))],
    }
  })
}

/** Itens vistos mas nunca recuperados: lacunas que viram oportunidade na boca dos moradores. */
export function lacunas(reg: RegistroAprendizado, lang: string, teto = 4): string[] {
  const niv = niveisPorItem(reg, lang)
  return [...niv].filter(([, n]) => nivelIndex(n) < nivelIndex('recuperado')).map(([id]) => id).slice(-teto)
}
