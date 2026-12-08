// Proporção da cidade contra gente de verdade (herói 1,74 m; Lena 1,65 m). Pegaria o 1º Freiburg,
// em que o herói batia no 2º andar: casas de ~11 m com 4 andares (≈ 2,4 m por andar, porta < 2 m).
import { describe, expect, it } from 'vitest'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { casario } from '../core/casario.ts'
import { escala } from '../core/escala.ts'
// @ts-expect-error script .mjs sem tipos
import { frente } from '../../scripts/frente.mjs'

const tam = new Map<string, number[]>()
async function tamanho(nome: string) {
  if (!tam.has(nome)) tam.set(nome, (await frente(`public/modelos/${nome}.glb`)).tamanho)
  return tam.get(nome)!
}
/** Altura final do modelo encaixado na pegada (mesma conta de render/modelo.ts; frente do Tripo = +x). */
const encaixe = (s: number[], w: number, d: number, giro = 0, extra = 1) => {
  const deitado = Math.abs(Math.sin(giro)) > 0.5
  const sx = deitado ? s[2] : s[0], sz = deitado ? s[0] : s[2]
  return s[1] * Math.min(w / sx, d / sz) * extra
}

describe('proporção da cidade', () => {
  const heroi = escala.adulto.altura
  it('casas comuns: entre 6,5 e 15 alturas de gente (3–5 andares de ~3,2 m com telhado)', async () => {
    for (const v of casario(freiburgMapa)) {
      const s = await tamanho(v.modelo)
      const h = s[1] * Math.min(v.largura / s[2], v.profundidade * 1.4 / s[0]) * 1.15
      expect(h / heroi, `${v.modelo} em (${v.x.toFixed(0)}, ${v.z.toFixed(0)}): ${h.toFixed(1)} m`).toBeGreaterThanOrEqual(6.5)
      expect(h / heroi, v.modelo).toBeLessThanOrEqual(15)
    }
  }, 120_000)
  it('Strasbourg: casario (inclusive os quarteirões do leste e do norte) entre 5,5 e 12 alturas de gente (3–4 andares)', async () => {
    // mesma conta da vaga do Freiburg (casaNaVaga): a altura é ditada pela largura da fachada (~5,7–6 m)
    for (const v of casario(strasbourgMapa)) {
      const s = await tamanho(v.modelo)
      const h = s[1] * Math.min(v.largura / s[2], v.profundidade * 1.4 / s[0]) * 1.15
      expect(h / heroi, `${v.modelo} em (${v.x.toFixed(0)}, ${v.z.toFixed(0)}): ${h.toFixed(1)} m`).toBeGreaterThanOrEqual(5.5)
      expect(h / heroi, `${v.modelo} em (${v.x.toFixed(0)}, ${v.z.toFixed(0)}): ${h.toFixed(1)} m`).toBeLessThanOrEqual(12)
    }
  }, 120_000)
  it('Kyoto: machiyas do kit (inclusive os quarteirões dos lotes 6880, 11332 e 15000) entre 3 e 6 alturas de gente (2 andares + telhado kawara)', async () => {
    // mesma conta de casaNaVaga; fachadas de 5,5–6 m dão 5,5–10,2 m de altura, como nas 2 casas comuns antigas
    const vagas = casario(kyotoMapa)
    expect(vagas.length).toBeGreaterThan(4)
    // cobre todas as vagas, inclusive as do oeste (lote 11332)
    expect(vagas.filter(v => v.x + v.largura / 2 <= -29).length).toBeGreaterThan(50)
    // e as do norte (lote 15000, z < −24)
    expect(vagas.filter(v => v.z < -24).length).toBeGreaterThan(50)
    for (const v of vagas) {
      const s = await tamanho(v.modelo)
      const h = s[1] * Math.min(v.largura / s[2], v.profundidade * 1.4 / s[0]) * 1.15
      expect(h / heroi, `${v.modelo} em (${v.x.toFixed(0)}, ${v.z.toFixed(0)}): ${h.toFixed(1)} m`).toBeGreaterThanOrEqual(3)
      expect(h / heroi, `${v.modelo} em (${v.x.toFixed(0)}, ${v.z.toFixed(0)}): ${h.toFixed(1)} m`).toBeLessThanOrEqual(6)
    }
  }, 120_000)
  it("Xi'an: casas-loja do kit entre 4 e 9,5 alturas de gente; as do bairro norte (lote 15000) entre 4 e 7,5", async () => {
    // mesma conta de casaNaVaga; o kit de Xi'an é quase cúbico, então a altura segue a fachada da vaga:
    // vagas de 6 m (norte) dão ~7–12 m; as lojas antigas de 8 m na Beiyuanmen chegam a ~16 m
    const vagas = casario(xianMapa)
    const norte = vagas.filter(v => v.z < -40)
    expect(norte.length).toBeGreaterThan(30)
    for (const v of vagas) {
      const s = await tamanho(v.modelo)
      const h = s[1] * Math.min(v.largura / s[2], v.profundidade * 1.4 / s[0]) * 1.15
      const onde = `${v.modelo} em (${v.x.toFixed(0)}, ${v.z.toFixed(0)}): ${h.toFixed(1)} m`
      expect(h / heroi, onde).toBeGreaterThanOrEqual(4)
      expect(h / heroi, onde).toBeLessThanOrEqual(v.z < -40 ? 7.5 : 9.5)
    }
  }, 120_000)
  it('marcos na altura relativa certa (Münster domina; portões e Kaufhaus bem acima das casas baixas)', async () => {
    const minimo: Record<string, number> = { muenster: 45, kaufhaus: 15, kornhaus: 15, martinstor: 20, schwabentor: 18, werkstatt: 11, weinstube: 11, archiv: 12 }
    for (const b of freiburgMapa.boxes) {
      if (!b.modelo || !(b.modelo.nome in minimo)) continue
      const a = b.modelo.area ?? b
      const h = encaixe(await tamanho(b.modelo.nome), a.w, a.d, b.modelo.giro)
      expect(h, `${b.modelo.nome}: ${h.toFixed(1)} m`).toBeGreaterThanOrEqual(minimo[b.modelo.nome])
    }
  }, 240_000)
  it('o arco do Martinstor deixa passar gente com folga (≥ 2,2 m entre pilares)', () => {
    const [a, b] = freiburgMapa.boxes.filter(x => x.name === 'Martinstor' || x.parteDe === 'Martinstor').sort((p, q) => p.x - q.x)
    expect((b.x - b.w / 2) - (a.x + a.w / 2)).toBeGreaterThanOrEqual(2.2)
  })
})
