// Roteiro de Aprendizado A1→A2→B1 (Proposta C, #1073): motor puro, zero DOM/rede.
// Conceito: "Três papéis, uma palavra" — cada semana o jogador vive o mesmo repertório
// como Hóspede (pede e entende), Colega (faz junto) e Anfitrião (ensina outro morador).
// A inversão de papel É a repetição espaçada: a palavra volta em outra boca, com outra
// intenção (`rev:`), e só vira carimbo do Wanderbuch com evidência real, sem ajuda.
// Regras inegociáveis (docs/pedagogia.md): CEFR nunca tranca; escuta exige .mp3 real;
// digitação ≠ fala; ajuda ≠ domínio; recompensa só por evidência.
import { LEVELS, type CityContent, type Level } from './types.ts'
import { MODALIDADES, SKILLS, type Modalidade, type ProfileByLang, type Skill } from './pedagogia.ts'
import type { VocabStore } from './vocab.ts'

export const ROTEIRO_SCHEMA = 1 as const
export type PapelSemana = 'hospede' | 'colega' | 'anfitriao'
export const PAPEIS: PapelSemana[] = ['hospede', 'colega', 'anfitriao']

export interface EtapaRoteiro {
  id: string
  titulo: string
  modalidade: Modalidade
  skill: Skill
  /** Flag gravada quando a etapa é concluída no mundo (evidência narrativa, não crédito). */
  flag: string
  /** Nós de diálogo que realizam a etapa (devem existir na cidade, se declarados). */
  nos?: string[]
  /** Clipes .mp3 (nomes de arquivo) exigidos quando a modalidade é escuta. */
  clipes?: string[]
  /** Escuta futura ainda sem gravação: a etapa roda em leitura até o .mp3 existir. */
  escutaPlanejada?: boolean
  /** Momento de virada: produção autônoma, sem glosa (erro reformula, nunca trava). */
  virada?: boolean
  /** Proibido pelo contrato: ajuda/clique assistido nunca concede domínio. */
  creditoComAjuda?: boolean
  /** Palavras antigas que voltam nesta etapa (`rev:<chave>` sem o prefixo). */
  rev?: string[]
  curriculo?: string[]
}

export interface SemanaRoteiro {
  id: string
  titulo: string
  nivel: Level
  cidade: string
  lang: string
  papel: PapelSemana
  ritual: string
  ondePraticar: string
  moradores: string[]
  vocabulario: string[]
  estruturas: string[]
  /** Flag do carimbo do Wanderbuch desta semana (só com as etapas demonstradas). */
  carimbo: string
  etapas: EtapaRoteiro[]
  /** Invariante: nenhuma semana é bloqueada por CEFR. */
  bloqueadaPorNivel: false
}

export interface ArcoRoteiro { id: string; titulo: string; nivel: Level; semanas: SemanaRoteiro[] }
export interface Roteiro { v: typeof ROTEIRO_SCHEMA; id: string; titulo: string; arcos: ArcoRoteiro[] }

export interface OpcoesValidarRoteiro {
  cities?: CityContent[]
  curriculoIds?: ReadonlySet<string>
  /** Arquivos .mp3 reais em disco (nomes). Sem isto, escuta declarada é erro. */
  audioFiles?: ReadonlySet<string> | readonly string[]
}

const txt = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0

/** Validador determinístico do roteiro JSON contra mundo, currículo e regras inegociáveis. */
export function validarRoteiro(raw: unknown, opts: OpcoesValidarRoteiro = {}): { ok: boolean; erros: string[] } {
  const erros: string[] = []
  const r = raw as Partial<Roteiro> | null
  if (!r || typeof r !== 'object') return { ok: false, erros: ['roteiro ausente ou não é objeto'] }
  if (r.v !== ROTEIRO_SCHEMA) erros.push(`versão inválida: ${String(r.v)} (esperado ${ROTEIRO_SCHEMA})`)
  if (!txt(r.id)) erros.push('id ausente')
  if (!txt(r.titulo)) erros.push('titulo ausente')
  if (!Array.isArray(r.arcos) || r.arcos.length === 0) { erros.push('arcos vazios'); return { ok: false, erros } }

  const audio = new Set(opts.audioFiles ?? [])
  const porCidade = new Map((opts.cities ?? []).map(c => [c.id, c]))
  const niveisVistos = new Set<Level>()
  const idsSemana = new Set<string>()
  const idsEtapa = new Set<string>()

  for (const arco of r.arcos) {
    if (!txt(arco.id) || !txt(arco.titulo)) erros.push(`arco sem id/titulo: ${String(arco.id)}`)
    if (!LEVELS.includes(arco.nivel)) erros.push(`arco ${arco.id}: nível inválido ${String(arco.nivel)}`)
    else niveisVistos.add(arco.nivel)
    if (!Array.isArray(arco.semanas) || arco.semanas.length === 0) { erros.push(`arco ${arco.id}: sem semanas`); continue }
    for (const s of arco.semanas) {
      const onde = `semana ${s.id ?? '?'}`
      if (!txt(s.id) || idsSemana.has(s.id)) erros.push(`${onde}: id ausente ou duplicado`)
      idsSemana.add(s.id)
      if (s.bloqueadaPorNivel !== false) erros.push(`${onde}: bloqueadaPorNivel deve ser false (CEFR nunca tranca)`)
      if (s.nivel !== arco.nivel) erros.push(`${onde}: nível ${s.nivel} difere do arco ${arco.nivel}`)
      if (!PAPEIS.includes(s.papel)) erros.push(`${onde}: papel inválido ${String(s.papel)}`)
      if (!txt(s.ritual)) erros.push(`${onde}: ritual ausente`)
      if (!txt(s.carimbo)) erros.push(`${onde}: carimbo do Wanderbuch ausente`)
      if (!Array.isArray(s.etapas) || s.etapas.length === 0) { erros.push(`${onde}: sem etapas`); continue }
      const city = porCidade.get(s.cidade)
      if (opts.cities && !city) erros.push(`${onde}: cidade desconhecida ${s.cidade}`)
      for (const e of s.etapas) {
        const eo = `${onde}/etapa ${e.id ?? '?'}`
        if (!txt(e.id) || idsEtapa.has(e.id)) erros.push(`${eo}: id ausente ou duplicado`)
        idsEtapa.add(e.id)
        if (!txt(e.flag)) erros.push(`${eo}: flag ausente`)
        if (!MODALIDADES.includes(e.modalidade)) erros.push(`${eo}: modalidade inválida ${String(e.modalidade)}`)
        if (!SKILLS.includes(e.skill)) erros.push(`${eo}: skill inválida ${String(e.skill)}`)
        if (e.creditoComAjuda === true) erros.push(`${eo}: creditoComAjuda proibido (ajuda ≠ domínio)`)
        if (e.modalidade === 'escrita-curta' && e.skill === 'fala') erros.push(`${eo}: escrita-curta não pode creditar fala (digitação ≠ fala)`)
        if (e.modalidade === 'fala-livre' && e.skill === 'escrita') erros.push(`${eo}: fala-livre não pode creditar escrita`)
        if (e.modalidade === 'escuta-identificar') {
          if (!e.clipes?.length) erros.push(`${eo}: escuta-identificar sem clipes .mp3 declarados`)
          else for (const c of e.clipes) if (!audio.has(c)) erros.push(`${eo}: clipe sem .mp3 real em disco: ${c}`)
          if (e.skill !== 'escuta') erros.push(`${eo}: escuta-identificar deve creditar a skill escuta`)
        }
        if (e.escutaPlanejada && e.modalidade === 'escuta-identificar') {
          erros.push(`${eo}: escuta planejada (sem gravação) não pode declarar escuta-identificar`)
        }
        if (e.virada && e.modalidade === 'escuta-identificar') erros.push(`${eo}: virada exige produção do jogador, não identificação por escuta`)
        if (city) for (const no of e.nos ?? []) {
          if (!LEVELS.some(n => city.dialog[n]?.[no])) erros.push(`${eo}: nó inexistente em ${s.cidade}: ${no}`)
        }
        if (opts.curriculoIds) for (const id of e.curriculo ?? []) {
          if (!opts.curriculoIds.has(id)) erros.push(`${eo}: item de currículo desconhecido: ${id}`)
        }
      }
    }
  }
  for (const n of LEVELS) if (!niveisVistos.has(n)) erros.push(`roteiro sem arco ${n} (a jornada é A1→A2→B1)`)
  return { ok: erros.length === 0, erros }
}

export interface EntradaProgressoRoteiro {
  flags: readonly string[]
  profile?: ProfileByLang
  vocab?: VocabStore
}

export interface ProgressoSemana {
  semana: SemanaRoteiro
  etapasFeitas: number
  etapasTotal: number
  carimbada: boolean
  viradaFeita: boolean
  estado: 'nao-comecou' | 'em-curso' | 'carimbada'
  bloqueada: false
}

export interface ProgressoRoteiro {
  semanas: ProgressoSemana[]
  carimbos: number
  carimbosTotal: number
  /** Primeira semana ainda não carimbada (sugestão, nunca trava as outras). */
  atual: ProgressoSemana | null
}

/** Progresso no roteiro só a partir de flags/carimbos reais do mundo; nada é inferido de XP ou cliques. */
export function avaliarProgressoRoteiro(roteiro: Roteiro, entrada: EntradaProgressoRoteiro): ProgressoRoteiro {
  const flags = new Set(entrada.flags)
  const semanas: ProgressoSemana[] = roteiro.arcos.flatMap(a => a.semanas).map(semana => {
    const feitas = semana.etapas.filter(e => flags.has(e.flag))
    const carimbada = flags.has(semana.carimbo) || (semana.etapas.length > 0 && feitas.length === semana.etapas.length)
    return {
      semana,
      etapasFeitas: feitas.length,
      etapasTotal: semana.etapas.length,
      carimbada,
      viradaFeita: semana.etapas.some(e => e.virada && flags.has(e.flag)),
      estado: carimbada ? 'carimbada' as const : feitas.length > 0 ? 'em-curso' as const : 'nao-comecou' as const,
      bloqueada: false as const,
    }
  })
  return {
    semanas,
    carimbos: semanas.filter(s => s.carimbada).length,
    carimbosTotal: semanas.length,
    atual: semanas.find(s => !s.carimbada) ?? null,
  }
}

export interface RecomendacaoRoteiro {
  nivelSuporte: Level
  focoSkill: Skill
  semanaSugerida: string | null
  ritual: string | null
  ondePraticar: string | null
  viradaPronta: boolean
  motivo: string
  bloqueada: false
}

/**
 * Suporte adaptativo a partir de evidência real: só `demonstrado` (sem ajuda) sobe o
 * suporte; `exposicao` sozinha mantém o apoio. Recomenda, nunca tranca semana alguma.
 */
export function recomendarSuporte(roteiro: Roteiro, entrada: EntradaProgressoRoteiro & { lang?: string }): RecomendacaoRoteiro {
  const lang = entrada.lang ?? roteiro.arcos[0]?.semanas[0]?.lang ?? 'de'
  const perfil = entrada.profile?.[lang]
  const demonstradoTotal = perfil ? SKILLS.reduce((s, k) => s + (perfil[k]?.demonstrado ?? 0), 0) : 0
  const nivelSuporte: Level = demonstradoTotal >= 12 ? 'B1' : demonstradoTotal >= 4 ? 'A2' : 'A1'
  const focoSkill: Skill = perfil
    ? [...SKILLS].sort((a, b) => {
        const ra = (perfil[a]?.demonstrado ?? 0) - (perfil[a]?.exposicao ?? 0) * 0.25
        const rb = (perfil[b]?.demonstrado ?? 0) - (perfil[b]?.exposicao ?? 0) * 0.25
        return ra - rb || SKILLS.indexOf(a) - SKILLS.indexOf(b)
      })[0]
    : 'leitura'
  const prog = avaliarProgressoRoteiro(roteiro, entrada)
  const semanaFoco = prog.semanas.find(s => !s.carimbada && s.semana.etapas.some(e => e.skill === focoSkill)) ?? prog.atual
  const flags = new Set(entrada.flags)
  const viradaPronta = Boolean(semanaFoco?.semana.etapas.some((e, i, arr) =>
    e.virada && !flags.has(e.flag) && arr.slice(0, i).every(x => flags.has(x.flag))))
  const motivo = !perfil || demonstradoTotal === 0
    ? 'Ainda sem produção demonstrada sem ajuda: apoio máximo, sem trancar nada.'
    : viradaPronta
      ? `Você já demonstrou o caminho até aqui: a virada desta semana está pronta para tentar sem glosa.`
      : `Evidência demonstrada sustenta suporte ${nivelSuporte}; ${focoSkill} é a habilidade com menos demonstração.`
  return {
    nivelSuporte, focoSkill,
    semanaSugerida: semanaFoco?.semana.id ?? null,
    ritual: semanaFoco?.semana.ritual ?? null,
    ondePraticar: semanaFoco?.semana.ondePraticar ?? null,
    viradaPronta, motivo, bloqueada: false,
  }
}
