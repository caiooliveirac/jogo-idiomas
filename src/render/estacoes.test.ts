// Cinco estações com identidade própria, sem navegador: geometria, paleta, cobertura, mobiliário e
// letreiro distintos (não é o mesmo prédio com letreiro trocado), árabe RTL no Cairo, chão em y = 0,
// escala do herói e desenho dentro da pegada física (core/estacoes.ts). Modelos pintados: se existirem,
// têm crédito com sha256, frente/medidas lidas por scripts/frente.mjs e cabem no orçamento do celular.
import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { world } from '../content/world.ts'
import { ESTACOES_VISUAIS } from '../content/estacoes.ts'
import { PAVILHOES, stationSolids } from '../core/estacoes.ts'
import { escala } from '../core/escala.ts'
import { montarEstacao, montarEstacoes } from './estacao.ts'

const IDS = ['freiburg', 'strasbourg', 'kyoto', 'cairo', 'xian'] as const
const montar = (id: string) => { const g = montarEstacao(PAVILHOES[id], ESTACOES_VISUAIS[id]); g.updateMatrixWorld(true); return g }
const caixaDe = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o)
const nomes = (o: THREE.Object3D) => { const s = new Set<string>(); o.traverse(c => { if (c.name) s.add(c.name) }); return s }
const contar = (o: THREE.Object3D, nome: string) => { let n = 0; o.traverse(c => { if (c.name === nome) n++ }); return n }

describe('estações: identidade cultural', () => {
  const grupos = Object.fromEntries(IDS.map(id => [id, montar(id)]))

  it('cada cidade tem cobertura, entrada e paleta próprias', () => {
    const v = IDS.map(id => ESTACOES_VISUAIS[id])
    expect(new Set(v.map(e => e.cobertura)).size).toBe(5)
    expect(new Set(v.map(e => e.entrada)).size).toBe(5)
    expect(new Set(v.map(e => e.paleta.parede)).size).toBe(5)
    expect(new Set(v.map(e => e.paleta.placaFundo + e.paleta.placaTexto)).size).toBe(5)
    expect(new Set(v.map(e => e.kit.slice().sort().join())).size).toBe(5)
    for (const e of v) expect(e.tracos).toHaveLength(3)
  })

  it('silhuetas diferentes: peças-assinatura de cada cidade só aparecem nela', () => {
    const assinatura: Record<string, string[]> = {
      freiburg: ['estacao-marquise', 'estacao-torre', 'estacao-bicicletario'],
      strasbourg: ['estacao-bolha-vidro', 'estacao-costela', 'estacao-frontao'],
      kyoto: ['estacao-trelica', 'estacao-portico-geometrico', 'estacao-bilheteria'],
      cairo: ['estacao-arco-pontudo', 'estacao-ablaq', 'estacao-cupula', 'estacao-muxarabi'],
      xian: ['telhado-estacao-beiral', 'feiyan', 'estacao-coluna', 'entrance-lantern'],
    }
    for (const id of IDS) for (const peca of assinatura[id]) expect(nomes(grupos[id]).has(peca), `${id} ${peca}`).toBe(true)
    const exclusivas = ['estacao-marquise', 'estacao-bolha-vidro', 'estacao-portico-geometrico', 'estacao-arco-pontudo', 'estacao-ablaq', 'estacao-cupula', 'telhado-estacao-beiral', 'estacao-muxarabi']
    for (const peca of exclusivas) expect(IDS.filter(id => nomes(grupos[id]).has(peca)), peca).toHaveLength(1)
    // contorno (caixa envolvente) e contagem de malhas também diferem
    const contorno = IDS.map(id => caixaDe(grupos[id]).getSize(new THREE.Vector3()).toArray().map(n => n.toFixed(1)).join('x'))
    expect(new Set(contorno).size).toBe(5)
    const malhas = IDS.map(id => { let n = 0; grupos[id].traverse(c => { if ((c as THREE.Mesh).isMesh) n++ }); return n })
    expect(new Set(malhas).size).toBe(5)
  })

  it('kit comum em todas: plataforma, bancos, relógio, letreiro e luz que acende à noite', () => {
    for (const id of IDS) {
      const g = grupos[id], vis = ESTACOES_VISUAIS[id]
      expect(contar(g, 'estacao-plataforma'), id).toBe(1)
      expect(contar(g, 'estacao-banco'), id).toBe(vis.bancos)
      expect(contar(g, 'estacao-relogio'), id).toBe(1)
      expect(contar(g, 'placa-estacao'), id).toBe(1)
      expect(contar(g, 'entrance-lantern'), id).toBeGreaterThanOrEqual(2)
      g.traverse(c => { if (c.name === 'entrance-lantern') expect(((c as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity).toBeGreaterThan(0) })
    }
  })

  it('letreiros na escrita local; Cairo em árabe da direita para a esquerda, CJK em Kyoto e Xi\'an', () => {
    const placa = (id: string) => grupos[id].getObjectByName('placa-estacao')!.userData
    expect(placa('freiburg').texto).toBe('Hauptbahnhof')
    expect(placa('strasbourg').texto).toBe('Gare de Strasbourg')
    expect(placa('kyoto')).toMatchObject({ texto: '京都駅', fonte: 'cjk', direcao: 'ltr' })
    expect(placa('xian')).toMatchObject({ texto: '西安站', fonte: 'cjk', direcao: 'ltr' })
    expect(placa('cairo')).toMatchObject({ texto: 'محطة مصر', fonte: 'arabe', direcao: 'rtl' })
    // o rótulo do mapa (painel/viagem) continua o mesmo: o letreiro é só visual
    for (const id of ['freiburg', 'kyoto', 'cairo', 'xian']) expect(world.cities[id].map.stations![0].label).toBe(placa(id).texto)
  })

  it('chão em y = 0, escala de prédio para o herói de 1,74 m e porta do tamanho dele', () => {
    for (const id of IDS) {
      const b = caixaDe(grupos[id])
      expect(b.min.y, id).toBeGreaterThanOrEqual(-1e-6)
      expect(b.min.y, id).toBeLessThan(0.01)
      const alt = b.max.y - b.min.y
      expect(alt / escala.adulto.altura, id).toBeGreaterThan(2.5)
      expect(alt / escala.adulto.altura, id).toBeLessThan(5.5)
      // assento do banco na altura de banco
      const banco = grupos[id].getObjectByName('estacao-banco')!
      expect(caixaDe(banco).max.y, id).toBeGreaterThan(escala.mobiliario.banco)
      expect(caixaDe(banco).max.y, id).toBeLessThan(escala.mobiliario.banco + 0.6)
    }
  })

  it('desenho dentro da pegada física (só beiral/marquise avançam sobre a calçada, acima da cabeça)', () => {
    for (const id of IDS) {
      const pav = PAVILHOES[id], g = grupos[id]
      const kit = caixaDe(g.getObjectByName('estacao-kit')!)
      const folga = 0.05
      expect(kit.min.x, id).toBeGreaterThanOrEqual(pav.centro.x - pav.w / 2 - folga)
      expect(kit.max.x, id).toBeLessThanOrEqual(pav.centro.x + pav.w / 2 + folga)
      expect(kit.min.z, id).toBeGreaterThanOrEqual(pav.centro.z - pav.d / 2 - folga)
      expect(kit.max.z, id).toBeLessThanOrEqual(pav.centro.z + pav.d / 2 + folga)
      // o que passa da pegada na altura do corpo do herói é só vidro/beiral acima de 2,2 m ou nada
      const fora: string[] = []
      g.traverse(c => {
        if (!(c as THREE.Mesh).isMesh) return
        const b = caixaDe(c)
        const saiu = b.min.x < pav.centro.x - pav.w / 2 - folga || b.max.x > pav.centro.x + pav.w / 2 + folga ||
          b.min.z < pav.centro.z - pav.d / 2 - folga || b.max.z > pav.centro.z + pav.d / 2 + folga
        if (saiu && b.min.y < 2.2) fora.push(c.name || (c.parent?.name ?? '?'))
      })
      expect(fora, id).toEqual([])
      const b = caixaDe(g), m = world.cities[id].map
      expect(b.min.x).toBeGreaterThanOrEqual(m.bounds.minX); expect(b.max.x).toBeLessThanOrEqual(m.bounds.maxX)
      expect(b.min.z).toBeGreaterThanOrEqual(m.bounds.minZ); expect(b.max.z).toBeLessThanOrEqual(m.bounds.maxZ)
    }
  })

  it('a fachada (letreiro) fica do lado do ponto da estação', () => {
    for (const id of IDS) {
      const st = world.cities[id].map.stations![0].at, pav = PAVILHOES[id]
      const p = grupos[id].getObjectByName('placa-estacao')!.getWorldPosition(new THREE.Vector3())
      const antes = Math.hypot(st.x - pav.centro.x, st.z - pav.centro.z)
      expect(Math.hypot(st.x - p.x, st.z - p.z), id).toBeLessThan(antes)
    }
  })
})

describe('montarEstacoes', () => {
  it('monta uma por mapa, sem pedir modelo que não existe (nenhum 404 no celular)', async () => {
    const pedidos: string[] = []
    for (const id of IDS) {
      const root = new THREE.Group()
      const r = montarEstacoes(world.cities[id].map, root, async nome => { pedidos.push(nome); return null })
      expect(r.grupos.map(g => g.name)).toEqual([`estacao:${id}`])
      expect(r.carregamentos).toHaveLength(ESTACOES_VISUAIS[id].modelo ? 1 : 0)
      await Promise.all(r.carregamentos)
    }
    expect(pedidos).toEqual(IDS.flatMap(id => ESTACOES_VISUAIS[id].modelo ? [ESTACOES_VISUAIS[id].modelo] : []))
  })

  it('quando o .glb chega, só a casca some; letreiro, luz e bancos ficam; falha mantém o diorama', async () => {
    const vis = ESTACOES_VISUAIS.kyoto, antes = vis.modelo
    try {
      vis.modelo = 'kyoto-estacao'
      const root = new THREE.Group()
      const giros: number[] = []
      const r = montarEstacoes(world.cities.kyoto.map, root, async (_n, _x, _z, w, d, giro) => {
        giros.push(giro ?? 0); expect([w, d]).toEqual([PAVILHOES.kyoto.w, PAVILHOES.kyoto.d])
        const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1))); return g
      })
      expect(await Promise.all(r.carregamentos)).toEqual([true])
      const est = r.grupos[0]
      expect(est.getObjectByName('estacao-casca')!.visible).toBe(false)
      expect(est.getObjectByName('estacao-kit')!.visible).toBe(true)
      expect(root.getObjectByName('estacao-modelo:kyoto')).toBeTruthy()
      expect(giros).toEqual([Math.PI / 2])

      const root2 = new THREE.Group()
      const r2 = montarEstacoes(world.cities.kyoto.map, root2, async () => { throw new Error('rede') })
      expect(await Promise.all(r2.carregamentos)).toEqual([false])
      expect(r2.grupos[0].getObjectByName('estacao-casca')!.visible).toBe(true)
    } finally { vis.modelo = antes }
  })

  it('sólido físico cobre o desenho em cada mapa', () => {
    for (const id of IDS) expect(stationSolids(world.cities[id].map)).toHaveLength(1)
  })
})

describe('modelos pintados das estações (public/modelos)', () => {
  const creditos = readFileSync('public/modelos/CREDITOS.md', 'utf8')
  for (const id of IDS) {
    const nome = `${id}-estacao`
    const arquivo = `public/modelos/${nome}.glb`
    const declarado = ESTACOES_VISUAIS[id].modelo
    it(`${nome}: declarado ⇔ existe; com crédito, sha256, medidas e orçamento`, async () => {
      expect(Boolean(declarado), `${id}: modelo declarado sem arquivo ou arquivo sem declaração`).toBe(existsSync(arquivo))
      if (!declarado) return
      expect(declarado).toBe(nome)
      const buf = readFileSync(arquivo)
      expect(buf.byteLength, 'orçamento do celular').toBeLessThanOrEqual(2.5 * 1024 * 1024)
      expect(statSync(arquivo).size).toBe(buf.byteLength)
      const sha = createHash('sha256').update(buf).digest('hex')
      expect(creditos, `${nome}.glb sem sha256 em CREDITOS.md`).toContain(sha)
      const { frente } = await import('../../scripts/frente.mjs' as string) as { frente: (f: string) => Promise<{ lado: string; tamanho: number[] }> }
      const med = await frente(arquivo)
      expect(med.tamanho.every(n => n > 0)).toBe(true)
      expect(med.lado).toBe(ESTACOES_VISUAIS[id].frenteModelo ?? '+z')
    })
  }
})
