// Núcleo puro do Assistente da Conversa Livre (sem DOM, sem rede, sem API paga).
// Centraliza:
// - Apoio de escrita por idioma (zh, ja, de, fr, arz, ar, en), direção RTL e romanização;
// - Detecção de idioma de origem (auto + override manual, incluindo pinyin/romaji/franco-árabe);
// - Tradutor do jogador com "Mais fácil de falar" (preservando intenção, tom e detalhes);
// - As seis ações distintas de "Me ajuda a responder" (entender, ideias, falta_palavra, comeco, parecido, ensaiar);
// - Avaliação de naturalidade com ajuste opcional de tom (casual, educado, direto);
// - Classificação dinâmica do rascunho (vazio, parcial_misto, pronto_alvo);
// - Prompts, esquemas JSON e parser validado para o servidor + motor local determinístico.
import type { ItemCurriculo } from '../curriculo.ts'
import type { Level } from '../types.ts'
import type { VocabStore } from '../vocab.ts'
import { haQuanto } from './consulta.ts'
import {
  ehLatino, fracaoNativa, grafiaAr, nomeIdioma, normalizarAr, normalizarJa, normalizarLatino, normalizarZh,
  parecePortuguesBr, temTomPinyin, variantesLatinas,
} from './escrita.ts'
import { IDIOMAS_CONVERSA } from './idiomas/index.ts'
import { grauDe, langDe, type Grau, type Livro } from './livro.ts'
import type { RegistroAprendizado } from './motor.ts'
import type { Fala, Ficha, MemoriaNpc } from './tipos.ts'

export const ASSISTENTE_VERSAO = 'assistente-2026.12.08'

// ───────────────────────── Idiomas e tipos básicos ─────────────────────────

export type IdiomaSuportado = 'zh' | 'ja' | 'de' | 'fr' | 'arz' | 'ar' | 'en'
export const IDIOMAS_SUPORTADOS: readonly IdiomaSuportado[] = ['zh', 'ja', 'de', 'fr', 'arz', 'ar', 'en']

export type IdiomaOrigem = 'auto' | 'pt' | 'zh' | 'ja' | 'ar' | 'arz' | 'en' | 'es' | 'de' | 'fr'
export type IdiomaDetectado = Exclude<IdiomaOrigem, 'auto'>
export const IDIOMAS_ORIGEM_MANUAIS: readonly IdiomaDetectado[] = ['pt', 'en', 'es', 'fr', 'de', 'zh', 'ja', 'arz', 'ar']

export type AcaoAjuda = 'entender' | 'ideias' | 'falta_palavra' | 'comeco' | 'parecido' | 'ensaiar'
export const ACOES_AJUDA: readonly AcaoAjuda[] = ['entender', 'ideias', 'falta_palavra', 'comeco', 'parecido', 'ensaiar']

export type FuncaoAssistente = 'traduzir' | AcaoAjuda | 'naturalidade'
export const FUNCOES_ASSISTENTE: readonly FuncaoAssistente[] = ['traduzir', ...ACOES_AJUDA, 'naturalidade']

export type AcaoLlmAssistente = Exclude<FuncaoAssistente, 'ensaiar'>

export type TomResposta = 'casual' | 'educado' | 'direto'
export const TONS_RESPOSTA: readonly TomResposta[] = ['casual', 'educado', 'direto']

export const ROTULOS_ASSISTENTE: Record<FuncaoAssistente, string> = {
  traduzir: 'Traduzir',
  entender: 'O que ela quis dizer?',
  ideias: 'Me dá uma ideia',
  falta_palavra: 'Só me falta uma palavra',
  comeco: 'Me dá só o começo',
  parecido: 'Já sei dizer algo parecido?',
  ensaiar: 'Quero ensaiar antes de falar',
  naturalidade: 'Soa natural para falar com ela?',
}

export interface ContextoCenaAssistente {
  ficha?: Ficha
  npcId?: string
  npcNome?: string
  cidade?: string
  ultimaFalaNpc?: Fala | null
  historicoRecente?: readonly { quem: 'jogador' | 'npc'; texto: string; fala?: Fala }[]
  periodo?: 'manha' | 'tarde' | 'noite'
  situacao?: string
  itens?: readonly ItemCurriculo[]
}

// ───────────────────────── 1. Apoio de escrita por idioma ─────────────────────────

export interface ApoioEscrita {
  lang: string
  nome: string
  /** Descrição da escrita nativa (ex.: "caracteres simplificados", "kanji/kana", "escrita árabe", "escrita latina"). */
  escrita: string
  /** True quando o idioma pede linha própria de romanização/transliteração (`rom`). */
  usaRomanizacao: boolean
  /** Nome da linha de apoio de leitura ("pinyin tonal", "romaji", "transliteração" ou ""). */
  rotuloRomanizacao: string
  /** Direção do texto nativo. */
  direcao: 'ltr' | 'rtl'
  /** Se a romanização marca tons (mandarim). */
  temTons: boolean
  /** Se a escrita nativa separa palavras por espaço. */
  usaEspacos: boolean
  /** Camadas exibidas na prévia: sempre `orig` e `pt`; `rom` só quando `usaRomanizacao`. */
  camadas: readonly ('orig' | 'rom' | 'pt')[]
  /** Código BCP-47 para reconhecimento de voz / fala. */
  bcp47: string
  /** Instrução curta usada no prompt do servidor. */
  guiaPrompt: string
}

const APOIOS_BASE: Record<IdiomaSuportado, ApoioEscrita> = {
  zh: {
    lang: 'zh',
    nome: 'mandarim',
    escrita: 'caracteres simplificados',
    usaRomanizacao: true,
    rotuloRomanizacao: 'pinyin tonal',
    direcao: 'ltr',
    temTons: true,
    usaEspacos: false,
    camadas: ['orig', 'rom', 'pt'],
    bcp47: 'zh-CN',
    guiaPrompt: 'Mandarim padrão em caracteres simplificados em "orig", pinyin com marcas de tom em "rom" e sentido natural em português do Brasil em "pt".',
  },
  ja: {
    lang: 'ja',
    nome: 'japonês',
    escrita: 'kanji/kana',
    usaRomanizacao: true,
    rotuloRomanizacao: 'romaji',
    direcao: 'ltr',
    temTons: false,
    usaEspacos: false,
    camadas: ['orig', 'rom', 'pt'],
    bcp47: 'ja-JP',
    guiaPrompt: 'Japonês natural em kanji/kana em "orig", romaji Hepburn em "rom" e sentido natural em português do Brasil em "pt".',
  },
  arz: {
    lang: 'arz',
    nome: 'árabe egípcio',
    escrita: 'escrita árabe',
    usaRomanizacao: true,
    rotuloRomanizacao: 'transliteração',
    direcao: 'rtl',
    temTons: false,
    usaEspacos: true,
    camadas: ['orig', 'rom', 'pt'],
    bcp47: 'ar-EG',
    guiaPrompt: 'Árabe egípcio falado (Cairo) em escrita árabe RTL sem harakat em "orig", transliteração latina simples sem números em "rom" e sentido em português em "pt".',
  },
  ar: {
    lang: 'ar',
    nome: 'árabe',
    escrita: 'escrita árabe',
    usaRomanizacao: true,
    rotuloRomanizacao: 'transliteração',
    direcao: 'rtl',
    temTons: false,
    usaEspacos: true,
    camadas: ['orig', 'rom', 'pt'],
    bcp47: 'ar-EG',
    guiaPrompt: 'Árabe padrão moderno em escrita árabe RTL em "orig", transliteração latina simples em "rom" e sentido em português em "pt".',
  },
  de: {
    lang: 'de',
    nome: 'alemão',
    escrita: 'escrita latina',
    usaRomanizacao: false,
    rotuloRomanizacao: '',
    direcao: 'ltr',
    temTons: false,
    usaEspacos: true,
    camadas: ['orig', 'pt'],
    bcp47: 'de-DE',
    guiaPrompt: 'Alemão natural em escrita latina (substantivos maiúsculos, trema e ß corretos) em "orig", "rom" sempre vazio ("") e sentido em português em "pt".',
  },
  fr: {
    lang: 'fr',
    nome: 'francês',
    escrita: 'escrita latina',
    usaRomanizacao: false,
    rotuloRomanizacao: '',
    direcao: 'ltr',
    temTons: false,
    usaEspacos: true,
    camadas: ['orig', 'pt'],
    bcp47: 'fr-FR',
    guiaPrompt: 'Francês natural em escrita latina (acentos e ligaduras corretos) em "orig", "rom" sempre vazio ("") e sentido em português em "pt".',
  },
  en: {
    lang: 'en',
    nome: 'inglês',
    escrita: 'escrita latina',
    usaRomanizacao: false,
    rotuloRomanizacao: '',
    direcao: 'ltr',
    temTons: false,
    usaEspacos: true,
    camadas: ['orig', 'pt'],
    bcp47: 'en-US',
    guiaPrompt: 'Inglês natural em escrita latina em "orig", "rom" sempre vazio ("") e sentido em português em "pt".',
  },
}

/** Normaliza código de idioma ('zh-CN' -> 'zh', 'arz-EG' -> 'arz'). */
export function normalizarCodigoIdioma(lang: string): string {
  const limpo = (lang || '').trim().toLowerCase()
  if (limpo === 'arz' || limpo.startsWith('arz-') || limpo.startsWith('arz_')) return 'arz'
  const base = limpo.split(/[-_]/)[0]
  return base || 'zh'
}

/** Metadados de escrita, romanização, direção RTL e camadas para qualquer idioma suportado. */
export function apoioEscritaIdioma(lang: string): ApoioEscrita {
  const code = normalizarCodigoIdioma(lang)
  if (code in APOIOS_BASE) return APOIOS_BASE[code as IdiomaSuportado]
  const latino = ehLatino(code) || code === 'pt'
  const rtl = code === 'ar' || code === 'arz' || code === 'he' || code === 'fa' || code === 'ur'
  return {
    lang: code,
    nome: nomeIdioma(code),
    escrita: latino ? 'escrita latina' : 'escrita nativa',
    usaRomanizacao: !latino,
    rotuloRomanizacao: latino ? '' : 'romanização',
    direcao: rtl ? 'rtl' : 'ltr',
    temTons: false,
    usaEspacos: true,
    camadas: latino ? ['orig', 'pt'] : ['orig', 'rom', 'pt'],
    bcp47: code === 'es' ? 'es-ES' : code === 'pt' ? 'pt-BR' : code,
    guiaPrompt: latino
      ? `Escrita latina natural em "orig", "rom" vazio ("") e tradução natural em português em "pt".`
      : `Escrita nativa em "orig", romanização simples em "rom" e tradução natural em português em "pt".`,
  }
}

/** Garante que `rom` seja "" em idiomas de escrita latina e limpa espaços nas bordas. */
export function normalizarFalaParaIdioma(f: Fala, lang: string): Fala {
  const apoio = apoioEscritaIdioma(lang)
  return {
    orig: f.orig.trim(),
    rom: apoio.usaRomanizacao ? f.rom.trim() : '',
    pt: f.pt.trim(),
  }
}

/** Rótulo compacto de exibição: "拍照 · pāizhào" (com romanização) ou "fotografieren" (latinos). */
export function formatarFalaCurta(f: Pick<Fala, 'orig' | 'rom'>, lang: string): string {
  const apoio = apoioEscritaIdioma(lang)
  const orig = f.orig.trim()
  const rom = apoio.usaRomanizacao ? f.rom.trim() : ''
  return rom ? `${orig} · ${rom}` : orig
}

// ───────────────────────── 2. Detecção de idioma de origem ─────────────────────────

export interface ResultadoDeteccaoIdioma {
  /** Idioma detectado automaticamente pelo conteúdo do texto. */
  detectado: IdiomaDetectado
  /** Idioma efetivo (override manual quando não é 'auto'; senão igual a `detectado`). */
  efetivo: IdiomaDetectado
  /** True quando o jogador escolheu o idioma manualmente. */
  manual: boolean
  /** Confiança estimada da detecção automática (0 a 1). */
  confianca: number
  /** Pista curta do porquê da detecção. */
  motivo: string
  /** True quando há mistura visível de idiomas ou lacunas marcadas. */
  misto: boolean
}

const RE_KANA = /[\u3040-\u309F\u30A0-\u30FF]/
const RE_HAN = /[\u4E00-\u9FFF]/
const RE_ARABE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/
const RE_LATIM = /[A-Za-zÀ-ÖØ-öø-ÿāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/
const RE_PINYIN_TOM_EXCLUSIVO = /[āǎēěīǐōǒūǔǖǘǚǜ]/i
const RE_MACRON_JA = /[āīūēō]/i
const RE_ARZ_ESCRITA = /(?:إزيك|ازيك|إزيكي|عايز|عايزة|إيه|ايه|ده|دي|كده|فين|ليه|بكام|مش|عشان|بتاع|بتاعة|أوي|اوي|إنت|إنتي|يلا|كمان|بالليل|أصور|اصور|بحب)/
const RE_AR_MSA_ESCRITA = /(?:أريد|ماذا|أين|كيف حالك|هل|لماذا|شكراً|شكرا جزيلا|مرحباً|ألتقط|أحب|في الليل|من فضلك|إلى)/
const RE_HAN_ZH_FORTE = /[我的吗呢了们这那哪儿什么喜欢拍照吗么个会很也去来吃喝点块鼓楼泡馍]/

const PINYIN_SILABA = /^(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?(?:iang|iong|uang|ueng|ang|eng|ing|ong|iao|iou|uai|uei|ian|uan|van|üan|ai|ei|ao|ou|an|en|in|un|vn|ün|ia|ie|ua|uo|ve|üe|er|a|o|e|i|u|v|ü)$/

const PINYIN_COMUM = new Set([
  'ni', 'hao', 'wo', 'men', 'ta', 'ye', 'xi', 'huan', 'pai', 'zhao', 'gu', 'lou', 'xie', 'bu', 'ke', 'qi',
  'zai', 'jian', 'nar', 'zen', 'me', 'zou', 'yi', 'zhi', 'wang', 'qian', 'shen', 'ming', 'zi', 'jiao', 'shi',
  'duo', 'shao', 'qing', 'wen', 'dai', 'qu', 'kan', 'wan', 'shang', 'zhao', 'pian', 'hen', 'de', 'ma', 'ba',
  'ne', 'le', 'wei', 'pao', 'mo', 'la', 'sao', 'shou', 'ji', 'di', 'tu', 'huo', 'che', 'zhan', 'tie',
  'nihao', 'xiexie', 'xihuan', 'paizhao', 'gulou', 'women', 'yiqi', 'wanshang', 'zhaopian', 'haokan',
  'zenme', 'duoshao', 'shenme', 'zainar', 'yizhi', 'wangqian', 'keyi', 'bukeqi', 'zaijian', 'qingwen',
  'paomo', 'roujiamo', 'liangpi', 'piying', 'mingzi', 'baxi', 'xian', 'manman', 'tingbudong', 'weishénme',
  'weishenme', 'difang', 'chengshi', 'dawo', 'neng', 'xiang', 'yao', 'chi', 'he', 'leng', 're', 'cha',
])

const ROMAJI_COMUM = new Set([
  'konnichiwa', 'ohayou', 'ohayo', 'konbanwa', 'arigatou', 'arigato', 'sumimasen', 'kudasai', 'onegai',
  'shimasu', 'desu', 'masu', 'watashi', 'anata', 'kore', 'sore', 'are', 'doko', 'nani', 'ikura', 'doushite',
  'wakarimasen', 'shashin', 'issho', 'toritai', 'toru', 'suki', 'oishii', 'eki', 'michi', 'sensei', 'sayounara',
  'sayonara', 'matane', 'jaane', 'hai', 'iie', 'douzo', 'gomennasai', 'chotto', 'matte', 'ikimashou',
  'yoroshiku', 'kirei', 'yoru', 'machi', 'basho', 'misete', 'oshiete', 'kyoto', 'nihon', 'burajiru',
  'wa', 'ga', 'wo', 'ni', 'mo', 'no', 'ka', 'yo', 'ne',
])

const FRANCO_AR_COMUM = new Set([
  'ahlan', 'marhaba', 'marhaban', 'shukran', 'shokran', 'jazilan', 'afwan', 'yalla', 'habibi', 'ayez', '3ayez', 'ayza', '3ayza',
  'mish', 'mesh', 'fahem', 'fayn', 'fein', 'fen', 'ayna', 'kayfa', 'haluka', 'fadlik', 'uridu', 'uhibbu', 'limadha', 'hadha',
  'bikam', 'bekam', 'salam', 'alaikum', 'aleikum', 'izayak', 'ezayak', 'ezzayak', 'kwayes', 'tamam', 'inshallah', 'ma3a', 'sa3a',
  '7abibi', 'samaht', 'sama7t', 'kaman', 'bahib', 'baheb', 'asawar', 'sawar', 'sura', 'sora', 'belleil', 'leil', 'mahatta',
  'ma7atta', 'makan', 'warrini', 'leh', 'leih', 'da', 'di', 'eh', 'keda', 'shanta', 'kitab', 'shay', 'qahwa', 'ahwa',
])

const PALAVRAS_PT_DET = new Set([
  'eu', 'voce', 'você', 'nao', 'não', 'sim', 'que', 'para', 'pra', 'com', 'sem', 'isso', 'isto', 'aquilo',
  'onde', 'quando', 'como', 'porque', 'por', 'quero', 'queria', 'gosto', 'gostei', 'gostaria', 'posso',
  'pode', 'poderia', 'tirar', 'foto', 'fotos', 'fotografar', 'tambem', 'também', 'muito', 'muita', 'muitos',
  'mais', 'menos', 'aqui', 'ali', 'agora', 'hoje', 'noite', 'dia', 'caminho', 'estacao', 'estação', 'obrigado',
  'obrigada', 'oi', 'ola', 'olá', 'tchau', 'tudo', 'bem', 'bom', 'boa', 'mostrar', 'mostra', 'vamos', 'juntos',
  'legal', 'bonito', 'bonita', 'lindo', 'linda', 'cidade', 'minha', 'meu', 'meus', 'minhas', 'dela', 'dele',
  'ela', 'ele', 'nos', 'nós', 'voces', 'vocês', 'falar', 'dizer', 'perguntar', 'levar', 'lugar', 'local',
  'ponto', 'torre', 'tambor', 'essa', 'esse', 'esta', 'este', 'uma', 'uns', 'umas', 'dos', 'das', 'pelo',
  'pela', 'ate', 'até', 'devagar', 'desculpa', 'entendi', 'quanto', 'custa', 'pagar', 'celular', 'pimenta',
  'comer', 'beber', 'cha', 'chá', 'cafe', 'café', 'agua', 'água', 'frio', 'quente', 'horas', 'nome', 'chamo',
  'brasil', 'brasileiro', 'brasileira', 'sobre', 'ajuda', 'sabe', 'fazer', 'ver', 'ir', 'aqui',
])

const PALAVRAS_ES_DET = new Set([
  'hola', 'gracias', 'quiero', 'quiere', 'puedo', 'puedes', 'donde', 'dónde', 'como', 'cómo', 'tambien',
  'también', 'mucho', 'mucha', 'muy', 'bueno', 'buena', 'buenos', 'buenas', 'dias', 'días', 'noches', 'noche',
  'tomar', 'sacar', 'juntos', 'contigo', 'pero', 'estoy', 'eres', 'soy', 'tengo', 'tienes', 'gusta', 'hablar',
  'decir', 'preguntar', 'estacion', 'estación', 'ciudad', 'bonito', 'bonita', 'hermosa', 'adios', 'adiós',
  'hasta', 'luego', 'nosotros', 'ustedes', 'tuyo', 'mio', 'mío', 'ella', 'ellos', 'ellas', 'unos', 'unas',
  'hacia', 'aqui', 'aquí', 'ahora', 'hoy', 'mañana', 'manana', 'ayer', 'porque', 'porqué', 'qué', 'quién',
  'cual', 'cuál', 'cuanto', 'cuánto', 'cuesta', 'mostrar', 'ensename', 'enséñame', 'llevar', 'lugar', 'calle',
  'agua', 'te', 'té', 'comida', 'sin', 'con', 'los', 'las', 'del', 'al', 'mi', 'mis', 'tu', 'tus', 'su',
  'esta', 'está', 'esto', 'ese', 'esa', 'por', 'favor', 'disculpa', 'perdon', 'perdón', 'entiendo',
])

const PALAVRAS_DE_EXTRA = new Set([
  'foto', 'fotos', 'fotografieren', 'nachts', 'nacht', 'turm', 'stadt', 'zeigen', 'weg', 'bahnhof', 'platz',
  'stelle', 'warum', 'machen', 'gerne', 'zusammen', 'schön', 'schoen', 'bild', 'bilder', 'abend', 'heute',
  'kannst', 'können', 'koennen', 'könnten', 'koennten', 'würde', 'wuerde', 'liebe', 'mag', 'auch', 'mein',
  'meine', 'dein', 'deine', 'ihr', 'ihre', 'dieses', 'diese', 'dieser', 'ort', 'gehen', 'sehen', 'fragen',
  'verstehe', 'entschuldigung', 'langsamer', 'nochmal', 'preis', 'bezahlen', 'essen', 'trinken', 'kalt', 'warm',
])

const PALAVRAS_FR_EXTRA = new Set([
  'photo', 'photos', 'photographier', 'nuit', 'soir', 'tour', 'ville', 'montrer', 'chemin', 'gare', 'endroit',
  'pourquoi', 'prendre', 'ensemble', 'aussi', 'jolie', 'beau', 'belle', 'magnifique', 'superbe', 'image',
  'peux', 'pouvez', 'pourrais', 'pourriez', 'voudrais', 'aime', 'adore', 'cette', 'cet', 'celui', 'celle',
  'aller', 'voir', 'demander', 'comprends', 'lentement', 'combien', 'payer', 'manger', 'boire', 'froid', 'chaud',
])

const PALAVRAS_EN_EXTRA = new Set([
  'photo', 'photos', 'photograph', 'photography', 'picture', 'pictures', 'night', 'tonight', 'tower', 'drum',
  'city', 'show', 'spot', 'place', 'way', 'station', 'why', 'take', 'taking', 'together', 'also', 'too',
  'beautiful', 'pretty', 'lovely', 'nice', 'great', 'awesome', 'cool', 'like', 'love', 'want', 'would', 'could',
  'can', 'please', 'thank', 'thanks', 'hello', 'hi', 'hey', 'bye', 'goodbye', 'sorry', 'excuse', 'where',
  'what', 'when', 'how', 'who', 'this', 'that', 'these', 'those', 'my', 'your', 'our', 'their', 'here', 'there',
])

const semDiacriticos = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const tokensLatinos = (s: string) => semDiacriticos(s.toLowerCase()).replace(/['’]/g, ' ').split(/[^a-z0-9]+/).filter(Boolean)

function pareceSilabaPinyin(tok: string): boolean {
  const limpo = tok.replace(/[1-5]$/, '')
  if (!limpo || /\d/.test(limpo)) return false
  if (PINYIN_COMUM.has(limpo)) return true
  if (PINYIN_SILABA.test(limpo)) return true
  // Palavra composta de 2 sílabas pinyin (ex.: paizhao, xihuan, gulou, wanshang).
  if (limpo.length >= 4 && limpo.length <= 10) {
    for (let i = 2; i <= limpo.length - 2; i++) {
      if (PINYIN_SILABA.test(limpo.slice(0, i)) && PINYIN_SILABA.test(limpo.slice(i))) return true
    }
  }
  return false
}

function parecePinyinTexto(texto: string): { ok: boolean; forca: number } {
  const bruto = texto.trim()
  if (!bruto || RE_HAN.test(bruto) || RE_KANA.test(bruto) || RE_ARABE.test(bruto)) return { ok: false, forca: 0 }
  const comTomExclusivo = RE_PINYIN_TOM_EXCLUSIVO.test(bruto.normalize('NFC'))
  const comNumeroTom = /\b[a-zü]{1,6}[1-4]\b/i.test(bruto) && /[a-zü][1-4]/i.test(bruto)
  const toks = bruto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9ü]+/).filter(Boolean)
  if (!toks.length) return { ok: false, forca: 0 }
  const validos = toks.filter(pareceSilabaPinyin)
  const comuns = toks.filter(t => PINYIN_COMUM.has(t.replace(/[1-5]$/, '')))
  if (comTomExclusivo && validos.length / toks.length >= 0.5) return { ok: true, forca: 0.95 }
  if (comNumeroTom && validos.length / toks.length >= 0.6) return { ok: true, forca: 0.92 }
  if (comuns.length >= 2 && validos.length / toks.length >= 0.75) return { ok: true, forca: 0.85 }
  if (toks.length === 1 && comuns.length === 1 && toks[0].length >= 4) return { ok: true, forca: 0.75 }
  return { ok: false, forca: 0 }
}

function pareceRomajiTexto(texto: string): { ok: boolean; forca: number } {
  const bruto = texto.trim()
  if (!bruto || RE_HAN.test(bruto) || RE_KANA.test(bruto) || RE_ARABE.test(bruto)) return { ok: false, forca: 0 }
  const toks = tokensLatinos(bruto)
  if (!toks.length) return { ok: false, forca: 0 }
  const comuns = toks.filter(t => ROMAJI_COMUM.has(t))
  const fortes = comuns.filter(t => t.length >= 3)
  if (fortes.length >= 2) return { ok: true, forca: 0.9 }
  if (fortes.length === 1 && (comuns.length >= 2 || RE_MACRON_JA.test(bruto.normalize('NFC')) || toks.length <= 2)) {
    return { ok: true, forca: 0.82 }
  }
  return { ok: false, forca: 0 }
}

function pareceFrancoArabe(texto: string): { ok: boolean; forca: number } {
  const bruto = texto.trim()
  if (!bruto || RE_ARABE.test(bruto)) return { ok: false, forca: 0 }
  const toks = semDiacriticos(bruto.toLowerCase()).split(/[^a-z0-9]+/).filter(Boolean)
  if (!toks.length) return { ok: false, forca: 0 }
  const temDigitoAr = toks.some(t => /[a-z][23578][a-z]|[23578][a-z]{2,}|[a-z]{2,}[23578]/.test(t))
  const comuns = toks.filter(t => FRANCO_AR_COMUM.has(t))
  if (temDigitoAr && comuns.length >= 1) return { ok: true, forca: 0.92 }
  if (comuns.length >= 2 && comuns.length / toks.length >= 0.4) return { ok: true, forca: 0.85 }
  if (toks.length <= 2 && comuns.length === toks.length) return { ok: true, forca: 0.78 }
  return { ok: false, forca: 0 }
}

function pontuarLatim(texto: string): { lang: 'pt' | 'es' | 'de' | 'fr' | 'en'; score: number; motivo: string; scores: Record<'pt' | 'es' | 'de' | 'fr' | 'en', number> } {
  const low = texto.toLowerCase()
  const toks = tokensLatinos(texto)
  const total = Math.max(1, toks.length)
  const scores: Record<'pt' | 'es' | 'de' | 'fr' | 'en', number> = { pt: 0, es: 0, de: 0, fr: 0, en: 0 }

  // Pistas ortográficas fortes
  if (/[ãõ]/.test(low) || /\b\w*(?:ção|ções|nh[aeiou]|lh[aeiou])\b/.test(low)) scores.pt += 2.2
  if (/[ñ¿¡]/.test(low)) scores.es += 2.6
  if (/ß|[äöü]/.test(low)) scores.de += 2.2
  if (/œ|[àâêîôûç]/.test(low) && /\b(?:je|tu|il|elle|nous|vous|le|la|les|des|une|c|j|l|d|qu|s)\b/.test(semDiacriticos(low).replace(/['’]/g, ' '))) scores.fr += 2.0
  if (/(?:^|\s)(?:j'|l'|d'|c'|s'|qu'|n')[a-z]/i.test(texto.replace(/’/g, "'"))) scores.fr += 1.8
  if (/(?:^|\s)(?:i'm|don't|doesn't|can't|won't|i'd|you're|we're|they're|it's|that's|let's|where's|what's)\b/i.test(texto.replace(/’/g, "'"))) scores.en += 2.4

  // Contagem lexical + fracaoNativa já validada em escrita.ts
  for (const tok of toks) {
    if (PALAVRAS_PT_DET.has(tok)) scores.pt += 1.15
    if (PALAVRAS_ES_DET.has(tok)) scores.es += 1.15
    if (PALAVRAS_DE_EXTRA.has(tok)) scores.de += 1.05
    if (PALAVRAS_FR_EXTRA.has(tok)) scores.fr += 1.05
    if (PALAVRAS_EN_EXTRA.has(tok)) scores.en += 1.05
  }
  // Distintivos extras entre PT e ES
  if (/\b(?:não|nao|você|voce|também|tambem|muito|obrigad[oa]|tudo|bem|oi|olá|tchau|tirar|pra|gosto|quero)\b/i.test(texto)) scores.pt += 1.6
  if (/\b(?:hola|gracias|quiero|puedo|puedes|sacar|muy|mucho|también|dónde|contigo|mañana|adiós|buenas|estoy|tengo|gusta)\b/i.test(texto)) scores.es += 1.6

  scores.de += fracaoNativa('de', texto) * total * 1.4
  scores.fr += fracaoNativa('fr', texto) * total * 1.4
  scores.en += fracaoNativa('en', texto) * total * 1.4
  if (parecePortuguesBr(texto)) scores.pt += 0.9

  const ordem: ('pt' | 'es' | 'de' | 'fr' | 'en')[] = ['pt', 'en', 'es', 'de', 'fr']
  let melhor: 'pt' | 'es' | 'de' | 'fr' | 'en' = 'pt'
  for (const l of ordem) if (scores[l] > scores[melhor]) melhor = l
  return { lang: melhor, score: scores[melhor], motivo: `palavras-${melhor}`, scores }
}

/**
 * Detecta o idioma de origem de um texto para o Tradutor e para o classificador de rascunho.
 * Suporta `'auto'` (detecta `pt`, `zh`, `ja`, `ar`/`arz`, `en`, `es`, `de`, `fr`, incluindo pinyin/romaji/franco-árabe)
 * e override manual explícito (preservando sempre `detectado`).
 */
export function detectarIdiomaOrigem(
  texto: string,
  langAlvo = 'zh',
  origemSolicitada: IdiomaOrigem = 'auto',
): ResultadoDeteccaoIdioma {
  const alvo = normalizarCodigoIdioma(langAlvo)
  const bruto = (texto ?? '').trim()
  const manual = origemSolicitada !== 'auto'
  const efetivoManual = manual ? (origemSolicitada as IdiomaDetectado) : null

  const finalizar = (detectado: IdiomaDetectado, confianca: number, motivo: string, misto: boolean): ResultadoDeteccaoIdioma => ({
    detectado,
    efetivo: efetivoManual ?? detectado,
    manual,
    confianca,
    motivo: manual ? `override-manual (${motivo})` : motivo,
    misto,
  })

  if (!bruto) return finalizar('pt', 0, 'vazio', false)

  const temColcheteOuLacuna = /\[[^\]]*\]|_{2,}/.test(bruto)
  const temKana = RE_KANA.test(bruto)
  const temHan = RE_HAN.test(bruto)
  const temArabe = RE_ARABE.test(bruto)
  const temLatim = RE_LATIM.test(bruto)
  const mistoEscrita = ((temKana || temHan || temArabe) && temLatim) || temColcheteOuLacuna

  // 1. Escritas não-latinas
  if (temKana) return finalizar('ja', 0.98, 'escrita-kana', mistoEscrita)
  if (temHan) {
    const jaKanji = alvo === 'ja' && !RE_HAN_ZH_FORTE.test(bruto)
    return finalizar(jaKanji ? 'ja' : 'zh', jaKanji ? 0.8 : 0.96, jaKanji ? 'escrita-kanji' : 'escrita-hanzi', mistoEscrita)
  }
  if (temArabe) {
    const ehArz = RE_ARZ_ESCRITA.test(bruto) || (alvo === 'arz' && !RE_AR_MSA_ESCRITA.test(bruto))
    return finalizar(ehArz ? 'arz' : 'ar', 0.95, ehArz ? 'escrita-arabe-egipcio' : 'escrita-arabe', mistoEscrita)
  }

  // 2. Romanizações (pinyin, romaji, franco-árabe) + idiomas latinos
  const lat = pontuarLatim(bruto)
  const pin = parecePinyinTexto(bruto)
  const rom = pareceRomajiTexto(bruto)
  const far = pareceFrancoArabe(bruto)

  // Avalia mistura de idiomas latinos (ex.: alemão + português ou pinyin + português)
  const vals = Object.values(lat.scores).sort((a, b) => b - a)
  const mistoLatim = temColcheteOuLacuna
    || (pin.ok && lat.score >= 1.5 && lat.lang === 'pt')
    || (rom.ok && lat.score >= 1.5 && lat.lang === 'pt')
    || (vals[0] >= 2 && vals[1] >= 1.5 && lat.scores.pt >= 1.5 && lat.lang !== 'pt' && Math.abs(vals[0] - vals[1]) < 3)

  // Romaji tem prioridade quando claramente japonês e vence latim
  if (rom.ok && (!pin.ok || rom.forca >= pin.forca) && (lat.score < 2.2 || alvo === 'ja')) {
    return finalizar('ja', rom.forca, 'romaji', mistoLatim)
  }
  // Pinyin com tom exclusivo/número ou vocabulário claro de mandarim
  if (pin.ok && (pin.forca >= 0.9 || lat.score < 2.0 || (alvo === 'zh' && pin.forca >= 0.75 && lat.score < 2.5))) {
    return finalizar('zh', pin.forca, 'pinyin', mistoLatim)
  }
  // Franco-árabe / transliteração árabe
  if (far.ok && (far.forca >= 0.88 || lat.score < 1.8 || ((alvo === 'arz' || alvo === 'ar') && lat.score < 2.5))) {
    const ehMsaRom = /\b(?:marhaban|kayfa|haluka|ayna|fadlik|uridu|uhibbu|limadha|jazilan)\b/i.test(bruto)
    const detAr: IdiomaDetectado = ehMsaRom || (alvo === 'ar' && !/[23578]|\b(?:izayak|ezayak|ezzayak|ayez|bikam|fayn|fein|keda|yalla|belleil)\b/i.test(bruto)) ? 'ar' : 'arz'
    return finalizar(detAr, far.forca, 'transliteracao-arabe', mistoLatim)
  }

  if (lat.score > 0) {
    const conf = Math.min(0.95, Math.max(0.45, lat.score / (Math.max(1, tokensLatinos(bruto).length) * 1.4)))
    return finalizar(lat.lang, Math.round(conf * 100) / 100, lat.motivo, mistoLatim)
  }

  // Fallback seguro: jogador brasileiro costuma digitar em português
  return finalizar('pt', 0.3, 'padrao-pt', mistoLatim)
}

// ───────────────────────── 3. Classificador de rascunho ─────────────────────────

export type EstadoRascunho = 'vazio' | 'parcial_misto' | 'pronto_alvo'
export type DestaqueRascunho = 'ideias' | 'falta_palavra' | 'naturalidade'

export const DESTAQUE_POR_RASCUNHO: Record<EstadoRascunho, DestaqueRascunho> = {
  vazio: 'ideias',
  parcial_misto: 'falta_palavra',
  pronto_alvo: 'naturalidade',
}

export const ROTULO_DESTAQUE_RASCUNHO: Record<EstadoRascunho, string> = {
  vazio: ROTULOS_ASSISTENTE.ideias,
  parcial_misto: ROTULOS_ASSISTENTE.falta_palavra,
  pronto_alvo: ROTULOS_ASSISTENTE.naturalidade,
}

export interface ClassificacaoRascunho {
  estado: EstadoRascunho
  destaque: DestaqueRascunho
  rotuloDestaquePt: string
  motivo: string
}

const RE_INCOMPLETO_FIM = /(?:…|\.{2,}|\[[^\]]*\]|_{2,})$/
const SAUDACOES_CURTAS_ALVO = new Set([
  '你好', '您好', '早上好', '谢谢', '不客气', '再见', '对不起', '没关系', '好的', '是的', '不是', '拍照',
  'こんにちは', 'おはよう', 'こんばんは', 'ありがとう', 'すみません', 'さようなら', 'はい', 'いいえ',
  'أهلا', 'اهلا', 'شكرا', 'سلام', 'مرحبا', 'تمام', 'أيوة', 'ايوه', 'لا', 'نعم', 'آسف',
  'hallo', 'danke', 'bitte', 'tschuss', 'tschuess', 'ja', 'nein', 'gut', 'genau', 'super', 'prima',
  'bonjour', 'bonsoir', 'salut', 'merci', 'pardon', 'oui', 'non', 'super', 'parfait', 'voila',
  'hello', 'hi', 'hey', 'thanks', 'cheers', 'please', 'yes', 'no', 'sorry', 'grand', 'lovely', 'great', 'bye',
])

const FINAIS_INCOMPLETOS_LATIM: Record<string, Set<string>> = {
  de: new Set(['ich', 'du', 'sie', 'wir', 'möchte', 'mochte', 'moechte', 'will', 'kann', 'ein', 'eine', 'einen', 'der', 'die', 'das', 'mit', 'ohne', 'und', 'oder', 'für', 'fuer', 'nach', 'zu', 'in', 'am', 'im']),
  fr: new Set(['je', 'tu', 'il', 'elle', 'nous', 'vous', 'voudrais', 'veux', 'peux', 'aime', 'un', 'une', 'des', 'le', 'la', 'les', 'du', 'au', 'de', 'à', 'a', 'avec', 'sans', 'pour', 'et', 'ou', 'dans', 'chez']),
  en: new Set(['i', 'you', 'we', 'they', 'want', 'wanna', 'would', 'could', 'can', 'like', 'love', 'to', 'a', 'an', 'the', 'with', 'without', 'for', 'and', 'or', 'in', 'at', 'on', 'of', 'my', 'your']),
}

const FINAIS_INCOMPLETOS_ZH = /(?:我们一起|我想要|我喜欢|我也喜欢|我想|我要|我可以|请问|我去|在|的|和|很|太)$/
const FINAIS_INCOMPLETOS_JA = /(?:わたしも|私も|いっしょに|一緒に|は|が|を|に|で|の|と|へ|から)$/
const FINAIS_INCOMPLETOS_AR = /(?:في|من|على|عشان|مع|انا|أنا|عايز|عايزة|أريد|بحب|أحب)$/

const PALAVRAS_PT_ESTRANGEIRAS = new Set([
  'tirar', 'foto', 'fotos', 'fotografar', 'quero', 'queria', 'gosto', 'tambem', 'também', 'nao', 'não', 'voce',
  'você', 'comigo', 'juntos', 'mostrar', 'mostra', 'levar', 'lugar', 'local', 'ponto', 'noite', 'torre', 'tambor',
  'caminho', 'estacao', 'estação', 'obrigado', 'obrigada', 'desculpa', 'devagar', 'muito', 'bonito', 'bonita',
  'lindo', 'linda', 'cidade', 'minha', 'meu', 'essa', 'esse', 'aqui', 'ali', 'onde', 'como', 'porque', 'quanto',
  'custa', 'pagar', 'celular', 'comida', 'pimenta', 'agua', 'água', 'cha', 'chá', 'frio', 'quente', 'agora',
])

/**
 * Classifica o rascunho atual do jogador para adaptar o destaque do painel:
 * - `'vazio'` → destaca `ideias`
 * - `'parcial_misto'` → destaca `falta_palavra`
 * - `'pronto_alvo'` → destaca `naturalidade`
 */
export function classificarRascunho(rascunho: string, lang: string): ClassificacaoRascunho {
  const code = normalizarCodigoIdioma(lang)
  const limpo = (rascunho ?? '').trim()
  const fazer = (estado: EstadoRascunho, motivo: string): ClassificacaoRascunho => ({
    estado,
    destaque: DESTAQUE_POR_RASCUNHO[estado],
    rotuloDestaquePt: ROTULO_DESTAQUE_RASCUNHO[estado],
    motivo,
  })

  if (!limpo) return fazer('vazio', 'campo-vazio')
  if (/\[[^\]]*\]|_{2,}/.test(limpo)) return fazer('parcial_misto', 'lacuna-marcada')
  if (RE_INCOMPLETO_FIM.test(limpo)) return fazer('parcial_misto', 'reticencias-ou-frase-aberta')

  const det = detectarIdiomaOrigem(limpo, code)
  const ehAlvo = det.efetivo === code || (code === 'ar' && det.efetivo === 'arz') || (code === 'arz' && det.efetivo === 'ar')

  // Mistura de escrita não-latina + latina (ex.: "我也喜欢 tirar fotos", "我也喜欢 paizhao", "わたしも foto")
  if (!ehLatino(code)) {
    const temNativa = code === 'zh' ? RE_HAN.test(limpo) : code === 'ja' ? (RE_KANA.test(limpo) || RE_HAN.test(limpo)) : RE_ARABE.test(limpo)
    const temLat = RE_LATIM.test(limpo)
    if (temNativa && temLat) return fazer('parcial_misto', 'mistura-nativa-com-latim')
    if (!temNativa && !ehAlvo) return fazer('parcial_misto', 'rascunho-fora-do-idioma-alvo')

    const semPont = limpo.replace(/[。！？!?.,،؟\s]+$/g, '')
    const normCurta = code === 'zh' ? normalizarZh(semPont) : code === 'ja' ? normalizarJa(semPont) : normalizarAr(semPont)
    if (SAUDACOES_CURTAS_ALVO.has(semPont) || SAUDACOES_CURTAS_ALVO.has(normCurta)) {
      return fazer('pronto_alvo', 'expressao-curta-no-idioma-alvo')
    }
    if (code === 'zh') {
      if (FINAIS_INCOMPLETOS_ZH.test(semPont)) return fazer('parcial_misto', 'frase-zh-em-aberto')
      if (!temNativa) {
        // Pinyin puro: precisa de ao menos 2 sílabas/palavras para contar como frase pronta
        const toks = tokensLatinos(semPont)
        if (toks.length < 2) return fazer('parcial_misto', 'pinyin-curto-incompleto')
      } else if ([...semPont].length < 2) {
        return fazer('parcial_misto', 'caractere-solto')
      }
      return fazer('pronto_alvo', 'frase-pronta-em-zh')
    }
    if (code === 'ja') {
      if (FINAIS_INCOMPLETOS_JA.test(semPont) || [...semPont].length < 2) return fazer('parcial_misto', 'frase-ja-em-aberto')
      return fazer('pronto_alvo', 'frase-pronta-em-ja')
    }
    // ar / arz
    const palavras = grafiaAr(semPont).split(/\s+/).filter(Boolean)
    if (FINAIS_INCOMPLETOS_AR.test(semPont) || (temNativa && palavras.length < 2)) {
      return fazer('parcial_misto', 'frase-arabe-em-aberto')
    }
    return fazer('pronto_alvo', `frase-pronta-em-${code}`)
  }

  // Idiomas de escrita latina: de, fr, en
  const toks = tokensLatinos(limpo)
  if (!toks.length) return fazer('vazio', 'sem-palavras')
  if (toks.length === 1 && SAUDACOES_CURTAS_ALVO.has(toks[0])) {
    // Mas "foto" ou "cafe" sozinho não é saudação
    return fazer('pronto_alvo', 'saudacao-curta-no-idioma-alvo')
  }

  // Verifica se há palavras claramente portuguesas misturadas com o idioma-alvo
  const temPtEstrangeira = toks.some(t => {
    if (!PALAVRAS_PT_ESTRANGEIRAS.has(t)) return false
    // Em alemão "foto"/"fotos" é alemão válido!
    if (code === 'de' && (t === 'foto' || t === 'fotos')) return false
    return true
  })
  if (temPtEstrangeira || parecePortuguesBr(limpo, code) || !ehAlvo) {
    return fazer('parcial_misto', temPtEstrangeira ? 'mistura-com-portugues' : 'rascunho-fora-do-idioma-alvo')
  }

  const ultimo = toks[toks.length - 1]
  const bloqueados = FINAIS_INCOMPLETOS_LATIM[code]
  if (toks.length < 2 || bloqueados?.has(ultimo)) {
    return fazer('parcial_misto', 'frase-incompleta-no-idioma-alvo')
  }
  return fazer('pronto_alvo', `frase-pronta-em-${code}`)
}

// ───────────────────────── 4. Lacunas cirúrgicas ("Só me falta uma palavra") ─────────────────────────

export type TipoAlvoLacuna = 'selecao' | 'colchetes' | 'sublinhado' | 'misto' | 'pinyin_ou_romaji' | 'final'

export interface AlvoLacuna {
  inicio: number
  fim: number
  trechoBruto: string
  consulta: string
  tipo: TipoAlvoLacuna
  antes: string
  depois: string
}

export interface ResultadoInsercaoLacuna {
  texto: string
  cursor: number
  inserido: string
}

function escolherMaisProximo<T extends { inicio: number; fim: number }>(lista: T[], pos?: number): T {
  if (pos === undefined || lista.length <= 1) return lista[0]
  const contendo = lista.find(x => pos >= x.inicio && pos <= x.fim)
  if (contendo) return contendo
  return [...lista].sort((a, b) => Math.min(Math.abs(a.inicio - pos), Math.abs(a.fim - pos)) - Math.min(Math.abs(b.inicio - pos), Math.abs(b.fim - pos)))[0]
}

/**
 * Identifica o trecho exato do rascunho onde falta uma palavra/expressão:
 * 1) seleção explícita (`selInicio < selFim`),
 * 2) lacuna marcada com `[...]` (ex.: `"我也喜欢 [tirar fotos]"`),
 * 3) sublinhado (`___`),
 * 4) trecho misto (outro idioma) ou pinyin/romaji dentro de frase no idioma-alvo,
 * 5) ponto de inserção no final do rascunho.
 */
export function extrairAlvoLacuna(
  rascunho: string,
  selInicio?: number,
  selFim?: number,
  langAlvo?: string,
): AlvoLacuna | null {
  const texto = rascunho ?? ''
  if (!texto.trim()) return null

  const criar = (inicio: number, fim: number, tipo: TipoAlvoLacuna, consultaOverride?: string): AlvoLacuna => {
    const trechoBruto = texto.slice(inicio, fim)
    const consulta = (consultaOverride ?? trechoBruto.replace(/^\[|\]$/g, '').replace(/^_+|_+$/g, '')).trim()
    return { inicio, fim, trechoBruto, consulta, tipo, antes: texto.slice(0, inicio), depois: texto.slice(fim) }
  }

  // 1. Seleção explícita
  if (selInicio !== undefined && selFim !== undefined && selFim > selInicio) {
    const ini = Math.max(0, Math.min(selInicio, texto.length))
    const fim = Math.max(ini, Math.min(selFim, texto.length))
    if (texto.slice(ini, fim).trim()) return criar(ini, fim, 'selecao')
  }

  // 2. Colchetes [...]
  const colchetes: { inicio: number; fim: number }[] = []
  for (const m of texto.matchAll(/\[[^\]]*\]/g)) {
    if (m.index !== undefined) colchetes.push({ inicio: m.index, fim: m.index + m[0].length })
  }
  if (colchetes.length) {
    const c = escolherMaisProximo(colchetes, selInicio)
    return criar(c.inicio, c.fim, 'colchetes')
  }

  // 3. Sublinhado (___)
  const sublinhados: { inicio: number; fim: number }[] = []
  for (const m of texto.matchAll(/_{2,}/g)) {
    if (m.index !== undefined) sublinhados.push({ inicio: m.index, fim: m.index + m[0].length })
  }
  if (sublinhados.length) {
    const s = escolherMaisProximo(sublinhados, selInicio)
    return criar(s.inicio, s.fim, 'sublinhado', '')
  }

  // 4. Trecho misto (não-latino + latino) ou pinyin/romaji
  const temNaoLatim = RE_HAN.test(texto) || RE_KANA.test(texto) || RE_ARABE.test(texto)
  if (temNaoLatim && RE_LATIM.test(texto)) {
    const spans: { inicio: number; fim: number; bruto: string }[] = []
    for (const m of texto.matchAll(/[A-Za-zÀ-ÖØ-öø-ÿāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ][A-Za-zÀ-ÖØ-öø-ÿāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ0-9'’\-\s]*[A-Za-zÀ-ÖØ-öø-ÿāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ0-9]|[A-Za-zÀ-ÖØ-öø-ÿāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g)) {
      if (m.index === undefined) continue
      const bruto = m[0].trimEnd()
      if (bruto) spans.push({ inicio: m.index, fim: m.index + bruto.length, bruto })
    }
    if (spans.length) {
      const escolhido = escolherMaisProximo(spans, selInicio)
      const ehPinOuRom = parecePinyinTexto(escolhido.bruto).ok || pareceRomajiTexto(escolhido.bruto).ok || temTomPinyin(escolhido.bruto)
      return criar(escolhido.inicio, escolhido.fim, ehPinOuRom ? 'pinyin_ou_romaji' : 'misto')
    }
  }

  // 4b. Texto todo em alfabeto latino: detectar trecho em português dentro de frase no idioma-alvo (ou pinyin/romaji)
  const alvo = langAlvo ? normalizarCodigoIdioma(langAlvo) : ''
  const palavrasPos: { inicio: number; fim: number; w: string; norm: string }[] = []
  for (const m of texto.matchAll(/[A-Za-zÀ-ÖØ-öø-ÿāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ0-9'’-]+/g)) {
    if (m.index === undefined) continue
    palavrasPos.push({ inicio: m.index, fim: m.index + m[0].length, w: m[0], norm: semDiacriticos(m[0].toLowerCase()) })
  }

  if (palavrasPos.length) {
    const CONECTORES_PT_MEIO = new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'de', 'do', 'da', 'dos', 'das', 'no', 'na', 'nos', 'nas', 'para', 'pra', 'foto', 'fotos'])
    const ehPtPalavra = (w: string, norm: string, dentroDeBlocoPt: boolean) => {
      if (alvo === 'de' && (norm === 'foto' || norm === 'fotos')) {
        // Em alemão substantivo começa com maiúscula ("Fotos"); minúsculo dentro de trecho PT ("tirar fotos") é PT.
        return dentroDeBlocoPt && w[0] === w[0].toLowerCase()
      }
      if (dentroDeBlocoPt && CONECTORES_PT_MEIO.has(norm)) return true
      if (/[ãõç]/.test(w.toLowerCase()) && alvo !== 'fr') return true
      return PALAVRAS_PT_ESTRANGEIRAS.has(norm)
    }
    // Se tem mistura de palavras no idioma-alvo (ou pinyin) + palavras em português, pega o bloco em português
    const blocosPt: { inicio: number; fim: number }[] = []
    let curIni = -1, curFim = -1
    for (const p of palavrasPos) {
      if (ehPtPalavra(p.w, p.norm, curIni >= 0)) {
        if (curIni < 0) curIni = p.inicio
        curFim = p.fim
      } else if (curIni >= 0) {
        blocosPt.push({ inicio: curIni, fim: curFim })
        curIni = -1
      }
    }
    if (curIni >= 0) blocosPt.push({ inicio: curIni, fim: curFim })

    const temNaoPt = palavrasPos.some(p => !ehPtPalavra(p.w, p.norm, false))
    if (blocosPt.length && temNaoPt) {
      const b = escolherMaisProximo(blocosPt, selInicio)
      return criar(b.inicio, b.fim, 'misto')
    }

    // Se o idioma-alvo é não-latino (ex.: zh/ja) e o jogador escreveu pinyin/romaji solto (ex.: "paizhao" ou "wo ye xihuan paizhao")
    if (alvo && !ehLatino(alvo) && (parecePinyinTexto(texto).ok || pareceRomajiTexto(texto).ok || temTomPinyin(texto))) {
      if (selInicio !== undefined) {
        const naPos = palavrasPos.find(p => selInicio >= p.inicio && selInicio <= p.fim)
        if (naPos) return criar(naPos.inicio, naPos.fim, 'pinyin_ou_romaji')
      }
      const ultima = palavrasPos[palavrasPos.length - 1]
      return criar(ultima.inicio, ultima.fim, 'pinyin_ou_romaji')
    }
  }

  // 5. Reticências no fim ("我们一起…" / "Ich möchte...")
  const ret = texto.match(/(?:…|\.{2,})\s*$/)
  if (ret && ret.index !== undefined) {
    return criar(ret.index, texto.length, 'final', '')
  }

  // 6. Sem marcador explícito: devolve ponto de inserção no final (ou na posição do cursor se informada)
  const pos = selInicio !== undefined ? Math.max(0, Math.min(selInicio, texto.length)) : texto.length
  return criar(pos, pos, 'final', '')
}

/**
 * Substitui **apenas** o trecho do alvo pela inserção sugerida, preservando o restante do rascunho
 * e devolvendo `{ texto, cursor }` exato para reposicionar o cursor logo após o trecho inserido.
 */
export function inserirNaLacuna(
  rascunho: string,
  alvo: Pick<AlvoLacuna, 'inicio' | 'fim'>,
  insercao: string,
): ResultadoInsercaoLacuna {
  const textoBase = rascunho ?? ''
  const ini = Math.max(0, Math.min(alvo.inicio, textoBase.length))
  const fim = Math.max(ini, Math.min(alvo.fim, textoBase.length))
  const limpa = insercao.trim()
  const antes = textoBase.slice(0, ini)
  const depois = textoBase.slice(fim)

  // Inserção de largura zero (append no meio/fim): adiciona 1 espaço entre letras não-CJK se colarem
  let prefixo = ''
  if (ini === fim && antes.length > 0 && limpa.length > 0) {
    const ult = antes[antes.length - 1]
    const pri = limpa[0]
    const colamLetras = /\p{L}/u.test(ult) && /\p{L}/u.test(pri)
    const cjk = /[\u3040-\u9FFF]/.test(ult) || /[\u3040-\u9FFF]/.test(pri)
    if (colamLetras && !cjk) prefixo = ' '
  }

  const texto = `${antes}${prefixo}${limpa}${depois}`
  const cursor = antes.length + prefixo.length + limpa.length
  return { texto, cursor, inserido: limpa }
}

// ───────────────────────── 5. Base multilíngue determinística (7 idiomas) ─────────────────────────

type MapaIdiomas<T> = Record<IdiomaSuportado, T>

interface TermoLacuna {
  id: string
  /** Palavras/expressões em PT, EN, ES ou pinyin/romaji que disparam este termo. */
  chaves: string[]
  notaPt: string
  formas: MapaIdiomas<Fala>
}

const GLOSSARIO_LACUNAS: readonly TermoLacuna[] = [
  {
    id: 'tirar_fotos',
    chaves: ['tirar fotos', 'tirar foto', 'fotografar', 'bater foto', 'paizhao', 'take photos', 'take pictures', 'sacar fotos', 'tomar fotos', 'shashin o toru'],
    notaPt: 'Verbo/expressão natural para "tirar fotos".',
    formas: {
      zh: { orig: '拍照', rom: 'pāizhào', pt: 'tirar fotos' },
      ja: { orig: '写真を撮る', rom: 'shashin o toru', pt: 'tirar fotos' },
      de: { orig: 'fotografieren', rom: '', pt: 'fotografar / tirar fotos' },
      fr: { orig: 'prendre des photos', rom: '', pt: 'tirar fotos' },
      arz: { orig: 'أصوّر', rom: 'aṣawwar', pt: 'tirar fotos' },
      ar: { orig: 'التقاط الصور', rom: 'iltiqāṭ aṣ-ṣuwar', pt: 'tirar fotos' },
      en: { orig: 'taking photos', rom: '', pt: 'tirar fotos' },
    },
  },
  {
    id: 'foto',
    chaves: ['foto', 'fotos', 'fotografia', 'zhaopian', 'shashin', 'photo', 'picture', 'sura'],
    notaPt: 'Substantivo para "foto".',
    formas: {
      zh: { orig: '照片', rom: 'zhàopiàn', pt: 'foto' },
      ja: { orig: '写真', rom: 'shashin', pt: 'foto' },
      de: { orig: 'Fotos', rom: '', pt: 'fotos' },
      fr: { orig: 'photo', rom: '', pt: 'foto' },
      arz: { orig: 'صورة', rom: 'ṣūra', pt: 'foto' },
      ar: { orig: 'صورة', rom: 'ṣūra', pt: 'foto' },
      en: { orig: 'photo', rom: '', pt: 'foto' },
    },
  },
  {
    id: 'torre_do_tambor',
    chaves: ['torre do tambor', 'torre', 'gulou', 'drum tower'],
    notaPt: 'Nome da Torre do Tambor de Xi’an.',
    formas: {
      zh: { orig: '鼓楼', rom: 'Gǔlóu', pt: 'Torre do Tambor' },
      ja: { orig: '鼓楼', rom: 'Korō', pt: 'Torre do Tambor' },
      de: { orig: 'der Trommelturm', rom: '', pt: 'a Torre do Tambor' },
      fr: { orig: 'la Tour du Tambour', rom: '', pt: 'a Torre do Tambour' },
      arz: { orig: 'برج الطبل', rom: 'burg eṭ-ṭabl', pt: 'Torre do Tambor' },
      ar: { orig: 'برج الطبل', rom: 'burj aṭ-ṭabl', pt: 'Torre do Tambor' },
      en: { orig: 'the Drum Tower', rom: '', pt: 'a Torre do Tambor' },
    },
  },
  {
    id: 'a_noite',
    chaves: ['à noite', 'a noite', 'noite', 'wanshang', 'yoru', 'at night', 'por la noche', 'belleil'],
    notaPt: 'Expressão de tempo: à noite.',
    formas: {
      zh: { orig: '晚上', rom: 'wǎnshang', pt: 'à noite' },
      ja: { orig: '夜に', rom: 'yoru ni', pt: 'à noite' },
      de: { orig: 'nachts', rom: '', pt: 'à noite' },
      fr: { orig: 'la nuit', rom: '', pt: 'à noite' },
      arz: { orig: 'بالليل', rom: 'bel-lēl', pt: 'à noite' },
      ar: { orig: 'في الليل', rom: 'fī l-layl', pt: 'à noite' },
      en: { orig: 'at night', rom: '', pt: 'à noite' },
    },
  },
  {
    id: 'lugar',
    chaves: ['lugar', 'local', 'ponto', 'ponto da foto', 'difang', 'basho', 'spot', 'place', 'makan'],
    notaPt: 'Substantivo para "lugar / ponto".',
    formas: {
      zh: { orig: '地方', rom: 'dìfang', pt: 'lugar' },
      ja: { orig: '場所', rom: 'basho', pt: 'lugar' },
      de: { orig: 'Ort', rom: '', pt: 'lugar' },
      fr: { orig: 'endroit', rom: '', pt: 'lugar' },
      arz: { orig: 'مكان', rom: 'makān', pt: 'lugar' },
      ar: { orig: 'مكان', rom: 'makān', pt: 'lugar' },
      en: { orig: 'spot', rom: '', pt: 'ponto / lugar' },
    },
  },
  {
    id: 'mostrar',
    chaves: ['mostrar', 'mostra', 'levar', 'indicar', 'dai wo qu', 'misete', 'show', 'zeigen', 'montrer', 'warrini'],
    notaPt: 'Verbo para mostrar ou levar até o lugar.',
    formas: {
      zh: { orig: '带我去', rom: 'dài wǒ qù', pt: 'me levar até' },
      ja: { orig: '見せて', rom: 'misete', pt: 'mostrar' },
      de: { orig: 'zeigen', rom: '', pt: 'mostrar' },
      fr: { orig: 'montrer', rom: '', pt: 'mostrar' },
      arz: { orig: 'ورّيني', rom: 'warrīni', pt: 'me mostra' },
      ar: { orig: 'تريني', rom: 'turīnī', pt: 'me mostrar' },
      en: { orig: 'show me', rom: '', pt: 'me mostrar' },
    },
  },
  {
    id: 'juntos',
    chaves: ['juntos', 'junto', 'comigo', 'yiqi', 'issho', 'together', 'zusammen', 'ensemble', 'sawa'],
    notaPt: 'Advérbio para propor fazer algo juntos.',
    formas: {
      zh: { orig: '一起', rom: 'yìqǐ', pt: 'juntos' },
      ja: { orig: '一緒に', rom: 'issho ni', pt: 'juntos' },
      de: { orig: 'zusammen', rom: '', pt: 'juntos' },
      fr: { orig: 'ensemble', rom: '', pt: 'juntos' },
      arz: { orig: 'سوا', rom: 'sawa', pt: 'juntos' },
      ar: { orig: 'معاً', rom: 'maʿan', pt: 'juntos' },
      en: { orig: 'together', rom: '', pt: 'juntos' },
    },
  },
  {
    id: 'bonito',
    chaves: ['bonito', 'bonita', 'lindo', 'linda', 'haokan', 'piaoliang', 'kirei', 'beautiful', 'schön', 'joli'],
    notaPt: 'Adjetivo natural para elogiar foto, vista ou lugar.',
    formas: {
      zh: { orig: '好看', rom: 'hǎokàn', pt: 'bonito / legal de ver' },
      ja: { orig: 'きれい', rom: 'kirei', pt: 'bonito' },
      de: { orig: 'schön', rom: '', pt: 'bonito' },
      fr: { orig: 'magnifique', rom: '', pt: 'lindo' },
      arz: { orig: 'حلوة أوي', rom: 'ḥelwa awi', pt: 'muito bonita' },
      ar: { orig: 'جميلة جداً', rom: 'jamīla jiddan', pt: 'muito bonita' },
      en: { orig: 'beautiful', rom: '', pt: 'bonito' },
    },
  },
  {
    id: 'estacao',
    chaves: ['estação', 'estacao', 'metrô', 'metro', 'trem', 'huochezhan', 'ditie', 'eki', 'station', 'bahnhof', 'gare', 'mahatta'],
    notaPt: 'Substantivo para estação de trem/metrô.',
    formas: {
      zh: { orig: '火车站', rom: 'huǒchēzhàn', pt: 'estação de trem' },
      ja: { orig: '駅', rom: 'eki', pt: 'estação' },
      de: { orig: 'Bahnhof', rom: '', pt: 'estação' },
      fr: { orig: 'gare', rom: '', pt: 'estação' },
      arz: { orig: 'المحطة', rom: 'el-maḥaṭṭa', pt: 'a estação' },
      ar: { orig: 'المحطة', rom: 'al-maḥaṭṭa', pt: 'a estação' },
      en: { orig: 'station', rom: '', pt: 'estação' },
    },
  },
  {
    id: 'cidade',
    chaves: ['cidade', 'minha cidade', 'chengshi', 'machi', 'city', 'stadt', 'ville', 'madina'],
    notaPt: 'Substantivo para falar da sua cidade.',
    formas: {
      zh: { orig: '城市', rom: 'chéngshì', pt: 'cidade' },
      ja: { orig: '町', rom: 'machi', pt: 'cidade' },
      de: { orig: 'Stadt', rom: '', pt: 'cidade' },
      fr: { orig: 'ville', rom: '', pt: 'cidade' },
      arz: { orig: 'مدينتي', rom: 'madīnti', pt: 'minha cidade' },
      ar: { orig: 'مدينتي', rom: 'madīnatī', pt: 'minha cidade' },
      en: { orig: 'city', rom: '', pt: 'cidade' },
    },
  },
  {
    id: 'porque',
    chaves: ['por que', 'porque', 'motivo', 'weishenme', 'doushite', 'why', 'warum', 'pourquoi', 'leh'],
    notaPt: 'Palavra interrogativa para perguntar o motivo.',
    formas: {
      zh: { orig: '为什么', rom: 'wèishénme', pt: 'por quê' },
      ja: { orig: 'どうして', rom: 'dōshite', pt: 'por quê' },
      de: { orig: 'warum', rom: '', pt: 'por quê' },
      fr: { orig: 'pourquoi', rom: '', pt: 'por quê' },
      arz: { orig: 'ليه', rom: 'lēh', pt: 'por quê' },
      ar: { orig: 'لماذا', rom: 'limādhā', pt: 'por quê' },
      en: { orig: 'why', rom: '', pt: 'por quê' },
    },
  },
  {
    id: 'onde',
    chaves: ['onde', 'onde fica', 'zainar', 'nar', 'doko', 'where', 'wo', 'ou', 'fein'],
    notaPt: 'Palavra interrogativa para perguntar localização.',
    formas: {
      zh: { orig: '在哪儿', rom: 'zài nǎr', pt: 'onde fica' },
      ja: { orig: 'どこ', rom: 'doko', pt: 'onde' },
      de: { orig: 'wo', rom: '', pt: 'onde' },
      fr: { orig: 'où', rom: '', pt: 'onde' },
      arz: { orig: 'فين', rom: 'fēn', pt: 'onde' },
      ar: { orig: 'أين', rom: 'ayna', pt: 'onde' },
      en: { orig: 'where', rom: '', pt: 'onde' },
    },
  },
  {
    id: 'celular',
    chaves: ['celular', 'telefone', 'qr', 'qr code', 'pagar com celular', 'shouji', 'saoma', 'phone'],
    notaPt: 'Palavra útil para falar do celular.',
    formas: {
      zh: { orig: '手机', rom: 'shǒujī', pt: 'celular' },
      ja: { orig: 'スマホ', rom: 'sumaho', pt: 'celular' },
      de: { orig: 'Handy', rom: '', pt: 'celular' },
      fr: { orig: 'téléphone', rom: '', pt: 'celular' },
      arz: { orig: 'موبايل', rom: 'mobāyil', pt: 'celular' },
      ar: { orig: 'هاتف', rom: 'hātif', pt: 'telefone' },
      en: { orig: 'phone', rom: '', pt: 'celular' },
    },
  },
  {
    id: 'sem_pimenta',
    chaves: ['sem pimenta', 'nao picante', 'pimenta', 'bu yao la', 'lazi', 'spicy'],
    notaPt: 'Útil para pedir comida sem pimenta.',
    formas: {
      zh: { orig: '不要辣的', rom: 'bú yào là de', pt: 'sem pimenta' },
      ja: { orig: '辛くないの', rom: 'karakunai no', pt: 'sem pimenta' },
      de: { orig: 'nicht scharf', rom: '', pt: 'sem pimenta' },
      fr: { orig: 'pas épicé', rom: '', pt: 'sem pimenta' },
      arz: { orig: 'من غير شطة', rom: 'min ghēr shaṭṭa', pt: 'sem pimenta' },
      ar: { orig: 'بدون حار', rom: 'bidūn ḥārr', pt: 'sem pimenta' },
      en: { orig: 'not spicy', rom: '', pt: 'sem pimenta' },
    },
  },
  {
    id: 'cha',
    chaves: ['chá', 'cha', 'chá quente', 'cha quente', 'recha', 'ocha', 'tea', 'tee', 'the', 'shay'],
    notaPt: 'Bebida comum na cena.',
    formas: {
      zh: { orig: '热茶', rom: 'rèchá', pt: 'chá quente' },
      ja: { orig: 'お茶', rom: 'ocha', pt: 'chá' },
      de: { orig: 'Tee', rom: '', pt: 'chá' },
      fr: { orig: 'thé', rom: '', pt: 'chá' },
      arz: { orig: 'شاي', rom: 'shāy', pt: 'chá' },
      ar: { orig: 'شاي', rom: 'shāy', pt: 'chá' },
      en: { orig: 'tea', rom: '', pt: 'chá' },
    },
  },
  {
    id: 'cafe',
    chaves: ['café', 'cafe', 'coffee', 'kaffee', 'qahwa', 'ahwa', 'kafei'],
    notaPt: 'Bebida para pedir numa cafeteria ou balcão.',
    formas: {
      zh: { orig: '咖啡', rom: 'kāfēi', pt: 'café' },
      ja: { orig: 'コーヒー', rom: 'kōhī', pt: 'café' },
      de: { orig: 'Kaffee', rom: '', pt: 'café' },
      fr: { orig: 'café', rom: '', pt: 'café' },
      arz: { orig: 'قهوة', rom: 'ahwa', pt: 'café' },
      ar: { orig: 'قهوة', rom: 'qahwa', pt: 'café' },
      en: { orig: 'coffee', rom: '', pt: 'café' },
    },
  },
  {
    id: 'devagar',
    chaves: ['devagar', 'mais devagar', 'repetir', 'manman', 'yukkuri', 'slowly', 'langsamer', 'lentement'],
    notaPt: 'Para pedir ao morador que fale mais devagar.',
    formas: {
      zh: { orig: '慢一点儿', rom: 'màn yìdiǎnr', pt: 'mais devagar' },
      ja: { orig: 'ゆっくり', rom: 'yukkuri', pt: 'devagar' },
      de: { orig: 'langsamer', rom: '', pt: 'mais devagar' },
      fr: { orig: 'plus lentement', rom: '', pt: 'mais devagar' },
      arz: { orig: 'شوية شوية', rom: 'shwayya shwayya', pt: 'devagar' },
      ar: { orig: 'ببطء أكثر', rom: 'bi-buṭʾ akthar', pt: 'mais devagar' },
      en: { orig: 'more slowly', rom: '', pt: 'mais devagar' },
    },
  },
  {
    id: 'luzes',
    chaves: ['luz', 'luzes', 'aceso', 'acesa', 'iluminado', 'iluminada', 'deng', 'lights'],
    notaPt: 'Para comentar a iluminação à noite.',
    formas: {
      zh: { orig: '灯光', rom: 'dēngguāng', pt: 'as luzes' },
      ja: { orig: '明かり', rom: 'akari', pt: 'as luzes' },
      de: { orig: 'Lichter', rom: '', pt: 'as luzes' },
      fr: { orig: 'lumières', rom: '', pt: 'as luzes' },
      arz: { orig: 'النور', rom: 'en-nūr', pt: 'a luz' },
      ar: { orig: 'الأضواء', rom: 'al-aḍwāʾ', pt: 'as luzes' },
      en: { orig: 'lights', rom: '', pt: 'as luzes' },
    },
  },
]

interface IntencaoLocal {
  id: string
  /** Palavras-chave (sem acento, minúsculas) que casam esta intenção. */
  chaves: string[]
  /** Exige pelo menos `minHits` palavras-chave (padrão 2) ou uma frase-chave exata. */
  frases?: string[]
  minHits?: number
  /** Dica de construção para "Me dá só o começo". */
  dicaPt: string
  porIdioma: MapaIdiomas<{
    normal: Fala
    simples: Fala
    comeco: Fala
    pistaExtra: Fala
    /** Frase inteira coerente com `comeco`/`pistaExtra` quando a abertura usa outra estrutura (ex.: "我们一起…"). */
    fraseComecoA1?: Fala
    fraseComecoA2?: Fala
    tons: Record<TomResposta, Fala>
  }>
}

const INTENCOES_LOCAIS: readonly IntencaoLocal[] = [
  {
    id: 'gostar_foto_noite_torre',
    chaves: ['foto', 'fotos', 'fotografar', 'noite', 'torre', 'tambor', 'gulou', 'gosto', 'tambem', 'night', 'tower'],
    frases: ['torre do tambor a noite', 'fotos da torre do tambor', 'fotografar a torre', 'drum tower at night'],
    minHits: 3,
    dicaPt: 'Comece dizendo que também gosta (ou quer), depois o horário (à noite) e a ação de fotografar a Torre.',
    porIdioma: {
      zh: {
        normal: { orig: '我也喜欢晚上拍鼓楼的照片。', rom: 'Wǒ yě xǐhuan wǎnshang pāi Gǔlóu de zhàopiàn.', pt: 'Eu também gosto de tirar fotos da Torre do Tambor à noite.' },
        simples: { orig: '我也喜欢晚上拍鼓楼。', rom: 'Wǒ yě xǐhuan wǎnshang pāi Gǔlóu.', pt: 'Eu também gosto de fotografar a Torre do Tambor à noite.' },
        comeco: { orig: '我也喜欢…', rom: 'Wǒ yě xǐhuan…', pt: 'Eu também gosto de…' },
        pistaExtra: { orig: '我也喜欢晚上…', rom: 'Wǒ yě xǐhuan wǎnshang…', pt: 'Eu também gosto, à noite, de…' },
        tons: {
          casual: { orig: '我也超喜欢晚上拍鼓楼！', rom: 'Wǒ yě chāo xǐhuan wǎnshang pāi Gǔlóu!', pt: 'Eu também adoro fotografar a Torre do Tambor à noite!' },
          educado: { orig: '我也很喜欢晚上拍鼓楼的照片。', rom: 'Wǒ yě hěn xǐhuan wǎnshang pāi Gǔlóu de zhàopiàn.', pt: 'Eu também gosto muito de tirar fotos da Torre do Tambor à noite.' },
          direto: { orig: '我也喜欢晚上拍鼓楼。', rom: 'Wǒ yě xǐhuan wǎnshang pāi Gǔlóu.', pt: 'Também gosto de fotografar a Torre do Tambor à noite.' },
        },
      },
      ja: {
        normal: { orig: 'わたしも夜に鼓楼の写真を撮るのが好きです。', rom: 'Watashi mo yoru ni Korō no shashin o toru no ga suki desu.', pt: 'Eu também gosto de tirar fotos da Torre do Tambor à noite.' },
        simples: { orig: 'わたしも夜に写真を撮るのが好きです。', rom: 'Watashi mo yoru ni shashin o toru no ga suki desu.', pt: 'Eu também gosto de tirar fotos à noite.' },
        comeco: { orig: 'わたしも…', rom: 'Watashi mo…', pt: 'Eu também…' },
        pistaExtra: { orig: 'わたしも夜に写真を…', rom: 'Watashi mo yoru ni shashin o…', pt: 'Eu também, à noite, fotos…' },
        tons: {
          casual: { orig: 'わたしも夜に写真撮るの好き！', rom: 'Watashi mo yoru ni shashin toru no suki!', pt: 'Eu também gosto de tirar foto à noite!' },
          educado: { orig: 'わたしも夜に鼓楼の写真を撮るのが好きです。', rom: 'Watashi mo yoru ni Korō no shashin o toru no ga suki desu.', pt: 'Eu também gosto de tirar fotos da Torre do Tambor à noite.' },
          direto: { orig: '夜に写真を撮るのが好きです。', rom: 'Yoru ni shashin o toru no ga suki desu.', pt: 'Gosto de tirar fotos à noite.' },
        },
      },
      de: {
        normal: { orig: 'Ich fotografiere den Trommelturm nachts auch sehr gern.', rom: '', pt: 'Eu também gosto muito de fotografar a Torre do Tambor à noite.' },
        simples: { orig: 'Ich mache nachts auch gern Fotos vom Turm.', rom: '', pt: 'Eu também gosto de tirar fotos da torre à noite.' },
        comeco: { orig: 'Ich mache nachts auch…', rom: '', pt: 'Eu também, à noite…' },
        pistaExtra: { orig: 'Ich mache nachts auch gern Fotos von…', rom: '', pt: 'Eu também gosto de tirar fotos à noite de…' },
        tons: {
          casual: { orig: 'Ich mach nachts auch total gern Fotos vom Turm!', rom: '', pt: 'Eu também adoro tirar fotos da torre à noite!' },
          educado: { orig: 'Ich fotografiere den Trommelturm nachts ebenfalls sehr gern.', rom: '', pt: 'Eu também gosto muito de fotografar a Torre do Tambor à noite.' },
          direto: { orig: 'Ich fotografiere nachts auch gern den Turm.', rom: '', pt: 'Também gosto de fotografar a torre à noite.' },
        },
      },
      fr: {
        normal: { orig: 'Moi aussi, j’aime beaucoup prendre la Tour du Tambour en photo la nuit.', rom: '', pt: 'Eu também gosto muito de fotografar a Torre do Tambor à noite.' },
        simples: { orig: 'Moi aussi, j’aime prendre des photos la nuit.', rom: '', pt: 'Eu também gosto de tirar fotos à noite.' },
        comeco: { orig: 'Moi aussi, j’aime…', rom: '', pt: 'Eu também gosto de…' },
        pistaExtra: { orig: 'Moi aussi, j’aime prendre des photos de…', rom: '', pt: 'Eu também gosto de tirar fotos de…' },
        tons: {
          casual: { orig: 'Moi aussi j’adore prendre la tour en photo la nuit !', rom: '', pt: 'Eu também adoro fotografar a torre à noite!' },
          educado: { orig: 'J’aime également beaucoup photographier la Tour du Tambour la nuit.', rom: '', pt: 'Eu também gosto muito de fotografar a Torre do Tambor à noite.' },
          direto: { orig: 'J’aime aussi prendre la tour en photo la nuit.', rom: '', pt: 'Também gosto de fotografar a torre à noite.' },
        },
      },
      arz: {
        normal: { orig: 'أنا كمان بحب أصوّر برج الطبل بالليل.', rom: 'Ana kamān baḥebb aṣawwar burg eṭ-ṭabl bel-lēl.', pt: 'Eu também gosto de fotografar a Torre do Tambor à noite.' },
        simples: { orig: 'أنا كمان بحب أصوّر بالليل.', rom: 'Ana kamān baḥebb aṣawwar bel-lēl.', pt: 'Eu também gosto de tirar fotos à noite.' },
        comeco: { orig: 'أنا كمان بحب…', rom: 'Ana kamān baḥebb…', pt: 'Eu também gosto de…' },
        pistaExtra: { orig: 'أنا كمان بحب أصوّر … بالليل.', rom: 'Ana kamān baḥebb aṣawwar … bel-lēl.', pt: 'Eu também gosto de fotografar … à noite.' },
        tons: {
          casual: { orig: 'أنا كمان بحب أوي أصوّر البرج بالليل!', rom: 'Ana kamān baḥebb awi aṣawwar el-burg bel-lēl!', pt: 'Eu também amo fotografar a torre à noite!' },
          educado: { orig: 'أنا أيضاً بحب أصوّر برج الطبل بالليل.', rom: 'Ana ayḍan baḥebb aṣawwar burg eṭ-ṭabl bel-lēl.', pt: 'Eu também gosto de fotografar a Torre do Tambor à noite.' },
          direto: { orig: 'بحب أصوّر البرج بالليل.', rom: 'Baḥebb aṣawwar el-burg bel-lēl.', pt: 'Gosto de fotografar a torre à noite.' },
        },
      },
      ar: {
        normal: { orig: 'أنا أيضاً أحب تصوير برج الطبل في الليل.', rom: 'Anā ayḍan uḥibbu taṣwīra burji ṭ-ṭabli fī l-layl.', pt: 'Eu também gosto de fotografar a Torre do Tambor à noite.' },
        simples: { orig: 'أنا أيضاً أحب التصوير في الليل.', rom: 'Anā ayḍan uḥibbu t-taṣwīra fī l-layl.', pt: 'Eu também gosto de fotografar à noite.' },
        comeco: { orig: 'أنا أيضاً أحب…', rom: 'Anā ayḍan uḥibbu…', pt: 'Eu também gosto de…' },
        pistaExtra: { orig: 'أنا أيضاً أحب تصوير … في الليل.', rom: 'Anā ayḍan uḥibbu taṣwīra … fī l-layl.', pt: 'Eu também gosto de fotografar … à noite.' },
        tons: {
          casual: { orig: 'أحب تصوير البرج ليلاً أيضاً!', rom: 'Uḥibbu taṣwīra l-burji laylan ayḍan!', pt: 'Gosto de fotografar a torre à noite também!' },
          educado: { orig: 'أنا أيضاً أحب تصوير برج الطبل في الليل.', rom: 'Anā ayḍan uḥibbu taṣwīra burji ṭ-ṭabli fī l-layl.', pt: 'Eu também gosto de fotografar a Torre do Tambor à noite.' },
          direto: { orig: 'أحب التصوير ليلاً.', rom: 'Uḥibbu t-taṣwīra laylan.', pt: 'Gosto de fotografar à noite.' },
        },
      },
      en: {
        normal: { orig: 'I also love taking photos of the Drum Tower at night.', rom: '', pt: 'Eu também gosto muito de tirar fotos da Torre do Tambor à noite.' },
        simples: { orig: 'I also like taking photos at night.', rom: '', pt: 'Eu também gosto de tirar fotos à noite.' },
        comeco: { orig: 'I also like…', rom: '', pt: 'Eu também gosto de…' },
        pistaExtra: { orig: 'I also like taking photos of … at night.', rom: '', pt: 'Eu também gosto de tirar fotos de … à noite.' },
        tons: {
          casual: { orig: 'I love taking night photos of the tower too!', rom: '', pt: 'Eu também adoro tirar fotos da torre à noite!' },
          educado: { orig: 'I really enjoy taking photos of the Drum Tower at night as well.', rom: '', pt: 'Eu também aprecio muito fotografar a Torre do Tambor à noite.' },
          direto: { orig: 'I like taking photos of the Drum Tower at night too.', rom: '', pt: 'Também gosto de fotografar a Torre do Tambor à noite.' },
        },
      },
    },
  },
  {
    id: 'gostar_tirar_fotos',
    chaves: ['gosto', 'gostar', 'tambem', 'tirar', 'foto', 'fotos', 'fotografar', 'like', 'love', 'taking', 'photos', 'sacar'],
    frases: ['tambem gosto de tirar fotos', 'gosto de tirar fotos', 'gosto de fotografar', 'like taking photos', 'me gusta sacar fotos'],
    minHits: 2,
    dicaPt: 'Use a estrutura "Eu também gosto de…" e complete com a ação de tirar fotos.',
    porIdioma: {
      zh: {
        normal: { orig: '我也喜欢拍照。', rom: 'Wǒ yě xǐhuan pāizhào.', pt: 'Eu também gosto de tirar fotos.' },
        simples: { orig: '我也喜欢拍照。', rom: 'Wǒ yě xǐhuan pāizhào.', pt: 'Eu também gosto de tirar fotos.' },
        comeco: { orig: '我也喜欢…', rom: 'Wǒ yě xǐhuan…', pt: 'Eu também gosto de…' },
        pistaExtra: { orig: '我也喜欢拍…', rom: 'Wǒ yě xǐhuan pāi…', pt: 'Eu também gosto de fotografar…' },
        tons: {
          casual: { orig: '我也超爱拍照！', rom: 'Wǒ yě chāo ài pāizhào!', pt: 'Eu também amo tirar fotos!' },
          educado: { orig: '我也很喜欢拍照。', rom: 'Wǒ yě hěn xǐhuan pāizhào.', pt: 'Eu também gosto muito de tirar fotos.' },
          direto: { orig: '我也喜欢拍照。', rom: 'Wǒ yě xǐhuan pāizhào.', pt: 'Eu também gosto de tirar fotos.' },
        },
      },
      ja: {
        normal: { orig: 'わたしも写真を撮るのが好きです。', rom: 'Watashi mo shashin o toru no ga suki desu.', pt: 'Eu também gosto de tirar fotos.' },
        simples: { orig: 'わたしも写真が好きです。', rom: 'Watashi mo shashin ga suki desu.', pt: 'Eu também gosto de fotografia.' },
        comeco: { orig: 'わたしも…', rom: 'Watashi mo…', pt: 'Eu também…' },
        pistaExtra: { orig: 'わたしも写真を…のが好きです。', rom: 'Watashi mo shashin o … no ga suki desu.', pt: 'Eu também gosto de … fotos.' },
        tons: {
          casual: { orig: 'わたしも写真撮るの好き！', rom: 'Watashi mo shashin toru no suki!', pt: 'Eu também gosto de tirar foto!' },
          educado: { orig: 'わたしも写真を撮るのが好きです。', rom: 'Watashi mo shashin o toru no ga suki desu.', pt: 'Eu também gosto de tirar fotos.' },
          direto: { orig: '写真が好きです。', rom: 'Shashin ga suki desu.', pt: 'Gosto de fotos.' },
        },
      },
      de: {
        normal: { orig: 'Ich mache auch sehr gern Fotos.', rom: '', pt: 'Eu também gosto muito de tirar fotos.' },
        simples: { orig: 'Ich fotografiere auch gern.', rom: '', pt: 'Eu também gosto de fotografar.' },
        comeco: { orig: 'Ich mache auch…', rom: '', pt: 'Eu também faço…' },
        pistaExtra: { orig: 'Ich mache auch gern…', rom: '', pt: 'Eu também gosto de…' },
        tons: {
          casual: { orig: 'Ich mach auch total gern Fotos!', rom: '', pt: 'Eu também adoro tirar fotos!' },
          educado: { orig: 'Ich fotografiere ebenfalls sehr gern.', rom: '', pt: 'Eu também gosto muito de fotografar.' },
          direto: { orig: 'Ich fotografiere auch gern.', rom: '', pt: 'Também gosto de fotografar.' },
        },
      },
      fr: {
        normal: { orig: 'Moi aussi, j’aime beaucoup prendre des photos.', rom: '', pt: 'Eu também gosto muito de tirar fotos.' },
        simples: { orig: 'Moi aussi, j’aime prendre des photos.', rom: '', pt: 'Eu também gosto de tirar fotos.' },
        comeco: { orig: 'Moi aussi, j’aime…', rom: '', pt: 'Eu também gosto de…' },
        pistaExtra: { orig: 'Moi aussi, j’aime prendre…', rom: '', pt: 'Eu também gosto de tirar…' },
        tons: {
          casual: { orig: 'Moi aussi j’adore prendre des photos !', rom: '', pt: 'Eu também adoro tirar fotos!' },
          educado: { orig: 'J’aime également beaucoup prendre des photos.', rom: '', pt: 'Eu também gosto muito de tirar fotos.' },
          direto: { orig: 'J’aime aussi prendre des photos.', rom: '', pt: 'Também gosto de tirar fotos.' },
        },
      },
      arz: {
        normal: { orig: 'أنا كمان بحب أصوّر.', rom: 'Ana kamān baḥebb aṣawwar.', pt: 'Eu também gosto de tirar fotos.' },
        simples: { orig: 'أنا كمان بحب التصوير.', rom: 'Ana kamān baḥebb et-taṣwīr.', pt: 'Eu também gosto de fotografia.' },
        comeco: { orig: 'أنا كمان بحب…', rom: 'Ana kamān baḥebb…', pt: 'Eu também gosto de…' },
        pistaExtra: { orig: 'أنا كمان بحب أ…', rom: 'Ana kamān baḥebb a…', pt: 'Eu também gosto de…' },
        tons: {
          casual: { orig: 'أنا كمان بحب التصوير أوي!', rom: 'Ana kamān baḥebb et-taṣwīr awi!', pt: 'Eu também amo fotografia!' },
          educado: { orig: 'أنا أيضاً بحب أصوّر صور.', rom: 'Ana ayḍan baḥebb aṣawwar ṣuwar.', pt: 'Eu também gosto de tirar fotos.' },
          direto: { orig: 'بحب أصوّر.', rom: 'Baḥebb aṣawwar.', pt: 'Gosto de fotografar.' },
        },
      },
      ar: {
        normal: { orig: 'أنا أيضاً أحب التقاط الصور.', rom: 'Anā ayḍan uḥibbu ltiqāṭa ṣ-ṣuwar.', pt: 'Eu também gosto de tirar fotos.' },
        simples: { orig: 'أنا أيضاً أحب التصوير.', rom: 'Anā ayḍan uḥibbu t-taṣwīr.', pt: 'Eu também gosto de fotografia.' },
        comeco: { orig: 'أنا أيضاً أحب…', rom: 'Anā ayḍan uḥibbu…', pt: 'Eu também gosto de…' },
        pistaExtra: { orig: 'أنا أيضاً أحب التقاط…', rom: 'Anā ayḍan uḥibbu ltiqāṭa…', pt: 'Eu também gosto de tirar…' },
        tons: {
          casual: { orig: 'أحب التصوير أيضاً!', rom: 'Uḥibbu t-taṣwīra ayḍan!', pt: 'Gosto de fotografia também!' },
          educado: { orig: 'أنا أيضاً أحب التقاط الصور.', rom: 'Anā ayḍan uḥibbu ltiqāṭa ṣ-ṣuwar.', pt: 'Eu também gosto de tirar fotos.' },
          direto: { orig: 'أحب التقاط الصور.', rom: 'Uḥibbu ltiqāṭa ṣ-ṣuwar.', pt: 'Gosto de tirar fotos.' },
        },
      },
      en: {
        normal: { orig: 'I really like taking photos too.', rom: '', pt: 'Eu também gosto muito de tirar fotos.' },
        simples: { orig: 'I like taking photos too.', rom: '', pt: 'Eu também gosto de tirar fotos.' },
        comeco: { orig: 'I also like…', rom: '', pt: 'Eu também gosto de…' },
        pistaExtra: { orig: 'I also like taking…', rom: '', pt: 'Eu também gosto de tirar…' },
        tons: {
          casual: { orig: 'I love taking photos too!', rom: '', pt: 'Eu também adoro tirar fotos!' },
          educado: { orig: 'I enjoy taking photos as well.', rom: '', pt: 'Eu também aprecio tirar fotos.' },
          direto: { orig: 'I like taking photos too.', rom: '', pt: 'Também gosto de tirar fotos.' },
        },
      },
    },
  },
  {
    id: 'mostrar_ponto_foto',
    chaves: ['mostrar', 'mostra', 'levar', 'ponto', 'lugar', 'local', 'foto', 'onde', 'juntos', 'vamos', 'show', 'spot'],
    frases: ['mostrar o ponto da foto', 'levar ao local da foto', 'onde voce tirou essa foto', 'vamos juntos', 'show me the photo spot'],
    minHits: 2,
    dicaPt: 'Depois da abertura, diga a ação (ir ver / levar até o lugar da foto) e feche com um convite leve.',
    porIdioma: {
      zh: {
        normal: { orig: '你可以带我去拍这张照片的地方吗？', rom: 'Nǐ kěyǐ dài wǒ qù pāi zhè zhāng zhàopiàn de dìfang ma?', pt: 'Você pode me levar ao lugar onde tirou essa foto?' },
        simples: { orig: '能带我去拍照的地方吗？', rom: 'Néng dài wǒ qù pāizhào de dìfang ma?', pt: 'Pode me levar ao lugar da foto?' },
        comeco: { orig: '我们一起…', rom: 'Wǒmen yìqǐ…', pt: 'Vamos juntos…' },
        pistaExtra: { orig: '我们一起去…吧？', rom: 'Wǒmen yìqǐ qù … ba?', pt: 'Vamos juntos a …, que tal?' },
        fraseComecoA1: { orig: '我们一起去拍照的地方吧！', rom: 'Wǒmen yìqǐ qù pāizhào de dìfang ba!', pt: 'Vamos juntos ao lugar da foto!' },
        fraseComecoA2: { orig: '我们一起去你拍鼓楼的地方看看吧！', rom: 'Wǒmen yìqǐ qù nǐ pāi Gǔlóu de dìfang kànkan ba!', pt: 'Vamos juntos ver o lugar de onde você fotografou a Torre do Tambor!' },
        tons: {
          casual: { orig: '我们一起去拍照的地方看看吧！', rom: 'Wǒmen yìqǐ qù pāizhào de dìfang kànkan ba!', pt: 'Bora juntos dar uma olhada no lugar da foto!' },
          educado: { orig: '请问，你可以带我去拍这张照片的地方吗？', rom: 'Qǐngwèn, nǐ kěyǐ dài wǒ qù pāi zhè zhāng zhàopiàn de dìfang ma?', pt: 'Com licença, você poderia me levar ao lugar onde tirou essa foto?' },
          direto: { orig: '拍照的地方在哪儿？带我去吧。', rom: 'Pāizhào de dìfang zài nǎr? Dài wǒ qù ba.', pt: 'Onde fica o ponto da foto? Me leva lá.' },
        },
      },
      ja: {
        normal: { orig: 'その写真を撮った場所を教えてくれますか？', rom: 'Sono shashin o totta basho o oshiete kuremasu ka?', pt: 'Você pode me mostrar o lugar onde tirou essa foto?' },
        simples: { orig: '写真を撮る場所を教えてください。', rom: 'Shashin o toru basho o oshiete kudasai.', pt: 'Por favor, me mostre o lugar da foto.' },
        comeco: { orig: 'いっしょに…', rom: 'Issho ni…', pt: 'Vamos juntos…' },
        pistaExtra: { orig: 'いっしょにその場所へ…ませんか？', rom: 'Issho ni sono basho e … masen ka?', pt: 'Vamos juntos até esse lugar…?' },
        fraseComecoA1: { orig: 'いっしょに写真を撮る場所へ行きませんか？', rom: 'Issho ni shashin o toru basho e ikimasen ka?', pt: 'Vamos juntos ao lugar de tirar fotos?' },
        fraseComecoA2: { orig: 'いっしょにその写真を撮った場所へ行きませんか？', rom: 'Issho ni sono shashin o totta basho e ikimasen ka?', pt: 'Vamos juntos até o lugar onde você tirou essa foto?' },
        tons: {
          casual: { orig: 'その場所、見せてくれる？', rom: 'Sono basho, misete kureru?', pt: 'Você me mostra esse lugar?' },
          educado: { orig: 'よろしければ、その場所を教えていただけますか？', rom: 'Yoroshikereba, sono basho o oshiete itadakemasu ka?', pt: 'Se não for incômodo, poderia me mostrar esse lugar?' },
          direto: { orig: 'その写真はどこで撮りましたか？', rom: 'Sono shashin wa doko de torimashita ka?', pt: 'Onde você tirou essa foto?' },
        },
      },
      de: {
        normal: { orig: 'Kannst du mir den Ort zeigen, wo du das Foto gemacht hast?', rom: '', pt: 'Você pode me mostrar o lugar onde tirou essa foto?' },
        simples: { orig: 'Zeigst du mir den Fotoplatz?', rom: '', pt: 'Você me mostra o ponto da foto?' },
        comeco: { orig: 'Wollen wir zusammen…', rom: '', pt: 'Vamos juntos…' },
        pistaExtra: { orig: 'Wollen wir zusammen zu dem Ort …?', rom: '', pt: 'Vamos juntos até o lugar …?' },
        fraseComecoA1: { orig: 'Wollen wir zusammen zum Fotoplatz gehen?', rom: '', pt: 'Vamos juntos até o ponto da foto?' },
        fraseComecoA2: { orig: 'Wollen wir zusammen zu dem Ort gehen, wo du das Foto gemacht hast?', rom: '', pt: 'Vamos juntos até o lugar onde você tirou essa foto?' },
        tons: {
          casual: { orig: 'Zeigst du mir mal, wo du das Foto gemacht hast?', rom: '', pt: 'Me mostra onde você tirou essa foto?' },
          educado: { orig: 'Könnten Sie mir bitte den Ort für das Foto zeigen?', rom: '', pt: 'Você poderia me mostrar o lugar da foto, por favor?' },
          direto: { orig: 'Wo genau hast du das Foto gemacht?', rom: '', pt: 'Onde exatamente você tirou essa foto?' },
        },
      },
      fr: {
        normal: { orig: 'Tu peux me montrer l’endroit où tu as pris cette photo ?', rom: '', pt: 'Você pode me mostrar o lugar onde tirou essa foto?' },
        simples: { orig: 'Tu me montres l’endroit de la photo ?', rom: '', pt: 'Você me mostra o lugar da foto?' },
        comeco: { orig: 'On y va ensemble…', rom: '', pt: 'Vamos juntos…' },
        pistaExtra: { orig: 'On y va ensemble pour voir… ?', rom: '', pt: 'Vamos juntos para ver…?' },
        fraseComecoA1: { orig: 'On y va ensemble voir l’endroit de la photo ?', rom: '', pt: 'Vamos juntos ver o lugar da foto?' },
        fraseComecoA2: { orig: 'On y va ensemble pour voir l’endroit où tu as pris cette photo ?', rom: '', pt: 'Vamos juntos ver o lugar onde você tirou essa foto?' },
        tons: {
          casual: { orig: 'Tu me montres où tu as pris cette photo ?', rom: '', pt: 'Me mostra onde você tirou essa foto?' },
          educado: { orig: 'Pourriez-vous me montrer l’endroit où vous avez pris cette photo ?', rom: '', pt: 'Poderia me mostrar o lugar onde tirou essa foto?' },
          direto: { orig: 'C’est où l’endroit de la photo ?', rom: '', pt: 'Onde fica o lugar da foto?' },
        },
      },
      arz: {
        normal: { orig: 'ممكن تورّيني المكان اللي صوّرتي فيه الصورة دي؟', rom: 'Momken twarrīni el-makān elli ṣawwarti fīh eṣ-ṣūra di?', pt: 'Você pode me mostrar o lugar onde tirou essa foto?' },
        simples: { orig: 'ممكن تورّيني مكان الصورة؟', rom: 'Momken twarrīni makān eṣ-ṣūra?', pt: 'Pode me mostrar o lugar da foto?' },
        comeco: { orig: 'يلا نروح سوا…', rom: 'Yalla nerūḥ sawa…', pt: 'Vamos juntos…' },
        pistaExtra: { orig: 'يلا نروح سوا مكان…؟', rom: 'Yalla nerūḥ sawa makān…?', pt: 'Vamos juntos ao lugar de…?' },
        fraseComecoA1: { orig: 'يلا نروح سوا مكان الصورة!', rom: 'Yalla nerūḥ sawa makān eṣ-ṣūra!', pt: 'Vamos juntos ao lugar da foto!' },
        fraseComecoA2: { orig: 'يلا نروح سوا المكان اللي صوّرتي فيه الصورة!', rom: 'Yalla nerūḥ sawa el-makān elli ṣawwarti fīh eṣ-ṣūra!', pt: 'Vamos juntos ao lugar onde você tirou a foto!' },
        tons: {
          casual: { orig: 'يلا ورّيني المكان اللي صوّرتي فيه!', rom: 'Yalla warrīni el-makān elli ṣawwarti fīh!', pt: 'Bora, me mostra onde você fotografou!' },
          educado: { orig: 'لو سمحتي، ممكن تورّيني مكان الصورة دي؟', rom: 'Law samaḥti, momken twarrīni makān eṣ-ṣūra di?', pt: 'Por favor, poderia me mostrar o lugar dessa foto?' },
          direto: { orig: 'مكان الصورة فين؟', rom: 'Makān eṣ-ṣūra fēn?', pt: 'Onde fica o lugar da foto?' },
        },
      },
      ar: {
        normal: { orig: 'هل يمكنك أن تريني المكان الذي التقطتِ فيه هذه الصورة؟', rom: 'Hal yumkinuki an turīnī l-makāna lladhī ltaqaṭti fīhi hādhihi ṣ-ṣūra?', pt: 'Você pode me mostrar o lugar onde tirou essa foto?' },
        simples: { orig: 'هل يمكنك أن تريني مكان الصورة؟', rom: 'Hal yumkinuki an turīnī makāna ṣ-ṣūra?', pt: 'Pode me mostrar o lugar da foto?' },
        comeco: { orig: 'هيا نذهب معاً…', rom: 'Hayyā nadhhabu maʿan…', pt: 'Vamos juntos…' },
        pistaExtra: { orig: 'هيا نذهب معاً إلى مكان…', rom: 'Hayyā nadhhabu maʿan ilā makāni…', pt: 'Vamos juntos até o lugar de…' },
        fraseComecoA1: { orig: 'هيا نذهب معاً إلى مكان الصورة!', rom: 'Hayyā nadhhabu maʿan ilā makāni ṣ-ṣūra!', pt: 'Vamos juntos até o lugar da foto!' },
        fraseComecoA2: { orig: 'هيا نذهب معاً إلى المكان الذي التقطتِ فيه الصورة!', rom: 'Hayyā nadhhabu maʿan ilā l-makāni lladhī ltaqaṭti fīhi ṣ-ṣūra!', pt: 'Vamos juntos até o lugar onde você tirou a foto!' },
        tons: {
          casual: { orig: 'أريني مكان الصورة من فضلك!', rom: 'Arīnī makāna ṣ-ṣūrati min faḍlik!', pt: 'Me mostra o lugar da foto, por favor!' },
          educado: { orig: 'من فضلك، هل يمكنك أن تريني مكان هذه الصورة؟', rom: 'Min faḍliki, hal yumkinuki an turīnī makāna hādhihi ṣ-ṣūra?', pt: 'Por favor, poderia me mostrar o lugar desta foto?' },
          direto: { orig: 'أين مكان الصورة؟', rom: 'Ayna makānu ṣ-ṣūra?', pt: 'Onde fica o lugar da foto?' },
        },
      },
      en: {
        normal: { orig: 'Could you show me the spot where you took that photo?', rom: '', pt: 'Você pode me mostrar o ponto onde tirou essa foto?' },
        simples: { orig: 'Can you show me the photo spot?', rom: '', pt: 'Pode me mostrar o ponto da foto?' },
        comeco: { orig: 'Let’s go together…', rom: '', pt: 'Vamos juntos…' },
        pistaExtra: { orig: 'Let’s go together to see…', rom: '', pt: 'Vamos juntos ver…' },
        fraseComecoA1: { orig: 'Let’s go together to the photo spot!', rom: '', pt: 'Vamos juntos até o ponto da foto!' },
        fraseComecoA2: { orig: 'Let’s go together to see where you took that photo!', rom: '', pt: 'Vamos juntos ver onde você tirou essa foto!' },
        tons: {
          casual: { orig: 'Wanna show me where you took that shot?', rom: '', pt: 'Quer me mostrar onde você tirou essa foto?' },
          educado: { orig: 'Would you mind showing me where you took that photo?', rom: '', pt: 'Você se importaria de me mostrar onde tirou essa foto?' },
          direto: { orig: 'Where did you take this photo?', rom: '', pt: 'Onde você tirou esta foto?' },
        },
      },
    },
  },
  {
    id: 'porque_noite',
    chaves: ['por', 'que', 'porque', 'noite', 'foto', 'fotos', 'fotografa', 'fotografar', 'why', 'night', 'escurece'],
    frases: ['por que voce fotografa a noite', 'por que tira fotos a noite', 'descobrir por que fotografa a noite', 'why do you take photos at night'],
    minHits: 2,
    dicaPt: 'Comece com "Por quê?" e acrescente o hábito de fotografar à noite.',
    porIdioma: {
      zh: {
        normal: { orig: '你为什么喜欢晚上拍照？', rom: 'Nǐ wèishénme xǐhuan wǎnshang pāizhào?', pt: 'Por que você gosta de tirar fotos à noite?' },
        simples: { orig: '为什么晚上拍照？', rom: 'Wèishénme wǎnshang pāizhào?', pt: 'Por que fotografar à noite?' },
        comeco: { orig: '你为什么…', rom: 'Nǐ wèishénme…', pt: 'Por que você…' },
        pistaExtra: { orig: '你为什么喜欢晚上…？', rom: 'Nǐ wèishénme xǐhuan wǎnshang…?', pt: 'Por que você gosta, à noite, de…?' },
        tons: {
          casual: { orig: '你干嘛总喜欢晚上拍呀？', rom: 'Nǐ gànmá zǒng xǐhuan wǎnshang pāi ya?', pt: 'Por que você sempre curte fotografar à noite?' },
          educado: { orig: '请问，你为什么特别喜欢晚上拍照呢？', rom: 'Qǐngwèn, nǐ wèishénme tèbié xǐhuan wǎnshang pāizhào ne?', pt: 'Posso perguntar por que você gosta tanto de fotografar à noite?' },
          direto: { orig: '为什么晚上拍照？', rom: 'Wèishénme wǎnshang pāizhào?', pt: 'Por que tirar fotos à noite?' },
        },
      },
      ja: {
        normal: { orig: 'どうして夜に写真を撮るのが好きなんですか？', rom: 'Dōshite yoru ni shashin o toru no ga suki nan desu ka?', pt: 'Por que você gosta de tirar fotos à noite?' },
        simples: { orig: 'どうして夜に写真を撮りますか？', rom: 'Dōshite yoru ni shashin o torimasu ka?', pt: 'Por que você tira fotos à noite?' },
        comeco: { orig: 'どうして夜に…', rom: 'Dōshite yoru ni…', pt: 'Por que à noite…' },
        pistaExtra: { orig: 'どうして夜に写真を…ますか？', rom: 'Dōshite yoru ni shashin o … masu ka?', pt: 'Por que você … fotos à noite?' },
        tons: {
          casual: { orig: 'なんで夜に撮るのが好きなの？', rom: 'Nande yoru ni toru no ga suki na no?', pt: 'Por que você gosta de tirar foto à noite?' },
          educado: { orig: 'どうして夜に写真を撮るのがお好きなんですか？', rom: 'Dōshite yoru ni shashin o toru no ga osuki nan desu ka?', pt: 'Por que a senhora gosta de fotografar à noite?' },
          direto: { orig: 'なぜ夜に撮りますか？', rom: 'Naze yoru ni torimasu ka?', pt: 'Por que fotografar à noite?' },
        },
      },
      de: {
        normal: { orig: 'Warum fotografierst du am liebsten nachts?', rom: '', pt: 'Por que você prefere fotografar à noite?' },
        simples: { orig: 'Warum machst du nachts Fotos?', rom: '', pt: 'Por que você tira fotos à noite?' },
        comeco: { orig: 'Warum fotografierst du…', rom: '', pt: 'Por que você fotografa…' },
        pistaExtra: { orig: 'Warum machst du nachts…?', rom: '', pt: 'Por que você faz à noite…?' },
        tons: {
          casual: { orig: 'Warum machst du eigentlich nachts Fotos?', rom: '', pt: 'Por que você tira fotos à noite?' },
          educado: { orig: 'Darf ich fragen, warum Sie gern nachts fotografieren?', rom: '', pt: 'Posso perguntar por que você gosta de fotografar à noite?' },
          direto: { orig: 'Warum nachts fotografieren?', rom: '', pt: 'Por que fotografar à noite?' },
        },
      },
      fr: {
        normal: { orig: 'Pourquoi tu aimes prendre des photos la nuit ?', rom: '', pt: 'Por que você gosta de tirar fotos à noite?' },
        simples: { orig: 'Pourquoi tu fais des photos la nuit ?', rom: '', pt: 'Por que você tira fotos à noite?' },
        comeco: { orig: 'Pourquoi tu aimes…', rom: '', pt: 'Por que você gosta de…' },
        pistaExtra: { orig: 'Pourquoi tu prends des photos… ?', rom: '', pt: 'Por que você tira fotos…?' },
        tons: {
          casual: { orig: 'Pourquoi t’aimes bien prendre des photos la nuit ?', rom: '', pt: 'Por que você curte tirar foto à noite?' },
          educado: { orig: 'Pourquoi aimez-vous photographier la nuit ?', rom: '', pt: 'Por que o senhor/a senhora gosta de fotografar à noite?' },
          direto: { orig: 'Pourquoi la nuit ?', rom: '', pt: 'Por que à noite?' },
        },
      },
      arz: {
        normal: { orig: 'ليه بتحبي تصوّري بالليل؟', rom: 'Lēh betḥebbi tṣawwari bel-lēl?', pt: 'Por que você gosta de fotografar à noite?' },
        simples: { orig: 'ليه بتصوّري بالليل؟', rom: 'Lēh betṣawwari bel-lēl?', pt: 'Por que você fotografa à noite?' },
        comeco: { orig: 'ليه بتحبي…', rom: 'Lēh betḥebbi…', pt: 'Por que você gosta de…' },
        pistaExtra: { orig: 'ليه بتصوّري … بالليل؟', rom: 'Lēh betṣawwari … bel-lēl?', pt: 'Por que você fotografa … à noite?' },
        tons: {
          casual: { orig: 'ليه بتحبي التصوير بالليل كده؟', rom: 'Lēh betḥebbi et-taṣwīr bel-lēl keda?', pt: 'Por que você curte tanto fotografar à noite?' },
          educado: { orig: 'ممكن أسألك ليه بتحبي تصوّري بالليل؟', rom: 'Momken asʾalek lēh betḥebbi tṣawwari bel-lēl?', pt: 'Posso perguntar por que você gosta de fotografar à noite?' },
          direto: { orig: 'ليه بالليل؟', rom: 'Lēh bel-lēl?', pt: 'Por que à noite?' },
        },
      },
      ar: {
        normal: { orig: 'لماذا تحبين التصوير في الليل؟', rom: 'Limādhā tuḥibbīna t-taṣwīra fī l-layl?', pt: 'Por que você gosta de fotografar à noite?' },
        simples: { orig: 'لماذا تصوّرين في الليل؟', rom: 'Limādhā tuṣawwirīna fī l-layl?', pt: 'Por que você fotografa à noite?' },
        comeco: { orig: 'لماذا تحبين…', rom: 'Limādhā tuḥibbīna…', pt: 'Por que você gosta de…' },
        pistaExtra: { orig: 'لماذا تحبين التصوير…؟', rom: 'Limādhā tuḥibbīna t-taṣwīra…?', pt: 'Por que você gosta de fotografar…?' },
        tons: {
          casual: { orig: 'لماذا تصوّرين ليلاً؟', rom: 'Limādhā tuṣawwirīna laylan?', pt: 'Por que fotografa à noite?' },
          educado: { orig: 'هل لي أن أسألك لماذا تحبين التصوير في الليل؟', rom: 'Hal lī an asʾalaki limādhā tuḥibbīna t-taṣwīra fī l-layl?', pt: 'Posso perguntar por que você gosta de fotografar à noite?' },
          direto: { orig: 'لماذا في الليل؟', rom: 'Limādhā fī l-layl?', pt: 'Por que à noite?' },
        },
      },
      en: {
        normal: { orig: 'Why do you like taking photos at night?', rom: '', pt: 'Por que você gosta de tirar fotos à noite?' },
        simples: { orig: 'Why take photos at night?', rom: '', pt: 'Por que tirar fotos à noite?' },
        comeco: { orig: 'Why do you like…', rom: '', pt: 'Por que você gosta de…' },
        pistaExtra: { orig: 'Why do you take photos…?', rom: '', pt: 'Por que você tira fotos…?' },
        tons: {
          casual: { orig: 'How come you like taking photos at night?', rom: '', pt: 'Por que você curte tirar foto à noite?' },
          educado: { orig: 'May I ask why you prefer taking photos at night?', rom: '', pt: 'Posso perguntar por que você prefere fotografar à noite?' },
          direto: { orig: 'Why at night?', rom: '', pt: 'Por que à noite?' },
        },
      },
    },
  },
  {
    id: 'minha_cidade_foto',
    chaves: ['minha', 'cidade', 'propria', 'brasil', 'fotografaria', 'foto', 'contar', 'hometown', 'city'],
    frases: ['na minha cidade', 'propria cidade', 'fotografaria na minha cidade', 'in my city'],
    minHits: 2,
    dicaPt: 'Comece situando "Na minha cidade…" e depois conte o que você gostaria de fotografar lá.',
    porIdioma: {
      zh: {
        normal: { orig: '在我的城市，我也想拍晚上的风景。', rom: 'Zài wǒ de chéngshì, wǒ yě xiǎng pāi wǎnshang de fēngjǐng.', pt: 'Na minha cidade, eu também gostaria de fotografar a paisagem à noite.' },
        simples: { orig: '在我的城市，我也想拍照。', rom: 'Zài wǒ de chéngshì, wǒ yě xiǎng pāizhào.', pt: 'Na minha cidade, eu também quero tirar fotos.' },
        comeco: { orig: '在我的城市…', rom: 'Zài wǒ de chéngshì…', pt: 'Na minha cidade…' },
        pistaExtra: { orig: '在我的城市，我也想拍…', rom: 'Zài wǒ de chéngshì, wǒ yě xiǎng pāi…', pt: 'Na minha cidade, eu também quero fotografar…' },
        tons: {
          casual: { orig: '在我老家，我最想拍海边！', rom: 'Zài wǒ lǎojiā, wǒ zuì xiǎng pāi hǎibiān!', pt: 'Na minha terra, o que eu mais queria fotografar é a praia!' },
          educado: { orig: '在我的城市，我也想拍晚上的风景。', rom: 'Zài wǒ de chéngshì, wǒ yě xiǎng pāi wǎnshang de fēngjǐng.', pt: 'Na minha cidade, eu também gostaria de fotografar a paisagem à noite.' },
          direto: { orig: '在巴西，我想拍街景。', rom: 'Zài Bāxī, wǒ xiǎng pāi jiējǐng.', pt: 'No Brasil, eu quero fotografar as ruas.' },
        },
      },
      ja: {
        normal: { orig: 'わたしの町でも、夜の景色を撮りたいです。', rom: 'Watashi no machi demo, yoru no keshiki o toritai desu.', pt: 'Na minha cidade também, eu gostaria de fotografar a vista à noite.' },
        simples: { orig: 'わたしの町でも写真を撮りたいです。', rom: 'Watashi no machi demo shashin o toritai desu.', pt: 'Na minha cidade também quero tirar fotos.' },
        comeco: { orig: 'わたしの町では…', rom: 'Watashi no machi dewa…', pt: 'Na minha cidade…' },
        pistaExtra: { orig: 'わたしの町でも…を撮りたいです。', rom: 'Watashi no machi demo … o toritai desu.', pt: 'Na minha cidade também quero fotografar…' },
        tons: {
          casual: { orig: 'わたしの町でも夜景撮りたいな。', rom: 'Watashi no machi demo yakei toritai na.', pt: 'Na minha cidade eu também queria fotografar a vista noturna.' },
          educado: { orig: 'わたしの町でも、夜の景色を撮りたいです。', rom: 'Watashi no machi demo, yoru no keshiki o toritai desu.', pt: 'Na minha cidade também, eu gostaria de fotografar a vista à noite.' },
          direto: { orig: 'わたしの町で写真を撮りたいです。', rom: 'Watashi no machi de shashin o toritai desu.', pt: 'Quero tirar fotos na minha cidade.' },
        },
      },
      de: {
        normal: { orig: 'In meiner Stadt würde ich gern die Straßen am Abend fotografieren.', rom: '', pt: 'Na minha cidade eu gostaria de fotografar as ruas à noite.' },
        simples: { orig: 'In meiner Stadt fotografiere ich gern die Straßen.', rom: '', pt: 'Na minha cidade eu gosto de fotografar as ruas.' },
        comeco: { orig: 'In meiner Stadt…', rom: '', pt: 'Na minha cidade…' },
        pistaExtra: { orig: 'In meiner Stadt würde ich gern … fotografieren.', rom: '', pt: 'Na minha cidade eu gostaria de fotografar…' },
        tons: {
          casual: { orig: 'Bei mir zu Hause würde ich total gern die Altstadt fotografieren!', rom: '', pt: 'Na minha cidade eu adoraria fotografar o centro histórico!' },
          educado: { orig: 'In meiner Heimatstadt würde ich gern die abendliche Stimmung fotografieren.', rom: '', pt: 'Na minha cidade natal eu gostaria de fotografar o clima da noite.' },
          direto: { orig: 'In meiner Stadt würde ich die Straßen fotografieren.', rom: '', pt: 'Na minha cidade eu fotografaria as ruas.' },
        },
      },
      fr: {
        normal: { orig: 'Dans ma ville, j’aimerais prendre les rues en photo le soir.', rom: '', pt: 'Na minha cidade, eu gostaria de fotografar as ruas à noite.' },
        simples: { orig: 'Dans ma ville, je prends des photos des rues.', rom: '', pt: 'Na minha cidade, eu tiro fotos das ruas.' },
        comeco: { orig: 'Dans ma ville…', rom: '', pt: 'Na minha cidade…' },
        pistaExtra: { orig: 'Dans ma ville, j’aimerais photographier…', rom: '', pt: 'Na minha cidade, eu gostaria de fotografar…' },
        tons: {
          casual: { orig: 'Chez moi, j’aimerais trop photographier les rues le soir !', rom: '', pt: 'Lá na minha cidade eu ia amar fotografar as ruas à noite!' },
          educado: { orig: 'Dans ma ville, j’aimerais beaucoup photographier les rues le soir.', rom: '', pt: 'Na minha cidade, eu gostaria muito de fotografar as ruas à noite.' },
          direto: { orig: 'Dans ma ville, je photographierais les rues.', rom: '', pt: 'Na minha cidade, eu fotografaria as ruas.' },
        },
      },
      arz: {
        normal: { orig: 'في مدينتي، نفسي أصوّر الشوارع بالليل.', rom: 'Fi madīnti, nefsi aṣawwar esh-shawāreʿ bel-lēl.', pt: 'Na minha cidade, tenho vontade de fotografar as ruas à noite.' },
        simples: { orig: 'في مدينتي، عايز أصوّر الشوارع.', rom: 'Fi madīnti, ʿāyez aṣawwar esh-shawāreʿ.', pt: 'Na minha cidade, quero fotografar as ruas.' },
        comeco: { orig: 'في مدينتي…', rom: 'Fi madīnti…', pt: 'Na minha cidade…' },
        pistaExtra: { orig: 'في مدينتي، عايز أصوّر…', rom: 'Fi madīnti, ʿāyez aṣawwar…', pt: 'Na minha cidade, quero fotografar…' },
        tons: {
          casual: { orig: 'عندنا في البلد، نفسي أصوّر البحر بالليل!', rom: 'ʿAndena fel-balad, nefsi aṣawwar el-baḥr bel-lēl!', pt: 'Lá na minha terra, queria fotografar o mar à noite!' },
          educado: { orig: 'في مدينتي، أحب أصوّر الشوارع بالليل.', rom: 'Fi madīnti, aḥebb aṣawwar esh-shawāreʿ bel-lēl.', pt: 'Na minha cidade, gosto de fotografar as ruas à noite.' },
          direto: { orig: 'في مدينتي أصوّر الشوارع.', rom: 'Fi madīnti aṣawwar esh-shawāreʿ.', pt: 'Na minha cidade eu fotografo as ruas.' },
        },
      },
      ar: {
        normal: { orig: 'في مدينتي، أودّ أن أصوّر الشوارع في الليل.', rom: 'Fī madīnatī, awaddu an uṣawwira sh-shawāriʿa fī l-layl.', pt: 'Na minha cidade, gostaria de fotografar as ruas à noite.' },
        simples: { orig: 'في مدينتي، أريد أن أصوّر الشوارع.', rom: 'Fī madīnatī, urīdu an uṣawwira sh-shawāriʿ.', pt: 'Na minha cidade, quero fotografar as ruas.' },
        comeco: { orig: 'في مدينتي…', rom: 'Fī madīnatī…', pt: 'Na minha cidade…' },
        pistaExtra: { orig: 'في مدينتي، أريد أن أصوّر…', rom: 'Fī madīnatī, urīdu an uṣawwira…', pt: 'Na minha cidade, quero fotografar…' },
        tons: {
          casual: { orig: 'في مدينتي، أريد تصوير الشوارع ليلاً.', rom: 'Fī madīnatī, urīdu taṣwīra sh-shawāriʿi laylan.', pt: 'Na minha cidade, quero fotografar as ruas à noite.' },
          educado: { orig: 'في مدينتي، أودّ أن أصوّر الشوارع في الليل.', rom: 'Fī madīnatī, awaddu an uṣawwira sh-shawāriʿa fī l-layl.', pt: 'Na minha cidade, gostaria de fotografar as ruas à noite.' },
          direto: { orig: 'في مدينتي أصوّر الشوارع.', rom: 'Fī madīnatī uṣawwiru sh-shawāriʿ.', pt: 'Na minha cidade fotografo as ruas.' },
        },
      },
      en: {
        normal: { orig: 'In my city, I’d love to photograph the streets at night.', rom: '', pt: 'Na minha cidade, eu adoraria fotografar as ruas à noite.' },
        simples: { orig: 'In my city, I want to take photos of the streets.', rom: '', pt: 'Na minha cidade, quero tirar fotos das ruas.' },
        comeco: { orig: 'In my city…', rom: '', pt: 'Na minha cidade…' },
        pistaExtra: { orig: 'In my city, I’d take photos of…', rom: '', pt: 'Na minha cidade, eu tiraria fotos de…' },
        tons: {
          casual: { orig: 'Back home, I’d totally shoot the streets at night!', rom: '', pt: 'Lá na minha cidade, eu com certeza fotografaria as ruas à noite!' },
          educado: { orig: 'In my hometown, I would love to photograph the evening streets.', rom: '', pt: 'Na minha cidade natal, eu adoraria fotografar as ruas ao anoitecer.' },
          direto: { orig: 'In my city, I would photograph the streets.', rom: '', pt: 'Na minha cidade, eu fotografaria as ruas.' },
        },
      },
    },
  },
  {
    id: 'elogiar_foto',
    chaves: ['linda', 'bonita', 'incrivel', 'adorei', 'foto', 'gostei', 'beautiful', 'nice', 'jolie', 'schon'],
    frases: ['que foto linda', 'essa foto ficou muito bonita', 'adorei sua foto', 'nice photo', 'beautiful photo'],
    minHits: 2,
    dicaPt: 'Aponte "esta foto" e feche com um elogio curto.',
    porIdioma: {
      zh: {
        normal: { orig: '这张照片拍得真好看！', rom: 'Zhè zhāng zhàopiàn pāi de zhēn hǎokàn!', pt: 'Essa foto ficou realmente linda!' },
        simples: { orig: '这张照片很好看！', rom: 'Zhè zhāng zhàopiàn hěn hǎokàn!', pt: 'Essa foto está muito bonita!' },
        comeco: { orig: '这张照片…', rom: 'Zhè zhāng zhàopiàn…', pt: 'Esta foto…' },
        pistaExtra: { orig: '这张照片真…！', rom: 'Zhè zhāng zhàopiàn zhēn…!', pt: 'Esta foto é realmente…!' },
        tons: {
          casual: { orig: '哇，这张拍得太好看了！', rom: 'Wa, zhè zhāng pāi de tài hǎokàn le!', pt: 'Uau, essa ficou boa demais!' },
          educado: { orig: '这张照片拍得真好看！', rom: 'Zhè zhāng zhàopiàn pāi de zhēn hǎokàn!', pt: 'Essa foto ficou realmente linda!' },
          direto: { orig: '照片很好看。', rom: 'Zhàopiàn hěn hǎokàn.', pt: 'A foto está muito bonita.' },
        },
      },
      ja: {
        normal: { orig: 'この写真、とてもきれいですね！', rom: 'Kono shashin, totemo kirei desu ne!', pt: 'Esta foto está muito bonita!' },
        simples: { orig: 'きれいな写真ですね！', rom: 'Kirei na shashin desu ne!', pt: 'Que foto bonita!' },
        comeco: { orig: 'この写真は…', rom: 'Kono shashin wa…', pt: 'Esta foto…' },
        pistaExtra: { orig: 'この写真、とても…ですね！', rom: 'Kono shashin, totemo … desu ne!', pt: 'Esta foto está muito…!' },
        tons: {
          casual: { orig: 'この写真、すごくきれい！', rom: 'Kono shashin, sugoku kirei!', pt: 'Essa foto tá linda demais!' },
          educado: { orig: 'とても素敵な写真ですね。', rom: 'Totemo suteki na shashin desu ne.', pt: 'É uma foto muito encantadora.' },
          direto: { orig: 'きれいな写真です。', rom: 'Kirei na shashin desu.', pt: 'É uma foto bonita.' },
        },
      },
      de: {
        normal: { orig: 'Das Foto ist wirklich wunderschön geworden!', rom: '', pt: 'Essa foto ficou realmente linda!' },
        simples: { orig: 'Das Foto ist sehr schön!', rom: '', pt: 'A foto está muito bonita!' },
        comeco: { orig: 'Das Foto ist…', rom: '', pt: 'A foto está…' },
        pistaExtra: { orig: 'Das Foto ist wirklich…!', rom: '', pt: 'A foto está realmente…!' },
        tons: {
          casual: { orig: 'Wow, das Foto ist mega schön!', rom: '', pt: 'Uau, a foto ficou demais!' },
          educado: { orig: 'Dieses Foto ist Ihnen wirklich sehr gut gelungen!', rom: '', pt: 'Esta foto ficou realmente excelente!' },
          direto: { orig: 'Sehr schönes Foto.', rom: '', pt: 'Foto muito bonita.' },
        },
      },
      fr: {
        normal: { orig: 'Cette photo est vraiment magnifique !', rom: '', pt: 'Esta foto está realmente linda!' },
        simples: { orig: 'Cette photo est très jolie !', rom: '', pt: 'Esta foto é muito bonita!' },
        comeco: { orig: 'Cette photo est…', rom: '', pt: 'Esta foto é…' },
        pistaExtra: { orig: 'Cette photo est vraiment… !', rom: '', pt: 'Esta foto é realmente…!' },
        tons: {
          casual: { orig: 'Trop belle ta photo !', rom: '', pt: 'Muito linda sua foto!' },
          educado: { orig: 'Votre photo est vraiment magnifique.', rom: '', pt: 'Sua foto é realmente magnífica.' },
          direto: { orig: 'Très belle photo.', rom: '', pt: 'Foto muito bonita.' },
        },
      },
      arz: {
        normal: { orig: 'الصورة دي حلوة أوي بجد!', rom: 'Eṣ-ṣūra di ḥelwa awi begadd!', pt: 'Essa foto está linda demais, de verdade!' },
        simples: { orig: 'الصورة دي حلوة أوي!', rom: 'Eṣ-ṣūra di ḥelwa awi!', pt: 'Essa foto está muito bonita!' },
        comeco: { orig: 'الصورة دي…', rom: 'Eṣ-ṣūra di…', pt: 'Essa foto…' },
        pistaExtra: { orig: 'الصورة دي حلوة…!', rom: 'Eṣ-ṣūra di ḥelwa…!', pt: 'Essa foto está bonita…!' },
        tons: {
          casual: { orig: 'الله، الصورة دي تحفة!', rom: 'Allāh, eṣ-ṣūra di toḥfa!', pt: 'Nossa, essa foto tá incrível!' },
          educado: { orig: 'الصورة دي جميلة جداً.', rom: 'Eṣ-ṣūra di gamīla geddan.', pt: 'Esta foto está muito bonita.' },
          direto: { orig: 'صورة حلوة.', rom: 'Ṣūra ḥelwa.', pt: 'Foto bonita.' },
        },
      },
      ar: {
        normal: { orig: 'هذه الصورة جميلة جداً حقاً!', rom: 'Hādhihi ṣ-ṣūratu jamīlatun jiddan ḥaqqan!', pt: 'Esta foto está realmente muito bonita!' },
        simples: { orig: 'هذه الصورة جميلة جداً!', rom: 'Hādhihi ṣ-ṣūratu jamīlatun jiddan!', pt: 'Esta foto é muito bonita!' },
        comeco: { orig: 'هذه الصورة…', rom: 'Hādhihi ṣ-ṣūratu…', pt: 'Esta foto…' },
        pistaExtra: { orig: 'هذه الصورة جميلة…!', rom: 'Hādhihi ṣ-ṣūratu jamīlatun…!', pt: 'Esta foto é bonita…!' },
        tons: {
          casual: { orig: 'صورة رائعة فعلاً!', rom: 'Ṣūratun rāʾiʿatun fiʿlan!', pt: 'Foto incrível de verdade!' },
          educado: { orig: 'هذه الصورة جميلة جداً.', rom: 'Hādhihi ṣ-ṣūratu jamīlatun jiddan.', pt: 'Esta foto é muito bonita.' },
          direto: { orig: 'صورة جميلة.', rom: 'Ṣūratun jamīla.', pt: 'Foto bonita.' },
        },
      },
      en: {
        normal: { orig: 'That photo turned out really beautiful!', rom: '', pt: 'Essa foto ficou realmente linda!' },
        simples: { orig: 'This photo is very nice!', rom: '', pt: 'Essa foto está muito bonita!' },
        comeco: { orig: 'This photo is…', rom: '', pt: 'Esta foto é…' },
        pistaExtra: { orig: 'That photo looks really…!', rom: '', pt: 'Essa foto ficou muito…!' },
        tons: {
          casual: { orig: 'Whoa, that shot is gorgeous!', rom: '', pt: 'Uau, essa foto tá incrível!' },
          educado: { orig: 'That is a truly lovely photograph.', rom: '', pt: 'É uma fotografia realmente encantadora.' },
          direto: { orig: 'Great photo!', rom: '', pt: 'Ótima foto!' },
        },
      },
    },
  },
  {
    id: 'perguntar_caminho',
    chaves: ['onde', 'fica', 'caminho', 'chegar', 'estacao', 'estação', 'como', 'vou', 'where', 'station', 'way'],
    frases: ['onde fica a estacao', 'como chego', 'where is the station', 'onde fica'],
    minHits: 2,
    dicaPt: 'Diga o nome do lugar primeiro e feche perguntando "onde fica?" ou "como chegar?".',
    porIdioma: {
      zh: {
        normal: { orig: '请问，去火车站怎么走？', rom: 'Qǐngwèn, qù huǒchēzhàn zěnme zǒu?', pt: 'Com licença, como chego à estação de trem?' },
        simples: { orig: '火车站在哪儿？', rom: 'Huǒchēzhàn zài nǎr?', pt: 'Onde fica a estação de trem?' },
        comeco: { orig: '请问，…', rom: 'Qǐngwèn, …', pt: 'Com licença, …' },
        pistaExtra: { orig: '请问，…在哪儿？', rom: 'Qǐngwèn, … zài nǎr?', pt: 'Com licença, onde fica …?' },
        tons: {
          casual: { orig: '火车站在哪儿呀？', rom: 'Huǒchēzhàn zài nǎr ya?', pt: 'Onde fica a estação?' },
          educado: { orig: '请问，去火车站怎么走？', rom: 'Qǐngwèn, qù huǒchēzhàn zěnme zǒu?', pt: 'Com licença, como vou até a estação?' },
          direto: { orig: '火车站在哪儿？', rom: 'Huǒchēzhàn zài nǎr?', pt: 'Onde fica a estação?' },
        },
      },
      ja: {
        normal: { orig: 'すみません、駅はどこですか？', rom: 'Sumimasen, eki wa doko desu ka?', pt: 'Com licença, onde fica a estação?' },
        simples: { orig: '駅はどこですか？', rom: 'Eki wa doko desu ka?', pt: 'Onde fica a estação?' },
        comeco: { orig: 'すみません、…', rom: 'Sumimasen, …', pt: 'Com licença, …' },
        pistaExtra: { orig: 'すみません、…はどこですか？', rom: 'Sumimasen, … wa doko desu ka?', pt: 'Com licença, onde fica …?' },
        tons: {
          casual: { orig: '駅ってどこ？', rom: 'Eki tte doko?', pt: 'Onde fica a estação?' },
          educado: { orig: 'すみません、駅はどちらですか？', rom: 'Sumimasen, eki wa dochira desu ka?', pt: 'Com licença, para que lado fica a estação?' },
          direto: { orig: '駅はどこですか？', rom: 'Eki wa doko desu ka?', pt: 'Onde fica a estação?' },
        },
      },
      de: {
        normal: { orig: 'Entschuldigung, wie komme ich zum Bahnhof?', rom: '', pt: 'Com licença, como chego à estação?' },
        simples: { orig: 'Wo ist der Bahnhof?', rom: '', pt: 'Onde fica a estação?' },
        comeco: { orig: 'Entschuldigung, wo…', rom: '', pt: 'Com licença, onde…' },
        pistaExtra: { orig: 'Entschuldigung, wo ist…?', rom: '', pt: 'Com licença, onde fica…?' },
        tons: {
          casual: { orig: 'Hey, wo ist hier der Bahnhof?', rom: '', pt: 'Ei, onde fica a estação por aqui?' },
          educado: { orig: 'Entschuldigung, könnten Sie mir den Weg zum Bahnhof sagen?', rom: '', pt: 'Com licença, poderia me dizer o caminho para a estação?' },
          direto: { orig: 'Wo ist der Bahnhof?', rom: '', pt: 'Onde fica a estação?' },
        },
      },
      fr: {
        normal: { orig: 'Excusez-moi, comment aller à la gare ?', rom: '', pt: 'Com licença, como chegar à estação?' },
        simples: { orig: 'Où est la gare ?', rom: '', pt: 'Onde fica a estação?' },
        comeco: { orig: 'Excusez-moi, où…', rom: '', pt: 'Com licença, onde…' },
        pistaExtra: { orig: 'Excusez-moi, où est… ?', rom: '', pt: 'Com licença, onde fica…?' },
        tons: {
          casual: { orig: 'Salut, elle est où la gare ?', rom: '', pt: 'Oi, onde fica a estação?' },
          educado: { orig: 'Excusez-moi, pourriez-vous m’indiquer la gare ?', rom: '', pt: 'Com licença, poderia me indicar a estação?' },
          direto: { orig: 'Où est la gare ?', rom: '', pt: 'Onde fica a estação?' },
        },
      },
      arz: {
        normal: { orig: 'لو سمحت، أروح المحطة إزاي؟', rom: 'Law samaḥt, arūḥ el-maḥaṭṭa ezzāy?', pt: 'Com licença, como eu chego à estação?' },
        simples: { orig: 'المحطة فين؟', rom: 'El-maḥaṭṭa fēn?', pt: 'Onde fica a estação?' },
        comeco: { orig: 'لو سمحت، …', rom: 'Law samaḥt, …', pt: 'Com licença, …' },
        pistaExtra: { orig: 'لو سمحت، … فين؟', rom: 'Law samaḥt, … fēn?', pt: 'Com licença, onde fica …?' },
        tons: {
          casual: { orig: 'هي المحطة فين؟', rom: 'Heyya el-maḥaṭṭa fēn?', pt: 'Onde é a estação?' },
          educado: { orig: 'لو سمحت، ممكن أعرف المحطة فين؟', rom: 'Law samaḥt, momken aʿraf el-maḥaṭṭa fēn?', pt: 'Com licença, posso saber onde fica a estação?' },
          direto: { orig: 'المحطة فين؟', rom: 'El-maḥaṭṭa fēn?', pt: 'Onde fica a estação?' },
        },
      },
      ar: {
        normal: { orig: 'لو سمحت، كيف أصل إلى المحطة؟', rom: 'Law samaḥta, kayfa aṣilu ilā l-maḥaṭṭa?', pt: 'Com licença, como chego à estação?' },
        simples: { orig: 'أين المحطة؟', rom: 'Ayna l-maḥaṭṭa?', pt: 'Onde fica a estação?' },
        comeco: { orig: 'لو سمحت، أين…', rom: 'Law samaḥta, ayna…', pt: 'Com licença, onde…' },
        pistaExtra: { orig: 'لو سمحت، أين تقع…؟', rom: 'Law samaḥta, ayna taqaʿu…?', pt: 'Com licença, onde fica…?' },
        tons: {
          casual: { orig: 'أين المحطة من فضلك؟', rom: 'Ayna l-maḥaṭṭatu min faḍlik?', pt: 'Onde fica a estação, por favor?' },
          educado: { orig: 'من فضلك، هل يمكنك إرشادي إلى المحطة؟', rom: 'Min faḍlika, hal yumkinuka irshādī ilā l-maḥaṭṭa?', pt: 'Por favor, poderia me orientar até a estação?' },
          direto: { orig: 'أين المحطة؟', rom: 'Ayna l-maḥaṭṭa?', pt: 'Onde fica a estação?' },
        },
      },
      en: {
        normal: { orig: 'Excuse me, how do I get to the station?', rom: '', pt: 'Com licença, como eu chego à estação?' },
        simples: { orig: 'Sorry, where is the station?', rom: '', pt: 'Com licença, onde fica a estação?' },
        comeco: { orig: 'Sorry, where is…', rom: '', pt: 'Com licença, onde fica…' },
        pistaExtra: { orig: 'Excuse me, how do I get to…?', rom: '', pt: 'Com licença, como chego a…?' },
        tons: {
          casual: { orig: 'Hey, where’s the station?', rom: '', pt: 'Ei, onde fica a estação?' },
          educado: { orig: 'Excuse me, could you tell me the way to the station?', rom: '', pt: 'Com licença, poderia me dizer o caminho para a estação?' },
          direto: { orig: 'Where is the station?', rom: '', pt: 'Onde fica a estação?' },
        },
      },
    },
  },
  {
    id: 'pedir_preco',
    chaves: ['quanto', 'custa', 'preco', 'preço', 'pagar', 'how', 'much', 'cost'],
    frases: ['quanto custa', 'how much is it', 'cuanto cuesta'],
    minHits: 2,
    dicaPt: 'Aponte o item ou comece perguntando o valor.',
    porIdioma: {
      zh: {
        normal: { orig: '请问，这个多少钱？可以扫码吗？', rom: 'Qǐngwèn, zhège duōshao qián? Kěyǐ sǎo mǎ ma?', pt: 'Com licença, quanto custa isto? Posso pagar com QR?' },
        simples: { orig: '这个多少钱？', rom: 'Zhège duōshao qián?', pt: 'Quanto custa isto?' },
        comeco: { orig: '这个…', rom: 'Zhège…', pt: 'Isto…' },
        pistaExtra: { orig: '这个多少…？', rom: 'Zhège duōshao…?', pt: 'Isto quanto…?' },
        tons: {
          casual: { orig: '这个多少钱呀？', rom: 'Zhège duōshao qián ya?', pt: 'Quanto tá esse?' },
          educado: { orig: '请问，这个多少钱？', rom: 'Qǐngwèn, zhège duōshao qián?', pt: 'Com licença, quanto custa isto?' },
          direto: { orig: '多少钱？', rom: 'Duōshao qián?', pt: 'Quanto custa?' },
        },
      },
      ja: {
        normal: { orig: 'すみません、これはいくらですか？', rom: 'Sumimasen, kore wa ikura desu ka?', pt: 'Com licença, quanto custa isto?' },
        simples: { orig: 'これはいくらですか？', rom: 'Kore wa ikura desu ka?', pt: 'Quanto custa isto?' },
        comeco: { orig: 'これは…', rom: 'Kore wa…', pt: 'Isto…' },
        pistaExtra: { orig: 'これはいくら…ですか？', rom: 'Kore wa ikura … desu ka?', pt: 'Quanto custa isto?' },
        tons: {
          casual: { orig: 'これ、いくら？', rom: 'Kore, ikura?', pt: 'Quanto é isso?' },
          educado: { orig: 'すみません、こちらはおいくらですか？', rom: 'Sumimasen, kochira wa oikura desu ka?', pt: 'Com licença, quanto custa este item?' },
          direto: { orig: 'いくらですか？', rom: 'Ikura desu ka?', pt: 'Quanto custa?' },
        },
      },
      de: {
        normal: { orig: 'Entschuldigung, was kostet das?', rom: '', pt: 'Com licença, quanto custa isto?' },
        simples: { orig: 'Was kostet das?', rom: '', pt: 'Quanto custa isto?' },
        comeco: { orig: 'Was kostet…', rom: '', pt: 'Quanto custa…' },
        pistaExtra: { orig: 'Entschuldigung, was kostet…?', rom: '', pt: 'Com licença, quanto custa…?' },
        tons: {
          casual: { orig: 'Was kostet das hier?', rom: '', pt: 'Quanto tá isso aqui?' },
          educado: { orig: 'Entschuldigung, wie viel kostet das bitte?', rom: '', pt: 'Com licença, quanto custa isto, por favor?' },
          direto: { orig: 'Was kostet das?', rom: '', pt: 'Quanto custa?' },
        },
      },
      fr: {
        normal: { orig: 'Excusez-moi, ça coûte combien ?', rom: '', pt: 'Com licença, quanto custa isto?' },
        simples: { orig: 'C’est combien ?', rom: '', pt: 'Quanto é?' },
        comeco: { orig: 'C’est combien…', rom: '', pt: 'Quanto é…' },
        pistaExtra: { orig: 'Excusez-moi, combien coûte… ?', rom: '', pt: 'Com licença, quanto custa…?' },
        tons: {
          casual: { orig: 'C’est combien ça ?', rom: '', pt: 'Quanto é isso?' },
          educado: { orig: 'Excusez-moi, quel est le prix, s’il vous plaît ?', rom: '', pt: 'Com licença, qual é o preço, por favor?' },
          direto: { orig: 'Combien ça coûte ?', rom: '', pt: 'Quanto custa?' },
        },
      },
      arz: {
        normal: { orig: 'لو سمحت، ده بكام؟', rom: 'Law samaḥt, da bekām?', pt: 'Com licença, quanto custa isto?' },
        simples: { orig: 'ده بكام؟', rom: 'Da bekām?', pt: 'Quanto custa isto?' },
        comeco: { orig: 'ده…', rom: 'Da…', pt: 'Isto…' },
        pistaExtra: { orig: 'لو سمحت، … بكام؟', rom: 'Law samaḥt, … bekām?', pt: 'Com licença, quanto é …?' },
        tons: {
          casual: { orig: 'بكام ده؟', rom: 'Bekām da?', pt: 'Quanto tá isso?' },
          educado: { orig: 'لو سمحت، ده بكام؟', rom: 'Law samaḥt, da bekām?', pt: 'Com licença, quanto custa isto?' },
          direto: { orig: 'بكام؟', rom: 'Bekām?', pt: 'Quanto custa?' },
        },
      },
      ar: {
        normal: { orig: 'من فضلك، كم سعر هذا؟', rom: 'Min faḍlika, kam siʿru hādhā?', pt: 'Por favor, qual o preço disto?' },
        simples: { orig: 'بكم هذا؟', rom: 'Bi-kam hādhā?', pt: 'Quanto custa isto?' },
        comeco: { orig: 'بكم…', rom: 'Bi-kam…', pt: 'Quanto custa…' },
        pistaExtra: { orig: 'من فضلك، بكم…؟', rom: 'Min faḍlika, bi-kam…?', pt: 'Por favor, quanto custa…?' },
        tons: {
          casual: { orig: 'بكم هذا؟', rom: 'Bi-kam hādhā?', pt: 'Quanto custa isso?' },
          educado: { orig: 'من فضلك، كم سعر هذا؟', rom: 'Min faḍlika, kam siʿru hādhā?', pt: 'Por favor, qual o preço disto?' },
          direto: { orig: 'كم السعر؟', rom: 'Kam as-siʿr?', pt: 'Qual o preço?' },
        },
      },
      en: {
        normal: { orig: 'Excuse me, how much is this?', rom: '', pt: 'Com licença, quanto custa isto?' },
        simples: { orig: 'How much is this?', rom: '', pt: 'Quanto custa isto?' },
        comeco: { orig: 'How much is…', rom: '', pt: 'Quanto custa…' },
        pistaExtra: { orig: 'Excuse me, how much is…?', rom: '', pt: 'Com licença, quanto custa…?' },
        tons: {
          casual: { orig: 'How much is this one?', rom: '', pt: 'Quanto é esse aqui?' },
          educado: { orig: 'Excuse me, could you tell me how much this is?', rom: '', pt: 'Com licença, poderia me dizer quanto custa isto?' },
          direto: { orig: 'How much?', rom: '', pt: 'Quanto custa?' },
        },
      },
    },
  },
  {
    id: 'pedir_devagar',
    chaves: ['devagar', 'repetir', 'entendi', 'nao', 'slowly', 'again', 'repeat'],
    frases: ['pode falar mais devagar', 'nao entendi', 'fala mais devagar', 'speak slower'],
    minHits: 2,
    dicaPt: 'Peça com educação para falar mais devagar ou repetir.',
    porIdioma: {
      zh: {
        normal: { orig: '不好意思，可以慢慢说吗？', rom: 'Bù hǎoyìsi, kěyǐ mànmàn shuō ma?', pt: 'Desculpa, pode falar mais devagar?' },
        simples: { orig: '请慢慢说。', rom: 'Qǐng mànmàn shuō.', pt: 'Por favor, fale devagar.' },
        comeco: { orig: '请慢慢…', rom: 'Qǐng mànmàn…', pt: 'Por favor, devagar…' },
        pistaExtra: { orig: '可以慢慢…吗？', rom: 'Kěyǐ mànmàn … ma?', pt: 'Pode … devagar?' },
        tons: {
          casual: { orig: '慢一点儿说吧，我没听清！', rom: 'Màn yìdiǎnr shuō ba, wǒ méi tīngqīng!', pt: 'Fala mais devagar, não entendi direito!' },
          educado: { orig: '不好意思，请您慢慢说可以吗？', rom: 'Bù hǎoyìsi, qǐng nín mànmàn shuō kěyǐ ma?', pt: 'Desculpa, poderia falar mais devagar, por favor?' },
          direto: { orig: '请慢慢说。', rom: 'Qǐng mànmàn shuō.', pt: 'Fale devagar, por favor.' },
        },
      },
      ja: {
        normal: { orig: 'すみません、もう少しゆっくり話してください。', rom: 'Sumimasen, mō sukoshi yukkuri hanashite kudasai.', pt: 'Desculpa, fale um pouco mais devagar, por favor.' },
        simples: { orig: 'ゆっくりお願いします。', rom: 'Yukkuri onegai shimasu.', pt: 'Mais devagar, por favor.' },
        comeco: { orig: 'すみません、ゆっくり…', rom: 'Sumimasen, yukkuri…', pt: 'Desculpa, devagar…' },
        pistaExtra: { orig: 'もう少しゆっくり…ください。', rom: 'Mō sukoshi yukkuri … kudasai.', pt: 'Um pouco mais devagar, por favor…' },
        tons: {
          casual: { orig: 'ごめん、もうちょっとゆっくり言って！', rom: 'Gomen, mō chotto yukkuri itte!', pt: 'Desculpa, fala um pouquinho mais devagar!' },
          educado: { orig: 'すみませんが、もう少しゆっくり話していただけますか？', rom: 'Sumimasen ga, mō sukoshi yukkuri hanashite itadakemasu ka?', pt: 'Com licença, poderia falar um pouco mais devagar?' },
          direto: { orig: 'ゆっくりお願いします。', rom: 'Yukkuri onegai shimasu.', pt: 'Mais devagar, por favor.' },
        },
      },
      de: {
        normal: { orig: 'Entschuldigung, kannst du bitte etwas langsamer sprechen?', rom: '', pt: 'Desculpa, você pode falar um pouco mais devagar?' },
        simples: { orig: 'Langsamer, bitte.', rom: '', pt: 'Mais devagar, por favor.' },
        comeco: { orig: 'Entschuldigung, bitte…', rom: '', pt: 'Desculpa, por favor…' },
        pistaExtra: { orig: 'Kannst du bitte etwas langsamer…?', rom: '', pt: 'Pode, por favor, um pouco mais devagar…?' },
        tons: {
          casual: { orig: 'Sorry, kannst du kurz langsamer reden?', rom: '', pt: 'Foi mal, pode falar mais devagar?' },
          educado: { orig: 'Entschuldigung, könnten Sie bitte etwas langsamer sprechen?', rom: '', pt: 'Com licença, poderia falar um pouco mais devagar?' },
          direto: { orig: 'Bitte langsamer sprechen.', rom: '', pt: 'Fale mais devagar, por favor.' },
        },
      },
      fr: {
        normal: { orig: 'Pardon, tu peux parler un peu plus lentement ?', rom: '', pt: 'Desculpa, pode falar um pouco mais devagar?' },
        simples: { orig: 'Plus lentement, s’il te plaît.', rom: '', pt: 'Mais devagar, por favor.' },
        comeco: { orig: 'Pardon, tu peux…', rom: '', pt: 'Desculpa, você pode…' },
        pistaExtra: { orig: 'Pardon, plus lentement… ?', rom: '', pt: 'Desculpa, mais devagar…?' },
        tons: {
          casual: { orig: 'Pardon, tu peux ralentir un peu ?', rom: '', pt: 'Desculpa, pode falar um pouco mais devagar?' },
          educado: { orig: 'Excusez-moi, pourriez-vous parler un peu plus lentement ?', rom: '', pt: 'Com licença, poderia falar um pouco mais devagar?' },
          direto: { orig: 'Plus lentement, s’il vous plaît.', rom: '', pt: 'Mais devagar, por favor.' },
        },
      },
      arz: {
        normal: { orig: 'معلش، ممكن تتكلمي شوية شوية؟', rom: 'Maʿlesh, momken tetkallemi shwayya shwayya?', pt: 'Desculpa, pode falar mais devagar?' },
        simples: { orig: 'شوية شوية لو سمحتي.', rom: 'Shwayya shwayya law samaḥti.', pt: 'Devagar, por favor.' },
        comeco: { orig: 'معلش، ممكن…', rom: 'Maʿlesh, momken…', pt: 'Desculpa, pode…' },
        pistaExtra: { orig: 'ممكن شوية شوية…؟', rom: 'Momken shwayya shwayya…?', pt: 'Pode devagar…?' },
        tons: {
          casual: { orig: 'استني، شوية شوية عشان أفهم!', rom: 'Estanni, shwayya shwayya ʿashān afham!', pt: 'Espera, vai devagar pra eu entender!' },
          educado: { orig: 'لو سمحتي، ممكن تتكلمي بالراحة شوية؟', rom: 'Law samaḥti, momken tetkallemi bel-rāḥa shwayya?', pt: 'Por favor, poderia falar um pouco mais devagar?' },
          direto: { orig: 'شوية شوية لو سمحتي.', rom: 'Shwayya shwayya law samaḥti.', pt: 'Mais devagar, por favor.' },
        },
      },
      ar: {
        normal: { orig: 'عفواً، هل يمكنك التحدث ببطء أكثر؟', rom: 'ʿAfwan, hal yumkinuki t-taḥadduthu bi-buṭʾin akthar?', pt: 'Desculpa, pode falar mais devagar?' },
        simples: { orig: 'ببطء من فضلك.', rom: 'Bi-buṭʾin min faḍlik.', pt: 'Devagar, por favor.' },
        comeco: { orig: 'عفواً، هل يمكنك…', rom: 'ʿAfwan, hal yumkinuki…', pt: 'Desculpa, pode…' },
        pistaExtra: { orig: 'هل يمكنك التحدث…؟', rom: 'Hal yumkinuki t-taḥadduthu…?', pt: 'Você pode falar…?' },
        tons: {
          casual: { orig: 'تكلّمي ببطء من فضلك.', rom: 'Takallamī bi-buṭʾin min faḍlik.', pt: 'Fala devagar, por favor.' },
          educado: { orig: 'عفواً، هل يمكنك التحدث ببطء أكثر من فضلك؟', rom: 'ʿAfwan, hal yumkinuki t-taḥadduthu bi-buṭʾin akthara min faḍlik?', pt: 'Com licença, poderia falar mais devagar, por favor?' },
          direto: { orig: 'ببطء أكثر، من فضلك.', rom: 'Bi-buṭʾin akthar, min faḍlik.', pt: 'Mais devagar, por favor.' },
        },
      },
      en: {
        normal: { orig: 'Sorry, could you speak a bit more slowly?', rom: '', pt: 'Desculpa, você pode falar um pouco mais devagar?' },
        simples: { orig: 'Slower, please.', rom: '', pt: 'Mais devagar, por favor.' },
        comeco: { orig: 'Sorry, could you…', rom: '', pt: 'Desculpa, você pode…' },
        pistaExtra: { orig: 'Sorry, could you speak…?', rom: '', pt: 'Desculpa, você pode falar…?' },
        tons: {
          casual: { orig: 'Sorry, mind slowing down a bit?', rom: '', pt: 'Foi mal, pode ir um pouquinho mais devagar?' },
          educado: { orig: 'Excuse me, would you mind speaking a little more slowly?', rom: '', pt: 'Com licença, se importaria de falar um pouco mais devagar?' },
          direto: { orig: 'Please speak more slowly.', rom: '', pt: 'Fale mais devagar, por favor.' },
        },
      },
    },
  },
  {
    id: 'pedir_comida',
    chaves: ['quero', 'comer', 'pedir', 'paomo', 'cha', 'cafe', 'comida', 'bebida', 'tigela', 'order', 'want', 'eat', 'drink'],
    frases: ['quero comer', 'quero um cafe', 'quero um cha', 'uma tigela', 'sem pimenta'],
    minHits: 2,
    dicaPt: 'Use a fórmula de pedido e encaixe o nome da comida ou bebida.',
    porIdioma: {
      zh: {
        normal: { orig: '我要一碗羊肉泡馍，不要辣的。', rom: 'Wǒ yào yì wǎn yángròu pàomó, bú yào là de.', pt: 'Quero uma tigela de paomo de carneiro, sem pimenta.' },
        simples: { orig: '我要一碗泡馍。', rom: 'Wǒ yào yì wǎn pàomó.', pt: 'Quero uma tigela de paomo.' },
        comeco: { orig: '我要…', rom: 'Wǒ yào…', pt: 'Eu quero…' },
        pistaExtra: { orig: '我要一个/一碗…', rom: 'Wǒ yào yí gè / yì wǎn…', pt: 'Quero um / uma tigela de…' },
        tons: {
          casual: { orig: '给我来一碗泡馍吧！', rom: 'Gěi wǒ lái yì wǎn pàomó ba!', pt: 'Me vê uma tigela de paomo!' },
          educado: { orig: '你好，请问我要一碗泡馍。', rom: 'Nǐ hǎo, qǐngwèn wǒ yào yì wǎn pàomó.', pt: 'Olá, por favor, eu gostaria de uma tigela de paomo.' },
          direto: { orig: '一碗泡馍，不要辣。', rom: 'Yì wǎn pàomó, bú yào là.', pt: 'Uma tigela de paomo, sem pimenta.' },
        },
      },
      ja: {
        normal: { orig: 'すみません、お茶をひとつお願いします。', rom: 'Sumimasen, ocha o hitotsu onegai shimasu.', pt: 'Com licença, um chá, por favor.' },
        simples: { orig: 'お茶をください。', rom: 'Ocha o kudasai.', pt: 'Um chá, por favor.' },
        comeco: { orig: 'すみません、…', rom: 'Sumimasen, …', pt: 'Com licença, …' },
        pistaExtra: { orig: '…をください。', rom: '… o kudasai.', pt: '… por favor.' },
        tons: {
          casual: { orig: 'お茶ひとつちょうだい！', rom: 'Ocha hitotsu chōdai!', pt: 'Me vê um chá!' },
          educado: { orig: 'お茶をひとつお願いできますか？', rom: 'Ocha o hitotsu onegai dekimasu ka?', pt: 'Poderia pedir um chá, por favor?' },
          direto: { orig: 'お茶をください。', rom: 'Ocha o kudasai.', pt: 'Um chá, por favor.' },
        },
      },
      de: {
        normal: { orig: 'Ich möchte gern einen Kaffee, bitte.', rom: '', pt: 'Eu gostaria de um café, por favor.' },
        simples: { orig: 'Einen Kaffee, bitte.', rom: '', pt: 'Um café, por favor.' },
        comeco: { orig: 'Ich möchte…', rom: '', pt: 'Eu gostaria de…' },
        pistaExtra: { orig: 'Ich möchte gern …, bitte.', rom: '', pt: 'Eu gostaria de …, por favor.' },
        tons: {
          casual: { orig: 'Ich nehme einen Kaffee, bitte!', rom: '', pt: 'Vou querer um café, por favor!' },
          educado: { orig: 'Ich hätte gern einen Kaffee, bitte.', rom: '', pt: 'Eu gostaria de um café, por favor.' },
          direto: { orig: 'Einen Kaffee, bitte.', rom: '', pt: 'Um café, por favor.' },
        },
      },
      fr: {
        normal: { orig: 'Je voudrais un café, s’il vous plaît.', rom: '', pt: 'Eu gostaria de um café, por favor.' },
        simples: { orig: 'Un café, s’il vous plaît.', rom: '', pt: 'Um café, por favor.' },
        comeco: { orig: 'Je voudrais…', rom: '', pt: 'Eu gostaria de…' },
        pistaExtra: { orig: 'Je voudrais …, s’il vous plaît.', rom: '', pt: 'Eu gostaria de …, por favor.' },
        tons: {
          casual: { orig: 'Je vais prendre un café, merci !', rom: '', pt: 'Vou querer um café, obrigado!' },
          educado: { orig: 'Bonjour, je voudrais un café, s’il vous plaît.', rom: '', pt: 'Olá, eu gostaria de um café, por favor.' },
          direto: { orig: 'Un café, s’il vous plaît.', rom: '', pt: 'Um café, por favor.' },
        },
      },
      arz: {
        normal: { orig: 'عايز كوباية شاي لو سمحت.', rom: 'ʿĀyez kubbāyet shāy law samaḥt.', pt: 'Quero um copo de chá, por favor.' },
        simples: { orig: 'شاي لو سمحت.', rom: 'Shāy law samaḥt.', pt: 'Chá, por favor.' },
        comeco: { orig: 'عايز…', rom: 'ʿĀyez…', pt: 'Quero…' },
        pistaExtra: { orig: 'عايز … لو سمحت.', rom: 'ʿĀyez … law samaḥt.', pt: 'Quero …, por favor.' },
        tons: {
          casual: { orig: 'واحد شاي يا باشا!', rom: 'Wāḥed shāy ya bāsha!', pt: 'Um chá aí, chefia!' },
          educado: { orig: 'لو سمحت، ممكن كوباية شاي؟', rom: 'Law samaḥt, momken kubbāyet shāy?', pt: 'Por favor, poderia trazer um copo de chá?' },
          direto: { orig: 'شاي لو سمحت.', rom: 'Shāy law samaḥt.', pt: 'Chá, por favor.' },
        },
      },
      ar: {
        normal: { orig: 'أريد كوباً من الشاي من فضلك.', rom: 'Urīdu kūban mina sh-shāyi min faḍlik.', pt: 'Quero uma xícara de chá, por favor.' },
        simples: { orig: 'شاياً من فضلك.', rom: 'Shāyan min faḍlik.', pt: 'Chá, por favor.' },
        comeco: { orig: 'أريد…', rom: 'Urīdu…', pt: 'Quero…' },
        pistaExtra: { orig: 'أريد … من فضلك.', rom: 'Urīdu … min faḍlik.', pt: 'Quero …, por favor.' },
        tons: {
          casual: { orig: 'كوب شاي من فضلك.', rom: 'Kūb shāy min faḍlik.', pt: 'Um chá, por favor.' },
          educado: { orig: 'من فضلك، هل يمكنني الحصول على كوب شاي؟', rom: 'Min faḍlika, hal yumkinunī l-ḥuṣūlu ʿalā kūbi shāy?', pt: 'Por favor, poderia pedir uma xícara de chá?' },
          direto: { orig: 'أريد شاياً.', rom: 'Urīdu shāyan.', pt: 'Quero chá.' },
        },
      },
      en: {
        normal: { orig: 'Could I get a cup of tea, please?', rom: '', pt: 'Posso pedir uma xícara de chá, por favor?' },
        simples: { orig: 'A tea, please.', rom: '', pt: 'Um chá, por favor.' },
        comeco: { orig: 'Could I get…', rom: '', pt: 'Posso pedir…' },
        pistaExtra: { orig: 'Could I get …, please?', rom: '', pt: 'Posso pedir …, por favor?' },
        tons: {
          casual: { orig: 'Can I grab a tea, please?', rom: '', pt: 'Pode me ver um chá, por favor?' },
          educado: { orig: 'Could I please have a cup of tea?', rom: '', pt: 'Poderia me trazer uma xícara de chá, por favor?' },
          direto: { orig: 'A cup of tea, please.', rom: '', pt: 'Uma xícara de chá, por favor.' },
        },
      },
    },
  },
  {
    id: 'agradecer',
    chaves: ['obrigado', 'obrigada', 'valeu', 'agradeço', 'thank', 'thanks', 'gracias', 'merci', 'danke'],
    frases: ['muito obrigado', 'muito obrigada', 'thank you', 'obrigado'],
    minHits: 1,
    dicaPt: 'Agradeça de forma natural para encerrar ou responder ao gesto.',
    porIdioma: {
      zh: {
        normal: { orig: '非常感谢你！', rom: 'Fēicháng gǎnxiè nǐ!', pt: 'Muito obrigado a você!' },
        simples: { orig: '谢谢你！', rom: 'Xièxie nǐ!', pt: 'Obrigado!' },
        comeco: { orig: '谢谢…', rom: 'Xièxie…', pt: 'Obrigado…' },
        pistaExtra: { orig: '太谢谢你了！', rom: 'Tài xièxie nǐ le!', pt: 'Muito obrigado mesmo!' },
        tons: {
          casual: { orig: '谢啦！', rom: 'Xiè la!', pt: 'Valeu!' },
          educado: { orig: '非常感谢您！', rom: 'Fēicháng gǎnxiè nín!', pt: 'Muito obrigado!' },
          direto: { orig: '谢谢！', rom: 'Xièxie!', pt: 'Obrigado!' },
        },
      },
      ja: {
        normal: { orig: 'ありがとうございます！', rom: 'Arigatō gozaimasu!', pt: 'Muito obrigado!' },
        simples: { orig: 'ありがとう！', rom: 'Arigatō!', pt: 'Obrigado!' },
        comeco: { orig: 'ありがとう…', rom: 'Arigatō…', pt: 'Obrigado…' },
        pistaExtra: { orig: '本当にありがとう…！', rom: 'Hontō ni arigatō…!', pt: 'Muito obrigado mesmo…!' },
        tons: {
          casual: { orig: 'ありがとう！', rom: 'Arigatō!', pt: 'Valeu!' },
          educado: { orig: '本当にありがとうございます。', rom: 'Hontō ni arigatō gozaimasu.', pt: 'Muito obrigado mesmo.' },
          direto: { orig: 'ありがとうございます。', rom: 'Arigatō gozaimasu.', pt: 'Obrigado.' },
        },
      },
      de: {
        normal: { orig: 'Vielen Dank für deine Hilfe!', rom: '', pt: 'Muito obrigado pela sua ajuda!' },
        simples: { orig: 'Vielen Dank!', rom: '', pt: 'Muito obrigado!' },
        comeco: { orig: 'Vielen Dank…', rom: '', pt: 'Muito obrigado…' },
        pistaExtra: { orig: 'Vielen Dank für…!', rom: '', pt: 'Muito obrigado por…!' },
        tons: {
          casual: { orig: 'Danke dir!', rom: '', pt: 'Valeu!' },
          educado: { orig: 'Herzlichen Dank!', rom: '', pt: 'Muitíssimo obrigado!' },
          direto: { orig: 'Danke!', rom: '', pt: 'Obrigado!' },
        },
      },
      fr: {
        normal: { orig: 'Merci beaucoup pour ton aide !', rom: '', pt: 'Muito obrigado pela sua ajuda!' },
        simples: { orig: 'Merci beaucoup !', rom: '', pt: 'Muito obrigado!' },
        comeco: { orig: 'Merci…', rom: '', pt: 'Obrigado…' },
        pistaExtra: { orig: 'Merci beaucoup pour… !', rom: '', pt: 'Muito obrigado por…!' },
        tons: {
          casual: { orig: 'Merci trop !', rom: '', pt: 'Valeu demais!' },
          educado: { orig: 'Je vous remercie beaucoup.', rom: '', pt: 'Agradeço-lhe muito.' },
          direto: { orig: 'Merci !', rom: '', pt: 'Obrigado!' },
        },
      },
      arz: {
        normal: { orig: 'شكراً جزيلاً على مساعدتك!', rom: 'Shukran gazīlan ʿala musāʿadtek!', pt: 'Muito obrigado pela sua ajuda!' },
        simples: { orig: 'شكراً أوي!', rom: 'Shukran awi!', pt: 'Muito obrigado!' },
        comeco: { orig: 'شكراً…', rom: 'Shukran…', pt: 'Obrigado…' },
        pistaExtra: { orig: 'شكراً أوي على…!', rom: 'Shukran awi ʿala…!', pt: 'Muito obrigado por…!' },
        tons: {
          casual: { orig: 'تسلمي، شكراً أوي!', rom: 'Teslami, shukran awi!', pt: 'Valeu demais!' },
          educado: { orig: 'متشكر جداً لحضرتك.', rom: 'Motashakker geddan le-ḥaḍretek.', pt: 'Muito obrigado ao senhor/à senhora.' },
          direto: { orig: 'شكراً!', rom: 'Shukran!', pt: 'Obrigado!' },
        },
      },
      ar: {
        normal: { orig: 'شكراً جزيلاً على مساعدتك!', rom: 'Shukran jazīlan ʿalā musāʿadatik!', pt: 'Muito obrigado pela sua ajuda!' },
        simples: { orig: 'شكراً جزيلاً!', rom: 'Shukran jazīlan!', pt: 'Muito obrigado!' },
        comeco: { orig: 'شكراً…', rom: 'Shukran…', pt: 'Obrigado…' },
        pistaExtra: { orig: 'شكراً جزيلاً على…!', rom: 'Shukran jazīlan ʿalā…!', pt: 'Muito obrigado por…!' },
        tons: {
          casual: { orig: 'شكراً لك!', rom: 'Shukran lak!', pt: 'Obrigado!' },
          educado: { orig: 'أشكرك شكراً جزيلاً.', rom: 'Ashkuruka shukran jazīlan.', pt: 'Agradeço muito.' },
          direto: { orig: 'شكراً.', rom: 'Shukran.', pt: 'Obrigado.' },
        },
      },
      en: {
        normal: { orig: 'Thank you so much for your help!', rom: '', pt: 'Muito obrigado pela sua ajuda!' },
        simples: { orig: 'Thank you so much!', rom: '', pt: 'Muito obrigado!' },
        comeco: { orig: 'Thanks so much…', rom: '', pt: 'Muito obrigado…' },
        pistaExtra: { orig: 'Thank you so much for…!', rom: '', pt: 'Muito obrigado por…!' },
        tons: {
          casual: { orig: 'Cheers, thanks a million!', rom: '', pt: 'Valeu demais!' },
          educado: { orig: 'Thank you very much indeed.', rom: '', pt: 'Muitíssimo obrigado.' },
          direto: { orig: 'Thanks!', rom: '', pt: 'Obrigado!' },
        },
      },
    },
  },
  {
    id: 'saudar_apresentar',
    chaves: ['ola', 'oi', 'bom', 'dia', 'nome', 'chamo', 'brasil', 'hello', 'hi', 'name', 'brazil'],
    frases: ['meu nome e', 'sou do brasil', 'bom dia', 'hello my name is'],
    minHits: 2,
    dicaPt: 'Cumprimente primeiro e depois diga de onde você vem ou seu nome.',
    porIdioma: {
      zh: {
        normal: { orig: '你好！我是从巴西来的。', rom: 'Nǐ hǎo! Wǒ shì cóng Bāxī lái de.', pt: 'Olá! Eu vim do Brasil.' },
        simples: { orig: '你好！我是巴西人。', rom: 'Nǐ hǎo! Wǒ shì Bāxī rén.', pt: 'Olá! Eu sou brasileiro.' },
        comeco: { orig: '你好！我是…', rom: 'Nǐ hǎo! Wǒ shì…', pt: 'Olá! Eu sou…' },
        pistaExtra: { orig: '你好！我从…来。', rom: 'Nǐ hǎo! Wǒ cóng … lái.', pt: 'Olá! Eu venho de…' },
        tons: {
          casual: { orig: '嗨！我从巴西来的！', rom: 'Hāi! Wǒ cóng Bāxī lái de!', pt: 'Oi! Vim do Brasil!' },
          educado: { orig: '您好！很高兴认识您，我是巴西人。', rom: 'Nín hǎo! Hěn gāoxìng rènshi nín, wǒ shì Bāxī rén.', pt: 'Olá! Muito prazer, sou brasileiro.' },
          direto: { orig: '你好，我是巴西人。', rom: 'Nǐ hǎo, wǒ shì Bāxī rén.', pt: 'Olá, sou brasileiro.' },
        },
      },
      ja: {
        normal: { orig: 'こんにちは！ブラジルから来ました。', rom: 'Konnichiwa! Burajiru kara kimashita.', pt: 'Olá! Vim do Brasil.' },
        simples: { orig: 'こんにちは！ブラジル人です。', rom: 'Konnichiwa! Burajirujin desu.', pt: 'Olá! Sou brasileiro.' },
        comeco: { orig: 'こんにちは！わたしは…', rom: 'Konnichiwa! Watashi wa…', pt: 'Olá! Eu sou…' },
        pistaExtra: { orig: 'こんにちは！…から来ました。', rom: 'Konnichiwa! … kara kimashita.', pt: 'Olá! Vim de…' },
        tons: {
          casual: { orig: 'こんにちは！ブラジルから来たよ！', rom: 'Konnichiwa! Burajiru kara kita yo!', pt: 'Oi! Vim do Brasil!' },
          educado: { orig: 'はじめまして。ブラジルから参りました。', rom: 'Hajimemashite. Burajiru kara mairimashita.', pt: 'Muito prazer. Vim do Brasil.' },
          direto: { orig: 'ブラジルから来ました。', rom: 'Burajiru kara kimashita.', pt: 'Vim do Brasil.' },
        },
      },
      de: {
        normal: { orig: 'Hallo! Ich komme aus Brasilien.', rom: '', pt: 'Olá! Eu venho do Brasil.' },
        simples: { orig: 'Hallo! Ich bin aus Brasilien.', rom: '', pt: 'Olá! Sou do Brasil.' },
        comeco: { orig: 'Hallo! Ich komme…', rom: '', pt: 'Olá! Eu venho…' },
        pistaExtra: { orig: 'Hallo! Ich komme aus…', rom: '', pt: 'Olá! Eu venho de…' },
        tons: {
          casual: { orig: 'Hi! Ich bin aus Brasilien!', rom: '', pt: 'Oi! Sou do Brasil!' },
          educado: { orig: 'Guten Tag! Ich komme aus Brasilien, freut mich.', rom: '', pt: 'Bom dia! Venho do Brasil, prazer.' },
          direto: { orig: 'Hallo, ich komme aus Brasilien.', rom: '', pt: 'Olá, venho do Brasil.' },
        },
      },
      fr: {
        normal: { orig: 'Bonjour ! Je viens du Brésil.', rom: '', pt: 'Olá! Eu venho do Brasil.' },
        simples: { orig: 'Bonjour ! Je suis brésilien.', rom: '', pt: 'Olá! Sou brasileiro.' },
        comeco: { orig: 'Bonjour ! Je viens…', rom: '', pt: 'Olá! Eu venho…' },
        pistaExtra: { orig: 'Bonjour ! Je viens de…', rom: '', pt: 'Olá! Eu venho de…' },
        tons: {
          casual: { orig: 'Salut ! Moi je viens du Brésil !', rom: '', pt: 'Oi! Eu venho do Brasil!' },
          educado: { orig: 'Bonjour, enchanté ! Je viens du Brésil.', rom: '', pt: 'Olá, prazer! Venho do Brasil.' },
          direto: { orig: 'Bonjour, je viens du Brésil.', rom: '', pt: 'Olá, venho do Brasil.' },
        },
      },
      arz: {
        normal: { orig: 'أهلاً! أنا من البرازيل.', rom: 'Ahlan! Ana men el-Barāzīl.', pt: 'Olá! Eu sou do Brasil.' },
        simples: { orig: 'أهلاً! أنا برازيلي.', rom: 'Ahlan! Ana Barāzīli.', pt: 'Olá! Sou brasileiro.' },
        comeco: { orig: 'أهلاً! أنا…', rom: 'Ahlan! Ana…', pt: 'Olá! Eu sou…' },
        pistaExtra: { orig: 'أهلاً! أنا من…', rom: 'Ahlan! Ana men…', pt: 'Olá! Eu sou de…' },
        tons: {
          casual: { orig: 'أهلاً! أنا جاي من البرازيل!', rom: 'Ahlan! Ana gāy men el-Barāzīl!', pt: 'Oi! Vim do Brasil!' },
          educado: { orig: 'أهلاً وسهلاً! تشرفنا، أنا من البرازيل.', rom: 'Ahlan wa sahlan! Tasharrafna, ana men el-Barāzīl.', pt: 'Olá! Prazer em conhecer, sou do Brasil.' },
          direto: { orig: 'أهلاً، أنا من البرازيل.', rom: 'Ahlan, ana men el-Barāzīl.', pt: 'Olá, sou do Brasil.' },
        },
      },
      ar: {
        normal: { orig: 'مرحباً! أنا من البرازيل.', rom: 'Marḥaban! Anā mina l-Barāzīl.', pt: 'Olá! Eu sou do Brasil.' },
        simples: { orig: 'مرحباً! أنا برازيلي.', rom: 'Marḥaban! Anā Barāzīlī.', pt: 'Olá! Sou brasileiro.' },
        comeco: { orig: 'مرحباً! أنا…', rom: 'Marḥaban! Anā…', pt: 'Olá! Eu sou…' },
        pistaExtra: { orig: 'مرحباً! أنا من…', rom: 'Marḥaban! Anā min…', pt: 'Olá! Eu sou de…' },
        tons: {
          casual: { orig: 'مرحباً! أنا من البرازيل.', rom: 'Marḥaban! Anā mina l-Barāzīl.', pt: 'Olá! Sou do Brasil.' },
          educado: { orig: 'مرحباً، تشرّفت بمعرفتك! أنا من البرازيل.', rom: 'Marḥaban, tasharraftu bi-maʿrifatik! Anā mina l-Barāzīl.', pt: 'Olá, prazer em conhecê-lo! Sou do Brasil.' },
          direto: { orig: 'أنا من البرازيل.', rom: 'Anā mina l-Barāzīl.', pt: 'Sou do Brasil.' },
        },
      },
      en: {
        normal: { orig: 'Hi! I’m from Brazil.', rom: '', pt: 'Oi! Eu sou do Brasil.' },
        simples: { orig: 'Hello! I am from Brazil.', rom: '', pt: 'Olá! Sou do Brasil.' },
        comeco: { orig: 'Hi! I’m from…', rom: '', pt: 'Oi! Sou de…' },
        pistaExtra: { orig: 'Hi! Nice to meet you, I’m…', rom: '', pt: 'Oi! Prazer, eu sou…' },
        tons: {
          casual: { orig: 'Hey! I’m from Brazil!', rom: '', pt: 'Ei! Sou do Brasil!' },
          educado: { orig: 'Hello, pleased to meet you! I’m from Brazil.', rom: '', pt: 'Olá, prazer em conhecê-lo! Sou do Brasil.' },
          direto: { orig: 'Hi, I’m from Brazil.', rom: '', pt: 'Oi, sou do Brasil.' },
        },
      },
    },
  },
]

function idiomaOuPadrao(lang: string): IdiomaSuportado {
  const code = normalizarCodigoIdioma(lang)
  return (IDIOMAS_SUPORTADOS as readonly string[]).includes(code) ? (code as IdiomaSuportado) : 'zh'
}

function casarIntencaoLocal(texto: string): IntencaoLocal | null {
  const norm = semDiacriticos(texto.toLowerCase()).replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim()
  if (!norm) return null
  const toks = new Set(norm.split(' '))
  const perguntaPorQue = /\b(?:por que|porque|why|warum|pourquoi)\b/.test(norm)
  let melhor: IntencaoLocal | null = null
  let melhorScore = 0
  for (const intent of INTENCOES_LOCAIS) {
    let score = 0
    if (intent.frases?.some(f => norm.includes(f))) score += 5
    const hits = intent.chaves.filter(c => toks.has(c) || (c.includes(' ') && norm.includes(c))).length
    if (hits >= (intent.minHits ?? 2)) score += hits * 1.5
    else if (score > 0) score += hits
    if (perguntaPorQue && intent.id === 'porque_noite' && hits >= 2) score += 7
    if (perguntaPorQue && intent.id.startsWith('gostar_')) score *= 0.4
    if (score > melhorScore) {
      melhorScore = score
      melhor = intent
    }
  }
  return melhorScore > 0 ? melhor : null
}

function buscarTermoGlossario(consulta: string, lang: string, contexto?: ContextoCenaAssistente): { fala: Fala; notaPt: string }[] {
  const langSup = idiomaOuPadrao(lang)
  const qNorm = semDiacriticos(consulta.toLowerCase()).replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim()
  const qCompact = normalizarZh(consulta)
  const resultados: { fala: Fala; notaPt: string; score: number }[] = []

  // 1. Glossário multilíngue curado
  for (const t of GLOSSARIO_LACUNAS) {
    let score = 0
    const formaAlvo = t.formas[langSup]
    const romCompact = normalizarZh(formaAlvo.rom)
    for (const c of t.chaves) {
      const cNorm = semDiacriticos(c.toLowerCase())
      if (qNorm === cNorm) score = Math.max(score, 10)
      else if (qNorm && (qNorm.includes(cNorm) || cNorm.includes(qNorm)) && Math.min(qNorm.length, cNorm.length) >= 3) {
        score = Math.max(score, 7)
      }
    }
    if (romCompact && qCompact && (qCompact === romCompact || qCompact.includes(romCompact))) score = Math.max(score, 9)
    if (score > 0) resultados.push({ fala: normalizarFalaParaIdioma(formaAlvo, langSup), notaPt: t.notaPt, score })
  }

  // 2. Objetos visíveis na ficha da cena
  for (const obj of contexto?.ficha?.objetos ?? []) {
    const ptNorm = semDiacriticos(obj.pt.toLowerCase())
    const romCompact = normalizarZh(obj.rom)
    const bate = (qNorm && (ptNorm.includes(qNorm) || qNorm.includes(ptNorm)))
      || (qCompact && romCompact && (qCompact === romCompact || qCompact.includes(romCompact)))
    if (bate) {
      resultados.push({
        fala: normalizarFalaParaIdioma({ orig: obj.orig, rom: obj.rom, pt: obj.pt }, langSup),
        notaPt: obj.nota || `Objeto à vista na cena (${obj.pt}).`,
        score: 8.5,
      })
    }
  }

  // 3. Itens do currículo passados no contexto
  for (const it of contexto?.itens ?? []) {
    if (it.obsoleto || !it.formas?.length) continue
    const ptNorm = semDiacriticos((it.pt ?? it.titulo).toLowerCase())
    const rom = it.romanizacao?.[0] ?? ''
    const romCompact = normalizarZh(rom)
    const bate = (qNorm && qNorm.length >= 3 && (ptNorm.includes(qNorm) || qNorm.includes(ptNorm)))
      || (qCompact && romCompact && qCompact === romCompact)
    if (bate) {
      resultados.push({
        fala: normalizarFalaParaIdioma({ orig: it.formas[0], rom, pt: it.pt ?? it.titulo }, langSup),
        notaPt: `Do currículo do idioma (${it.titulo}).`,
        score: 6.5,
      })
    }
  }

  // Ordenar e deduplicar por `orig`
  resultados.sort((a, b) => b.score - a.score)
  const vistos = new Set<string>()
  const out: { fala: Fala; notaPt: string }[] = []
  for (const r of resultados) {
    if (vistos.has(r.fala.orig)) continue
    vistos.add(r.fala.orig)
    out.push({ fala: r.fala, notaPt: r.notaPt })
    if (out.length >= 3) break
  }
  return out
}

// ───────────────────────── 6. Tradutor + Simplificação ─────────────────────────

export interface PedidoTraducao {
  texto: string
  langAlvo: string
  nivel: Level
  /** `'auto'` (padrão) ou idioma selecionado manualmente pelo jogador. */
  idiomaOrigem?: IdiomaOrigem
  /** True quando o jogador aciona "Mais fácil de falar". */
  simplificar?: boolean
  /** Tom desejado (preservado ao simplificar). */
  tom?: TomResposta
  /** Prévia anterior quando o jogador pede "Mais fácil de falar" sobre uma tradução já exibida. */
  traducaoAnterior?: Fala | null
  contexto?: ContextoCenaAssistente
}

export interface ResultadoTraducao {
  acao: 'traduzir'
  textoOriginal: string
  idiomaOrigemDetectado: IdiomaDetectado
  idiomaOrigemEfetivo: IdiomaDetectado
  origemManual: boolean
  langAlvo: string
  apoioEscrita: ApoioEscrita
  fala: Fala
  simplificado: boolean
  nivel: Level
  notas: string[]
  jaNoIdiomaAlvo: boolean
  origem: 'local' | 'api'
}

/** Tradução determinística local (usada sem rede ou como fallback do servidor), funcional nos 7 idiomas. */
export function traduzirLocal(pedido: PedidoTraducao): ResultadoTraducao {
  const langSup = idiomaOuPadrao(pedido.langAlvo)
  const apoio = apoioEscritaIdioma(langSup)
  const original = (pedido.texto ?? '').trim()
  const det = detectarIdiomaOrigem(original, langSup, pedido.idiomaOrigem ?? 'auto')
  const simplificar = Boolean(pedido.simplificar)
  const jaNoIdiomaAlvo = det.efetivo === langSup || (langSup === 'ar' && det.efetivo === 'arz') || (langSup === 'arz' && det.efetivo === 'ar')
  const notas: string[] = []

  if (!original) {
    return {
      acao: 'traduzir',
      textoOriginal: '',
      idiomaOrigemDetectado: det.detectado,
      idiomaOrigemEfetivo: det.efetivo,
      origemManual: det.manual,
      langAlvo: langSup,
      apoioEscrita: apoio,
      fala: normalizarFalaParaIdioma({ orig: '', rom: '', pt: '' }, langSup),
      simplificado: simplificar,
      nivel: pedido.nivel,
      notas: ['Digite o que você quer dizer para ver a prévia no idioma da conversa.'],
      jaNoIdiomaAlvo: false,
      origem: 'local',
    }
  }

  // 1. Casa intenção completa (cobre Xi'an / Torre do Tambor e atos cotidianos nos 7 idiomas)
  const intencao = casarIntencaoLocal(original)
  if (intencao) {
    const pacote = intencao.porIdioma[langSup]
    let escolhida: Fala
    if (simplificar) {
      escolhida = pacote.simples
      notas.push(`Versão mais fácil de falar para nível ${pedido.nivel}, preservando a intenção${pedido.tom ? `, o tom (${pedido.tom})` : ''} e os detalhes principais.`)
    } else {
      escolhida = pedido.tom ? pacote.tons[pedido.tom] : pacote.normal
    }
    if (det.manual) notas.push(`Idioma de origem ajustado manualmente para ${nomeIdioma(det.efetivo)}.`)
    if (jaNoIdiomaAlvo) notas.push('Sua frase já está no idioma da conversa; você também pode checar se soa natural.')
    return {
      acao: 'traduzir',
      textoOriginal: original,
      idiomaOrigemDetectado: det.detectado,
      idiomaOrigemEfetivo: det.efetivo,
      origemManual: det.manual,
      langAlvo: langSup,
      apoioEscrita: apoio,
      fala: normalizarFalaParaIdioma(escolhida, langSup),
      simplificado: simplificar,
      nivel: pedido.nivel,
      notas,
      jaNoIdiomaAlvo,
      origem: 'local',
    }
  }

  // 2. Casa termo do glossário, objeto da ficha ou currículo
  const termos = buscarTermoGlossario(original, langSup, pedido.contexto)
  if (termos.length) {
    const principal = termos[0]
    notas.push(principal.notaPt)
    if (simplificar) notas.push(`Mantida na forma direta e fácil de falar (${pedido.nivel}).`)
    return {
      acao: 'traduzir',
      textoOriginal: original,
      idiomaOrigemDetectado: det.detectado,
      idiomaOrigemEfetivo: det.efetivo,
      origemManual: det.manual,
      langAlvo: langSup,
      apoioEscrita: apoio,
      fala: principal.fala,
      simplificado: simplificar,
      nivel: pedido.nivel,
      notas,
      jaNoIdiomaAlvo,
      origem: 'local',
    }
  }

  // 3. Se veio `traducaoAnterior` com `simplificar: true`, encurta mantendo núcleo
  if (simplificar && pedido.traducaoAnterior?.orig) {
    const base = normalizarFalaParaIdioma(pedido.traducaoAnterior, langSup)
    const encurtada = simplificarTextoAlvo(base, langSup)
    notas.push(`Frase encurtada para o nível ${pedido.nivel}, preservando a intenção principal.`)
    return {
      acao: 'traduzir',
      textoOriginal: original,
      idiomaOrigemDetectado: det.detectado,
      idiomaOrigemEfetivo: det.efetivo,
      origemManual: det.manual,
      langAlvo: langSup,
      apoioEscrita: apoio,
      fala: encurtada,
      simplificado: true,
      nivel: pedido.nivel,
      notas,
      jaNoIdiomaAlvo,
      origem: 'local',
    }
  }

  // 4. Fallback composicional limpo (nunca devolve vazio em modo offline)
  const fallback = fallbackTraducaoComposta(original, langSup, simplificar)
  notas.push(
    simplificar
      ? `Versão curta (modo local, nível ${pedido.nivel}). Com conexão, o assistente adapta nuances extras.`
      : 'Tradução gerada no modo local; você pode editar antes de enviar.',
  )
  return {
    acao: 'traduzir',
    textoOriginal: original,
    idiomaOrigemDetectado: det.detectado,
    idiomaOrigemEfetivo: det.efetivo,
    origemManual: det.manual,
    langAlvo: langSup,
    apoioEscrita: apoio,
    fala: normalizarFalaParaIdioma(fallback, langSup),
    simplificado: simplificar,
    nivel: pedido.nivel,
    notas,
    jaNoIdiomaAlvo,
    origem: 'local',
  }
}

function simplificarTextoAlvo(f: Fala, lang: IdiomaSuportado): Fala {
  // Retira marcadores longos de abertura/cortesia excessiva se a frase for longa
  let orig = f.orig
  let rom = f.rom
  if (lang === 'zh') {
    orig = orig.replace(/^请问[，,\s]*/, '').replace(/的照片(?=。|！|？|$)/, '')
    rom = rom.replace(/^Qǐngwèn,?\s*/i, '').replace(/\s*de zhàopiàn(?=[.!?]|$)/i, '')
  } else if (lang === 'ja') {
    orig = orig.replace(/^すみません[、,\s]*/, '')
    rom = rom.replace(/^Sumimasen,?\s*/i, '')
  } else if (lang === 'de') {
    orig = orig.replace(/^Entschuldigung,\s*/i, '')
  } else if (lang === 'fr') {
    orig = orig.replace(/^Excusez-moi,\s*/i, '')
  } else if (lang === 'en') {
    orig = orig.replace(/^Excuse me,\s*/i, '')
  } else if (lang === 'arz' || lang === 'ar') {
    orig = orig.replace(/^(?:لو سمحتي?|من فضلك)[،,\s]*/, '')
    rom = rom.replace(/^(?:Law samaḥti?|Min faḍliki?),?\s*/i, '')
  }
  return normalizarFalaParaIdioma({ orig: orig.trim() || f.orig, rom: rom.trim() || f.rom, pt: f.pt }, lang)
}

function fallbackTraducaoComposta(original: string, lang: IdiomaSuportado, simples: boolean): Fala {
  const ehPergunta = /[?？؟]$/.test(original) || /^(?:onde|como|por que|porque|quanto|qual|quem|posso|pode|você|voce|what|where|why|how|can|could)\b/i.test(original)
  const modelos: MapaIdiomas<{ pergunta: Fala; afirmativa: Fala; simplesP: Fala; simplesA: Fala }> = {
    zh: {
      pergunta: { orig: '请问，可以告诉我吗？', rom: 'Qǐngwèn, kěyǐ gàosu wǒ ma?', pt: original },
      afirmativa: { orig: '我想说这件事。', rom: 'Wǒ xiǎng shuō zhè jiàn shì.', pt: original },
      simplesP: { orig: '可以告诉我吗？', rom: 'Kěyǐ gàosu wǒ ma?', pt: original },
      simplesA: { orig: '我也想这样。', rom: 'Wǒ yě xiǎng zhèyàng.', pt: original },
    },
    ja: {
      pergunta: { orig: 'すみません、教えてくれますか？', rom: 'Sumimasen, oshiete kuremasu ka?', pt: original },
      afirmativa: { orig: 'わたしもそう思います。', rom: 'Watashi mo sō omoimasu.', pt: original },
      simplesP: { orig: '教えてください。', rom: 'Oshiete kudasai.', pt: original },
      simplesA: { orig: 'いいですね。', rom: 'Ii desu ne.', pt: original },
    },
    de: {
      pergunta: { orig: 'Kannst du mir das kurz erklären?', rom: '', pt: original },
      afirmativa: { orig: 'Das finde ich wirklich interessant.', rom: '', pt: original },
      simplesP: { orig: 'Kannst du mir das zeigen?', rom: '', pt: original },
      simplesA: { orig: 'Das gefällt mir gut.', rom: '', pt: original },
    },
    fr: {
      pergunta: { orig: 'Tu peux m’expliquer ça ?', rom: '', pt: original },
      afirmativa: { orig: 'Je trouve ça vraiment intéressant.', rom: '', pt: original },
      simplesP: { orig: 'Tu peux me montrer ?', rom: '', pt: original },
      simplesA: { orig: 'J’aime beaucoup ça.', rom: '', pt: original },
    },
    arz: {
      pergunta: { orig: 'ممكن تقولّي أكتر عن ده؟', rom: 'Momken teʾulli aktar ʿan da?', pt: original },
      afirmativa: { orig: 'الموضوع ده عاجبني أوي.', rom: 'El-mawḍūʿ da ʿāgebni awi.', pt: original },
      simplesP: { orig: 'ممكن تورّيني؟', rom: 'Momken twarrīni?', pt: original },
      simplesA: { orig: 'عاجبني ده.', rom: 'ʿĀgebni da.', pt: original },
    },
    ar: {
      pergunta: { orig: 'هل يمكنك أن تخبرني أكثر عن هذا؟', rom: 'Hal yumkinuka an tukhbiranī akthara ʿan hādhā?', pt: original },
      afirmativa: { orig: 'أجد هذا مثيراً للاهتمام جداً.', rom: 'Ajidu hādhā muthīran lil-ihtimāmi jiddan.', pt: original },
      simplesP: { orig: 'هل يمكنك أن تريني؟', rom: 'Hal yumkinuka an turīnī?', pt: original },
      simplesA: { orig: 'يعجبني هذا.', rom: 'Yuʿjibunī hādhā.', pt: original },
    },
    en: {
      pergunta: { orig: 'Could you tell me a bit more about that?', rom: '', pt: original },
      afirmativa: { orig: 'I find that really interesting.', rom: '', pt: original },
      simplesP: { orig: 'Can you show me?', rom: '', pt: original },
      simplesA: { orig: 'I really like that.', rom: '', pt: original },
    },
  }
  const m = modelos[lang]
  if (ehPergunta) return simples ? m.simplesP : m.pergunta
  return simples ? m.simplesA : m.afirmativa
}

// ───────────────────────── 7. As 6 ações de "Me ajuda a responder" ─────────────────────────

// ── Ação 1: entender ("O que ela quis dizer?") ──

export type TipoIntencaoNpc = 'pergunta' | 'convite' | 'brincadeira' | 'comentario' | 'pedido' | 'ambiguo'

export interface LeituraPlausivel {
  tipo: Exclude<TipoIntencaoNpc, 'ambiguo'>
  leitura: string
  comoReagir: string
}

export interface ResultadoEntender {
  acao: 'entender'
  falaAnalisada: Fala
  tipoIntencao: TipoIntencaoNpc
  intencaoPt: string
  situacaoSocialPt: string
  oQueEsperaPt: string
  leiturasPlausiveis: LeituraPlausivel[]
  origem: 'local' | 'api'
}

export function entenderLocal(ultimaFalaNpc: Fala, contexto?: ContextoCenaAssistente): ResultadoEntender {
  const orig = ultimaFalaNpc.orig.trim()
  const pt = ultimaFalaNpc.pt.trim()
  const junto = `${orig} ${pt}`.toLowerCase()
  const nomeNpc = contexto?.ficha?.nome ?? contexto?.npcNome ?? 'o morador'

  const ehBrincadeira = /(?:\*笑\*|\*ri\*|haha|hehe|piada|brincando|grita mais alto|medo de pimenta|só ganha|just kidding|je plaisante|nur spaß|بهزر|😂|😄)/.test(junto)
  const ehFotoMostrada = /(?:照片|拍照|foto|fotograf|写真|صورة|photo)/.test(junto) && /(?:你看|看这张|我拍|olha|veja|look|schau|regarde|شوف|鼓楼|torre)/.test(junto)
  const temInterrogacao = /[?？؟]/.test(orig) || /[?]/.test(pt)
  const ehConviteExplicito = /(?:一起|来看看|去看看|明天再来|vamos|venha|vem ver|let's|let’s|come |on y va|viens|komm|lass uns|いっしょ|ましょう|يلا|تعال)/.test(junto)
  const ehPedidoExplicito = /(?:请|帮我|扫码|escanear|pode me|me passa|me diga|por favor|bitte|s'il vous|s’il vous|ください|おねがい|لو سمحت|من فضلك|could you|please)/.test(junto)
  const ehPerguntaIndiretaOuAberta = /(?:呢[。!！]?$|吧[？?]?$|…$|né\?|não é\?|right\?|oder\?|صح؟|然后呢|e depois)/.test(junto)
  const ehPerguntaSocialComida = /(?:吃.*了吗|já comeu|have you eaten|hast du schon gegessen)/.test(junto)

  if (ehBrincadeira) {
    return {
      acao: 'entender',
      falaAnalisada: ultimaFalaNpc,
      tipoIntencao: 'brincadeira',
      intencaoPt: `${nomeNpc} está fazendo uma brincadeira leve para descontrair a conversa, não uma cobrança literal.`,
      situacaoSocialPt: 'É um momento de humor e proximidade; entrar na piada ou reagir com leveza aproxima vocês.',
      oQueEsperaPt: 'Uma risada, uma provocação amistosa de volta ou um comentário bem-humorado.',
      leiturasPlausiveis: [],
      origem: 'local',
    }
  }

  // Caso de referência (Xiǎo Yún mostra foto da Torre do Tambor) ou fala socialmente ambígua
  if (ehFotoMostrada || ehPerguntaSocialComida || (ehPerguntaIndiretaOuAberta && !ehConviteExplicito && !ehPedidoExplicito)) {
    const leituras: LeituraPlausivel[] = ehFotoMostrada
      ? [
          {
            tipo: 'comentario',
            leitura: `${nomeNpc} está mostrando uma foto de que gosta e abrindo espaço para você elogiar ou comentar o que achou.`,
            comoReagir: 'Elogie a foto ou comente o que mais chamou atenção (a luz, a noite, a Torre).',
          },
          {
            tipo: 'convite',
            leitura: 'Ela também pode estar puxando assunto para você perguntar onde foi tirada ou combinar de ver o lugar pessoalmente.',
            comoReagir: 'Pergunte por que ela fotografa ali à noite ou peça para ela mostrar o ponto da foto.',
          },
          {
            tipo: 'pergunta',
            leitura: 'Pode ser uma deixa para saber se você também gosta de fotografia ou de lugares assim.',
            comoReagir: 'Conte se você também gosta de tirar fotos ou o que fotografaria na sua cidade.',
          },
        ]
      : ehPerguntaSocialComida
        ? [
            {
              tipo: 'comentario',
              leitura: 'No contexto social, perguntar se você já comeu funciona muitas vezes como um cumprimento carinhoso.',
              comoReagir: 'Responda de forma simples (se já comeu ou não) e devolva o assunto.',
            },
            {
              tipo: 'convite',
              leitura: 'Também pode ser uma deixa para recomendar comida do lugar ou convidar você para provar algo.',
              comoReagir: 'Aproveite para dizer o que quer provar ou pedir uma recomendação.',
            },
          ]
        : [
            {
              tipo: 'comentario',
              leitura: `${nomeNpc} compartilhou uma observação aberta e deixou espaço para você puxar o fio que preferir.`,
              comoReagir: 'Comente com uma reação curta ou conte sua experiência sobre o tema.',
            },
            {
              tipo: 'convite',
              leitura: 'Pode ser uma maneira educada e indireta de convidar você a explorar o assunto ou o lugar.',
              comoReagir: 'Pergunte mais detalhes ou proponha fazer algo ligado à cena.',
            },
          ]

    return {
      acao: 'entender',
      falaAnalisada: ultimaFalaNpc,
      tipoIntencao: 'ambiguo',
      intencaoPt: ehFotoMostrada
        ? `${nomeNpc} mostra uma foto de que gosta e abre espaço para você comentar, elogiar ou puxar assunto sobre o lugar.`
        : `${nomeNpc} deixou a fala em aberto: há mais de uma leitura social possível e você pode escolher o rumo.`,
      situacaoSocialPt: ehFotoMostrada
        ? 'Mesmo sem uma pergunta direta, mostrar algo pessoal na conversa é um sinal de abertura para continuar o papo.'
        : 'O tom é aberto e amigável; o sentido depende de como você quer conduzir a conversa agora.',
      oQueEsperaPt: 'Você pode reagir ao comentário, fazer uma pergunta sobre o detalhe ou aceitar a deixa para ir além na cena.',
      leiturasPlausiveis: leituras,
      origem: 'local',
    }
  }

  if (ehConviteExplicito) {
    return {
      acao: 'entender',
      falaAnalisada: ultimaFalaNpc,
      tipoIntencao: 'convite',
      intencaoPt: `${nomeNpc} está fazendo um convite direto para você participar, olhar ou acompanhar algo na cena.`,
      situacaoSocialPt: 'É uma abertura calorosa para avançar na interação (aceitar, perguntar detalhes ou recusar com gentileza).',
      oQueEsperaPt: 'Confirmar se topa, perguntar como/quando ou agradecer explicando sua escolha.',
      leiturasPlausiveis: [],
      origem: 'local',
    }
  }

  if (ehPedidoExplicito) {
    return {
      acao: 'entender',
      falaAnalisada: ultimaFalaNpc,
      tipoIntencao: 'pedido',
      intencaoPt: `${nomeNpc} está pedindo uma ação concreta sua (como confirmar, pagar, repetir ou responder algo prático).`,
      situacaoSocialPt: 'Situação prática do dia a dia; uma resposta curta e direta já resolve bem.',
      oQueEsperaPt: 'Atender ao pedido, confirmar se entendeu ou pedir uma explicação mais devagar.',
      leiturasPlausiveis: [],
      origem: 'local',
    }
  }

  if (temInterrogacao) {
    return {
      acao: 'entender',
      falaAnalisada: ultimaFalaNpc,
      tipoIntencao: 'pergunta',
      intencaoPt: `${nomeNpc} fez uma pergunta direta porque tem curiosidade ou precisa de uma informação sua para continuar.`,
      situacaoSocialPt: 'A bola está com você: responder de forma simples já mantém a conversa viva, e você pode devolver uma pergunta.',
      oQueEsperaPt: 'Uma resposta direta à pergunta (mesmo curta) e, se quiser, uma pergunta de volta.',
      leiturasPlausiveis: [],
      origem: 'local',
    }
  }

  return {
    acao: 'entender',
    falaAnalisada: ultimaFalaNpc,
    tipoIntencao: 'comentario',
    intencaoPt: `${nomeNpc} fez um comentário sobre a cena ou sobre si mesmo, mantendo a conversa aberta sem pressionar.`,
    situacaoSocialPt: 'Você não precisa responder a nada obrigatório: pode reagir, perguntar um detalhe ou mudar de assunto.',
    oQueEsperaPt: 'Uma reação natural (concordar, elogiar, demonstrar curiosidade) ou puxar um novo fio.',
    leiturasPlausiveis: [],
    origem: 'local',
  }
}

// ── Ação 2: ideias ("Me dá uma ideia") ──

export type RumoIdeia = 'agir_na_cena' | 'aprofundar_morador' | 'compartilhar_de_si' | 'mudar_assunto'

export interface IdeiaResposta {
  id: string
  rumo: RumoIdeia
  tituloPt: string
  descricaoPt: string
  abreRumoPt: string
}

export interface ResultadoIdeias {
  acao: 'ideias'
  ideias: [IdeiaResposta, IdeiaResposta, IdeiaResposta]
  conviteAutoralPt: string
  origem: 'local' | 'api'
}

/** Remove caracteres não-latinos residuais para garantir que `ideias` nunca entregue frase-alvo pronta. */
function limparSoPortugues(texto: string): string {
  return texto
    .replace(/[\u3040-\u9FFF\u0600-\u06FF]+/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

export function ideiasLocal(contexto?: ContextoCenaAssistente): ResultadoIdeias {
  const f = contexto?.ficha
  const ultima = `${contexto?.ultimaFalaNpc?.orig ?? ''} ${contexto?.ultimaFalaNpc?.pt ?? ''} ${contexto?.situacao ?? ''}`.toLowerCase()
  const ehCenaTorreFoto = f?.id === 'xiaoyun'
    || /(?:鼓楼|照片|拍照|torre do tambor|foto|fotograf)/.test(ultima)
    || Boolean(f?.gostos.some(g => /鼓楼|foto/i.test(g)))

  if (ehCenaTorreFoto) {
    return {
      acao: 'ideias',
      ideias: [
        {
          id: 'ideia-ponto-foto',
          rumo: 'agir_na_cena',
          tituloPt: 'Pedir que ela mostre o ponto da foto',
          descricaoPt: 'Peça para ela indicar o melhor ângulo ou levar você até onde fotografa a Torre do Tambor.',
          abreRumoPt: 'Abre uma caminhada guiada e vocabulário de direção e lugar.',
        },
        {
          id: 'ideia-porque-noite',
          rumo: 'aprofundar_morador',
          tituloPt: 'Descobrir por que ela fotografa à noite',
          descricaoPt: 'Pergunte o que muda na Torre do Tambor quando escurece e por que ela prefere esse horário.',
          abreRumoPt: 'Abre uma história pessoal dela sobre a cidade e as luzes da noite.',
        },
        {
          id: 'ideia-propria-cidade',
          rumo: 'compartilhar_de_si',
          tituloPt: 'Contar o que você fotografaria na sua cidade',
          descricaoPt: 'Fale de um lugar ou cena da sua própria cidade que você gostaria de mostrar numa foto.',
          abreRumoPt: 'Traz algo pessoal seu para a conversa e desperta curiosidade nela.',
        },
      ],
      conviteAutoralPt: 'Ou siga sua própria ideia: escreva em português ou no idioma o que você quer dizer.',
      origem: 'local',
    }
  }

  const obj = f?.objetos[0]
  const gosto = f?.gostos[0] ? limparSoPortugues(f.gostos[0]) : ''
  const curiosidade = f?.curiosidades[0] ? limparSoPortugues(f.curiosidades[0]) : ''
  const nome = f?.nome ?? contexto?.npcNome ?? 'a pessoa'

  return {
    acao: 'ideias',
    ideias: [
      {
        id: 'ideia-cena-acao',
        rumo: 'agir_na_cena',
        tituloPt: obj ? `Pedir para ver ou provar ${obj.pt}` : `Propor algo prático com ${nome}`,
        descricaoPt: obj
          ? `Peça para conhecer melhor ${obj.pt} ou pergunte como funciona aqui no lugar.`
          : 'Peça uma recomendação concreta do lugar ou pergunte o caminho para o próximo ponto.',
        abreRumoPt: 'Faz a cena andar com uma ação concreta do dia a dia.',
      },
      {
        id: 'ideia-morador-historia',
        rumo: 'aprofundar_morador',
        tituloPt: gosto ? `Perguntar por que gosta de ${gosto}` : `Perguntar sobre a rotina de ${nome}`,
        descricaoPt: 'Mostre interesse pelo ofício ou hábito que faz parte do dia a dia de quem mora aqui.',
        abreRumoPt: 'Puxa uma história ou opinião pessoal do morador.',
      },
      {
        id: 'ideia-pessoal-jogador',
        rumo: 'compartilhar_de_si',
        tituloPt: curiosidade ? `Responder sobre ${curiosidade}` : 'Contar como isso é na sua cidade',
        descricaoPt: 'Compare com algo do Brasil ou da sua própria rotina para trocar experiências.',
        abreRumoPt: 'Abre espaço para falar de você mesmo sem depender só de respostas prontas.',
      },
    ],
    conviteAutoralPt: 'Ou escreva uma quarta ideia sua: a conversa acompanha o assunto que você escolher.',
    origem: 'local',
  }
}

// ── Ação 3: falta_palavra ("Só me falta uma palavra") ──

export interface SugestaoLacuna {
  fala: Fala
  rotulo: string
  notaPt: string
  previa: ResultadoInsercaoLacuna
}

export interface ResultadoFaltaPalavra {
  acao: 'falta_palavra'
  rascunhoOriginal: string
  alvo: AlvoLacuna | null
  sugestoes: SugestaoLacuna[]
  orientacaoPt: string
  origem: 'local' | 'api'
}

export function faltaPalavraLocal(
  rascunho: string,
  langAlvo: string,
  opts: { selInicio?: number; selFim?: number; contexto?: ContextoCenaAssistente } = {},
): ResultadoFaltaPalavra {
  const langSup = idiomaOuPadrao(langAlvo)
  const alvo = extrairAlvoLacuna(rascunho, opts.selInicio, opts.selFim, langSup)
  if (!alvo) {
    return {
      acao: 'falta_palavra',
      rascunhoOriginal: rascunho,
      alvo: null,
      sugestoes: [],
      orientacaoPt: 'Escreva parte da frase (ou marque uma lacuna como [palavra] ou ___) para completar só o trecho que falta.',
      origem: 'local',
    }
  }

  let encontrados: { fala: Fala; notaPt: string }[] = []
  if (alvo.consulta) {
    encontrados = buscarTermoGlossario(alvo.consulta, langSup, opts.contexto)
  }

  // Se a lacuna é vazia (ex.: "___" ou final da frase), sugere termos úteis para o contexto atual
  if (!encontrados.length) {
    const contextoTexto = `${alvo.antes} ${opts.contexto?.ultimaFalaNpc?.orig ?? ''} ${opts.contexto?.ultimaFalaNpc?.pt ?? ''} ${opts.contexto?.situacao ?? ''}`
    if (/(?:喜欢|foto|拍照|鼓楼|写真|photo|bild|صورة|好き|aime|like|mag)/i.test(contextoTexto)) {
      encontrados = ['tirar_fotos', 'torre_do_tambor', 'a_noite']
        .map(id => GLOSSARIO_LACUNAS.find(t => t.id === id)!)
        .map(t => ({ fala: normalizarFalaParaIdioma(t.formas[langSup], langSup), notaPt: t.notaPt }))
    } else if (opts.contexto?.ficha?.objetos.length) {
      encontrados = opts.contexto.ficha.objetos.slice(0, 3).map(o => ({
        fala: normalizarFalaParaIdioma({ orig: o.orig, rom: o.rom, pt: o.pt }, langSup),
        notaPt: o.nota || `Objeto visível na cena (${o.pt}).`,
      }))
    } else {
      encontrados = GLOSSARIO_LACUNAS.slice(0, 3).map(t => ({
        fala: normalizarFalaParaIdioma(t.formas[langSup], langSup),
        notaPt: t.notaPt,
      }))
    }
  }

  const sugestoes: SugestaoLacuna[] = encontrados.slice(0, 3).map(item => {
    const fala = normalizarFalaParaIdioma(item.fala, langSup)
    return {
      fala,
      rotulo: formatarFalaCurta(fala, langSup),
      notaPt: item.notaPt,
      previa: inserirNaLacuna(rascunho, alvo, fala.orig),
    }
  })

  return {
    acao: 'falta_palavra',
    rascunhoOriginal: rascunho,
    alvo,
    sugestoes,
    orientacaoPt: alvo.consulta
      ? `Toque numa opção para substituir apenas "${alvo.trechoBruto}" e continuar escrevendo.`
      : 'Toque numa opção para preencher a lacuna sem alterar o restante da sua frase.',
    origem: 'local',
  }
}

// ── Ação 4: comeco ("Me dá só o começo") ──

export type NivelRevelacaoComeco = 'comeco' | 'pista_extra' | 'frase_inteira'

export interface ResultadoComeco {
  acao: 'comeco'
  intencaoPt: string
  nivel: Level
  comeco: Fala
  rotuloComeco: string
  pistaExtra: Fala
  dicaConstrucaoPt: string
  fraseInteira: Fala
  origem: 'local' | 'api'
}

export function comecoLocal(
  intencaoPt: string,
  langAlvo: string,
  nivel: Level,
  contexto?: ContextoCenaAssistente,
): ResultadoComeco {
  const langSup = idiomaOuPadrao(langAlvo)
  const busca = `${intencaoPt} ${contexto?.situacao ?? ''}`.trim()
  // Se o texto menciona "juntos", "mostrar ponto", "foto", prioriza a intenção correspondente
  const intencao = casarIntencaoLocal(busca)
    ?? (/(?:juntos|vamos|ponto|mostrar|levar|lugar)/i.test(busca)
      ? INTENCOES_LOCAIS.find(i => i.id === 'mostrar_ponto_foto')!
      : INTENCOES_LOCAIS.find(i => i.id === 'mostrar_ponto_foto')!)

  const pacote = intencao.porIdioma[langSup]
  const comeco = normalizarFalaParaIdioma(pacote.comeco, langSup)
  const pistaExtra = normalizarFalaParaIdioma(pacote.pistaExtra, langSup)
  const fraseBase = nivel === 'A1'
    ? (pacote.fraseComecoA1 ?? pacote.simples)
    : (pacote.fraseComecoA2 ?? pacote.normal)
  const fraseInteira = normalizarFalaParaIdioma(fraseBase, langSup)

  return {
    acao: 'comeco',
    intencaoPt: intencaoPt.trim() || 'Continuar a conversa com naturalidade',
    nivel,
    comeco,
    rotuloComeco: formatarFalaCurta(comeco, langSup),
    pistaExtra,
    dicaConstrucaoPt: intencao.dicaPt,
    fraseInteira,
    origem: 'local',
  }
}

// ── Ação 5: parecido ("Já sei dizer algo parecido?") — busca REAL sem alucinação ──

export interface FontesMemoriaReal {
  registro?: RegistroAprendizado | null
  livro?: Livro | null
  vocab?: VocabStore | null
  relacoes?: Record<string, MemoriaNpc> | null
  itens?: readonly ItemCurriculo[] | null
  lang: string
  nomesNpc?: Record<string, string>
  agora?: number
}

export interface EntradaBuscaMemoria {
  intencao?: string
  rascunho?: string
  ultimaFalaNpc?: Fala | null
  situacao?: string
  npcAtual?: string
  nivel?: Level
}

export interface MemoriaRealEncontrada {
  fonte: 'registro' | 'livro' | 'vocab' | 'relacao'
  refId: string
  npc: string
  npcNome: string
  onde: string
  t: number
  quando: string
  grau: Grau
  trechoOriginal: string
  falaOriginal: Fala
  adaptacao: Fala
  comoAdaptarPt: string
  pontuacao: number
}

export interface ResultadoParecido {
  acao: 'parecido'
  encontrou: boolean
  memorias: MemoriaRealEncontrada[]
  melhor: MemoriaRealEncontrada | null
  explicacaoPt: string
  aprenderNova: {
    disponivel: boolean
    chamadaPt: string
    sugestaoNova: Fala
    notaPt: string
  } | null
  origem: 'local' | 'api'
}

type DominioSemantico =
  | 'caminho_lugar'
  | 'gosto_foto'
  | 'pedir_item'
  | 'preco_pagar'
  | 'convite_juntos'
  | 'apresentacao'
  | 'tempo_hora'
  | 'saudacao_ajuda'

const DOMINIOS_PADRAO: Record<DominioSemantico, { pt: string[]; nativo: string[]; ids: string[] }> = {
  caminho_lugar: {
    pt: ['caminho', 'onde', 'lugar', 'local', 'ponto', 'estacao', 'estação', 'levar', 'mostrar', 'chegar', 'mapa', 'direcao', 'direção', 'metro', 'metrô', 'trem', 'taxi', 'torre', 'frente', 'esquerda', 'direita', 'perto', 'lado'],
    nativo: ['在哪儿', '怎么走', '火车站', '地铁', '车站', '往前走', '往左', '往右', '旁边', '对面', '带我去', '地方', 'どこ', '駅', '行き', '道', '場所', 'wo ist', 'wie komme', 'bahnhof', 'weg', 'ort', 'où est', 'gare', 'chemin', 'endroit', 'فين', 'محطة', 'أروح', 'أين', 'where', 'station', 'way', 'spot', 'get to'],
    ids: ['perguntar-caminho', 'localizar-coisas', 'pegar-taxi-ou-metro', 'nar-onde', 'zenme', 'wang-direcao'],
  },
  gosto_foto: {
    pt: ['gosto', 'gostar', 'adoro', 'foto', 'fotos', 'fotografar', 'hobby', 'noite', 'bonito', 'linda'],
    nativo: ['喜欢', '拍照', '照片', '好看', '好き', 'すき', '写真', '写真を撮る', 'fotograf', 'foto', 'gern', 'mag', 'photo', 'aime', 'adore', 'أصور', 'صورة', 'بحب', 'أحب', 'photo', 'picture', 'like', 'love'],
    ids: ['falar-de-gostos'],
  },
  pedir_item: {
    pt: ['comer', 'beber', 'comida', 'bebida', 'tigela', 'pimenta', 'paomo', 'macarrao', 'pao', 'cha', 'chá', 'cafe', 'café', 'restaurante', 'cardapio', 'remedio', 'farmacia'],
    nativo: ['我要', '来一个', '不要辣', '打包', '泡馍', '肉夹馍', 'ください', 'おねがい', 'möchte', 'hätte gern', 'voudrais', 'عايز', 'أريد', 'could i', 'would like'],
    ids: ['pedir-comida', 'dizer-restricao-alimentar', 'comprar-remedio'],
  },
  preco_pagar: {
    pt: ['quanto', 'custa', 'preco', 'preço', 'pagar', 'conta', 'celular', 'qr', 'barato', 'caro'],
    nativo: ['多少钱', '扫码', '买单', '太贵', '便宜', 'いくら', 'kostet', 'combien', 'بكام', 'كم سعر', 'how much', 'pay'],
    ids: ['perguntar-preco', 'pagar-com-celular', 'pedir-a-conta', 'pechinchar'],
  },
  convite_juntos: {
    pt: ['juntos', 'junto', 'vamos', 'comigo', 'convidar', 'acompanhar'],
    nativo: ['一起', '去看看', '吧', 'いっしょ', '一緒', 'ましょう', 'zusammen', 'ensemble', 'سوا', 'معاً', 'together', 'let’s', "let's"],
    ids: [],
  },
  apresentacao: {
    pt: ['nome', 'chamo', 'brasil', 'trabalho', 'profissao', 'profissão', 'familia', 'família', 'moro'],
    nativo: ['我叫', '名字', '巴西', '工作', '名前', 'ブラジル', 'heiße', 'heisse', 'm’appelle', "m'appelle", 'اسمي', 'my name', 'from brazil'],
    ids: ['apresentar-se', 'falar-do-trabalho', 'falar-da-familia', 'descrever-onde-mora'],
  },
  tempo_hora: {
    pt: ['hora', 'horas', 'tempo', 'frio', 'calor', 'chuva', 'vento', 'rotina', 'acordar'],
    nativo: ['几点', '很冷', '太热', '下雨', '起床', '何時', '寒い', 'uhr', 'kalt', 'heure', 'froid', 'الساعة', 'برد', 'what time', 'cold', 'weather'],
    ids: ['dizer-as-horas', 'dizer-datas', 'falar-do-tempo', 'contar-a-rotina'],
  },
  saudacao_ajuda: {
    pt: ['ola', 'olá', 'oi', 'obrigado', 'obrigada', 'desculpa', 'desculpas', 'devagar', 'repetir', 'entendi', 'tchau'],
    nativo: ['你好', '谢谢', '不客气', '对不起', '慢慢说', '再见', 'こんにちは', 'ありがとう', 'すみません', 'ゆっくり', 'hallo', 'danke', 'langsamer', 'bonjour', 'merci', 'lentement', 'أهلا', 'شكرا', 'شوية شوية', 'hello', 'thanks', 'slower'],
    ids: ['cumprimentar', 'agradecer-e-desculpar'],
  },
}

const CIDADE_IDIOMA: Record<string, string> = {
  xian: 'zh',
  kyoto: 'ja',
  freiburg: 'de',
  strasbourg: 'fr',
  cairo: 'arz',
  dublin: 'en',
}

function detectarDominios(texto: string, itemId = ''): Set<DominioSemantico> {
  const out = new Set<DominioSemantico>()
  const low = semDiacriticos(texto.toLowerCase())
  const bruto = texto.toLowerCase()
  const toks = new Set(low.split(/[^a-z0-9]+/).filter(Boolean))
  for (const [dom, spec] of Object.entries(DOMINIOS_PADRAO) as [DominioSemantico, typeof DOMINIOS_PADRAO[DominioSemantico]][]) {
    if (itemId && spec.ids.some(slug => itemId.includes(slug))) {
      out.add(dom)
      continue
    }
    if (spec.pt.some(p => toks.has(semDiacriticos(p)))) {
      out.add(dom)
      continue
    }
    if (spec.nativo.some(n => bruto.includes(n.toLowerCase()))) {
      out.add(dom)
    }
  }
  return out
}

interface CandidatoReal {
  fonte: MemoriaRealEncontrada['fonte']
  refId: string
  npc: string
  onde: string
  t: number
  grau: Grau
  trechoOriginal: string
  rom: string
  pt: string
  itemId: string
}

function formatarQuando(t: number, agora: number): string {
  if (!t || t <= 0) return 'em uma conversa anterior'
  if (agora > 0 && agora >= t) {
    const diffMs = agora - t
    if (diffMs < 3 * 3_600_000) return 'hoje mais cedo'
    return haQuanto(t, agora)
  }
  const d = new Date(t)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

function extrairNpcDoContextoVocab(contexto: string): { npc: string; onde: string } {
  const m = contexto.match(/conversa com ([^:]+):/i)
  if (m) return { npc: m[1].trim(), onde: contexto.trim() }
  return { npc: '', onde: contexto.trim() || 'Caderno de vocabulário' }
}

function adaptarMemoriaParaSituacao(
  cand: CandidatoReal,
  consulta: string,
  lang: IdiomaSuportado,
  dominiosConsulta: Set<DominioSemantico>,
  npcNome: string,
  npcAtual: string,
  quando: string,
): { adaptacao: Fala; comoAdaptarPt: string } {
  const qNorm = semDiacriticos(consulta.toLowerCase())
  const sobreFotoLocal = /(?:foto|torre|gulou|ponto|local|lugar|levar|mostrar)/.test(qNorm)
  const sobreCaminho = dominiosConsulta.has('caminho_lugar')
  const sobreGosto = dominiosConsulta.has('gosto_foto')
  const quemLembrado = npcNome || 'outro morador'
  const destinoAtual = npcAtual || 'este morador'

  // Caso de referência: reaproveitar pergunta de caminho/estação para pedir que levem/mostrem o local da foto
  if (sobreCaminho && sobreFotoLocal) {
    const porIdioma: MapaIdiomas<{ adaptacao: Fala; dica: string }> = {
      zh: {
        adaptacao: cand.trechoOriginal.includes('怎么走')
          ? { orig: '去拍照的地方怎么走？你可以带我去吗？', rom: 'Qù pāizhào de dìfang zěnme zǒu? Nǐ kěyǐ dài wǒ qù ma?', pt: 'Como chego ao local da foto? Você pode me levar lá?' }
          : { orig: '拍照的地方在哪儿？你可以带我去吗？', rom: 'Pāizhào de dìfang zài nǎr? Nǐ kěyǐ dài wǒ qù ma?', pt: 'Onde fica o local da foto? Você pode me levar lá?' },
        dica: `Você já viu/usou essa estrutura de caminho com ${quemLembrado} (${cand.onde}, ${quando}): "${cand.trechoOriginal}". Troque a estação por 拍照的地方 (o local da foto) para pedir que ${destinoAtual} leve ou mostre o lugar.`,
      },
      ja: {
        adaptacao: { orig: '写真を撮る場所はどこですか？案内してくれますか？', rom: 'Shashin o toru basho wa doko desu ka? Annai shite kuremasu ka?', pt: 'Onde fica o local da foto? Você pode me levar até lá?' },
        dica: `Você já usou a pergunta de caminho com ${quemLembrado} (${cand.onde}, ${quando}): "${cand.trechoOriginal}". Troque o destino por 写真を撮る場所 (o local da foto).`,
      },
      de: {
        adaptacao: { orig: 'Wo ist der Ort für das Foto? Kannst du mich hinbringen?', rom: '', pt: 'Onde fica o local da foto? Você pode me levar até lá?' },
        dica: `Você já usou a pergunta de caminho com ${quemLembrado} (${cand.onde}, ${quando}): "${cand.trechoOriginal}". Troque a estação por "der Ort für das Foto".`,
      },
      fr: {
        adaptacao: { orig: 'Où est l’endroit de la photo ? Tu peux m’y emmener ?', rom: '', pt: 'Onde fica o local da foto? Você pode me levar lá?' },
        dica: `Você já usou a estrutura de caminho com ${quemLembrado} (${cand.onde}, ${quando}): "${cand.trechoOriginal}". Troque a estação por "l’endroit de la photo".`,
      },
      arz: {
        adaptacao: { orig: 'مكان الصورة فين؟ ممكن تودّيني هناك؟', rom: 'Makān eṣ-ṣūra fēn? Momken twaddīni henāk?', pt: 'Onde fica o local da foto? Pode me levar lá?' },
        dica: `Você já usou a pergunta de lugar com ${quemLembrado} (${cand.onde}, ${quando}): "${cand.trechoOriginal}". Troque a estação por مكان الصورة (o local da foto).`,
      },
      ar: {
        adaptacao: { orig: 'أين مكان الصورة؟ هل يمكنك أن تأخذيني إلى هناك؟', rom: 'Ayna makānu ṣ-ṣūra? Hal yumkinuki an taʾkhudhīnī ilā hunāk?', pt: 'Onde fica o local da foto? Pode me levar até lá?' },
        dica: `Você já usou a pergunta de lugar com ${quemLembrado} (${cand.onde}, ${quando}): "${cand.trechoOriginal}". Troque a estação por مكان الصورة (o local da foto).`,
      },
      en: {
        adaptacao: { orig: 'Where is the photo spot? Could you take me there?', rom: '', pt: 'Onde fica o ponto da foto? Você pode me levar lá?' },
        dica: `Você já usou a estrutura de caminho com ${quemLembrado} (${cand.onde}, ${quando}): "${cand.trechoOriginal}". Troque a estação por "the photo spot".`,
      },
    }
    const a = porIdioma[lang]
    return { adaptacao: normalizarFalaParaIdioma(a.adaptacao, lang), comoAdaptarPt: a.dica }
  }

  // Outras adaptações a partir da intenção da consulta
  const intent = casarIntencaoLocal(consulta)
  if (intent) {
    const adaptacao = normalizarFalaParaIdioma(intent.porIdioma[lang].simples, lang)
    return {
      adaptacao,
      comoAdaptarPt: `Você já encontrou algo parecido com ${quemLembrado} (${cand.onde}, ${quando}): "${cand.trechoOriginal}". Reaproveite a mesma base mudando só o tema para esta situação.`,
    }
  }

  if (sobreGosto) {
    const base = INTENCOES_LOCAIS.find(i => i.id === 'gostar_tirar_fotos')!.porIdioma[lang].simples
    return {
      adaptacao: normalizarFalaParaIdioma(base, lang),
      comoAdaptarPt: `Reaproveite a expressão de gosto que você já viu com ${quemLembrado} (${cand.onde}, ${quando}): "${cand.trechoOriginal}".`,
    }
  }

  return {
    adaptacao: normalizarFalaParaIdioma({ orig: cand.trechoOriginal, rom: cand.rom, pt: cand.pt || cand.trechoOriginal }, lang),
    comoAdaptarPt: `Você já viu ou usou "${cand.trechoOriginal}" com ${quemLembrado} (${cand.onde}, ${quando}). Pode reaproveitar a mesma estrutura agora com ${destinoAtual}.`,
  }
}

/**
 * Busca EXCLUSIVAMENTE em registros reais do jogador (`registro`, `livro`, `vocab`, `relacoes`)
 * uma expressão já vista ou usada neste idioma que possa ser adaptada à situação atual.
 * Sem registro compatível, devolve `encontrou: false` e oferta `aprenderNova` — NUNCA inventa lembrança.
 */
export function buscarMemoriaReal(
  entrada: string | EntradaBuscaMemoria,
  fontes: FontesMemoriaReal,
): ResultadoParecido {
  const langSup = idiomaOuPadrao(fontes.lang)
  const req: EntradaBuscaMemoria = typeof entrada === 'string' ? { intencao: entrada } : entrada
  const consulta = [req.intencao, req.rascunho, req.situacao, req.ultimaFalaNpc?.pt].filter(Boolean).join(' ').trim()
  const agora = fontes.agora ?? Date.now()
  const porId = new Map((fontes.itens ?? []).map(i => [i.id, i]))
  const nomeNpc = (id: string) => (id ? (fontes.nomesNpc?.[id] ?? id) : '')

  const candidatos: CandidatoReal[] = []

  // 1. Evidências reais do RegistroAprendizado
  for (const e of fontes.registro?.evidencias ?? []) {
    if (normalizarCodigoIdioma(langDe(e)) !== langSup) continue
    const it = porId.get(e.item)
    const trecho = (e.trecho || e.rotulo || it?.formas?.[0] || '').trim()
    if (!trecho) continue
    candidatos.push({
      fonte: 'registro',
      refId: e.id ?? `${e.item}:${e.t}`,
      npc: e.npc,
      onde: e.onde || 'conversa livre',
      t: e.t,
      grau: grauDe(e),
      trechoOriginal: trecho,
      rom: it?.romanizacao?.[0] ?? '',
      pt: e.pt || it?.pt || it?.titulo || '',
      itemId: e.item,
    })
  }

  // 2. Episódios e exemplos reais do Livro do idioma
  if (fontes.livro && normalizarCodigoIdioma(fontes.livro.lang) === langSup) {
    for (const ep of fontes.livro.episodios) {
      const trecho = ep.trecho.trim()
      if (!trecho) continue
      const primeiroItem = ep.itens[0]?.[0] ?? ''
      const it = porId.get(primeiroItem)
      const grau = ep.itens[0]?.[1] ?? 'contato'
      candidatos.push({
        fonte: 'livro',
        refId: ep.id,
        npc: ep.npc,
        onde: ep.onde || ep.origem,
        t: ep.t,
        grau,
        trechoOriginal: trecho,
        rom: it?.romanizacao?.[0] ?? '',
        pt: it?.pt || it?.titulo || '',
        itemId: primeiroItem,
      })
    }
    for (const [itemId, det] of Object.entries(fontes.livro.itens)) {
      const it = porId.get(itemId)
      for (const ex of det.exemplos) {
        if (!ex.trecho.trim()) continue
        candidatos.push({
          fonte: 'livro',
          refId: ex.ev,
          npc: ex.npc,
          onde: ex.onde || ex.origem,
          t: ex.t,
          grau: ex.grau,
          trechoOriginal: ex.trecho.trim(),
          rom: it?.romanizacao?.[0] ?? '',
          pt: it?.pt || it?.titulo || '',
          itemId,
        })
      }
    }
  }

  // 3. Vocabulário real do Caderno (VocabStore)
  for (const v of Object.values(fontes.vocab?.entries ?? {})) {
    if (normalizarCodigoIdioma(v.lang) !== langSup) continue
    const foiReal = v.encontros.length > 0 || v.heard > 0 || v.understood > 0 || v.said > 0 || v.saved
    if (!foiReal || !v.termo.trim()) continue
    const ult = v.encontros[v.encontros.length - 1]
    const ctx = extrairNpcDoContextoVocab(ult?.contexto ?? '')
    const grau: Grau = v.recuperacoes > 0 || v.said > 0 ? 'recuperacao' : v.reconhecimentos > 0 || v.understood > 0 ? 'apoio' : 'contato'
    candidatos.push({
      fonte: 'vocab',
      refId: v.key,
      npc: ctx.npc,
      onde: ctx.onde,
      t: ult?.t ?? v.ultimo,
      grau,
      trechoOriginal: v.termo.trim(),
      rom: '',
      pt: v.pt,
      itemId: `v:${v.key}`,
    })
  }

  // 4. Relações reais com moradores daquele idioma (`cidade:npc`)
  for (const [chaveRel, mem] of Object.entries(fontes.relacoes ?? {})) {
    const [cidade, npcId] = chaveRel.includes(':') ? chaveRel.split(':') : ['', chaveRel]
    const langCidade = CIDADE_IDIOMA[cidade]
    const mesmaLingua = langCidade === langSup
      || (langSup === 'ar' && langCidade === 'arz')
      || (!langCidade && mem.recentes.some(r => detectarIdiomaOrigem(r.texto, langSup).detectado === langSup))
    if (!mesmaLingua) continue
    const ondeBase = mem.assuntos[0] ? `${cidade || 'conversa'} (${mem.assuntos[0]})` : (cidade ? `conversa em ${cidade}` : 'conversa livre')
    for (let i = 0; i < mem.recentes.length; i++) {
      const r = mem.recentes[i]
      if (!r.texto.trim()) continue
      // Ignora frases puramente em português do jogador (queremos expressões no idioma-alvo)
      const det = detectarIdiomaOrigem(r.texto, langSup)
      if (det.detectado === 'pt' && !RE_HAN.test(r.texto) && !RE_KANA.test(r.texto) && !RE_ARABE.test(r.texto)) continue
      candidatos.push({
        fonte: 'relacao',
        refId: `rel:${chaveRel}:${i}`,
        npc: npcId,
        onde: ondeBase,
        t: mem.ultimoTurno || mem.ultimaVisita,
        grau: r.quem === 'jogador' ? 'recuperacao' : 'contato',
        trechoOriginal: r.texto.trim(),
        rom: '',
        pt: '',
        itemId: '',
      })
    }
    for (let i = 0; i < mem.ultimasFalas.length; i++) {
      const f = mem.ultimasFalas[i]
      if (!f.orig.trim()) continue
      candidatos.push({
        fonte: 'relacao',
        refId: `fala:${chaveRel}:${i}`,
        npc: npcId,
        onde: ondeBase,
        t: mem.ultimoTurno || mem.ultimaVisita,
        grau: 'contato',
        trechoOriginal: f.orig.trim(),
        rom: f.rom,
        pt: f.pt,
        itemId: '',
      })
    }
  }

  const ofertaNova = (): NonNullable<ResultadoParecido['aprenderNova']> => {
    const trad = traduzirLocal({
      texto: req.intencao || req.rascunho || 'Quero aprender uma expressão nova para responder agora',
      langAlvo: langSup,
      nivel: req.nivel ?? 'A1',
    })
    return {
      disponivel: true,
      chamadaPt: 'Quero aprender uma expressão nova para esta situação',
      sugestaoNova: trad.fala,
      notaPt: 'Expressão nova sugerida para esta cena (não veio de uma memória anterior sua).',
    }
  }

  if (!candidatos.length) {
    return {
      acao: 'parecido',
      encontrou: false,
      memorias: [],
      melhor: null,
      explicacaoPt: `Ainda não há registros de expressões em ${apoioEscritaIdioma(langSup).nome} no seu histórico ou Caderno para reaproveitar aqui. Posso te mostrar uma expressão nova.`,
      aprenderNova: ofertaNova(),
      origem: 'local',
    }
  }

  // Pontuar candidatos reais contra a consulta atual
  const dominiosConsulta = detectarDominios(consulta)
  const tokensConsulta = new Set(
    semDiacriticos(consulta.toLowerCase())
      .split(/[^a-z0-9]+/)
      .filter(w => w.length >= 3 && !STOPWORDS_BUSCA.has(w)),
  )
  const pesoGrau: Record<Grau, number> = { reutilizacao: 1.4, recuperacao: 1.2, apoio: 0.7, contato: 0.4 }

  const ranqueados: MemoriaRealEncontrada[] = []
  for (const c of candidatos) {
    const textoCand = `${c.trechoOriginal} ${c.rom} ${c.pt} ${c.onde}`
    const dominiosCand = detectarDominios(textoCand, c.itemId)
    let domComuns = 0
    for (const d of dominiosConsulta) if (dominiosCand.has(d)) domComuns++

    const tokensCand = new Set(semDiacriticos(textoCand.toLowerCase()).split(/[^a-z0-9]+/).filter(w => w.length >= 3))
    let overlap = 0
    for (const tk of tokensConsulta) if (tokensCand.has(tk)) overlap++

    // Também casa se a consulta e o candidato compartilham 2+ caracteres CJK/árabes
    const cjkOverlap = contarSobreposicaoNativa(consulta, c.trechoOriginal)

    const pontuacao = domComuns * 4 + overlap * 2 + cjkOverlap * 1.5 + (domComuns > 0 || overlap > 0 || cjkOverlap > 0 ? pesoGrau[c.grau] : 0)
    // Limiar rigoroso: não força lembrança sem afinidade real!
    if (pontuacao < 3.5) continue

    const quando = formatarQuando(c.t, agora)
    const npcExib = nomeNpc(c.npc)
    const { adaptacao, comoAdaptarPt } = adaptarMemoriaParaSituacao(
      c,
      consulta,
      langSup,
      dominiosConsulta,
      npcExib,
      req.npcAtual ? nomeNpc(req.npcAtual) : '',
      quando,
    )
    ranqueados.push({
      fonte: c.fonte,
      refId: c.refId,
      npc: c.npc,
      npcNome: npcExib,
      onde: c.onde,
      t: c.t,
      quando,
      grau: c.grau,
      trechoOriginal: c.trechoOriginal,
      falaOriginal: normalizarFalaParaIdioma({ orig: c.trechoOriginal, rom: c.rom, pt: c.pt }, langSup),
      adaptacao,
      comoAdaptarPt,
      pontuacao: Math.round(pontuacao * 100) / 100,
    })
  }

  // Deduplicar por trechoOriginal normalizado mantendo a maior pontuação (e o mais rico em NPC/onde)
  ranqueados.sort((a, b) => b.pontuacao - a.pontuacao || (b.npc ? 1 : 0) - (a.npc ? 1 : 0) || b.t - a.t)
  const vistos = new Set<string>()
  const memorias: MemoriaRealEncontrada[] = []
  for (const m of ranqueados) {
    const k = normalizarParaIdioma(langSup, m.trechoOriginal)
    if (!k || vistos.has(k)) continue
    vistos.add(k)
    memorias.push(m)
    if (memorias.length >= 3) break
  }

  if (!memorias.length) {
    return {
      acao: 'parecido',
      encontrou: false,
      memorias: [],
      melhor: null,
      explicacaoPt: 'Revisei seu Caderno e suas conversas anteriores, mas ainda não há nenhuma expressão parecida com esta situação. Quer aprender uma expressão nova?',
      aprenderNova: ofertaNova(),
      origem: 'local',
    }
  }

  const melhor = memorias[0]
  const ondeTexto = melhor.npcNome ? `com ${melhor.npcNome} (${melhor.onde}, ${melhor.quando})` : `em ${melhor.onde} (${melhor.quando})`
  return {
    acao: 'parecido',
    encontrou: true,
    memorias,
    melhor,
    explicacaoPt: `Você já viu/usou algo parecido ${ondeTexto}: "${melhor.trechoOriginal}". Dá para adaptar a mesma estrutura agora.`,
    aprenderNova: null,
    origem: 'local',
  }
}

const STOPWORDS_BUSCA = new Set([
  'para', 'com', 'que', 'uma', 'uns', 'umas', 'por', 'das', 'dos', 'pelo', 'pela', 'como', 'essa', 'esse',
  'esta', 'este', 'aqui', 'voce', 'dela', 'dele', 'the', 'and', 'for', 'pedir', 'dizer', 'falar', 'responder',
  'perguntar', 'contar', 'usar', 'fazer', 'algo', 'sobre', 'mais', 'muito', 'nao', 'sim', 'quero', 'queria',
])

function contarSobreposicaoNativa(a: string, b: string): number {
  const charsA = new Set([...a].filter(c => RE_HAN.test(c) || RE_KANA.test(c) || RE_ARABE.test(c)))
  if (!charsA.size) return 0
  let n = 0
  for (const c of new Set([...b])) if (charsA.has(c)) n++
  return n
}

function normalizarParaIdioma(lang: string, texto: string): string {
  const code = normalizarCodigoIdioma(lang)
  if (code === 'zh') return normalizarZh(texto)
  if (code === 'ja') return normalizarJa(texto)
  if (code === 'ar' || code === 'arz') return normalizarAr(texto)
  return normalizarLatino(texto).trim()
}

// ── Ação 6: ensaiar ("Quero ensaiar antes de falar") ──

export type VelocidadeAudioEnsaio = 'normal' | 'devagar'

export interface AvaliacaoTranscricaoEnsaio {
  status: 'otimo' | 'quase' | 'tentar_novamente' | 'vazio'
  similaridade: number
  transcricao: string
  alvo: string
  acertou: string[]
  faltou: string[]
  feedbackPt: string
}

export interface TentativaEnsaio {
  id: string
  t: number
  transcricao: string
  avaliacao: AvaliacaoTranscricaoEnsaio
}

export interface EstadoEnsaio {
  ativo: boolean
  /** Sempre true: durante o ensaio o NPC não recebe o turno nem avança o enredo. */
  privado: true
  lang: string
  fala: Fala
  textoOculto: boolean
  velocidade: VelocidadeAudioEnsaio
  taxaAudio: number
  microfoneDisponivel: boolean
  avisoMicrofonePt: string
  escutas: number
  tentativas: TentativaEnsaio[]
  ultimaAvaliacao: AvaliacaoTranscricaoEnsaio | null
  prontoParaEnviar: boolean
}

export interface ResultadoEnsaiar {
  acao: 'ensaiar'
  estado: EstadoEnsaio
  avaliacao: AvaliacaoTranscricaoEnsaio | null
  origem: 'local'
}

const TAXA_VELOCIDADE: Record<VelocidadeAudioEnsaio, number> = { normal: 1, devagar: 0.72 }

export function criarEstadoEnsaio(
  fala: Fala,
  lang: string,
  opts: { microfoneDisponivel?: boolean; avisoMicrofonePt?: string } = {},
): EstadoEnsaio {
  const langSup = idiomaOuPadrao(lang)
  const micOk = opts.microfoneDisponivel !== false
  return {
    ativo: true,
    privado: true,
    lang: langSup,
    fala: normalizarFalaParaIdioma(fala, langSup),
    textoOculto: false,
    velocidade: 'normal',
    taxaAudio: TAXA_VELOCIDADE.normal,
    microfoneDisponivel: micOk,
    avisoMicrofonePt: micOk
      ? ''
      : (opts.avisoMicrofonePt ?? 'Microfone indisponível neste momento. Sua fala continua preservada: você pode ouvir, digitar ou editar antes de enviar.'),
    escutas: 0,
    tentativas: [],
    ultimaAvaliacao: null,
    prontoParaEnviar: Boolean(fala.orig.trim()),
  }
}

export function alternarTextoOcultoEnsaio(estado: EstadoEnsaio, oculto?: boolean): EstadoEnsaio {
  return { ...estado, textoOculto: oculto ?? !estado.textoOculto }
}

export function definirVelocidadeEnsaio(estado: EstadoEnsaio, velocidade: VelocidadeAudioEnsaio): EstadoEnsaio {
  return { ...estado, velocidade, taxaAudio: TAXA_VELOCIDADE[velocidade] }
}

export function registrarEscutaEnsaio(estado: EstadoEnsaio): EstadoEnsaio {
  return { ...estado, escutas: estado.escutas + 1 }
}

export function editarFalaEnsaio(estado: EstadoEnsaio, novoTexto: string): EstadoEnsaio {
  const limpa = novoTexto.trim()
  return {
    ...estado,
    fala: { ...estado.fala, orig: limpa },
    prontoParaEnviar: Boolean(limpa),
  }
}

export function definirMicrofoneEnsaio(estado: EstadoEnsaio, disponivel: boolean, motivoPt?: string): EstadoEnsaio {
  return {
    ...estado,
    microfoneDisponivel: disponivel,
    avisoMicrofonePt: disponivel
      ? ''
      : (motivoPt ?? 'Microfone indisponível ou negado. Sua fala foi mantida: você ainda pode ouvir normalmente ou devagar, digitar e editar antes de enviar.'),
  }
}

export function registrarTranscricaoEnsaio(
  estado: EstadoEnsaio,
  transcricao: string,
  opts: { id?: string; t?: number } = {},
): EstadoEnsaio {
  const avaliacao = avaliarTranscricaoEnsaio(transcricao, estado.fala, estado.lang)
  const tentativa: TentativaEnsaio = {
    id: opts.id ?? `ensaio-${estado.tentativas.length + 1}`,
    t: opts.t ?? Date.now(),
    transcricao,
    avaliacao,
  }
  return {
    ...estado,
    tentativas: [...estado.tentativas, tentativa],
    ultimaAvaliacao: avaliacao,
    prontoParaEnviar: Boolean(estado.fala.orig.trim()),
  }
}

export function reiniciarTentativaEnsaio(estado: EstadoEnsaio): EstadoEnsaio {
  return { ...estado, ultimaAvaliacao: null }
}

export function encerrarEnsaio(estado: EstadoEnsaio, enviar: boolean): { estado: EstadoEnsaio; textoParaEnviar: string | null } {
  const texto = enviar && estado.fala.orig.trim() ? estado.fala.orig.trim() : null
  return {
    estado: { ...estado, ativo: false },
    textoParaEnviar: texto,
  }
}

// ── Comparação tolerante entre transcrição de voz e frase ensaiada (7 idiomas) ──

const DIGITOS_CJK: Record<string, string> = { '0': '零', '1': '一', '2': '二', '3': '三', '4': '四', '5': '五', '6': '六', '7': '七', '8': '八', '9': '九', '10': '十' }

function normalizarCjkVoz(s: string): string {
  return s.replace(/10|[0-9]/g, d => DIGITOS_CJK[d] ?? d)
}

function normalizarEnVoz(s: string): string {
  return normalizarLatino(
    s.replace(/[’']/g, "'")
      .replace(/\bi'm\b/gi, 'i am')
      .replace(/\bi'd\b/gi, 'i would')
      .replace(/\bi'll\b/gi, 'i will')
      .replace(/\bcan't\b/gi, 'cannot')
      .replace(/\bdon't\b/gi, 'do not')
      .replace(/\bdoesn't\b/gi, 'does not')
      .replace(/\bdidn't\b/gi, 'did not')
      .replace(/\blet's\b/gi, 'let us')
      .replace(/\bwhere's\b/gi, 'where is')
      .replace(/\bwhat's\b/gi, 'what is')
      .replace(/\bit's\b/gi, 'it is')
      .replace(/\bthat's\b/gi, 'that is')
      .replace(/\byou're\b/gi, 'you are')
      .replace(/\bwe're\b/gi, 'we are')
      .replace(/\bcolour\b/gi, 'color')
      .replace(/\bcentre\b/gi, 'center')
      .replace(/\bfavourite\b/gi, 'favorite')
      .replace(/\bneighbour\b/gi, 'neighbor'),
  ).trim()
}

function normalizarDeVoz(s: string): string {
  const expand = variantesLatinas(s)
  return (expand[expand.length - 1] ?? normalizarLatino(s)).trim()
}

function levenshtein(a: readonly string[], b: readonly string[]): number {
  const m = a.length, n = b.length
  if (!m) return n
  if (!n) return m
  let prev = Array.from({ length: n + 1 }, (_, j) => j)
  let curr = new Array<number>(n + 1)
  for (let i = 1; i <= m; i++) {
    curr[0] = i
    for (let j = 1; j <= n; j++) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + custo)
    }
    ;[prev, curr] = [curr, prev]
  }
  return prev[n]
}

function unidadesComparaveis(texto: string, lang: string, usarRom = false): string[] {
  const code = normalizarCodigoIdioma(lang)
  if (usarRom) {
    if (code === 'ja') return [...normalizarJa(texto).replace(/を/g, 'お')]
    if (code === 'zh') return [...normalizarZh(texto)]
    return normalizarLatino(texto).trim().split(/\s+/).filter(Boolean)
  }
  if (code === 'zh') {
    const n = normalizarZh(normalizarCjkVoz(texto))
    return [...n]
  }
  if (code === 'ja') {
    const n = normalizarJa(normalizarCjkVoz(texto)).replace(/を/g, 'お')
    return [...n]
  }
  if (code === 'ar' || code === 'arz') {
    const g = grafiaAr(texto).replace(/[^\p{L}\p{N}\s]+/gu, ' ').trim()
    return g ? g.split(/\s+/) : []
  }
  if (code === 'en') {
    const n = normalizarEnVoz(texto)
    return n ? n.split(/\s+/) : []
  }
  if (code === 'de') {
    const n = normalizarDeVoz(texto)
    return n ? n.split(/\s+/) : []
  }
  const n = normalizarLatino(texto).trim()
  return n ? n.split(/\s+/) : []
}

function compararUnidades(obtidas: string[], esperadas: string[]): { sim: number; acertou: string[]; faltou: string[] } {
  if (!obtidas.length || !esperadas.length) return { sim: 0, acertou: [], faltou: esperadas }
  const dist = levenshtein(obtidas, esperadas)
  const simLev = Math.max(0, 1 - dist / Math.max(obtidas.length, esperadas.length))

  // Multiconjunto de acertos/faltas (tolerante à ordem leve)
  const bolsa = new Map<string, number>()
  for (const u of obtidas) bolsa.set(u, (bolsa.get(u) ?? 0) + 1)
  const acertou: string[] = []
  const faltou: string[] = []
  for (const u of esperadas) {
    const n = bolsa.get(u) ?? 0
    if (n > 0) {
      acertou.push(u)
      bolsa.set(u, n - 1)
    } else {
      faltou.push(u)
    }
  }
  const prec = acertou.length / obtidas.length
  const rec = acertou.length / esperadas.length
  const f1 = prec + rec > 0 ? (2 * prec * rec) / (prec + rec) : 0
  const sim = Math.round(Math.max(simLev, (simLev + f1) / 2) * 100) / 100
  return { sim, acertou, faltou }
}

/**
 * Compara com tolerância fonética/ortográfica a transcrição de voz com a frase ensaiada
 * em todos os 7 idiomas (`zh`, `ja`, `de`, `fr`, `arz`, `ar`, `en`).
 */
export function avaliarTranscricaoEnsaio(
  transcricao: string,
  alvo: Fala | string,
  lang: string,
): AvaliacaoTranscricaoEnsaio {
  const code = normalizarCodigoIdioma(lang)
  const falaAlvo: Fala = typeof alvo === 'string' ? { orig: alvo, rom: '', pt: '' } : alvo
  const transLimpa = (transcricao ?? '').trim()
  if (!transLimpa) {
    return {
      status: 'vazio',
      similaridade: 0,
      transcricao: '',
      alvo: falaAlvo.orig,
      acertou: [],
      faltou: unidadesComparaveis(falaAlvo.orig, code),
      feedbackPt: 'Não captei a fala desta vez. Você pode tentar gravar de novo, ouvir devagar ou digitar.',
    }
  }

  // Compara contra escrita nativa
  const uTrans = unidadesComparaveis(transLimpa, code)
  const uAlvo = unidadesComparaveis(falaAlvo.orig, code)
  let melhor = compararUnidades(uTrans, uAlvo)

  // Em idiomas não-latinos, também compara contra `rom` (ex.: ASR devolve hiragana em `ja` ou pinyin/transliteração)
  if (!ehLatino(code) && falaAlvo.rom.trim()) {
    const uTransRom = unidadesComparaveis(transLimpa, code, true)
    const uAlvoRom = unidadesComparaveis(falaAlvo.rom, code, true)
    const compRom = compararUnidades(uTransRom, uAlvoRom)
    if (compRom.sim > melhor.sim) melhor = compRom
  }

  // Em `de`, também compara sem expansão ae/oe/ue caso o ASR tenha preservado trema
  if (code === 'de') {
    const compDireto = compararUnidades(normalizarLatino(transLimpa).trim().split(/\s+/).filter(Boolean), normalizarLatino(falaAlvo.orig).trim().split(/\s+/).filter(Boolean))
    if (compDireto.sim > melhor.sim) melhor = compDireto
  }

  const status: AvaliacaoTranscricaoEnsaio['status'] = melhor.sim >= 0.85 ? 'otimo' : melhor.sim >= 0.55 ? 'quase' : 'tentar_novamente'
  const feedbackPt = status === 'otimo'
    ? 'Ficou muito bem! A pronúncia saiu clara e próxima da frase; se quiser, já pode enviar.'
    : status === 'quase'
      ? 'Quase lá! A maior parte saiu bem; vale ouvir devagar e repetir mais uma vez, ou enviar assim mesmo.'
      : 'A transcrição ficou diferente da frase ensaiada. Ouça devagar e tente mais uma vez — nada foi enviado ao morador.'

  return {
    status,
    similaridade: melhor.sim,
    transcricao: transLimpa,
    alvo: falaAlvo.orig,
    acertou: melhor.acertou,
    faltou: melhor.faltou,
    feedbackPt,
  }
}

// ───────────────────────── 8. Naturalidade e tom ("Soa natural para falar com ela?") ─────────────────────────

export interface AlternativaTom {
  tom: TomResposta
  rotuloPt: string
  fala: Fala
  quandoUsarPt: string
}

export interface ResultadoNaturalidade {
  acao: 'naturalidade'
  fraseOriginal: string
  langAlvo: string
  veredito: 'natural' | 'compreensivel' | 'ajustar'
  avaliacaoPt: string
  versaoRecomendada: Fala
  motivoPt: string
  alternativasTom: [AlternativaTom, AlternativaTom, AlternativaTom]
  origem: 'local' | 'api'
}

const ROTULO_TOM: Record<TomResposta, { rotuloPt: string; quandoUsarPt: string }> = {
  casual: { rotuloPt: 'Mais casual', quandoUsarPt: 'Bom com pessoas jovens, amigos ou conversa descontraída.' },
  educado: { rotuloPt: 'Mais educado', quandoUsarPt: 'Bom com desconhecidos, mais velhos ou ao pedir um favor.' },
  direto: { rotuloPt: 'Mais direto', quandoUsarPt: 'Bom para ir direto ao ponto em frases curtas.' },
}

function construirAlternativasTom(tons: Record<TomResposta, Fala>, lang: IdiomaSuportado): [AlternativaTom, AlternativaTom, AlternativaTom] {
  return [
    { tom: 'casual', ...ROTULO_TOM.casual, fala: normalizarFalaParaIdioma(tons.casual, lang) },
    { tom: 'educado', ...ROTULO_TOM.educado, fala: normalizarFalaParaIdioma(tons.educado, lang) },
    { tom: 'direto', ...ROTULO_TOM.direto, fala: normalizarFalaParaIdioma(tons.direto, lang) },
  ]
}

export function avaliarNaturalidadeLocal(
  frase: string,
  langAlvo: string,
  opts: { tomDesejado?: TomResposta; contexto?: ContextoCenaAssistente } = {},
): ResultadoNaturalidade {
  const langSup = idiomaOuPadrao(langAlvo)
  const original = (frase ?? '').trim()
  const nomeNpc = opts.contexto?.ficha?.nome ?? opts.contexto?.npcNome ?? 'esse morador'

  // 1. Checa ajustes gramaticais/idiomáticos comuns por idioma
  let veredito: ResultadoNaturalidade['veredito'] = 'natural'
  let corrigida: Fala | null = null
  let motivoPt = `Sua frase soa natural e fácil de entender para falar com ${nomeNpc}.`

  if (langSup === 'zh') {
    if (/我是很/.test(original)) {
      veredito = 'ajustar'
      const orig = original.replace(/我是很/g, '我很')
      corrigida = { orig, rom: '', pt: 'Versão sem 是 antes de adjetivo.' }
      motivoPt = 'Em mandarim, antes de adjetivos com 很 não se usa 是: prefira 我很… em vez de 我是很…'
    } else if (/您/.test(original) && opts.contexto?.ficha?.id === 'xiaoyun') {
      veredito = 'compreensivel'
      const orig = original.replace(/您/g, '你')
      corrigida = { orig, rom: '', pt: 'Versão mais próxima e natural com a Xiǎo Yún.' }
      motivoPt = 'Está super educado, mas com a Xiǎo Yún (19 anos) usar 你 soa mais natural e próximo do que 您.'
    } else if (/喜欢拍$/.test(original.replace(/[。！？!?.]+$/, ''))) {
      veredito = 'ajustar'
      corrigida = { orig: original.replace(/喜欢拍(?=[。！？!?.]*$)/, '喜欢拍照'), rom: '… xǐhuan pāizhào', pt: '… gosto de tirar fotos' }
      motivoPt = 'Sem objeto depois de 拍, o natural é dizer 拍照 (tirar fotos).'
    }
  } else if (langSup === 'ja') {
    if (/(?:おいしい|きれい|たのしい)なです/.test(original) || /oishii na desu/i.test(original)) {
      veredito = 'ajustar'
      corrigida = { orig: original.replace(/なです/g, 'です').replace(/na desu/gi, 'desu'), rom: '', pt: 'Forma natural sem な antes de です.' }
      motivoPt = 'Adjetivo terminado em -i vai direto antes de です (sem な).'
    }
  } else if (langSup === 'de') {
    if (/\bich möchte ein kaffee\b/i.test(original) || /\bich mochte ein kaffee\b/i.test(original)) {
      veredito = 'ajustar'
      corrigida = { orig: 'Ich möchte einen Kaffee, bitte.', rom: '', pt: 'Eu gostaria de um café, por favor.' }
      motivoPt = 'Depois de möchte, Kaffee (masculino) pede acusativo: einen Kaffee.'
    }
  } else if (langSup === 'fr') {
    if (/\bun tarte\b/i.test(original)) {
      veredito = 'ajustar'
      corrigida = { orig: original.replace(/\bun tarte\b/i, 'une tarte'), rom: '', pt: 'Ajuste de gênero feminino (une tarte).' }
      motivoPt = 'Em francês, tarte é feminino: use une tarte.'
    }
  } else if (langSup === 'en') {
    if (/\ba umbrella\b/i.test(original)) {
      veredito = 'ajustar'
      corrigida = { orig: original.replace(/\ba umbrella\b/i, 'an umbrella'), rom: '', pt: 'Ajuste de artigo antes de som de vogal (an umbrella).' }
      motivoPt = 'Antes de som de vogal, use "an" (an umbrella).'
    }
  }

  // 2. Busca intenção próxima para gerar alternativas de tom coerentes com o sentido da frase
  const intencao = casarIntencaoPorAlvo(original, langSup) ?? casarIntencaoLocal(original)
  const tonsBase: Record<TomResposta, Fala> = intencao
    ? intencao.porIdioma[langSup].tons
    : gerarTonsParaFrase(original, langSup)

  const recomendada = corrigida
    ? normalizarFalaParaIdioma(corrigida, langSup)
    : opts.tomDesejado
      ? normalizarFalaParaIdioma(tonsBase[opts.tomDesejado], langSup)
      : normalizarFalaParaIdioma({ orig: original, rom: '', pt: 'Sua frase pronta para enviar.' }, langSup)

  const avaliacaoPt = veredito === 'natural'
    ? `Sim! Soa natural para falar com ${nomeNpc}. Se quiser, você pode experimentar um tom diferente abaixo.`
    : veredito === 'compreensivel'
      ? `Dá para entender perfeitamente, e com um pequeno ajuste de registro fica ainda mais natural com ${nomeNpc}.`
      : `A ideia dá para entender, mas um pequeno ajuste deixa a frase bem mais natural em ${apoioEscritaIdioma(langSup).nome}.`

  return {
    acao: 'naturalidade',
    fraseOriginal: original,
    langAlvo: langSup,
    veredito,
    avaliacaoPt,
    versaoRecomendada: recomendada,
    motivoPt,
    alternativasTom: construirAlternativasTom(tonsBase, langSup),
    origem: 'local',
  }
}

function casarIntencaoPorAlvo(frase: string, lang: IdiomaSuportado): IntencaoLocal | null {
  const norm = normalizarParaIdioma(lang, frase)
  if (!norm) return null
  for (const intent of INTENCOES_LOCAIS) {
    const p = intent.porIdioma[lang]
    const amostras = [p.normal.orig, p.simples.orig, p.tons.casual.orig, p.tons.educado.orig, p.tons.direto.orig]
    if (amostras.some(a => {
      const an = normalizarParaIdioma(lang, a)
      return an && (norm === an || norm.includes(an) || an.includes(norm))
    })) {
      return intent
    }
  }
  // Heurística por palavras-chave nativas
  if (/(?:拍照|照片|写真を撮|foto|fotograf|photo|صورة|أصور|تصوير)/i.test(frase)) {
    if (/(?:带我去|地方|場所|zeigen|montrer|show|توريني|تريني|فين|أين|在哪儿)/i.test(frase)) {
      return INTENCOES_LOCAIS.find(i => i.id === 'mostrar_ponto_foto')!
    }
    if (/(?:为什么|どうして|warum|pourquoi|ليه|لماذا|why)/i.test(frase)) {
      return INTENCOES_LOCAIS.find(i => i.id === 'porque_noite')!
    }
    if (/(?:晚上|鼓楼|夜|nachts|nuit|بالليل|الليل|night)/i.test(frase)) {
      return INTENCOES_LOCAIS.find(i => i.id === 'gostar_foto_noite_torre')!
    }
    return INTENCOES_LOCAIS.find(i => i.id === 'gostar_tirar_fotos')!
  }
  return null
}

function gerarTonsParaFrase(original: string, lang: IdiomaSuportado): Record<TomResposta, Fala> {
  const base = original.replace(/[.!?。！？؟]+$/, '').trim()
  const ehPerg = /[?？؟]$/.test(original)
  const p = (s: string) => (ehPerg ? (lang === 'zh' || lang === 'ja' ? `${s}？` : lang === 'ar' || lang === 'arz' ? `${s}؟` : `${s}?`) : s)
  const porIdioma: MapaIdiomas<Record<TomResposta, Fala>> = {
    zh: {
      casual: { orig: `${base}${ehPerg ? '呀？' : '！'}`, rom: '', pt: 'Tom mais descontraído.' },
      educado: { orig: `请问，${p(base)}`, rom: '', pt: 'Tom mais educado.' },
      direto: { orig: p(base), rom: '', pt: 'Tom mais direto.' },
    },
    ja: {
      casual: { orig: `${base}${ehPerg ? '？' : 'よ！'}`, rom: '', pt: 'Tom mais casual.' },
      educado: { orig: `すみません、${p(base)}`, rom: '', pt: 'Tom mais educado.' },
      direto: { orig: p(base), rom: '', pt: 'Tom mais direto.' },
    },
    de: {
      casual: { orig: `${base}${ehPerg ? '?' : '!'}`, rom: '', pt: 'Tom mais casual.' },
      educado: { orig: `Entschuldigung, ${p(base)}`, rom: '', pt: 'Tom mais educado.' },
      direto: { orig: p(base), rom: '', pt: 'Tom mais direto.' },
    },
    fr: {
      casual: { orig: `${base}${ehPerg ? ' ?' : ' !'}`, rom: '', pt: 'Tom mais casual.' },
      educado: { orig: `Excusez-moi, ${p(base)}`, rom: '', pt: 'Tom mais educado.' },
      direto: { orig: p(base), rom: '', pt: 'Tom mais direto.' },
    },
    arz: {
      casual: { orig: `${base}${ehPerg ? '؟' : '!'}`, rom: '', pt: 'Tom mais descontraído.' },
      educado: { orig: `لو سمحت، ${p(base)}`, rom: '', pt: 'Tom mais educado.' },
      direto: { orig: p(base), rom: '', pt: 'Tom mais direto.' },
    },
    ar: {
      casual: { orig: `${base}${ehPerg ? '؟' : '!'}`, rom: '', pt: 'Tom mais próximo.' },
      educado: { orig: `من فضلك، ${p(base)}`, rom: '', pt: 'Tom mais educado.' },
      direto: { orig: p(base), rom: '', pt: 'Tom mais direto.' },
    },
    en: {
      casual: { orig: `${base}${ehPerg ? '?' : '!'}`, rom: '', pt: 'Tom mais casual.' },
      educado: { orig: `Excuse me, ${p(base)}`, rom: '', pt: 'Tom mais educado.' },
      direto: { orig: p(base), rom: '', pt: 'Tom mais direto.' },
    },
  }
  return porIdioma[lang]
}

// ───────────────────────── 9. Contrato unificado e dispatcher local ─────────────────────────

export interface PedidoAssistenteBase {
  langAlvo: string
  nivel: Level
  contexto?: ContextoCenaAssistente
}

export type PedidoAssistente =
  | ({ acao: 'traduzir' } & PedidoTraducao)
  | (PedidoAssistenteBase & {
      acao: 'entender'
      ultimaFalaNpc: Fala
    })
  | (PedidoAssistenteBase & {
      acao: 'ideias'
      ultimaFalaNpc?: Fala | null
    })
  | (PedidoAssistenteBase & {
      acao: 'falta_palavra'
      rascunho: string
      selInicio?: number
      selFim?: number
    })
  | (PedidoAssistenteBase & {
      acao: 'comeco'
      intencaoPt: string
      rascunho?: string
    })
  | (PedidoAssistenteBase & {
      acao: 'parecido'
      intencaoPt?: string
      rascunho?: string
      fontes: Omit<FontesMemoriaReal, 'lang'> & { lang?: string }
    })
  | (PedidoAssistenteBase & {
      acao: 'naturalidade'
      frase: string
      tomDesejado?: TomResposta
    })
  | (PedidoAssistenteBase & {
      acao: 'ensaiar'
      fala: Fala
      transcricao?: string
      microfoneDisponivel?: boolean
    })

export type ResultadoAssistente =
  | ResultadoTraducao
  | ResultadoEntender
  | ResultadoIdeias
  | ResultadoFaltaPalavra
  | ResultadoComeco
  | ResultadoParecido
  | ResultadoNaturalidade
  | ResultadoEnsaiar

/** Executa qualquer função do assistente de forma 100% local e determinística (sem rede, sem API). */
export function executarAssistenteLocal(pedido: PedidoAssistente): ResultadoAssistente {
  switch (pedido.acao) {
    case 'traduzir':
      return traduzirLocal(pedido)
    case 'entender':
      return entenderLocal(pedido.ultimaFalaNpc, pedido.contexto)
    case 'ideias':
      return ideiasLocal({
        ...pedido.contexto,
        ultimaFalaNpc: pedido.ultimaFalaNpc ?? pedido.contexto?.ultimaFalaNpc,
      })
    case 'falta_palavra':
      return faltaPalavraLocal(pedido.rascunho, pedido.langAlvo, {
        selInicio: pedido.selInicio,
        selFim: pedido.selFim,
        contexto: pedido.contexto,
      })
    case 'comeco':
      return comecoLocal(pedido.intencaoPt, pedido.langAlvo, pedido.nivel, pedido.contexto)
    case 'parecido':
      return buscarMemoriaReal(
        {
          intencao: pedido.intencaoPt,
          rascunho: pedido.rascunho,
          ultimaFalaNpc: pedido.contexto?.ultimaFalaNpc,
          situacao: pedido.contexto?.situacao,
          npcAtual: pedido.contexto?.ficha?.id ?? pedido.contexto?.npcId,
          nivel: pedido.nivel,
        },
        { ...pedido.fontes, lang: pedido.fontes.lang ?? pedido.langAlvo },
      )
    case 'naturalidade':
      return avaliarNaturalidadeLocal(pedido.frase, pedido.langAlvo, {
        tomDesejado: pedido.tomDesejado,
        contexto: pedido.contexto,
      })
    case 'ensaiar': {
      let estado = criarEstadoEnsaio(pedido.fala, pedido.langAlvo, {
        microfoneDisponivel: pedido.microfoneDisponivel,
      })
      let avaliacao: AvaliacaoTranscricaoEnsaio | null = null
      if (pedido.transcricao !== undefined) {
        estado = registrarTranscricaoEnsaio(estado, pedido.transcricao)
        avaliacao = estado.ultimaAvaliacao
      }
      return { acao: 'ensaiar', estado, avaliacao, origem: 'local' }
    }
  }
}

// ───────────────────────── 10. Prompts, esquemas JSON e parser do servidor ─────────────────────────

const DEF_FALA = {
  type: 'object',
  additionalProperties: false,
  required: ['orig', 'rom', 'pt'],
  properties: {
    orig: { type: 'string' },
    rom: { type: 'string' },
    pt: { type: 'string' },
  },
} as const

/** Esquemas JSON (structured outputs compatíveis com Claude no servidor), um por ação do assistente. */
export const ESQUEMA_ASSISTENTE = {
  traduzir: {
    type: 'object',
    additionalProperties: false,
    required: ['fala', 'notas'],
    properties: {
      fala: { $ref: '#/$defs/fala' },
      notas: { type: 'array', items: { type: 'string' } },
    },
    $defs: { fala: DEF_FALA },
  },
  entender: {
    type: 'object',
    additionalProperties: false,
    required: ['tipoIntencao', 'intencaoPt', 'situacaoSocialPt', 'oQueEsperaPt', 'leiturasPlausiveis'],
    properties: {
      tipoIntencao: { type: 'string', enum: ['pergunta', 'convite', 'brincadeira', 'comentario', 'pedido', 'ambiguo'] },
      intencaoPt: { type: 'string' },
      situacaoSocialPt: { type: 'string' },
      oQueEsperaPt: { type: 'string' },
      leiturasPlausiveis: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['tipo', 'leitura', 'comoReagir'],
          properties: {
            tipo: { type: 'string', enum: ['pergunta', 'convite', 'brincadeira', 'comentario', 'pedido'] },
            leitura: { type: 'string' },
            comoReagir: { type: 'string' },
          },
        },
      },
    },
  },
  ideias: {
    type: 'object',
    additionalProperties: false,
    required: ['ideias', 'conviteAutoralPt'],
    properties: {
      ideias: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['id', 'rumo', 'tituloPt', 'descricaoPt', 'abreRumoPt'],
          properties: {
            id: { type: 'string' },
            rumo: { type: 'string', enum: ['agir_na_cena', 'aprofundar_morador', 'compartilhar_de_si', 'mudar_assunto'] },
            tituloPt: { type: 'string' },
            descricaoPt: { type: 'string' },
            abreRumoPt: { type: 'string' },
          },
        },
      },
      conviteAutoralPt: { type: 'string' },
    },
  },
  falta_palavra: {
    type: 'object',
    additionalProperties: false,
    required: ['sugestoes', 'orientacaoPt'],
    properties: {
      sugestoes: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['fala', 'notaPt'],
          properties: {
            fala: { $ref: '#/$defs/fala' },
            notaPt: { type: 'string' },
          },
        },
      },
      orientacaoPt: { type: 'string' },
    },
    $defs: { fala: DEF_FALA },
  },
  comeco: {
    type: 'object',
    additionalProperties: false,
    required: ['comeco', 'pistaExtra', 'dicaConstrucaoPt', 'fraseInteira'],
    properties: {
      comeco: { $ref: '#/$defs/fala' },
      pistaExtra: { $ref: '#/$defs/fala' },
      dicaConstrucaoPt: { type: 'string' },
      fraseInteira: { $ref: '#/$defs/fala' },
    },
    $defs: { fala: DEF_FALA },
  },
  parecido: {
    type: 'object',
    additionalProperties: false,
    required: ['refIdEscolhido', 'explicacaoPt', 'adaptacao', 'comoAdaptarPt', 'sugestaoNova', 'notaNovaPt'],
    properties: {
      refIdEscolhido: { type: 'string' },
      explicacaoPt: { type: 'string' },
      adaptacao: { $ref: '#/$defs/fala' },
      comoAdaptarPt: { type: 'string' },
      sugestaoNova: { $ref: '#/$defs/fala' },
      notaNovaPt: { type: 'string' },
    },
    $defs: { fala: DEF_FALA },
  },
  naturalidade: {
    type: 'object',
    additionalProperties: false,
    required: ['veredito', 'avaliacaoPt', 'versaoRecomendada', 'motivoPt', 'alternativasTom'],
    properties: {
      veredito: { type: 'string', enum: ['natural', 'compreensivel', 'ajustar'] },
      avaliacaoPt: { type: 'string' },
      versaoRecomendada: { $ref: '#/$defs/fala' },
      motivoPt: { type: 'string' },
      alternativasTom: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['tom', 'fala', 'quandoUsarPt'],
          properties: {
            tom: { type: 'string', enum: ['casual', 'educado', 'direto'] },
            fala: { $ref: '#/$defs/fala' },
            quandoUsarPt: { type: 'string' },
          },
        },
      },
    },
    $defs: { fala: DEF_FALA },
  },
} as const

export interface PromptAssistente {
  versao: string
  acao: AcaoLlmAssistente
  sistema: string
  usuario: string
  esquema: Record<string, unknown>
}

function resumoContextoCena(ctx?: ContextoCenaAssistente): string {
  if (!ctx) return ''
  const linhas: string[] = []
  if (ctx.ficha) {
    linhas.push(`Morador: ${ctx.ficha.nome} (${ctx.ficha.cidade}, ${ctx.ficha.lang}). ${ctx.ficha.quem}`)
    linhas.push(`Personalidade: ${ctx.ficha.personalidade}`)
    if (ctx.ficha.gostos.length) linhas.push(`Gostos: ${ctx.ficha.gostos.join('; ')}`)
    if (ctx.ficha.objetos.length) linhas.push(`Objetos à vista: ${ctx.ficha.objetos.map(o => `${o.orig} (${o.pt})`).join('; ')}`)
  } else if (ctx.npcNome || ctx.npcId) {
    linhas.push(`Morador: ${ctx.npcNome ?? ctx.npcId}${ctx.cidade ? ` (${ctx.cidade})` : ''}`)
  }
  if (ctx.periodo) linhas.push(`Período: ${ctx.periodo}`)
  if (ctx.situacao) linhas.push(`Situação atual: ${ctx.situacao}`)
  if (ctx.ultimaFalaNpc?.orig) {
    linhas.push(`Última fala do morador: "${ctx.ultimaFalaNpc.orig}"${ctx.ultimaFalaNpc.rom ? ` (${ctx.ultimaFalaNpc.rom})` : ''} — PT: "${ctx.ultimaFalaNpc.pt}"`)
  }
  if (ctx.historicoRecente?.length) {
    const rec = ctx.historicoRecente.slice(-4).map(t => `${t.quem === 'npc' ? 'Morador' : 'Jogador'}: ${t.texto}`).join('\n')
    linhas.push(`Turnos recentes:\n${rec}`)
  }
  return linhas.join('\n')
}

/**
 * Monta prompt estável (`sistema`) + entrada específica (`usuario`) + esquema JSON (`esquema`)
 * para chamar o modelo no servidor para qualquer ação do assistente (exceto `ensaiar`, que é local).
 */
export function montarPromptAssistente(pedido: Exclude<PedidoAssistente, { acao: 'ensaiar' }>): PromptAssistente {
  const langSup = idiomaOuPadrao(pedido.langAlvo)
  const apoio = apoioEscritaIdioma(langSup)
  const pacote = IDIOMAS_CONVERSA[langSup]
  const regrasIdioma = [
    `Idioma-alvo: ${apoio.nome} (${langSup}), nível do jogador: ${pedido.nivel}.`,
    `Regra de escrita: ${apoio.guiaPrompt}`,
    pacote?.escrita ? `Detalhe do idioma: ${pacote.escrita}.` : '',
    pacote?.romanizacao ? `Campo "rom": ${pacote.romanizacao}.` : '',
  ].filter(Boolean).join('\n')

  const baseSistema = `Você é o assistente de conversa de um jogo de imersão em idiomas para brasileiros. Versão: ${ASSISTENTE_VERSAO}.
Responda SEMPRE apenas com JSON válido que obedeça estritamente ao esquema pedido, sem comentários fora do JSON e sem inventar fatos da cena.
${regrasIdioma}`

  const cena = resumoContextoCena(pedido.contexto)
  let regraAcao = ''
  let usuario = ''

  switch (pedido.acao) {
    case 'traduzir': {
      const det = detectarIdiomaOrigem(pedido.texto, langSup, pedido.idiomaOrigem ?? 'auto')
      regraAcao = `Ação: TRADUZIR a fala do jogador para ${apoio.nome}.
- Preserve a intenção, o tom e detalhes importantes (pessoas, lugares, horários, condições).
- ${pedido.simplificar ? `MODO "MAIS FÁCIL DE FALAR" ATIVO: simplifique vocabulário e estrutura para nível ${pedido.nivel}, encurtando sem perder a intenção, o tom nem os detalhes importantes.` : `Adapte a naturalidade ao nível ${pedido.nivel}.`}
- Em "notas", dê 0 a 2 notas curtas em português (ex.: escolha de tom ou o que foi mantido na simplificação).`
      usuario = `${cena ? `${cena}\n\n` : ''}Idioma de origem efetivo: ${det.efetivo}${det.manual ? ' (selecionado manualmente)' : ' (detectado)'}.
Simplificar ("Mais fácil de falar"): ${pedido.simplificar ? 'sim' : 'não'}.
${pedido.tom ? `Tom desejado: ${pedido.tom}.\n` : ''}${pedido.traducaoAnterior?.orig ? `Prévia anterior a simplificar: ${pedido.traducaoAnterior.orig}\n` : ''}Texto original do jogador: "${pedido.texto}"`
      break
    }
    case 'entender':
      regraAcao = `Ação: ENTENDER ("O que ela quis dizer?").
- Explique em português a intenção pragmática da última fala do morador e a situação social (não apenas a tradução literal).
- Classifique "tipoIntencao" em: pergunta | convite | brincadeira | comentario | pedido | ambiguo.
- Se "tipoIntencao" for "ambiguo", preencha "leiturasPlausiveis" com 2 ou 3 leituras distintas possíveis.`
      usuario = `${cena ? `${cena}\n\n` : ''}Última fala a explicar:
orig: "${pedido.ultimaFalaNpc.orig}"
rom: "${pedido.ultimaFalaNpc.rom}"
pt: "${pedido.ultimaFalaNpc.pt}"`
      break
    case 'ideias':
      regraAcao = `Ação: IDEIAS ("Me dá uma ideia").
- Devolva EXATAMENTE 3 intenções em português com rumos realmente distintos (ex.: agir_na_cena, aprofundar_morador, compartilhar_de_si) e possíveis nesta cena.
- PROIBIDO revelar frases prontas no idioma-alvo: tudo em "ideias" deve ser apenas em português, deixando o jogador formular depois.
- Inclua "conviteAutoralPt" convidando a escrever uma 4ª ideia própria.`
      usuario = `${cena ? `${cena}\n\n` : ''}Gere 3 intenções distintas em português para responder agora.`
      break
    case 'falta_palavra': {
      const alvo = extrairAlvoLacuna(pedido.rascunho, pedido.selInicio, pedido.selFim, langSup)
      regraAcao = `Ação: FALTA_PALAVRA ("Só me falta uma palavra").
- Trabalhe CIRURGICAMENTE dentro do rascunho já escrito pelo jogador.
- Devolva de 1 a 3 sugestões que substituam APENAS o trecho-alvo (sem reescrever a frase inteira).
- "fala.orig" deve ser exclusivamente a palavra ou expressão curta pronta para entrar exatamente no lugar da lacuna.`
      usuario = `${cena ? `${cena}\n\n` : ''}Rascunho completo: "${pedido.rascunho}"
Alvo extraído: "${alvo?.trechoBruto ?? ''}" (consulta: "${alvo?.consulta ?? ''}", tipo: ${alvo?.tipo ?? 'final'}).
Antes do alvo: "${alvo?.antes ?? pedido.rascunho}" | Depois do alvo: "${alvo?.depois ?? ''}".`
      break
    }
    case 'comeco':
      regraAcao = `Ação: COMECO ("Me dá só o começo").
- Devolva 3 degraus progressivos compatíveis com a intenção e o nível ${pedido.nivel}:
  1) "comeco": só a abertura curta (terminando em "…"), sem revelar a frase inteira;
  2) "pistaExtra": mais um pedaço ou molde com lacuna ("…");
  3) "fraseInteira": frase completa natural para o nível ${pedido.nivel}.`
      usuario = `${cena ? `${cena}\n\n` : ''}Intenção do jogador (PT): "${pedido.intencaoPt}"${pedido.rascunho ? `\nRascunho atual: "${pedido.rascunho}"` : ''}`
      break
    case 'parecido': {
      const buscaReal = buscarMemoriaReal(
        {
          intencao: pedido.intencaoPt,
          rascunho: pedido.rascunho,
          ultimaFalaNpc: pedido.contexto?.ultimaFalaNpc,
          situacao: pedido.contexto?.situacao,
          npcAtual: pedido.contexto?.ficha?.id ?? pedido.contexto?.npcId,
          nivel: pedido.nivel,
        },
        { ...pedido.fontes, lang: pedido.fontes.lang ?? langSup },
      )
      regraAcao = `Ação: PARECIDO ("Já sei dizer algo parecido?").
- REGRA CRÍTICA ANTI-ALUCINAÇÃO: você só pode citar uma lembrança que esteja listada em "Memórias reais verificadas" abaixo, usando exatamente o refId dela em "refIdEscolhido".
- Se a lista estiver vazia ou nenhuma memória servir à intenção, deixe "refIdEscolhido" vazio (""), explique honestamente em "explicacaoPt" que ainda não há registro compatível e ofereça uma expressão nova em "sugestaoNova". NUNCA invente conversa ou memória anterior.`
      const listaMem = buscaReal.memorias.length
        ? buscaReal.memorias.map(m => `- [${m.refId}] (${m.npcNome || 'sem NPC'}, ${m.onde}, ${m.quando}, grau ${m.grau}): "${m.trechoOriginal}"`).join('\n')
        : '(nenhuma memória real compatível encontrada)'
      usuario = `${cena ? `${cena}\n\n` : ''}Intenção atual: "${pedido.intencaoPt ?? pedido.rascunho ?? ''}"
Memórias reais verificadas do jogador:
${listaMem}`
      break
    }
    case 'naturalidade':
      regraAcao = `Ação: NATURALIDADE ("Soa natural para falar com ela?").
- Avalie se a frase pronta do jogador soa natural em ${apoio.nome} para falar com este morador.
- Devolva "veredito" (natural | compreensivel | ajustar), "versaoRecomendada", "motivoPt" e EXATAMENTE 3 "alternativasTom" (casual, educado, direto).`
      usuario = `${cena ? `${cena}\n\n` : ''}${pedido.tomDesejado ? `Tom desejado: ${pedido.tomDesejado}\n` : ''}Frase pronta do jogador: "${pedido.frase}"`
      break
  }

  return {
    versao: ASSISTENTE_VERSAO,
    acao: pedido.acao,
    sistema: `${baseSistema}\n\n${regraAcao}`,
    usuario,
    esquema: ESQUEMA_ASSISTENTE[pedido.acao] as unknown as Record<string, unknown>,
  }
}

const strLimpa = (x: unknown, max = 400) => (typeof x === 'string' ? x : '').trim().slice(0, max)

function lerFalaValidada(x: unknown, lang: string): Fala | null {
  const o = x as Record<string, unknown> | null
  if (!o || typeof o !== 'object') return null
  const orig = strLimpa(o.orig, 240)
  if (!orig) return null
  return normalizarFalaParaIdioma({ orig, rom: strLimpa(o.rom, 320), pt: strLimpa(o.pt, 320) }, lang)
}

function extrairJsonBruto(texto: string): Record<string, unknown> | null {
  const ini = texto.indexOf('{')
  const fim = texto.lastIndexOf('}')
  if (ini < 0 || fim <= ini) return null
  try {
    const parsed = JSON.parse(texto.slice(ini, fim + 1))
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null
  } catch {
    return null
  }
}

/**
 * Valida e converte o JSON devolvido pelo modelo no servidor em `ResultadoAssistente`.
 * Devolve `null` se o JSON estiver inválido ou incompleto (o servidor então usa `executarAssistenteLocal`).
 * Garante invariantes determinísticas: `rom: ""` em latinos, cursor exato em `falta_palavra` e zero alucinação em `parecido`.
 */
export function lerRespostaAssistente(
  texto: string,
  pedido: Exclude<PedidoAssistente, { acao: 'ensaiar' }>,
): ResultadoAssistente | null {
  const o = extrairJsonBruto(texto)
  if (!o) return null
  const langSup = idiomaOuPadrao(pedido.langAlvo)
  const apoio = apoioEscritaIdioma(langSup)

  switch (pedido.acao) {
    case 'traduzir': {
      const fala = lerFalaValidada(o.fala, langSup)
      if (!fala) return null
      const det = detectarIdiomaOrigem(pedido.texto, langSup, pedido.idiomaOrigem ?? 'auto')
      const notas = (Array.isArray(o.notas) ? o.notas : []).map(v => strLimpa(v, 220)).filter(Boolean).slice(0, 3)
      const jaNoIdiomaAlvo = det.efetivo === langSup || (langSup === 'ar' && det.efetivo === 'arz') || (langSup === 'arz' && det.efetivo === 'ar')
      return {
        acao: 'traduzir',
        textoOriginal: pedido.texto.trim(),
        idiomaOrigemDetectado: det.detectado,
        idiomaOrigemEfetivo: det.efetivo,
        origemManual: det.manual,
        langAlvo: langSup,
        apoioEscrita: apoio,
        fala,
        simplificado: Boolean(pedido.simplificar),
        nivel: pedido.nivel,
        notas,
        jaNoIdiomaAlvo,
        origem: 'api',
      }
    }
    case 'entender': {
      const tipos: readonly TipoIntencaoNpc[] = ['pergunta', 'convite', 'brincadeira', 'comentario', 'pedido', 'ambiguo']
      const tipo = tipos.includes(o.tipoIntencao as TipoIntencaoNpc) ? (o.tipoIntencao as TipoIntencaoNpc) : null
      const intencaoPt = strLimpa(o.intencaoPt, 400)
      const situacaoSocialPt = strLimpa(o.situacaoSocialPt, 400)
      const oQueEsperaPt = strLimpa(o.oQueEsperaPt, 300)
      if (!tipo || !intencaoPt) return null
      const leiturasPlausiveis: LeituraPlausivel[] = (Array.isArray(o.leiturasPlausiveis) ? o.leiturasPlausiveis : [])
        .map(raw => {
          const item = raw as Record<string, unknown> | null
          const sub = item?.tipo as Exclude<TipoIntencaoNpc, 'ambiguo'>
          const valido = ['pergunta', 'convite', 'brincadeira', 'comentario', 'pedido'].includes(sub)
          const leitura = strLimpa(item?.leitura, 260)
          const comoReagir = strLimpa(item?.comoReagir, 220)
          return valido && leitura ? { tipo: sub, leitura, comoReagir } : null
        })
        .filter((x): x is LeituraPlausivel => x !== null)
        .slice(0, 3)
      if (tipo === 'ambiguo' && leiturasPlausiveis.length < 2) return null
      return {
        acao: 'entender',
        falaAnalisada: pedido.ultimaFalaNpc,
        tipoIntencao: tipo,
        intencaoPt,
        situacaoSocialPt: situacaoSocialPt || intencaoPt,
        oQueEsperaPt,
        leiturasPlausiveis,
        origem: 'api',
      }
    }
    case 'ideias': {
      const rumosValidos: readonly RumoIdeia[] = ['agir_na_cena', 'aprofundar_morador', 'compartilhar_de_si', 'mudar_assunto']
      const lista = (Array.isArray(o.ideias) ? o.ideias : [])
        .map((raw, idx) => {
          const item = raw as Record<string, unknown> | null
          const tituloPt = limparSoPortugues(strLimpa(item?.tituloPt, 140))
          const descricaoPt = limparSoPortugues(strLimpa(item?.descricaoPt, 260))
          const abreRumoPt = limparSoPortugues(strLimpa(item?.abreRumoPt, 200))
          const rumo = rumosValidos.includes(item?.rumo as RumoIdeia) ? (item?.rumo as RumoIdeia) : rumosValidos[idx % rumosValidos.length]
          return tituloPt ? { id: strLimpa(item?.id, 40) || `ideia-${idx + 1}`, rumo, tituloPt, descricaoPt: descricaoPt || tituloPt, abreRumoPt } : null
        })
        .filter((x): x is IdeiaResposta => x !== null)
        .slice(0, 3)
      if (lista.length !== 3) return null
      return {
        acao: 'ideias',
        ideias: lista as [IdeiaResposta, IdeiaResposta, IdeiaResposta],
        conviteAutoralPt: strLimpa(o.conviteAutoralPt, 200) || 'Ou escreva sua própria ideia autoral.',
        origem: 'api',
      }
    }
    case 'falta_palavra': {
      const alvo = extrairAlvoLacuna(pedido.rascunho, pedido.selInicio, pedido.selFim, langSup)
      if (!alvo) return null
      const sugestoes: SugestaoLacuna[] = (Array.isArray(o.sugestoes) ? o.sugestoes : [])
        .map(raw => {
          const item = raw as Record<string, unknown> | null
          const fala = lerFalaValidada(item?.fala, langSup)
          if (!fala) return null
          return {
            fala,
            rotulo: formatarFalaCurta(fala, langSup),
            notaPt: strLimpa(item?.notaPt, 200),
            previa: inserirNaLacuna(pedido.rascunho, alvo, fala.orig),
          }
        })
        .filter((x): x is SugestaoLacuna => x !== null)
        .slice(0, 3)
      if (!sugestoes.length) return null
      return {
        acao: 'falta_palavra',
        rascunhoOriginal: pedido.rascunho,
        alvo,
        sugestoes,
        orientacaoPt: strLimpa(o.orientacaoPt, 220) || 'Toque numa sugestão para preencher apenas o trecho escolhido.',
        origem: 'api',
      }
    }
    case 'comeco': {
      const comeco = lerFalaValidada(o.comeco, langSup)
      const pistaExtra = lerFalaValidada(o.pistaExtra, langSup)
      const fraseInteira = lerFalaValidada(o.fraseInteira, langSup)
      if (!comeco || !pistaExtra || !fraseInteira) return null
      return {
        acao: 'comeco',
        intencaoPt: pedido.intencaoPt,
        nivel: pedido.nivel,
        comeco,
        rotuloComeco: formatarFalaCurta(comeco, langSup),
        pistaExtra,
        dicaConstrucaoPt: strLimpa(o.dicaConstrucaoPt, 260),
        fraseInteira,
        origem: 'api',
      }
    }
    case 'parecido': {
      // Anti-alucinação estrita: só aceita `encontrou: true` se `refIdEscolhido` corresponder a uma memória REAL verificada.
      const baseReal = buscarMemoriaReal(
        {
          intencao: pedido.intencaoPt,
          rascunho: pedido.rascunho,
          ultimaFalaNpc: pedido.contexto?.ultimaFalaNpc,
          situacao: pedido.contexto?.situacao,
          npcAtual: pedido.contexto?.ficha?.id ?? pedido.contexto?.npcId,
          nivel: pedido.nivel,
        },
        { ...pedido.fontes, lang: pedido.fontes.lang ?? langSup },
      )
      const refId = strLimpa(o.refIdEscolhido, 120)
      const memoriaVerificada = refId ? baseReal.memorias.find(m => m.refId === refId) : undefined
      const explicacaoPt = strLimpa(o.explicacaoPt, 360)
      if (memoriaVerificada) {
        const adaptacao = lerFalaValidada(o.adaptacao, langSup) ?? memoriaVerificada.adaptacao
        const comoAdaptarPt = strLimpa(o.comoAdaptarPt, 320) || memoriaVerificada.comoAdaptarPt
        const atualizada: MemoriaRealEncontrada = { ...memoriaVerificada, adaptacao, comoAdaptarPt }
        const restantes = baseReal.memorias.filter(m => m.refId !== memoriaVerificada.refId)
        return {
          acao: 'parecido',
          encontrou: true,
          memorias: [atualizada, ...restantes],
          melhor: atualizada,
          explicacaoPt: explicacaoPt || baseReal.explicacaoPt,
          aprenderNova: null,
          origem: 'api',
        }
      }
      const sugestaoNova = lerFalaValidada(o.sugestaoNova, langSup) ?? baseReal.aprenderNova?.sugestaoNova
      if (!sugestaoNova) return null
      return {
        acao: 'parecido',
        encontrou: false,
        memorias: [],
        melhor: null,
        explicacaoPt: explicacaoPt || 'Ainda não encontrei no seu histórico ou Caderno uma expressão parecida para reaproveitar aqui.',
        aprenderNova: {
          disponivel: true,
          chamadaPt: 'Quero aprender uma expressão nova para esta situação',
          sugestaoNova,
          notaPt: strLimpa(o.notaNovaPt, 240) || 'Expressão nova sugerida para esta cena.',
        },
        origem: 'api',
      }
    }
    case 'naturalidade': {
      const veredito = ['natural', 'compreensivel', 'ajustar'].includes(o.veredito as string)
        ? (o.veredito as ResultadoNaturalidade['veredito'])
        : null
      const avaliacaoPt = strLimpa(o.avaliacaoPt, 360)
      const versaoRecomendada = lerFalaValidada(o.versaoRecomendada, langSup)
      if (!veredito || !avaliacaoPt || !versaoRecomendada) return null
      const mapaTons = new Map<TomResposta, AlternativaTom>()
      for (const raw of Array.isArray(o.alternativasTom) ? o.alternativasTom : []) {
        const item = raw as Record<string, unknown> | null
        const tom = item?.tom as TomResposta
        if (!TONS_RESPOSTA.includes(tom)) continue
        const fala = lerFalaValidada(item?.fala, langSup)
        if (!fala) continue
        mapaTons.set(tom, {
          tom,
          rotuloPt: ROTULO_TOM[tom].rotuloPt,
          fala,
          quandoUsarPt: strLimpa(item?.quandoUsarPt, 180) || ROTULO_TOM[tom].quandoUsarPt,
        })
      }
      if (mapaTons.size !== 3) return null
      return {
        acao: 'naturalidade',
        fraseOriginal: pedido.frase.trim(),
        langAlvo: langSup,
        veredito,
        avaliacaoPt,
        versaoRecomendada,
        motivoPt: strLimpa(o.motivoPt, 300),
        alternativasTom: [mapaTons.get('casual')!, mapaTons.get('educado')!, mapaTons.get('direto')!],
        origem: 'api',
      }
    }
  }
}
