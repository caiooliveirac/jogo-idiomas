// Calçamento das ruas nomeadas (MapData.ruas): uma faixa de paralelepípedos rente ao chão e duas guias
// baixas de pedra por dentro da largura. Sem rótulo no mundo (nomes de rua só no mapa, decisão de 06/12).
import * as THREE from 'three'
import type { MapData } from '../core/map.ts'
import { geometriaRua } from '../core/ruas.ts'

/** Altura da faixa: acima do chão (0), abaixo dos mosaicos (0.012), capachos e Bächle. */
export const RUA_Y = 0.006
/** Guias (meio-fio baixo): largura, altura e centro em y. */
export const GUIA = { largura: 0.27, altura: 0.022, y: 0.011 }
/** Lado (m) que um quadro da textura de calçamento cobre no mundo. */
export const LADO_TEXTURA = 2

const PALETA: Record<NonNullable<MapData['estilo']> | 'padrao', { junta: string; pedras: string[]; solida: string; guia: string }> = {
  // basalto e arenito do Reno: mais cinza e escuro que o chão da praça
  europa: { junta: '#6f665a', pedras: ['#8f8577', '#9a8f80', '#857b6e', '#a39885', '#7d7468'], solida: '#8c8274', guia: '#b6aa96' },
  japao: { junta: '#5f5d58', pedras: ['#8a8781', '#96928a', '#7e7b75', '#a09c93'], solida: '#8a8780', guia: '#b3ada2' },
  china: { junta: '#5e5a54', pedras: ['#868078', '#918a80', '#7a756d', '#9b948a'], solida: '#857f77', guia: '#aea596' },
  // Cairo: lajes de calcário e arenito claros, poeira de areia nas juntas
  egito: { junta: '#8a7558', pedras: ['#c2ab86', '#b89f7a', '#cdb894', '#a98f6b'], solida: '#bba27d', guia: '#d6c3a0' },
  padrao: { junta: '#6f665a', pedras: ['#8f8577', '#9a8f80', '#857b6e', '#a39885'], solida: '#8c8274', guia: '#b6aa96' },
}

const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Textura de paralelepípedos em fileiras desencontradas (2 m × 2 m por quadro). Sem Canvas 2D: null. */
function texturaCalcamento(p: (typeof PALETA)['padrao']): THREE.CanvasTexture | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null
  const c = document.createElement('canvas'); c.width = c.height = 256
  const ctx = c.getContext?.('2d')
  if (!ctx) return null
  ctx.fillStyle = p.junta; ctx.fillRect(0, 0, 256, 256)
  // ~12 cm por pedra: 16 fileiras de pedras em 2 m
  const fileira = 16, pedra = 16
  let semente = 7
  const sorte = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647 }
  for (let j = 0; j < 256 / fileira; j++) {
    const desloc = (j % 2) * pedra / 2
    for (let i = -1; i < 256 / pedra + 1; i++) {
      ctx.fillStyle = p.pedras[Math.floor(sorte() * p.pedras.length)]
      const x = i * pedra + desloc + 1, y = j * fileira + 1
      ctx.beginPath()
      if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, pedra - 2, fileira - 2, 3)
      else ctx.rect(x, y, pedra - 2, fileira - 2)
      ctx.fill()
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/** Monta o calçamento de todas as ruas nomeadas dentro de `parent` (streetRoot: some no interior). */
export function montarRuas(map: MapData, parent: THREE.Object3D): THREE.Group | null {
  if (!map.ruas?.length) return null
  const p = PALETA[map.estilo ?? 'padrao'] ?? PALETA.padrao
  const base = texturaCalcamento(p)
  const guiaMat = new THREE.MeshStandardMaterial({ color: p.guia, roughness: 0.9 })
  const raiz = new THREE.Group()
  raiz.name = 'ruas'
  for (const r of map.ruas) {
    const g = geometriaRua(r)
    const rua = new THREE.Group()
    rua.name = `rua:${slug(r.nome)}`
    rua.position.set(g.centro.x, 0, g.centro.z)
    rua.rotation.y = g.anguloY
    rua.userData = { nome: r.nome, comprimento: g.comprimento, largura: g.largura }

    let map_: THREE.Texture | null = null
    if (base) {
      map_ = base.clone()
      map_.needsUpdate = true
      map_.repeat.set(g.comprimento / LADO_TEXTURA, g.largura / LADO_TEXTURA)
    }
    const mat = new THREE.MeshStandardMaterial({
      color: map_ ? '#ffffff' : p.solida, map: map_, roughness: 0.94,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    })
    const faixa = new THREE.Mesh(new THREE.PlaneGeometry(g.comprimento, g.largura), mat)
    faixa.name = 'rua-calcamento'
    faixa.rotation.x = -Math.PI / 2
    faixa.position.y = RUA_Y
    faixa.receiveShadow = true
    rua.add(faixa)

    const guiaGeo = new THREE.BoxGeometry(g.comprimento, GUIA.altura, GUIA.largura)
    for (const s of [-1, 1]) {
      const guia = new THREE.Mesh(guiaGeo, guiaMat)
      guia.name = 'rua-guia'
      guia.position.set(0, GUIA.y, s * (g.largura / 2 - GUIA.largura / 2))
      guia.receiveShadow = true
      rua.add(guia)
    }
    raiz.add(rua)
  }
  parent.add(raiz)
  return raiz
}
