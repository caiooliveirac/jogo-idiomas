// Ações concretas de profissão (100% puro: zero DOM, three.js, áudio ou rede).
// Regras 4 e 7: profissões e skills abrem ações reais (avaliar, negociar, investigar, fabricar)
// com efeitos persistentes no mundo e procedência autobiográfica — jamais trancando quem não tem a profissão.
import {
  addItem,
  applyReward,
  fmtMoney,
  type Hero,
  type ItemProvenance,
  type Reward,
  type RpgCatalog,
  type RpgEvent,
} from './rpg.ts'
import {
  emptyNpcMemory,
  hasFlag,
  type NpcMemory,
  type StoryletConsequence,
} from './storylets.ts'

export type ProfessionActionKind = 'avaliar' | 'negociar' | 'investigar' | 'fabricar'

export interface ProfessionOfferSpec {
  /** Preço pedido inicialmente pelo comerciante, em centavos. */
  askingPrice: number
  /** Preço justo de mercado de referência, em centavos. */
  fairPrice: number
  /** Desconto real aplicado em `npcMemory[npcId].priceDelta` (valor negativo, ex.: -60). */
  discountCents?: number
  /** Flag opcional que amplia o desconto (ex.: após `avaliar` o preço justo). */
  bonusIfFlag?: string
  /** Desconto adicional em centavos quando `bonusIfFlag` está ativa (valor negativo, ex.: -20). */
  bonusDiscountCents?: number
  /** Marca se o item é raro ou edição/lote especial. */
  rare?: boolean
  /** Item principal envolvido na oferta. */
  itemId?: string
}

export interface ProfessionInvestigationSpec {
  /** Pistas ou flags relacionadas que o investigador cruza (basta o contexto ativo). */
  clueFlags: string[]
  /** Pista verificada gravada em `npcMemory[npcId].clues` e nas `flags` (`pista:...`). */
  verifiedClue: string
  /** Flag de acesso a nova fala/ramificação do morador. */
  unlockFlag: string
  /** Síntese factual do cruzamento encontrado. */
  finding: string
}

export interface CraftInputGroup {
  /** Rótulo legível do ingrediente/material (ex.: "pão da padaria"). */
  label: string
  /** Qualquer um destes itemIds satisfaz o requisito (múltiplas rotas, sem grind). */
  anyOf: string[]
  /** Quantidade necessária (padrão 1). */
  qty?: number
}

export interface ProfessionCraftSpec {
  /** Grupos de materiais/ingredientes consumidos (vazio quando a oficina fornece o material). */
  inputGroups?: CraftInputGroup[]
  /** Item útil produzido. */
  outputItem: string
  /** Quantidade produzida (padrão 1). */
  outputQty?: number
  /** Procedência autobiográfica gravada no item produzido. */
  provenance: ItemProvenance
}

export interface ProfessionActionDef {
  id: string
  kind: ProfessionActionKind
  /** NPCs onde esta ação pode ser usada (`'*'` aplica-se a qualquer NPC da cidade). */
  npcIds: string[]
  city: string
  title: string
  summary: string
  /** Profissões que habilitam esta ação. */
  jobs: string[]
  /** Skills que habilitam esta ação (mesmo que o herói tenha trocado de profissão depois). */
  skills: string[]
  /** Flags opcionais exigidas no estado da cidade (suporta negação `!flag`). */
  ifFlags?: string[]
  /** Flags que indicam que a ação já foi concluída/aplicada. */
  notFlags?: string[]
  /** Explicação da rota alternativa livre (garante que nunca tranca o jogador). */
  nonBlockingNote: string
  /** Reação concreta do morador ao executar a ação. */
  npcReaction: string
  /** Flag(s) gravadas ao executar a ação. */
  setFlags?: string[]
  unsetFlags?: string[]
  /** Tag(s) lembradas em `npcMemory[npcId].tags`. */
  rememberTags?: string[]
  /** Delta de afinidade aplicado ao NPC. */
  affinityDelta?: number
  /** XP de profissão concedido pela ação. */
  jobXp?: number
  /** Recompensa adicional opcional (ex.: item com procedência na investigação). */
  extraReward?: Reward
  offer?: ProfessionOfferSpec
  investigation?: ProfessionInvestigationSpec
  craft?: ProfessionCraftSpec
}

export interface ProfessionCatalog {
  actions: ProfessionActionDef[]
}

export interface AvailableProfessionAction {
  action: ProfessionActionDef
  /** Verdadeiro se o herói tem profissão/skill e materiais necessários agora. */
  unlocked: boolean
  /** Motivo legível quando indisponível (sem bloquear a conversa normal do NPC). */
  lockedReason?: string
  /** Sempre true: ações de profissão são rotas enriquecedoras opcionais. */
  optional: true
}

export interface ProfessionActionContext {
  hero: Hero
  npcId: string
  cityId?: string
  flags: string[]
  npcMemory: Record<string, NpcMemory>
  catalog?: ProfessionCatalog
  rpg?: RpgCatalog
  /** Se verdadeiro (padrão), aplica efeitos diretamente sobre hero, flags e npcMemory. */
  apply?: boolean
}

export interface AppraisalResult {
  askingPrice: number
  fairPrice: number
  marginCents: number
  hasMargin: boolean
  rare: boolean
  verdict: string
}

export interface ProfessionActionResult {
  ok: boolean
  actionId: string
  kind: ProfessionActionKind
  npcId: string
  reason?: string
  /** Efeitos declarativos compatíveis com `StoryletConsequence`. */
  consequences: StoryletConsequence
  /** Recompensa RPG declarada/aplicada. */
  reward?: Reward
  /** Entradas de procedência criadas para o inventário autobiográfico. */
  provenance?: Array<{ itemId: string; entry: ItemProvenance }>
  appraisal?: AppraisalResult
  effectivePrice?: number
  verifiedClue?: { clue: string; unlockFlag: string; finding: string; matchedFlags: string[] }
  crafted?: { itemId: string; qty: number; consumed: Record<string, number> }
  npcReaction: string
  events: RpgEvent[]
}

const EMPTY_RPG: RpgCatalog = {
  jobs: [
    { id: 'viajante', name: 'Reisende', pt: 'Viajante' },
    { id: 'gastronomo', name: 'Gastronom', pt: 'Gastrônomo' },
    { id: 'mercador', name: 'Händler', pt: 'Mercador' },
    { id: 'investigador', name: 'Ermittler', pt: 'Investigador' },
  ],
  skills: [],
  items: [],
}

/** Catálogo declarativo padrão de ações concretas de profissão em Freiburg. */
export const DEFAULT_PROFESSION_CATALOG: ProfessionCatalog = {
  actions: [
    {
      id: 'lukas-avaliar-mel',
      kind: 'avaliar',
      npcIds: ['lukas'],
      city: 'freiburg',
      title: 'Avaliar o preço do Waldhonig',
      summary: 'Compara o lote de mel silvestre do Kornhaus com a referência da praça e revela margem real.',
      jobs: ['mercador'],
      skills: ['avaliar'],
      notFlags: ['lukas:avaliou'],
      nonBlockingNote: 'Qualquer jogador pode conversar e comprar ou levar amostra grátis com Lukas sem ser Mercador.',
      npcReaction: 'Lukas reconhece seu olhar atento e admite que o lote silvestre tem margem para negociar.',
      setFlags: ['lukas:avaliou'],
      rememberTags: ['avaliou'],
      affinityDelta: 1,
      jobXp: 15,
      offer: {
        askingPrice: 320,
        fairPrice: 260,
        rare: true,
        itemId: 'mel-floresta',
      },
    },
    {
      id: 'lukas-negociar-mel',
      kind: 'negociar',
      npcIds: ['lukas'],
      city: 'freiburg',
      title: 'Negociar preço no Kornhaus',
      summary: 'Aplica desconto persistente em centavos na banca do Lukas (ainda maior se já tiver avaliado o lote).',
      jobs: ['mercador'],
      skills: ['pechinchar'],
      notFlags: ['lukas:desconto'],
      nonBlockingNote: 'Também é possível conseguir desconto sendo cortês em alemão ou aceitar a amostra livre sem pagar.',
      npcReaction: 'Lukas sorri, anota seu nome no caderno do Kornhaus e reduz o preço real do Waldhonig.',
      setFlags: ['lukas:desconto'],
      unsetFlags: ['lukas:cheio'],
      rememberTags: ['negociou'],
      affinityDelta: 2,
      jobXp: 15,
      offer: {
        askingPrice: 320,
        fairPrice: 260,
        discountCents: -60,
        bonusIfFlag: 'lukas:avaliou',
        bonusDiscountCents: -20,
        itemId: 'mel-floresta',
      },
    },
    {
      id: 'hanna-negociar-feira',
      kind: 'negociar',
      npcIds: ['hanna'],
      city: 'freiburg',
      title: 'Pechinchar na barraca da Hanna',
      summary: 'Negocia diretamente na barraca da Münsterplatz e reduz o preço real do Schwarzwaldhonig em 0,50 €.',
      jobs: ['mercador'],
      skills: ['pechinchar'],
      notFlags: ['hanna:desconto'],
      nonBlockingNote: 'Cumprimentar Hanna com gentileza em alemão também conquista o mesmo desconto sem profissão.',
      npcReaction: 'Hanna ri do bom humor, abaixa o preço de 2,50 € para 2,00 € e guarda seu desconto de freguês.',
      setFlags: ['hanna:desconto'],
      unsetFlags: ['hanna:cheio'],
      rememberTags: ['negociou'],
      affinityDelta: 1,
      jobXp: 10,
      offer: {
        askingPrice: 250,
        fairPrice: 200,
        discountCents: -50,
        itemId: 'honig',
      },
    },
    {
      id: 'jonas-investigar-versoes',
      kind: 'investigar',
      npcIds: ['jonas'],
      city: 'freiburg',
      title: 'Cruzar versões de Lena e Jonas',
      summary: 'Compara o relato da Lena com o barco azul do Jonas e verifica a pista real do vento no Bächle.',
      jobs: ['investigador'],
      skills: ['versoes', 'contradicao'],
      notFlags: ['jonas:contradicao-resolvida'],
      nonBlockingNote: 'Ouvir o Jonas com calma em alemão também libera a pista do vento sem ser Investigador.',
      npcReaction: 'Jonas fica aliviado ao ver você comparar os detalhes e destrava sua confiança na praça.',
      setFlags: ['jonas:contradicao-resolvida'],
      rememberTags: ['investigou'],
      affinityDelta: 2,
      jobXp: 15,
      investigation: {
        clueFlags: ['pista:jonas', 'devolvido', 'pista:vento_baechle'],
        verifiedClue: 'pista:vento-confirmado',
        unlockFlag: 'jonas:contradicao-resolvida',
        finding: 'O barco do Jonas é azul e estava preso na margem; foi uma rajada de vento que soltou o barco vermelho da Lena.',
      },
    },
    {
      id: 'weber-investigar-livro',
      kind: 'investigar',
      npcIds: ['weber'],
      city: 'freiburg',
      title: 'Cruzar pistas sobre a crônica da Alsácia',
      summary: 'Conecta as referências do Kaufhaus e do acervo do Herr Weber para confirmar o contato de Henri em Strasbourg.',
      jobs: ['investigador'],
      skills: ['versoes', 'contradicao'],
      notFlags: ['weber:pista-verificada'],
      nonBlockingNote: 'Conversar normalmente com Herr Weber já entrega a carta e a pista para Strasbourg sem profissão.',
      npcReaction: 'Herr Weber confirma a procedência do volume e acrescenta uma anotação direta para Henri na Maison Kammerzell.',
      setFlags: ['weber:pista-verificada', 'weber:detalhes'],
      rememberTags: ['investigador'],
      affinityDelta: 2,
      jobXp: 15,
      extraReward: {
        item: 'carta-weber',
        provenance: {
          city: 'freiburg',
          npc: 'weber',
          story: 'Investigação bibliográfica na Buchhandlung Weber sobre a crônica da Alsácia',
          note: 'Anotação verificada abre conversa direta com Henri em Strasbourg.',
        },
      },
      investigation: {
        clueFlags: ['pista:klara-weber', 'pista:strasbourg-livro', 'pista:weber-strasbourg'],
        verifiedClue: 'pista:strasbourg-livro',
        unlockFlag: 'weber:pista-verificada',
        finding: 'A edição rara sobre a ponte do Reno saiu dos arquivos de Freiburg e está reservada com Henri na Maison Kammerzell em Strasbourg.',
      },
    },
    {
      id: 'opa-fabricar-vela',
      kind: 'fabricar',
      npcIds: ['opa'],
      city: 'freiburg',
      title: 'Fabricar vela reserva na bancada do Opa',
      summary: 'Monta uma vela reserva artesanal de madeira usando as ferramentas e sobras de pinho da oficina.',
      jobs: ['gastronomo', 'viajante'],
      skills: ['ingredientes', 'receita'],
      notFlags: ['opa:fabricou'],
      nonBlockingNote: 'Qualquer jogador pode encomendar a vela reserva em alemão com o Opa sem precisar de profissão.',
      npcReaction: 'Opa Schreiner aprova o acabamento da peça e entrega a vela reserva pronta para o Bächle.',
      setFlags: ['opa:fabricou', 'opa:receita'],
      rememberTags: ['artesao'],
      affinityDelta: 2,
      jobXp: 15,
      craft: {
        inputGroups: [],
        outputItem: 'vela-madeira',
        outputQty: 1,
        provenance: {
          city: 'freiburg',
          npc: 'opa',
          story: 'Fabricada na bancada da oficina do Opa Schreiner atrás do Münster',
          note: 'Vela reserva de pinho fabricada na oficina; é uma lembrança de ofício.',
        },
      },
    },
    {
      id: 'gastronomo-fabricar-pao-mel',
      kind: 'fabricar',
      npcIds: ['hug', 'hanna', 'lukas', 'opa'],
      city: 'freiburg',
      title: 'Fabricar Honigbrot (pão temperado com mel)',
      summary: 'Combina um pão da padaria com mel da Floresta Negra em um lanche artesanal com procedência.',
      jobs: ['gastronomo', 'viajante'],
      skills: ['ingredientes', 'receita'],
      nonBlockingNote: 'Receita opcional de ofício; nenhum diálogo ou viagem exige Honigbrot.',
      npcReaction: 'O aroma do pão quente com mel da Floresta Negra chama atenção pela praça.',
      setFlags: ['receita:pao-mel'],
      rememberTags: ['cozinhou'],
      affinityDelta: 1,
      jobXp: 15,
      craft: {
        inputGroups: [
          { label: 'pão da padaria (Brezel ou Laugenstange)', anyOf: ['brezel', 'laugenstange'], qty: 1 },
          { label: 'mel da região (Schwarzwaldhonig ou Waldhonig)', anyOf: ['honig', 'mel-floresta'], qty: 1 },
        ],
        outputItem: 'pao-mel',
        outputQty: 1,
        provenance: {
          city: 'freiburg',
          story: 'Receita artesanal preparada na Münsterplatz com pão local e mel da Floresta Negra',
          note: 'Produzido sem grind combinando ingredientes obtidos livremente na praça.',
        },
      },
    },
  ],
}

function hasJobOrSkill(hero: Hero, action: ProfessionActionDef): boolean {
  if (action.jobs.includes(hero.job)) return true
  return action.skills.some(skill => hero.skills.includes(skill))
}

function resolveCraftInputs(
  hero: Hero,
  groups: readonly CraftInputGroup[] | undefined,
): { ok: true; chosen: Record<string, number> } | { ok: false; missing: string[] } {
  const chosen: Record<string, number> = {}
  const missing: string[] = []
  for (const group of groups ?? []) {
    const need = group.qty ?? 1
    const match = group.anyOf.find(id => (hero.items[id] ?? 0) - (chosen[id] ?? 0) >= need)
    if (!match) missing.push(group.label)
    else chosen[match] = (chosen[match] ?? 0) + need
  }
  if (missing.length > 0) return { ok: false, missing }
  return { ok: true, chosen }
}

function ensureFlag(flags: string[], f: string) {
  if (f && !flags.includes(f)) flags.push(f)
}

function normalizeClueFlag(clue: string): string {
  return clue.startsWith('pista:') ? clue : `pista:${clue}`
}

/**
 * Lista ações concretas de profissão disponíveis junto a `npcId`.
 * Nunca bloqueia o fluxo normal do NPC (`optional: true` sempre).
 */
export function availableProfessionActions(
  hero: Hero,
  npcId: string,
  flags: readonly string[] = [],
  catalog: ProfessionCatalog = DEFAULT_PROFESSION_CATALOG,
): AvailableProfessionAction[] {
  const out: AvailableProfessionAction[] = []
  for (const action of catalog.actions) {
    if (action.city !== hero.city) continue
    if (!action.npcIds.includes('*') && !action.npcIds.includes(npcId)) continue
    if (action.notFlags?.some(f => flags.includes(f))) continue
    if (action.ifFlags?.some(f => !hasFlag(flags, f))) continue

    const jobOk = hasJobOrSkill(hero, action)
    if (!jobOk) {
      out.push({
        action,
        unlocked: false,
        lockedReason: `Requer profissão (${action.jobs.join(' / ')}) ou skill (${action.skills.join(' / ')}). ${action.nonBlockingNote}`,
        optional: true,
      })
      continue
    }

    if (action.investigation && !action.investigation.clueFlags.some(f => flags.includes(f))) {
      out.push({ action, unlocked: false, optional: true, lockedReason: 'Converse com os moradores primeiro para obter uma pista a cruzar.' })
      continue
    }
    if (action.kind === 'fabricar' && action.craft?.inputGroups?.length) {
      const check = resolveCraftInputs(hero, action.craft.inputGroups)
      if (!check.ok) {
        out.push({
          action,
          unlocked: false,
          lockedReason: `Faltam materiais: ${check.missing.join('; ')}. ${action.nonBlockingNote}`,
          optional: true,
        })
        continue
      }
    }

    out.push({ action, unlocked: true, optional: true })
  }
  return out
}

/**
 * Executa uma ação concreta de profissão (`avaliar`, `negociar`, `investigar` ou `fabricar`),
 * retornando consequências declarativas, procedência autobiográfica e aplicando efeitos reais no estado.
 */
export function executeProfessionAction(actionId: string, ctx: ProfessionActionContext): ProfessionActionResult {
  const catalog = ctx.catalog ?? DEFAULT_PROFESSION_CATALOG
  const action = catalog.actions.find(a => a.id === actionId)
  if (!action) {
    return {
      ok: false,
      actionId,
      kind: 'avaliar',
      npcId: ctx.npcId,
      reason: `Ação de profissão desconhecida: ${actionId}`,
      consequences: {},
      npcReaction: '',
      events: [],
    }
  }

  if (action.city !== (ctx.cityId ?? ctx.hero.city) || (!action.npcIds.includes('*') && !action.npcIds.includes(ctx.npcId))) {
    return {
      ok: false,
      actionId,
      kind: action.kind,
      npcId: ctx.npcId,
      reason: `A ação "${action.title}" não se aplica ao morador ${ctx.npcId}.`,
      consequences: {},
      npcReaction: '',
      events: [],
    }
  }

  if (action.notFlags?.some(f => ctx.flags.includes(f))) {
    return {
      ok: false,
      actionId,
      kind: action.kind,
      npcId: ctx.npcId,
      reason: `A ação "${action.title}" já foi realizada.`,
      consequences: {},
      npcReaction: '',
      events: [],
    }
  }

  if (action.ifFlags?.some(f => !hasFlag(ctx.flags, f)) || (action.investigation && !action.investigation.clueFlags.some(f => ctx.flags.includes(f)))) {
    return {
      ok: false,
      actionId,
      kind: action.kind,
      npcId: ctx.npcId,
      reason: `Contexto ainda não disponível para "${action.title}".`,
      consequences: {},
      npcReaction: '',
      events: [],
    }
  }

  if (!hasJobOrSkill(ctx.hero, action)) {
    return {
      ok: false,
      actionId,
      kind: action.kind,
      npcId: ctx.npcId,
      reason: `Requer profissão (${action.jobs.join(' / ')}) ou skill (${action.skills.join(' / ')}).`,
      consequences: {},
      npcReaction: '',
      events: [],
    }
  }

  const shouldApply = ctx.apply !== false
  const rpgCat = ctx.rpg ?? EMPTY_RPG
  const setFlags = [...(action.setFlags ?? [])]
  const rememberTags = [...(action.rememberTags ?? [])]
  const clues: string[] = []
  const provenanceEntries: Array<{ itemId: string; entry: ItemProvenance }> = []
  const events: RpgEvent[] = []

  let priceDelta: number | undefined
  let appraisal: AppraisalResult | undefined
  let effectivePrice: number | undefined
  let verifiedClue: ProfessionActionResult['verifiedClue']
  let crafted: ProfessionActionResult['crafted']
  let reward: Reward | undefined = action.jobXp ? { jobXp: action.jobXp } : undefined

  if (action.kind === 'avaliar' && action.offer) {
    const { askingPrice, fairPrice, rare = false } = action.offer
    const marginCents = askingPrice - fairPrice
    const hasMargin = marginCents > 0
    const verdict = hasMargin
      ? `Preço justo estimado em ${fmtMoney(fairPrice)} (margem de ${fmtMoney(marginCents)} sobre ${fmtMoney(askingPrice)})${rare ? ' · lote raro' : ''}.`
      : `Preço de ${fmtMoney(askingPrice)} está dentro do valor justo${rare ? ' para uma peça rara' : ''}.`
    appraisal = { askingPrice, fairPrice, marginCents, hasMargin, rare, verdict }
  }

  if (action.kind === 'negociar' && action.offer) {
    const baseDiscount = action.offer.discountCents ?? -40
    const hasBonus = Boolean(action.offer.bonusIfFlag && ctx.flags.includes(action.offer.bonusIfFlag))
    const totalDiscount = baseDiscount + (hasBonus ? (action.offer.bonusDiscountCents ?? 0) : 0)
    priceDelta = Math.min(0, totalDiscount - (ctx.npcMemory[ctx.npcId]?.priceDelta ?? 0))
    const currentDelta = ctx.npcMemory[ctx.npcId]?.priceDelta ?? 0
    effectivePrice = Math.max(0, action.offer.askingPrice + currentDelta + priceDelta)
  }

  if (action.kind === 'investigar' && action.investigation) {
    const inv = action.investigation
    const matchedFlags = inv.clueFlags.filter(f => ctx.flags.includes(f))
    const clueFlag = normalizeClueFlag(inv.verifiedClue)
    clues.push(clueFlag)
    ensureFlag(setFlags, clueFlag)
    ensureFlag(setFlags, inv.unlockFlag)
    verifiedClue = {
      clue: clueFlag,
      unlockFlag: inv.unlockFlag,
      finding: inv.finding,
      matchedFlags,
    }
    if (action.extraReward) {
      const alreadyHas = action.extraReward.item ? (ctx.hero.items[action.extraReward.item] ?? 0) > 0 : false
      if (!alreadyHas) {
        reward = { ...reward, ...action.extraReward }
        if (action.extraReward.item && action.extraReward.provenance) {
          provenanceEntries.push({ itemId: action.extraReward.item, entry: { ...action.extraReward.provenance } })
        }
      }
    }
  }

  if (action.kind === 'fabricar' && action.craft) {
    const craft = action.craft
    const check = resolveCraftInputs(ctx.hero, craft.inputGroups)
    if (!check.ok) {
      return {
        ok: false,
        actionId,
        kind: action.kind,
        npcId: ctx.npcId,
        reason: `Faltam materiais para fabricar: ${check.missing.join('; ')}.`,
        consequences: {},
        npcReaction: '',
        events: [],
      }
    }
    const qty = craft.outputQty ?? 1
    const prov: ItemProvenance = {
      ...craft.provenance,
      city: craft.provenance.city || ctx.cityId || ctx.hero.city || 'freiburg',
      npc: craft.provenance.npc ?? ctx.npcId,
    }
    crafted = { itemId: craft.outputItem, qty, consumed: check.chosen }
    provenanceEntries.push({ itemId: craft.outputItem, entry: prov })

    if (shouldApply) {
      for (const [id, count] of Object.entries(check.chosen)) {
        ctx.hero.items[id] = Math.max(0, (ctx.hero.items[id] ?? 0) - count)
        if (ctx.hero.items[id] === 0) delete ctx.hero.items[id]
      }
      addItem(ctx.hero, craft.outputItem, qty, prov)
      const itemLabel = rpgCat.items.find(i => i.id === craft.outputItem)?.name ?? craft.outputItem
      events.push({ kind: 'item', text: `Fabricado: ${itemLabel}` })
    }
  }

  const consequences: StoryletConsequence = {
    npcId: ctx.npcId,
    ...(setFlags.length ? { setFlags } : {}),
    ...(action.unsetFlags?.length ? { unsetFlags: [...action.unsetFlags] } : {}),
    ...(typeof action.affinityDelta === 'number' ? { affinityDelta: action.affinityDelta } : {}),
    ...(rememberTags.length ? { rememberTag: rememberTags } : {}),
    ...(typeof priceDelta === 'number' ? { priceDelta } : {}),
    ...(clues.length ? { clues } : {}),
    ...(reward ? { reward } : {}),
    log: action.npcReaction,
  }

  if (shouldApply) {
    for (const f of setFlags) ensureFlag(ctx.flags, f)
    for (const f of action.unsetFlags ?? []) {
      const idx = ctx.flags.indexOf(f)
      if (idx >= 0) ctx.flags.splice(idx, 1)
    }
    const mem = (ctx.npcMemory[ctx.npcId] ??= emptyNpcMemory())
    mem.interactions++
    if (typeof action.affinityDelta === 'number') mem.affinity += action.affinityDelta
    for (const tag of rememberTags) if (!mem.tags.includes(tag)) mem.tags.push(tag)
    if (typeof priceDelta === 'number') mem.priceDelta += priceDelta
    for (const clue of clues) {
      if (!mem.clues.includes(clue)) mem.clues.push(clue)
      ensureFlag(ctx.flags, normalizeClueFlag(clue))
    }
    if (reward) {
      events.push(...applyReward(ctx.hero, reward, rpgCat))
    }
  }

  return {
    ok: true,
    actionId: action.id,
    kind: action.kind,
    npcId: ctx.npcId,
    consequences,
    ...(reward ? { reward } : {}),
    ...(provenanceEntries.length ? { provenance: provenanceEntries } : {}),
    ...(appraisal ? { appraisal } : {}),
    ...(typeof effectivePrice === 'number' ? { effectivePrice } : {}),
    ...(verifiedClue ? { verifiedClue } : {}),
    ...(crafted ? { crafted } : {}),
    npcReaction: action.npcReaction,
    events,
  }
}

/** Resumo curto das ações concretas que cada profissão abre nos diálogos (usado na Ficha). */
export const PROFESSION_GUIDE: Record<string, { label: string; actionsSummary: string }> = {
  viajante: {
    label: 'Viajante',
    actionsSummary: 'Orienta o mapa e fabrica vela reserva na oficina do Opa ou Honigbrot (pão com mel).',
  },
  gastronomo: {
    label: 'Gastrônomo',
    actionsSummary: 'Investiga ingredientes locais e fabrica vela reserva artesanal ou Honigbrot com procedência.',
  },
  mercador: {
    label: 'Mercador',
    actionsSummary: 'Avalia o preço justo do mel no Kornhaus e negocia descontos reais persistentes na feira.',
  },
  investigador: {
    label: 'Investigador',
    actionsSummary: 'Cruza versões entre moradores (Lena/Jonas e Klara/Weber) para verificar pistas no Diário.',
  },
}
