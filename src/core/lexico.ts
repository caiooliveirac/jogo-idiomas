// Régua de autoria (ferramenta, sem DOM): mede se uma cena cabe no nível e recicla o que o jogador já viu.
// Não mede proficiência de ninguém (T-15): olha só o conteúdo escrito. Regras e fontes: vault `specs/aquisicao.md`.
import type { CityContent, Level, Line } from './types.ts'
import { LEVELS } from './types.ts'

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

export const palavras = (texto: string): string[] =>
  (texto.normalize('NFC').match(/[\p{L}\p{M}]+(?:-[\p{L}\p{M}]+)*/gu) ?? []).map(p => p.toLocaleLowerCase())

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
export function resumo(c: CityContent, nivel: Level, freq: Freq, nomes: string[] = []): Resumo {
  const cs = cenas(c, nivel), alvos = alvoRe(c), proprio = nomesDe(c, nomes)
  let total = 0, dentro = 0, falas = 0
  for (const cena of cs) for (const l of cena.falas) {
    falas++
    const { comuns, raras } = separar(l.de, nivel, freq, alvos.map(a => a.re), proprio)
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
  new Set([...nomes, c.name, ...Object.values(c.speakers).filter((s): s is string => !!s)].flatMap(palavras))

/** Conta palavras comuns e devolve as raras (fora da faixa do nível, do `lexicon` e dos nomes próprios). */
function separar(texto: string, nivel: Level, freq: Freq, alvos: RegExp[], proprio: Set<string>) {
  let resto = texto, glosadas = 0
  for (const re of alvos) { re.lastIndex = 0; resto = resto.replace(re, () => { glosadas++; return ' ' }) }
  const raras: string[] = []
  let comuns = glosadas
  for (const p of palavras(resto)) {
    const posto = freq.get(p)
    if (proprio.has(p) || p.length < 2 || (posto !== undefined && posto <= TETO[nivel].posto)) comuns++
    else raras.push(p)
  }
  return { comuns, raras }
}

/** Todos os achados da régua, cena por cena. `soNovos` deixa de fora os nós anteriores à régua e as exceções. */
export function regua(cidades: CityContent[], freqs: Record<string, Freq>, base: Base, soNovos = true): Achado[] {
  const out: Achado[] = []
  for (const c of cidades) {
    const freq = freqs[c.lang]
    if (!freq) continue
    const antigos = new Set(base.antigos[c.id] ?? []), alvos = alvoRe(c), proprio = nomesDe(c, base.nomes[c.lang] ?? [])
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
          const n = palavras(l.de).length
          if (n > TETO[nivel].palavrasPorFala) add('fala-longa', `${n} palavras (teto ${TETO[nivel].palavrasPorFala}): "${l.de}"`)
          for (const r of separar(l.de, nivel, freq, alvos.map(a => a.re), proprio).raras) raras.add(r)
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
