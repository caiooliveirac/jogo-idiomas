import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FICHAS_DUBLIN } from '../content/conversa/dublin.ts'
import {
  alvoInterativoAFrente,
  DELTA_DIRECAO,
  ehCaminhavel,
  listarTodosNpcs,
  MAPAS_DUBLIN_2D,
  NPCS_DUBLIN_2D,
  obterMapa,
  obterNpcNoTile,
  obterObjetoNoTile,
  obterPortalNoTile,
  obterTile,
  SPAWN_INICIAL,
  tentarMover,
  TILE_SIZE,
  TILES_META,
  TILES_VALIDOS,
  type Direcao,
  type MapaId,
  type TileId,
} from './mapa.ts'
import {
  assinaturaSprite,
  desenharSprite,
  LICENCA_SPRITES,
  OBJETOS_SPRITES,
  obterRetratoNpc,
  obterSpriteJogador,
  obterSpriteNpc,
  obterSpriteObjeto,
  obterSpriteTile,
  RETRATOS_NPCS,
  SPRITE_JOGADOR,
  SPRITES_NPCS,
  TAMANHO_SPRITE,
  TILES_ANIMADOS,
  TILES_SPRITES,
  type ContextoDesenho2D,
} from './sprites.ts'

interface EstadoBfs {
  mapa: MapaId
  x: number
  y: number
}

const DIRECOES: readonly Direcao[] = ['norte', 'sul', 'leste', 'oeste']

function chaveEstado(mapa: MapaId, x: number, y: number): string {
  return `${mapa}:${x},${y}`
}

/** BFS sobre todos os 3 mapas ligados por portais a partir do spawn inicial. */
function explorarAlcancaveis(inicio: EstadoBfs): Set<string> {
  const visitados = new Set<string>()
  const fila: EstadoBfs[] = [inicio]
  visitados.add(chaveEstado(inicio.mapa, inicio.x, inicio.y))

  while (fila.length > 0) {
    const atual = fila.shift()!
    for (const dir of DIRECOES) {
      const prox = tentarMover(atual.mapa, atual.x, atual.y, dir)
      if (!prox.moveu) continue
      const chave = chaveEstado(prox.mapa, prox.x, prox.y)
      if (visitados.has(chave)) continue
      visitados.add(chave)
      fila.push({ mapa: prox.mapa, x: prox.x, y: prox.y })
    }
  }

  return visitados
}

function temTileAdjacenteAlcancavel(
  alcancaveis: Set<string>,
  mapa: MapaId,
  x: number,
  y: number,
): boolean {
  return DIRECOES.some((dir) => {
    const { dx, dy } = DELTA_DIRECAO[dir]
    return alcancaveis.has(chaveEstado(mapa, x + dx, y + dy))
  })
}

describe('Cliente 2D · Mapa de Dublin (estrutura, portais e conectividade)', () => {
  it('todas as grades são retangulares, têm dimensões coerentes, só usam tiles válidos e o spawn é caminhável', () => {
    expect(TILE_SIZE).toBe(16)
    expect(Object.keys(MAPAS_DUBLIN_2D).sort()).toEqual([
      'exterior',
      'interior-connolly',
      'interior-lantern',
    ])

    for (const mapa of Object.values(MAPAS_DUBLIN_2D)) {
      expect(mapa.grade.length).toBe(mapa.altura)
      expect(mapa.largura).toBeGreaterThanOrEqual(10)
      expect(mapa.altura).toBeGreaterThanOrEqual(8)

      for (let y = 0; y < mapa.altura; y++) {
        expect(mapa.grade[y].length).toBe(mapa.largura)
        for (let x = 0; x < mapa.largura; x++) {
          const tile = mapa.grade[y][x]
          expect(TILES_VALIDOS.has(tile)).toBe(true)
        }
      }
    }

    expect(ehCaminhavel(SPAWN_INICIAL.mapa, SPAWN_INICIAL.x, SPAWN_INICIAL.y)).toBe(true)
    expect(obterPortalNoTile(SPAWN_INICIAL.mapa, SPAWN_INICIAL.x, SPAWN_INICIAL.y)).toBeNull()
  })

  it('todos os portais são bidirecionais e desembocam em tiles caminháveis adjacentes/seguros sem loop infinito', () => {
    const todosPortais = Object.values(MAPAS_DUBLIN_2D).flatMap((m) =>
      m.portais.map((portal) => ({ origem: m.id, portal })),
    )

    // exterior <-> interior-connolly e exterior <-> interior-lantern = 4 portais
    expect(todosPortais.length).toBe(4)

    for (const { origem, portal } of todosPortais) {
      // Origem do portal é tile caminhável (sem NPC ou objeto sólido)
      expect(ehCaminhavel(origem, portal.x, portal.y)).toBe(true)

      // Destino existe, é caminhável e NÃO é outro portal (evita loop infinito de teleporte)
      const mapaDest = obterMapa(portal.destinoMapa)
      expect(ehCaminhavel(mapaDest, portal.destinoX, portal.destinoY)).toBe(true)
      expect(obterPortalNoTile(mapaDest, portal.destinoX, portal.destinoY)).toBeNull()

      // Existe portal de retorno explícito do destino para a origem
      const retorno = mapaDest.portais.find((p) => p.destinoMapa === origem)
      expect(retorno).toBeDefined()
      if (!retorno) continue

      // O destino do portal de ida fica exatamente adjacente (distância Manhattan = 1) ao portal de volta
      const distDestinoParaRetorno =
        Math.abs(portal.destinoX - retorno.x) + Math.abs(portal.destinoY - retorno.y)
      expect(distDestinoParaRetorno).toBe(1)

      // O destino do retorno fica exatamente adjacente ao portal de ida (e não em cima dele)
      const distRetornoParaOrigem =
        Math.abs(retorno.destinoX - portal.x) + Math.abs(retorno.destinoY - portal.y)
      expect(distRetornoParaOrigem).toBe(1)
    }
  })

  it('existe caminho caminhável (BFS) do spawn inicial até todos os 6 moradores, a mala verde e os dois interiores', () => {
    const alcancaveis = explorarAlcancaveis({
      mapa: SPAWN_INICIAL.mapa,
      x: SPAWN_INICIAL.x,
      y: SPAWN_INICIAL.y,
    })

    // Todos os 3 mapas foram alcançados pelo BFS
    for (const mapaId of Object.keys(MAPAS_DUBLIN_2D) as MapaId[]) {
      const temEstadoNoMapa = [...alcancaveis].some((chave) => chave.startsWith(`${mapaId}:`))
      expect(temEstadoNoMapa, `Mapa ${mapaId} deve ser alcançável a partir do spawn`).toBe(true)
    }

    // Todos os 6 moradores são alcançáveis em tile adjacente caminhável
    const npcs = listarTodosNpcs()
    expect(npcs.length).toBe(6)
    for (const npc of npcs) {
      const pisoDoNpc = obterTile(npc.mapa, npc.x, npc.y)
      expect(pisoDoNpc).not.toBeNull()
      expect(TILES_META[pisoDoNpc!].solido).toBe(false)
      expect(
        temTileAdjacenteAlcancavel(alcancaveis, npc.mapa, npc.x, npc.y),
        `Morador ${npc.id} em ${npc.mapa} (${npc.x},${npc.y}) deve ter tile adjacente alcançável`,
      ).toBe(true)
    }

    // Objeto interativo `mala-verde` está na plataforma 2 de Connolly e é alcançável
    const connolly = obterMapa('interior-connolly')
    const mala = connolly.objetos.find((o) => o.id === 'mala-verde')
    expect(mala).toBeDefined()
    expect(obterTile(connolly, mala!.x, mala!.y)).toBe('plataforma')
    expect(
      temTileAdjacenteAlcancavel(alcancaveis, 'interior-connolly', mala!.x, mala!.y),
      'Mala verde deve ser alcançável a partir do spawn',
    ).toBe(true)
  })

  it('helper alvoInterativoAFrente detecta NPC direto, NPC atrás de balcão, mala verde e placas', () => {
    // Ciarán diretamente ao lado (4,5 olhando oeste) e através do balcão (3,7 olhando norte)
    const ciaranDireto = alvoInterativoAFrente('interior-connolly', 4, 5, 'oeste')
    expect(ciaranDireto).toMatchObject({
      tipo: 'npc',
      atravesDeBalcao: false,
      npc: { id: 'ciaran' },
    })

    const ciaranBalcao = alvoInterativoAFrente('interior-connolly', 3, 7, 'norte')
    expect(ciaranBalcao).toMatchObject({
      tipo: 'npc',
      atravesDeBalcao: true,
      npc: { id: 'ciaran' },
    })

    // Aoife através do balcão da The Liffey Lantern (3,4 olhando norte)
    const aoifeBalcao = alvoInterativoAFrente('interior-lantern', 3, 4, 'norte')
    expect(aoifeBalcao).toMatchObject({
      tipo: 'npc',
      atravesDeBalcao: true,
      npc: { id: 'aoife' },
    })

    // Mala verde na plataforma 2 (10,2 olhando norte)
    const mala = alvoInterativoAFrente('interior-connolly', 10, 2, 'norte')
    expect(mala).toMatchObject({
      tipo: 'objeto',
      objeto: { id: 'mala-verde' },
    })

    // Placa/painel de partidas (9,5 olhando norte)
    const painel = alvoInterativoAFrente('interior-connolly', 9, 5, 'norte')
    expect(painel).toMatchObject({
      tipo: 'placa',
      placa: { id: 'painel-partidas-esq' },
    })

    // Consultas diretas de tile
    expect(obterNpcNoTile('exterior', 16, 4)?.id).toBe('niamh')
    expect(obterObjetoNoTile('interior-connolly', 10, 1)?.id).toBe('mala-verde')
  })
})

describe('Cliente 2D · Moradores de Dublin, Sprites CC0 e Isolamento', () => {
  it('todos os 6 NPCs existem em FICHAS_DUBLIN e possuem sprites + retratos 16×16 distintos em sprites.ts', () => {
    const npcs = listarTodosNpcs()
    const idsNoMapa = npcs.map((n) => n.id).sort()
    expect(idsNoMapa).toEqual([...NPCS_DUBLIN_2D].sort())
    expect(idsNoMapa).toEqual(['aoife', 'ciaran', 'eoin', 'maeve', 'niamh', 'seamus'])

    const assinaturasSprites = new Set<string>()
    const assinaturasRetratos = new Set<string>()

    for (const id of NPCS_DUBLIN_2D) {
      expect(FICHAS_DUBLIN[id], `Ficha de ${id} deve existir em FICHAS_DUBLIN`).toBeDefined()
      expect(FICHAS_DUBLIN[id].cidade).toBe('dublin')

      const sprite = obterSpriteNpc(id)
      const retrato = obterRetratoNpc(id)
      expect(sprite.largura).toBe(TAMANHO_SPRITE)
      expect(sprite.altura).toBe(TAMANHO_SPRITE)
      expect(retrato.largura).toBe(TAMANHO_SPRITE)
      expect(retrato.altura).toBe(TAMANHO_SPRITE)

      assinaturasSprites.add(assinaturaSprite(sprite))
      assinaturasRetratos.add(assinaturaSprite(retrato))
    }

    expect(assinaturasSprites.size).toBe(6)
    expect(assinaturasRetratos.size).toBe(6)
    expect(Object.keys(SPRITES_NPCS).length).toBe(6)
    expect(Object.keys(RETRATOS_NPCS).length).toBe(6)
  })

  it('todos os tiles, água animada, mala verde e jogador (4 direções × 2 frames) são 16×16 válidos e renderizáveis', () => {
    for (const tileId of TILES_VALIDOS as ReadonlySet<TileId>) {
      const sprite = TILES_SPRITES[tileId]
      expect(sprite, `Tile ${tileId} precisa de sprite`).toBeDefined()
      expect(sprite.largura).toBe(16)
      expect(sprite.altura).toBe(16)
    }

    // Água do Liffey tem 2 frames distintos de animação
    const framesAgua = TILES_ANIMADOS.agua
    expect(framesAgua).toBeDefined()
    expect(assinaturaSprite(obterSpriteTile('agua', 0))).not.toBe(
      assinaturaSprite(obterSpriteTile('agua', 1)),
    )

    // Mala verde existe e tem pixels desenháveis
    const mala = obterSpriteObjeto('mala-verde')
    expect(mala).toBe(OBJETOS_SPRITES['mala-verde'])
    expect(assinaturaSprite(mala)).not.toEqual(assinaturaSprite(TILES_SPRITES.grama))

    // Jogador tem 4 direções × 2 frames distintos de caminhada
    for (const dir of DIRECOES) {
      expect(SPRITE_JOGADOR[dir].length).toBe(2)
      const f0 = obterSpriteJogador(dir, 0)
      const f1 = obterSpriteJogador(dir, 1)
      expect(assinaturaSprite(f0)).not.toBe(assinaturaSprite(f1))
    }

    // Renderização direta via fillRect funciona sem DOM (ambiente Node/testes)
    const retangulos: Array<{ fillStyle: string; x: number; y: number; w: number; h: number }> = []
    const mockCtx: ContextoDesenho2D = {
      fillStyle: '',
      fillRect(x, y, w, h) {
        retangulos.push({ fillStyle: String(this.fillStyle), x, y, w, h })
      },
    }
    desenharSprite(mockCtx, mala, 16, 32, 2)
    expect(retangulos.length).toBeGreaterThan(50)
    expect(retangulos.every((r) => r.w === 2 && r.h === 2 && r.fillStyle.startsWith('#'))).toBe(true)
  })

  it('CREDITOS-2D.md declara licença CC0 1.0 e zero import de three ou src/render/ em src/cliente2d/', () => {
    const dirCliente2d = join(process.cwd(), 'src/cliente2d')
    const creditosPath = join(dirCliente2d, 'CREDITOS-2D.md')
    expect(existsSync(creditosPath)).toBe(true)
    const creditos = readFileSync(creditosPath, 'utf8')
    expect(creditos).toMatch(/CC0\s*1\.0/i)
    expect(LICENCA_SPRITES).toBe('CC0-1.0')

    for (const arquivo of ['mapa.ts', 'sprites.ts', 'mapa-2d.test.ts']) {
      const codigo = readFileSync(join(dirCliente2d, arquivo), 'utf8')
      const imports = [...codigo.matchAll(/^\s*import\s+[\s\S]*?from\s+['"]([^'"]+)['"]/gm)].map(
        (m) => m[1],
      )
      for (const spec of imports) {
        expect(spec, `${arquivo} não pode importar three`).not.toMatch(/^three(\/|$)/)
        expect(spec, `${arquivo} não pode importar src/render/`).not.toMatch(/(^|\/)render(\/|$)/)
      }
    }
  })
})
