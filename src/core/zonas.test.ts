import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { CIDADES, indiceDeCenas, relatorioZonas, zonaDe } from './zonas.ts'

const rastreados = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean)
const cenas = indiceDeCenas(rastreados)

describe('zonas do repositório (docs/zonas.md)', () => {
  it('arquivo com nome de uma cidade nunca cai na zona de outra', () => {
    for (const f of rastreados.filter(f => f.startsWith('src/') || f.startsWith('public/modelos/'))) {
      const z = zonaDe(f)
      const outras = CIDADES.filter(c => !z.endsWith(c) && f.split('/').pop()!.startsWith(`${c}-`))
      expect(outras, `${f} → ${z}`).toEqual([])
    }
  })

  it('conteúdo, conversa, currículo e contagens de cada cidade ficam na zona dela', () => {
    expect(zonaDe('src/content/cairo-mapa.ts')).toBe('cidade:cairo')
    expect(zonaDe('src/content/conversa/strasbourg.ts')).toBe('cidade:strasbourg')
    expect(zonaDe('src/content/curriculo/arz.ts')).toBe('cidade:cairo')
    expect(zonaDe('src/content/curriculo/fr.ts')).toBe('cidade:strasbourg')
    expect(zonaDe('src/content/contagens/xian.ts')).toBe('cidade:xian')
    expect(zonaDe('src/content/kyoto-licoes/licao-13.ts')).toBe('cidade:kyoto')
    expect(zonaDe('src/render/egito.ts')).toBe('cidade:cairo')
    expect(zonaDe('public/modelos/interior/ahwa_mesa.glb')).toBe('cidade:cairo')
    expect(zonaDe('src/core/conversa/xian-revisao-524.test.ts')).toBe('cidade:xian')
    expect(zonaDe('src/content/multidao-cairo.ts')).toBe('cidade:cairo')
    // teste da cena é da cidade da cena (src/content/<cidade>-<cena>.ts)
    expect(zonaDe('src/core/gulou.test.ts', cenas)).toBe('cidade:xian')
    expect(zonaDe('src/core/horloge.test.ts', cenas)).toBe('cidade:strasbourg')
  })

  it('motor de NPC, motor e registros compartilhados têm zona própria', () => {
    expect(zonaDe('src/core/conversa/motor.ts')).toBe('motor-npc')
    expect(zonaDe('server/app.ts')).toBe('motor-npc')
    expect(zonaDe('src/core/game.ts')).toBe('motor')
    expect(zonaDe('src/render/scene.ts')).toBe('motor')
    expect(zonaDe('src/content/elenco.ts')).toBe('compartilhado')
    expect(zonaDe('src/content/desafios.ts')).toBe('compartilhado')
    expect(zonaDe('src/core/turista.test.ts')).toBe('compartilhado')
    expect(zonaDe('docs/curriculo/matriz.md')).toBe('gerado')
  })

  it('relatório: duas cidades no mesmo diff é mistura; cidade + motor é sair da zona', () => {
    expect(relatorioZonas(['src/content/cairo-mapa.ts', 'src/content/contagens/cairo.ts'])).toMatchObject({ cidades: ['cairo'], misturou: false, foraDaCidade: [] })
    expect(relatorioZonas(['src/content/cairo-mapa.ts', 'src/content/strasbourg.ts']).misturou).toBe(true)
    expect(relatorioZonas(['src/content/kyoto-mapa.ts', 'src/core/game.ts']).foraDaCidade).toEqual(['src/core/game.ts'])
  })
})
