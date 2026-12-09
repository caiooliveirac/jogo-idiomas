// Tradutor do jogador e "Me ajuda a responder" na conversa livre (#718/#724): seis ajudas distintas, ensaio
// privado, adaptação ao rascunho e registro de cada uso na conta. Sem DOM direto: o campo de texto, o fetch,
// a voz e o registro entram por parâmetro; o HTML sai de funções puras (testável sem navegador).
// Contrato do servidor (t3): POST /conversa/assistente → { ok, resultado }, POST /conversa/assistente/voz → áudio.
// Sem servidor, um fallback local honesto responde com o que o aparelho tem (fala do morador, ficha, Caderno).
import { ic } from './icones.ts'
import type { ResultadoAssistente } from '../core/conversa/assistente.ts'
import type { AjudasDoTurno, Evidencia, Fala } from '../core/conversa/tipos.ts'
import {
  memoriaAjudasVazia, registrarEventosAjuda, registrarTurnosElegiveis as registrarTurnosMemoria,
  type ClasseEventoAjuda, type DesfechoAjuda, type EventoAjuda, type FuncaoAjuda, type MemoriaAjudas, type SubacaoAjuda, type TurnoElegivel,
} from '../core/conversa/memoria-ajudas.ts'
import { ehLatino, fracaoNativa, normalizar, parecePortuguesBr } from '../core/conversa/escrita.ts'
import { idVariante } from '../core/conversa/adaptacao.ts'
import { langDe } from '../core/conversa/livro.ts'
import type { Level } from '../core/types.ts'
import { esc } from './vocab.ts'
import { isRtlLang, langDisplayName, rtlAttr } from './direcao-texto.ts'
import { criarEntradaVoz, type EntradaVoz, type FabricaReconhecedor } from './voz-entrada.ts'

// ───────────────────────── Contrato com /conversa/assistente (subconjunto estável do t3) ─────────────────────────

export type TipoAssistenteUI =
  | 'traduzir' | 'simplificar' | 'entender' | 'ideias' | 'falta_palavra' | 'comeco' | 'parecido' | 'ensaiar' | 'naturalidade'
export type TomUI = 'padrao' | 'mais-informal' | 'mais-educado' | 'mais-curto'

export interface LembrancaRealUI {
  id: string
  fonte: 'registro' | 'livro' | 'vocab' | 'relacao'
  orig: string
  rom?: string
  pt?: string
  npc?: string
  npcNome?: string
  onde?: string
  situacao?: string
  t?: number
}

export interface PedidoAssistenteUI {
  tipo: TipoAssistenteUI
  cidade: string
  npc: string
  nivel: Level
  rascunho?: string
  origemIdioma?: string
  selecao?: { inicio: number; fim: number; texto?: string }
  ultimaFala?: Fala | null
  historico?: { quem: 'jogador' | 'npc'; texto: string }[]
  intencao?: string
  passoComeco?: 1 | 2 | 3
  tom?: TomUI
  cena?: string
  lembrancasReais?: LembrancaRealUI[]
}

export interface IdeiaUI { id: string; titulo: string; resumo: string; direcao: string }
export interface SugestaoPalavraUI { orig: string; rom: string; pt: string; nota?: string }
export type TipoAto = 'pergunta' | 'convite' | 'brincadeira' | 'comentario' | 'pedido' | 'saudacao' | 'ambiguo'

export interface RespostaAssistenteUI {
  tipo: TipoAssistenteUI
  origem: 'api' | 'local'
  idiomaDetectado?: string
  origemUsada?: string
  original?: string
  fala?: Fala
  nota?: string
  intencaoSocial?: string
  tipoAto?: TipoAto
  leituras?: string[]
  espacoResposta?: string
  ideias?: IdeiaUI[]
  lacuna?: string
  sugestoesPalavra?: SugestaoPalavraUI[]
  intervalo?: { inicio: number; fim: number }
  passo?: 1 | 2 | 3
  abertura?: Fala
  pistaExtra?: Fala
  fraseInteira?: Fala
  encontrou?: boolean
  lembranca?: { fonte?: string; orig: string; rom?: string; pt?: string; npc?: string; npcNome?: string; situacao?: string; t?: number; resumo: string }
  adaptacao?: Fala
  novaExpressao?: Fala
  aviso?: string
  dicaPronuncia?: string
  natural?: boolean
  avaliacao?: string
  alternativasTom?: { tom: TomUI; fala: Fala; nota: string }[]
}

const s = (x: unknown, max = 400) => (typeof x === 'string' ? x.trim().slice(0, max) : '')
const falaDe = (x: unknown): Fala | undefined => {
  if (!x || typeof x !== 'object') return undefined
  const o = x as Record<string, unknown>
  const orig = s(o.orig, 300)
  return orig ? { orig, rom: s(o.rom, 300), pt: s(o.pt, 300) } : undefined
}
const TIPOS: readonly TipoAssistenteUI[] = ['traduzir', 'simplificar', 'entender', 'ideias', 'falta_palavra', 'comeco', 'parecido', 'ensaiar', 'naturalidade']
const TONS: readonly TomUI[] = ['padrao', 'mais-informal', 'mais-educado', 'mais-curto']

/** Compatibilidade de apresentação com o contrato canônico t1/t3 (sem duplicar o motor). */
function apresentarResultado(r: ResultadoAssistente, tipo: TipoAssistenteUI): RespostaAssistenteUI | null {
  const esperado = tipo === 'simplificar' ? 'traduzir' : tipo
  if (r.acao !== esperado) return null
  const base = { tipo, origem: r.origem }
  switch (r.acao) {
    case 'traduzir': return { ...base, original: r.textoOriginal, idiomaDetectado: r.idiomaOrigemDetectado,
      origemUsada: r.idiomaOrigemEfetivo, fala: r.fala, nota: r.notas.join(' '), aviso: r.fala.orig ? undefined : r.notas.join(' ') }
    case 'entender': return { ...base, tipoAto: r.tipoIntencao, intencaoSocial: r.intencaoPt,
      leituras: r.leiturasPlausiveis.map(l => l.leitura), espacoResposta: r.oQueEsperaPt }
    case 'ideias': return { ...base, ideias: r.ideias.map(i => ({ id: i.id, titulo: i.tituloPt, resumo: i.descricaoPt, direcao: i.rumo })) }
    case 'falta_palavra': return { ...base, lacuna: r.alvo?.consulta, intervalo: r.alvo ? { inicio: r.alvo.inicio, fim: r.alvo.fim } : undefined,
      sugestoesPalavra: r.sugestoes.map(s => ({ ...s.fala, nota: s.notaPt })), aviso: r.sugestoes.length ? undefined : r.orientacaoPt }
    case 'comeco': return { ...base, abertura: r.comeco, pistaExtra: r.pistaExtra, fraseInteira: r.fraseInteira, nota: r.dicaConstrucaoPt }
    case 'parecido': return { ...base, encontrou: r.encontrou, aviso: r.explicacaoPt,
      ...(r.melhor ? { lembranca: { ...r.melhor.falaOriginal, fonte: r.melhor.fonte, npc: r.melhor.npc, npcNome: r.melhor.npcNome,
        situacao: r.melhor.onde, t: r.melhor.t, resumo: r.melhor.comoAdaptarPt }, adaptacao: r.melhor.adaptacao } : {}),
      novaExpressao: r.aprenderNova?.sugestaoNova }
    case 'ensaiar': return { ...base, fala: r.estado.fala, aviso: r.estado.avisoMicrofonePt }
    case 'naturalidade': return { ...base, natural: r.veredito === 'natural', avaliacao: r.avaliacaoPt, fala: r.versaoRecomendada,
      alternativasTom: r.alternativasTom.map(a => ({ tom: ({ casual: 'mais-informal', educado: 'mais-educado', direto: 'mais-curto' } as const)[a.tom], fala: a.fala, nota: a.quandoUsarPt })) }
  }
}

/** Lê `{ resultado }` do servidor com defesa: campo estranho some, Fala sem `orig` some. `null` = inválido. */
export function lerRespostaAssistenteUI(b: unknown, tipoPedido: TipoAssistenteUI): RespostaAssistenteUI | null {
  const raiz = (b && typeof b === 'object' ? (b as Record<string, unknown>) : null)
  let o = (raiz?.resultado && typeof raiz.resultado === 'object' ? raiz.resultado : raiz) as Record<string, unknown> | null
  if (!o || raiz?.ok === false) return null
  if (typeof o.acao === 'string') {
    try { o = apresentarResultado(o as unknown as ResultadoAssistente, tipoPedido) as unknown as Record<string, unknown> | null }
    catch { return null }
  }
  if (!o || o.tipo !== tipoPedido) return null
  const tipo = tipoPedido
  const r: RespostaAssistenteUI = { tipo, origem: o.origem === 'local' ? 'local' : 'api' }
  for (const k of ['idiomaDetectado', 'origemUsada', 'original', 'nota', 'intencaoSocial', 'espacoResposta', 'lacuna', 'aviso', 'dicaPronuncia', 'avaliacao'] as const) {
    const v = s(o[k], 600); if (v) r[k] = v
  }
  for (const k of ['fala', 'abertura', 'pistaExtra', 'fraseInteira', 'adaptacao', 'novaExpressao'] as const) {
    const v = falaDe(o[k]); if (v) r[k] = v
  }
  const atos: readonly TipoAto[] = ['pergunta', 'convite', 'brincadeira', 'comentario', 'pedido', 'saudacao', 'ambiguo']
  const ato = atos.find(a => a === o.tipoAto); if (ato) r.tipoAto = ato
  if (Array.isArray(o.leituras)) r.leituras = o.leituras.map(x => s(x, 300)).filter(Boolean).slice(0, 4)
  if (Array.isArray(o.ideias)) {
    r.ideias = o.ideias.map((x, i) => {
      const y = (x ?? {}) as Record<string, unknown>
      const titulo = s(y.titulo, 160)
      return titulo ? { id: s(y.id, 40) || `i${i + 1}`, titulo, resumo: s(y.resumo, 300), direcao: s(y.direcao, 60) } : null
    }).filter((x): x is IdeiaUI => x !== null).slice(0, 3)
  }
  if (Array.isArray(o.sugestoesPalavra)) {
    r.sugestoesPalavra = o.sugestoesPalavra.map(x => {
      const f = falaDe(x); return f ? { ...f, ...(s((x as Record<string, unknown>).nota, 200) ? { nota: s((x as Record<string, unknown>).nota, 200) } : {}) } : null
    }).filter((x): x is SugestaoPalavraUI => x !== null).slice(0, 4)
  }
  const iv = o.intervalo as Record<string, unknown> | undefined
  if (iv && Number.isInteger(iv.inicio) && Number.isInteger(iv.fim)) r.intervalo = { inicio: iv.inicio as number, fim: iv.fim as number }
  if (o.passo === 1 || o.passo === 2 || o.passo === 3) r.passo = o.passo
  if (typeof o.encontrou === 'boolean') r.encontrou = o.encontrou
  if (typeof o.natural === 'boolean') r.natural = o.natural
  const l = o.lembranca as Record<string, unknown> | undefined
  if (l && s(l.orig)) {
    r.lembranca = { orig: s(l.orig, 300), resumo: s(l.resumo, 400) }
    for (const k of ['fonte', 'rom', 'pt', 'npc', 'npcNome', 'situacao'] as const) { const v = s(l[k], 300); if (v) r.lembranca[k] = v }
    if (typeof l.t === 'number') r.lembranca.t = l.t
  }
  if (Array.isArray(o.alternativasTom)) {
    r.alternativasTom = o.alternativasTom.map(x => {
      const y = (x ?? {}) as Record<string, unknown>
      const tom = TONS.find(t => t === y.tom); const fala = falaDe(y.fala)
      return tom && fala ? { tom, fala, nota: s(y.nota, 300) } : null
    }).filter((x): x is { tom: TomUI; fala: Fala; nota: string } => x !== null)
  }
  return r
}

export interface ClienteAssistente {
  pedir(p: PedidoAssistenteUI): Promise<RespostaAssistenteUI | null>
  /** Áudio curto no idioma do morador (tradutor, ensaio, ajuda); `null` = sem voz agora. */
  voz(texto: string, finalidade: 'tradutor' | 'ensaio' | 'ajuda', ctx: { cidade: string; npc: string; lang: string }): Promise<Blob | null>
}

/** Cliente das rotas do assistente: qualquer falha (rede, 4xx/5xx, tempo, JSON ruim) vira `null` → fallback local. */
export function criarClienteAssistente(o: { fetch: typeof fetch; api: string }): ClienteAssistente {
  const post = (rota: string, corpo: unknown) =>
    o.fetch(`${o.api}${rota}`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })
  return {
    async pedir(p) {
      try {
        const r = await post('/conversa/assistente', p)
        if (!r?.ok) return null
        return lerRespostaAssistenteUI(await r.json(), p.tipo)
      } catch { return null }
    },
    async voz(texto, finalidade, ctx) {
      try {
        const r = await post('/conversa/assistente/voz', { texto: texto.slice(0, 220), finalidade, ...ctx })
        if (!r?.ok || r.status === 204) return null
        return await r.blob()
      } catch { return null }
    },
  }
}

// ───────────────────────── Idiomas, rascunho e inserção (puros) ─────────────────────────

/** Idiomas de conversa suportados (mesma lista de core/conversa/idiomas). */
export const IDIOMAS_CONVERSA_UI = ['zh', 'ja', 'arz', 'ar', 'de', 'fr', 'en'] as const

/** Apoio de leitura por idioma: mandarim com pinyin tonal, japonês com romaji, árabe com transliteração. */
export const APOIO_LEITURA: Record<string, string> = { zh: 'pinyin', ja: 'romaji', arz: 'transliteração', ar: 'transliteração' }
export const ESCRITA: Record<string, string> = {
  zh: 'caracteres simplificados', ja: 'kana e kanji', arz: 'escrita árabe', ar: 'escrita árabe', de: 'alfabeto latino', fr: 'alfabeto latino', en: 'alfabeto latino',
}

/** Origens do tradutor: começa em "Detectar idioma"; a escolha manual corrige a detecção. */
export const ORIGENS_TRADUTOR: readonly { v: string; rotulo: string }[] = [
  { v: 'auto', rotulo: 'Detectar idioma' }, { v: 'pt', rotulo: 'Português' }, { v: 'en', rotulo: 'Inglês' }, { v: 'es', rotulo: 'Espanhol' },
  { v: 'de', rotulo: 'Alemão' }, { v: 'fr', rotulo: 'Francês' }, { v: 'ja', rotulo: 'Japonês' }, { v: 'zh', rotulo: 'Mandarim' },
  { v: 'ar', rotulo: 'Árabe' }, { v: 'arz', rotulo: 'Árabe egípcio' },
]

const nomeLingua = (lang: string) => (lang === 'pt' ? 'português' : lang === 'es' ? 'espanhol' : langDisplayName(lang))

/** Idioma provável de um texto curto (modo "Detectar idioma"); o jogador pode corrigir no seletor. */
export function detectarIdioma(texto: string, langAlvo: string): string {
  const t = texto.trim()
  if (!t) return 'pt'
  if (/[぀-ヿ]/.test(t)) return 'ja'
  if (/[一-鿿]/.test(t)) return langAlvo === 'ja' ? 'ja' : 'zh'
  if (/[؀-ۿ]/.test(t)) return langAlvo === 'arz' ? 'arz' : 'ar'
  if (parecePortuguesBr(t, langAlvo)) return 'pt'
  if (/\b(quiero|gracias|dónde|donde|usted|también|hola|porque|pero|muy)\b/i.test(t) && !/[ãõç]/i.test(t)) return 'es'
  let melhor = 'pt', maior = 0
  for (const l of ['de', 'fr', 'en']) { const f = fracaoNativa(l, t); if (f > maior) { maior = f; melhor = l } }
  return maior >= 0.45 ? melhor : 'pt'
}

export type AcaoAjuda = 'entender' | 'ideias' | 'falta_palavra' | 'comeco' | 'parecido' | 'ensaiar'
export type AcaoDestacavel = 'ideias' | 'falta_palavra' | 'naturalidade'
export type EstadoRascunho = 'vazio' | 'misto' | 'pronto'

const LACUNA_MARCADA = /\[[^\]]*\]|_{2,}|…|\.{3}|？{2,}|\?{2,}/
const LATIM = /[A-Za-zÀ-ÿĀ-žǍ-ǜ'’]+(?:\s+[A-Za-zÀ-ÿĀ-žǍ-ǜ'’]+)*/g

/** Estado do rascunho para o destaque: vazio → ideia; meia frase/mista → palavra; pronta no idioma → naturalidade. */
export function analisarRascunho(texto: string, lang: string): { estado: EstadoRascunho; destaque: AcaoDestacavel } {
  const t = texto.trim()
  if (!t) return { estado: 'vazio', destaque: 'ideias' }
  if (LACUNA_MARCADA.test(t)) return { estado: 'misto', destaque: 'falta_palavra' }
  const nat = fracaoNativa(lang, t)
  if (!ehLatino(lang) && /[A-Za-zÀ-ÿĀ-žǍ-ǜ]{2,}/.test(t) && nat > 0) return { estado: 'misto', destaque: 'falta_palavra' }
  if (ehLatino(lang) && nat > 0 && parecePortuguesBr(t)) return { estado: 'misto', destaque: 'falta_palavra' }
  const curto = ehLatino(lang) ? t.split(/\s+/).length < 2 : [...t].filter(c => /\p{L}/u.test(c)).length < 3
  if (nat >= 0.6 && !curto) return { estado: 'pronto', destaque: 'naturalidade' }
  return { estado: 'misto', destaque: 'falta_palavra' }
}

export interface Intervalo { inicio: number; fim: number }
export interface Lacuna extends Intervalo { trecho: string; motivo: 'selecao' | 'marcada' | 'mistura' }

/**
 * Trecho em que falta a palavra: 1) a seleção do jogador; 2) lacuna marcada (`[...]`, `___`, `…`);
 * 3) mistura (português ou pinyin no meio da escrita do idioma). `null` = nada a completar.
 */
export function acharLacuna(texto: string, lang: string, sel?: { inicio: number | null; fim: number | null } | null): Lacuna | null {
  const a = sel?.inicio ?? null, b = sel?.fim ?? null
  if (a !== null && b !== null && b > a && b <= texto.length) return { inicio: a, fim: b, trecho: texto.slice(a, b), motivo: 'selecao' }
  const m = LACUNA_MARCADA.exec(texto)
  if (m) return { inicio: m.index, fim: m.index + m[0].length, trecho: m[0].replace(/^\[|\]$/g, '').trim(), motivo: 'marcada' }
  if (!ehLatino(lang)) {
    let melhor: RegExpExecArray | null = null
    for (const x of texto.matchAll(LATIM)) if (!melhor || x[0].length > melhor[0].length) melhor = x as RegExpExecArray
    if (melhor && fracaoNativa(lang, texto) > 0) return { inicio: melhor.index, fim: melhor.index + melhor[0].length, trecho: melhor[0], motivo: 'mistura' }
    return null
  }
  // Latino: sequência de palavras que não são do idioma, ao lado de palavras que são.
  const palavras = [...texto.matchAll(/\S+/g)]
  const doIdioma = palavras.map(p => fracaoNativa(lang, p[0]) > 0)
  if (!doIdioma.some(Boolean)) return null
  let ini = -1, fim = -1, bi = -1, bf = -1
  palavras.forEach((_, i) => {
    if (!doIdioma[i] && /[ãõçáéíóúâêô]|\b(eu|você|quero|gosto|tirar|fotos?|junto|onde|comer|ver|lugar|noite)\b/i.test(palavras[i][0])) {
      if (ini < 0) ini = i
      fim = i
      if (bi < 0 || fim - ini > bf - bi) { bi = ini; bf = fim }
    } else { ini = -1 }
  })
  if (bi < 0) return null
  const inicio = palavras[bi].index, f2 = palavras[bf].index + palavras[bf][0].length
  return { inicio, fim: f2, trecho: texto.slice(inicio, f2), motivo: 'mistura' }
}

/** Inserção cirúrgica: troca só o intervalo escolhido e devolve o cursor logo depois do que entrou. */
export function inserirTrecho(texto: string, iv: Intervalo, insercao: string): { texto: string; cursor: number } {
  const ini = Math.max(0, Math.min(iv.inicio, texto.length))
  const fim = Math.max(ini, Math.min(iv.fim, texto.length))
  return { texto: texto.slice(0, ini) + insercao + texto.slice(fim), cursor: ini + insercao.length }
}

/** Nome sem o original entre parênteses ("Xiǎo Yún (小云)" → "Xiǎo Yún"). */
export const nomeCurto = (nome: string) => nome.replace(/\s*\([^)]*\)\s*$/, '').trim() || nome

/** Rótulos das seis ajudas (o nome do morador no lugar de pronome: a ficha não diz o gênero). */
export function rotulosAjudas(nome: string): Record<AcaoAjuda | 'naturalidade', { icone: string; rotulo: string; dica: string }> {
  const n = nomeCurto(nome)
  return {
    entender: { icone: ic('duvida'), rotulo: `O que ${n} quis dizer?`, dica: 'intenção e situação, em português' },
    ideias: { icone: ic('balao-ideia'), rotulo: 'Me dá uma ideia', dica: 'três rumos para a conversa' },
    falta_palavra: { icone: ic('quebra-cabeca'), rotulo: 'Só me falta uma palavra', dica: 'completa o trecho marcado' },
    comeco: { icone: ic('lapis'), rotulo: 'Me dá só o começo', dica: 'uma abertura, você continua' },
    parecido: { icone: ic('caderno'), rotulo: 'Já sei dizer algo parecido?', dica: 'busca no seu Caderno' },
    ensaiar: { icone: ic('microfone-voz'), rotulo: 'Quero ensaiar antes de falar', dica: `${n} não ouve o ensaio` },
    naturalidade: { icone: ic('brilho'), rotulo: `Soa natural para falar com ${n}?`, dica: 'confere e ajusta o tom' },
  }
}

/** Tipo do ato de fala, sem servidor (pontuação e marcas por idioma). */
export function tipoAtoLocal(f: Pick<Fala, 'orig' | 'pt'>): { tipo: TipoAto; leituras: string[] } {
  const o = f.orig, pt = f.pt.toLowerCase()
  const brinc = /哈哈|笑|😄|😂|ㅋ|haha|lol|mdr|هههه|\(risos\)|brincadeira|brincando/i.test(o + pt)
  const convite = /一起|吧[？?！!。]*$|要不要|行不行|一緒に|ませんか|しよう|lass uns|wollen wir|on y va|allons|on pourrait|let's|shall we|fancy|يلا|تعالى|vamos|que tal|quer ir|bora/i.test(o + ' ' + pt)
  const pergunta = /[?？؟]\s*$|吗[？?]?$|呢[？?]?$|か[？?。]?$/.test(o.trim()) || /\?\s*$/.test(pt)
  if (convite && pergunta) return { tipo: 'ambiguo', leituras: ['Um convite: quer que você vá junto ou topa a ideia.', 'Uma pergunta de verdade: quer saber sua opinião antes de decidir.'] }
  if (brinc && pergunta) return { tipo: 'ambiguo', leituras: ['Uma brincadeira: pede uma reação leve, não uma resposta séria.', 'Uma pergunta: espera que você responda de fato.'] }
  if (convite) return { tipo: 'convite', leituras: [] }
  if (brinc) return { tipo: 'brincadeira', leituras: [] }
  if (pergunta) return { tipo: 'pergunta', leituras: [] }
  return { tipo: 'comentario', leituras: [] }
}

const ROTULO_ATO: Record<TipoAto, string> = {
  pergunta: 'Pergunta', convite: 'Convite', brincadeira: 'Brincadeira', comentario: 'Comentário', pedido: 'Pedido', saudacao: 'Saudação', ambiguo: 'Sentido em aberto',
}

/** Parecença 0..1 entre o que o jogador disse no ensaio e a frase (escrita normalizada por idioma). */
export function parecenca(lang: string, alvo: string, dito: string): number {
  const a = [...normalizar(lang, alvo).replace(/\s+/g, '')], b = [...normalizar(lang, dito).replace(/\s+/g, '')]
  if (!a.length || !b.length) return 0
  const resto = [...b]
  let comum = 0
  for (const c of a) { const i = resto.indexOf(c); if (i >= 0) { comum++; resto.splice(i, 1) } }
  return (2 * comum) / (a.length + b.length)
}

export function retornoEnsaio(lang: string, alvo: string, dito: string): string {
  const p = parecenca(lang, alvo, dito)
  if (p >= 0.9) return 'Saiu como a frase. Pode enviar quando quiser.'
  if (p >= 0.6) return `Quase lá (${Math.round(p * 100)}% igual). Ouça devagar e repita a parte diferente.`
  return 'Saiu diferente da frase. Ouça devagar, olhe o texto e tente de novo.'
}

// ───────────────────────── Fallback local (sem servidor) ─────────────────────────

/** Mínimo para o modo sem rede responder algo verdadeiro: a frase-exemplo de Xi'an e palavras de cena comuns. */
const GLOSSARIO_OFFLINE: Record<string, { pt: string[]; fala: Fala }[]> = {
  zh: [
    { pt: ['tirar fotos', 'tirar foto', 'fotografar', 'paizhao'], fala: { orig: '拍照', rom: 'pāizhào', pt: 'tirar fotos' } },
    { pt: ['juntos', 'junto'], fala: { orig: '一起', rom: 'yìqǐ', pt: 'juntos' } },
    { pt: ['à noite', 'de noite', 'noite'], fala: { orig: '晚上', rom: 'wǎnshang', pt: 'à noite' } },
    { pt: ['bonito', 'bonita', 'lindo', 'linda'], fala: { orig: '好看', rom: 'hǎokàn', pt: 'bonito' } },
    { pt: ['onde'], fala: { orig: '哪里', rom: 'nǎlǐ', pt: 'onde' } },
  ],
  ja: [
    { pt: ['tirar fotos', 'tirar foto', 'fotografar'], fala: { orig: '写真を撮る', rom: 'shashin o toru', pt: 'tirar fotos' } },
    { pt: ['juntos', 'junto'], fala: { orig: '一緒に', rom: 'issho ni', pt: 'juntos' } },
    { pt: ['onde'], fala: { orig: 'どこ', rom: 'doko', pt: 'onde' } },
  ],
  arz: [
    { pt: ['tirar fotos', 'tirar foto', 'fotografar'], fala: { orig: 'أصوّر', rom: 'aṣawwar', pt: 'tirar fotos' } },
    { pt: ['onde'], fala: { orig: 'فين', rom: 'fēn', pt: 'onde' } },
  ],
  ar: [
    { pt: ['tirar fotos', 'tirar foto', 'fotografar'], fala: { orig: 'أصوّر', rom: 'uṣawwir', pt: 'tirar fotos' } },
    { pt: ['onde'], fala: { orig: 'أين', rom: 'ayna', pt: 'onde' } },
  ],
  de: [
    { pt: ['tirar fotos', 'tirar foto', 'fotografar'], fala: { orig: 'fotografieren', rom: '', pt: 'tirar fotos' } },
    { pt: ['juntos', 'junto'], fala: { orig: 'zusammen', rom: '', pt: 'juntos' } },
    { pt: ['onde'], fala: { orig: 'wo', rom: '', pt: 'onde' } },
  ],
  fr: [
    { pt: ['tirar fotos', 'tirar foto', 'fotografar'], fala: { orig: 'prendre des photos', rom: '', pt: 'tirar fotos' } },
    { pt: ['juntos', 'junto'], fala: { orig: 'ensemble', rom: '', pt: 'juntos' } },
    { pt: ['onde'], fala: { orig: 'où', rom: '', pt: 'onde' } },
  ],
  en: [
    { pt: ['tirar fotos', 'tirar foto', 'fotografar'], fala: { orig: 'take photos', rom: '', pt: 'tirar fotos' } },
    { pt: ['juntos', 'junto'], fala: { orig: 'together', rom: '', pt: 'juntos' } },
    { pt: ['onde'], fala: { orig: 'where', rom: '', pt: 'onde' } },
  ],
}

/** O que a ficha do morador oferece ao fallback (só dados; a ficha completa também serve). */
export interface FichaAjudas {
  id: string
  nome: string
  cidade: string
  lang: string
  objetos?: { orig: string; rom: string; pt: string; nota?: string }[]
  gostos?: string[]
  curiosidades?: string[]
}

export interface ContextoAjudas {
  conversa: string
  ultimaFala: Fala | null
  historico: { quem: 'jogador' | 'npc'; texto: string }[]
  /** Sugestões que o morador deixou no último turno (já no idioma da conversa). */
  sugestoes: Fala[]
  cena?: string
  missao?: string
  /** Registros reais desta conta (Caderno/registro): a única fonte de "Já sei dizer algo parecido?". */
  lembrancas: LembrancaRealUI[]
}

const semAcento = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

function procurarGlossario(lang: string, termo: string, ficha: FichaAjudas, sugestoes: Fala[]): SugestaoPalavraUI[] {
  const q = semAcento(termo).replace(/[[\]…_.?!]/g, '').trim()
  if (!q) return []
  const out: SugestaoPalavraUI[] = []
  const ja = new Set<string>()
  const add = (f: Fala, nota?: string) => { if (!ja.has(f.orig)) { ja.add(f.orig); out.push({ orig: f.orig, rom: f.rom, pt: f.pt, ...(nota ? { nota } : {}) }) } }
  for (const g of GLOSSARIO_OFFLINE[lang] ?? []) if (g.pt.some(p => q.includes(p) || p.includes(q) || semAcento(g.fala.rom) === q)) add(g.fala)
  for (const o of ficha.objetos ?? []) if (semAcento(o.pt).includes(q) || q.includes(semAcento(o.pt))) add({ orig: o.orig, rom: o.rom, pt: o.pt }, 'está na cena')
  // Frase da cena só vale se for a própria palavra (frase inteira não cabe numa lacuna).
  for (const f of sugestoes) if (semAcento(f.pt).replace(/[.?!…]/g, '').trim() === q) add(f)
  return out.slice(0, 3)
}

/** Corta uma fala em pistas crescentes: 1 = começo, 2 = mais um trecho, 3 = inteira. */
export function pistaDe(f: Fala, lang: string, passo: 1 | 2 | 3): Fala {
  if (passo === 3) return f
  const fr = passo === 1 ? 0.34 : 0.67
  const corta = (t: string, latino: boolean) => {
    if (!t) return ''
    if (latino) { const p = t.split(/\s+/); const n = Math.max(1, Math.round(p.length * fr)); return n >= p.length ? t : `${p.slice(0, n).join(' ')}…` }
    const c = [...t]; const n = Math.max(1, Math.round(c.length * fr)); return n >= c.length ? t : `${c.slice(0, n).join('')}…`
  }
  return { orig: corta(f.orig, ehLatino(lang)), rom: corta(f.rom, true), pt: '' }
}

/** Resposta local honesta quando o servidor não responde (nunca inventa lembrança nem tradução livre). */
export function assistenteLocal(p: PedidoAssistenteUI, ficha: FichaAjudas, ctx: ContextoAjudas): RespostaAssistenteUI {
  const lang = ficha.lang
  const n = nomeCurto(ficha.nome)
  const base: RespostaAssistenteUI = { tipo: p.tipo, origem: 'local' }
  const semRede = 'Sem conexão com o servidor agora.'
  switch (p.tipo) {
    case 'traduzir':
    case 'simplificar': {
      const achou = procurarGlossario(lang, p.rascunho ?? '', ficha, ctx.sugestoes)[0]
      const origemUsada = p.origemIdioma && p.origemIdioma !== 'auto' ? p.origemIdioma : detectarIdioma(p.rascunho ?? '', lang)
      if (!achou) return { ...base, original: p.rascunho, origemUsada, idiomaDetectado: origemUsada, aviso: `${semRede} A tradução completa precisa dele; seu texto original ficou guardado.` }
      return { ...base, original: p.rascunho, origemUsada, idiomaDetectado: origemUsada, fala: { orig: achou.orig, rom: achou.rom, pt: achou.pt }, aviso: `${semRede} Achei só esta expressão no aparelho.` }
    }
    case 'entender': {
      const f = p.ultimaFala ?? ctx.ultimaFala
      if (!f) return { ...base, aviso: `${n} ainda não disse nada nesta conversa.` }
      const ato = tipoAtoLocal(f)
      const intencao: Record<TipoAto, string> = {
        pergunta: `${n} fez uma pergunta e espera sua resposta.`,
        convite: `${n} está te chamando para fazer algo junto; dá para aceitar, recusar ou propor outra coisa.`,
        brincadeira: `${n} está brincando; uma reação leve combina mais que uma resposta séria.`,
        comentario: `${n} comentou algo e abriu espaço para você reagir ou puxar assunto.`,
        pedido: `${n} pediu algo a você.`, saudacao: `${n} está cumprimentando.`,
        ambiguo: `A fala de ${n} pode ser lida de mais de um jeito.`,
      }
      return { ...base, fala: f, tipoAto: ato.tipo, leituras: ato.leituras, intencaoSocial: `Em português: “${f.pt}”. ${intencao[ato.tipo]}` }
    }
    case 'ideias': {
      const obj = ficha.objetos?.[0], gosto = ficha.gostos?.[0], cur = ficha.curiosidades?.[0]
      const ideias: IdeiaUI[] = [
        { id: 'perguntar', titulo: obj ? `Perguntar sobre ${obj.pt}` : `Perguntar o que ${n} está fazendo agora`, resumo: 'Puxa a conversa para o que está à vista.', direcao: 'perguntar' },
        { id: 'contar', titulo: cur ? `Contar algo seu: ${cur}` : 'Contar algo da sua cidade parecido com isso', resumo: `${n} tem curiosidade sobre você.`, direcao: 'contar' },
        { id: 'opinar', titulo: gosto ? `Dizer o que você acha de ${gosto}` : 'Dizer do que você gostou aqui', resumo: 'Uma opinião sua abre outro rumo.', direcao: 'opinar' },
      ]
      return { ...base, ideias }
    }
    case 'falta_palavra': {
      const rasc = p.rascunho ?? ''
      const lac = acharLacuna(rasc, lang, p.selecao ? { inicio: p.selecao.inicio, fim: p.selecao.fim } : null)
      const termo = lac?.trecho ?? ''
      const sugestoesPalavra = termo ? procurarGlossario(lang, termo, ficha, ctx.sugestoes) : []
      return {
        ...base, lacuna: termo, sugestoesPalavra, ...(lac ? { intervalo: { inicio: lac.inicio, fim: lac.fim } } : {}),
        ...(sugestoesPalavra.length ? {} : { aviso: termo ? `${semRede} Não achei “${termo}” no aparelho; tente marcar outra palavra.` : 'Marque o trecho com [ ] ou selecione a palavra que falta.' }),
      }
    }
    case 'comeco': {
      const alvo = ctx.sugestoes[0]
      if (!alvo) return { ...base, aviso: `${semRede} Sem uma frase de apoio no aparelho para esta cena.` }
      const passo = p.passoComeco ?? 1
      return { ...base, passo, abertura: pistaDe(alvo, lang, 1), pistaExtra: pistaDe(alvo, lang, 2), fraseInteira: alvo }
    }
    case 'parecido': {
      const lemb = melhorLembranca(ctx.lembrancas, lang, `${p.rascunho ?? ''} ${p.intencao ?? ''} ${(p.ultimaFala ?? ctx.ultimaFala)?.orig ?? ''}`)
      if (!lemb) return { ...base, encontrou: false, aviso: 'Não achei no seu Caderno uma frase parecida que você já tenha visto ou usado.' }
      const com = lemb.npcNome ? `com ${nomeCurto(lemb.npcNome)}` : ''
      return {
        ...base, encontrou: true,
        lembranca: { orig: lemb.orig, ...(lemb.rom ? { rom: lemb.rom } : {}), ...(lemb.pt ? { pt: lemb.pt } : {}), ...(lemb.npc ? { npc: lemb.npc } : {}), ...(lemb.npcNome ? { npcNome: lemb.npcNome } : {}), ...(lemb.situacao ? { situacao: lemb.situacao } : {}), ...(lemb.t ? { t: lemb.t } : {}), resumo: `Você já disse isso ${com}${lemb.situacao ? ` (${lemb.situacao})` : ''}.`.replace(/\s+\./, '.') },
        nota: 'Reaproveite a estrutura e troque só o que muda nesta cena.',
      }
    }
    case 'ensaiar':
      return { ...base, fala: { orig: p.rascunho ?? '', rom: '', pt: '' } }
    case 'naturalidade':
      return { ...base, aviso: `${semRede} Não dá para conferir a naturalidade agora; sua frase segue no rascunho.` }
  }
}

/** Lembrança real mais parecida (só do idioma da conversa; sem registro → `null`, nunca inventada). */
export function melhorLembranca(lembs: readonly LembrancaRealUI[], lang: string, contexto: string): LembrancaRealUI | null {
  if (!lembs.length) return null
  const alvo = new Set([...normalizar(lang, contexto).replace(/\s+/g, '')])
  let melhor: LembrancaRealUI | null = null, pts = -1
  for (const l of lembs) {
    const c = [...new Set(normalizar(lang, l.orig).replace(/\s+/g, ''))]
    const score = c.filter(x => alvo.has(x)).length + (l.t ?? 0) / 1e15
    if (score >= 1 && score > pts) { pts = score; melhor = l }
  }
  return melhor
}

/** Lembranças reais do registro da conta (o que o jogador disse ou viu com cada morador, neste idioma). */
export function lembrancasDoRegistro(evs: readonly Evidencia[], lang: string, nomes: (npc: string) => string | undefined, limite = 12): LembrancaRealUI[] {
  const vistos = new Set<string>()
  const out: LembrancaRealUI[] = []
  for (let i = evs.length - 1; i >= 0 && out.length < limite; i--) {
    const e = evs[i]
    const trecho = (e.trecho ?? '').trim()
    // Só o que o jogador produziu (sozinho ou com apoio): uma fala que ele apenas viu não é "já sei dizer".
    if (e.modo === 'exposicao' || !trecho || trecho.length > 120 || vistos.has(trecho) || langDe(e) !== lang) continue
    if (fracaoNativa(lang, trecho) < 0.5) continue
    vistos.add(trecho)
    const npcNome = nomes(e.npc)
    out.push({
      id: e.id ?? `${e.item}:${e.t}`, fonte: 'registro', orig: trecho, ...(e.pt ? { pt: e.pt } : {}), npc: e.npc,
      ...(npcNome ? { npcNome } : {}), ...(e.onde ? { onde: e.onde } : {}),
      situacao: `${e.npc === 'missao' || !npcNome ? 'numa conversa' : 'conversando'}${e.modo === 'autonoma' ? ', sem ajuda' : ', com apoio'}`, t: e.t,
    })
  }
  return out
}

// ───────────────────────── Registro (eventos da memória de ajudas) ─────────────────────────

const CONSULTA_INTENCAO: ReadonlySet<FuncaoAjuda> = new Set(['entender', 'ideias'])

export function classeDe(funcao: FuncaoAjuda, subacao: SubacaoAjuda): ClasseEventoAjuda {
  if (subacao === 'abrir_painel') return 'abertura_painel'
  return CONSULTA_INTENCAO.has(funcao) ? 'consulta_intencao' : 'exposicao_forma'
}

/** O que mandar a quem guarda: `conta.registrarAjuda`/`registrarTurnosElegiveis` (t3) ou a memória local. */
export interface RegistradorAjudas {
  registrarAjuda(ev: EventoAjuda | readonly EventoAjuda[]): void
  registrarTurnosElegiveis(t: TurnoElegivel | readonly TurnoElegivel[]): void
}

/**
 * Registrador da conversa: usa `conta.registrarAjuda`/`registrarTurnosElegiveis` quando a conta já os tem (t3);
 * senão guarda numa memória de ajudas local (mesmas regras de idempotência de core/conversa/memoria-ajudas).
 */
export function registradorAjudas(conta: unknown, mem: MemoriaAjudas = memoriaAjudasVazia()): RegistradorAjudas & { memoria(): MemoriaAjudas } {
  const c = (conta && typeof conta === 'object' ? conta : {}) as Partial<RegistradorAjudas>
  const lista = <T extends object>(x: T | readonly T[]): readonly T[] => (Array.isArray(x) ? x : [x as T])
  return {
    registrarAjuda(ev) {
      if (typeof c.registrarAjuda === 'function') c.registrarAjuda(lista(ev))
      else registrarEventosAjuda(mem, lista(ev))
    },
    registrarTurnosElegiveis(t) {
      if (typeof c.registrarTurnosElegiveis === 'function') c.registrarTurnosElegiveis(lista(t))
      else registrarTurnosMemoria(mem, lista(t))
    },
    memoria: () => mem,
  }
}

// ───────────────────────── Controlador (estado + ações, sem DOM) ─────────────────────────

/** O campo de texto do rascunho (no navegador, o `<input>` da conversa). */
export interface CampoRascunho {
  value: string
  selectionStart: number | null
  selectionEnd: number | null
  focus(): void
  setSelectionRange(a: number, b: number): void
}

export interface DepsAjudas {
  ficha: FichaAjudas
  nivel(): Level
  itensDaForma?(texto: string): string[]
  campo: CampoRascunho
  contexto(): ContextoAjudas
  /** Servidor do assistente; `null` (falha) cai no fallback local. */
  pedir(p: PedidoAssistenteUI): Promise<RespostaAssistenteUI | null>
  registro: RegistradorAjudas
  /** Envia ao morador um turno com este texto (escolha explícita do jogador). */
  enviar(texto: string): void
  /** Toca um áudio curto no idioma da conversa; `false` = sem voz agora. */
  tocar?(texto: string, ritmo: number, finalidade: 'tradutor' | 'ensaio' | 'ajuda'): Promise<boolean>
  fabricaVoz: FabricaReconhecedor | null
  pararAudio?(): void
  aoMudar?(): void
  agora?(): number
  novoTurno?(): string
}

export interface EstadoTradutor {
  aberto: boolean
  origem: string
  original: string
  detectado?: string
  previa?: Fala
  editado: string
  simplificada: boolean
  aviso?: string
  carregando: boolean
}

export interface EstadoEnsaio {
  frase: Fala | null
  textoOculto: boolean
  gravando: boolean
  transcricao?: string
  retorno?: string
  seq: number
  avisoMic?: string
  avisoVoz?: string
}

export interface EstadoAjudas {
  painel: boolean
  ativa: AcaoAjuda | 'naturalidade' | null
  carregando: boolean
  resultado: RespostaAssistenteUI | null
  falha?: string
  /** Lacuna usada na última sugestão de palavra (para inserir só ali). */
  lacuna?: Lacuna | null
  ideiaEscolhida?: string
  ideiaAutoral: string
  comecoPasso: 0 | 1 | 2 | 3
  tom?: TomUI
  tradutor: EstadoTradutor
  ensaio: EstadoEnsaio
  intencaoDoTurno?: string
}

const tradutorVazio = (): EstadoTradutor => ({ aberto: false, origem: 'auto', original: '', editado: '', simplificada: false, carregando: false })
const ensaioVazio = (seq = 0): EstadoEnsaio => ({ frase: null, textoOculto: false, gravando: false, seq })

export const RITMO_NORMAL = 1
export const RITMO_DEVAGAR = 0.72

export function criarAjudasConversa(d: DepsAjudas) {
  const agora = d.agora ?? (() => Date.now())
  const gerarTurno = d.novoTurno ?? (() => `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`)
  const lang = d.ficha.lang
  let turno = gerarTurno()
  let est: EstadoAjudas = {
    painel: false, ativa: null, carregando: false, resultado: null, ideiaAutoral: '', comecoPasso: 0,
    tradutor: tradutorVazio(), ensaio: ensaioVazio(),
  }
  /** Eventos do turno em curso (por id): o desfecho evolui no mesmo id, sem contar duas vezes. */
  const eventos = new Map<string, EventoAjuda>()
  const exposicoes: { funcao: FuncaoAjuda; texto: string }[] = []
  const intencoes: string[] = []
  let contador = 0
  let encerrado = false
  let traducaoEscolhida: { id: string; texto: string } | undefined
  const mudou = () => d.aoMudar?.()

  function registrar(funcao: FuncaoAjuda, subacao: SubacaoAjuda, desfecho: DesfechoAjuda, o: { trecho?: string; pista?: string; chave?: string; classe?: ClasseEventoAjuda; ensaioSeq?: number } = {}): EventoAjuda {
    const ctx = d.contexto()
    const id = `${turno}:${funcao}:${subacao}${o.chave ? `:${o.chave}` : ''}`.slice(0, 100)
    const anterior = eventos.get(id)
    const ev: EventoAjuda = {
      id, t: anterior?.t ?? agora(), lang, nivel: d.nivel(), conversa: ctx.conversa, turno, npc: d.ficha.id, cidade: d.ficha.cidade,
      ...(ctx.cena ? { cena: ctx.cena } : {}), ...(ctx.missao ? { missao: ctx.missao } : {}),
      falaMotivadora: (ctx.ultimaFala?.orig ?? '').slice(0, 240), trechoOuIntencao: (o.trecho ?? anterior?.trechoOuIntencao ?? '').slice(0, 240),
      ...((o.pista ?? anterior?.pistaRevelada) ? { pistaRevelada: (o.pista ?? anterior?.pistaRevelada ?? '').slice(0, 240) } : {}),
      ...(o.pista ? { itens: o.pista.split(' / ').flatMap(forma => {
        const ids = d.itensDaForma?.(forma) ?? []
        return ids.length ? ids : /[…_]/.test(forma) ? [] : [idVariante(lang, forma)]
      }) } : anterior?.itens ? { itens: anterior.itens } : {}),
      funcao, subacao, classe: o.classe ?? (desfecho === 'falhou' ? 'falha' : classeDe(funcao, subacao)), desfecho,
      ...(o.ensaioSeq ? { ensaioSeq: o.ensaioSeq } : {}),
    }
    eventos.set(id, ev)
    try { d.registro.registrarAjuda(ev) } catch { /* registro nunca derruba a conversa */ }
    return ev
  }
  /** Muda o desfecho de um uso já registrado (mesmo id: idempotente na memória). */
  function desfecho(ev: EventoAjuda | undefined, novo: DesfechoAjuda) {
    if (!ev || ev.desfecho === 'enviou' || ev.desfecho === novo) return
    const x = { ...ev, desfecho: novo }
    eventos.set(ev.id, x)
    try { d.registro.registrarAjuda(x) } catch { /* idem */ }
  }
  const expor = (funcao: FuncaoAjuda, texto: string) => { if (texto && !exposicoes.some(e => e.funcao === funcao && e.texto === texto)) exposicoes.push({ funcao, texto }) }

  const base = (tipo: TipoAssistenteUI, extra: Partial<PedidoAssistenteUI> = {}): PedidoAssistenteUI => {
    const ctx = d.contexto()
    return {
      tipo, cidade: d.ficha.cidade, npc: d.ficha.id, nivel: d.nivel(), ultimaFala: ctx.ultimaFala, historico: ctx.historico.slice(-8),
      ...(ctx.cena ? { cena: ctx.cena } : {}), ...(est.intencaoDoTurno ? { intencao: est.intencaoDoTurno } : {}), ...extra,
    }
  }
  /** Pede ao servidor; sem resposta, usa o fallback local. A falha fica registrada (classe `falha`). */
  async function consultar(funcao: FuncaoAjuda, p: PedidoAssistenteUI): Promise<RespostaAssistenteUI> {
    const id = turno
    const r = await d.pedir(p).catch(() => null)
    if (encerrado || turno !== id) return { tipo: p.tipo, origem: 'local' }
    if (r) {
      if ((p.tipo === 'traduzir' || p.tipo === 'simplificar') && !r.fala) registrar(funcao, subacaoPadrao(funcao, p), 'falhou', { chave: `falha${++contador}`, trecho: p.rascunho ?? '' })
      return r
    }
    registrar(funcao, subacaoPadrao(funcao, p), 'falhou', { chave: `falha${++contador}`, trecho: p.rascunho ?? p.intencao ?? '' })
    return assistenteLocal(p, d.ficha, d.contexto())
  }
  const subacaoPadrao = (f: FuncaoAjuda, p: PedidoAssistenteUI): SubacaoAjuda => ({
    traduzir: p.tipo === 'simplificar' ? 'simplificar' : (p.origemIdioma && p.origemIdioma !== 'auto' ? 'traduzir_manual' : 'traduzir_auto'),
    entender: 'explicar_intencao', ideias: 'escolher_ideia', falta_palavra: 'inserir_palavra', comeco: 'comeco_continuar',
    parecido: 'parecido_adaptar', ensaiar: 'ensaio_ouvir_normal', naturalidade: 'naturalidade_checar',
  } as Record<FuncaoAjuda, SubacaoAjuda>)[f]

  function focarEm(cursor: number) {
    d.campo.focus()
    try { d.campo.setSelectionRange(cursor, cursor) } catch { /* campo sem seleção */ }
  }

  // ── painel ──
  function abrirPainel() {
    if (est.painel) return
    est = { ...est, painel: true }
    registrar('ideias', 'abrir_painel', 'consultou', { classe: 'abertura_painel', chave: 'painel' })
    mudou()
  }
  function fecharPainel() { est = { ...est, painel: false, ativa: null, resultado: null, carregando: false }; pararGravacao(); mudou() }
  const alternarPainel = () => (est.painel ? fecharPainel() : abrirPainel())

  async function acionar(acao: AcaoAjuda | 'naturalidade') {
    if (est.carregando || encerrado) return
    const id = turno
    if (!est.painel) abrirPainel()
    pararGravacao()
    const rascunho = d.campo.value
    est = { ...est, ativa: acao, carregando: true, resultado: null, falha: undefined, lacuna: null }
    mudou()
    let r: RespostaAssistenteUI
    switch (acao) {
      case 'entender': {
        r = await consultar('entender', base('entender'))
        if (encerrado || turno !== id || !est.painel) return
        registrar('entender', 'explicar_intencao', 'consultou', { trecho: r.intencaoSocial ?? '' })
        if (r.intencaoSocial) intencoes.push(r.intencaoSocial)
        break
      }
      case 'ideias': {
        r = await consultar('ideias', base('ideias'))
        if (encerrado || turno !== id || !est.painel) return
        registrar('ideias', 'escolher_ideia', 'consultou', { trecho: (r.ideias ?? []).map(i => i.titulo).join(' | ') })
        break
      }
      case 'falta_palavra': {
        const lac = acharLacuna(rascunho, lang, { inicio: d.campo.selectionStart, fim: d.campo.selectionEnd })
        const selecao = lac ? { inicio: lac.inicio, fim: lac.fim, texto: lac.trecho } : undefined
        r = await consultar('falta_palavra', base('falta_palavra', { rascunho, ...(selecao ? { selecao } : {}) }))
        if (encerrado || turno !== id || !est.painel) return
        est = { ...est, lacuna: lac ?? (r.intervalo ? { ...r.intervalo, trecho: rascunho.slice(r.intervalo.inicio, r.intervalo.fim), motivo: 'marcada' } : null) }
        registrar('falta_palavra', 'inserir_palavra', r.sugestoesPalavra?.length ? 'consultou' : 'falhou', { trecho: lac?.trecho ?? r.lacuna ?? '', pista: (r.sugestoesPalavra ?? []).map(x => x.orig).join(' / ') })
        for (const sp of r.sugestoesPalavra ?? []) expor('falta_palavra', sp.orig)
        break
      }
      case 'comeco': {
        r = await consultar('comeco', base('comeco', { rascunho, passoComeco: 1 }))
        if (encerrado || turno !== id || !est.painel) return
        est = { ...est, comecoPasso: 1 }
        const ab = r.abertura ?? r.fala
        registrar('comeco', 'comeco_continuar', 'consultou', { trecho: est.intencaoDoTurno ?? '', pista: ab?.orig ?? '', chave: 'mostrar' })
        if (ab) expor('comeco', ab.orig.replace(/…$/, ''))
        break
      }
      case 'parecido': {
        const ctx = d.contexto()
        r = await consultar('parecido', base('parecido', { rascunho, lembrancasReais: ctx.lembrancas.slice(0, 12) }))
        if (encerrado || turno !== id || !est.painel) return
        // Honestidade: só vale lembrança que existe no registro desta conta.
        if (r.encontrou && r.lembranca && !['livro', 'registro', 'vocab', 'relacao'].includes(r.lembranca.fonte ?? '') && !ctx.lembrancas.some(l => normalizar(lang, l.orig) === normalizar(lang, r.lembranca!.orig))) {
          r = { ...r, encontrou: false, lembranca: undefined, adaptacao: undefined, aviso: 'Não achei no seu Caderno uma frase parecida que você já tenha visto ou usado.' }
        }
        if (r.encontrou && r.lembranca) {
          registrar('parecido', 'parecido_adaptar', 'consultou', { trecho: r.lembranca.orig, pista: r.adaptacao?.orig ?? '' })
          expor('parecido', r.adaptacao?.orig ?? r.lembranca.orig)
        } else {
          r = { ...r, novaExpressao: undefined }
          registrar('parecido', 'parecido_adaptar', 'consultou', { trecho: 'sem registro compatível', chave: 'vazio', classe: 'consulta_intencao' })
        }
        break
      }
      case 'ensaiar': {
        const frase = est.tradutor.previa ? { ...est.tradutor.previa, orig: est.tradutor.editado } : null
        const texto = rascunho.trim() || frase?.orig || ''
        if (!texto) {
          r = { tipo: 'ensaiar', origem: 'local', aviso: 'Escreva a frase no campo (ou use o tradutor) e toque de novo para ensaiar.' }
          break
        }
        r = await consultar('ensaiar', base('ensaiar', { rascunho: texto }))
        if (encerrado || turno !== id || !est.painel) return
        const f = r.fala && r.fala.orig ? r.fala : { orig: texto, rom: '', pt: '' }
        const seq = est.ensaio.seq + 1
        est = { ...est, ensaio: { ...ensaioVazio(seq), frase: { ...f, orig: texto } } }
        registrar('ensaiar', 'ensaio_repetir', 'consultou', { trecho: texto, pista: texto, chave: `e${seq}`, ensaioSeq: seq })
        expor('ensaiar', texto)
        break
      }
      case 'naturalidade': {
        if (!rascunho.trim()) { r = { tipo: 'naturalidade', origem: 'local', aviso: 'Escreva a frase primeiro; depois eu confiro se soa natural.' }; break }
        r = await consultar('naturalidade', base('naturalidade', { rascunho }))
        if (encerrado || turno !== id || !est.painel) return
        registrar('naturalidade', 'naturalidade_checar', 'consultou', { trecho: rascunho, pista: r.fala?.orig ?? '' })
        if (r.fala) expor('naturalidade', r.fala.orig)
        break
      }
    }
    est = { ...est, carregando: false, resultado: r }
    mudou()
  }

  // ── ideias ──
  function escolherIdeia(i: number) {
    const ideia = est.resultado?.ideias?.[i]
    if (!ideia) return
    est = { ...est, ideiaEscolhida: ideia.titulo, intencaoDoTurno: ideia.titulo }
    intencoes.push(ideia.titulo)
    const ev = eventos.get(`${turno}:ideias:escolher_ideia`)
    if (ev) registrar('ideias', 'escolher_ideia', 'consultou', { trecho: ideia.titulo })
    focarEm(d.campo.value.length)
    mudou()
  }
  function ideiaAutoral(texto: string) {
    const t = texto.trim().slice(0, 240)
    if (!t) return
    est = { ...est, ideiaEscolhida: t, ideiaAutoral: t, intencaoDoTurno: t }
    intencoes.push(t)
    registrar('ideias', 'ideia_autoral', 'consultou', { trecho: t })
    focarEm(d.campo.value.length)
    mudou()
  }

  // ── só me falta uma palavra ──
  function inserirPalavra(i: number) {
    const sp = est.resultado?.sugestoesPalavra?.[i]
    if (!sp) return
    const atual = d.campo.value
    // Sem lacuna conhecida: entra onde está o cursor (sem apagar nada).
    const pos = d.campo.selectionStart ?? atual.length
    const iv = est.lacuna && atual.slice(est.lacuna.inicio, est.lacuna.fim).replace(/^\[|\]$/g, '').trim() === est.lacuna.trecho ? est.lacuna : acharLacuna(atual, lang, { inicio: d.campo.selectionStart, fim: d.campo.selectionEnd })
    if (!iv && est.lacuna) return // O trecho foi alterado após a consulta: não substitui texto alheio.
    const alvo = iv ?? { inicio: pos, fim: d.campo.selectionEnd ?? pos }
    const r = inserirTrecho(atual, alvo, sp.orig)
    d.campo.value = r.texto
    focarEm(r.cursor)
    registrar('falta_palavra', 'inserir_palavra', 'inseriu', { pista: sp.orig, trecho: est.lacuna?.trecho ?? '' })
    expor('falta_palavra', sp.orig)
    est = { ...est, lacuna: null }
    mudou()
  }

  // ── me dá só o começo ──
  async function comecoMais(passo: 2 | 3) {
    const id = turno
    let r = est.resultado
    if (!r || r.tipo !== 'comeco') return
    if (!(passo === 2 ? r.pistaExtra : r.fraseInteira)) {
      const novo = await consultar('comeco', base('comeco', { rascunho: d.campo.value, passoComeco: passo }))
      if (encerrado || turno !== id || est.ativa !== 'comeco') return
      r = { ...r, ...novo, abertura: r.abertura ?? novo.abertura }
    }
    const f = passo === 2 ? r.pistaExtra : r.fraseInteira
    est = { ...est, resultado: r, comecoPasso: passo }
    registrar('comeco', passo === 2 ? 'comeco_pista_extra' : 'comeco_frase_inteira', 'consultou', { trecho: est.intencaoDoTurno ?? '', pista: f?.orig ?? '' })
    if (f) expor('comeco', f.orig.replace(/…$/, ''))
    mudou()
  }
  function comecoContinuar() {
    const r = est.resultado
    const f = est.comecoPasso >= 3 ? r?.fraseInteira : est.comecoPasso === 2 ? r?.pistaExtra : (r?.abertura ?? r?.fala)
    if (!f) return
    const texto = f.orig.replace(/…$/, '')
    const atual = d.campo.value
    const novo = atual.trim() ? (atual.includes(texto) ? atual : `${texto}${ehLatino(lang) ? ' ' : ''}${atual.trimStart()}`) : texto
    d.campo.value = novo
    const cursor = novo.indexOf(texto) + texto.length
    focarEm(cursor)
    const sub: SubacaoAjuda = est.comecoPasso >= 3 ? 'comeco_frase_inteira' : est.comecoPasso === 2 ? 'comeco_pista_extra' : 'comeco_continuar'
    registrar('comeco', sub, 'inseriu', { pista: f.orig, chave: sub === 'comeco_continuar' ? 'mostrar' : undefined, trecho: est.intencaoDoTurno ?? '' })
    mudou()
  }

  // ── já sei dizer algo parecido? ──
  function parecidoUsar() {
    const r = est.resultado
    const f = r?.adaptacao ?? r?.novaExpressao ?? (r?.lembranca ? { orig: r.lembranca.orig, rom: r.lembranca.rom ?? '', pt: r.lembranca.pt ?? '' } : undefined)
    if (!f) return
    d.campo.value = f.orig
    focarEm(f.orig.length)
    const sub: SubacaoAjuda = r?.encontrou ? 'parecido_adaptar' : 'parecido_aprender_nova'
    registrar('parecido', sub, 'inseriu', { pista: f.orig, ...(r?.encontrou ? {} : { chave: 'nova' }) })
    expor('parecido', f.orig)
    mudou()
  }
  async function aprenderNova() {
    const id = turno
    est = { ...est, carregando: true }
    mudou()
    const r = await consultar('parecido', base('parecido', { rascunho: d.campo.value, intencao: est.intencaoDoTurno ?? 'aprender uma expressão nova para esta cena' }))
    if (encerrado || turno !== id || est.ativa !== 'parecido') return
    const nova = r.novaExpressao ?? r.adaptacao ?? r.fala ?? d.contexto().sugestoes[0]
    est = { ...est, carregando: false, resultado: { ...(est.resultado ?? r), tipo: 'parecido', encontrou: false, lembranca: undefined, novaExpressao: nova, ...(nova ? {} : { aviso: 'Sem conexão: não consegui buscar uma expressão nova agora.' }) } }
    registrar('parecido', 'parecido_aprender_nova', 'consultou', { pista: nova?.orig ?? '', chave: 'nova' })
    if (nova) expor('parecido', nova.orig)
    mudou()
  }

  // ── ensaio privado: nada aqui chama `d.enviar` sem o toque explícito em "Enviar para o morador" ──
  let gravador: EntradaVoz | null = null
  function pararGravacao() { gravador?.parar(); gravador = null; if (est.ensaio.gravando) est = { ...est, ensaio: { ...est.ensaio, gravando: false } } }
  async function ensaioOuvir(ritmo: number) {
    const f = est.ensaio.frase
    if (!f) return
    const devagar = ritmo < 1
    registrar('ensaiar', devagar ? 'ensaio_ouvir_devagar' : 'ensaio_ouvir_normal', 'consultou', { trecho: f.orig, chave: `e${est.ensaio.seq}`, ensaioSeq: est.ensaio.seq })
    const ok = d.tocar ? await d.tocar(f.orig, devagar ? RITMO_DEVAGAR : RITMO_NORMAL, 'ensaio').catch(() => false) : false
    est = { ...est, ensaio: { ...est.ensaio, avisoVoz: ok ? undefined : 'Sem áudio agora: leia em voz alta acompanhando o texto.' } }
    mudou()
  }
  function ensaioAlternarTexto() {
    est = { ...est, ensaio: { ...est.ensaio, textoOculto: !est.ensaio.textoOculto } }
    if (est.ensaio.textoOculto) registrar('ensaiar', 'ensaio_ocultar_texto', 'consultou', { trecho: est.ensaio.frase?.orig ?? '', chave: `e${est.ensaio.seq}`, ensaioSeq: est.ensaio.seq })
    mudou()
  }
  function ensaioGravar() {
    const f = est.ensaio.frase
    if (!f) return
    if (gravador) { pararGravacao(); mudou(); return }
    const avisoMic = 'Microfone indisponível: a frase continua aqui. Dá para ouvir, editar e digitar normalmente.'
    if (!d.fabricaVoz) { registrar('ensaiar', 'ensaio_gravar', 'falhou', { chave: `falha${++contador}`, trecho: f.orig }); est = { ...est, ensaio: { ...est.ensaio, avisoMic } }; mudou(); return }
    gravador = criarEntradaVoz({
      fabrica: d.fabricaVoz, lang: () => lang, pararAudio: d.pararAudio,
      // A transcrição fica no ensaio: nada vai para o campo nem para o morador.
      aoTexto: texto => {
        registrar('ensaiar', 'ensaio_gravar', 'consultou', { trecho: f.orig, chave: `e${est.ensaio.seq}`, ensaioSeq: est.ensaio.seq })
        est = { ...est, ensaio: { ...est.ensaio, transcricao: texto, retorno: retornoEnsaio(lang, f.orig, texto), gravando: false } }
        mudou()
      },
      aoEstado: on => { est = { ...est, ensaio: { ...est.ensaio, gravando: on } }; if (!on) gravador = null; mudou() },
      aoErro: (msg, codigo) => {
        registrar('ensaiar', 'ensaio_gravar', 'falhou', { chave: `falha${++contador}`, trecho: f.orig })
        const negado = codigo === 'not-allowed' || codigo === 'service-not-allowed' || codigo === 'audio-capture' || codigo === 'sem-suporte'
        est = { ...est, ensaio: { ...est.ensaio, gravando: false, avisoMic: negado ? avisoMic : msg } }
        gravador = null
        mudou()
      },
    })
    gravador.iniciar()
  }
  function ensaioRepetir() {
    const f = est.ensaio.frase
    if (!f) return
    pararGravacao()
    const seq = est.ensaio.seq + 1
    est = { ...est, ensaio: { ...ensaioVazio(seq), frase: f, textoOculto: est.ensaio.textoOculto } }
    // Cada novo ensaio deliberado é um id novo (conta); rerender não chama isto.
    registrar('ensaiar', 'ensaio_repetir', 'consultou', { trecho: f.orig, pista: f.orig, chave: `e${seq}`, ensaioSeq: seq })
    mudou()
  }
  function ensaioEditar() {
    const f = est.ensaio.frase
    if (!f) return
    pararGravacao()
    d.campo.value = f.orig
    focarEm(f.orig.length)
    desfecho(eventos.get(`${turno}:ensaiar:ensaio_repetir:e${est.ensaio.seq}`), 'editou')
    est = { ...est, ativa: null, resultado: null }
    mudou()
  }
  function ensaioEnviar() {
    const f = est.ensaio.frase
    if (!f) return
    pararGravacao()
    d.campo.value = f.orig
    d.enviar(f.orig)
  }

  // ── soa natural? ──
  async function ajustarTom(tom: TomUI) {
    const id = turno
    const rascunho = d.campo.value
    if (!rascunho.trim()) return
    est = { ...est, carregando: true, tom }
    mudou()
    const r = await consultar('naturalidade', base('naturalidade', { rascunho, tom }))
    if (encerrado || turno !== id || est.tom !== tom) return
    const alt = r.alternativasTom?.find(a => a.tom === tom)?.fala ?? r.fala
    est = { ...est, carregando: false, ativa: 'naturalidade', resultado: { ...r, ...(alt ? { fala: alt } : {}) } }
    registrar('naturalidade', 'naturalidade_ajustar_tom', 'consultou', { trecho: rascunho, pista: alt?.orig ?? '', chave: tom })
    if (alt) expor('naturalidade', alt.orig)
    mudou()
  }
  function usarSugestaoNatural() {
    const f = est.resultado?.fala
    if (!f || est.ativa !== 'naturalidade') return
    d.campo.value = f.orig
    focarEm(f.orig.length)
    const id = est.tom ? `${turno}:naturalidade:naturalidade_ajustar_tom:${est.tom}` : `${turno}:naturalidade:naturalidade_checar`
    desfecho(eventos.get(id), 'inseriu')
    mudou()
  }

  // ── tradutor ──
  function abrirTradutor() {
    const r = d.campo.value
    const pre = r.trim() && fracaoNativa(lang, r) < 0.5 ? r : ''
    est = { ...est, tradutor: { ...est.tradutor, aberto: true, original: est.tradutor.original || pre } }
    mudou()
  }
  function fecharTradutor() { est = { ...est, tradutor: { ...est.tradutor, aberto: false } }; mudou() }
  const alternarTradutor = () => (est.tradutor.aberto ? fecharTradutor() : abrirTradutor())
  function definirOriginal(t: string) { est = { ...est, tradutor: { ...est.tradutor, original: t.slice(0, 400), previa: undefined, editado: '', simplificada: false } } }
  function editarPrevia(t: string) { est = { ...est, tradutor: { ...est.tradutor, editado: t.slice(0, 300) } } }
  async function definirOrigem(v: string) {
    const valida = ORIGENS_TRADUTOR.some(o => o.v === v) ? v : 'auto'
    const corrigindo = Boolean(est.tradutor.previa) && valida !== est.tradutor.origem
    est = { ...est, tradutor: { ...est.tradutor, origem: valida } }
    mudou()
    if (corrigindo) await traduzir('corrigir_origem')
  }
  async function traduzir(sub?: SubacaoAjuda) {
    const t = est.tradutor
    const id = turno
    const original = t.original.trim()
    if (!original || t.carregando) return
    est = { ...est, tradutor: { ...t, carregando: true, aviso: undefined } }
    mudou()
    const subacao: SubacaoAjuda = sub ?? (t.origem === 'auto' ? 'traduzir_auto' : 'traduzir_manual')
    const r = await consultar('traduzir', base('traduzir', { rascunho: original, origemIdioma: t.origem }))
    if (encerrado || turno !== id) return
    if (est.tradutor.original !== t.original || est.tradutor.origem !== t.origem) { est = { ...est, tradutor: { ...est.tradutor, carregando: false } }; mudou(); return }
    const detectado = r.idiomaDetectado ?? r.origemUsada ?? (t.origem === 'auto' ? detectarIdioma(original, lang) : t.origem)
    est = { ...est, tradutor: { ...est.tradutor, carregando: false, detectado, previa: r.fala, editado: r.fala?.orig ?? '', simplificada: false, aviso: r.aviso } }
    if (r.fala) {
      registrar('traduzir', subacao, 'consultou', { trecho: original, pista: r.fala.orig, chave: `tr${++contador}` })
      expor('traduzir', r.fala.orig)
    }
    mudou()
  }
  async function simplificar() {
    const t = est.tradutor
    const id = turno
    if (!t.previa || t.carregando) return
    est = { ...est, tradutor: { ...t, carregando: true } }
    mudou()
    const r = await consultar('traduzir', base('simplificar', { rascunho: t.original, intencao: t.editado || t.previa.orig, origemIdioma: t.origem }))
    if (encerrado || turno !== id) return
    if (est.tradutor.original !== t.original || est.tradutor.editado !== t.editado) { est = { ...est, tradutor: { ...est.tradutor, carregando: false } }; mudou(); return }
    const f = r.fala
    est = { ...est, tradutor: { ...est.tradutor, carregando: false, ...(f ? { previa: f, editado: f.orig, simplificada: true } : {}), aviso: f ? undefined : (r.aviso ?? 'Não deu para simplificar agora.') } }
    if (f) { registrar('traduzir', 'simplificar', 'consultou', { trecho: t.original, pista: f.orig, chave: `tr${++contador}` }); expor('traduzir', f.orig) }
    mudou()
  }
  const ultimoTr = () => [...eventos.values()].filter(e => e.funcao === 'traduzir' && e.desfecho !== 'falhou').at(-1)
  function usarNoRascunho() {
    const texto = est.tradutor.editado.trim()
    if (!texto) return
    d.campo.value = texto
    focarEm(texto.length)
    const ev = ultimoTr()
    if (ev) traducaoEscolhida = { id: ev.id, texto }
    desfecho(ev, texto === (est.tradutor.previa?.orig ?? '') ? 'inseriu' : 'editou')
    expor('traduzir', texto)
    est = { ...est, tradutor: { ...est.tradutor, aberto: false } }
    mudou()
  }
  function enviarTraducao() {
    const texto = est.tradutor.editado.trim()
    if (!texto) return
    const ev = ultimoTr()
    if (ev) traducaoEscolhida = { id: ev.id, texto }
    if (ev && texto !== est.tradutor.previa?.orig) desfecho(ev, 'editou')
    expor('traduzir', texto)
    d.campo.value = texto
    est = { ...est, tradutor: { ...est.tradutor, aberto: false } }
    d.enviar(texto)
  }
  function descartarTraducao() {
    desfecho(ultimoTr(), 'descartou')
    traducaoEscolhida = undefined
    est = { ...est, tradutor: { ...tradutorVazio(), aberto: true, original: est.tradutor.original, origem: est.tradutor.origem } }
    mudou()
  }
  async function ouvirTraducao() {
    const texto = est.tradutor.editado.trim()
    if (!texto) return
    const ok = d.tocar ? await d.tocar(texto, RITMO_NORMAL, 'tradutor').catch(() => false) : false
    if (!ok) { est = { ...est, tradutor: { ...est.tradutor, aviso: 'Sem áudio agora: a prévia segue em texto.' } }; mudou() }
  }

  /**
   * O jogador enviou `textoFinal`: fecha os desfechos (enviou/editou), marca o turno como elegível e devolve
   * `ajudasDoTurno` para o pedido. O estado de ajudas do turno concluído some; o próximo turno começa limpo.
   */
  function concluirTurno(textoFinal: string): { turno: string; ajudasDoTurno?: AjudasDoTurno } {
    const id = turno
    const final = normalizar(lang, textoFinal)
    for (const ev of [...eventos.values()]) {
      if (ev.desfecho === 'falhou' || ev.classe === 'abertura_painel') continue
      if (ev.classe === 'consulta_intencao') {
        // Escolher uma ideia e depois falar = intenção usada; a forma é do jogador.
        if (ev.subacao === 'escolher_ideia' || ev.subacao === 'ideia_autoral') { if (est.intencaoDoTurno) desfecho(ev, 'enviou') }
        continue
      }
      const forma = (ev.pistaRevelada ?? '').split(' / ').map(x => normalizar(lang, x.replace(/…$/, ''))).filter(Boolean)
      const usou = forma.some(x => final.includes(x)) || (ev.funcao === 'ensaiar' && normalizar(lang, ev.trechoOuIntencao) === final)
        || (traducaoEscolhida?.id === ev.id && normalizar(lang, traducaoEscolhida.texto) === final)
      if (usou && ev.desfecho !== 'descartou') desfecho(ev, 'enviou')
      else if (ev.desfecho === 'inseriu') desfecho(ev, 'editou')
    }
    const ctx = d.contexto()
    try { d.registro.registrarTurnosElegiveis({ turno: id, t: agora(), lang, nivel: d.nivel(), conversa: ctx.conversa, npc: d.ficha.id, cidade: d.ficha.cidade }) } catch { /* idem */ }
    const ajudas: AjudasDoTurno | undefined = exposicoes.length || intencoes.length
      ? { exposicoes: exposicoes.map(e => ({ ...e })), ...(intencoes.length ? { intencoesConsultadas: [...new Set(intencoes)] } : {}) }
      : undefined
    pararGravacao()
    eventos.clear(); exposicoes.length = 0; intencoes.length = 0; traducaoEscolhida = undefined
    turno = gerarTurno()
    est = { ...est, painel: false, ativa: null, resultado: null, carregando: false, ideiaEscolhida: undefined, ideiaAutoral: '', comecoPasso: 0, tom: undefined, intencaoDoTurno: undefined, lacuna: null, tradutor: tradutorVazio(), ensaio: ensaioVazio(est.ensaio.seq) }
    mudou()
    return { turno: id, ...(ajudas ? { ajudasDoTurno: ajudas } : {}) }
  }

  function abandonar() {
    encerrado = true
    pararGravacao()
    for (const ev of eventos.values()) if (ev.classe !== 'abertura_painel' && ev.desfecho !== 'falhou') desfecho(ev, 'descartou')
  }

  return {
    abandonar,
    estado: () => est,
    turno: () => turno,
    destaque: () => analisarRascunho(d.campo.value, lang),
    eventosDoTurno: () => [...eventos.values()],
    abrirPainel, fecharPainel, alternarPainel, acionar,
    escolherIdeia, ideiaAutoral, inserirPalavra,
    comecoContinuar, comecoPista: () => comecoMais(2), comecoInteira: () => comecoMais(3),
    parecidoUsar, aprenderNova,
    ensaioOuvir, ensaioAlternarTexto, ensaioGravar, ensaioRepetir, ensaioEditar, ensaioEnviar,
    ajustarTom, usarSugestaoNatural,
    abrirTradutor, fecharTradutor, alternarTradutor, definirOrigem, definirOriginal, traduzir: () => traduzir(), simplificar,
    editarPrevia, usarNoRascunho, enviarTraducao, descartarTraducao, ouvirTraducao,
    concluirTurno, pararGravacao,
  }
}
export type AjudasConversa = ReturnType<typeof criarAjudasConversa>

// ───────────────────────── HTML (puro) ─────────────────────────

const ALVO = 'alvo-toque'
const btn = (acao: string, texto: string, extra = '') => `<button type="button" class="${ALVO}" data-a="${acao}"${extra}>${texto}</button>`

/** Fala no idioma da conversa com escrita e apoio de leitura adequados (pinyin, romaji, transliteração) e sentido em PT. */
export function renderFalaAjuda(f: Fala, lang: string, o: { ocultarOrig?: boolean } = {}): string {
  const apoio = APOIO_LEITURA[lang]
  return `<span class="cl-aj-fala">`
    + `<span class="cl-aj-orig" lang="${esc(lang)}"${rtlAttr(lang)}${o.ocultarOrig ? ' hidden' : ''}>${esc(f.orig)}</span>`
    + (f.rom && apoio ? `<span class="cl-aj-rom" title="${esc(apoio)}"${o.ocultarOrig ? ' hidden' : ''}>${esc(f.rom)}</span>` : '')
    + (f.pt ? `<span class="cl-aj-pt" lang="pt">${esc(f.pt)}</span>` : '')
    + `</span>`
}

/** Botão "Traduzir" que fica no formulário, junto ao campo (separado de "Me ajuda a responder"). */
export const renderBotaoTraduzirHtml = (aberto = false) =>
  `<button type="button" class="cl-traduzir ${ALVO}" data-a="tr-alternar" aria-expanded="${aberto}" aria-controls="cl-tradutor" title="Traduzir o que você quer dizer">${ic('traduzir')} <span>Traduzir</span></button>`

export function renderTradutorHtml(t: EstadoTradutor, lang: string): string {
  if (!t.aberto) return ''
  const opcoes = ORIGENS_TRADUTOR.map(o => `<option value="${o.v}"${o.v === t.origem ? ' selected' : ''}>${esc(o.rotulo)}</option>`).join('')
  const detectado = t.origem === 'auto' && t.detectado ? `<small class="cl-tr-detectado">Detectado: ${esc(nomeLingua(t.detectado))}. Não é isso? Troque acima.</small>` : ''
  const apoio = APOIO_LEITURA[lang]
  const previa = t.previa
    ? `<div class="cl-tr-previa" aria-live="polite">
        <p class="cl-tr-titulo">Em ${esc(langDisplayName(lang))} (${esc(ESCRITA[lang] ?? 'escrita do idioma')}${apoio ? ` + ${esc(apoio)}` : ''})${t.simplificada ? ' · versão mais fácil' : ''}</p>
        <div class="cl-tr-linha">${btn('tr-ouvir', ic('som'), ' aria-label="Ouvir a tradução"')}${renderFalaAjuda(t.previa, lang)}</div>
        <label class="cl-tr-rotulo">Editar antes de enviar
          <textarea class="cl-tr-editar" data-campo="tr-editar" rows="2" maxlength="300" lang="${esc(lang)}"${rtlAttr(lang)}>${esc(t.editado)}</textarea></label>
        <div class="cl-aj-botoes">
          ${btn('tr-simplificar', 'Mais fácil de falar')}
          ${btn('tr-usar', 'Usar no rascunho')}
          ${btn('tr-enviar', 'Enviar', ' data-confirma="1"')}
          ${btn('tr-descartar', 'Descartar')}
        </div>
      </div>`
    : ''
  return `<div class="cl-tradutor" id="cl-tradutor" role="region" aria-label="Tradutor">
      <div class="cl-tr-topo"><label class="cl-tr-rotulo">De
        <select class="cl-tr-origem ${ALVO}" data-campo="tr-origem" aria-label="Idioma de origem">${opcoes}</select></label>
        <span class="cl-tr-para">para ${esc(langDisplayName(lang))}</span>
        ${btn('tr-fechar', '✕', ' aria-label="Fechar o tradutor"')}</div>
      <textarea class="cl-tr-original" data-campo="tr-original" rows="2" maxlength="400" lang="pt" placeholder="O que você quer dizer? (qualquer idioma)">${esc(t.original)}</textarea>
      ${detectado}
      <div class="cl-aj-botoes">${btn('tr-traduzir', t.carregando ? 'Traduzindo…' : 'Traduzir', t.carregando ? ' disabled' : '')}</div>
      ${t.aviso ? `<p class="cl-aj-aviso" role="status">${esc(t.aviso)}</p>` : ''}
      ${previa}
    </div>`
}

const ORDEM_ACOES: readonly AcaoAjuda[] = ['entender', 'ideias', 'falta_palavra', 'comeco', 'parecido', 'ensaiar']
const ROTULO_TOM: readonly { tom: TomUI; rotulo: string }[] = [
  { tom: 'mais-informal', rotulo: 'Mais casual' }, { tom: 'mais-educado', rotulo: 'Mais educado' }, { tom: 'mais-curto', rotulo: 'Mais direto' },
]

/** Painel compacto "Me ajuda a responder": seis botões sempre visíveis; o destaque só muda o realce. */
export function renderPainelAjudasHtml(e: EstadoAjudas, o: { lang: string; nome: string; rascunho: string }): string {
  const rot = rotulosAjudas(o.nome)
  const { estado, destaque } = analisarRascunho(o.rascunho, o.lang)
  const botoes = ORDEM_ACOES.map(a => {
    const r = rot[a]
    return `<button type="button" class="cl-aj-acao ${ALVO}" data-a="acao" data-ajuda="${a}"${destaque === a ? ' data-destaque="1"' : ''} aria-pressed="${e.ativa === a}"><span aria-hidden="true">${r.icone}</span> ${esc(r.rotulo)}</button>`
  }).join('')
  const nat = estado === 'pronto' || e.ativa === 'naturalidade'
    ? `<div class="cl-aj-natural">
        <button type="button" class="cl-aj-acao ${ALVO}" data-a="acao" data-ajuda="naturalidade"${destaque === 'naturalidade' ? ' data-destaque="1"' : ''} aria-pressed="${e.ativa === 'naturalidade'}"><span aria-hidden="true">${rot.naturalidade.icone}</span> ${esc(rot.naturalidade.rotulo)}</button>
        <span class="cl-aj-tons" role="group" aria-label="Ajustar o tom (opcional)">${ROTULO_TOM.map(t => btn('tom', esc(t.rotulo), ` data-tom="${t.tom}" aria-pressed="${e.tom === t.tom}"`)).join('')}</span>
      </div>`
    : ''
  return `<div class="cl-painel" role="region" aria-label="Me ajuda a responder" data-rascunho="${estado}">
      <div class="cl-aj-grade">${botoes}</div>
      ${nat}
      <div class="cl-aj-resultado" aria-live="polite">${renderResultadoHtml(e, o.lang, o.nome)}</div>
    </div>`
}

export function renderResultadoHtml(e: EstadoAjudas, lang: string, nome: string): string {
  if (!e.ativa) return ''
  if (e.carregando) return '<p class="cl-aj-carregando">…</p>'
  const r = e.resultado
  if (!r) return ''
  const n = nomeCurto(nome)
  const aviso = r.aviso ? `<p class="cl-aj-aviso" role="status">${esc(r.aviso)}</p>` : ''
  const offline = r.origem === 'local' && !r.aviso ? '<small class="cl-aj-offline">sem conexão: ajuda feita no aparelho</small>' : ''
  switch (e.ativa) {
    case 'entender':
      return `${aviso}${r.tipoAto ? `<p class="cl-aj-ato"><span class="cl-aj-selo" data-ato="${r.tipoAto}">${ROTULO_ATO[r.tipoAto]}</span></p>` : ''}
        ${r.intencaoSocial ? `<p class="cl-aj-intencao">${esc(r.intencaoSocial)}</p>` : ''}
        ${r.espacoResposta ? `<p class="cl-aj-espaco">${esc(r.espacoResposta)}</p>` : ''}
        ${r.leituras?.length ? `<p class="cl-aj-sub">Dá para ler de mais de um jeito:</p><ul class="cl-aj-leituras">${r.leituras.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}${offline}`
    case 'ideias':
      return `${aviso}<p class="cl-aj-sub">Escolha um rumo e tente dizer do seu jeito:</p>
        <div class="cl-aj-ideias">${(r.ideias ?? []).map((i, k) => `<button type="button" class="cl-aj-ideia ${ALVO}" data-a="ideia" data-i="${k}" aria-pressed="${e.ideiaEscolhida === i.titulo}"><b>${esc(i.titulo)}</b>${i.resumo ? `<small>${esc(i.resumo)}</small>` : ''}</button>`).join('')}</div>
        <form class="cl-aj-autoral" data-form="autoral"><label>Ou a sua ideia (4ª)
          <input name="autoral" maxlength="240" autocomplete="off" lang="pt" value="${esc(e.ideiaAutoral)}" placeholder="O que você quer dizer a ${esc(n)}?"></label>${btn('autoral-ok', 'Usar esta', ' data-submit="1"')}</form>
        ${e.ideiaEscolhida ? `<p class="cl-aj-escolhida">Intenção: <b>${esc(e.ideiaEscolhida)}</b>. Agora tente escrever no campo.</p>` : ''}${offline}`
    case 'falta_palavra': {
      const sug = r.sugestoesPalavra ?? []
      return `${aviso}${r.lacuna || e.lacuna?.trecho ? `<p class="cl-aj-sub">Para “${esc(e.lacuna?.trecho ?? r.lacuna ?? '')}”:</p>` : ''}
        <div class="cl-aj-palavras">${sug.map((x, k) => `<button type="button" class="cl-aj-palavra ${ALVO}" data-a="palavra" data-i="${k}"><span lang="${esc(lang)}"${rtlAttr(lang)}>${esc(x.orig)}</span>${x.rom ? ` · <span class="cl-aj-rom">${esc(x.rom)}</span>` : ''}${x.pt ? ` <small>${esc(x.pt)}</small>` : ''}</button>`).join('')}</div>
        ${sug.length ? '<small class="cl-aj-sub">Toque para inserir só no trecho marcado.</small>' : ''}${offline}`
    }
    case 'comeco': {
      const f = e.comecoPasso >= 3 ? r.fraseInteira : e.comecoPasso === 2 ? (r.pistaExtra ?? r.abertura) : (r.abertura ?? r.fala)
      return `${aviso}${f ? `<div class="cl-aj-comeco" data-passo="${e.comecoPasso}">${renderFalaAjuda(f, lang)}</div>
        <div class="cl-aj-botoes">${btn('comeco-continuar', 'Tentar continuar')}${e.comecoPasso < 2 ? btn('comeco-pista', 'Revelar outra pista') : ''}${e.comecoPasso < 3 ? btn('comeco-inteira', 'Mostrar a frase inteira') : ''}</div>` : ''}${offline}`
    }
    case 'parecido': {
      if (r.encontrou && r.lembranca) {
        const l = r.lembranca
        const quando = l.t ? new Date(l.t).toLocaleDateString('pt-BR') : ''
        return `${aviso}<div class="cl-aj-lembranca"><p class="cl-aj-sub">Você já viu ou usou isto${l.npcNome ? ` com <b>${esc(nomeCurto(l.npcNome))}</b>` : ''}${l.situacao ? ` · ${esc(l.situacao)}` : ''}${quando ? ` · ${quando}` : ''}:</p>
          ${renderFalaAjuda({ orig: l.orig, rom: l.rom ?? '', pt: l.pt ?? '' }, lang)}
          ${r.adaptacao ? `<p class="cl-aj-sub">Adaptando para esta cena:</p>${renderFalaAjuda(r.adaptacao, lang)}` : ''}
          ${r.nota ? `<small>${esc(r.nota)}</small>` : ''}</div>
          <div class="cl-aj-botoes">${btn('parecido-usar', 'Levar para o rascunho')}</div>${offline}`
      }
      return `<p class="cl-aj-aviso" role="status">${esc(r.aviso ?? 'Não achei no seu Caderno uma frase parecida que você já tenha visto ou usado.')}</p>
        ${r.novaExpressao ? `<div class="cl-aj-nova">${renderFalaAjuda(r.novaExpressao, lang)}</div><div class="cl-aj-botoes">${btn('parecido-usar', 'Levar para o rascunho')}</div>` : `<div class="cl-aj-botoes">${btn('parecido-nova', 'Aprender uma expressão nova')}</div>`}`
    }
    case 'ensaiar': {
      const en = e.ensaio
      if (!en.frase) return aviso
      return `<div class="cl-ensaio" data-privado="1">
          <p class="cl-aj-sub">Ensaio privado: ${esc(n)} não ouve nem responde até você enviar.</p>
          <div class="cl-ensaio-frase">${renderFalaAjuda(en.frase, lang, { ocultarOrig: en.textoOculto })}${en.textoOculto ? '<span class="cl-ensaio-oculto">texto oculto</span>' : ''}</div>
          <div class="cl-aj-botoes">
            ${btn('ensaio-normal', `${ic('som')} Ouvir normal`)}${btn('ensaio-devagar', `${ic('devagar')} Ouvir devagar`)}
            ${btn('ensaio-texto', en.textoOculto ? 'Mostrar texto' : 'Ocultar texto', ` aria-pressed="${en.textoOculto}"`)}
            ${btn('ensaio-gravar', en.gravando ? `${ic('parar')} Parar` : `${ic('mic')} Gravar`, ` aria-pressed="${en.gravando}"`)}
            ${btn('ensaio-repetir', '↻ Repetir ensaio')}
          </div>
          ${en.avisoMic ? `<p class="cl-aj-aviso" role="status">${esc(en.avisoMic)}</p>` : ''}
          ${en.avisoVoz ? `<p class="cl-aj-aviso" role="status">${esc(en.avisoVoz)}</p>` : ''}
          ${en.transcricao !== undefined ? `<p class="cl-ensaio-transcricao">Ouvi: <span lang="${esc(lang)}"${rtlAttr(lang)}>${esc(en.transcricao)}</span></p><p class="cl-ensaio-retorno">${esc(en.retorno ?? '')}</p>` : ''}
          <small class="cl-aj-sub">Ensaio nº ${en.seq}</small>
          <div class="cl-aj-botoes">${btn('ensaio-editar', '✎ Editar no rascunho')}${btn('ensaio-enviar', `Enviar para ${esc(n)}`, ' data-confirma="1"')}</div>
        </div>`
    }
    case 'naturalidade':
      return `${aviso}${r.avaliacao ? `<p class="cl-aj-intencao">${r.natural === true ? '✓ ' : r.natural === false ? '↺ ' : ''}${esc(r.avaliacao)}</p>` : ''}
        ${r.fala ? `${renderFalaAjuda(r.fala, lang)}${r.nota ? `<small>${esc(r.nota)}</small>` : ''}<div class="cl-aj-botoes">${btn('natural-usar', 'Usar esta versão')}</div>` : ''}${offline}`
  }
  return ''
}

/** Bloco de ajudas completo (tradutor + painel), com direção isolada para idiomas RTL. */
export function renderAjudasHtml(e: EstadoAjudas, o: { lang: string; nome: string; rascunho: string }): string {
  return `${renderTradutorHtml(e.tradutor, o.lang)}${e.painel ? renderPainelAjudasHtml(e, o) : ''}`
}

/** O idioma é RTL? (atalho para a UI decidir o `dir` do bloco de fala). */
export const ajudaRtl = (lang: string) => isRtlLang(lang)

/** Tocador do áudio do assistente: pede ao servidor, guarda por texto e toca no ritmo pedido (devagar sem mudar o tom). */
export function criarTocadorAssistente(o: {
  buscar(texto: string, finalidade: 'tradutor' | 'ensaio' | 'ajuda'): Promise<Blob | null>
  novoAudio?: () => { src: string; playbackRate: number; preservesPitch?: boolean; play(): Promise<void>; pause(): void }
  enderecoDe?: (b: Blob) => string
  antesDeTocar?: () => void
}) {
  const cache = new Map<string, string>()
  let audio: ReturnType<NonNullable<typeof o.novoAudio>> | null = null
  const novo = o.novoAudio ?? (() => new Audio() as unknown as NonNullable<typeof audio>)
  const endereco = o.enderecoDe ?? ((b: Blob) => URL.createObjectURL(b))
  return {
    async tocar(texto: string, ritmo: number, finalidade: 'tradutor' | 'ensaio' | 'ajuda'): Promise<boolean> {
      try {
        let url = cache.get(texto)
        if (!url) {
          const b = await o.buscar(texto, finalidade)
          if (!b) return false
          url = endereco(b)
          cache.set(texto, url)
        }
        o.antesDeTocar?.()
        audio ??= novo()
        audio.pause()
        audio.src = url
        audio.playbackRate = ritmo
        audio.preservesPitch = true
        await audio.play()
        return true
      } catch { return false }
    },
    parar() { try { audio?.pause() } catch { /* nada tocando */ } },
  }
}
