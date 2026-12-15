// Motor puro do Roteiro de Aprendizado A1→A2→B1 (Wanderbuch / Ano de Estrada).
// Zero DOM, three.js, áudio ou rede: valida dados JSON contra o mundo e currículo,
// avalia progresso por evidência observável e recomenda suporte adaptativo sem jamais trancar por CEFR.
import type { CurriculoIdioma, EvidenciaNivel } from './curriculo.ts'
import {
  MODALIDADES,
  SKILLS,
  getLangProfile,
  priorities,
  type Modalidade,
  type ProfileByLang,
  type Skill,
} from './pedagogia.ts'
import type { RpgCatalog } from './rpg.ts'
import { LEVELS, type Level } from './types.ts'
import { dueWords, emptyVocabStore, vocabKey, type VocabEntry, type VocabStore } from './vocab.ts'
import type { WorldDef } from './world.ts'

export const ROTEIRO_SCHEMA = 1 as const

export interface MarcoWanderbuch {
  id: string
  titulo: string
  descricao: string
  /** Item autobiográfico/carimbo opcional em `rpg.items` (ex.: `wanderbuch-eintrag-markt`). */
  itemId?: string
  /** Flag(s) de evidência real que comprovam a conquista do carimbo (ex.: `arco1:virada-demonstrada`). */
  flagsEvidencia: string[]
  /** Invariante pedagógico: carimbo do roteiro só fecha por evidência observável. */
  exigeEvidencia: true
}

export interface BlocoPronto {
  frase: string
  pt: string
}

export interface RetomadaLexical {
  /** Flag virtual `rev:<termo>` usada para o reencontro na história. */
  revFlag: string
  palavra: string
  origemNpc: string
  retornoNpc: string
  novaIntencao: string
}

export interface RitualSemana {
  id: string
  titulo: string
  frequencia: 'diario' | 'semanal' | 'retorno'
  /** Flags virtuais de relógio (`feira`, `dia:qui`, `periodo:noite`, etc.), apenas informativas. */
  relogio?: string[]
  npcId: string
  descricao: string
}

export interface ModalidadeAtiva {
  modalidade: Modalidade
  skill: Skill
  onde: string
  /** Arquivos `.mp3` reais existentes em `public/voz/` (obrigatórios se `modalidade === 'escuta-identificar'` ou `skill === 'escuta'`). */
  mp3Reais?: string[]
  exigeProducao?: boolean
  /** Proibido marcar `true` em `escrita-curta` (digitação ≠ fala). */
  contaComoFala?: boolean
}

export interface EscutaPlanejada {
  titulo: string
  npcId: string
  status: 'aguardando-gravacao'
  motivo: string
}

export type TipoVirada = 'sem-ajuda' | 'duzen' | 'inversao-papel' | 'fronteira' | 'mediacao'

export interface MomentoVirada {
  id: string
  titulo: string
  tipo: TipoVirada
  descricao: string
  semGlosa: boolean
  /** Nó de diálogo onde a virada acontece (validado em A1/A2/B1 quando presente). */
  nodeId?: string
  /** Flag gravada somente por demonstração real (ex.: via `setIfDemonstrated`). */
  flagEvidencia?: string
  exigeProducaoPropria: boolean
}

export interface SuporteNivelSemana {
  foco: string
  apoio: string
  desafio: string
}

export interface RoteiroSemana {
  id: string
  numero: number
  arcoId: string
  titulo: string
  subtitulo: string
  cidade: string
  lang: string
  /** Apenas informativo: nunca tranca a semana. */
  nivelSugerido: Level
  bloqueadaPorNivel: false
  papelSocial: string
  marcoWanderbuch: MarcoWanderbuch
  moradores: string[]
  cenarios: string[]
  fiosIds?: string[]
  storyletIds?: string[]
  challengeIds?: string[]
  curriculoIds: string[]
  vocabAlvo: string[]
  blocosProntos: BlocoPronto[]
  retomadas: RetomadaLexical[]
  rituais: RitualSemana[]
  modalidades: {
    ativas: ModalidadeAtiva[]
    escutaAmbientalMp3?: string[]
    planejadasEscuta?: EscutaPlanejada[]
  }
  virada: MomentoVirada
  suportePorNivel: Record<Level, SuporteNivelSemana>
}

export interface RoteiroArco {
  id: string
  ordem: number
  titulo: string
  subtitulo: string
  papelSocial: string
  cidadePrincipal: string
  lang: string
  nivelSugerido: Level
  bloqueadoPorNivel: false
  resumo: string
  semanasIds: string[]
}

export interface RoteiroDef {
  v: typeof ROTEIRO_SCHEMA
  id: string
  titulo: string
  subtitulo: string
  premissa: string
  cidades: string[]
  idiomas: string[]
  arcos: RoteiroArco[]
  semanas: RoteiroSemana[]
}

export interface RoteiroValidationIssue {
  scope: string
  code:
    | 'roteiro-schema'
    | 'roteiro-trava-cefr'
    | 'roteiro-escuta-sem-mp3'
    | 'roteiro-audio-inexistente'
    | 'roteiro-escrita-nao-e-fala'
    | 'roteiro-modalidade-incompativel'
    | 'roteiro-marco-sem-evidencia'
    | 'roteiro-virada-invalida'
    | 'roteiro-cidade-invalida'
    | 'roteiro-npc-invalido'
    | 'roteiro-curriculo-invalido'
    | 'roteiro-referencia-invalida'
    | 'roteiro-suporte-duplicado'
    | 'roteiro-retomada-invalida'
  message: string
}

export interface RoteiroValidationResult {
  ok: boolean
  errors: RoteiroValidationIssue[]
  stats: {
    arcos: number
    semanas: number
    cidades: number
    niveis: Level[]
    marcosWanderbuch: number
    viradasSemGlosa: number
    mp3ReaisReferenciados: number
    escutasPlanejadas: number
  }
}

export interface ValidateRoteiroOptions {
  world: WorldDef
  curriculos: Partial<Record<string, CurriculoIdioma>>
  availableAudioFiles: readonly string[]
  rpg?: RpgCatalog
}

const isNonEmpty = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0

/** Valida o roteiro A1→B1 contra o mundo, currículos, áudios reais e regras inegociáveis da Constituição Pedagógica. */
export function validateRoteiro(roteiro: RoteiroDef, opts: ValidateRoteiroOptions): RoteiroValidationResult {
  const errors: RoteiroValidationIssue[] = []
  const audioSet = new Set(opts.availableAudioFiles.map(f => f.trim()))
  const rpgItems = new Set((opts.rpg?.items ?? []).map(i => i.id))
  const mp3Refs = new Set<string>()
  let escutasPlanejadas = 0
  let viradasSemGlosa = 0

  const add = (scope: string, code: RoteiroValidationIssue['code'], message: string) => {
    errors.push({ scope, code, message })
  }

  if (!roteiro || typeof roteiro !== 'object') {
    add('roteiro', 'roteiro-schema', 'roteiro ausente ou inválido')
    return {
      ok: false,
      errors,
      stats: { arcos: 0, semanas: 0, cidades: 0, niveis: [], marcosWanderbuch: 0, viradasSemGlosa: 0, mp3ReaisReferenciados: 0, escutasPlanejadas: 0 },
    }
  }

  if (roteiro.v !== ROTEIRO_SCHEMA) add('roteiro', 'roteiro-schema', `versão inválida: ${String(roteiro.v)} (esperado ${ROTEIRO_SCHEMA})`)
  if (!isNonEmpty(roteiro.id)) add('roteiro', 'roteiro-schema', 'id ausente')
  if (!isNonEmpty(roteiro.titulo)) add('roteiro', 'roteiro-schema', 'titulo ausente')
  if (!isNonEmpty(roteiro.premissa)) add('roteiro', 'roteiro-schema', 'premissa ausente')
  if (!Array.isArray(roteiro.arcos) || roteiro.arcos.length === 0) add('roteiro', 'roteiro-schema', 'arcos vazio')
  if (!Array.isArray(roteiro.semanas) || roteiro.semanas.length === 0) add('roteiro', 'roteiro-schema', 'semanas vazio')

  const arcoIds = new Set<string>()
  const niveisArcos = new Set<Level>()
  for (const arco of roteiro.arcos ?? []) {
    const scope = `arco:${arco.id || '?'}`
    if (!isNonEmpty(arco.id)) add(scope, 'roteiro-schema', 'id de arco ausente')
    else if (arcoIds.has(arco.id)) add(scope, 'roteiro-schema', `id de arco duplicado: ${arco.id}`)
    else arcoIds.add(arco.id)

    if ((arco as { bloqueadoPorNivel?: unknown }).bloqueadoPorNivel !== false) {
      add(scope, 'roteiro-trava-cefr', 'arco não pode bloquear por nível CEFR (bloqueadoPorNivel deve ser false)')
    }
    if (!LEVELS.includes(arco.nivelSugerido)) {
      add(scope, 'roteiro-schema', `nivelSugerido inválido: ${String(arco.nivelSugerido)}`)
    } else {
      niveisArcos.add(arco.nivelSugerido)
    }
    if (!opts.world.cities[arco.cidadePrincipal]) {
      add(scope, 'roteiro-cidade-invalida', `cidadePrincipal inexistente no mundo: ${arco.cidadePrincipal}`)
    }
    if (!Array.isArray(arco.semanasIds) || arco.semanasIds.length === 0) {
      add(scope, 'roteiro-schema', 'arco sem semanasIds')
    }
  }

  for (const lv of LEVELS) {
    if (!niveisArcos.has(lv)) add('roteiro', 'roteiro-schema', `falta arco para o nível ${lv}`)
  }

  const semanaIds = new Set<string>()
  const numeros = new Set<number>()
  const niveisSemanas = new Set<Level>()
  const cidadesUsadas = new Set<string>()

  for (const sem of roteiro.semanas ?? []) {
    const scope = `semana:${sem.id || sem.numero || '?'}`
    if (!isNonEmpty(sem.id)) add(scope, 'roteiro-schema', 'id de semana ausente')
    else if (semanaIds.has(sem.id)) add(scope, 'roteiro-schema', `id de semana duplicado: ${sem.id}`)
    else semanaIds.add(sem.id)

    if (typeof sem.numero !== 'number' || !Number.isInteger(sem.numero) || sem.numero < 1) {
      add(scope, 'roteiro-schema', `número de semana inválido: ${String(sem.numero)}`)
    } else if (numeros.has(sem.numero)) {
      add(scope, 'roteiro-schema', `número de semana duplicado: ${sem.numero}`)
    } else {
      numeros.add(sem.numero)
    }

    if (!arcoIds.has(sem.arcoId)) add(scope, 'roteiro-referencia-invalida', `arcoId desconhecido: ${sem.arcoId}`)
    if ((sem as { bloqueadaPorNivel?: unknown }).bloqueadaPorNivel !== false) {
      add(scope, 'roteiro-trava-cefr', 'semana não pode bloquear por nível CEFR (bloqueadaPorNivel deve ser false)')
    }
    if (!LEVELS.includes(sem.nivelSugerido)) {
      add(scope, 'roteiro-schema', `nivelSugerido inválido: ${String(sem.nivelSugerido)}`)
    } else {
      niveisSemanas.add(sem.nivelSugerido)
    }

    const cityEntry = opts.world.cities[sem.cidade]
    if (!cityEntry) {
      add(scope, 'roteiro-cidade-invalida', `cidade inexistente no mundo: ${sem.cidade}`)
      continue
    }
    cidadesUsadas.add(sem.cidade)
    const city = cityEntry.content
    if (city.lang !== sem.lang) {
      add(scope, 'roteiro-cidade-invalida', `idioma da semana (${sem.lang}) difere do idioma de ${sem.cidade} (${city.lang})`)
    }

    // Marco do Wanderbuch exige evidência real
    if (!sem.marcoWanderbuch || !isNonEmpty(sem.marcoWanderbuch.id) || !isNonEmpty(sem.marcoWanderbuch.titulo)) {
      add(scope, 'roteiro-schema', 'marcoWanderbuch incompleto')
    } else {
      if ((sem.marcoWanderbuch as { exigeEvidencia?: unknown }).exigeEvidencia !== true) {
        add(scope, 'roteiro-marco-sem-evidencia', 'marco do Wanderbuch precisa exigir evidência observável (exigeEvidencia: true)')
      }
      if (!Array.isArray(sem.marcoWanderbuch.flagsEvidencia) || sem.marcoWanderbuch.flagsEvidencia.length === 0) {
        add(scope, 'roteiro-marco-sem-evidencia', 'marco do Wanderbuch sem flagsEvidencia declaradas')
      }
      if (sem.marcoWanderbuch.itemId && opts.rpg && !rpgItems.has(sem.marcoWanderbuch.itemId)) {
        add(scope, 'roteiro-referencia-invalida', `itemId do Wanderbuch ausente no catálogo RPG: ${sem.marcoWanderbuch.itemId}`)
      }
    }

    // Moradores, fios, storylets, challenges e currículo reais
    const npcIds = new Set(city.npcs.map(n => n.id))
    if (!Array.isArray(sem.moradores) || sem.moradores.length === 0) {
      add(scope, 'roteiro-schema', 'semana sem moradores')
    } else {
      for (const m of sem.moradores) {
        if (!npcIds.has(m)) add(scope, 'roteiro-npc-invalido', `morador "${m}" não existe em ${sem.cidade}`)
      }
    }

    const fioIds = new Set((city.fios ?? []).map(f => f.id))
    for (const fid of sem.fiosIds ?? []) {
      if (!fioIds.has(fid)) add(scope, 'roteiro-referencia-invalida', `fio "${fid}" não existe em ${sem.cidade}`)
    }
    const storyletIds = new Set((city.storylets ?? []).map(s => s.id))
    for (const sid of sem.storyletIds ?? []) {
      if (!storyletIds.has(sid)) add(scope, 'roteiro-referencia-invalida', `storylet "${sid}" não existe em ${sem.cidade}`)
    }
    const challengeIds = new Set((city.challenges ?? []).map(c => c.id))
    for (const cid of sem.challengeIds ?? []) {
      if (!challengeIds.has(cid)) add(scope, 'roteiro-referencia-invalida', `challenge "${cid}" não existe em ${sem.cidade}`)
    }

    const curr = opts.curriculos[sem.lang]
    const currIds = new Set((curr?.itens ?? []).map(i => i.id))
    if (!Array.isArray(sem.curriculoIds) || sem.curriculoIds.length === 0) {
      add(scope, 'roteiro-curriculo-invalido', 'semana sem itens de currículo declarados')
    } else if (curr) {
      for (const cid of sem.curriculoIds) {
        if (!currIds.has(cid)) add(scope, 'roteiro-curriculo-invalido', `item de currículo "${cid}" ausente em ${sem.lang}`)
      }
    }

    if (!Array.isArray(sem.vocabAlvo) || sem.vocabAlvo.length === 0) {
      add(scope, 'roteiro-schema', 'semana sem vocabAlvo')
    }
    if (!Array.isArray(sem.blocosProntos) || sem.blocosProntos.length === 0) {
      add(scope, 'roteiro-schema', 'semana sem blocosProntos')
    }

    // Retomadas lexicais (`rev:`) na boca de outro morador
    for (const ret of sem.retomadas ?? []) {
      if (!ret.revFlag.startsWith('rev:') || ret.revFlag.length <= 4) {
        add(scope, 'roteiro-retomada-invalida', `revFlag inválida: "${ret.revFlag}"`)
      }
      if (!npcIds.has(ret.origemNpc)) {
        add(scope, 'roteiro-npc-invalido', `retomada origemNpc "${ret.origemNpc}" não existe em ${sem.cidade}`)
      }
      if (!npcIds.has(ret.retornoNpc)) {
        add(scope, 'roteiro-npc-invalido', `retomada retornoNpc "${ret.retornoNpc}" não existe em ${sem.cidade}`)
      }
      if (ret.origemNpc === ret.retornoNpc) {
        add(scope, 'roteiro-retomada-invalida', `retomada "${ret.revFlag}" deve voltar em outro morador (origem e retorno iguais: ${ret.origemNpc})`)
      }
    }

    // Rituais
    for (const rit of sem.rituais ?? []) {
      if (!npcIds.has(rit.npcId)) {
        add(scope, 'roteiro-npc-invalido', `ritual "${rit.id}" aponta para morador inexistente: ${rit.npcId}`)
      }
    }

    // Modalidades: honestidade de áudio e digitação ≠ fala
    const ativas = sem.modalidades?.ativas ?? []
    if (ativas.length === 0) add(scope, 'roteiro-schema', 'semana sem modalidades ativas')
    for (const mod of ativas) {
      if (!MODALIDADES.includes(mod.modalidade)) {
        add(scope, 'roteiro-schema', `modalidade inválida: ${String(mod.modalidade)}`)
      }
      if (!SKILLS.includes(mod.skill)) {
        add(scope, 'roteiro-schema', `skill inválida: ${String(mod.skill)}`)
      }
      if (mod.modalidade === 'escrita-curta' && (mod.skill === 'fala' || mod.contaComoFala === true)) {
        add(scope, 'roteiro-escrita-nao-e-fala', `modalidade escrita-curta em "${mod.onde}" não pode contar como fala (digitação ≠ fala)`)
      }
      if ((mod.modalidade === 'leitura-identificar' || mod.modalidade === 'leitura-placa' || mod.modalidade === 'escolha-dialogo') && mod.skill === 'escuta') {
        add(scope, 'roteiro-modalidade-incompativel', `modalidade textual "${mod.modalidade}" em "${mod.onde}" não pode contar como escuta`)
      }
      if ((mod.modalidade === 'leitura-identificar' || mod.modalidade === 'leitura-placa' || mod.modalidade === 'escolha-dialogo') && mod.skill === 'fala') {
        add(scope, 'roteiro-modalidade-incompativel', `modalidade "${mod.modalidade}" em "${mod.onde}" não pode contar como fala`)
      }
      const exigeAudio = mod.modalidade === 'escuta-identificar' || mod.skill === 'escuta'
      if (exigeAudio) {
        if (!Array.isArray(mod.mp3Reais) || mod.mp3Reais.length === 0) {
          add(scope, 'roteiro-escuta-sem-mp3', `modalidade de escuta em "${mod.onde}" exige lista de mp3Reais existentes em public/voz/`)
        } else {
          for (const f of mod.mp3Reais) {
            if (!audioSet.has(f)) add(scope, 'roteiro-audio-inexistente', `arquivo de escuta "${f}" não existe em public/voz/`)
            else mp3Refs.add(f)
          }
        }
      } else {
        for (const f of mod.mp3Reais ?? []) {
          if (!audioSet.has(f)) add(scope, 'roteiro-audio-inexistente', `arquivo "${f}" não existe em public/voz/`)
          else mp3Refs.add(f)
        }
      }
    }
    for (const f of sem.modalidades?.escutaAmbientalMp3 ?? []) {
      if (!audioSet.has(f)) add(scope, 'roteiro-audio-inexistente', `áudio ambiental "${f}" não existe em public/voz/`)
      else mp3Refs.add(f)
    }
    for (const pl of sem.modalidades?.planejadasEscuta ?? []) {
      escutasPlanejadas++
      if (pl.status !== 'aguardando-gravacao') {
        add(scope, 'roteiro-schema', `escuta planejada "${pl.titulo}" deve usar status "aguardando-gravacao"`)
      }
      if (!npcIds.has(pl.npcId)) {
        add(scope, 'roteiro-npc-invalido', `escuta planejada "${pl.titulo}" aponta para morador inexistente: ${pl.npcId}`)
      }
    }

    // Momento de virada
    const vir = sem.virada
    if (!vir || !isNonEmpty(vir.id) || !isNonEmpty(vir.titulo)) {
      add(scope, 'roteiro-virada-invalida', 'semana sem momento de virada declarado')
    } else {
      if (vir.semGlosa) viradasSemGlosa++
      if (vir.nodeId) {
        for (const lv of LEVELS) {
          const node = city.dialog[lv]?.[vir.nodeId]
          if (!node) {
            add(scope, 'roteiro-virada-invalida', `nó de virada "${vir.nodeId}" ausente em ${sem.cidade}/${lv}`)
            continue
          }
          if (vir.semGlosa && node.semGlosa !== true) {
            add(scope, 'roteiro-virada-invalida', `nó de virada "${vir.nodeId}" declara semGlosa, mas ${sem.cidade}/${lv} não tem semGlosa: true`)
          }
          if (vir.exigeProducaoPropria && !node.choices.some(c => c.ok && !c.info && !c.skill && Array.isArray(c.producoes) && c.producoes.length > 0)) {
            add(scope, 'roteiro-virada-invalida', `nó de virada "${vir.nodeId}" exige produção própria, mas ${sem.cidade}/${lv} não tem escolha alcançável com producoes`)
          }
        }
      }
    }

    // Suporte por nível A1/A2/B1 distintos
    const apoios = new Set<string>()
    const desafios = new Set<string>()
    for (const lv of LEVELS) {
      const sup = sem.suportePorNivel?.[lv]
      if (!sup || !isNonEmpty(sup.foco) || !isNonEmpty(sup.apoio) || !isNonEmpty(sup.desafio)) {
        add(scope, 'roteiro-schema', `suportePorNivel.${lv} incompleto`)
      } else {
        apoios.add(sup.apoio.trim().toLowerCase())
        desafios.add(sup.desafio.trim().toLowerCase())
      }
    }
    if (apoios.size < 3) add(scope, 'roteiro-suporte-duplicado', 'suportePorNivel.apoio precisa diferenciar A1, A2 e B1')
    if (desafios.size < 3) add(scope, 'roteiro-suporte-duplicado', 'suportePorNivel.desafio precisa diferenciar A1, A2 e B1')
  }

  for (const arco of roteiro.arcos ?? []) {
    for (const sid of arco.semanasIds ?? []) {
      if (!semanaIds.has(sid)) add(`arco:${arco.id}`, 'roteiro-referencia-invalida', `semana "${sid}" listada no arco não existe`)
    }
  }
  for (const lv of LEVELS) {
    if (!niveisSemanas.has(lv)) add('roteiro', 'roteiro-schema', `nenhuma semana cobre o nível ${lv}`)
  }

  return {
    ok: errors.length === 0,
    errors,
    stats: {
      arcos: roteiro.arcos?.length ?? 0,
      semanas: roteiro.semanas?.length ?? 0,
      cidades: cidadesUsadas.size,
      niveis: LEVELS.filter(l => niveisSemanas.has(l)),
      marcosWanderbuch: (roteiro.semanas ?? []).filter(s => Boolean(s.marcoWanderbuch?.id)).length,
      viradasSemGlosa,
      mp3ReaisReferenciados: mp3Refs.size,
      escutasPlanejadas,
    },
  }
}

export interface ProgressoRoteiroInput {
  profile?: ProfileByLang
  vocab?: VocabStore
  /** Flags gravadas por cidade (`{ freiburg: [...], strasbourg: [...] }`). */
  flagsPorCidade?: Record<string, readonly string[]>
  /** Storylets concluídos por cidade. */
  completedStoryletsPorCidade?: Record<string, readonly string[]>
  /** Itens/carimbos possuídos pelo herói (`hero.items`). */
  itensHeroi?: Record<string, number>
  /** Nível de evidência por item de currículo por idioma (vindo de `niveisPorItem`). */
  evidenciasCurriculo?: Record<string, Record<string, EvidenciaNivel> | Map<string, EvidenciaNivel>>
  cidadeAtual?: string
  langAtual?: string
  agora?: number
}

export type EstadoSemana = 'nao-iniciada' | 'em-curso' | 'consolidada'

export interface ProgressoSemana {
  semanaId: string
  numero: number
  arcoId: string
  cidade: string
  lang: string
  nivelSugerido: Level
  /** Invariante: semana nunca é trancada. */
  bloqueada: false
  estado: EstadoSemana
  carimboConquistado: boolean
  viradaConcluida: boolean
  /** Contagem exclusiva de demonstrações reais sem ajuda (nunca inclui exposição/ajuda). */
  evidenciasDemonstradas: number
  /** Contagem separada de exposição/contato/uso assistido (nunca promove domínio). */
  exposicao: number
  curriculoRecuperado: number
  curriculoTotal: number
  vocabRecuperado: number
  vocabTotal: number
  palavrasParaRetomar: VocabEntry[]
  percentualEvidencia: number
}

export interface ProgressoArco {
  arcoId: string
  ordem: number
  titulo: string
  papelSocial: string
  nivelSugerido: Level
  bloqueado: false
  estado: EstadoSemana
  carimbosConquistados: number
  totalCarimbos: number
  semanasConsolidadas: number
  totalSemanas: number
}

export interface ProgressoRoteiro {
  roteiroId: string
  carimbosConquistados: number
  totalCarimbos: number
  viradasConcluidas: number
  totalViradas: number
  arcos: ProgressoArco[]
  semanas: ProgressoSemana[]
  semanaAtualId: string
  proximaVirada: { semanaId: string; virada: MomentoVirada; cidade: string } | null
}

function nivelItem(
  mapa: Record<string, EvidenciaNivel> | Map<string, EvidenciaNivel> | undefined,
  id: string,
): EvidenciaNivel | undefined {
  if (!mapa) return undefined
  return mapa instanceof Map ? mapa.get(id) : mapa[id]
}

/**
 * Avalia o progresso real do jogador no roteiro A1→B1 a partir de evidências observáveis.
 * Nunca bloqueia semanas/arcos e separa rigorosamente demonstração autônoma de exposição assistida.
 */
export function avaliarProgressoRoteiro(roteiro: RoteiroDef, input: ProgressoRoteiroInput = {}): ProgressoRoteiro {
  const vocab = input.vocab ?? emptyVocabStore()
  const agora = input.agora ?? Date.now()
  const itensHeroi = input.itensHeroi ?? {}

  const dueByLang = new Map<string, VocabEntry[]>()
  const dueOf = (lang: string) => {
    if (!dueByLang.has(lang)) dueByLang.set(lang, dueWords(vocab, { lang, now: agora }))
    return dueByLang.get(lang)!
  }

  const semanas: ProgressoSemana[] = roteiro.semanas.map(sem => {
    const flags = new Set(input.flagsPorCidade?.[sem.cidade] ?? [])
    const completedStories = new Set(input.completedStoryletsPorCidade?.[sem.cidade] ?? [])
    const currMap = input.evidenciasCurriculo?.[sem.lang]

    let curriculoRecuperado = 0
    let curriculoExposicao = 0
    for (const cid of sem.curriculoIds) {
      const nv = nivelItem(currMap, cid)
      if (nv === 'recuperado' || nv === 'reutilizado') curriculoRecuperado++
      else if (nv === 'visto' || nv === 'entendido') curriculoExposicao++
    }

    let vocabRecuperado = 0
    let vocabExposicao = 0
    const vocabKeys = new Set<string>()
    for (const termo of sem.vocabAlvo) {
      const k = vocabKey(sem.lang, termo)
      vocabKeys.add(k)
      const entry = vocab.entries[k]
      if (!entry) continue
      if (entry.recuperacoes > 0) vocabRecuperado++
      else vocabExposicao++
    }

    const palavrasParaRetomar = dueOf(sem.lang).filter(e => vocabKeys.has(e.key))

    // Virada e carimbo só fecham com evidência real observável (flag de demonstração ou item do marco com evidência)
    const viradaFlagOk = Boolean(sem.virada.flagEvidencia && flags.has(sem.virada.flagEvidencia))
    const flagsMarcoOk = sem.marcoWanderbuch.flagsEvidencia.some(f => flags.has(f))
    const itemMarcoOk = Boolean(sem.marcoWanderbuch.itemId && (itensHeroi[sem.marcoWanderbuch.itemId] ?? 0) > 0)

    const viradaConcluida = viradaFlagOk
    const evidenciasDemonstradas = curriculoRecuperado + vocabRecuperado + (viradaConcluida ? 1 : 0) + (flagsMarcoOk && !viradaFlagOk ? 1 : 0)

    // Exposição inclui tentativas assistidas/storylets sem virada demonstrada, nunca inflando domínio
    const storiesFeitos = (sem.storyletIds ?? []).filter(id => completedStories.has(id)).length
    const profLang = input.profile ? getLangProfile(input.profile, sem.lang) : null
    const temExposicaoNarrativa = storiesFeitos > 0 || (sem.id === 'sem-01-morgenrunde' && (flags.has('arco1:aberto') || flags.has('arco1:exposicao')))
    const exposicao = curriculoExposicao + vocabExposicao + storiesFeitos + (temExposicaoNarrativa && !viradaConcluida ? 1 : 0)

    // Regra inegociável: carimbo do Wanderbuch exige evidência demonstrada real (nunca mera exposição)
    const temDemonstracaoNoIdioma = evidenciasDemonstradas > 0 || (profLang ? SKILLS.some(s => profLang[s].demonstrado > 0) : false)
    const carimboConquistado = (flagsMarcoOk || (itemMarcoOk && temDemonstracaoNoIdioma)) && (evidenciasDemonstradas > 0 || flagsMarcoOk)

    const metaTotal = Math.max(1, sem.curriculoIds.length + sem.vocabAlvo.length + 1)
    const percentualEvidencia = Math.min(100, Math.round((evidenciasDemonstradas / metaTotal) * 100))

    let estado: EstadoSemana = 'nao-iniciada'
    if (carimboConquistado || (viradaConcluida && percentualEvidencia >= 50)) {
      estado = 'consolidada'
    } else if (evidenciasDemonstradas > 0 || exposicao > 0) {
      estado = 'em-curso'
    }

    return {
      semanaId: sem.id,
      numero: sem.numero,
      arcoId: sem.arcoId,
      cidade: sem.cidade,
      lang: sem.lang,
      nivelSugerido: sem.nivelSugerido,
      bloqueada: false,
      estado,
      carimboConquistado,
      viradaConcluida,
      evidenciasDemonstradas,
      exposicao,
      curriculoRecuperado,
      curriculoTotal: sem.curriculoIds.length,
      vocabRecuperado,
      vocabTotal: sem.vocabAlvo.length,
      palavrasParaRetomar,
      percentualEvidencia,
    }
  })

  const porSemana = new Map(semanas.map(s => [s.semanaId, s]))
  const arcos: ProgressoArco[] = roteiro.arcos.map(arco => {
    const lista = arco.semanasIds.map(id => porSemana.get(id)).filter((s): s is ProgressoSemana => Boolean(s))
    const carimbosConquistados = lista.filter(s => s.carimboConquistado).length
    const semanasConsolidadas = lista.filter(s => s.estado === 'consolidada').length
    const algumaIniciada = lista.some(s => s.estado !== 'nao-iniciada')
    const estado: EstadoSemana = lista.length > 0 && semanasConsolidadas === lista.length
      ? 'consolidada'
      : algumaIniciada
        ? 'em-curso'
        : 'nao-iniciada'
    return {
      arcoId: arco.id,
      ordem: arco.ordem,
      titulo: arco.titulo,
      papelSocial: arco.papelSocial,
      nivelSugerido: arco.nivelSugerido,
      bloqueado: false,
      estado,
      carimbosConquistados,
      totalCarimbos: lista.length,
      semanasConsolidadas,
      totalSemanas: lista.length,
    }
  })

  // Seleciona a semana atual para destaque (sugestão livre, nunca trava)
  const daCidade = input.cidadeAtual
    ? semanas.filter(s => s.cidade === input.cidadeAtual)
    : input.langAtual
      ? semanas.filter(s => s.lang === input.langAtual)
      : semanas
  const pool = daCidade.length > 0 ? daCidade : semanas
  const atual =
    pool.find(s => s.estado === 'em-curso')
    ?? pool.find(s => s.estado === 'nao-iniciada')
    ?? semanas.find(s => s.estado === 'em-curso')
    ?? semanas.find(s => s.estado === 'nao-iniciada')
    ?? pool[0]
    ?? semanas[0]

  const semProximaVirada = pool.find(s => !s.viradaConcluida) ?? semanas.find(s => !s.viradaConcluida)
  const defProximaVirada = semProximaVirada ? roteiro.semanas.find(s => s.id === semProximaVirada.semanaId) : undefined

  return {
    roteiroId: roteiro.id,
    carimbosConquistados: semanas.filter(s => s.carimboConquistado).length,
    totalCarimbos: semanas.length,
    viradasConcluidas: semanas.filter(s => s.viradaConcluida).length,
    totalViradas: semanas.length,
    arcos,
    semanas,
    semanaAtualId: atual?.semanaId ?? '',
    proximaVirada: defProximaVirada
      ? { semanaId: defProximaVirada.id, virada: defProximaVirada.virada, cidade: defProximaVirada.cidade }
      : null,
  }
}

export interface RecomendarSuporteInput {
  lang: string
  cidadeAtual?: string
  nivelEscolhido?: Level
  profile?: ProfileByLang
  vocab?: VocabStore
  evidenciasCurriculo?: Record<string, EvidenciaNivel> | Map<string, EvidenciaNivel>
  interesses?: string[]
  agora?: number
}

export interface RecomendacaoSuporte {
  lang: string
  nivelSugerido: Level
  motivoNivel: string
  /** Invariante pedagógico: sugestão adaptativa nunca bloqueia nenhuma semana ou arco. */
  bloqueiaConteudo: false
  pontosAutonomos: number
  exposicaoTotal: number
  habilidadeFoco: Skill
  motivoHabilidade: string
  semanaSugeridaId: string
  ritualSugerido: RitualSemana | null
  viradaPronta: { semanaId: string; virada: MomentoVirada } | null
  palavrasParaRetomar: VocabEntry[]
  ondePraticar: Array<{ npcId: string; cidade: string; motivo: string }>
}

/**
 * Calcula recomendação adaptativa de suporte (`A1`/`A2`/`B1`), habilidade em foco, ritual e próxima virada.
 * Baseia-se estritamente em evidência demonstrada sem ajuda (`demonstrado > 0`), distinguindo-a de exposição assistida,
 * e nunca tranca nenhum conteúdo.
 */
export function recomendarSuporteRoteiro(
  roteiro: RoteiroDef,
  progresso: ProgressoRoteiro,
  input: RecomendarSuporteInput,
): RecomendacaoSuporte {
  const lang = input.lang.trim().toLowerCase()
  const vocab = input.vocab ?? emptyVocabStore()
  const agora = input.agora ?? Date.now()
  const prof = input.profile ? getLangProfile(input.profile, lang) : getLangProfile({}, lang)

  // Conta exclusivamente evidências demonstradas sem ajuda no idioma
  const pontosPerfil = SKILLS.reduce((sum, s) => sum + prof[s].demonstrado, 0)
  const exposicaoPerfil = SKILLS.reduce((sum, s) => sum + prof[s].exposicao, 0)
  const skillsDemonstradas = SKILLS.filter(s => prof[s].demonstrado >= 1).length

  let vocabRecuperadoLang = 0
  let vocabExposicaoLang = 0
  for (const e of Object.values(vocab.entries)) {
    if (e.lang !== lang) continue
    if (e.recuperacoes > 0) vocabRecuperadoLang++
    else vocabExposicaoLang++
  }

  let curriculoRecLang = 0
  let curriculoExpLang = 0
  if (input.evidenciasCurriculo) {
    const entries = input.evidenciasCurriculo instanceof Map
      ? [...input.evidenciasCurriculo.values()]
      : Object.values(input.evidenciasCurriculo)
    for (const nv of entries) {
      if (nv === 'recuperado' || nv === 'reutilizado') curriculoRecLang++
      else if (nv === 'visto' || nv === 'entendido') curriculoExpLang++
    }
  }

  const carimbosLang = progresso.semanas.filter(s => s.lang === lang && s.carimboConquistado).length
  const pontosAutonomos = Math.round((pontosPerfil + vocabRecuperadoLang * 0.5 + curriculoRecLang * 0.5) * 100) / 100
  const exposicaoTotal = Math.round((exposicaoPerfil + vocabExposicaoLang + curriculoExpLang) * 100) / 100

  let nivelSugerido: Level = 'A1'
  let motivoNivel: string
  if ((pontosAutonomos >= 16 && skillsDemonstradas >= 3) || carimbosLang >= 4) {
    nivelSugerido = 'B1'
    motivoNivel = `Você já soma ${pontosAutonomos} ponto(s) demonstrados sem ajuda neste idioma: vale testar o suporte B1, ou mudar quando quiser.`
  } else if ((pontosAutonomos >= 6 && skillsDemonstradas >= 2) || carimbosLang >= 2) {
    nivelSugerido = 'A2'
    motivoNivel = `Com ${pontosAutonomos} ponto(s) sem ajuda em ${Math.max(skillsDemonstradas, 2)} habilidade(s), o suporte A2 (glosa só ao tocar) já encaixa bem.`
  } else if (exposicaoTotal > 0 && pontosAutonomos === 0) {
    nivelSugerido = 'A1'
    motivoNivel = `Você já tem ${exposicaoTotal} contato(s) com apoio. Mantenha o suporte A1 e experimente uma cena "sem ajuda" para transformar exposição em domínio.`
  } else {
    nivelSugerido = 'A1'
    motivoNivel = 'Suporte A1 sugerido para começar leve com glosa à vista — mas você pode alternar para A2 ou B1 a qualquer momento.'
  }

  // Prioridades por habilidade usando o núcleo de pedagogia.ts
  const prio = priorities(prof, vocab, input.interesses ?? [], { lang, now: agora, reviewLimit: 5 })
  const semSugeridaDef =
    roteiro.semanas.find(s => s.id === progresso.semanaAtualId)
    ?? roteiro.semanas.find(s => s.lang === lang)
    ?? roteiro.semanas[0]

  const skillsAtivasDaSemana = new Set((semSugeridaDef?.modalidades.ativas ?? []).map(m => m.skill))
  const fraquezaPraticavel =
    prio.fraquezas.find(f => skillsAtivasDaSemana.has(f.skill))
    ?? prio.fraquezas.find(f => f.skill !== 'escuta')
    ?? prio.fraquezas[0]

  const habilidadeFoco: Skill = fraquezaPraticavel?.skill ?? 'leitura'
  const motivoHabilidade = fraquezaPraticavel?.motivo ?? 'Boa habilidade para abrir a semana na praça'

  const ritualSugerido = semSugeridaDef?.rituais[0] ?? null
  const viradaPronta = progresso.proximaVirada
    ? { semanaId: progresso.proximaVirada.semanaId, virada: progresso.proximaVirada.virada }
    : null

  const ondePraticar = (semSugeridaDef?.moradores ?? []).slice(0, 4).map((npcId, idx) => ({
    npcId,
    cidade: semSugeridaDef.cidade,
    motivo: idx === 0
      ? `Abre ou conduz "${semSugeridaDef.titulo}"`
      : `Pratica ${semSugeridaDef.curriculoIds.length} objetivo(s) e retomadas da semana`,
  }))

  return {
    lang,
    nivelSugerido,
    motivoNivel,
    bloqueiaConteudo: false,
    pontosAutonomos,
    exposicaoTotal,
    habilidadeFoco,
    motivoHabilidade,
    semanaSugeridaId: semSugeridaDef?.id ?? progresso.semanaAtualId,
    ritualSugerido,
    viradaPronta,
    palavrasParaRetomar: prio.revisoes,
    ondePraticar,
  }
}
