// Gate de pipeline visual e rastreabilidade para 25 cidades (issue #807 / missão #802):
// (a) caixas procedurais (sem `modelo`) nunca contam como marcos realistas em medir();
// (b) todo modelo arquitetônico declarado no world/estações existe em public/modelos/<nome>.glb com SHA256 válido em CREDITOS.md;
// (c) skill jogo-cidade-visual cobre preflight, fluxo de fidelidade, bloqueio artístico e rastreabilidade dentro do teto de peso.mjs.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ESTACOES_VISUAIS } from '../content/estacoes.ts'
import { world } from '../content/world.ts'
import type { MapData } from './map.ts'
import { medir } from './metas.ts'
import type { CityContent } from './types.ts'

const conteudoBase: CityContent = {
  ...world.cities.dublin.content,
  npcs: [],
  fios: [],
}

function mapaBase(boxes: MapData['boxes']): MapData {
  return {
    bounds: { minX: -40, maxX: 40, minZ: -40, maxZ: 40 },
    ground: '#777777',
    boxes,
    props: [],
    anchors: { start: { x: 0, z: 0 } },
    labels: [],
  }
}

describe('pipeline visual e rastreabilidade (25 cidades)', () => {
  it('caixas apenas procedurais (sem modelo) nunca contam como marcos realistas em medir()', () => {
    const semModelo = mapaBase([
      { x: 0, z: 0, w: 12, d: 8, h: 10, color: '#9a3b2e', name: 'Temple Bar', kind: 'pub-dublin' },
      { x: 18, z: 0, w: 16, d: 6, h: 5, color: '#cfd4d8', name: "Ha'penny Bridge", kind: 'ponte-dublin' },
      { x: -18, z: 0, w: 14, d: 10, h: 12, color: '#c4b8a4', name: 'Trinity College', kind: 'portico-dublin' },
      { x: 0, z: 18, w: 10, d: 10, h: 16, color: '#8f8a82', name: 'Dublin Castle', kind: 'torre-dublin' },
      { x: 0, z: -18, w: 12, d: 8, h: 9, color: '#b56c50', name: 'Georgiana', kind: 'georgiana' },
      { x: 14, z: 14, w: 8, d: 6, h: 7, color: '#d0c4b2', name: 'Casa comum', kind: 'casa' },
    ])
    const mSem = medir(semModelo, conteudoBase)
    expect(mSem.marcos).toBe(0)
    expect(mSem.nomes.marcos).toEqual([])

    const comUmMarco = mapaBase([
      ...semModelo.boxes,
      {
        x: 24, z: 24, w: 14, d: 10, h: 12, color: '#b56c50', name: 'Marco real',
        modelo: { nome: 'kaufhaus', giro: 0 },
      },
    ])
    const mCom = medir(comUmMarco, conteudoBase)
    expect(mCom.marcos).toBe(1)
    expect(mCom.nomes.marcos).toEqual(['kaufhaus'])

    // Em todas as cidades reais, nenhum marco contado pode vir de caixa sem `modelo`.
    for (const [id, city] of Object.entries(world.cities)) {
      const m = medir(city.map, city.content)
      const declarados = new Set(
        city.map.boxes
          .filter(b => b.modelo && !b.parteDe && b.kind !== 'barraca')
          .map(b => b.modelo!.nome),
      )
      expect(m.marcos, id).toBe(declarados.size)
      expect(new Set(m.nomes.marcos), id).toEqual(declarados)
    }
  })

  it('todos os modelos arquitetônicos declarados no world e estações possuem .glb e SHA256 válido em CREDITOS.md', () => {
    const creditosPath = 'public/modelos/CREDITOS.md'
    expect(existsSync(creditosPath)).toBe(true)
    const creditos = readFileSync(creditosPath, 'utf8')
    const shasPorArquivo = new Map<string, string[]>()
    for (const line of creditos.split(/\r?\n/)) {
      const m = line.match(/^\|\s*([^\s|]+\.glb)\s*\|(.*)$/)
      if (!m) continue
      const shas = [...m[2].matchAll(/\b[0-9a-f]{64}\b/gi)].map(x => x[0].toLowerCase())
      shasPorArquivo.set(m[1], [...(shasPorArquivo.get(m[1]) ?? []), ...shas])
    }

    const declarados = new Map<string, string[]>()
    const registrar = (nome: string, origem: string) => {
      if (!declarados.has(nome)) declarados.set(nome, [])
      declarados.get(nome)!.push(origem)
    }
    for (const [cityId, city] of Object.entries(world.cities)) {
      for (const box of city.map.boxes) {
        if (box.modelo?.nome) registrar(box.modelo.nome, `${cityId}:boxes.modelo`)
        for (const k of box.kit ?? []) registrar(k, `${cityId}:boxes.kit`)
      }
      for (const k of city.map.kitCasas ?? []) registrar(k, `${cityId}:kitCasas`)
      for (const enf of city.map.enfeites ?? []) registrar(enf.nome, `${cityId}:enfeites`)
      for (const prop of city.map.props) {
        if (prop.modelo?.nome) registrar(prop.modelo.nome, `${cityId}:props.modelo`)
      }
    }
    for (const [cityId, est] of Object.entries(ESTACOES_VISUAIS)) {
      if (est.modelo) registrar(est.modelo, `${cityId}:ESTACOES_VISUAIS`)
    }

    expect(declarados.size).toBeGreaterThan(0)
    for (const [nome, origens] of declarados) {
      const rel = `${nome}.glb`
      const caminho = `public/modelos/${rel}`
      expect(existsSync(caminho), `${rel} ausente (${origens.join(', ')})`).toBe(true)
      expect(statSync(caminho).size, `${rel} vazio`).toBeGreaterThan(0)
      const shaReal = createHash('sha256').update(readFileSync(caminho)).digest('hex')
      const shas = shasPorArquivo.get(rel) ?? []
      expect(shas.length, `${rel} sem SHA256 em CREDITOS.md`).toBeGreaterThan(0)
      expect(shas, `${rel} com SHA256 divergente em CREDITOS.md`).toContain(shaReal)
    }
  })

  it('skill jogo-cidade-visual cobre preflight, bloqueio artístico e rastreabilidade para 25 cidades dentro do teto de peso.mjs', () => {
    const skillPath = '.claude/skills/jogo-cidade-visual/SKILL.md'
    const skill = readFileSync(skillPath, 'utf8')
    const bytes = Buffer.byteLength(skill, 'utf8')
    expect(bytes).toBeLessThanOrEqual(2560)

    // Preflight (acesso efetivo ao Tripo + saldo/teto de orçamento)
    expect(skill).toMatch(/preflight/i)
    expect(skill).toMatch(/Tripo/i)
    expect(skill).toMatch(/saldo|orçamento/i)

    // Fluxo obrigatório com otimização mobile e validação humana
    expect(skill).toMatch(/foto real licenciada/i)
    expect(skill).toMatch(/acervo/i)
    expect(skill).toMatch(/conceito diorama/i)
    expect(skill).toMatch(/10k/i)
    expect(skill).toMatch(/1024\s*px/i)
    expect(skill).toMatch(/LOD/i)
    expect(skill).toMatch(/preload/i)
    expect(skill).toMatch(/preview/i)

    // Bloqueio artístico explícito e anti-placeholder
    expect(skill).toMatch(/bloqueio artístico/i)
    expect(skill).toMatch(/placeholder/i)

    // Rastreabilidade padronizada para 25 cidades
    expect(skill).toMatch(/25 cidades/i)
    expect(skill).toContain('public/modelos/<cidade>-*.glb')
    expect(skill).toContain('CREDITOS.md')
    expect(skill).toMatch(/SHA256/i)
    expect(skill).toContain('arte/cidades/<cidade>/rua.json')

    // Espelho de orientação em docs/oficina-visual.md
    const oficina = readFileSync('docs/oficina-visual.md', 'utf8')
    expect(oficina).toMatch(/preflight|pré-distribuição/i)
    expect(oficina).toMatch(/bloqueio artístico/i)
    expect(oficina).toContain('public/modelos/<cidade>-*.glb')
    expect(oficina).toContain('CREDITOS.md')
  })
})
