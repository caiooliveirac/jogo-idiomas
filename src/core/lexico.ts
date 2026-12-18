// Régua de autoria (ferramenta, sem DOM): mede se uma cena cabe no nível e recicla o que o jogador já viu.
// Não mede proficiência de ninguém (T-15): olha só o conteúdo escrito. Regras e fontes: vault `specs/aquisicao.md`.
import { segmentar, semEspaco } from './segmentar.ts'
import type { CityContent, Level, Line } from './types.ts'
import { LEVELS } from './types.ts'
import { REV, revEscritas } from './rev.ts'
import { vocabKey } from './vocab.ts'

/** forma (minúscula) → posto do lema na lista de frequência do idioma (1 = mais comum). */
export type Freq = Map<string, number>

export type Regra = 'fala-longa' | 'rara-sem-glosa' | 'novas-demais' | 'sem-reencontro' | 'sem-fala-propria'
export interface Achado { cidade: string; nivel: Level; no: string; regra: Regra; detalhe: string }
export interface Excecao { cidade: string; no: string; regra: Regra; motivo: string }
export interface Base {
  /** Nós que existiam antes da régua (06/12/2026): entram no relatório, não reprovam. */
  antigos: Record<string, string[]>
  /** Nomes próprios por idioma (pessoas, ruas, marcas): não contam como palavra rara. */
  nomes: Record<string, string[]>
  excecoes: Excecao[]
  /** Idiomas sem lista confiável: apenas a regra de raridade fica suspensa. */
  semFrequencia?: Record<string, string>
  /**
   * Núcleo do idioma que conta como comum mesmo fora da faixa da lista (formas já normalizadas).
   * Árabe egípcio (07/12/2026): a lista livre é de dialetos misturados e puxa para o Golfo
   * (`إزيك` fica no posto 21407); as formas que o currículo do Cairo ensina entram aqui.
   */
  nucleo?: Record<string, string[]>
  /**
   * Idioma cuja lista só informa (mapa, cobertura, raras no relatório): a regra `rara-sem-glosa` não bloqueia.
   * Árabe egípcio (07/12/2026): a lista de dialetos misturados ainda dá falso alarme em palavra comum do Cairo
   * (كويس, تمام); liga quando o relatório mostrar que o alarme é justo.
   */
  raridadeInformativa?: Record<string, string>
  /** Palavras-alvo que já existiam em 06/12/2026: a regra da estreia só vale para as que vierem depois. */
  palavrasAntigas?: Record<string, string[]>
  /** Palavra nova que pode aparecer menos de 3 vezes, com motivo (ex.: nome de doce que só a placa mostra). */
  sementesAceitas?: { cidade: string; palavra: string; motivo: string }[]
}

/** Tetos por nível. Régua de autoria calibrada no conteúdo de 06/12, não limiar científico. */
export const TETO: Record<Level, { palavrasPorFala: number; posto: number; novasPorCena: number }> = {
  A1: { palavrasPorFala: 9, posto: 2000, novasPorCena: 4 },
  A2: { palavrasPorFala: 15, posto: 3000, novasPorCena: 5 },
  B1: { palavrasPorFala: 24, posto: 5000, novasPorCena: 6 },
}

export const PORQUE: Record<Regra, string> = {
  'fala-longa': 'fala acima do teto do nível: parta em duas falas ou simplifique (input compreensível)',
  'rara-sem-glosa': 'palavra fora da faixa de frequência do nível e fora do `lexicon`: troque por uma comum ou ponha no `lexicon` da cidade (ganha glosa e entra na revisão)',
  'novas-demais': 'palavras-alvo que só existem nesta cena acima do teto: leve parte para outra cena ou reuse as que já existem',
  'sem-reencontro': 'a cena não reusa nenhuma palavra-alvo de outra cena: encaixe ao menos uma (repetição espaçada em contexto novo)',
  'sem-fala-propria': 'nenhuma resposta certa tem `producoes`: dê variantes para o jogador dizer com as próprias palavras (recuperação e produção)',
}

export const palavras = (texto: string, lang?: string): string[] =>
  semEspaco(texto) ? segmentar(texto, lang) : (texto.normalize('NFC').match(/[\p{L}\p{M}]+(?:-[\p{L}\p{M}]+)*/gu) ?? []).map(p => p.toLocaleLowerCase())

const ARABE = /\p{Script=Arabic}/u

/** Árabe como a lista CAMeL grafa: sem tashkil nem tatwīl; أ إ آ ٱ → ا, ى → ي, ة → ه. */
export const normalizaArabe = (s: string): string =>
  s.normalize('NFC').replace(/[\u064B-\u065F\u0670\u0640]/gu, '').replace(/[أإآٱ]/gu, 'ا').replace(/ى/gu, 'ي').replace(/ة/gu, 'ه')

/** Forma como a lista do idioma a guarda (hoje só o árabe muda). */
export const formaDaLista = (forma: string): string => ARABE.test(forma) ? normalizaArabe(forma) : forma

// Árabe falado: a lista conta FORMAS, e cada palavra se espalha em muitas (و + ب + ال + palavra + ك + ش).
// Para chegar perto do posto da palavra, a busca tira clíticos comuns e fica com o menor posto encontrado.
const PRE1 = ['', 'و', 'ف'], PRE2 = ['', 'ب', 'ل', 'ك', 'ح', 'ه', 'بي', 'هي', 'حي'], PRE3 = ['', 'ال', 'ل']
const SUF = ['', 'ش', 'ها', 'هم', 'كم', 'نا', 'ني', 'ك', 'ه', 'ي', 'لي', 'له', 'لك', 'هاش', 'هوش', 'كش']

/** Formas candidatas de uma palavra árabe sem clíticos (a própria forma primeiro); todas com 2+ letras. */
export function candidatosArabe(forma: string): string[] {
  const n = normalizaArabe(forma), out = new Set([n])
  for (const a of PRE1) for (const b of PRE2) for (const c of PRE3) {
    const pre = a + b + c
    if (!n.startsWith(pre)) continue
    for (const s of SUF) {
      if (!n.endsWith(s) || n.length - pre.length - s.length < 2) continue
      out.add(n.slice(pre.length, n.length - s.length))
    }
  }
  return [...out]
}

/** Posto do lema de uma forma; a lista de frequência grafa ß como ss; o árabe é normalizado como a lista CAMeL. */
export const postoDe = (freq: Freq, forma: string): number | undefined => {
  if (!ARABE.test(forma)) return freq.get(forma) ?? freq.get(forma.replace(/ß/g, 'ss'))
  let melhor: number | undefined
  for (const c of candidatosArabe(forma)) { const r = freq.get(c); if (r !== undefined && (melhor === undefined || r < melhor)) melhor = r }
  return melhor
}

/** Núcleo de um idioma a partir das formas do currículo: palavras de 2+ letras, já na grafia da lista. */
export function nucleoDeFormas(formas: string[], lang: string): string[] {
  return [...new Set(formas.flatMap(f => palavras(f, lang)).filter(p => p.length >= 2).map(formaDaLista))].sort()
}

export function lerFreq(txt: string): Freq {
  const f: Freq = new Map()
  for (const l of txt.split('\n')) { const i = l.indexOf(' '); if (i > 0) f.set(l.slice(0, i), Number(l.slice(i + 1))) }
  return f
}

interface Cena { no: string; falas: Line[]; ditas: string[]; temOk: boolean; temProducao: boolean }

/** Balões do mundo e frases de apoio contam como mais um lugar de reencontro, mas não são cena a conferir. */
const avisos = (c: CityContent, nivel: Level): Cena => ({
  no: '(avisos)', falas: Object.values(c.barks?.[nivel] ?? {}).filter((l): l is Line => !!l?.de),
  ditas: Object.values(c.helpers ?? {}).filter(Boolean), temOk: false, temProducao: false,
})

function cenas(c: CityContent, nivel: Level): Cena[] {
  return Object.entries(c.dialog[nivel] ?? {}).map(([no, n]) => {
    const certas = n.choices.filter(ch => ch.ok && !ch.info)
    return {
      no,
      falas: [...n.lines, ...n.choices.flatMap(ch => ch.reply ?? [])],
      ditas: n.choices.flatMap(ch => [ch.de, ...(ch.producoes ?? [])]),
      temOk: certas.length > 0,
      temProducao: certas.some(ch => (ch.producoes ?? []).length > 0),
    }
  })
}

const alvoRe = (c: CityContent) => c.lexicon.map(w => ({ w, re: new RegExp(w.re, 'giu') }))
const tem = (re: RegExp, t: string) => { re.lastIndex = 0; return re.test(t) }

export interface Alvo { palavra: string; cenas: number; vozes: number; dita: boolean }
export interface Resumo {
  cidade: string; nivel: Level; cenas: number; falas: number
  /** % das palavras ouvidas/lidas dentro da faixa de frequência do nível ou do `lexicon`. */
  cobertura: number
  mediaPorFala: number
  alvos: Alvo[]
}

/** Retrato da cidade num nível: cobertura por frequência e reencontro de cada palavra-alvo. */
export function resumo(c: CityContent, nivel: Level, freq: Freq, nomes: string[] = [], nucleo: string[] = []): Resumo {
  const cs = cenas(c, nivel), alvos = alvoRe(c), proprio = nomesDe(c, nomes), comum = new Set(nucleo)
  let total = 0, dentro = 0, falas = 0
  for (const cena of cs) for (const l of cena.falas) {
    falas++
    const { comuns, raras } = separar(l.de, nivel, freq, alvos.map(a => a.re), proprio, c.lang, comum)
    total += comuns + raras.length; dentro += comuns
  }
  return {
    cidade: c.id, nivel, cenas: cs.length, falas,
    cobertura: total ? Math.round(1000 * dentro / total) / 10 : 100,
    mediaPorFala: falas ? Math.round(10 * total / falas) / 10 : 0,
    alvos: alvos.map(({ w, re }) => {
      const cs = [...cenas(c, nivel), avisos(c, nivel)]
      const onde = cs.filter(cena => cena.falas.some(l => tem(re, l.de)) || cena.ditas.some(d => tem(re, d)))
      const vozes = new Set(cs.flatMap(cena => cena.falas.filter(l => tem(re, l.de)).map(l => l.who)))
      return { palavra: w.de, cenas: onde.length, vozes: vozes.size, dita: cs.some(cena => cena.ditas.some(d => tem(re, d))) }
    }),
  }
}

const nomesDe = (c: CityContent, nomes: string[]) =>
  new Set([...nomes, c.name, ...Object.values(c.speakers).filter((s): s is string => !!s)].flatMap(t => palavras(t, c.lang)))

/**
 * Mandarim: `Intl.Segmenter('zh')` junta palavras-função e pares muito comuns (`我在`, `都可以`, `太好了`)
 * onde a lista de frequência (UD Chinese-GSD) separa os termos ou dá posto baixo a palavras de conversa
 * (`你好` = 2418, corpus de Wikipédia). Só aceita quando cada pedaço está no núcleo (≤ 800).
 */
function compostoComumZh(p: string, freq: Freq, limite: number): boolean {
  if (!/^\p{Script=Han}{2,4}$/u.test(p)) return false
  const teto = Math.min(limite, 800)
  const ok = (s: string) => { const r = postoDe(freq, s); return r !== undefined && r <= teto }
  const cs = [...p]
  for (let i = 1; i < cs.length; i++) {
    const a = cs.slice(0, i).join(''), b = cs.slice(i).join('')
    if (ok(a) && ok(b)) return true
    for (let j = i + 1; j < cs.length; j++) {
      if (ok(a) && ok(cs.slice(i, j).join('')) && ok(cs.slice(j).join(''))) return true
    }
  }
  return false
}

/** Conta palavras comuns e devolve as raras (fora da faixa do nível, do `lexicon` e dos nomes próprios). */
function separar(texto: string, nivel: Level, freq: Freq, alvos: RegExp[], proprio: Set<string>, lang?: string,
  nucleo: Set<string> = new Set()) {
  let resto = texto, glosadas = 0
  for (const re of alvos) { re.lastIndex = 0; resto = resto.replace(re, () => { glosadas++; return ' ' }) }
  const raras: string[] = []
  let comuns = glosadas
  for (const p of palavras(resto, lang)) {
    const posto = postoDe(freq, p)
    // Japonês: o Intl.Segmenter corta flexões (ありま|せん, してい|ます) onde a lista de frequência não corta;
    // pedaço só de hiragana com até 3 letras é gramática, não palavra nova.
    if (proprio.has(p) || p.length < 2 || (posto !== undefined && posto <= TETO[nivel].posto) || nucleo.has(formaDaLista(p))
      || /^\p{Script=Hiragana}{1,3}$/u.test(p)
      || (lang === 'zh' && compostoComumZh(p, freq, TETO[nivel].posto))) comuns++
    else raras.push(p)
  }
  return { comuns, raras }
}

export const temExcecaoFrequencia = (base: Base, lang: string): boolean =>
  (base.semFrequencia?.[lang]?.trim().length ?? 0) > 10

/** Todos os achados da régua, cena por cena. `soNovos` deixa de fora os nós anteriores à régua e as exceções. */
export function regua(cidades: CityContent[], freqs: Partial<Record<string, Freq>>, base: Base, soNovos = true): Achado[] {
  const out: Achado[] = []
  for (const c of cidades) {
    const freq = freqs[c.lang]
    if (!freq && !temExcecaoFrequencia(base, c.lang)) throw new Error(`Sem frequência nem exceção documentada para ${c.lang}`)
    const antigos = new Set(base.antigos[c.id] ?? []), alvos = alvoRe(c), proprio = nomesDe(c, base.nomes[c.lang] ?? [])
    const nucleo = new Set(base.nucleo?.[c.lang] ?? [])
    const informativa = (base.raridadeInformativa?.[c.lang]?.trim().length ?? 0) > 10
    for (const nivel of LEVELS) {
      const cs = cenas(c, nivel), extra = avisos(c, nivel)
      const usa = (cena: Cena, re: RegExp) => cena.falas.some(l => tem(re, l.de)) || cena.ditas.some(d => tem(re, d))
      for (const cena of cs) {
        if (soNovos && antigos.has(cena.no)) continue
        const add = (regra: Regra, detalhe: string) => {
          if (soNovos && base.excecoes.some(e => e.cidade === c.id && e.no === cena.no && e.regra === regra)) return
          out.push({ cidade: c.id, nivel, no: cena.no, regra, detalhe })
        }
        const raras = new Set<string>()
        for (const l of cena.falas) {
          const n = palavras(l.de, c.lang).length
          if (n > TETO[nivel].palavrasPorFala) add('fala-longa', `${n} palavras (teto ${TETO[nivel].palavrasPorFala}): "${l.de}"`)
          if (freq && !informativa) for (const r of separar(l.de, nivel, freq, alvos.map(a => a.re), proprio, c.lang, nucleo).raras) raras.add(r)
        }
        if (raras.size) add('rara-sem-glosa', [...raras].join(', '))
        const daqui = alvos.filter(a => usa(cena, a.re))
        const soDaqui = daqui.filter(a => ![...cs, extra].some(o => o !== cena && usa(o, a.re)))
        if (soDaqui.length > TETO[nivel].novasPorCena) add('novas-demais', `${soDaqui.length} (teto ${TETO[nivel].novasPorCena}): ${soDaqui.map(a => a.w.de).join(', ')}`)
        if (cs.length > 1 && cena.falas.length && daqui.length === soDaqui.length) add('sem-reencontro', daqui.length ? `só palavras exclusivas: ${daqui.map(a => a.w.de).join(', ')}` : 'nenhuma palavra do `lexicon` aparece aqui')
        if (cena.temOk && !cena.temProducao) add('sem-fala-propria', 'nenhuma escolha certa com `producoes`')
      }
    }
  }
  return out
}

/** A régua no formato que `validarRoteiro` recebe (ContextoRoteiro.regua): estrita, e diz por que um nó está isento. */
export function reguaDoRoteiro(freqs: Partial<Record<string, Freq>>, base: Base): {
  achados: (city: CityContent) => Achado[]
  isencao: (cidade: string, no: string) => string | undefined
} {
  const cache = new WeakMap<CityContent, Achado[]>() // por objeto: uma cópia mutada da cidade é medida de novo
  return {
    achados: city => {
      if (!cache.has(city)) cache.set(city, regua([city], freqs, base, false))
      return cache.get(city)!
    },
    isencao: (cidade, no) => {
      if ((base.antigos[cidade] ?? []).includes(no)) return 'em regua-base.json › antigos'
      const ex = base.excecoes.filter(e => e.cidade === cidade && e.no === no)
      return ex.length ? `exceção em regua-base.json › excecoes: ${ex.map(e => e.regra).join(', ')}` : undefined
    },
  }
}

// ── Mapa de vocabulário: cada palavra-alvo ao longo do jogo (planejar o que repetir, pedir e introduzir). ──
// Fontes e limites dos números: vault `specs/vocabulario.md`. Conta falas escritas, não o que cada jogador viu.

/** Lemas do idioma por frequência (índice 0 = mais comum) com a classe: N V A D(advérbio) F(função) P(próprio) X. */
export interface Lemas { lema: string[]; classe: string }

export function lerLemas(txt: string): Lemas {
  const lema: string[] = []
  let classe = ''
  for (const l of txt.split('\n')) { const i = l.lastIndexOf(' '); if (i > 0) { lema.push(l.slice(0, i)); classe += l.slice(i + 1) } }
  return { lema, classe }
}

/** Dose de encontros escritos no nível. Abaixo de 8, estudos de leitura quase não acham retenção meses depois. */
export type Dose = 'semente' | 'broto' | 'firme'
export const DOSE_FIRME = 8
export const DOSE_BROTO = 3
export const doseDe = (encontros: number): Dose => encontros >= DOSE_FIRME ? 'firme' : encontros >= DOSE_BROTO ? 'broto' : 'semente'

export interface PalavraMapa {
  palavra: string; pt: string
  /** Posto do lema na frequência do idioma; ausente = fora dos 6000 mais comuns. */
  posto?: number
  /** Parecida com a tradução em português (heurística de grafia): costuma ser mais fácil de aprender e de lembrar. */
  parecida: boolean
  /** Mais de uma palavra: bloco pronto, que pede mais encontros que palavra solta. */
  expressao: boolean
  /** Falas do nível em que o jogador lê/ouve a palavra (diálogo + balões). */
  encontros: number
  /** Respostas visíveis do jogador que trazem a palavra (também são leitura). */
  escolhas: number
  cenas: string[]
  vozes: number
  /** Aparece numa resposta que o jogador pode escolher. */
  dita: boolean
  /** Aparece numa variante de `producoes` (fala própria). */
  pedida: boolean
  /** Algum morador tem fala escrita com `rev:` para trazer esta palavra de volta. */
  volta: boolean
  dose: Dose
}

const semAcento = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase()
const ARTIGO = /^(?:(?:der|die|das|ein|eine|le|la|les|un|une|o|a|os|as|um|uma)\s+|l['’]\s*)/i
const nucleo = (s: string) => semAcento(s.trim().replace(ARTIGO, '')).replace(/[^a-zß ]/g, '').trim()

function distancia(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}

/** Heurística de cognata: grafia do termo perto de alguma das traduções (sem artigo nem acento). */
export function parecida(termo: string, pt: string): boolean {
  const formas = termo.split('/').map(nucleo).filter(t => t.length >= 4)
  const glosas = pt.split(/[/,(]/).map(nucleo).filter(t => t.length >= 4)
  return formas.some(t => glosas.some(g => 1 - distancia(t, g) / Math.max(t.length, g.length) >= 0.55))
}

/** Uma linha por palavra-alvo usada no nível, da menos encontrada para a mais. */
export function mapa(c: CityContent, nivel: Level, freq: Freq): PalavraMapa[] {
  const cs = cenas(c, nivel), extra = avisos(c, nivel), todas = [...cs, extra]
  const producoes = Object.values(c.dialog[nivel] ?? {}).flatMap(n => n.choices.flatMap(ch => ch.producoes ?? []))
  const voltam = new Set(revEscritas(c).map(f => vocabKey(c.lang, f.slice(REV.length))))
  return alvoRe(c).map(({ w, re }): PalavraMapa => {
    const falas = todas.flatMap(cena => cena.falas.filter(l => tem(re, l.de)))
    const principal = palavras(w.de.split('/')[0].replace(ARTIGO, ''), c.lang)
    return {
      palavra: w.de, pt: w.pt,
      posto: principal.length === 1 ? postoDe(freq, principal[0]) : undefined,
      parecida: parecida(w.de, w.pt),
      expressao: principal.length > 1,
      encontros: falas.length,
      escolhas: Object.values(c.dialog[nivel] ?? {}).reduce((n, node) => n + node.choices.filter(ch => tem(re, ch.de)).length, 0),
      cenas: todas.filter(cena => cena.falas.some(l => tem(re, l.de)) || cena.ditas.some(d => tem(re, d))).map(cena => cena.no),
      vozes: new Set(falas.map(l => l.who)).size,
      dita: todas.some(cena => cena.ditas.some(d => tem(re, d))),
      pedida: producoes.some(p => tem(re, p)),
      volta: w.de.split('/').some(t => voltam.has(vocabKey(c.lang, t))),
      dose: doseDe(falas.length),
    }
  }).filter(p => p.encontros > 0 || p.dita).sort((a, b) => a.encontros - b.encontros || a.palavra.localeCompare(b.palavra))
}

export interface Lacunas {
  /** Lemas diferentes que o jogador lê/ouve no nível (formas do mesmo lema contam uma vez). */
  distintos: number
  /** Dos `n` lemas mais comuns do idioma, quantos aparecem. */
  presentes: number; n: number
  /** Palavras de conteúdo (N, V, A, D) entre os `n` mais comuns que ainda não aparecem, por frequência. */
  faltam: string[]
}

/** O que o nível já cobre do núcleo de frequência do idioma e o que ainda falta. */
export function lacunas(c: CityContent, nivel: Level, freq: Freq, lemas: Lemas, n = 300): Lacunas {
  const postos = new Set<number>(), soltas = new Set<string>()
  const textos = [...cenas(c, nivel), avisos(c, nivel)].flatMap(cena => [...cena.falas.map(l => l.de), ...cena.ditas])
  for (const t of textos) for (const p of palavras(t, c.lang)) { const r = postoDe(freq, p); if (r) postos.add(r); else soltas.add(p) }
  const faltam: string[] = []
  let presentes = 0
  for (let i = 0; i < Math.min(n, lemas.lema.length); i++) {
    if (postos.has(i + 1)) presentes++
    else if ('NVAD'.includes(lemas.classe[i])) faltam.push(lemas.lema[i])
  }
  return { distintos: postos.size + soltas.size, presentes, n, faltam }
}

/** Entradas do `lexicon` repetidas ou que disputam a mesma palavra: bagunçam a contagem e a revisão. */
export function duplicadas(c: CityContent): string[] {
  const out: string[] = []
  const alvos = alvoRe(c)
  alvos.forEach((a, i) => alvos.slice(i + 1).forEach(b => {
    const cabecas = (w: { de: string }) => w.de.split('/').map(s => s.trim())
    if (a.w.de === b.w.de) out.push(`"${a.w.de}" aparece duas vezes`)
    else if (cabecas(b.w).some(h => tem(a.re, h)) && cabecas(a.w).some(h => tem(b.re, h))) out.push(`"${a.w.de}" e "${b.w.de}" casam a mesma palavra`)
  }))
  return out
}

/** Mínimo de aparições (falas + respostas visíveis) para uma palavra-alvo nova estrear num nível. */
export const ESTREIA_MIN = DOSE_BROTO
export interface Estreia { cidade: string; nivel: Level; palavra: string; aparicoes: number }

/**
 * Palavras-alvo novas que estreiam com menos de `ESTREIA_MIN` aparições num nível em que são usadas.
 * Uma aparição só quase não deixa rastro; repetir na estreia é o que o capítulo pode fazer hoje pelo de amanhã.
 */
export function estreiasCurtas(cidades: CityContent[], base: Base): Estreia[] {
  const out: Estreia[] = []
  for (const c of cidades) {
    const antigas = base.palavrasAntigas?.[c.id]
    if (!antigas) continue
    const livres = new Set([...antigas, ...(base.sementesAceitas ?? []).filter(s => s.cidade === c.id).map(s => s.palavra)])
    for (const nivel of LEVELS) for (const p of mapa(c, nivel, new Map())) {
      const aparicoes = p.encontros + p.escolhas
      if (!livres.has(p.palavra) && aparicoes < ESTREIA_MIN) out.push({ cidade: c.id, nivel, palavra: p.palavra, aparicoes })
    }
  }
  return out
}
