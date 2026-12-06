// Ações reais de profissão (regra 4, issue #4): sem DOM, áudio ou rede.
// Profissão e habilidade abrem ações concretas (avaliar, negociar, fabricar, investigar, trocar, transportar)
// que alteram estado real (preço justo, desconto, item com procedência, pista no diário, memória de NPC).
import type { DiaryKind } from './diario.ts'
import {
  applyReward, fmtMoney, jobLevel, recordItemProvenance,
  type Hero, type ProvenanceMethod, type Reward, type RpgCatalog, type RpgEvent,
} from './rpg.ts'

export type ProfessionActionKind = 'avaliar' | 'negociar' | 'fabricar' | 'investigar' | 'trocar' | 'transportar'

export interface ProfessionActionDef {
  id: string
  job: string
  requiredSkill?: string
  minJobLevel?: number
  kind: ProfessionActionKind
  title: string
  description: string
  npcIds: string[]
  cityIds?: string[]
  doneFlag: string
  fairPriceCents?: number
  discountCents?: number
  craftedItem?: {
    id: string
    source: string
    utility: string
    method: ProvenanceMethod
  }
  reward?: Reward
  diaryClue?: {
    id: string
    kind: DiaryKind
    title: string
    detail: string
    place?: string
    targetCity?: string
  }
  setFlags?: string[]
  npcNote: string
  feedback: string
}

export interface AvailableProfessionAction {
  action: ProfessionActionDef
  unlocked: boolean
  done: boolean
  reason?: string
}

export interface ProfessionActionResult {
  ok: boolean
  actionId: string
  npcId: string
  kind?: ProfessionActionKind
  alreadyDone?: boolean
  feedback: string
  fairPriceCents?: number
  discountCents?: number
  craftedItemId?: string
  diaryClue?: ProfessionActionDef['diaryClue']
  setFlags: string[]
  npcNote?: string
  events: RpgEvent[]
}

export const PROFESSION_GUIDE: Record<string, { label: string; actionsSummary: string }> = {
  viajante: {
    label: 'Viajante',
    actionsSummary: 'Mapeia rotas regionais, descobre pistas de trem (Freiburg ↔ Strasbourg) e orienta o mapa da praça.',
  },
  gastronomo: {
    label: 'Gastrônomo',
    actionsSummary: 'Investiga ingredientes artesanais, anota receitas locais no diário e monta lanches com procedência.',
  },
  mercador: {
    label: 'Mercador',
    actionsSummary: 'Avalia o preço justo de mercadorias/livros e pechincha descontos reais nas bancas.',
  },
  investigador: {
    label: 'Investigador',
    actionsSummary: 'Cruza versões entre moradores, detecta contradições e desvenda pistas ocultas no diário.',
  },
}

export const PROFESSION_ACTIONS: ProfessionActionDef[] = [
  {
    id: 'mapear-rota-trem',
    job: 'viajante',
    minJobLevel: 1,
    kind: 'transportar',
    title: 'Traçar rota regional até Strasbourg',
    description: 'Cruza horários do Hauptbahnhof e anota a conexão Freiburg ↔ Strasbourg no diário.',
    npcIds: ['weber', 'opa', 'passant', 'camille', 'theo', 'henri'],
    doneFlag: 'prof:rota-trem',
    reward: { xp: 10, jobXp: 12 },
    setFlags: ['pista:strasbourg-livro', 'pista:weber'],
    diaryClue: {
      id: 'prof:rota-trem',
      kind: 'viagem',
      title: 'Rota regional Freiburg ↔ Strasbourg',
      detail: 'A linha direta leva 80 min até Strasbourg (Place de la Cathédrale), onde Henri espera notícias na Maison Kammerzell.',
      place: 'Hauptbahnhof',
      targetCity: 'strasbourg',
    },
    npcNote: 'Compartilhou detalhes práticos da rota de trem entre Freiburg e Strasbourg.',
    feedback: 'Rota regional traçada: pista de viagem para Strasbourg gravada no Diário.',
  },
  {
    id: 'avaliar-preco-justo',
    job: 'mercador',
    minJobLevel: 1,
    kind: 'avaliar',
    title: 'Avaliar preço justo da banca',
    description: 'Analisa qualidade artesanal e revela a faixa de preço justa do mercado.',
    npcIds: ['klara', 'hanna', 'hug', 'weber', 'roux', 'camille'],
    doneFlag: 'prof:avaliar-preco',
    fairPriceCents: 240,
    reward: { xp: 10, jobXp: 12 },
    setFlags: ['pista:preco-justo'],
    diaryClue: {
      id: 'prof:preco-justo',
      kind: 'fato',
      title: 'Avaliação de preço justo (2,40 €)',
      detail: 'Na Münstermarkt e nas bancas artesanais, produtos frescos custam em torno de 1,20 € a 2,40 € — acima disso cabe negociar.',
      place: 'Münstermarkt',
    },
    npcNote: 'Percebeu seu olhar atento para qualidade e preço justo.',
    feedback: 'Preço justo revelado: 2,40 € para itens artesanais da praça (anotado no Diário).',
  },
  {
    id: 'pechinchar-desconto',
    job: 'mercador',
    requiredSkill: 'pechinchar',
    minJobLevel: 1,
    kind: 'negociar',
    title: 'Negociar desconto de mercado',
    description: 'Usa a skill Pechinchar para obter desconto imediato na banca.',
    npcIds: ['klara', 'hanna', 'hug', 'weber', 'roux', 'camille'],
    doneFlag: 'prof:pechinchar',
    discountCents: 30,
    reward: { money: 30, xp: 8, jobXp: 12 },
    setFlags: ['desconto:mercado'],
    npcNote: 'Aceitou dar 0,30 € de desconto após uma negociação educada.',
    feedback: 'Desconto aplicado: +0,30 € economizados na negociação.',
  },
  {
    id: 'investigar-ingredientes',
    job: 'gastronomo',
    requiredSkill: 'ingredientes',
    minJobLevel: 1,
    kind: 'avaliar',
    title: 'Anotar ingredientes e técnica local',
    description: 'Identifica farinha, fermentação e temperos locais, registrando pista culinária.',
    npcIds: ['hug', 'klara', 'hanna', 'roux'],
    doneFlag: 'prof:ingredientes',
    reward: { xp: 10, jobXp: 12 },
    diaryClue: {
      id: 'prof:ingredientes',
      kind: 'pista',
      title: 'Caderno de ingredientes da praça',
      detail: 'Frau Hug usa soda leve (Lauge) nas Brezeln; Klara e Hanna trazem maçãs e mel da Floresta Negra; Madame Roux assa croissants alsacianos.',
      place: 'Münsterplatz',
    },
    npcNote: 'Trocou segredos sobre ingredientes frescos e modo de preparo.',
    feedback: 'Pista culinária descoberta e anotada no Diário (+12 XP de Gastrônomo).',
  },
  {
    id: 'fabricar-lanche-artesanal',
    job: 'gastronomo',
    minJobLevel: 1,
    kind: 'fabricar',
    title: 'Montar lanche artesanal da praça',
    description: 'Combina pão local e frutas da feira em um kit de viagem com procedência.',
    npcIds: ['hug', 'klara', 'hanna', 'roux'],
    doneFlag: 'prof:lanche-artesanal',
    craftedItem: {
      id: 'lanche-artesanal',
      source: 'Montado com ingredientes locais (Gastrônomo)',
      utility: 'Restaura fôlego nas caminhadas e serve de presente para moradores.',
      method: 'fabricacao',
    },
    reward: { xp: 12, jobXp: 15 },
    npcNote: 'Ajudou a escolher os ingredientes para montar um lanche artesanal.',
    feedback: 'Item fabricado: Lanche artesanal adicionado ao inventário com procedência.',
  },
  {
    id: 'fabricar-barco-oficina',
    job: 'viajante',
    minJobLevel: 1,
    kind: 'fabricar',
    title: 'Entalhar talismã na oficina',
    description: 'Aproveita aparas de pinho na oficina para fabricar um pequeno talismã de viagem.',
    npcIds: ['opa', 'camille'],
    doneFlag: 'prof:talisma-madeira',
    craftedItem: {
      id: 'talisma-madeira',
      source: 'Entalhado na oficina artesanal',
      utility: 'Lembrança autoral que abre conversas sobre artesanato em outras cidades.',
      method: 'fabricacao',
    },
    reward: { xp: 12, jobXp: 14 },
    npcNote: 'Emprestou a bancada e aprovou o acabamento do seu talismã.',
    feedback: 'Item fabricado: Talismã de madeira adicionado ao inventário com procedência.',
  },
  {
    id: 'cruzar-versoes-moradores',
    job: 'investigador',
    requiredSkill: 'versoes',
    minJobLevel: 1,
    kind: 'investigar',
    title: 'Cruzar versões dos moradores',
    description: 'Compara relatos sobre o Bächle e a encomenda alsaciana para gerar pista no diário.',
    npcIds: ['lena', 'jonas', 'lukas', 'weber', 'henri', 'theo'],
    doneFlag: 'prof:versoes',
    reward: { xp: 12, jobXp: 14 },
    setFlags: ['pista:versoes-cruzadas'],
    diaryClue: {
      id: 'prof:versoes',
      kind: 'pista',
      title: 'Versões cruzadas na praça',
      detail: 'Jonas jura que foi o vento no Bächle; Lukas confirma a correnteza forte; Herr Weber procura um livro enviado por engano a Strasbourg.',
      place: 'Münsterplatz',
      targetCity: 'strasbourg',
    },
    npcNote: 'Deu um depoimento detalhado que ajudou a cruzar as versões.',
    feedback: 'Pista investigativa descoberta e registrada no Diário.',
  },
  {
    id: 'detectar-contradicao-encomenda',
    job: 'investigador',
    requiredSkill: 'contradicao',
    minJobLevel: 2,
    kind: 'investigar',
    title: 'Apontar contradição nos recibos',
    description: 'Usa Percepção de Contradição para confirmar o destino exato do pacote em Strasbourg.',
    npcIds: ['weber', 'lukas', 'henri'],
    doneFlag: 'prof:contradicao',
    craftedItem: {
      id: 'recibo-anotado',
      source: 'Investigação de contradição nos registros',
      utility: 'Comprova o endereço da livraria de Monsieur Henri em Strasbourg.',
      method: 'descoberta',
    },
    reward: { xp: 18, jobXp: 16 },
    setFlags: ['pista:strasbourg-livro', 'pista:weber', 'pista:recibo-henri'],
    diaryClue: {
      id: 'prof:contradicao',
      kind: 'viagem',
      title: 'Contradição resolvida: livraria em Strasbourg',
      detail: 'O recibo do frete mostra que a edição rara foi entregue na Maison Kammerzell, para Henri.',
      place: 'Maison Kammerzell',
      targetCity: 'strasbourg',
    },
    npcNote: 'Ficou impressionado com a leitura minuciosa das contradições.',
    feedback: 'Contradição resolvida: recibo anotado no inventário e pista de Strasbourg no Diário.',
  },
]

export function availableProfessionActions(
  hero: Hero,
  npcId: string,
  flags: readonly string[],
  cityId?: string,
): AvailableProfessionAction[] {
  const out: AvailableProfessionAction[] = []
  for (const action of PROFESSION_ACTIONS) {
    if (!action.npcIds.includes(npcId)) continue
    if (cityId && action.cityIds && !action.cityIds.includes(cityId)) continue
    const done = flags.includes(`${action.doneFlag}:${npcId}`) || flags.includes(action.doneFlag)
    const jobXp = hero.jobs[action.job] ?? 0
    const hasJob = hero.job === action.job || hero.jobs[action.job] !== undefined
    const lv = jobLevel(jobXp)
    const meetsLevel = lv >= (action.minJobLevel ?? 1)
    const meetsSkill = !action.requiredSkill || hero.skills.includes(action.requiredSkill)
    const unlocked = hasJob && meetsLevel && meetsSkill
    const jobLabel = PROFESSION_GUIDE[action.job]?.label ?? action.job
    let reason: string | undefined
    if (!hasJob) reason = `Requer profissão ${jobLabel}`
    else if (!meetsSkill) reason = `Requer skill de ${jobLabel} (${action.requiredSkill})`
    else if (!meetsLevel) reason = `Requer ${jobLabel} nv. ${action.minJobLevel}`
    out.push({ action, unlocked, done, reason })
  }
  return out
}

export function executeProfessionAction(
  hero: Hero,
  catalog: RpgCatalog,
  actionId: string,
  npcId: string,
  flags: string[],
  opts: { cityId?: string; now?: number } = {},
): ProfessionActionResult {
  const def = PROFESSION_ACTIONS.find(a => a.id === actionId)
  if (!def || !def.npcIds.includes(npcId)) {
    return { ok: false, actionId, npcId, feedback: 'Ação de profissão indisponível com este morador.', setFlags: [], events: [] }
  }
  const avail = availableProfessionActions(hero, npcId, flags, opts.cityId).find(a => a.action.id === actionId)
  if (!avail?.unlocked) {
    return { ok: false, actionId, npcId, kind: def.kind, feedback: avail?.reason ?? 'Profissão ou habilidade necessária ainda não destravada.', setFlags: [], events: [] }
  }
  const scopedFlag = `${def.doneFlag}:${npcId}`
  if (avail.done) {
    return {
      ok: true,
      actionId,
      npcId,
      kind: def.kind,
      alreadyDone: true,
      fairPriceCents: def.fairPriceCents,
      discountCents: def.discountCents,
      craftedItemId: def.craftedItem?.id,
      feedback: `Você já realizou "${def.title}" aqui.${def.fairPriceCents ? ` Preço justo de referência: ${fmtMoney(def.fairPriceCents)}.` : ''}`,
      setFlags: [],
      events: [],
    }
  }

  const events: RpgEvent[] = []
  const setFlags: string[] = [scopedFlag, def.doneFlag, ...(def.setFlags ?? [])]
  for (const f of setFlags) if (!flags.includes(f)) flags.push(f)

  const cityId = opts.cityId ?? hero.city
  const now = opts.now ?? 0

  if (def.reward) {
    const prevJob = hero.job
    if (hero.jobs[def.job] !== undefined) hero.job = def.job
    events.push(...applyReward(hero, def.reward, catalog))
    hero.job = prevJob
  }

  if (def.craftedItem) {
    events.push(...applyReward(hero, {
      item: def.craftedItem.id,
      provenance: {
        source: def.craftedItem.source,
        cityId,
        npcId,
        method: def.craftedItem.method,
        utility: def.craftedItem.utility,
        obtainedAt: now,
      },
    }, catalog))
    recordItemProvenance(hero, {
      itemId: def.craftedItem.id,
      source: def.craftedItem.source,
      cityId,
      npcId,
      method: def.craftedItem.method,
      utility: def.craftedItem.utility,
      obtainedAt: now,
    })
  }

  return {
    ok: true,
    actionId,
    npcId,
    kind: def.kind,
    feedback: def.feedback,
    fairPriceCents: def.fairPriceCents,
    discountCents: def.discountCents,
    craftedItemId: def.craftedItem?.id,
    diaryClue: def.diaryClue,
    setFlags,
    npcNote: def.npcNote,
    events,
  }
}
