// Checagem defensiva de escape de dados em HTML (sem navegador e sem executar conteúdo).
import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { askNpcOutOfQuest, newGame, setNpcFocus, step, triggerProfessionAction } from '../core/game.ts'
import { askGuide, askNpc, CANONICAL_KNOWLEDGE } from '../core/conhecimento.ts'
import { addDiaryEntry, emptyDiary } from '../core/diario.ts'
import { travelMotives } from '../core/world.ts'
import { renderGuidePanelHtml, renderNpcAskHtml } from './guia.ts'
import { renderStationHtml } from './trem.ts'
import { renderCityBoardHtml, renderEvidenceCard, renderForecastCard } from './missao.ts'
import { renderSheetHtml } from './ficha.ts'
import { renderDialogHtml } from './hud.ts'
import { loadSavedMemory } from './pedagogia-bridge.ts'
import { esc } from './vocab.ts'

// Apenas pontuação e texto inerte; não há código executável neste fixture.
const note = '<nota & "aspas" \'texto\'>'
const expectEscaped = (html: string) => {
  expect(html).not.toContain(note)
  expect(html).not.toContain('<nota')
  expect(html).toContain(esc(note))
}
const make = () => {
  const { content, map } = structuredClone(world.cities.freiburg)
  return newGame(content, map, 'A2', { freeExplore: true }, rpg)
}

describe('escape HTML nos cinco painéis auditados', () => {
  it('guia, diário e perguntas escapam texto e atributos dinâmicos', () => {
    const ans = askGuide(CANONICAL_KNOWLEDGE, 'freiburg', 'padaria', 'A2')
    ans.reply = { target: note, pt: note }
    ans.referral = { npcId: note, npcName: note, place: note, city: note }
    const diary = addDiaryEntry(emptyDiary(), { id: note, city: 'freiburg', kind: 'fato', title: note, detail: note, npcId: note, place: note })
    const view = { cityId: 'freiburg', cityName: note, lang: 'de', level: 'A2' as const, query: note, lastAnswer: ans, suggestions: [], diary }
    expectEscaped(renderGuidePanelHtml({ ...view, tab: 'guia' }))
    expectEscaped(renderGuidePanelHtml({ ...view, tab: 'diario' }))
    const npc = askNpc(CANONICAL_KNOWLEDGE, 'freiburg', 'hanna', 'padaria', 'A2')
    npc.reply = { target: note, pt: note }
    expectEscaped(renderNpcAskHtml({ npcId: note, npcName: note, npcTone: note, lang: 'de', level: 'A2', query: note, suggestions: [], answer: npc }))
  })

  it('trem escapa destino, motivo, referências, mensagem e valores', () => {
    const g = make(), w = structuredClone(world)
    w.cities.strasbourg.content.name = note
    w.cities.strasbourg.country = note
    const [m] = travelMotives(w, 'freiburg', ['pista:strasbourg-livro'])
    expectEscaped(renderStationHtml(g, w, [{ ...m, motivo: note, destinoLocal: note, avisoNivel: note, minutes: note as unknown as number }], note))
  })

  it('quadro, previsão e evidência escapam conteúdo, memória e resposta livre', () => {
    const g = make()
    g.city.speakers.hanna = note
    const st = g.city.storylets!.find(s => s.npcId === 'hanna')!
    st.title = note
    st.summary = note
    g.state.npcMemory.hanna = { affinity: 1, priceDelta: 0, tags: [note], clues: [note], completed: [], interactions: 1 }
    expectEscaped(renderCityBoardHtml({ game: g }))
    const ch = structuredClone(g.city.challenges![0])
    ch.titulo = note
    ch.contexto.cena = note
    expectEscaped(renderForecastCard({ challenge: ch, level: 'A2', lexicon: [], reason: 'interesse', highlighted: false }))
    expectEscaped(renderEvidenceCard({
      challenge: ch, lexicon: [],
      evidence: { challengeId: ch.id, lang: 'de', reason: 'interesse', savedWords: [{ term: note, pt: note }],
        evidences: [{ challengeId: ch.id, lang: 'de', skill: 'escrita', ok: true, firstTry: true, assists: ['nenhuma'], t: 1, producaoPropria: true, detalhe: note }] },
    }))
  })

  it('ficha normaliza valores numéricos corrompidos do save e escapa procedência, amizades e diário', () => {
    const mem = loadSavedMemory(JSON.stringify({
      v: 2, hero: {
        level: note, xp: note, money: note, items: { 'vela-madeira': 1, inválido: note },
        friends: { [note]: 1, 'valor inválido': -2 }, skills: [note, 3], collection: [note],
        itemProvenance: { 'vela-madeira': [{ city: note, npc: note, story: note, note }] },
      },
      diary: { entries: [{ id: 'nota', city: 'freiburg', kind: 'fato', title: note, detail: note, t: 1 }] },
    }))
    expect(mem.hero).toMatchObject({ level: 1, xp: 0, money: 3000, items: { 'vela-madeira': 1 }, skills: [note] })
    expect(mem.hero?.items.inválido).toBeUndefined()
    const g = newGame(world.cities.freiburg.content, world.cities.freiburg.map, 'A2', mem, rpg)
    expectEscaped(renderSheetHtml(g))
  })

  it('HUD escapa falas, pergunta livre e feedback de ação de profissão', () => {
    const g = make()
    setNpcFocus(g, 'opa', true)
    for (let i = 0; i < 600 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
    expect(g.state.talking).toBe('opa')
    g.state.shown = [{ who: 'opa', de: note, pt: note }]
    askNpcOutOfQuest(g, 'opa', note)
    const result = triggerProfessionAction(g, 'opa-fabricar-vela', 'opa')
    expect(result.ok).toBe(true)
    result.npcReaction = note
    expectEscaped(renderDialogHtml(g))
  })
})
