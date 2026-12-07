// Revisão adversarial (#611): o feedback da recompensa da encomenda Weber→Alsácia não pode enquadrar o
// presente em dinheiro como tarifa de trem (a viagem é gratuita e instantânea, #595). O valor da recompensa
// (money) é mantido; o texto é um agradecimento, não "19,90 € para o trem". Falharia antes da correção.
import { describe, expect, it } from 'vitest'
import { orderById } from '../content/encomendas/index.ts'
import { LEVELS } from './types.ts'

describe('weber-alsacia: recompensa é presente, não tarifa de trem (#611)', () => {
  const order = orderById('weber-alsacia')!

  it('existe e tem as duas variantes (ponte e catedral)', () => {
    expect(order).toBeTruthy()
    expect(order.variants.length).toBeGreaterThanOrEqual(2)
  })

  it('nenhum rightFeedback cita tarifa de trem (19,90 / train / trem) em nenhum nível', () => {
    for (const v of order.variants) {
      for (const lv of LEVELS) {
        const rf = v.rightFeedback[lv]
        expect(rf?.text?.trim(), `${v.id}/${lv} text`).toBeTruthy()
        expect(rf?.pt?.trim(), `${v.id}/${lv} pt`).toBeTruthy()
        expect(rf.text, `${v.id}/${lv}`).not.toMatch(/19,90|train|trem/i)
        expect(rf.pt, `${v.id}/${lv}`).not.toMatch(/19,90|train|trem/i)
      }
    }
  })
})
