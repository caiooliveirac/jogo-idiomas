// Prova numérica do elenco na montagem do jogo: altura contra a porta, pé sem patinar nas velocidades
// do jogo e clipes do Meshy transferidos sem torcer (comparados ao clipe no esqueleto original).
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { elenco, gestosLongos, estilosAndar, corposFigurantes } from '../content/elenco.ts'
import { acoes } from '../core/acao.ts'
// @ts-expect-error script .mjs sem tipos
import { jeitoDeAndar } from '../../scripts/andar.mjs'
import { escala } from '../content/escala.ts'
import { rotina } from '../core/trabalho.ts'
import { freiburg } from '../content/freiburg.ts'
// @ts-expect-error script .mjs sem tipos
import { montar, alturaNoClipe, passo } from '../../scripts/elenco.mjs'
// @ts-expect-error script .mjs sem tipos
import { postura } from '../../scripts/postura.mjs'

type Medida = { rostoGraus: number; pesGraus: number; separacaoPernas: number; peMaisBaixoM: [number, number] }
const referencia: Record<string, Record<string, Medida>> = JSON.parse(readFileSync('scripts/referencia-clipes.json', 'utf8'))
const ids = Object.keys(elenco) as (keyof typeof elenco)[]

describe('elenco: escala, passo e gestos', () => {
  const montados = new Map<string, Awaited<ReturnType<typeof montar>>>()
  const m = async (id: keyof typeof elenco) => { if (!montados.has(id)) montados.set(id, await montar(elenco[id])); return montados.get(id)! }

  it('andar padrão do herói rebola menos que o antigo (Quick_Walk): bacia e giro de tronco menores', async () => {
    const h = await m('heroi')
    const novo = jeitoDeAndar(h, h.clipes.get(estilosAndar[0].clipe)), antigo = jeitoDeAndar(h, h.clipes.get('Quick_Walk'))
    expect(novo.bacia).toBeLessThan(antigo.bacia)
    expect(novo.tronco).toBeLessThanOrEqual(antigo.tronco / 2)
    expect(novo.passoLargura).toBeGreaterThan(antigo.passoLargura)
  }, 240_000)

  it('multidão: todo corpo tem os clipes citados, fica em pé no parado e anda sem patinar a 0,9–1,5 m/s', async () => {
    for (const [corpo, def] of Object.entries(corposFigurantes)) for (const modelo of def.modelos) {
      const x = await montar({ modelo, altura: def.altura, clipes: [...def.clipes] })
      for (const [g, lista] of Object.entries(def.gestos)) for (const c of lista as readonly string[]) expect(x.clipes.has(c), `${corpo} ${modelo} ${g} ${c}`).toBe(true)
      for (const c of def.gestos.ocioso) expect(alturaNoClipe(x, x.clipes.get(c))[0] / def.altura, `${modelo} ${c}`).toBeGreaterThanOrEqual(0.955)
      const vs = (def.gestos.andar as readonly string[]).map(c => passo(x, x.clipes.get(c)))
      for (const v of corpo === 'crianca' ? [1.0, 1.3] : [0.9, 1.45]) expect(vs.some(n => v / n >= 0.6 && v / n <= 1.6), `${modelo} ${v} m/s: ${vs.map(n => n.toFixed(2))}`).toBe(true)
    }
  }, 120_000)

  it('todo clipe citado no elenco existe no modelo ou nos pacotes dele', async () => {
    for (const id of ids) {
      const { clipes } = await m(id)
      for (const [g, lista] of Object.entries(elenco[id].gestos)) for (const c of lista as string[]) expect(clipes.has(c), `${id} ${g} ${c}`).toBe(true)
    }
  }, 240_000)

  it('a coluna inteira da Lena (3 ossos de coluna, pescoço e cabeça, qualquer convenção de nome) recebe trilha em todo clipe', async () => {
    // Lena é do Tripo desde 06/12 (Mixamo: Spine, Spine1, Spine2, Neck, Head); antes era Meshy web (Spine02…)
    const { clipes } = await m('lena')
    for (const [nome, c] of clipes) {
      const alvos = [...new Set(c.tracks.map((t: { name: string }) => t.name.split('.')[0]))] as string[]
      expect(alvos.filter(o => /spine/i.test(o)).length, `${nome} coluna`).toBeGreaterThanOrEqual(3)
      expect(alvos.some(o => /neck/i.test(o)), `${nome} pescoço`).toBe(true)
      expect(alvos.some(o => /head$/i.test(o)), `${nome} cabeça`).toBe(true)
    }
  }, 240_000)

  it('todo jeito de ficar parado em rodízio é em pé: topo da cabeça a até 4,5% da altura (nada de agachar ou abrir as pernas)', async () => {
    for (const id of ids) {
      const x = await m(id)
      for (const c of elenco[id].gestos.ocioso as readonly string[]) {
        const [menor] = alturaNoClipe(x, x.clipes.get(c))
        expect(menor / elenco[id].altura, `${id} ${c} ${menor.toFixed(2)}`).toBeGreaterThanOrEqual(0.955)
      }
    }
  }, 120_000)

  it('altura em pé (topo da cabeça, parado) igual à do elenco ±3%, abaixo da porta, e proporção entre eles', async () => {
    const alt: Record<string, number> = {}
    for (const id of ids) {
      const x = await m(id)
      const [menor, maior] = alturaNoClipe(x, x.clipes.get(elenco[id].gestos.ocioso[0]))
      expect(Math.abs(maior / elenco[id].altura - 1), `${id} ${maior}`).toBeLessThanOrEqual(0.03)
      expect(maior, id).toBeLessThanOrEqual(escala.porta.altura - 0.3)
      alt[id] = (menor + maior) / 2
    }
    // Lena adulta (~1,65 m, decisão do Caio) e Frau Hug entre 92% e 97% do herói; Mia (8 anos) entre 70% e 78%
    expect(alt.lena / alt.heroi).toBeGreaterThanOrEqual(0.92)
    expect(alt.lena / alt.heroi).toBeLessThanOrEqual(0.97)
    expect(alt.mia / alt.heroi).toBeGreaterThanOrEqual(0.70)
    expect(alt.mia / alt.heroi).toBeLessThanOrEqual(0.78)
    // todo adulto entre 1,55 m e 1,85 m em pé
    for (const id of ids) if (id !== 'mia') { expect(alt[id], id).toBeGreaterThanOrEqual(1.55); expect(alt[id], id).toBeLessThanOrEqual(1.85) }
    expect(alt.hug / alt.heroi).toBeGreaterThanOrEqual(0.92)
    expect(alt.hug / alt.heroi).toBeLessThanOrEqual(0.97)
  }, 240_000)

  it('pé sem patinar: há clipe que cobre cada velocidade do jogo com ritmo entre 0,6 e 1,6', async () => {
    const cobre = async (id: keyof typeof elenco, gestos: string[], v: number) => {
      const x = await m(id)
      const ritmos = gestos.flatMap(g => (elenco[id].gestos as Record<string, string[]>)[g] ?? []).map(c => v / passo(x, x.clipes.get(c)))
      expect(ritmos.some(r => r >= 0.6 && r <= 1.6), `${id} ${v} m/s: ${ritmos.map(r => r.toFixed(2))}`).toBe(true)
    }
    await cobre('heroi', ['andar'], escala.movimento.caminhada)
    await cobre('heroi', ['correr'], escala.movimento.corrida)
    await cobre('heroi', ['correr'], escala.movimento.caminhada * acoes.correr)
    // cada jeito de andar que o jogador escolhe anda na própria velocidade sem patinar
    const h = await m('heroi')
    for (const e of estilosAndar) {
      const r = escala.movimento.caminhada * e.ritmo / passo(h, h.clipes.get(e.clipe))
      expect(r >= 0.6 && r <= 1.6, `${e.nome} ${e.clipe} ritmo ${r.toFixed(2)}`).toBe(true)
    }
    await cobre('hug', ['andar'], rotina.velocidade)
    for (const v of [1.0, 1.4]) await cobre('lena', ['andar'], v)
    for (const v of [2.4, 2.8]) await cobre('lena', ['correr'], v)
    for (const v of [0.6, 1.2]) await cobre('mia', ['saltitar'], v)
    for (const v of [1.8, 2.8]) await cobre('mia', ['correr'], v)
    // quem faz ronda pela cidade anda na velocidade da ronda sem patinar
    for (const n of freiburg.npcs) if (n.ronda && !n.bicicleta && n.id in elenco) for (const v of [0.6 * n.ronda.velocidade, n.ronda.velocidade, 1.4 * n.ronda.velocidade]) await cobre(n.id as keyof typeof elenco, ['andar', 'carregar'], v)
  }, 240_000)

  for (const id of ids) {
    it(`${id}: cada clipe dos pacotes transferido mantém rosto, pernas e pé no chão do original`, async () => {
      const todos: Record<string, Medida> = {}
      for (const pac of elenco[id].clipes) {
      const ref = referencia[pac.split('/')[1]]
      Object.assign(todos, ref)
      // só os clipes que este personagem usa (o pacote é compartilhado)
      const usados = new Set(Object.values(elenco[id].gestos as Record<string, string[]>).flat())
      const nomes = Object.keys(ref).filter(n => usados.has(n))
      if (!nomes.length) continue
      const r = await postura(elenco[id].modelo, pac, nomes) as Record<string, Medida>
      for (const n of nomes) {
        const a = ref[n], b = r[n]
        // rosto: clipe que já vira o rosto para o lado (> 60°) mede com mais ruído; olhando para baixo (> 90°,
        // ex.: curvar para inspecionar) a direção horizontal da cabeça não se define e não entra
        // só conta virar MAIS que o original (olhar mais para a frente que o clipe de origem não é defeito)
        if (a.rostoGraus <= 90) expect(b.rostoGraus - a.rostoGraus, `${n} rosto ${a.rostoGraus}→${b.rostoGraus}`).toBeLessThanOrEqual(a.rostoGraus > 60 ? 45 : 20)
        expect(b.separacaoPernas, `${n} pernas`).toBeGreaterThanOrEqual(a.separacaoPernas * 0.6)
        expect(b.peMaisBaixoM[0], `${n} afunda`).toBeGreaterThanOrEqual(Math.min(-0.02, a.peMaisBaixoM[0] - 0.01))
        expect(b.peMaisBaixoM[1], `${n} flutua`).toBeLessThanOrEqual(a.peMaisBaixoM[1] + 0.03)
      }
      }
      const ref = todos
      // o que fica no ar por mais tempo (parado, andando, conversando) olha para a frente
      for (const g of gestosLongos) for (const c of (elenco[id].gestos as Record<string, string[]>)[g] ?? []) {
        if (ref[c]) expect(ref[c].rostoGraus, `${id} ${g} ${c}`).toBeLessThanOrEqual(55)
      }
    }, 180_000)
  }
})
