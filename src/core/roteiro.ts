// 🧭 Roteiro A1→B1 (o "ano de estrada" em semanas): esquema, validador determinístico, avaliação do progresso
// e sugestão de suporte. Puro (sem DOM). Dados: src/content/data/roteiro-a1-b1.json · desenho: docs/roteiro-aprendizado.md.
// Regras duras: nada trava por nível (T-15); escuta só com mp3 real; digitar não é falar; ajuda não é domínio;
// marca/recompensa só por evidência demonstrada (setIfDemonstrated). O nível é sugestão de suporte, nunca porta.
import type { CurriculoIdioma } from './curriculo.ts'
import type { Assist, ChallengeDef, Modalidade, ProfileByLang, QuestDef, Skill } from './pedagogia.ts'
import type { Choice, CityContent, FlagCond, Level } from './types.ts'
import type { VocabStore } from './vocab.ts'
import type { WorldDef } from './world.ts'

export const ROTEIRO_SCHEMA = 1
const NIVEIS: readonly Level[] = ['A1', 'A2', 'B1']

/** Uma modalidade da semana, dita com honestidade: o que ela treina e o que conta como evidência. */
export interface ModalidadeSemana {
  skill: Skill
  modalidade: Modalidade
  /** Desafio (ChallengeDef) que a sustenta; obrigatório em semana jogável. */
  desafio?: string
  /** Escuta só existe com mp3 gravado de verdade (public/voz). */
  audio?: string
  /** `demonstrado` só para produção própria; escolher botão é `exposicao`. */
  contaComo: 'demonstrado' | 'exposicao'
  /** Escuta-identificar: o que o jogador responde depois de ouvir, sem a transcrição na tela. Sem isso é só exposição. */
  resposta?: RespostaEscuta
}

/** Resposta observável de uma escuta: pergunta curta, opções (só depois do áudio, sem o texto dele) e a certa. */
export interface RespostaEscuta { pergunta: string; opcoes: string[]; certa: string }

export interface RitualRoteiro { id: string; titulo: string; npc: string; node?: string; minutos: number; descricao: string }
/** Reencontro espaçado: a palavra `rev:` volta pela boca de outro morador, com outra intenção. */
export interface Reencontro { flag: string; npc: string; intencao: string; node?: string }
/** Marca no Wanderbuch: só por evidência. `flag` é a do carimbo; `item` é a lembrança entregue. */
export interface MarcaWanderbuch { id: string; titulo: string; npc: string; flag: string; item?: string; evidencia: 'demonstrado' }
/** Virada: cena sem glosa em que o jogador produz sozinho. Erro reformula; nada tranca. */
export interface ViradaRoteiro { node: string; npc: string; flag: string; tentativa?: string; desafio?: string; descricao: string; seErrar: string }
export interface OndePraticar { npc: string; oQue: string }

export interface SemanaRoteiro {
  id: string
  n: number
  titulo: string
  nivelSugerido: Level
  cidade: string
  estado: 'jogavel' | 'planejada'
  /** Convite ao jogador: por que voltar esta semana. */
  gancho: string
  curriculo: string[]
  vocab: string[]
  /** Palavras de semanas anteriores que voltam (repetição espaçada por reencontro). */
  voltam: string[]
  estruturas: string[]
  moradores: string[]
  cenarios: string[]
  modalidades: ModalidadeSemana[]
  ritual?: RitualRoteiro
  reencontros: Reencontro[]
  marca?: MarcaWanderbuch
  virada?: ViradaRoteiro
  praticar: OndePraticar[]
  /** Fio do Caderno e flags das etapas (semana jogável). */
  fio?: string
  etapas?: string[]
  quest?: string
  /** Cidade de outro idioma: como o alemão continua vivo nela (fronteira do Reno). */
  ponte?: string
  /** O currículo de B1 ainda não tem itens: a semana diz com honestidade o que aprofunda. */
  lacunaCurriculo?: string
}

export interface ArcoRoteiro { id: string; titulo: string; nivel: Level; resumo: string; semanas: SemanaRoteiro[] }

export interface Roteiro {
  v: number
  id: string
  lang: string
  titulo: string
  premissa: string
  /** Sempre false: o nível sugere suporte, não abre nem fecha porta. */
  bloqueadoPorNivel: false
  arcos: ArcoRoteiro[]
}

export type CodigoRoteiro =
  | 'esquema' | 'referencia' | 'trava-cefr' | 'escuta-sem-mp3' | 'digitar-nao-e-fala'
  | 'ajuda-como-dominio' | 'recompensa-sem-evidencia' | 'repeticao' | 'modalidade-unica' | 'escuta-sem-resposta'
  | 'regua'
export interface ErroRoteiro { code: CodigoRoteiro; scope: string; message: string }

export interface ContextoRoteiro {
  world: WorldDef
  quests: readonly QuestDef[]
  curriculo?: CurriculoIdioma
  audioFiles: readonly string[]
  itens?: readonly { id: string }[]
  /** Régua de autoria (`npm run lexico`) para os nós das semanas jogáveis. Injetada por quem valida (teste e
   *  validar-entrega) para o léxico não entrar no bundle do jogo; sem ela, a régua não é conferida aqui. */
  regua?: ReguaDoRoteiro
}

/** Achado da régua de autoria, no formato de src/core/lexico.ts (`Achado`). */
export interface AchadoRegua { nivel: Level; no: string; regra: string; detalhe: string }
export interface ReguaDoRoteiro {
  /** Achados de todos os nós da cidade, sem pular `antigos` nem `excecoes` (modo estrito). */
  achados: (city: CityContent) => readonly AchadoRegua[]
  /** Por que o nó está fora da régua (lista `antigos` ou uma exceção), ou undefined se ela vale para ele. */
  isencao: (cidade: string, no: string) => string | undefined
}

const conds = (c?: FlagCond): string[] => !c ? [] : typeof c === 'string' ? [c] : [...c]
const positivas = (c?: FlagCond) => conds(c).filter(f => !f.startsWith('!'))
const CHAVES_DE_TRAVA = ['nivelMinimo', 'exigeNivel', 'requerNivel', 'travaNivel']

function escolhasDa(city: CityContent): { nivel: Level; node: string; c: Choice }[] {
  const out: { nivel: Level; node: string; c: Choice }[] = []
  for (const nivel of NIVEIS) for (const [node, def] of Object.entries(city.dialog[nivel] ?? {})) for (const c of def.choices ?? []) out.push({ nivel, node, c })
  return out
}

/** Valida o roteiro contra o mundo, o currículo, as quests e os áudios reais. Determinístico; lista vazia = ok. */
export function validarRoteiro(r: Roteiro, ctx: ContextoRoteiro): ErroRoteiro[] {
  const erros: ErroRoteiro[] = []
  const err = (code: CodigoRoteiro, scope: string, message: string) => erros.push({ code, scope, message })
  if (r.v !== ROTEIRO_SCHEMA) err('esquema', r.id, `versão ${r.v} ≠ ${ROTEIRO_SCHEMA}`)
  if (r.bloqueadoPorNivel !== false) err('trava-cefr', r.id, 'bloqueadoPorNivel precisa ser false')
  if (!r.arcos?.length) err('esquema', r.id, 'sem arcos')
  const desafios = new Map<string, ChallengeDef>()
  for (const q of ctx.quests) for (const d of q.desafios) desafios.set(d.id, d)
  const curr = new Set((ctx.curriculo?.itens ?? []).filter(i => !i.obsoleto).map(i => i.id))
  const temB1 = (ctx.curriculo?.itens ?? []).some(i => i.nivel === 'B1')
  const audios = new Set(ctx.audioFiles)
  const itens = ctx.itens ? new Set(ctx.itens.map(i => i.id)) : null
  const ids = new Set<string>()
  const vistos = new Set<string>()
  let nAnterior = 0
  let nivelAnterior = 0
  for (const arco of r.arcos ?? []) {
    const ia = NIVEIS.indexOf(arco.nivel)
    if (ia < 0) err('esquema', arco.id, `nível ${arco.nivel} desconhecido`)
    if (ia < nivelAnterior) err('esquema', arco.id, 'arcos fora da ordem A1→A2→B1')
    nivelAnterior = Math.max(nivelAnterior, ia)
    if (!arco.semanas?.length) err('esquema', arco.id, 'arco sem semanas')
    for (const s of arco.semanas ?? []) {
      const sc = `${arco.id}/${s.id}`
      if (ids.has(s.id)) err('esquema', sc, 'id de semana repetido')
      ids.add(s.id)
      if (s.n !== nAnterior + 1) err('esquema', sc, `semana ${s.n} fora da sequência (esperava ${nAnterior + 1})`)
      nAnterior = s.n
      if (!NIVEIS.includes(s.nivelSugerido)) err('esquema', sc, `nível ${s.nivelSugerido} desconhecido`)
      for (const k of CHAVES_DE_TRAVA) if (k in (s as unknown as Record<string, unknown>)) err('trava-cefr', sc, `campo de trava "${k}" proibido: nível é sugestão`)
      if (!s.gancho?.trim() || !s.titulo?.trim()) err('esquema', sc, 'semana sem título ou convite')
      const city = ctx.world.cities[s.cidade]?.content
      if (!city) { err('referencia', sc, `cidade ${s.cidade} não existe no mundo`); continue }
      if (city.lang !== r.lang && !s.ponte?.trim()) err('referencia', sc, `${s.cidade} fala ${city.lang}: diga a ponte do ${r.lang} nesta cidade`)
      const npcs = new Set(city.npcs.map(n => n.id))
      const temNpc = (id: string, onde: string) => { if (!npcs.has(id)) err('referencia', sc, `${onde}: morador ${id} não existe em ${s.cidade}`) }
      for (const m of s.moradores ?? []) temNpc(m, 'moradores')
      if (!s.moradores?.length) err('esquema', sc, 'semana sem moradores')
      if (!s.vocab?.length || !s.estruturas?.length || !s.cenarios?.length) err('esquema', sc, 'falta vocabulário, estrutura ou cenário')
      // Currículo: ids reais; B1 sem itens exige lacuna declarada.
      for (const c of s.curriculo ?? []) if (!curr.has(c)) err('referencia', sc, `currículo ${c} não existe`)
      if (!s.curriculo?.length) err('esquema', sc, 'semana sem item de currículo')
      if (s.nivelSugerido === 'B1' && !temB1 && !s.lacunaCurriculo?.trim()) err('referencia', sc, 'B1 sem itens no currículo: declare lacunaCurriculo')
      // Repetição espaçada: reencontro rev: por outro morador e palavras que voltam de semanas anteriores.
      if (!s.reencontros?.length) err('repeticao', sc, 'semana sem reencontro rev:')
      for (const re of s.reencontros ?? []) {
        if (!re.flag.startsWith('rev:')) err('repeticao', sc, `reencontro ${re.flag} precisa ser flag rev:`)
        temNpc(re.npc, 'reencontro')
        if (!re.intencao?.trim()) err('repeticao', sc, `reencontro ${re.flag} sem intenção nova`)
      }
      for (const v of s.voltam ?? []) if (!vistos.has(v)) err('repeticao', sc, `"${v}" volta, mas nenhuma semana anterior a apresentou`)
      if (s.n > 1 && !s.voltam?.length) err('repeticao', sc, 'a partir da semana 2, alguma palavra precisa voltar')
      // Modalidades intercaladas e honestas.
      const skills = new Set((s.modalidades ?? []).map(m => m.skill))
      if (skills.size < 2) err('modalidade-unica', sc, 'intercale pelo menos duas habilidades')
      for (const m of s.modalidades ?? []) {
        const ch = m.desafio ? desafios.get(m.desafio) : undefined
        if (m.desafio && !ch) err('referencia', sc, `desafio ${m.desafio} não existe nas quests`)
        if (s.estado === 'jogavel' && !m.desafio) err('esquema', sc, `semana jogável: ${m.skill} sem desafio`)
        const escuta = m.skill === 'escuta' || m.modalidade === 'escuta-identificar' || ch?.modalidade === 'escuta-identificar'
        if (escuta && (!m.audio || !audios.has(m.audio))) err('escuta-sem-mp3', sc, `escuta sem mp3 real (${m.audio ?? 'nenhum'})`)
        if (m.modalidade === 'escuta-identificar') {
          const p = m.resposta
          const ok = !!p?.pergunta?.trim() && (p.opcoes?.length ?? 0) >= 3 && new Set(p.opcoes).size === p.opcoes.length && p.opcoes.includes(p.certa)
          if (!ok) err('escuta-sem-resposta', sc, `${m.audio ?? 'escuta'}: escuta-identificar sem resposta observável (pergunta, 3+ opções distintas, a certa entre elas); só ouvir é exposição`)
          if (m.contaComo !== 'demonstrado') err('escuta-sem-resposta', sc, `${m.audio ?? 'escuta'}: escuta-identificar com resposta conta como demonstrado (sem ajuda, na 1ª); se é só ouvir, não chame de escuta-identificar`)
        }
        if (m.skill === 'fala' && m.modalidade !== 'fala-livre') err('digitar-nao-e-fala', sc, `fala por ${m.modalidade}: digitar ou escolher não é falar`)
        if (ch && ch.modalidade === 'escrita-curta' && (ch.skill === 'fala' || ch.skillsSecundarias?.includes('fala'))) err('digitar-nao-e-fala', sc, `${ch.id}: escrita-curta não conta fala`)
        if (ch && ch.modalidade !== m.modalidade) err('esquema', sc, `${m.desafio}: modalidade declarada ${m.modalidade} ≠ ${ch.modalidade}`)
        if (m.contaComo === 'demonstrado' && m.modalidade === 'escolha-dialogo') err('ajuda-como-dominio', sc, `${m.skill}: escolher botão é exposição, não domínio`)
      }
      for (const qid of [s.quest].filter(Boolean) as string[]) {
        const q = ctx.quests.find(x => x.id === qid)
        if (!q) err('referencia', sc, `quest ${qid} não existe`)
        else if (q.bloqueadaPorNivel !== false) err('trava-cefr', sc, `quest ${qid} trava por nível`)
      }
      for (const p of s.praticar ?? []) temNpc(p.npc, 'onde praticar')
      if (!s.praticar?.length) err('esquema', sc, 'semana sem "onde praticar"')
      if (s.ritual) temNpc(s.ritual.npc, 'ritual')
      if (s.marca) temNpc(s.marca.npc, 'marca')
      if (s.virada) temNpc(s.virada.npc, 'virada')
      if (s.estado === 'jogavel') validarJogavel(s, sc, city, ctx, desafios, itens, err)
      for (const v of s.vocab ?? []) vistos.add(v)
    }
  }
  return erros
}

function validarJogavel(
  s: SemanaRoteiro, sc: string, city: CityContent, ctx: ContextoRoteiro, desafios: Map<string, ChallengeDef>,
  itens: Set<string> | null, err: (code: CodigoRoteiro, scope: string, message: string) => void,
): void {
  const noEmTodos = (node: string, onde: string) => { for (const n of NIVEIS) if (!city.dialog[n]?.[node]) err('referencia', sc, `${onde}: nó ${node} falta em ${n}`) }
  if (!s.fio || !s.etapas?.length) err('esquema', sc, 'semana jogável sem fio/etapas')
  const fio = city.fios?.find(f => f.id === s.fio)
  if (s.fio && !fio) err('referencia', sc, `fio ${s.fio} não existe em ${s.cidade}`)
  if (fio && JSON.stringify(fio.etapas.map(e => e.feito)) !== JSON.stringify(s.etapas)) err('referencia', sc, `etapas ≠ fio ${fio.id}`)
  if (!s.quest) err('esquema', sc, 'semana jogável sem quest')
  if (s.ritual?.node) noEmTodos(s.ritual.node, 'ritual')
  else err('esquema', sc, 'semana jogável sem ritual com nó')
  for (const re of s.reencontros) if (re.node) noEmTodos(re.node, `reencontro ${re.flag}`)
  const todas = escolhasDa(city)
  // Flag "pura" de evidência: só nasce por setIfDemonstrated. Se outra fonte (set comum, consequences, done de
  // capítulo/placa) também a dá, ela não prova nada e não serve de porta para recompensa.
  const outras = fontesForaDoDialogo(city)
  const daPorSet = (c: Choice, f: string) => !!c.set?.includes(f)
  const daPorCons = (c: Choice, f: string) => !!c.consequences?.setFlags?.includes(f)
  const puras = new Set(todas.flatMap(x => x.c.setIfDemonstrated ?? []).filter(f =>
    !outras.has(f) && todas.every(x => !daPorCons(x.c, f) && (!daPorSet(x.c, f) || !!x.c.setIfDemonstrated?.includes(f)))))
  const porta = (c: Choice) => positivas(c.if).some(f => puras.has(f))
  // Virada: sem glosa nos três níveis; a flag dela só nasce de produção demonstrada.
  const v = s.virada
  if (!v) err('esquema', sc, 'semana jogável sem virada')
  else {
    noEmTodos(v.node, 'virada')
    for (const n of NIVEIS) if (city.dialog[n]?.[v.node] && !city.dialog[n][v.node].semGlosa) err('ajuda-como-dominio', sc, `virada ${v.node} com glosa em ${n}`)
    for (const x of todas) {
      if (daPorSet(x.c, v.flag) && !x.c.setIfDemonstrated?.includes(v.flag)) err('ajuda-como-dominio', sc, `${x.nivel}/${x.node}: "${x.c.de}" dá ${v.flag} sem produção própria`)
      if (daPorCons(x.c, v.flag)) err('ajuda-como-dominio', sc, `${x.nivel}/${x.node}: "${x.c.de}" dá ${v.flag} por consequences (setIfDemonstrated não vale ali)`)
    }
    for (const onde of outras.get(v.flag) ?? []) err('ajuda-como-dominio', sc, `${onde} dá ${v.flag} ao fechar a cena, sem produção`)
    if (!todas.some(x => x.c.setIfDemonstrated?.includes(v.flag))) err('ajuda-como-dominio', sc, `nenhuma escolha dá ${v.flag} por evidência`)
    const ch = v.desafio ? desafios.get(v.desafio) : undefined
    if (v.desafio && !ch) err('referencia', sc, `desafio da virada ${v.desafio} não existe`)
    if (ch && (ch.assistPermitida as Assist[]).includes('glosa')) err('ajuda-como-dominio', sc, `${ch.id}: virada não admite glosa`)
    if (ch && !ch.evidencia.exigeProducao) err('ajuda-como-dominio', sc, `${ch.id}: virada precisa exigir produção`)
  }
  // Marca: toda via que dá a flag ou o item (set, consequences, reward, collect, done) precisa de evidência.
  const m = s.marca
  if (!m) err('esquema', sc, 'semana jogável sem marca no Wanderbuch')
  else {
    if (m.evidencia !== 'demonstrado') err('recompensa-sem-evidencia', sc, 'marca só por evidência demonstrada')
    if (m.item && itens && !itens.has(m.item)) err('referencia', sc, `item ${m.item} não existe no catálogo`)
    const daItem = (c: Choice) => !!m.item && [c.reward, c.consequences?.reward].some(r => r?.item === m.item || r?.collect === m.item)
    let vias = 0
    for (const x of todas) {
      const semPorta = !porta(x.c)
      const ruim = (daPorSet(x.c, m.flag) && semPorta && !(x.c.setIfDemonstrated?.includes(m.flag) && puras.has(m.flag)))
        || ((daPorCons(x.c, m.flag) || daItem(x.c)) && semPorta)
      if (daPorSet(x.c, m.flag) || daPorCons(x.c, m.flag) || daItem(x.c)) vias++
      if (ruim) err('recompensa-sem-evidencia', sc, `${x.nivel}/${x.node}: "${x.c.de}" entrega a marca sem evidência`)
    }
    for (const onde of outras.get(m.flag) ?? []) { vias++; err('recompensa-sem-evidencia', sc, `${onde} entrega a marca ${m.flag} sem evidência`) }
    if (!vias) err('referencia', sc, `nenhuma cena entrega a marca ${m.flag}`)
  }
  // XP e prêmio: clique guiado não rende nada. Os nós da semana são rewardOnly (sem os +3 XP por escolha limpa)
  // e qualquer recompensa explícita neles exige a porta de evidência.
  const nos = nosDaSemana(s, city, todas)
  for (const node of nos) for (const n of NIVEIS) {
    const def = city.dialog[n]?.[node]
    if (!def) continue
    if (!def.rewardOnly) err('recompensa-sem-evidencia', sc, `${n}/${node}: sem rewardOnly, cada clique guiado rende XP sem demonstração`)
    for (const c of def.choices ?? []) {
      const premio = [c.reward, c.consequences?.reward].some(r => r && (r.xp || (r.money ?? 0) > 0 || r.item || r.collect))
      if (premio && !porta(c)) err('recompensa-sem-evidencia', sc, `${n}/${node}: "${c.de}" dá prêmio sem evidência`)
    }
  }
  // Régua do léxico: todo diálogo da semana jogável é conteúdo novo e passa nela sem isenção. Um nó do roteiro em
  // `antigos` ou em `excecoes` sairia do `npm run lexico` em silêncio; aqui ele reprova a entrega.
  if (ctx.regua) {
    for (const node of nos) {
      const motivo = ctx.regua.isencao(city.id, node)
      if (motivo) err('regua', sc, `${node}: isento da régua (${motivo}); nó de semana jogável passa nela sem exceção`)
    }
    for (const a of ctx.regua.achados(city)) if (nos.has(a.no)) err('regua', sc, `${a.nivel}/${a.no} · ${a.regra}: ${a.detalhe}`)
  }
}

/** Flags dadas fora das escolhas (done de morador/capítulo/placa, setFlags de storylet etc.): nunca por evidência. */
function fontesForaDoDialogo(city: CityContent): Map<string, string[]> {
  const out = new Map<string, string[]>()
  const add = (f: unknown, onde: string) => { if (typeof f === 'string') out.set(f, [...out.get(f) ?? [], onde]) }
  const vistos = new Set<object>()
  const andar = (o: unknown, onde: string): void => {
    if (!o || typeof o !== 'object' || vistos.has(o)) return
    vistos.add(o)
    if (Array.isArray(o)) { o.forEach((x, i) => andar(x, `${onde}[${i}]`)); return }
    for (const [k, val] of Object.entries(o)) {
      if (onde === 'cidade' && k === 'dialog') continue
      if (k === 'done' || k === 'doneFlag') add(val, `${onde}.${k}`)
      else if (k === 'setFlags' && Array.isArray(val)) for (const f of val) add(f, `${onde}.setFlags`)
      else andar(val, `${onde}.${k}`)
    }
  }
  andar(city, 'cidade')
  return out
}

/** Nós da semana jogável: os que dão etapa, tentativa, virada ou marca, o ritual, a virada, os reencontros e o que vem por `next`. */
function nosDaSemana(s: SemanaRoteiro, city: CityContent, todas: { node: string; c: Choice }[]): Set<string> {
  const flags = new Set([...s.etapas ?? [], s.virada?.flag, s.virada?.tentativa, s.marca?.flag].filter(Boolean) as string[])
  const nos = new Set<string>([s.ritual?.node, s.virada?.node, ...s.reencontros.map(r => r.node)].filter(Boolean) as string[])
  for (const x of todas) {
    const dadas = [...x.c.set ?? [], ...x.c.consequences?.setFlags ?? []]
    const item = s.marca?.item && [x.c.reward, x.c.consequences?.reward].some(r => r?.item === s.marca?.item || r?.collect === s.marca?.item)
    if (item || dadas.some(f => flags.has(f))) nos.add(x.node)
  }
  for (const n of city.npcs) for (const cap of n.capitulos ?? []) if (flags.has(cap.done)) nos.add(cap.node)
  const fila = [...nos]
  while (fila.length) {
    const atual = fila.pop()!
    for (const nivel of NIVEIS) for (const c of city.dialog[nivel]?.[atual]?.choices ?? []) if (c.next && !nos.has(c.next)) { nos.add(c.next); fila.push(c.next) }
  }
  return nos
}

// ── Progresso: lê flags, itens, perfil e vocabulário. Nunca tranca. ────────────────────────────────

export interface EstadoJogador {
  /** Flags da cidade em que o jogador está (ou da tela inicial). */
  flags: readonly string[]
  /** Flags por cidade: o progresso fica salvo por cidade; a semana lê as da cidade dela (Freiburg vista de Strasbourg). */
  flagsPorCidade?: Readonly<Record<string, readonly string[]>>
  items?: Record<string, number>
  profile?: ProfileByLang
  vocab?: VocabStore
  nivel?: Level
  agora: number
}

export type EstadoSemanaAval = 'feita' | 'em-curso' | 'aberta' | 'planejada'
export interface AvaliacaoSemana {
  id: string
  n: number
  arco: string
  titulo: string
  nivelSugerido: Level
  cidade: string
  estado: EstadoSemanaAval
  feitas: number
  total: number
  marca: boolean
  virada: 'demonstrada' | 'tentada' | 'pendente' | 'sem-virada'
  /** Toda semana jogável está aberta, em qualquer nível. */
  bloqueada: false
}
export interface AvaliacaoRoteiro {
  semanas: AvaliacaoSemana[]
  atual: string
  marcas: number
  viradas: number
  /** Palavras da revisão espaçada que vencem hoje (voltam por reencontro). */
  voltamHoje: string[]
  bloqueado: false
}

/** Cidades por onde o roteiro passa, na ordem das semanas. */
export const cidadesDoRoteiro = (r: Roteiro): string[] => [...new Set(r.arcos.flatMap(a => a.semanas.map(s => s.cidade)))]

/**
 * Roteiro do Percurso nesta cidade: o que passa por ela (o do alemão segue vivo em Strasbourg, fronteira do Reno);
 * senão, o do idioma da cidade. Entre vários que passam por ela, o do idioma da cidade vem primeiro.
 */
export function roteiroDaCidade(roteiros: Readonly<Record<string, Roteiro | undefined>>, cidade: string, lang: string): Roteiro | undefined {
  const passa = (r?: Roteiro) => !!r && cidadesDoRoteiro(r).includes(cidade)
  return passa(roteiros[lang]) ? roteiros[lang] : Object.values(roteiros).find(passa) ?? roteiros[lang]
}

/** Flags de cada cidade do roteiro: a atual vem do estado vivo; as outras, do progresso salvo. */
export function flagsPorCidadeDoRoteiro(
  r: Roteiro, cidadeAtual: string, flagsAtuais: readonly string[], progresso?: Readonly<Record<string, { flags?: readonly string[] } | undefined>>,
): Record<string, readonly string[]> {
  return Object.fromEntries(cidadesDoRoteiro(r).map(c => [c, c === cidadeAtual ? flagsAtuais : progresso?.[c]?.flags ?? []]))
}

export function avaliarRoteiro(r: Roteiro, e: EstadoJogador): AvaliacaoRoteiro {
  const porCidade = new Map<string, Set<string>>()
  const flagsDe = (cidade: string) => {
    let f = porCidade.get(cidade)
    if (!f) porCidade.set(cidade, f = new Set(e.flagsPorCidade?.[cidade] ?? e.flags))
    return f
  }
  const semanas: AvaliacaoSemana[] = r.arcos.flatMap(a => a.semanas.map(s => {
    const f = flagsDe(s.cidade)
    const total = s.etapas?.length ?? 0
    const feitas = (s.etapas ?? []).filter(x => f.has(x)).length
    const marca = !!s.marca && (f.has(s.marca.flag) || (!!s.marca.item && (e.items?.[s.marca.item] ?? 0) > 0))
    const virada = !s.virada ? 'sem-virada' as const : f.has(s.virada.flag) ? 'demonstrada' as const : s.virada.tentativa && f.has(s.virada.tentativa) ? 'tentada' as const : 'pendente' as const
    const estado: EstadoSemanaAval = s.estado === 'planejada' ? 'planejada' : total && feitas === total ? 'feita' : feitas > 0 ? 'em-curso' : 'aberta'
    return { id: s.id, n: s.n, arco: a.id, titulo: s.titulo, nivelSugerido: s.nivelSugerido, cidade: s.cidade, estado, feitas, total, marca, virada, bloqueada: false as const }
  }))
  const atual = (semanas.find(s => s.estado === 'em-curso') ?? semanas.find(s => s.estado === 'aberta') ?? semanas.find(s => s.estado === 'planejada') ?? semanas[semanas.length - 1])?.id ?? ''
  const voltamHoje = Object.values(e.vocab?.entries ?? {}).filter(v => v.lang === r.lang && v.saved && v.due <= e.agora).sort((a, b) => a.due - b.due).map(v => v.termo)
  return { semanas, atual, marcas: semanas.filter(s => s.marca).length, viradas: semanas.filter(s => s.virada === 'demonstrada').length, voltamHoje, bloqueado: false }
}

// ── Sugestão adaptativa de suporte: separa o que saiu de você (demonstrado) do que você só viu (exposição). ──

export type FocoSuporte = 'virada' | 'habilidade' | 'reencontro' | 'ritual' | 'semana'
export interface SugestaoSuporte {
  nivel: Level
  /** O nível que o jogador escolheu; a sugestão nunca o troca sozinha. */
  nivelAtual?: Level
  foco: FocoSuporte
  skill?: Skill
  titulo: string
  porque: string
  onde: OndePraticar[]
  demonstrado: number
  exposicao: number
  bloqueia: false
}

const SKILLS: readonly Skill[] = ['leitura', 'escuta', 'fala', 'escrita', 'gramatica', 'vocabulario']
const NOME_SKILL: Record<Skill, string> = { leitura: 'leitura', escuta: 'escuta', fala: 'fala', escrita: 'escrita', gramatica: 'gramática', vocabulario: 'vocabulário' }
const r1 = (x: number) => Math.round(x * 10) / 10

/** Nível de suporte sugerido só pelo demonstrado (exposição nunca sobe nível). */
export function nivelPorEvidencia(demonstrado: number, producao: number, viradas: number): Level {
  if (demonstrado >= 8 && producao >= 3 && viradas >= 1) return 'B1'
  if (demonstrado >= 4 || (demonstrado >= 2 && viradas >= 1)) return 'A2'
  return 'A1'
}

export function recomendarSuporte(r: Roteiro, av: AvaliacaoRoteiro, e: EstadoJogador): SugestaoSuporte {
  const p = e.profile?.[r.lang]
  const dem = (s: Skill) => p?.[s]?.demonstrado ?? 0
  const exp = (s: Skill) => p?.[s]?.exposicao ?? 0
  const demonstrado = r1(SKILLS.reduce((n, s) => n + dem(s), 0))
  const exposicao = r1(SKILLS.reduce((n, s) => n + exp(s), 0))
  const nivel = nivelPorEvidencia(demonstrado, dem('fala') + dem('escrita'), av.viradas)
  const semana = r.arcos.flatMap(a => a.semanas).find(s => s.id === av.atual)
  const aval = av.semanas.find(s => s.id === av.atual)
  const base = { nivel, nivelAtual: e.nivel, demonstrado, exposicao, bloqueia: false as const }
  const onde = semana?.praticar ?? []
  // 1. Virada tentada com ajuda (ou ainda não feita, com as etapas prontas): produzir sozinho é o próximo passo.
  if (semana?.virada && aval && (aval.virada === 'tentada' || (aval.virada === 'pendente' && aval.total > 0 && aval.feitas >= aval.total - 1))) {
    return { ...base, foco: 'virada', titulo: `Virada: ${semana.virada.descricao}`, porque: aval.virada === 'tentada' ? 'Você já tentou com a lacuna à vista. Agora diga a frase inteira, do seu jeito, sem copiar.' : 'As frases emprestadas estão com você. Falta devolvê-las sozinho.', onde: [{ npc: semana.virada.npc, oQue: semana.virada.seErrar }] }
  }
  // 2. Habilidade muito vista e pouco produzida: a exposição não vira domínio sem produção.
  const gap = SKILLS.map(s => ({ s, d: exp(s) - 2 * dem(s) })).filter(x => exp(x.s) >= 1 && x.d > 0.5).sort((a, b) => b.d - a.d)[0]
  if (gap) {
    return { ...base, foco: 'habilidade', skill: gap.s, titulo: `${NOME_SKILL[gap.s][0].toUpperCase()}${NOME_SKILL[gap.s].slice(1)}: do visto ao dito`, porque: `Exposição ${r1(exp(gap.s))} · demonstrado ${r1(dem(gap.s))}. Ver muito ajuda, mas só conta quando sai de você.`, onde }
  }
  // 3. Palavras vencidas hoje: o reencontro vem por outro morador.
  if (av.voltamHoje.length) {
    const re = semana?.reencontros[0]
    return { ...base, foco: 'reencontro', titulo: `${av.voltamHoje.length} palavra(s) voltam hoje`, porque: `${av.voltamHoje.slice(0, 3).join(', ')}: reencontre-as na rua antes do Caderno.`, onde: re ? [{ npc: re.npc, oQue: re.intencao }] : onde }
  }
  // 4. Semana atual feita ou ainda em construção: o ritual da última semana jogável mantém o hábito.
  if (aval && (aval.estado === 'feita' || aval.estado === 'planejada')) {
    const jogaveis = r.arcos.flatMap(a => a.semanas).filter(s => s.estado === 'jogavel' && s.ritual && s.n <= (semana?.n ?? 0))
    const ritual = jogaveis[jogaveis.length - 1]?.ritual
    if (ritual) return { ...base, foco: 'ritual', titulo: `${ritual.titulo} (${ritual.minutos} min)`, porque: ritual.descricao, onde: [{ npc: ritual.npc, oQue: ritual.titulo }] }
  }
  // 5. Convite da semana: quem abre a semana (o primeiro morador) vem primeiro.
  const primeiro = semana?.moradores[0]
  const ordem = [...onde].sort((x, y) => Number(y.npc === primeiro) - Number(x.npc === primeiro))
  return { ...base, foco: 'semana', titulo: semana?.titulo ?? r.titulo, porque: semana?.gancho ?? r.premissa, onde: ordem }
}
