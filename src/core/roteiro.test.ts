// Roteiro A1→B1 (#1071): esquema, violações bloqueadas pelo validador, adaptação sem trava e o arco 1
// ("Palavras emprestadas") jogado de ponta a ponta em A1/A2/B1 pelo motor real (newGame/choose/sayFree).
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { curriculoDe } from '../content/curriculo/index.ts'
import { QUESTS, QUEST_ROTEIRO_ARCO1 } from '../content/desafios.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { ROTEIRO_DE } from '../content/roteiro.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { choose, newGame, openDialogNode, sayFree, visibleChoices, type Game } from './game.ts'
import { lerRegua } from '../../scripts/dados/regua.mjs'
import { lerFreq, regua, reguaDoRoteiro, type Base } from './lexico.ts'
import { emptyLangProfile, type ProfileByLang } from './pedagogia.ts'
import { xpToNext } from './rpg.ts'
import { avaliarRoteiro, nivelPorEvidencia, recomendarSuporte, validarRoteiro, type ContextoRoteiro, type Roteiro } from './roteiro.ts'
import { capituloAtual, resolveNpcNode } from './storylets.ts'
import { LEVELS, type CityContent, type Level } from './types.ts'
import { DAY_MS } from './vocab.ts'

const audioFiles = readdirSync(join(process.cwd(), 'public/voz')).filter(f => f.endsWith('.mp3'))
const ctx: ContextoRoteiro = { world, quests: QUESTS, curriculo: curriculoDe('de'), audioFiles, itens: rpg.items }
const clone = (): Roteiro => JSON.parse(JSON.stringify(ROTEIRO_DE)) as Roteiro
const codigos = (r: Roteiro, c: ContextoRoteiro = ctx) => validarRoteiro(r, c).map(e => e.code)
const semana1 = (r: Roteiro) => r.arcos[0].semanas[0]
/** Mundo com Freiburg alterado só no diálogo (para provar que o validador lê as cenas reais). */
function mundoCom(mut: (d: CityContent['dialog']) => void): ContextoRoteiro {
  const dialog = JSON.parse(JSON.stringify(freiburg.dialog)) as CityContent['dialog']
  mut(dialog)
  const fr = world.cities.freiburg
  return { ...ctx, world: { ...world, cities: { ...world.cities, freiburg: { ...fr, content: { ...fr.content, dialog } } } } }
}
/** Mundo com Freiburg alterado também fora do diálogo (moradores e capítulos). */
function cidadeCom(mut: (c: CityContent) => void): ContextoRoteiro {
  const fr = world.cities.freiburg
  const content = { ...fr.content, npcs: JSON.parse(JSON.stringify(fr.content.npcs)) as CityContent['npcs'], dialog: JSON.parse(JSON.stringify(fr.content.dialog)) as CityContent['dialog'] }
  mut(content)
  return { ...ctx, world: { ...world, cities: { ...world.cities, freiburg: { ...fr, content } } } }
}
const lacunaDa = (d: CityContent['dialog'], n: Level) => d[n].opa_probe.choices.find(c => c.setIfDemonstrated?.includes('wb:fr:zurueck'))!

describe('roteiro A1→B1: esquema', () => {
  it('o roteiro real passa no validador contra mundo, currículo, quests, itens e mp3', () => {
    expect(validarRoteiro(ROTEIRO_DE, ctx)).toEqual([])
  })
  it('três arcos A1 → A2 → B1, Freiburg → Strasbourg, 12 semanas e a semana 1 jogável', () => {
    expect(ROTEIRO_DE.arcos.map(a => a.nivel)).toEqual(['A1', 'A2', 'B1'])
    const semanas = ROTEIRO_DE.arcos.flatMap(a => a.semanas)
    expect(semanas.map(s => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect(semanas[0].cidade).toBe('freiburg')
    expect(semanas[11].cidade).toBe('strasbourg')
    expect(semanas.filter(s => s.estado === 'jogavel').map(s => s.id)).toEqual(['s01'])
    expect(ROTEIRO_DE.bloqueadoPorNivel).toBe(false)
    // Toda escuta aponta para um mp3 que existe; toda fala é fala-livre.
    for (const m of semanas.flatMap(s => s.modalidades)) {
      if (m.skill === 'escuta') expect(audioFiles).toContain(m.audio)
      if (m.skill === 'fala') expect(m.modalidade).toBe('fala-livre')
    }
  })
  it('a quest do arco é registrada e não trava por nível', () => {
    expect(QUEST_ROTEIRO_ARCO1.bloqueadaPorNivel).toBe(false)
    expect(QUEST_ROTEIRO_ARCO1.desafios.map(d => d.v)).toEqual([1, 1, 1, 1])
    expect(QUESTS.filter(q => q.id === 'freiburg-roteiro-arco1')).toHaveLength(1)
  })
})

describe('roteiro A1→B1: violações bloqueadas', () => {
  it('trava por nível (global, campo de semana ou quest travada)', () => {
    const a = clone(); (a as { bloqueadoPorNivel: unknown }).bloqueadoPorNivel = true
    expect(codigos(a)).toContain('trava-cefr')
    const b = clone(); (semana1(b) as unknown as Record<string, unknown>).nivelMinimo = 'A2'
    expect(codigos(b)).toContain('trava-cefr')
    const quests = QUESTS.map(q => q.id === 'freiburg-roteiro-arco1' ? { ...q, bloqueadaPorNivel: true as unknown as false } : q)
    expect(codigos(clone(), { ...ctx, quests })).toContain('trava-cefr')
  })
  it('escuta sem mp3 real', () => {
    const r = clone()
    semana1(r).modalidades.push({ skill: 'escuta', modalidade: 'escuta-identificar', contaComo: 'exposicao', desafio: 'freiburg-roteiro-convite' })
    expect(codigos(r)).toContain('escuta-sem-mp3')
    const r2 = clone()
    r2.arcos[0].semanas[1].modalidades[0].audio = 'yilmaz-inventado.mp3'
    expect(codigos(r2)).toContain('escuta-sem-mp3')
  })
  it('digitar não é falar', () => {
    const r = clone()
    r.arcos[0].semanas[1].modalidades.push({ skill: 'fala', modalidade: 'escrita-curta', contaComo: 'demonstrado' })
    expect(codigos(r)).toContain('digitar-nao-e-fala')
  })
  it('ajuda não é domínio: botão contado como demonstrado, virada com glosa ou flag de virada por clique', () => {
    const r = clone()
    semana1(r).modalidades[0].contaComo = 'demonstrado'
    expect(codigos(r)).toContain('ajuda-como-dominio')
    const comGlosa = mundoCom(d => { d.A2.opa_probe.semGlosa = false })
    expect(codigos(clone(), comGlosa)).toContain('ajuda-como-dominio')
    const porClique = mundoCom(d => { for (const c of d.B1.opa_probe.choices) if (c.setIfDemonstrated) delete c.setIfDemonstrated })
    expect(codigos(clone(), porClique)).toContain('ajuda-como-dominio')
  })
  it('recompensa só por evidência: o carimbo sem o `if` da produção é bloqueado', () => {
    const semIf = mundoCom(d => { for (const c of d.A1.opa_stempel.choices) if (c.reward?.item) delete c.if })
    expect(codigos(clone(), semIf)).toContain('recompensa-sem-evidencia')
    const r = clone(); (semana1(r).marca as { evidencia: string }).evidencia = 'exposicao'
    expect(codigos(r)).toContain('recompensa-sem-evidencia')
  })
  it('carimbo, item ou XP por consequences numa escolha sem prova (cópia em memória) são recusados', () => {
    for (const n of LEVELS) {
      const tudo = mundoCom(d => { lacunaDa(d, n).consequences = { setFlags: ['wb:fr:stempel'], reward: { item: 'wanderbuch-stempel-opa', xp: 20 } } })
      expect(codigos(clone(), tudo), n).toContain('recompensa-sem-evidencia')
      const soFlag = mundoCom(d => { lacunaDa(d, n).consequences = { setFlags: ['wb:fr:stempel'] } })
      expect(codigos(clone(), soFlag), n).toContain('recompensa-sem-evidencia')
      const soItem = mundoCom(d => { lacunaDa(d, n).consequences = { reward: { item: 'wanderbuch-stempel-opa' } } })
      expect(codigos(clone(), soItem), n).toContain('recompensa-sem-evidencia')
      const soXp = mundoCom(d => { d[n].hug_leihwort.choices.find(c => c.ok)!.reward = { xp: 6 } })
      expect(codigos(clone(), soXp), n).toContain('recompensa-sem-evidencia')
      const flagComum = mundoCom(d => { (lacunaDa(d, n).set ??= []).push('wb:fr:stempel') })
      expect(codigos(clone(), flagComum), n).toContain('recompensa-sem-evidencia')
    }
  })
  it('virada por consequences, por set comum ou por done de capítulo não conta como produção', () => {
    const porCons = mundoCom(d => { d.A1.opa_probe.choices.find(c => c.ok && !c.setIfDemonstrated)!.consequences = { setFlags: ['wb:fr:zurueck'] } })
    expect(codigos(clone(), porCons)).toContain('ajuda-como-dominio')
    // (Na lacuna, `set` + `setIfDemonstrated` com a mesma flag é o padrão certo: o motor só a grava se houver prova.)
    const porSet = mundoCom(d => { d.A2.opa_probe.choices.find(c => !c.setIfDemonstrated && !!c.effect)!.set = ['wb:fr:zurueck'] })
    expect(codigos(clone(), porSet)).toContain('ajuda-como-dominio')
    const porDone = cidadeCom(c => { c.npcs.find(x => x.id === 'hug')!.capitulos!.find(k => k.node === 'hug_leihwort')!.done = 'wb:fr:zurueck' })
    expect(codigos(clone(), porDone)).toContain('ajuda-como-dominio')
  })
  it('capítulo que fecha com a flag do carimbo entrega a marca sem prova', () => {
    const porDone = cidadeCom(c => { c.npcs.find(x => x.id === 'seidel')!.capitulos!.find(k => k.node === 'seidel_leihwort')!.done = 'wb:fr:stempel' })
    expect(codigos(clone(), porDone)).toContain('recompensa-sem-evidencia')
  })
  it('nó da semana sem rewardOnly (clique guiado rende os +3 XP do motor) é recusado em qualquer nível', () => {
    for (const n of LEVELS) for (const node of ['opa_wanderbuch', 'hug_leihwort', 'opa_probe', 'opa_wort']) {
      const semRo = mundoCom(d => { delete d[n][node].rewardOnly })
      expect(codigos(clone(), semRo), `${n}/${node}`).toContain('recompensa-sem-evidencia')
    }
    for (const n of LEVELS) for (const node of ['opa_wanderbuch', 'hug_leihwort', 'sommer_leihwort', 'seidel_leihwort', 'opa_probe', 'opa_stempel', 'opa_wort']) expect(freiburg.dialog[n][node].rewardOnly, `${n}/${node}`).toBe(true)
  })
  it('escuta-identificar precisa de pergunta respondida depois do áudio, e conta como demonstrado', () => {
    const escutas = ROTEIRO_DE.arcos.flatMap(a => a.semanas).flatMap(s => s.modalidades.filter(m => m.modalidade === 'escuta-identificar').map(m => ({ s: s.id, m })))
    expect(escutas.map(e => e.s)).toEqual(['s02', 's03', 's05', 's08'])
    const r = clone(); delete r.arcos[0].semanas[1].modalidades[0].resposta
    expect(codigos(r)).toContain('escuta-sem-resposta')
    const r2 = clone(); r2.arcos[0].semanas[1].modalidades[0].contaComo = 'exposicao'
    expect(codigos(r2)).toContain('escuta-sem-resposta')
    const r3 = clone(); r3.arcos[0].semanas[1].modalidades[0].resposta!.certa = 'Bananen'
    expect(codigos(r3)).toContain('escuta-sem-resposta')
    const r4 = clone(); r4.arcos[0].semanas[1].modalidades[0].resposta!.opcoes = ['Erdbeeren', 'Äpfel']
    expect(codigos(r4)).toContain('escuta-sem-resposta')
  })
  it('a resposta certa de cada escuta está no áudio, e as erradas não', async () => {
    const { readFileSync } = await import('node:fs')
    const clips = (JSON.parse(readFileSync(join(process.cwd(), 'public/voz/manifest/freiburg.json'), 'utf8')) as { clips: { file: string; de: string }[] }).clips
    // Palavras de 4+ letras (sem artigos): a certa inteira está na fala; cada errada tem ao menos uma que não está.
    const nomes = (t: string) => t.toLowerCase().split(/[^a-zäöüß]+/).filter(w => w.length >= 4 && !['der', 'die', 'das', 'dem', 'den'].includes(w))
    for (const s of ROTEIRO_DE.arcos.flatMap(a => a.semanas)) for (const m of s.modalidades.filter(x => x.modalidade === 'escuta-identificar')) {
      const fala = clips.find(c => c.file === m.audio)?.de
      expect(fala, m.audio).toBeTruthy()
      const ditas = new Set(nomes(fala!))
      const r = m.resposta!
      expect(nomes(r.certa).length).toBeGreaterThan(0)
      expect(nomes(r.certa).every(w => ditas.has(w)), `${s.id}: ${r.certa} em "${fala}"`).toBe(true)
      for (const o of r.opcoes.filter(o => o !== r.certa)) expect(nomes(o).every(w => ditas.has(w)), `${s.id}: ${o}`).toBe(false)
    }
  })
  it('referências e repetição: morador inexistente, currículo inventado, palavra que "volta" sem ter vindo', () => {
    const r = clone()
    semana1(r).moradores.push('fantasma')
    semana1(r).curriculo.push('de.can.voar')
    r.arcos[0].semanas[1].voltam.push('das Raumschiff')
    const c = codigos(r)
    expect(c).toContain('referencia')
    expect(c).toContain('repeticao')
  })
})

const ESTADO_VAZIO = { flags: [] as string[], agora: Date.UTC(2026, 11, 15) }
function perfil(valores: Partial<Record<'fala' | 'escrita' | 'leitura' | 'escuta' | 'vocabulario' | 'gramatica', [number, number]>>): ProfileByLang {
  const p = emptyLangProfile()
  for (const [k, [demonstrado, exposicao]] of Object.entries(valores)) p[k as 'fala'] = { demonstrado, exposicao, ultimo: 0 }
  return { de: p }
}

// Régua do `npm run lexico` dentro do validador (#1112): os nós da semana jogável passam nela sem isenção.
const baseRegua = lerRegua() as Base
const freqs = { de: lerFreq(readFileSync(join(process.cwd(), 'scripts/dados/freq-de.txt'), 'utf8')) }
const comRegua = (c: ContextoRoteiro, base: Base = baseRegua): ContextoRoteiro => ({ ...c, regua: reguaDoRoteiro(freqs, base) })
const NOS_DA_SEMANA_1 = ['opa_wanderbuch', 'hug_leihwort', 'sommer_leihwort', 'seidel_leihwort', 'opa_probe', 'opa_stempel', 'opa_wort']
const FALA_FORA_DA_REGUA: Record<Level, string> = {
  A1: 'Das ist das ist das ist das ist das ist der Hefeteig.',
  A2: 'Das ist das ist das ist das ist das ist das ist das ist das ist der Hefeteig.',
  B1: 'Das ist das ist das ist das ist das ist das ist das ist das ist das ist das ist das ist das ist der Hefeteig.',
}

describe('roteiro A1→B1: régua do léxico nos nós da semana jogável', () => {
  it('o roteiro real passa na régua estrita (sem pular antigos nem exceções) e nenhum nó da semana 1 está isento', () => {
    expect(validarRoteiro(ROTEIRO_DE, comRegua(ctx))).toEqual([])
    for (const no of NOS_DA_SEMANA_1) expect(comRegua(ctx).regua!.isencao('freiburg', no), no).toBeUndefined()
  })
  it('cada nó da semana 1, em cada nível, é medido: fala longa com palavra rara reprova a entrega', () => {
    // Uma cópia só, com os 7 nós × 3 níveis alterados: uma passada da régua (rápido) e cada par tem de aparecer.
    const ruim = comRegua(mundoCom(d => { for (const n of LEVELS) for (const no of NOS_DA_SEMANA_1) d[n][no].lines[0].de = FALA_FORA_DA_REGUA[n] }))
    const erros = validarRoteiro(ROTEIRO_DE, ruim).filter(e => e.code === 'regua').map(e => e.message)
    for (const n of LEVELS) for (const no of NOS_DA_SEMANA_1) {
      expect(erros.some(m => m.startsWith(`${n}/${no} · fala-longa`)), `${n}/${no}: ${erros.join(' | ')}`).toBe(true)
      expect(erros.some(m => m.startsWith(`${n}/${no} · rara-sem-glosa`) && m.includes('hefeteig')), `${n}/${no}`).toBe(true)
    }
  })
  it('nó do roteiro posto em `antigos` ou com exceção: o `npm run lexico` cala, o validador reprova', () => {
    const antigos = { ...baseRegua, antigos: { ...baseRegua.antigos, freiburg: [...baseRegua.antigos.freiburg ?? [], 'opa_probe'] } }
    const excecao = { ...baseRegua, excecoes: [...baseRegua.excecoes, { cidade: 'freiburg', no: 'hug_leihwort', regra: 'fala-longa' as const, motivo: 'tentativa de esconder fala longa do arco' }] }
    // A régua do CLI (só nós novos) deixa passar: é a brecha que o validador fecha.
    const longo = mundoCom(d => { d.A1.opa_probe.lines[0].de = FALA_FORA_DA_REGUA.A1 })
    const fr = longo.world.cities.freiburg.content
    expect(regua([fr], freqs, antigos).filter(a => a.no === 'opa_probe')).toEqual([])
    const e1 = validarRoteiro(ROTEIRO_DE, comRegua(longo, antigos)).filter(e => e.code === 'regua').map(e => e.message)
    expect(e1.some(m => m.startsWith('opa_probe: isento da régua (em regua-base.json › antigos)')), e1.join(' | ')).toBe(true)
    expect(e1.some(m => m.startsWith('A1/opa_probe · fala-longa')), e1.join(' | ')).toBe(true)
    const e2 = validarRoteiro(ROTEIRO_DE, comRegua(ctx, excecao)).filter(e => e.code === 'regua').map(e => e.message)
    expect(e2).toEqual(['hug_leihwort: isento da régua (exceção em regua-base.json › excecoes: fala-longa); nó de semana jogável passa nela sem exceção'])
  })
  it('nó fora da semana jogável (MVP antigo) não entra na conta do roteiro', () => {
    expect(freiburg.dialog.A1.hug_lena, 'nó antigo da Hug').toBeDefined()
    const fora = comRegua(mundoCom(d => { d.A1.hug_lena.lines[0].de = FALA_FORA_DA_REGUA.A1 }))
    expect(validarRoteiro(ROTEIRO_DE, fora).filter(e => e.code === 'regua')).toEqual([])
  })
})

describe('roteiro A1→B1: adaptação sem trava', () => {
  it('jogador novo: semana 1 aberta, nada bloqueado, suporte A1', () => {
    const av = avaliarRoteiro(ROTEIRO_DE, ESTADO_VAZIO)
    expect(av.bloqueado).toBe(false)
    expect(av.atual).toBe('s01')
    expect(av.semanas.every(s => s.bloqueada === false)).toBe(true)
    expect(av.semanas[0].estado).toBe('aberta')
    expect(av.semanas.slice(1).every(s => s.estado === 'planejada')).toBe(true)
    expect(recomendarSuporte(ROTEIRO_DE, av, ESTADO_VAZIO)).toMatchObject({ nivel: 'A1', foco: 'semana', bloqueia: false })
  })
  it('exposição alta sem produção não sobe nível: foco na habilidade vista e não dita', () => {
    const e = { ...ESTADO_VAZIO, profile: perfil({ leitura: [0.2, 6], vocabulario: [0.1, 3] }), nivel: 'B1' as Level }
    const s = recomendarSuporte(ROTEIRO_DE, avaliarRoteiro(ROTEIRO_DE, e), e)
    expect(s).toMatchObject({ nivel: 'A1', nivelAtual: 'B1', foco: 'habilidade', skill: 'leitura', bloqueia: false })
    expect(s.exposicao).toBeGreaterThan(s.demonstrado)
  })
  it('produção demonstrada sobe a sugestão (A2, depois B1) sem mexer no nível escolhido', () => {
    expect(nivelPorEvidencia(1, 0, 0)).toBe('A1')
    expect(nivelPorEvidencia(2, 1, 1)).toBe('A2')
    expect(nivelPorEvidencia(9, 4, 1)).toBe('B1')
    const e = { ...ESTADO_VAZIO, flags: ['wb:fr:offen', 'wb:fr:hug', 'wb:fr:sommer', 'wb:fr:seidel', 'wb:fr:stempel', 'wb:fr:zurueck'], profile: perfil({ escrita: [3, 2], fala: [2, 1], vocabulario: [4, 3] }), nivel: 'A1' as Level }
    const av = avaliarRoteiro(ROTEIRO_DE, e)
    expect(av.semanas[0]).toMatchObject({ estado: 'feita', marca: true, virada: 'demonstrada' })
    expect(recomendarSuporte(ROTEIRO_DE, av, e)).toMatchObject({ nivel: 'B1', nivelAtual: 'A1', foco: 'ritual', bloqueia: false })
  })
  it('virada só tentada (lacuna clicada): o foco é produzir sozinho, e nada fecha', () => {
    const e = { ...ESTADO_VAZIO, flags: ['wb:fr:offen', 'wb:fr:hug', 'wb:fr:sommer', 'wb:fr:seidel', 'wb:fr:probe'] }
    const av = avaliarRoteiro(ROTEIRO_DE, e)
    expect(av.semanas[0]).toMatchObject({ estado: 'em-curso', virada: 'tentada', marca: false, bloqueada: false })
    expect(recomendarSuporte(ROTEIRO_DE, av, e)).toMatchObject({ foco: 'virada', bloqueia: false })
  })
})

// ── Arco 1 de ponta a ponta no motor real ────────────────────────────────────────────────────────
const SEG = new Date(2026, 11, 14, 10, 0).getTime()
function jogo(level: Level, flags: string[]): Game {
  const g = newGame(freiburg, freiburgMapa, level, { now: SEG }, rpg)
  for (const f of flags) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}
const npc = (id: string) => freiburg.npcs.find(n => n.id === id)!
const abrir = (g: Game, id: string) => {
  const node = resolveNpcNode(g.state, freiburg, id)
  expect(node, id).toBeTruthy()
  expect(openDialogNode(g, node!, id)).toBe(true)
  return node!
}
const escolher = (g: Game, pred: (c: ReturnType<typeof visibleChoices>[number]) => boolean) => {
  const c = visibleChoices(g).find(pred)
  expect(c, visibleChoices(g).map(x => x.de).join(' | ')).toBeDefined()
  choose(g, c!)
}
const MVP = ['opa:feito', 'wanderbuch', 'padaria', 'sommer:c1', 'seidel:c1']

describe('arco 1 "Palavras emprestadas" de ponta a ponta', () => {
  it('antes do convite, os primeiros encontros do MVP continuam intactos (Hug, Sommer, Seidel)', () => {
    const g = jogo('A1', ['opa:feito', 'wanderbuch'])
    expect(capituloAtual(g.state, npc('hug'))?.node).not.toBe('hug_leihwort')
    expect(capituloAtual(g.state, npc('sommer'))?.node).not.toBe('sommer_leihwort')
    expect(capituloAtual(g.state, npc('seidel'))?.node).not.toBe('seidel_leihwort')
  })
  for (const level of LEVELS) {
    it(`${level}: convite → três frases emprestadas → virada sem glosa por produção própria → carimbo → ritual`, () => {
      const g = jogo(level, MVP)
      expect(abrir(g, 'opa')).toBe('opa_wanderbuch')
      // Erro reformula e não fecha.
      const errada = visibleChoices(g).find(c => !c.ok)!
      choose(g, errada)
      expect(g.state.node).toBe('opa_wanderbuch')
      escolher(g, c => c.ok && !c.info && !!c.set?.includes('wb:fr:offen'))
      expect(g.state.flags).toContain('wb:fr:offen')
      for (const [id, node, flag] of [['hug', 'hug_leihwort', 'wb:fr:hug'], ['sommer', 'sommer_leihwort', 'wb:fr:sommer'], ['seidel', 'seidel_leihwort', 'wb:fr:seidel']] as const) {
        expect(capituloAtual(g.state, npc(id))?.node).toBe(node)
        abrir(g, id)
        escolher(g, c => !c.ok)
        expect(g.state.node).toBe(node)
        escolher(g, c => c.ok && !!c.set?.includes(flag))
        expect(g.state.flags).toContain(flag)
        expect(capituloAtual(g.state, npc(id))?.node).not.toBe(node)
      }
      expect(abrir(g, 'opa')).toBe('opa_probe')
      expect(freiburg.dialog[level].opa_probe.semGlosa).toBe(true)
      const lacuna = visibleChoices(g).find(c => c.setIfDemonstrated?.includes('wb:fr:zurueck'))!
      // Errar reformula; a cena continua. Sair sem a frase não fecha nada: o Opa espera outro dia.
      escolher(g, c => !c.ok)
      expect(g.state.node).toBe('opa_probe')
      escolher(g, c => c.ok && !!c.effect && !c.set)
      expect(g.state.flags).not.toContain('wb:fr:stempel')
      g.state.clockBase += DAY_MS
      expect(abrir(g, 'opa')).toBe('opa_probe')
      expect(sayFree(g, lacuna.producoes![0])).not.toBeNull()
      expect(g.state.flags).toContain('wb:fr:zurueck')
      expect(g.state.node).toBe('opa_stempel')
      escolher(g, c => !!c.reward?.item)
      expect(g.state.flags).toContain('wb:fr:stempel')
      expect(g.state.hero.items['wanderbuch-stempel-opa']).toBe(1)
      // Ritual curto, repetível, com a Brezel de volta como placa de ofício.
      g.state.flags.push('rev:brezel')
      expect(abrir(g, 'opa')).toBe('opa_wort')
      escolher(g, c => c.ok && !!c.effect)
      expect(g.state.node).toBeNull()
      expect(avaliarRoteiro(ROTEIRO_DE, { flags: g.state.flags, items: g.state.hero.items, agora: SEG }).semanas[0]).toMatchObject({ estado: 'feita', marca: true, virada: 'demonstrada' })
    })
  }
  it('XP: o caminho guiado (clicar a lacuna e sair) rende 0; o autônomo rende só os 20 do carimbo', () => {
    const xpTotal = (g: Game) => { let t = g.state.hero.xp; for (let l = 1; l < g.state.hero.level; l++) t += xpToNext(l); return t }
    const linhas: string[] = []
    for (const level of LEVELS) {
      // Guiado: as três frases emprestadas são escolhidas (valem a etapa, não XP) e a lacuna é clicada.
      const g = jogo(level, MVP)
      const x0 = xpTotal(g)
      abrir(g, 'opa'); escolher(g, c => c.ok && !c.info && !!c.set?.includes('wb:fr:offen'))
      for (const [id, flag] of [['hug', 'wb:fr:hug'], ['sommer', 'wb:fr:sommer'], ['seidel', 'wb:fr:seidel']] as const) { abrir(g, id); escolher(g, c => c.ok && !!c.set?.includes(flag)) }
      abrir(g, 'opa'); escolher(g, c => !!c.setIfDemonstrated?.includes('wb:fr:zurueck')); escolher(g, c => !!c.effect)
      const guiado = xpTotal(g) - x0
      expect(g.state.flags).not.toContain('wb:fr:stempel')
      expect(guiado, `${level} guiado`).toBe(0)
      // Autônomo: a mesma pergunta digitada sem glosa abre o carimbo (+20) e o item.
      const x1 = xpTotal(g)
      g.state.clockBase += DAY_MS
      expect(abrir(g, 'opa')).toBe('opa_probe')
      const lacuna = visibleChoices(g).find(c => c.setIfDemonstrated?.includes('wb:fr:zurueck'))!
      expect(sayFree(g, lacuna.producoes![0])).not.toBeNull()
      escolher(g, c => !!c.reward?.item)
      const autonomo = xpTotal(g) - x1
      expect(autonomo, `${level} autônomo`).toBe(20)
      expect(g.state.hero.items['wanderbuch-stempel-opa']).toBe(1)
      linhas.push(JSON.stringify({ nivel: level, xpGuiado: guiado, xpAutonomo: autonomo }))
    }
    if (process.env.XP_LOG) console.log(linhas.join('\n'))
  })
  it('clicar na lacuna não dá carimbo nem item; a virada fica aberta para tentar de novo', () => {
    for (const level of LEVELS) {
      const g = jogo(level, [...MVP, 'wb:fr:offen', 'wb:fr:hug', 'wb:fr:sommer', 'wb:fr:seidel'])
      expect(abrir(g, 'opa')).toBe('opa_probe')
      escolher(g, c => !!c.setIfDemonstrated?.includes('wb:fr:zurueck'))
      expect(g.state.flags).toContain('wb:fr:probe')
      expect(g.state.flags).not.toContain('wb:fr:zurueck')
      expect(visibleChoices(g).some(c => !!c.reward?.item)).toBe(false)
      escolher(g, c => !!c.effect)
      expect(g.state.flags).not.toContain('wb:fr:stempel')
      expect(g.state.hero.items['wanderbuch-stempel-opa'] ?? 0).toBe(0)
      expect(abrir(g, 'opa'), level).toBe('opa_probe')
    }
  })
})
