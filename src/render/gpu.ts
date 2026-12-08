// Celular: cada modelo que chega sobe para a GPU num quadro só dele, com o shader já compilado,
// em vez de vários de uma vez no primeiro quadro em que aparecem (as travadas de 0,5–1 s, 07/12).
// Não muda a imagem: mesmas texturas, mesmos materiais; só o momento do custo.
import * as THREE from 'three'

/** Celular ou tablet: toque como entrada principal ou tela pequena. */
export function ehCelular(): boolean {
  if (typeof window === 'undefined') return false
  const toque = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches
  return toque || Math.min(window.innerWidth, window.innerHeight) < 700
}

/**
 * Perfil leve (celular): texturas reduzidas a 1024, sem mapa de sombra nem oclusão de ambiente, e o que está fora
 * da tela deixa de ser desenhado. `?leve=1` força no desktop (comparar); `?leve=0` desliga no celular.
 * Motivo (07/12): 115 das 128 texturas dos modelos são 2048² e só Freiburg pedia ~1,3 GB de memória de vídeo;
 * o celular derrubava o WebGL ou desistia dos modelos e ficava o greybox com bonecos simples.
 */
export function perfilLeve(busca: string = typeof location !== 'undefined' ? location.search : '', app: unknown = perfilDoApp()): boolean {
  const params = new URLSearchParams(busca)
  const perfil = params.get('perfil')?.toLowerCase()
  if (perfil === 'mobile' || perfil === 'celular' || perfil === 'leve') return true
  if (perfil === 'desktop' || perfil === 'alto' || perfil === 'high') return false
  const v = params.get('leve')
  if (v === '1') return true
  if (v === '0') return false
  // App Apple (#657): o perfil vem do wrapper. Mac em janela pequena continua desktop; iPhone é sempre leve.
  if (app === 'leve') return true
  if (app === 'desktop') return false
  return ehCelular()
}

/** Perfil declarado pelo app nativo em `window.__JOGO_APP__` (`'desktop' | 'leve'`); na web, `undefined`. */
export function perfilDoApp(alvo: unknown = typeof globalThis !== 'undefined' ? globalThis : undefined): 'desktop' | 'leve' | undefined {
  try {
    const app = (alvo as { __JOGO_APP__?: { perfil?: unknown; plataforma?: unknown } } | undefined)?.__JOGO_APP__
    if (!app || typeof app !== 'object') return undefined
    if (app.perfil === 'leve' || app.perfil === 'desktop') return app.perfil
    return app.plataforma === 'ios' ? 'leve' : app.plataforma === 'macos' ? 'desktop' : undefined
  } catch { return undefined }
}

/** Lado máximo das texturas no perfil leve. */
export const TEXTURA_LEVE = 1024

/** Tamanho reduzido mantendo a proporção; `null` se já cabe. Lados viram potência de 2 (mipmap). */
export function tamanhoReduzido(w: number, h: number, max = TEXTURA_LEVE): { w: number; h: number } | null {
  if (!(w > 0 && h > 0) || Math.max(w, h) <= max) return null
  const f = max / Math.max(w, h)
  const pot = (x: number) => 2 ** Math.max(0, Math.round(Math.log2(Math.max(1, x * f))))
  return { w: Math.min(max, pot(w)), h: Math.min(max, pot(h)) }
}

type Fonte = { width: number; height: number; close?: () => void }

/**
 * Reduz as texturas grandes de um modelo antes de subirem para a GPU (perfil leve). A imagem 2048² vira 1024²:
 * 1/4 da memória de vídeo, mesma aparência na tela de celular. Sem canvas (teste/servidor) não faz nada.
 */
export function reduzirTexturas(o: THREE.Object3D, max = TEXTURA_LEVE,
  criar: (w: number, h: number) => { canvas: unknown; ctx: { drawImage: (i: never, x: number, y: number, w: number, h: number) => void } } | null = criarCanvas): number {
  let n = 0
  for (const t of texturasDe(o)) {
    const img = t.image as Fonte | undefined
    const alvo = img && tamanhoReduzido(img.width, img.height, max)
    if (!alvo) continue
    const c = criar(alvo.w, alvo.h)
    if (!c) return n
    c.ctx.drawImage(img as never, 0, 0, alvo.w, alvo.h)
    try { img.close?.() } catch { /* ImageBitmap já liberado */ }
    t.image = c.canvas
    t.needsUpdate = true
    n++
  }
  return n
}

function criarCanvas(w: number, h: number) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  return ctx ? { canvas, ctx: ctx as unknown as { drawImage: (i: never, x: number, y: number, w: number, h: number) => void } } : null
}

const quadro = () => new Promise<void>(r => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => r()) : setTimeout(r, 16)))

/** Texturas usadas pelos materiais de um objeto, sem repetir. */
export function texturasDe(o: THREE.Object3D): THREE.Texture[] {
  const vistas = new Set<THREE.Texture>()
  o.traverse(x => {
    const m = x as THREE.Mesh
    if (!m.isMesh) return
    for (const mt of (Array.isArray(m.material) ? m.material : [m.material]) as unknown as Record<string, unknown>[]) {
      for (const v of Object.values(mt)) if (v && (v as THREE.Texture).isTexture) vistas.add(v as THREE.Texture)
    }
  })
  return [...vistas]
}

export type ModoFilaGpu = 'lote' | 'suave'

export interface OpcoesFilaGpu {
  /** 'lote': sobe texturas e compila sem dormir rAF entre cada textura (enquanto #transicao cobre a tela).
   *  'suave': fatiamento 1 textura + 1 compileAsync por quadro (durante caminhada/ondas incrementais). */
  modoInicial?: ModoFilaGpu
  aguardarQuadro?: () => Promise<void>
}

export interface FilaGpu {
  (o: THREE.Object3D): Promise<void>
  definirModo(modo: ModoFilaGpu): void
  modo(): ModoFilaGpu
}

/**
 * Fila que prepara um modelo por vez: `ajustar` (os mesmos ajustes de material que o jogo faz depois),
 * upload das texturas (`initTexture`) e compilação de shaders (`compileAsync`) antes de o modelo entrar na cena.
 * Em modo `'lote'` (tela de transição cobrindo), evita desperdiçar quadros rAF por textura;
 * em modo `'suave'` (após a revelação), fatia 1 textura e 1 compilação por quadro para zero engasgo na caminhada.
 */
export function filaGpu(
  renderer: THREE.WebGLRenderer,
  camera: THREE.Camera,
  cena: THREE.Scene,
  ajustar: (o: THREE.Object3D) => void,
  opcoes: OpcoesFilaGpu = {},
): FilaGpu {
  let anterior: Promise<void> = Promise.resolve()
  let modoAtual: ModoFilaGpu = opcoes.modoInicial ?? 'suave'
  const esperar = opcoes.aguardarQuadro ?? quadro
  const preparar = ((o: THREE.Object3D): Promise<void> => {
    const vez = anterior.then(async () => {
      ajustar(o)
      for (const t of texturasDe(o)) {
        if (modoAtual === 'suave') await esperar()
        renderer.initTexture(t)
      }
      if (modoAtual === 'suave') await esperar()
      await renderer.compileAsync(o, camera, cena)
    }).catch(err => { console.warn('gpu: preparo', err) })
    anterior = vez
    return vez
  }) as FilaGpu
  preparar.definirModo = (modo: ModoFilaGpu) => { modoAtual = modo }
  preparar.modo = () => modoAtual
  return preparar
}
