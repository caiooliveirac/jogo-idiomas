import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { askGuide, askNpc, canonicalIntents, getKnowledgeBase } from '../core/conhecimento.ts'
import { addDiaryEntry, emptyDiary } from '../core/diario.ts'
import { renderGuideHtml } from './guia.ts'

describe('base canônica de conhecimento, Guia/FAQ e Diário (issue #7)', () => {
  it('todo ownerNpcId e todo encaminhamento (refers) aponta para um NPC real das cidades', () => {
    const validNpcIds = new Set<string>([
      'lena',
      ...freiburg.npcs.map(n => n.id),
      ...strasbourg.npcs.map(n => n.id),
    ])
    const kb = getKnowledgeBase()
    expect(kb.intents.length).toBeGreaterThanOrEqual(12)
    for (const intent of kb.intents) {
      expect(validNpcIds.has(intent.ownerNpcId), `ownerNpcId inexistente: ${intent.ownerNpcId}`).toBe(true)
    }
    for (const [npcId, entry] of Object.entries(kb.npcKnowledge)) {
      expect(validNpcIds.has(npcId), `npcKnowledge inexistente: ${npcId}`).toBe(true)
      for (const ref of Object.values(entry.refers)) {
        expect(validNpcIds.has(ref.toNpcId), `referral inexistente: ${npcId} -> ${ref.toNpcId}`).toBe(true)
      }
    }
  })

  it('Guia/FAQ e NPCs compartilham a mesma base canônica e nunca inventam fatos desconhecidos', () => {
    const guideRes = askGuide('Por que viajar de trem para Strasbourg?', 'freiburg')
    expect(guideRes.matched).toBe(true)
    expect(guideRes.ownerNpcId).toBe('weber')
    expect(guideRes.answer).toContain('Monsieur Henri')

    const npcDirect = askNpc('weber', 'Por que viajar de trem para Strasbourg?', 'freiburg')
    expect(npcDirect.kind).toBe('answer')
    expect(npcDirect.intentId).toBe(guideRes.intent?.id)
    expect(npcDirect.travelTo).toBe('strasbourg')

    const npcRef = askNpc('hug', 'Por que viajar de trem para Strasbourg?', 'freiburg')
    expect(npcRef.kind).toBe('referral')
    expect(npcRef.referToNpcId).toBe('weber')
    expect(npcRef.diaryClue).toBeDefined()

    const guideUnknown = askGuide('Qual a capital de Marte?', 'freiburg')
    expect(guideUnknown.matched).toBe(false)
    expect(guideUnknown.answer).toContain('não invento')

    const npcUnknown = askNpc('lukas', 'Qual a capital de Marte?', 'freiburg')
    expect(npcUnknown.kind).toBe('unknown')
    expect(npcUnknown.pt).toMatch(/não inventar|não/i)
  })

  it('renderGuideHtml exibe abas Guia/FAQ e Diário com botão de ir até o NPC e escape de HTML', () => {
    const diary = emptyDiary()
    addDiaryEntry(diary, {
      id: 'ref:hug:weber',
      kind: 'encaminhamento',
      city: 'freiburg',
      title: 'Frau Hug indicou Herr Weber',
      summary: 'Pergunte sobre <script>x</script> o livro em Strasbourg.',
      npcId: 'hug',
      referToNpcId: 'weber',
      travelTo: 'strasbourg',
      createdAt: 100,
    })

    const faqHtml = renderGuideHtml({
      cityId: 'freiburg',
      cityName: freiburg.name,
      tab: 'faq',
      diary,
      query: 'oficina do Opa',
      answer: askGuide('Onde fica a oficina do Opa Heinrich?', 'freiburg'),
      localNpcIds: ['lena', 'hug', 'opa', 'klara', 'lukas', 'weber', 'jonas'],
      npcNames: { opa: 'Opa Heinrich', weber: 'Herr Weber' },
    })
    expect(faqHtml).toContain('Guia / FAQ')
    expect(faqHtml).toContain('Diário (1)')
    expect(faqHtml).toContain('data-guia-goto-npc="opa"')
    expect(faqHtml).toContain('Ir até Opa Heinrich')
    expect(faqHtml).toContain('Base canônica local (sem IA paga)')
    expect(canonicalIntents('freiburg').length).toBeGreaterThanOrEqual(8)

    const diarioHtml = renderGuideHtml({
      cityId: 'freiburg',
      cityName: freiburg.name,
      tab: 'diario',
      diary,
      localNpcIds: ['lena', 'hug', 'opa', 'klara', 'lukas', 'weber', 'jonas'],
      npcNames: { weber: 'Herr Weber' },
    })
    expect(diarioHtml).toContain('Frau Hug indicou Herr Weber')
    expect(diarioHtml).toContain('data-guia-goto-npc="weber"')
    expect(diarioHtml).toContain('Motivo de viagem → Strasbourg')
    expect(diarioHtml).not.toContain('<script>x</script>')
    expect(diarioHtml).toContain('&lt;script&gt;x&lt;/script&gt;')
  })
})
