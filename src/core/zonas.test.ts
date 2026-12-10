// Zonas do repositório (07/12/2026): o mapa cobre todas as cidades, não sobrepõe cidades e os pontos
// que antes toda missão de cidade editava continuam fechados. Regras: zonas.json e AGENTS.md §2.
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ELENCO_BASE } from '../content/elenco.ts'
import { ITENS_BASE, rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { faltas, medir } from './metas.ts'
import { classificar, foraDaZona, globRegex, mapa, sobreposicoes, zonaDe } from '../../scripts/zonas.mjs'

const m = mapa()
const andar = (dir: string): string[] => readdirSync(dir).flatMap(n => {
  const f = join(dir, n)
  return statSync(f).isDirectory() ? (n === 'node_modules' ? [] : andar(f)) : [f]
})

describe('zonas do repositório', () => {
  it('cada cidade do mundo tem a sua zona, e só elas', () => {
    const zonasCidade = Object.keys(m.zonas).filter(z => z.startsWith('cidade:')).map(z => z.slice('cidade:'.length))
    expect(zonasCidade.sort()).toEqual(Object.keys(world.cities).sort())
    for (const [id, c] of Object.entries(world.cities)) expect(m.zonas[`cidade:${id}`].idiomas, id).toContain(c.content.lang)
  })

  it('glob: ** atravessa pastas, * fica dentro de uma', () => {
    expect(globRegex('src/**/cairo-*.test.ts').test('src/core/conversa/cairo-revisao.test.ts')).toBe(true)
    expect(globRegex('src/**/cairo-*.test.ts').test('src/core/cairo-mapa.test.ts')).toBe(true)
    expect(globRegex('src/content/cairo-*').test('src/content/cairo-mapa.ts')).toBe(true)
    expect(globRegex('src/content/cairo-*').test('src/content/x/cairo-mapa.ts')).toBe(false)
    expect(globRegex('**').test('qualquer/coisa.md')).toBe(true)
  })

  it('arquivos conhecidos caem na zona certa', () => {
    expect(zonaDe('src/content/cairo-mapa.ts', m)).toBe('cidade:cairo')
    expect(zonaDe('src/content/cairo-elenco.ts', m)).toBe('cidade:cairo')
    expect(zonaDe('src/content/conversa/xian.ts', m)).toBe('cidade:xian')
    expect(zonaDe('src/content/kyoto-licoes/licao-02.ts', m)).toBe('cidade:kyoto')
    expect(zonaDe('src/content/curriculo/fr.ts', m)).toBe('cidade:strasbourg')
    expect(zonaDe('docs/curriculo/matriz-de.md', m)).toBe('cidade:freiburg')
    expect(zonaDe('scripts/dados/regua/arz.json', m)).toBe('cidade:cairo')
    expect(zonaDe('public/voz/manifest/kyoto.json', m)).toBe('cidade:kyoto')
    expect(zonaDe('public/voz/hug-zjgggl.mp3', m)).toBe('livre')
    expect(zonaDe('src/core/game.ts', m)).toBe('motor')
    expect(zonaDe('src/core/turista.test.ts', m)).toBe('motor')
    expect(zonaDe('src/cliente2d/main.ts', m)).toBe('cliente2d')
    expect(zonaDe('src/cliente2d/mapa/dublin.ts', m)).toBe('cliente2d')
    expect(zonaDe('src/cliente2d/bundle.test.ts', m)).toBe('cliente2d')
    expect(zonaDe('2d/index.html', m)).toBe('cliente2d')
    expect(zonaDe('public/2d/tiles.png', m)).toBe('cliente2d')
    expect(zonaDe('src/cliente3d/main.ts', m)).toBe('cliente3d')
    expect(zonaDe('src/cliente3d/render3d.ts', m)).toBe('cliente3d')
    expect(zonaDe('src/cliente3d/auditoria-3d.test.ts', m)).toBe('cliente3d')
    expect(zonaDe('3d/index.html', m)).toBe('cliente3d')
    expect(zonaDe('public/3d/props.json', m)).toBe('cliente3d')
    expect(zonaDe('index.html', m)).toBe('motor')
    expect(zonaDe('src/content/elenco.ts', m)).toBe('comum')
    expect(zonaDe('zonas.json', m)).toBe('comum')
    expect(foraDaZona(['src/content/cairo-mapa.ts', 'public/voz/x.mp3', 'src/core/game.ts'], 'cidade:cairo', m)).toEqual(['src/core/game.ts'])
    expect(foraDaZona(['src/cliente2d/main.ts', '2d/index.html', 'public/2d/tiles.png', 'docs/evidencias/issue-999/ok.txt'], 'cliente2d', m)).toEqual([])
    expect(foraDaZona(['src/cliente2d/main.ts', 'src/render/scene.ts', 'index.html'], 'cliente2d', m)).toEqual(['src/render/scene.ts', 'index.html'])
    expect(foraDaZona(['src/cliente3d/main.ts', '3d/index.html', 'public/3d/props.json', 'docs/evidencias/issue-1060/ok.txt'], 'cliente3d', m)).toEqual([])
    expect(foraDaZona(['src/cliente3d/main.ts', 'src/render/scene.ts', '2d/index.html'], 'cliente3d', m)).toEqual(['src/render/scene.ts', '2d/index.html'])
    expect(Object.keys(classificar(['src/content/xian.ts', 'src/ui/hud.ts', 'src/cliente2d/main.ts', 'src/cliente3d/main.ts'], m)).sort()).toEqual(['cidade:xian', 'cliente2d', 'cliente3d', 'motor'])
  })

  it('zona cliente2d é paralela e fica antes de motor e comum', () => {
    const chaves = Object.keys(m.zonas)
    expect(m.zonas.cliente2d.paralelo).toBe(true)
    expect(m.zonas.cliente2d.arquivos).toEqual(['src/cliente2d/**', '2d/**', 'public/2d/**'])
    expect(chaves.indexOf('cliente2d')).toBeLessThan(chaves.indexOf('motor'))
    expect(chaves.indexOf('cliente2d')).toBeLessThan(chaves.indexOf('comum'))
  })

  it('zona cliente3d é paralela e fica logo após cliente2d, antes de motor e comum', () => {
    const chaves = Object.keys(m.zonas)
    expect(m.zonas.cliente3d.paralelo).toBe(true)
    expect(m.zonas.cliente3d.arquivos).toEqual(['src/cliente3d/**', '3d/**', 'public/3d/**'])
    expect(chaves.indexOf('cliente3d')).toBe(chaves.indexOf('cliente2d') + 1)
    expect(chaves.indexOf('cliente3d')).toBeLessThan(chaves.indexOf('motor'))
    expect(chaves.indexOf('cliente3d')).toBeLessThan(chaves.indexOf('comum'))
  })

  it('nenhum arquivo do repositório cai em duas cidades', () => {
    const arquivos = ['src', 'docs/curriculo', 'scripts', 'public/voz/manifest', 'server']
      .flatMap(d => andar(d)).map(f => f.split('\\').join('/'))
    expect(sobreposicoes(arquivos, m)).toEqual([])
  })

  it('a fila por metas manda a zona da cidade em cada item', () => {
    for (const [id, c] of Object.entries(world.cities)) {
      for (const it of faltas(id, c.content.name ?? id, medir(c.map, c.content, Object.keys(FICHAS[id] ?? {}).length))) {
        expect(it.zona).toBe(`cidade:${id}`)
        expect(m.zonas[it.zona]).toBeDefined()
      }
    }
  })

  it('elenco antigo congelado: morador novo vai em src/content/<cidade>-elenco.ts', () => {
    // Se este teste falhou porque você acrescentou um morador aqui, mova-o para o elenco da cidade dele.
    expect(Object.keys(ELENCO_BASE)).toEqual(["heroi","hug","lena","mia","hoffmann","yilmaz","meier","joris","sommer","lenz","seidel","vogt","haruto","tanaka","mei","laoma","xiaoyun","laobai","yangayi","laozhou","hejie","liushifu","aqiang","fangli","sujing","sayyid","hasan","salma","nadia","karim","tarek","nico","selin","fumiko","kazuo","daiki","ana","roux","henri","mathis","lucie","bastien","odile","colette","etienne","marguerite"])
  })
  it('itens: a base fica congelada; item novo vai em src/content/<cidade>-itens.ts', () => {
    // Antes toda missão de cidade acrescentava o seu item no fim de rpg.ts › items e as cidades colidiam.
    expect(ITENS_BASE.map(i => i.id)).toEqual(["brezel","laugenstange","nusszopf","tuete","schiffle","lenda-baechle","croissant","shai","pain","cafe-fr","tarte-flambee","jus-pomme","carte-horloge","dango","paomo","cancao-alsacia","dedicatoria-ill","bilhete-trem","carta-weber","mot-roux","wanderbuch-dedicace-henri","wanderbuch-tampon-roux","partition-ponts","baguette-henri","gravure-cathedrale","carte-kammerzell","kougelhopf-theo","tarte-fournee","recado-henri","livro-alsacia","bestellzettel-hug","honig","mel-floresta","vela-madeira","pao-mel","wanderbuch","kiesel-rhein","foto-krokodil","wanderbuch-stempel-sommer","notiz-lenz","wanderbuch-stempel-hug","wanderbuch-stempel-vogt","wanderbuch-stempel-lenz","brief-joris","karte-ana","wanderbuch-stempel-henri","mein-schiffle","kaffee","birne","karte-haruto","apfel","bergkaese","medalha-barco-salvo","medalha-stammkunde","medalha-boato","medalha-stammtisch","medalha-opa-trick","medalha-eigenes-boot","medalha-gastgeber","medalha-du","medalha-rhein","elo-de-bronze","elo-de-prata","elo-de-ouro","elo-de-platina","elo-de-diamante","elo-de-mestre","elo-de-grao-mestre","elo-de-desafiante","elo-fr-bronze","elo-fr-prata","elo-fr-ouro","elo-fr-platina","elo-fr-diamante","elo-fr-mestre","elo-fr-grao-mestre","elo-fr-desafiante","medalha-stempelkarte","medalha-gemerkt","stempelkarte-hug","mapa-praca","roteiro-camille"])
    const ids = rpg.items.map(i => i.id)
    expect(new Set(ids).size, 'id de item repetido').toBe(ids.length)
    expect(zonaDe('src/content/cairo-itens.ts', m)).toBe('cidade:cairo')
  })
})
