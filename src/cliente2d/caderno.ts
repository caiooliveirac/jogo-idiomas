// Projeção do Caderno de vocabulário do cliente 2D (sem DOM e sem duplicar lógica pedagógica):
// reaproveita diretamente `caderno()` (`src/core/conversa/caderno.ts`), `sessao.game.state.vocab`,
// `PAUTA_MALA` (`src/content/dublin-pauta-mala.ts`) e `curriculoEn` (`src/content/curriculo/en.ts`).
import { PAUTA_MALA } from '../content/dublin-pauta-mala.ts'
import { PERCURSO_EN } from '../content/conversa/dublin.ts'
import { curriculoEn } from '../content/curriculo/en.ts'
import { caderno, type Caderno } from '../core/conversa/caderno.ts'
import { nivelIndex } from '../core/conversa/motor.ts'
import type { EvidenciaNivel, ItemCurriculo } from '../core/curriculo.ts'
import { normalizeTerm, type VocabEntry } from '../core/vocab.ts'
import {
  estadoCenaMala,
  ID_OBJETO_MALA_VERDE,
  type Sessao2D,
  type TelemetriaSessao2D,
} from './sessao.ts'

export interface PalavraCaderno2D {
  chave: string
  itemId?: string
  termo: string
  pt: string
  nivel: EvidenciaNivel
  nivelRotulo: string
  autonoma: number
  assistida: number
  exposicao: number
  trecho: string
  npc: string
  npcNome: string
  essencialMala: boolean
}

export interface ItemEssencialMala2D {
  itemId: string
  termo: string
  pt: string
  aprendido: boolean
  nivel: EvidenciaNivel | null
}

export interface NotaGramaticaRegistro2D {
  id: string
  categoria: 'gramatica' | 'registro' | 'ensino' | 'reformulacao'
  titulo: string
  exemplo: string
  pt: string
  explicacao: string
  vistoNaAula: boolean
  nivelEvidencia?: EvidenciaNivel | null
  npc?: string
}

export interface ErroCaderno2D {
  natural: string
  pt: string
  disse: string[]
  porque: string
  tipo: string
  vezes: number
  acertos: number
  npc: string
  npcNome: string
  itens: string[]
}

export interface ProgressoCenaCaderno2D {
  malaInspecionada: boolean
  malaConcluida: boolean
  rotaMala: 'devolver-eoin' | 'achados-perdidos' | null
  conversaPosMalaRealizada: boolean
  turnosPosMala: number
  npcsPosMala: string[]
  cenaCompleta: boolean
  recapitulacao: string
  assuntoPosMala: string
}

export interface Caderno2D {
  lang: 'en'
  nivel: Sessao2D['nivel']
  palavras: PalavraCaderno2D[]
  itensEssenciaisMala: ItemEssencialMala2D[]
  notasGramaticaERegistros: NotaGramaticaRegistro2D[]
  errosCorrigidos: ErroCaderno2D[]
  progressoCena: ProgressoCenaCaderno2D
  motor: Caderno
  telemetria: TelemetriaSessao2D
}

const ROTULO_NIVEL: Record<EvidenciaNivel, string> = {
  visto: 'Visto na conversa',
  entendido: 'Usado com apoio',
  recuperado: 'Usado sozinho',
  reutilizado: 'Reutilizado em contexto',
}

const REGRA_GRAMATICA_MALA: Record<string, { exemplo: string; pt: string; explicacao: string }> = {
  'en.gram.can-could': {
    exemplo: 'Can I help with the bag? / Could I help you find the owner?',
    pt: 'Posso ajudar com a mala? / Eu poderia ajudar a achar o dono?',
    explicacao: 'Use Can I…? de forma direta e cordial; Could I…? deixa o pedido ou a oferta mais polida.',
  },
  'en.gram.past-simple': {
    exemplo: PAUTA_MALA.tentativa.reformulacao,
    pt: 'Encontrei uma mala verde. O trem era de Belfast.',
    explicacao: PAUTA_MALA.tentativa.regra,
  },
}

const TRADUCAO_REGISTRO_MALA: Record<string, string> = {
  'Can I help with the bag?': 'Posso ajudar com a mala?',
  'Could I help you find the owner?': 'Eu poderia ajudar a achar o dono?',
  'No bother, I can give you a hand with the suitcase.': 'Sem problema, posso dar uma mão com a mala.',
}

const SET_PALAVRAS_MALA = new Set<string>([...PAUTA_MALA.palavras, ...PAUTA_MALA.itensCaderno])
const SET_ESSENCIAIS_MALA = new Set<string>(PAUTA_MALA.itensCaderno)

function nomeDoMorador(sessao: Sessao2D, npcId: string): string {
  if (!npcId) return 'Dublin'
  if (npcId === ID_OBJETO_MALA_VERDE) return 'Mala verde (Plataforma 2)'
  return sessao.fichas[npcId]?.nome ?? sessao.game.city.speakers[npcId] ?? npcId
}

function nivelDeVocabEntry(v: VocabEntry): EvidenciaNivel {
  if (v.recuperacoes >= 1) return 'recuperado'
  if (v.reconhecimentos >= 1 || v.understood >= 1) return 'entendido'
  return 'visto'
}

function maiorNivel(a: EvidenciaNivel, b: EvidenciaNivel): EvidenciaNivel {
  return nivelIndex(b) > nivelIndex(a) ? b : a
}

function extrairNpcDoContexto(contexto: string, sessao: Sessao2D): string {
  if (/inspeção da mala verde/i.test(contexto)) return ID_OBJETO_MALA_VERDE
  const m = /(?:conversa|aula(?:\s*\([^)]*\))?)\s+com\s+([a-z0-9_-]+)/i.exec(contexto)
  if (m && m[1]) {
    const id = m[1].toLowerCase()
    if (sessao.fichas[id] || sessao.game.city.speakers[id]) return id
  }
  return 'ciaran'
}

function acharItemPorTermo(porNorm: Map<string, ItemCurriculo>, termo: string): ItemCurriculo | undefined {
  const norm = normalizeTerm(termo, 'en')
  return norm ? porNorm.get(norm) : undefined
}

/**
 * Monta o modelo pronto para exibição da tela do Caderno no cliente 2D.
 * Reaproveita `caderno()` do motor + `sessao.game.state.vocab` + `PAUTA_MALA` + `curriculoEn`.
 */
export function montarCaderno2D(sessao: Sessao2D): Caderno2D {
  const motor = caderno(sessao.partida.registro, curriculoEn.itens, 'en', PERCURSO_EN)
  const est = estadoCenaMala(sessao)
  const porId = new Map<string, ItemCurriculo>(curriculoEn.itens.map(i => [i.id, i]))
  const porNorm = new Map<string, ItemCurriculo>()
  for (const it of curriculoEn.itens) {
    if (it.tipo !== 'lex') continue
    for (const f of it.formas ?? []) {
      const n = normalizeTerm(f, 'en')
      if (n && !porNorm.has(n)) porNorm.set(n, it)
    }
  }

  // Mapa deduplicado por termo normalizado em inglês.
  const mapaPalavras = new Map<string, PalavraCaderno2D>()

  // 1) Itens léxicos e variantes observados pelo motor de conversa (`caderno()`).
  for (const linha of motor.itens) {
    const it = porId.get(linha.id)
    const ehVariante = linha.id.startsWith('x:en:')
    if (!ehVariante && it && it.tipo !== 'lex') continue
    if (!ehVariante && !it) continue

    const ultimoEv = sessao.partida.registro.evidencias.filter(e => e.item === linha.id).at(-1)
    const termo = it?.formas?.[0] ?? ultimoEv?.rotulo ?? linha.titulo
    const pt = it?.pt ?? ultimoEv?.pt ?? linha.titulo
    const norm = normalizeTerm(termo, 'en') || linha.id
    const ultimoTrecho = linha.trechos.at(-1)
    const npc = ultimoTrecho?.npc || linha.npcs.at(-1) || 'ciaran'
    const nivel: EvidenciaNivel = linha.nivel ?? 'visto'

    mapaPalavras.set(norm, {
      chave: linha.id,
      itemId: it?.id,
      termo,
      pt,
      nivel,
      nivelRotulo: ROTULO_NIVEL[nivel],
      autonoma: linha.autonoma,
      assistida: linha.assistida,
      exposicao: linha.exposicao,
      trecho: ultimoTrecho?.trecho ?? '',
      npc,
      npcNome: nomeDoMorador(sessao, npc),
      essencialMala: SET_PALAVRAS_MALA.has(linha.id),
    })
  }

  // 2) Entradas de vocabulário real do `Game` (`vocab.ts`: inspeção da mala, recapitulação, erros).
  for (const entry of Object.values(sessao.game.state.vocab.entries)) {
    if (entry.lang !== 'en') continue
    const norm = normalizeTerm(entry.termo, 'en')
    if (!norm) continue
    const itemRel = acharItemPorTermo(porNorm, entry.termo)
    const ultimoEncontro = entry.encontros.at(-1)
    const contexto = ultimoEncontro?.contexto ?? ''
    const npc = extrairNpcDoContexto(contexto, sessao)
    const nivelVocab = nivelDeVocabEntry(entry)

    const existente = mapaPalavras.get(norm)
    if (existente) {
      const nivelFinal = maiorNivel(existente.nivel, nivelVocab)
      existente.nivel = nivelFinal
      existente.nivelRotulo = ROTULO_NIVEL[nivelFinal]
      if (!existente.trecho && contexto) existente.trecho = contexto
      if (!existente.itemId && itemRel) {
        existente.itemId = itemRel.id
        existente.essencialMala ||= SET_PALAVRAS_MALA.has(itemRel.id)
      }
      continue
    }

    mapaPalavras.set(norm, {
      chave: entry.key,
      ...(itemRel ? { itemId: itemRel.id } : {}),
      termo: entry.termo,
      pt: entry.pt || itemRel?.pt || entry.termo,
      nivel: nivelVocab,
      nivelRotulo: ROTULO_NIVEL[nivelVocab],
      autonoma: entry.recuperacoes,
      assistida: entry.reconhecimentos,
      exposicao: Math.max(1, entry.encontros.length),
      trecho: contexto,
      npc,
      npcNome: nomeDoMorador(sessao, npc),
      essencialMala: Boolean(itemRel && SET_PALAVRAS_MALA.has(itemRel.id)),
    })
  }

  const palavras = [...mapaPalavras.values()].sort((a, b) => {
    const essA = a.itemId && SET_ESSENCIAIS_MALA.has(a.itemId) ? 1 : 0
    const essB = b.itemId && SET_ESSENCIAIS_MALA.has(b.itemId) ? 1 : 0
    if (essB !== essA) return essB - essA
    const nivDiff = nivelIndex(b.nivel) - nivelIndex(a.nivel)
    if (nivDiff !== 0) return nivDiff
    if (Number(b.essencialMala) !== Number(a.essencialMala)) return Number(b.essencialMala) - Number(a.essencialMala)
    return a.termo.localeCompare(b.termo)
  })

  // 3) Checklist explícito dos 5 itens-chave da aula (`PAUTA_MALA.itensCaderno`).
  const porItemAprendido = new Map<string, PalavraCaderno2D>()
  for (const p of palavras) {
    if (p.itemId) porItemAprendido.set(p.itemId, p)
  }
  const itensEssenciaisMala: ItemEssencialMala2D[] = PAUTA_MALA.itensCaderno.map(itemId => {
    const it = porId.get(itemId)
    const termo = it?.formas?.[0] ?? itemId
    const pt = it?.pt ?? it?.titulo ?? itemId
    const encontrado = porItemAprendido.get(itemId) ?? mapaPalavras.get(normalizeTerm(termo, 'en'))
    return {
      itemId,
      termo,
      pt,
      aprendido: Boolean(encontrado),
      nivel: encontrado?.nivel ?? null,
    }
  })

  // 4) Notas de gramática e registros vistos na aula (PAUTA_MALA + Canal 2 `ensino` / `reformulacao`).
  const notasGramaticaERegistros: NotaGramaticaRegistro2D[] = []
  const chavesNotas = new Set<string>()
  const linhaMotorPorId = new Map(motor.itens.map(l => [l.id, l]))

  for (const gramId of PAUTA_MALA.gramatica) {
    const it = porId.get(gramId)
    const detalhe = REGRA_GRAMATICA_MALA[gramId]
    const linha = linhaMotorPorId.get(gramId)
    const vistoNaAula = Boolean(
      linha
      || est.resolvida
      || sessao.aulaConcluida
      || sessao.notasEnsino.some(n =>
        n.nota.toLowerCase().includes(gramId === 'en.gram.can-could' ? 'could' : 'found')
        || n.orig.toLowerCase().includes(gramId === 'en.gram.can-could' ? 'could i' : 'found'),
      ),
    )
    notasGramaticaERegistros.push({
      id: gramId,
      categoria: 'gramatica',
      titulo: it?.titulo ?? gramId,
      exemplo: detalhe?.exemplo ?? it?.formas?.slice(0, 3).join(' / ') ?? '',
      pt: detalhe?.pt ?? '',
      explicacao: detalhe?.explicacao ?? it?.titulo ?? '',
      vistoNaAula,
      nivelEvidencia: linha?.nivel ?? null,
    })
    chavesNotas.add((detalhe?.exemplo ?? '').toLowerCase())
  }

  for (let i = 0; i < PAUTA_MALA.registros.length; i++) {
    const reg = PAUTA_MALA.registros[i]
    const vistoNaAula = Boolean(
      est.resolvida
      || sessao.aulaConcluida
      || sessao.notasEnsino.some(n => n.orig.toLowerCase() === reg.frase.toLowerCase())
      || sessao.partida.registro.evidencias.some(e => e.trecho.toLowerCase().includes(reg.frase.toLowerCase().slice(0, 14))),
    )
    notasGramaticaERegistros.push({
      id: `registro-mala-${i + 1}`,
      categoria: 'registro',
      titulo: i === 0 ? 'Registro direto de balcão' : i === 1 ? 'Registro mais educado (could)' : 'Registro informal de Dublin',
      exemplo: reg.frase,
      pt: TRADUCAO_REGISTRO_MALA[reg.frase] ?? '',
      explicacao: reg.quando,
      vistoNaAula,
    })
    chavesNotas.add(reg.frase.toLowerCase())
  }

  for (let i = 0; i < sessao.notasEnsino.length; i++) {
    const n = sessao.notasEnsino[i]
    if (n.tipo === 'correcao') continue
    const chave = n.orig.toLowerCase()
    if (chave && chavesNotas.has(chave)) continue
    if (chave) chavesNotas.add(chave)
    notasGramaticaERegistros.push({
      id: `nota-turno-${i + 1}`,
      categoria: n.tipo === 'reformulacao' ? 'reformulacao' : 'ensino',
      titulo: n.tipo === 'reformulacao' ? 'Reformulação natural' : `Dica de ${nomeDoMorador(sessao, n.npc)}`,
      exemplo: n.orig,
      pt: n.pt,
      explicacao: n.nota,
      vistoNaAula: true,
      npc: n.npc,
    })
  }

  // 5) Erros corrigidos na conversa (direto de `caderno().erros`, complementado por `notasEnsino` de correção).
  const errosCorrigidos: ErroCaderno2D[] = motor.erros.map(e => ({
    natural: e.natural,
    pt: e.pt,
    disse: [...e.disse],
    porque: e.porque,
    tipo: e.tipo,
    vezes: e.vezes,
    acertos: e.acertos,
    npc: e.npc,
    npcNome: nomeDoMorador(sessao, e.npc),
    itens: [...e.itens],
  }))
  const chavesErros = new Set(errosCorrigidos.map(e => e.natural.toLowerCase()))
  for (const n of sessao.notasEnsino) {
    if (n.tipo !== 'correcao' || !n.orig || chavesErros.has(n.orig.toLowerCase())) continue
    chavesErros.add(n.orig.toLowerCase())
    errosCorrigidos.push({
      natural: n.orig,
      pt: n.pt,
      disse: [],
      porque: n.nota,
      tipo: 'gramatica',
      vezes: 1,
      acertos: 0,
      npc: n.npc,
      npcNome: nomeDoMorador(sessao, n.npc),
      itens: [],
    })
  }

  return {
    lang: 'en',
    nivel: sessao.nivel,
    palavras,
    itensEssenciaisMala,
    notasGramaticaERegistros,
    errosCorrigidos,
    progressoCena: {
      malaInspecionada: est.inspecionada,
      malaConcluida: est.resolvida,
      rotaMala: est.rota,
      conversaPosMalaRealizada: est.posMalaRealizada,
      turnosPosMala: sessao.conversaPosMala.turnos,
      npcsPosMala: [...sessao.conversaPosMala.npcs],
      cenaCompleta: est.resolvida && est.posMalaRealizada,
      recapitulacao: PAUTA_MALA.depois.recapitulacao,
      assuntoPosMala: sessao.conversaPosMala.ultimoAssunto || PAUTA_MALA.depois.assunto,
    },
    motor,
    telemetria: {
      ...sessao.telemetria,
      custoUsdPorCena: { ...sessao.telemetria.custoUsdPorCena },
      porCena: { ...sessao.telemetria.porCena },
    },
  }
}
