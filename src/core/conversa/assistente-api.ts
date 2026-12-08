// Núcleo do tradutor do jogador, das seis ajudas da conversa livre e da adaptação ao rascunho (sem DOM, sem rede).
// Prompts, esquema JSON estruturado, validação estrita e motor local de fallback para todos os idiomas suportados.
import { traduzirLocal as traduzirNucleo } from './assistente.ts'
import type { ItemCurriculo } from '../curriculo.ts'
import type { Level } from '../types.ts'
import { ehLatino, fracaoNativa, nomeIdioma, normalizar, parecePortuguesBr } from './escrita.ts'
import { IDIOMAS_CONVERSA } from './idiomas/index.ts'
import { FUNCOES_EXPOSICAO_FORMA, type FuncaoAjuda } from './memoria-ajudas.ts'
import { fichaDoMorador } from './prompt.ts'
import type { Fala, Ficha, Metricas } from './tipos.ts'

export const TIPOS_ASSISTENTE = [
  'traduzir',
  'simplificar',
  'entender',
  'ideias',
  'falta_palavra',
  'comeco',
  'parecido',
  'ensaiar',
  'naturalidade',
] as const
export type TipoAssistente = (typeof TIPOS_ASSISTENTE)[number]

export const TONS_AJUSTE = ['padrao', 'mais-informal', 'mais-educado', 'mais-curto'] as const
export type TomAjuste = (typeof TONS_AJUSTE)[number]
const exposicaoDeTipo = (tipo: TipoAssistente): boolean =>
  tipo === 'simplificar' || FUNCOES_EXPOSICAO_FORMA.has(tipo as FuncaoAjuda)

export const ASSISTENTE_VERSAO = 'assistente-2026.12.08'

/** Registro real da memória da conta (Caderno, livro, vocabulário ou relação) para a ação "parecido". */
export interface LembrancaReal {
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
  itemId?: string
}

export interface SelecaoRascunho {
  inicio: number
  fim: number
  texto?: string
}

export interface PedidoAssistente {
  tipo: TipoAssistente
  cidade: string
  npc: string
  nivel: Level
  /** Texto atual no campo do jogador ou texto a traduzir/simplificar/ensaiar. */
  rascunho?: string
  /** Origem escolhida no tradutor ('auto' ou código ISO ex.: 'pt', 'en', 'zh'). */
  origemIdioma?: string
  /** Seleção manual ou trecho destacado em 'falta_palavra'. */
  selecao?: SelecaoRascunho
  /** Última fala do morador na conversa atual. */
  ultimaFala?: Fala | null
  /** Turnos recentes da conversa atual. */
  historico?: { quem: 'jogador' | 'npc'; texto: string }[]
  /** Intenção escolhida em 'ideias' ou descrita pelo jogador. */
  intencao?: string
  /** Passo progressivo em 'comeco': 1 = abertura, 2 = outra pista, 3 = frase inteira. */
  passoComeco?: 1 | 2 | 3
  /** Ajuste opcional de tom em 'naturalidade'. */
  tom?: TomAjuste
  /** Cena ou missão ativa, quando houver. */
  cena?: string
  /** Candidatos reais da conta do jogador (nunca inventados) para 'parecido'. */
  lembrancasReais?: LembrancaReal[]
}

export interface IdeiaResposta {
  id: string
  titulo: string
  resumo: string
  direcao: string
}

export interface SugestaoPalavra {
  orig: string
  rom: string
  pt: string
  nota?: string
}

export interface LembrancaEncontrada {
  fonte: LembrancaReal['fonte']
  orig: string
  rom?: string
  pt?: string
  npc?: string
  npcNome?: string
  situacao?: string
  t?: number
  resumo: string
}

export interface RespostaAssistente {
  tipo: TipoAssistente
  lang: string
  nivel: Level
  origem: 'api' | 'local'
  /** false para consultas puras de intenção ('entender', 'ideias'); true quando expõe forma linguística. */
  exposicaoLinguistica: boolean
  /** Traduzir / simplificar. */
  idiomaDetectado?: string
  origemUsada?: string
  original?: string
  fala?: Fala
  nota?: string
  /** Entender ("O que ela quis dizer?"). */
  intencaoSocial?: string
  tipoAto?: 'pergunta' | 'convite' | 'brincadeira' | 'comentario' | 'pedido' | 'saudacao' | 'ambiguo'
  leituras?: string[]
  espacoResposta?: string
  /** Ideias ("Me dá uma ideia"). */
  ideias?: IdeiaResposta[]
  permiteAutoral?: boolean
  /** Falta uma palavra ("Só me falta uma palavra"). */
  lacuna?: string
  sugestoesPalavra?: SugestaoPalavra[]
  rascunhoComInsercao?: string
  intervalo?: { inicio: number; fim: number }
  /** Começo ("Me dá só o começo"). */
  passo?: 1 | 2 | 3
  abertura?: Fala
  pistaExtra?: Fala
  fraseInteira?: Fala
  /** Parecido ("Já sei dizer algo parecido?"). */
  encontrou?: boolean
  lembranca?: LembrancaEncontrada
  adaptacao?: Fala
  novaExpressao?: Fala
  aviso?: string
  /** Ensaiar ("Quero ensaiar antes de falar"). */
  dicaPronuncia?: string
  velocidades?: number[]
  /** Naturalidade ("Soa natural para falar com ela?"). */
  natural?: boolean
  avaliacao?: string
  tom?: TomAjuste
  alternativasTom?: { tom: TomAjuste; fala: Fala; nota: string }[]
  /** Texto pronto para síntese TTS (no idioma-alvo, curto). */
  textoAudio?: string
}

export interface ChamadaAssistenteModelo {
  ficha: Ficha
  pedido: PedidoAssistente
  itens: readonly ItemCurriculo[]
  contextoExtra?: string
}

export type AssistenteModelo = (c: ChamadaAssistenteModelo) => Promise<{ r: RespostaAssistente; m: Metricas } | null>

export interface DestaqueRascunho {
  acao: 'ideias' | 'falta_palavra' | 'comeco' | 'naturalidade'
  motivo: string
}

const str = (x: unknown, max = 300) => (typeof x === 'string' ? x.trim().slice(0, max) : '')
const textoCurtoAudio = (s: string) => s.replace(/\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220)

/** Detecta o idioma provável de um texto curto para o tradutor em modo "Detectar idioma". */
export function detectarIdiomaTexto(texto: string, langAlvo = 'zh'): string {
  const s = texto.trim()
  if (!s) return 'pt'
  if (/[\u3040-\u30ff]/.test(s)) return 'ja'
  if (/[\u4e00-\u9fff]/.test(s)) return langAlvo === 'ja' ? 'ja' : 'zh'
  if (/[\u0600-\u06ff]/.test(s)) return langAlvo === 'arz' ? 'arz' : 'ar'
  if (parecePortuguesBr(s, langAlvo)) return 'pt'
  const candidatos = ['de', 'fr', 'en'] as const
  let melhor = ''
  let maior = 0
  for (const l of candidatos) {
    const f = fracaoNativa(l, s)
    if (f > maior) { maior = f; melhor = l }
  }
  if (maior >= 0.45) return melhor
  return 'pt'
}

/** Adapta qual ação merece destaque visual conforme o estado do rascunho (todas seguem acessíveis). */
export function adaptarDestaqueRascunho(rascunho: string, langAlvo: string): DestaqueRascunho {
  const s = rascunho.trim()
  if (!s) return { acao: 'ideias', motivo: 'campo vazio: destaque para uma ideia da cena' }
  if (/\[[^\]]+\]|___|\.\.\.|…/.test(s)) return { acao: 'falta_palavra', motivo: 'lacuna marcada no rascunho' }
  const nat = fracaoNativa(langAlvo, s)
  const temPt = parecePortuguesBr(s, langAlvo)
  const temLatimEmNaoLatino = !ehLatino(langAlvo) && /[a-zA-ZÀ-ÿ]{2,}/.test(s)
  if ((nat > 0 && temPt) || (nat > 0 && nat < 0.7 && temLatimEmNaoLatino)) {
    return { acao: 'falta_palavra', motivo: 'frase mista: completar trecho no idioma-alvo' }
  }
  const palavras = s.split(/\s+/).filter(Boolean).length
  if (nat >= 0.65 && (s.length >= 6 || palavras >= 2)) {
    return { acao: 'naturalidade', motivo: 'frase pronta no idioma-alvo: oferecer ajuste de naturalidade e tom' }
  }
  if (s.length < 6 && nat > 0) return { acao: 'comeco', motivo: 'meia frase inicial no idioma-alvo' }
  return { acao: 'falta_palavra', motivo: 'rascunho parcial' }
}

/** Esquema JSON estruturado para chamadas ao Claude (Haiku 5.5) no assistente. */
export const ESQUEMA_ASSISTENTE = {
  type: 'object',
  additionalProperties: false,
  required: [
    'idiomaDetectado', 'fala', 'nota', 'intencaoSocial', 'tipoAto', 'leituras', 'espacoResposta',
    'ideias', 'lacuna', 'sugestoesPalavra', 'abertura', 'pistaExtra', 'fraseInteira',
    'encontrou', 'lembrancaId', 'lembrancaResumo', 'adaptacao', 'novaExpressao', 'aviso',
    'dicaPronuncia', 'natural', 'avaliacao', 'alternativasTom',
  ],
  properties: {
    idiomaDetectado: { type: 'string' },
    fala: { type: 'array', items: { $ref: '#/$defs/fala' } },
    nota: { type: 'string' },
    intencaoSocial: { type: 'string' },
    tipoAto: { type: 'string', enum: ['pergunta', 'convite', 'brincadeira', 'comentario', 'pedido', 'saudacao', 'ambiguo', ''] },
    leituras: { type: 'array', items: { type: 'string' } },
    espacoResposta: { type: 'string' },
    ideias: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'titulo', 'resumo', 'direcao'],
        properties: { id: { type: 'string' }, titulo: { type: 'string' }, resumo: { type: 'string' }, direcao: { type: 'string' } },
      },
    },
    lacuna: { type: 'string' },
    sugestoesPalavra: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['orig', 'rom', 'pt', 'nota'],
        properties: { orig: { type: 'string' }, rom: { type: 'string' }, pt: { type: 'string' }, nota: { type: 'string' } },
      },
    },
    abertura: { type: 'array', items: { $ref: '#/$defs/fala' } },
    pistaExtra: { type: 'array', items: { $ref: '#/$defs/fala' } },
    fraseInteira: { type: 'array', items: { $ref: '#/$defs/fala' } },
    encontrou: { type: 'boolean' },
    lembrancaId: { type: 'string' },
    lembrancaResumo: { type: 'string' },
    adaptacao: { type: 'array', items: { $ref: '#/$defs/fala' } },
    novaExpressao: { type: 'array', items: { $ref: '#/$defs/fala' } },
    aviso: { type: 'string' },
    dicaPronuncia: { type: 'string' },
    natural: { type: 'boolean' },
    avaliacao: { type: 'string' },
    alternativasTom: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['tom', 'fala', 'nota'],
        properties: {
          tom: { type: 'string', enum: ['padrao', 'mais-informal', 'mais-educado', 'mais-curto'] },
          fala: { $ref: '#/$defs/fala' },
          nota: { type: 'string' },
        },
      },
    },
  },
  $defs: {
    fala: {
      type: 'object',
      additionalProperties: false,
      required: ['orig', 'rom', 'pt'],
      properties: { orig: { type: 'string' }, rom: { type: 'string' }, pt: { type: 'string' } },
    },
  },
} as const

/** Blocos estáveis de sistema do assistente (regras comuns do idioma + ficha do morador, em cache). */
export function sistemaAssistente(ficha: Ficha): [string, string] {
  const pct = IDIOMAS_CONVERSA[ficha.lang]
  const escrita = pct?.escrita ?? nomeIdioma(ficha.lang)
  const rom = pct?.romanizacao ?? (ehLatino(ficha.lang) ? 'vazio (alfabeto latino)' : 'romanização com apoio de leitura')
  const regras = `Você é o assistente discreto de um brasileiro aprendendo ${nomeIdioma(ficha.lang)} na conversa livre com moradores da cidade. Versão: ${ASSISTENTE_VERSAO}.

# Regras fixas
- Idioma-alvo: ${nomeIdioma(ficha.lang)} (${ficha.lang}). Escrita: ${escrita}. Romanização ("rom"): ${rom}. Em mandarim use sempre caracteres simplificados e pinyin com marcas de tom.
- Explicações, intenções, notas e avaliações são sempre em português do Brasil claro, breve e útil.
- Nunca aja como se fosse o morador respondendo ao turno nem avance a história: você ajuda o jogador a formular a própria fala.
- Ação "entender": explique a intenção social e o subtexto da última fala em português; diferencie pergunta, convite, brincadeira e comentário; se houver ambiguidade, dê leituras plausíveis. Não imponha tradução literal.
- Ação "ideias": ofereça exatamente 3 intenções em português que abram rumos realmente diferentes na cena atual. Não escreva frases prontas no idioma-alvo.
- Ação "falta_palavra": sugira apenas a palavra ou trecho curto que preenche a lacuna indicada no rascunho.
- Ação "comeco": respeite o passo pedido (1 = só abertura curta; 2 = abertura + outra pista; 3 = frase inteira).
- Ação "parecido": use EXCLUSIVAMENTE as lembranças reais listadas na mensagem do usuário (citando o "lembrancaId" exato). Se a lista estiver vazia ou nada for compatível, devolva "encontrou": false, "lembrancaId": "", explique em "aviso" e ofereça uma expressão nova em "novaExpressao". JAMAIS invente lembrança que não esteja na lista.
- Ação "traduzir": traduza o que o jogador quer dizer preservando intenção, tom e detalhes; se origemIdioma != "auto", respeite a origem escolhida.
- Ação "simplificar": deixe a fala mais fácil de dizer para o nível informado sem perder intenção, tom nem detalhes importantes.
- Ação "ensaiar": prepare a fala com apoio de leitura ("rom") e uma dica curta de pronúncia/ritmo em português.
- Ação "naturalidade": avalie se a frase soa natural para falar com este morador e ofereça ajuste conforme o tom pedido.
- Responda estritamente no JSON do esquema pedido.`
  return [regras, fichaDoMorador(ficha)]
}

/** Mensagem dinâmica enviada ao modelo para uma chamada do assistente. */
export function mensagemAssistente(ficha: Ficha, pedido: PedidoAssistente, contextoExtra = ''): string {
  const linhas: string[] = [
    `Ação: ${pedido.tipo}`,
    `Idioma-alvo: ${ficha.lang} (${nomeIdioma(ficha.lang)}) · Nível do jogador: ${pedido.nivel} · Cidade: ${ficha.cidade} · Morador: ${ficha.nome}`,
  ]
  if (pedido.cena) linhas.push(`Cena/missão: ${pedido.cena}`)
  if (pedido.origemIdioma) linhas.push(`Idioma de origem pedido: ${pedido.origemIdioma}`)
  if (pedido.rascunho) linhas.push(`Rascunho do jogador: ${pedido.rascunho}`)
  if (pedido.selecao) linhas.push(`Trecho selecionado [${pedido.selecao.inicio}..${pedido.selecao.fim}]: ${pedido.selecao.texto ?? ''}`)
  if (pedido.intencao) linhas.push(`Intenção escolhida: ${pedido.intencao}`)
  if (pedido.passoComeco) linhas.push(`Passo pedido (comeco): ${pedido.passoComeco}`)
  if (pedido.tom) linhas.push(`Tom pedido (naturalidade): ${pedido.tom}`)
  if (pedido.ultimaFala?.orig) {
    linhas.push(`Última fala de ${ficha.nome}: "${pedido.ultimaFala.orig}"${pedido.ultimaFala.rom ? ` (${pedido.ultimaFala.rom})` : ''}${pedido.ultimaFala.pt ? ` — "${pedido.ultimaFala.pt}"` : ''}`)
  }
  if (pedido.historico?.length) {
    linhas.push('Histórico curto:\n' + pedido.historico.slice(-6).map(h => `- ${h.quem === 'jogador' ? 'Jogador' : ficha.nome}: ${h.texto}`).join('\n'))
  }
  if (pedido.tipo === 'parecido') {
    const ls = pedido.lembrancasReais ?? []
    if (!ls.length) {
      linhas.push('Lembranças reais do jogador neste idioma: NENHUMA (devolva encontrou=false e ofereça novaExpressao).')
    } else {
      linhas.push('Lembranças reais disponíveis (use SOMENTE um destes ids se for compatível):\n' + ls.map(l =>
        `- [${l.id}] (${l.fonte}${l.npcNome || l.npc ? `, com ${l.npcNome ?? l.npc}` : ''}${l.situacao ? `, situação: ${l.situacao}` : ''}) "${l.orig}"${l.rom ? ` (${l.rom})` : ''}${l.pt ? ` = "${l.pt}"` : ''}`,
      ).join('\n'))
    }
  }
  if (contextoExtra) linhas.push(contextoExtra)
  return linhas.join('\n')
}

function lerFala(x: unknown): Fala | null {
  if (!x || typeof x !== 'object') return null
  const o = x as Record<string, unknown>
  const orig = str(o.orig, 220)
  if (!orig) return null
  return { orig, rom: str(o.rom, 260), pt: str(o.pt, 260) }
}
const primeiraFala = (x: unknown): Fala | undefined => (Array.isArray(x) ? x.map(lerFala).find(Boolean) : lerFala(x)) ?? undefined

/** Valida a resposta JSON do modelo e garante invariantes (ex.: 'parecido' nunca inventa memória). */
export function lerRespostaAssistente(texto: string, pedido: PedidoAssistente, lang: string): RespostaAssistente | null {
  const ini = texto.indexOf('{'), fim = texto.lastIndexOf('}')
  if (ini < 0 || fim <= ini) return null
  let o: Record<string, unknown>
  try { o = JSON.parse(texto.slice(ini, fim + 1)) } catch { return null }

  const base: RespostaAssistente = {
    tipo: pedido.tipo,
    lang,
    nivel: pedido.nivel,
    origem: 'api',
    exposicaoLinguistica: exposicaoDeTipo(pedido.tipo),
  }

  switch (pedido.tipo) {
    case 'traduzir':
    case 'simplificar': {
      const f = primeiraFala(o.fala)
      if (!f) return null
      const origSel = pedido.origemIdioma && pedido.origemIdioma !== 'auto' ? pedido.origemIdioma : undefined
      return {
        ...base,
        idiomaDetectado: origSel ?? (str(o.idiomaDetectado, 8) || detectarIdiomaTexto(pedido.rascunho ?? '', lang)),
        origemUsada: pedido.origemIdioma ?? 'auto',
        original: pedido.rascunho ?? '',
        fala: f,
        ...(str(o.nota, 260) ? { nota: str(o.nota, 260) } : {}),
        textoAudio: textoCurtoAudio(f.orig),
      }
    }
    case 'entender': {
      const intencaoSocial = str(o.intencaoSocial, 400)
      if (!intencaoSocial) return null
      const atos = ['pergunta', 'convite', 'brincadeira', 'comentario', 'pedido', 'saudacao', 'ambiguo'] as const
      const tipoAto = atos.find(a => a === o.tipoAto) ?? 'comentario'
      const leituras = (Array.isArray(o.leituras) ? o.leituras : []).map(x => str(x, 220)).filter(Boolean).slice(0, 3)
      return {
        ...base,
        exposicaoLinguistica: false,
        intencaoSocial,
        tipoAto,
        leituras,
        espacoResposta: str(o.espacoResposta, 240),
      }
    }
    case 'ideias': {
      const ideias = (Array.isArray(o.ideias) ? o.ideias : []).slice(0, 3).map((x, idx) => {
        const it = (x ?? {}) as Record<string, unknown>
        const titulo = str(it.titulo, 100), resumo = str(it.resumo, 220), direcao = str(it.direcao, 80)
        return titulo ? { id: str(it.id, 30) || `ideia-${idx + 1}`, titulo, resumo: resumo || titulo, direcao: direcao || 'explorar' } : null
      }).filter((x): x is IdeiaResposta => x !== null)
      if (ideias.length < 3) return null
      return { ...base, exposicaoLinguistica: false, ideias, permiteAutoral: true }
    }
    case 'falta_palavra': {
      const sugs = (Array.isArray(o.sugestoesPalavra) ? o.sugestoesPalavra : []).slice(0, 3).map(x => {
        const it = (x ?? {}) as Record<string, unknown>
        const orig = str(it.orig, 80)
        return orig ? { orig, rom: str(it.rom, 120), pt: str(it.pt, 120), ...(str(it.nota, 160) ? { nota: str(it.nota, 160) } : {}) } : null
      }).filter((x): x is SugestaoPalavra => x !== null)
      if (!sugs.length) return null
      const rasc = pedido.rascunho ?? ''
      const lac = extrairLacuna(rasc, pedido.selecao, lang)
      const ins = montarInsercao(rasc, lac, sugs[0].orig, lang)
      return {
        ...base,
        lacuna: str(o.lacuna, 100) || lac.texto,
        sugestoesPalavra: sugs,
        rascunhoComInsercao: ins.texto,
        intervalo: ins.intervalo,
        textoAudio: textoCurtoAudio(sugs[0].orig),
      }
    }
    case 'comeco': {
      const passo = pedido.passoComeco ?? 1
      const abertura = primeiraFala(o.abertura)
      if (!abertura) return null
      const pistaExtra = passo >= 2 ? primeiraFala(o.pistaExtra) : undefined
      const fraseInteira = passo === 3 ? primeiraFala(o.fraseInteira) : undefined
      const alvoAudio = fraseInteira?.orig ?? pistaExtra?.orig ?? abertura.orig
      return {
        ...base,
        passo,
        abertura,
        ...(pistaExtra ? { pistaExtra } : {}),
        ...(fraseInteira ? { fraseInteira } : {}),
        textoAudio: textoCurtoAudio(alvoAudio),
      }
    }
    case 'parecido': {
      const reais = pedido.lembrancasReais ?? []
      const idPed = str(o.lembrancaId, 120)
      const real = o.encontrou === true && reais.length > 0 ? reais.find(l => l.id === idPed) : undefined
      if (!real) {
        const nova = primeiraFala(o.novaExpressao)
        return {
          ...base,
          encontrou: false,
          aviso: str(o.aviso, 260) || 'Ainda não há uma expressão parecida registrada no seu Caderno ou memória para esta situação.',
          ...(nova ? { novaExpressao: nova, textoAudio: textoCurtoAudio(nova.orig) } : {}),
        }
      }
      const adaptacao = primeiraFala(o.adaptacao)
      return {
        ...base,
        encontrou: true,
        lembranca: {
          fonte: real.fonte,
          orig: real.orig,
          ...(real.rom ? { rom: real.rom } : {}),
          ...(real.pt ? { pt: real.pt } : {}),
          ...(real.npc ? { npc: real.npc } : {}),
          ...(real.npcNome ? { npcNome: real.npcNome } : {}),
          ...(real.situacao ? { situacao: real.situacao } : {}),
          ...(real.t ? { t: real.t } : {}),
          resumo: str(o.lembrancaResumo, 260) || `Você já usou "${real.orig}"${real.npcNome || real.npc ? ` com ${real.npcNome ?? real.npc}` : ''}.`,
        },
        ...(adaptacao ? { adaptacao, textoAudio: textoCurtoAudio(adaptacao.orig) } : { textoAudio: textoCurtoAudio(real.orig) }),
      }
    }
    case 'ensaiar': {
      const f = primeiraFala(o.fala)
      if (!f) return null
      return {
        ...base,
        fala: f,
        dicaPronuncia: str(o.dicaPronuncia, 240) || 'Ouça uma vez no ritmo normal e depois devagar, marcando as pausas.',
        velocidades: [1, 0.75],
        textoAudio: textoCurtoAudio(f.orig),
      }
    }
    case 'naturalidade': {
      const f = primeiraFala(o.fala)
      const avaliacao = str(o.avaliacao, 320)
      if (!avaliacao && !f) return null
      const alts = (Array.isArray(o.alternativasTom) ? o.alternativasTom : []).slice(0, 3).map(x => {
        const it = (x ?? {}) as Record<string, unknown>
        const tom = TONS_AJUSTE.find(t => t === it.tom)
        const af = lerFala(it.fala)
        return tom && af ? { tom, fala: af, nota: str(it.nota, 160) } : null
      }).filter((x): x is { tom: TomAjuste; fala: Fala; nota: string } => x !== null)
      return {
        ...base,
        natural: o.natural !== false,
        avaliacao: avaliacao || 'A frase soa natural para esta conversa.',
        ...(f ? { fala: f, textoAudio: textoCurtoAudio(f.orig) } : {}),
        tom: pedido.tom ?? 'padrao',
        alternativasTom: alts,
      }
    }
  }
}

// ───────────────────────── Motor local (determinístico, sem API) ─────────────────────────

interface GlossarioItem {
  chaves: string[]
  fala: Fala
  nota?: string
}

const GLOSSARIO_PALAVRAS: Record<string, GlossarioItem[]> = {
  zh: [
    { chaves: ['tirar fotos', 'tirar foto', 'fotografar', 'foto', 'take photos', 'photo'], fala: { orig: '拍照', rom: 'pāizhào', pt: 'tirar fotos' }, nota: 'Verbo + objeto: 拍 (bater/tirar) + 照 (foto).' },
    { chaves: ['foto', 'fotografia'], fala: { orig: '照片', rom: 'zhàopiàn', pt: 'foto' } },
    { chaves: ['noite', 'à noite', 'a noite', 'night'], fala: { orig: '晚上', rom: 'wǎnshang', pt: 'à noite / noite' } },
    { chaves: ['torre do tambor', 'torre'], fala: { orig: '鼓楼', rom: 'gǔlóu', pt: 'Torre do Tambor' } },
    { chaves: ['caminho', 'estação', 'estacao', 'ir', 'onde'], fala: { orig: '路', rom: 'lù', pt: 'caminho' } },
    { chaves: ['gosto', 'gostar', 'like'], fala: { orig: '喜欢', rom: 'xǐhuan', pt: 'gostar' } },
    { chaves: ['bonito', 'lindo', 'linda', 'bonita'], fala: { orig: '漂亮', rom: 'piàoliang', pt: 'bonito(a)' } },
    { chaves: ['comida', 'comer'], fala: { orig: '吃', rom: 'chī', pt: 'comer' } },
    { chaves: ['pimenta', 'apimentado'], fala: { orig: '辣子', rom: 'làzi', pt: 'pimenta' } },
    { chaves: ['água', 'agua', 'water'], fala: { orig: '水', rom: 'shuǐ', pt: 'água' } },
    { chaves: ['chá', 'cha', 'tea'], fala: { orig: '茶', rom: 'chá', pt: 'chá' } },
    { chaves: ['obrigado', 'obrigada', 'thanks'], fala: { orig: '谢谢', rom: 'xièxie', pt: 'obrigado(a)' } },
    { chaves: ['ajuda', 'ajudar', 'help'], fala: { orig: '帮忙', rom: 'bāngmáng', pt: 'ajudar' } },
    { chaves: ['juntos', 'junto'], fala: { orig: '一起', rom: 'yìqǐ', pt: 'juntos' } },
  ],
  ja: [
    { chaves: ['tirar fotos', 'tirar foto', 'fotografar', 'foto'], fala: { orig: '写真をとる', rom: 'shashin o toru', pt: 'tirar fotos' } },
    { chaves: ['noite', 'à noite'], fala: { orig: '夜', rom: 'yoru', pt: 'noite' } },
    { chaves: ['caminho', 'onde', 'estação'], fala: { orig: '道', rom: 'michi', pt: 'caminho' } },
    { chaves: ['chá', 'cha'], fala: { orig: 'お茶', rom: 'ocha', pt: 'chá' } },
    { chaves: ['água', 'agua'], fala: { orig: '水', rom: 'mizu', pt: 'água' } },
    { chaves: ['obrigado', 'obrigada'], fala: { orig: 'ありがとうございます', rom: 'arigatō gozaimasu', pt: 'obrigado(a)' } },
  ],
  de: [
    { chaves: ['tirar fotos', 'tirar foto', 'fotografar', 'foto'], fala: { orig: 'Fotos machen', rom: '', pt: 'tirar fotos' } },
    { chaves: ['café', 'cafe', 'coffee'], fala: { orig: 'Kaffee', rom: '', pt: 'café' } },
    { chaves: ['leite', 'milk'], fala: { orig: 'Milch', rom: '', pt: 'leite' } },
    { chaves: ['sem leite', 'without milk'], fala: { orig: 'ohne Milch', rom: '', pt: 'sem leite' } },
    { chaves: ['pão', 'pao', 'bread'], fala: { orig: 'Brot', rom: '', pt: 'pão' } },
    { chaves: ['caminho', 'estação', 'estacao'], fala: { orig: 'Weg', rom: '', pt: 'caminho' } },
    { chaves: ['noite', 'à noite'], fala: { orig: 'abends', rom: '', pt: 'à noite' } },
    { chaves: ['obrigado', 'obrigada'], fala: { orig: 'Danke', rom: '', pt: 'obrigado(a)' } },
  ],
  fr: [
    { chaves: ['tirar fotos', 'tirar foto', 'fotografar', 'foto'], fala: { orig: 'prendre des photos', rom: '', pt: 'tirar fotos' } },
    { chaves: ['pão', 'pao'], fala: { orig: 'pain', rom: '', pt: 'pão' } },
    { chaves: ['café', 'cafe'], fala: { orig: 'café', rom: '', pt: 'café' } },
    { chaves: ['caminho', 'estação'], fala: { orig: 'chemin', rom: '', pt: 'caminho' } },
    { chaves: ['obrigado', 'obrigada'], fala: { orig: 'merci', rom: '', pt: 'obrigado(a)' } },
  ],
  arz: [
    { chaves: ['tirar fotos', 'tirar foto', 'foto'], fala: { orig: 'أصور', rom: 'aṣawwar', pt: 'tirar fotos' } },
    { chaves: ['caminho', 'onde'], fala: { orig: 'الطريق', rom: 'eṭ-ṭarīʾ', pt: 'o caminho' } },
    { chaves: ['chá', 'cha'], fala: { orig: 'شاي', rom: 'shāy', pt: 'chá' } },
    { chaves: ['obrigado', 'obrigada'], fala: { orig: 'شكراً', rom: 'shukran', pt: 'obrigado(a)' } },
  ],
  en: [
    { chaves: ['tirar fotos', 'tirar foto', 'fotografar', 'foto'], fala: { orig: 'take photos', rom: '', pt: 'tirar fotos' } },
    { chaves: ['caminho', 'estação'], fala: { orig: 'way', rom: '', pt: 'caminho' } },
    { chaves: ['chá', 'cha'], fala: { orig: 'tea', rom: '', pt: 'chá' } },
    { chaves: ['obrigado', 'obrigada'], fala: { orig: 'thanks', rom: '', pt: 'obrigado(a)' } },
  ],
}

const FRASES_TRADUCAO: Record<string, { chaves: string[]; a1: Fala; a2: Fala }[]> = {
  zh: [
    {
      chaves: ['foto', 'fotograf', 'ponto', 'torre', '鼓楼'],
      a1: { orig: '我也喜欢拍照。你能带我去吗？', rom: 'Wǒ yě xǐhuan pāizhào. Nǐ néng dài wǒ qù ma?', pt: 'Eu também gosto de tirar fotos. Você pode me levar lá?' },
      a2: { orig: '我也喜欢晚上拍鼓楼的照片，你能带我看看那个地方吗？', rom: 'Wǒ yě xǐhuan wǎnshang pāi Gǔlóu de zhàopiàn, nǐ néng dài wǒ kànkan nàge dìfang ma?', pt: 'Eu também gosto de fotografar a Torre do Tambor à noite, você pode me mostrar aquele ponto?' },
    },
    {
      chaves: ['caminho', 'onde', 'fica', 'estação', 'estacao', 'levar', 'ir'],
      a1: { orig: '请问，去那儿怎么走？', rom: 'Qǐngwèn, qù nàr zěnme zǒu?', pt: 'Com licença, como chego lá?' },
      a2: { orig: '请问，你可以带我去那个地方吗？', rom: 'Qǐngwèn, nǐ kěyǐ dài wǒ qù nàge dìfang ma?', pt: 'Com licença, você pode me levar até aquele lugar?' },
    },
    {
      chaves: ['pimenta', 'paomo', 'comer', 'pedir', 'fome', 'tigela'],
      a1: { orig: '我要一碗羊肉泡馍，少放辣子。', rom: 'Wǒ yào yì wǎn yángròu pàomó, shǎo fàng làzi.', pt: 'Quero uma tigela de paomo de carneiro, com pouca pimenta.' },
      a2: { orig: '请给我一碗羊肉泡馍，辣子放一点点就好。', rom: 'Qǐng gěi wǒ yì wǎn yángròu pàomó, làzi fàng yìdiǎndiǎn jiù hǎo.', pt: 'Por favor, uma tigela de paomo de carneiro, só um pouquinho de pimenta.' },
    },
    {
      chaves: ['noite', 'por que', 'porque'],
      a1: { orig: '你为什么喜欢晚上拍照？', rom: 'Nǐ wèishénme xǐhuan wǎnshang pāizhào?', pt: 'Por que você gosta de tirar fotos à noite?' },
      a2: { orig: '为什么晚上拍鼓楼更好看呢？', rom: 'Wèishénme wǎnshang pāi Gǔlóu gèng hǎokàn ne?', pt: 'Por que fotografar a Torre do Tambor à noite fica ainda mais bonito?' },
    },
    {
      chaves: ['brasil', 'cidade', 'meu país', 'minha cidade'],
      a1: { orig: '我从巴西来，我也喜欢拍夜景。', rom: 'Wǒ cóng Bāxī lái, wǒ yě xǐhuan pāi yèjǐng.', pt: 'Sou do Brasil e também gosto de fotografar a cidade à noite.' },
      a2: { orig: '在巴西我的城市，晚上我也会拍老建筑的照片。', rom: 'Zài Bāxī wǒ de chéngshì, wǎnshang wǒ yě huì pāi lǎo jiànzhù de zhàopiàn.', pt: 'Na minha cidade no Brasil, eu também fotografaria prédios antigos à noite.' },
    },
  ],
  de: [
    {
      chaves: ['café', 'cafe', 'leite', 'sem leite', 'pedir', 'brezel'],
      a1: { orig: 'Einen Kaffee ohne Milch, bitte.', rom: '', pt: 'Um café sem leite, por favor.' },
      a2: { orig: 'Ich hätte gern einen Kaffee ohne Milch, bitte.', rom: '', pt: 'Eu gostaria de um café sem leite, por favor.' },
    },
    {
      chaves: ['caminho', 'estação', 'estacao', 'onde', 'ir'],
      a1: { orig: 'Wo ist der Weg dorthin?', rom: '', pt: 'Onde é o caminho até lá?' },
      a2: { orig: 'Entschuldigung, können Sie mir den Weg dorthin zeigen?', rom: '', pt: 'Com licença, pode me mostrar o caminho até lá?' },
    },
    {
      chaves: ['foto', 'fotograf'],
      a1: { orig: 'Ich mache auch gern Fotos.', rom: '', pt: 'Eu também gosto de tirar fotos.' },
      a2: { orig: 'Ich mache auch sehr gern Fotos abends in der Stadt.', rom: '', pt: 'Eu também gosto muito de tirar fotos à noite na cidade.' },
    },
  ],
  ja: [
    {
      chaves: ['caminho', 'onde', 'estação'],
      a1: { orig: 'すみません、駅はどこですか。', rom: 'Sumimasen, eki wa doko desu ka.', pt: 'Com licença, onde fica a estação?' },
      a2: { orig: 'すみません、そこまで一緒に行けますか。', rom: 'Sumimasen, soko made issho ni ikemasu ka.', pt: 'Com licença, podemos ir juntos até lá?' },
    },
    {
      chaves: ['foto', 'fotograf'],
      a1: { orig: '私も写真をとるのが好きです。', rom: 'Watashi mo shashin o toru no ga suki desu.', pt: 'Eu também gosto de tirar fotos.' },
      a2: { orig: '私も夜に写真を撮るのが好きです。', rom: 'Watashi mo yoru ni shashin o toru no ga suki desu.', pt: 'Eu também gosto de tirar fotos à noite.' },
    },
  ],
  fr: [
    {
      chaves: ['caminho', 'onde', 'estação'],
      a1: { orig: 'Excusez-moi, c’est par où ?', rom: '', pt: 'Com licença, é por onde?' },
      a2: { orig: 'Excusez-moi, vous pouvez me montrer le chemin ?', rom: '', pt: 'Com licença, pode me mostrar o caminho?' },
    },
    {
      chaves: ['pão', 'pao', 'café', 'cafe', 'pedir'],
      a1: { orig: 'Un café, s’il vous plaît.', rom: '', pt: 'Um café, por favor.' },
      a2: { orig: 'Je voudrais un café et du pain, s’il vous plaît.', rom: '', pt: 'Eu gostaria de um café e pão, por favor.' },
    },
  ],
  arz: [
    {
      chaves: ['caminho', 'onde', 'estação'],
      a1: { orig: 'لو سمحت، الطريق منين؟', rom: 'Law samaḥt, eṭ-ṭarīʾ menēn?', pt: 'Com licença, qual é o caminho?' },
      a2: { orig: 'لو سمحت، ممكن توريني الطريق؟', rom: 'Law samaḥt, momken tewarrīni eṭ-ṭarīʾ?', pt: 'Com licença, pode me mostrar o caminho?' },
    },
    {
      chaves: ['chá', 'cha', 'pedir', 'café'],
      a1: { orig: 'واحد شاي لو سمحت.', rom: 'Wāḥed shāy law samaḥt.', pt: 'Um chá, por favor.' },
      a2: { orig: 'ممكن واحد شاي بالنعناع لو سمحت؟', rom: 'Momken wāḥed shāy ben-neʿnāʿ law samaḥt?', pt: 'Pode ser um chá com hortelã, por favor?' },
    },
  ],
  en: [
    {
      chaves: ['caminho', 'onde', 'estação'],
      a1: { orig: 'Excuse me, where is the way there?', rom: '', pt: 'Com licença, onde é o caminho até lá?' },
      a2: { orig: 'Excuse me, could you show me the way there?', rom: '', pt: 'Com licença, você poderia me mostrar o caminho até lá?' },
    },
    {
      chaves: ['foto', 'fotograf'],
      a1: { orig: 'I like taking photos too.', rom: '', pt: 'Eu também gosto de tirar fotos.' },
      a2: { orig: 'I love taking photos at night too—could you show me that spot?', rom: '', pt: 'Eu também adoro tirar fotos à noite — pode me mostrar aquele ponto?' },
    },
  ],
}

const COMECO_PADRAO: Record<string, { abertura: Fala; pistaExtra: Fala; fraseInteira: Fala }> = {
  zh: {
    abertura: { orig: '我们一起…', rom: 'Wǒmen yìqǐ…', pt: 'Vamos juntos…' },
    pistaExtra: { orig: '我们一起去看…', rom: 'Wǒmen yìqǐ qù kàn…', pt: 'Vamos juntos ver…' },
    fraseInteira: { orig: '我们一起去看看那个地方吧！', rom: 'Wǒmen yìqǐ qù kànkan nàge dìfang ba!', pt: 'Vamos juntos dar uma olhada naquele lugar!' },
  },
  de: {
    abertura: { orig: 'Können wir…', rom: '', pt: 'Podemos…' },
    pistaExtra: { orig: 'Können wir zusammen…', rom: '', pt: 'Podemos juntos…' },
    fraseInteira: { orig: 'Können wir zusammen dorthin gehen?', rom: '', pt: 'Podemos ir lá juntos?' },
  },
  ja: {
    abertura: { orig: '一緒に…', rom: 'Issho ni…', pt: 'Juntos…' },
    pistaExtra: { orig: '一緒に行って…', rom: 'Issho ni itte…', pt: 'Indo juntos…' },
    fraseInteira: { orig: '一緒に行ってみませんか。', rom: 'Issho ni itte mimasen ka.', pt: 'Que tal irmos juntos dar uma olhada?' },
  },
  fr: {
    abertura: { orig: 'On peut…', rom: '', pt: 'A gente pode…' },
    pistaExtra: { orig: 'On peut aller voir…', rom: '', pt: 'A gente pode ir ver…' },
    fraseInteira: { orig: 'On peut aller voir cet endroit ensemble ?', rom: '', pt: 'A gente pode ir ver esse lugar juntos?' },
  },
  arz: {
    abertura: { orig: 'ممكن نروح…', rom: 'Momken nerūḥ…', pt: 'Podemos ir…' },
    pistaExtra: { orig: 'ممكن نروح نشوف…', rom: 'Momken nerūḥ neshūf…', pt: 'Podemos ir ver…' },
    fraseInteira: { orig: 'ممكن نروح نشوف المكان ده سوا؟', rom: 'Momken nerūḥ neshūf el-makān da sawa?', pt: 'Podemos ir ver esse lugar juntos?' },
  },
  en: {
    abertura: { orig: 'Could we…', rom: '', pt: 'Poderíamos…' },
    pistaExtra: { orig: 'Could we go see…', rom: '', pt: 'Poderíamos ir ver…' },
    fraseInteira: { orig: 'Could we go see that spot together?', rom: '', pt: 'Poderíamos ir ver aquele ponto juntos?' },
  },
}

const simplificaTexto = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

interface LacunaExtraida {
  texto: string
  inicio: number
  fim: number
}

function extrairLacuna(rascunho: string, selecao: SelecaoRascunho | undefined, lang: string): LacunaExtraida {
  if (selecao && selecao.inicio >= 0 && selecao.fim > selecao.inicio && selecao.fim <= rascunho.length) {
    return {
      texto: (selecao.texto || rascunho.slice(selecao.inicio, selecao.fim)).trim(),
      inicio: selecao.inicio,
      fim: selecao.fim,
    }
  }
  const colchete = /\[([^\]]+)\]/.exec(rascunho)
  if (colchete && colchete.index !== undefined) {
    return { texto: colchete[1].trim(), inicio: colchete.index, fim: colchete.index + colchete[0].length }
  }
  if (!ehLatino(lang)) {
    const latino = /[A-Za-zÀ-ÿ]+(?:\s+[A-Za-zÀ-ÿ]+)*/.exec(rascunho)
    if (latino && latino.index !== undefined) {
      return { texto: latino[0].trim(), inicio: latino.index, fim: latino.index + latino[0].length }
    }
  } else {
    // Em idioma latino, pega palavras portuguesas óbvias no fim ou no meio.
    const ptSpan = /\b(tirar fotos?|gosto de|sem leite|com licenca|com licença|obrigad[oa]|caminho|noite|foto|café|pão|água)\b/i.exec(rascunho)
    if (ptSpan && ptSpan.index !== undefined) {
      return { texto: ptSpan[0].trim(), inicio: ptSpan.index, fim: ptSpan.index + ptSpan[0].length }
    }
  }
  const limpo = rascunho.trim()
  return { texto: limpo, inicio: rascunho.length, fim: rascunho.length }
}

function montarInsercao(rascunho: string, lac: LacunaExtraida, palavra: string, lang: string): { texto: string; intervalo: { inicio: number; fim: number } } {
  const antes = rascunho.slice(0, lac.inicio)
  const depois = rascunho.slice(lac.fim)
  const precisaEspacoAntes = ehLatino(lang) && antes.length > 0 && !/\s$/.test(antes)
  const precisaEspacoDepois = ehLatino(lang) && depois.length > 0 && !/^[\s.,!?]/.test(depois)
  const trecho = `${precisaEspacoAntes ? ' ' : ''}${palavra}${precisaEspacoDepois ? ' ' : ''}`
  const inicio = antes.length + (precisaEspacoAntes ? 1 : 0)
  const fim = inicio + palavra.length
  const texto = ehLatino(lang)
    ? `${antes}${trecho}${depois}`.replace(/\s{2,}/g, ' ').trim()
    : `${antes.replace(/\s+$/, '')}${palavra}${depois.replace(/^\s+/, '')}`
  return { texto, intervalo: { inicio, fim } }
}

function buscarPalavraLocal(lacuna: string, ficha: Ficha, itens: readonly ItemCurriculo[]): SugestaoPalavra[] {
  const q = simplificaTexto(lacuna)
  const out: SugestaoPalavra[] = []
  const vistos = new Set<string>()
  const add = (s: SugestaoPalavra) => {
    if (!s.orig || vistos.has(s.orig)) return
    vistos.add(s.orig)
    out.push(s)
  }

  for (const g of GLOSSARIO_PALAVRAS[ficha.lang] ?? []) {
    if (q && g.chaves.some(c => q.includes(simplificaTexto(c)) || simplificaTexto(c).includes(q))) {
      add({ ...g.fala, ...(g.nota ? { nota: g.nota } : {}) })
    }
  }
  for (const ob of ficha.objetos) {
    const pt = simplificaTexto(ob.pt)
    if (q && ((pt && (pt.includes(q) || q.includes(pt))) || simplificaTexto(ob.rom).includes(q))) {
      add({ orig: ob.orig, rom: ob.rom, pt: ob.pt, nota: ob.nota })
    }
  }
  for (const it of itens) {
    if (!it.formas?.length) continue
    const pt = simplificaTexto(it.pt ?? it.titulo ?? '')
    const rom = simplificaTexto(it.romanizacao?.[0] ?? '')
    if (q && ((pt && (pt.includes(q) || q.includes(pt))) || (rom && rom.includes(q)))) {
      add({ orig: it.formas[0], rom: it.romanizacao?.[0] ?? '', pt: it.pt ?? it.titulo ?? lacuna })
      if (out.length >= 3) break
    }
  }
  return out.slice(0, 3)
}

function traduzirLocal(rascunho: string, ficha: Ficha, nivel: Level, itens: readonly ItemCurriculo[], simplificar: boolean): Fala {
  const q = simplificaTexto(rascunho)
  const banco = FRASES_TRADUCAO[ficha.lang] ?? []
  for (const par of banco) {
    if (par.chaves.some(c => q.includes(simplificaTexto(c)))) {
      return simplificar || nivel === 'A1' ? par.a1 : par.a2
    }
  }
  // Tenta casar com objeto do morador ou item do currículo.
  const pal = buscarPalavraLocal(rascunho, ficha, itens)[0]
  if (!pal) return (COMECO_PADRAO[ficha.lang] ?? COMECO_PADRAO.zh).fraseInteira
  if (ficha.lang === 'zh') {
    return simplificar || nivel === 'A1'
      ? { orig: `我想说“${pal.orig}”。`, rom: `Wǒ xiǎng shuō "${pal.rom || pal.orig}".`, pt: rascunho || pal.pt }
      : { orig: `我也想聊聊${pal.orig}，可以吗？`, rom: `Wǒ yě xiǎng liáoliao ${pal.rom || pal.orig}, kěyǐ ma?`, pt: rascunho || `Também quero falar sobre ${pal.pt}, pode ser?` }
  }
  if (ficha.lang === 'de') {
    return simplificar || nivel === 'A1'
      ? { orig: `${pal.orig}, bitte.`, rom: '', pt: rascunho || `${pal.pt}, por favor.` }
      : { orig: `Ich möchte gern über ${pal.orig} sprechen.`, rom: '', pt: rascunho || `Gostaria de falar sobre ${pal.pt}.` }
  }
  if (ficha.lang === 'ja') {
    return { orig: `${pal.orig}をお願いします。`, rom: `${pal.rom || pal.orig} o onegaishimasu.`, pt: rascunho || pal.pt }
  }
  if (ficha.lang === 'fr') {
    return { orig: `Je voudrais ${pal.orig}, s’il vous plaît.`, rom: '', pt: rascunho || pal.pt }
  }
  if (ficha.lang === 'arz' || ficha.lang === 'ar') {
    return { orig: `ممكن ${pal.orig} لو سمحت؟`, rom: `Momken ${pal.rom || pal.orig} law samaḥt?`, pt: rascunho || pal.pt }
  }
  return { orig: `I’d like to talk about ${pal.orig}.`, rom: '', pt: rascunho || pal.pt }
}

function melhorLembrancaReal(reais: readonly LembrancaReal[], consulta: string, lang: string): LembrancaReal | null {
  if (!reais.length) return null
  const qNorm = normalizar(lang, consulta)
  const tokens = simplificaTexto(consulta).split(/[^a-z0-9\u4e00-\u9fff\u3040-\u30ff\u0600-\u06ff]+/).filter(w => w.length >= 2)
  let melhor = reais[0]
  let melhorScore = -1
  for (const r of reais) {
    const corpo = simplificaTexto(`${r.orig} ${r.rom ?? ''} ${r.pt ?? ''} ${r.situacao ?? ''} ${r.onde ?? ''}`)
    let score = 0
    if (qNorm && normalizar(lang, r.orig) && (qNorm.includes(normalizar(lang, r.orig)) || normalizar(lang, r.orig).includes(qNorm))) score += 5
    for (const tk of tokens) if (corpo.includes(tk)) score += 2
    if (r.fonte === 'livro' || r.fonte === 'registro') score += 1
    if (score > melhorScore) { melhorScore = score; melhor = r }
  }
  return melhor
}

function adaptarLembrancaLocal(real: LembrancaReal, ficha: Ficha): Fala {
  const ob = ficha.objetos[0]
  if (ficha.lang === 'zh') {
    if (real.orig.includes('怎么走') || /caminho|estação|estacao|onde/.test(simplificaTexto(`${real.pt ?? ''} ${real.situacao ?? ''}`))) {
      return {
        orig: `你能带我去拍${ob?.orig ?? '那个地方'}吗？`,
        rom: `Nǐ néng dài wǒ qù pāi ${ob?.rom ?? 'nàge dìfang'} ma?`,
        pt: `Você pode me levar até o lugar ${ob ? `da ${ob.pt}` : 'da foto'}?`,
      }
    }
    return { orig: real.orig, rom: real.rom ?? '', pt: real.pt ?? `Reaproveitando "${real.orig}" com ${ficha.nome}.` }
  }
  return { orig: real.orig, rom: real.rom ?? '', pt: real.pt ?? `Adaptação para falar com ${ficha.nome}.` }
}

/** Fallback local determinístico para todas as 9 ações do assistente (funciona sem chave de API e offline). */
export function executarAssistenteLocal(args: { ficha: Ficha; pedido: PedidoAssistente; itens?: readonly ItemCurriculo[] }): RespostaAssistente {
  const { ficha, pedido } = args
  const itens = args.itens ?? []
  const lang = ficha.lang
  const rasc = (pedido.rascunho ?? '').trim()
  const base: RespostaAssistente = {
    tipo: pedido.tipo,
    lang,
    nivel: pedido.nivel,
    origem: 'local',
    exposicaoLinguistica: exposicaoDeTipo(pedido.tipo),
  }

  switch (pedido.tipo) {
    case 'traduzir':
    case 'simplificar': {
      const origemUsada = pedido.origemIdioma && pedido.origemIdioma !== 'auto' ? pedido.origemIdioma : 'auto'
      const idiomaDetectado = detectarIdiomaTexto(rasc, lang)
      const q = simplificaTexto(rasc).replace(/[.!?]+$/, '').trim()
      const simples = pedido.tipo === 'simplificar'
      let fala: Fala | undefined
      // A forma de referência preserva tanto a torre quanto o período, sem inventar um convite.
      if (/^eu tambem gosto de (tirar fotos da|fotografar a) torre do tambor a noite$/.test(q)) {
        fala = traduzirNucleo({ texto: rasc, langAlvo: lang, nivel: pedido.nivel, simplificar: simples }).fala
      } else if (lang === 'zh' && /^eu tambem gosto de tirar fotos da torre do tambor a noite, pode me mostrar o ponto$/.test(q)) {
        fala = { orig: '我也喜欢晚上拍鼓楼。能带我去吗？', rom: 'Wǒ yě xǐhuan wǎnshang pāi Gǔlóu. Néng dài wǒ qù ma?', pt: 'Eu também gosto de fotografar a Torre do Tambor à noite. Pode me levar lá?' }
      } else if (lang === 'zh' && q === 'i want to take photos there') {
        fala = { orig: '我想在那里拍照。', rom: 'Wǒ xiǎng zài nàli pāizhào.', pt: 'Quero tirar fotos lá.' }
      } else if (lang === 'zh' && q === 'eu tambem gosto de tirar fotos') {
        fala = { orig: '我也喜欢拍照。', rom: 'Wǒ yě xǐhuan pāizhào.', pt: 'Eu também gosto de tirar fotos.' }
      } else if (lang === 'zh' && q === 'pode me levar na torre') {
        fala = { orig: '你能带我去塔那儿吗？', rom: 'Nǐ néng dài wǒ qù tǎ nàr ma?', pt: 'Pode me levar até a torre?' }
      }
      // Não transforme uma associação por palavra-chave em tradução de uma frase desconhecida.
      if (!fala) return {
        ...base, idiomaDetectado, origemUsada, original: rasc, exposicaoLinguistica: false,
        aviso: 'A tradução completa precisa do modelo. Seu texto original ficou guardado.',
      }
      return { ...base, idiomaDetectado, origemUsada, original: rasc, fala,
        textoAudio: textoCurtoAudio(fala.orig), nota: 'Tradução local: confira antes de enviar.' }
    }
    case 'entender': {
      const ult = pedido.ultimaFala ?? ficha.local.saudacao[0]
      const orig = ult?.orig ?? ''
      const pt = ult?.pt ?? ''
      const tudo = `${orig} ${pt}`.toLowerCase()
      const ehPergunta = /[?？吗嗎か؟]/.test(orig) || pt.includes('?')
      const ehConvite = /一起|吧|vamos|quer|wollen|on peut|let's|photo|foto|鼓楼/.test(tudo)
      const ehBrincadeira = /haha|ri|brinc|piada|笑|tambor/.test(tudo)
      const tipoAto: RespostaAssistente['tipoAto'] = ehConvite && ehPergunta ? 'ambiguo' : ehConvite ? 'convite' : ehBrincadeira ? 'brincadeira' : ehPergunta ? 'pergunta' : 'comentario'
      const intencaoSocial = tipoAto === 'convite'
        ? `${ficha.nome} está abrindo espaço para você participar da cena ou combinar algo agora, não apenas passando informação.`
        : tipoAto === 'brincadeira'
          ? `${ficha.nome} está puxando conversa em tom descontraído e bem-humorado; você pode entrar na brincadeira ou reagir com curiosidade.`
          : tipoAto === 'pergunta'
            ? `${ficha.nome} fez uma pergunta direta para conhecer você e manter a conversa andando.`
            : tipoAto === 'ambiguo'
              ? `${ficha.nome} misturou comentário e abertura de convite: pode ser só entusiasmo com o assunto ou um gancho para você pedir para ver junto.`
              : `${ficha.nome} compartilhou algo de que gosta e deixou espaço aberto para você comentar ou puxar assunto.`
      const leituras = tipoAto === 'ambiguo'
        ? ['Pode ser uma pergunta curiosa para ouvir sua opinião.', 'Também funciona como convite indireto para você propor ir ver de perto.']
        : [
            `Leitura principal: ${ficha.nome} quer continuar a conversa sobre ${ficha.objetos[0]?.pt ?? 'o assunto atual'}.`,
            'Você pode reagir comentando algo seu ou devolvendo uma pergunta curta.',
          ]
      return {
        ...base,
        exposicaoLinguistica: false,
        intencaoSocial,
        tipoAto,
        leituras,
        espacoResposta: `Bom momento para comentar o que ${ficha.nome} mostrou, fazer uma pergunta ou contar algo seu.`,
      }
    }
    case 'ideias': {
      const contextoTxt = simplificaTexto(`${pedido.ultimaFala?.orig ?? ''} ${pedido.ultimaFala?.pt ?? ''} ${pedido.cena ?? ''} ${ficha.gostos.join(' ')}`)
      const cenaFoto = ficha.id === 'xiaoyun' || /foto|鼓楼|torre/.test(contextoTxt)
      const ideias: IdeiaResposta[] = cenaFoto
        ? [
            { id: 'mostrar-ponto', titulo: 'Pedir para ver o ponto da foto', resumo: `Pedir que ${ficha.nome} mostre de onde tirou a foto da Torre do Tambor.`, direcao: 'acao-junto' },
            { id: 'porque-noite', titulo: 'Descobrir por que fotografa à noite', resumo: `Perguntar o que muda na luz ou no movimento da rua à noite.`, direcao: 'curiosidade' },
            { id: 'minha-cidade', titulo: 'Contar o que você fotografaria na sua cidade', resumo: 'Trazer uma referência pessoal do Brasil para trocar histórias.', direcao: 'pessoal' },
          ]
        : [
            { id: 'aprofundar', titulo: `Perguntar mais sobre ${ficha.objetos[0]?.pt ?? 'o lugar'}`, resumo: `Mostrar interesse prático pelo que ${ficha.nome} está fazendo agora.`, direcao: 'curiosidade' },
            { id: 'propor', titulo: 'Fazer um pedido ou convite simples', resumo: `Avançar a cena pedindo ajuda ou propondo fazer algo junto com ${ficha.nome}.`, direcao: 'acao-junto' },
            { id: 'pessoal', titulo: 'Contar algo parecido da sua vida', resumo: 'Comparar com o Brasil ou com o que você gosta de fazer.', direcao: 'pessoal' },
          ]
      return { ...base, exposicaoLinguistica: false, ideias, permiteAutoral: true }
    }
    case 'falta_palavra': {
      const lac = extrairLacuna(rasc, pedido.selecao, lang)
      const sugestoesPalavra = buscarPalavraLocal(lac.texto, ficha, itens)
      if (!sugestoesPalavra.length) return { ...base, exposicaoLinguistica: false, lacuna: lac.texto, sugestoesPalavra, aviso: 'Ainda não encontrei essa palavra; seu rascunho foi preservado.' }
      const ins = montarInsercao(rasc, lac, sugestoesPalavra[0].orig, lang)
      return {
        ...base,
        lacuna: lac.texto,
        sugestoesPalavra,
        rascunhoComInsercao: ins.texto,
        intervalo: ins.intervalo,
        textoAudio: textoCurtoAudio(sugestoesPalavra[0].orig),
      }
    }
    case 'comeco': {
      const passo = pedido.passoComeco ?? 1
      const pad = COMECO_PADRAO[lang] ?? COMECO_PADRAO.zh
      const fraseDaIntencao = pedido.intencao ? traduzirLocal(pedido.intencao, ficha, pedido.nivel, itens, pedido.nivel === 'A1') : pad.fraseInteira
      return {
        ...base,
        passo,
        abertura: pad.abertura,
        ...(passo >= 2 ? { pistaExtra: pad.pistaExtra } : {}),
        ...(passo === 3 ? { fraseInteira: fraseDaIntencao } : {}),
        textoAudio: textoCurtoAudio(passo === 3 ? fraseDaIntencao.orig : passo === 2 ? pad.pistaExtra.orig : pad.abertura.orig),
      }
    }
    case 'parecido': {
      const consulta = [pedido.intencao, rasc, pedido.ultimaFala?.pt, pedido.ultimaFala?.orig].filter(Boolean).join(' ')
      const real = melhorLembrancaReal(pedido.lembrancasReais ?? [], consulta, lang)
      if (!real) {
        const novaExpressao = traduzirLocal(pedido.intencao || rasc || 'mostrar o caminho', ficha, pedido.nivel, itens, pedido.nivel === 'A1')
        return {
          ...base,
          encontrou: false,
          aviso: 'Você ainda não tem uma expressão parecida registrada no seu Caderno ou memória neste idioma. Quer aprender uma nova agora?',
          novaExpressao,
          textoAudio: textoCurtoAudio(novaExpressao.orig),
        }
      }
      const adaptacao = adaptarLembrancaLocal(real, ficha)
      const quem = real.npcNome || real.npc
      return {
        ...base,
        encontrou: true,
        lembranca: {
          fonte: real.fonte,
          orig: real.orig,
          ...(real.rom ? { rom: real.rom } : {}),
          ...(real.pt ? { pt: real.pt } : {}),
          ...(real.npc ? { npc: real.npc } : {}),
          ...(real.npcNome ? { npcNome: real.npcNome } : {}),
          ...(real.situacao ? { situacao: real.situacao } : {}),
          ...(real.t ? { t: real.t } : {}),
          resumo: `Você já viu ou usou "${real.orig}"${quem ? ` com ${quem}` : ''}${real.situacao ? ` (${real.situacao})` : ''}.`,
        },
        adaptacao,
        textoAudio: textoCurtoAudio(adaptacao.orig),
      }
    }
    case 'ensaiar': {
      const textoAlvo = rasc || pedido.ultimaFala?.orig || ficha.local.saudacao[0]?.orig || ''
      const fala: Fala = rasc
        ? { orig: rasc, rom: pedido.ultimaFala?.orig === rasc ? pedido.ultimaFala.rom : '', pt: pedido.ultimaFala?.orig === rasc ? pedido.ultimaFala.pt : '' }
        : (pedido.ultimaFala ?? ficha.local.saudacao[0] ?? { orig: textoAlvo, rom: '', pt: '' })
      return {
        ...base,
        fala,
        dicaPronuncia: lang === 'zh'
          ? 'Ouça os tons primeiro em velocidade normal e depois devagar; marque o ritmo das sílabas antes de gravar.'
          : 'Ouça em velocidade normal e depois devagar; tente repetir sem olhar para o texto.',
        velocidades: [1, 0.75],
        textoAudio: textoCurtoAudio(fala.orig),
      }
    }
    case 'naturalidade': {
      const tom = pedido.tom ?? 'padrao'
      const baseFala: Fala = { orig: rasc, rom: '', pt: '' }
      const ajustada: Fala = lang === 'zh' && tom === 'mais-educado' && !rasc.includes('请')
        ? { orig: `请问，${rasc}`, rom: '', pt: 'Versão mais educada (com 请问).' }
        : lang === 'zh' && tom === 'mais-informal' && !/[吧啊呢！!]$/.test(rasc)
          ? { orig: `${rasc.replace(/[。.?？]+$/, '')}吧！`, rom: '', pt: 'Versão mais solta e amigável (com 吧).' }
          : lang === 'de' && tom === 'mais-educado' && !/bitte/i.test(rasc)
            ? { orig: `${rasc.replace(/[.!?]+$/, '')}, bitte.`, rom: '', pt: 'Versão mais educada (com bitte).' }
            : baseFala
      const ehNativo = fracaoNativa(lang, rasc) >= 0.45
      return {
        ...base,
        natural: ehNativo,
        avaliacao: ehNativo
          ? `A frase faz sentido para conversar com ${ficha.nome}${tom !== 'padrao' ? ` (tom ajustado: ${tom})` : ''}.`
          : `Ainda mistura palavras fora de ${nomeIdioma(lang)}; vale ajustar antes de enviar para ${ficha.nome}.`,
        fala: ajustada,
        tom,
        alternativasTom: [
          { tom: 'mais-informal', fala: lang === 'zh' ? { orig: `${rasc.replace(/[。.?？]+$/, '')}吧！`, rom: '', pt: 'Mais descontraído' } : baseFala, nota: 'Tom próximo e amigável.' },
          { tom: 'mais-educado', fala: lang === 'zh' ? { orig: `请问，${rasc}`, rom: '', pt: 'Mais educado' } : baseFala, nota: 'Tom mais polido.' },
        ],
        textoAudio: textoCurtoAudio(ajustada.orig),
      }
    }
  }
}
