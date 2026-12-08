import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { filaGpu, texturasDe } from './gpu.ts'

function modelo(n: number) {
  const g = new THREE.Group()
  const tex = Array.from({ length: n }, () => new THREE.Texture())
  g.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ map: tex[0], normalMap: tex[1] ?? null })))
  g.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ map: tex[0] })))
  return { g, tex }
}

describe('gpu: preparo no celular', () => {
  it('texturasDe junta as texturas dos materiais sem repetir', () => {
    const { g, tex } = modelo(2)
    expect(texturasDe(g)).toEqual(tex)
  })

  it('um modelo por vez: ajusta, sobe cada textura e compila antes de liberar o próximo', async () => {
    const log: string[] = []
    const renderer = {
      initTexture: (t: THREE.Texture) => log.push('tex ' + t.id),
      compileAsync: async (o: THREE.Object3D) => { log.push('compila ' + o.name) },
    } as unknown as THREE.WebGLRenderer
    const fila = filaGpu(renderer, new THREE.PerspectiveCamera(), new THREE.Scene(), o => log.push('ajusta ' + o.name))
    const a = modelo(2), b = modelo(1)
    a.g.name = 'a'; b.g.name = 'b'
    await Promise.all([fila(a.g), fila(b.g)])
    expect(log).toEqual([`ajusta a`, `tex ${a.tex[0].id}`, `tex ${a.tex[1].id}`, 'compila a', 'ajusta b', `tex ${b.tex[0].id}`, 'compila b'])
  })

  it('falha no preparo não trava a fila', async () => {
    const renderer = { initTexture() { throw new Error('x') }, compileAsync: async () => {} } as unknown as THREE.WebGLRenderer
    const fila = filaGpu(renderer, new THREE.PerspectiveCamera(), new THREE.Scene(), () => {})
    await fila(modelo(1).g)
    await expect(fila(new THREE.Group())).resolves.toBeUndefined()
  })

  it('modo lote prepara a onda inicial sem dormir rAF por textura e alterna para modo suave após a revelação', async () => {
    const log: string[] = []
    let quadrosEsperados = 0
    const renderer = {
      initTexture: (t: THREE.Texture) => log.push('tex ' + t.id),
      compileAsync: async (o: THREE.Object3D) => { log.push('compila ' + o.name) },
    } as unknown as THREE.WebGLRenderer
    const fila = filaGpu(renderer, new THREE.PerspectiveCamera(), new THREE.Scene(), o => log.push('ajusta ' + o.name), {
      modoInicial: 'lote',
      aguardarQuadro: async () => { quadrosEsperados++; log.push('quadro') },
    })
    expect(fila.modo()).toBe('lote')
    const a = modelo(2)
    a.g.name = 'inicial'
    await fila(a.g)
    // Em modo 'lote' (tela de transição cobrindo): zero esperas de quadro.
    expect(quadrosEsperados).toBe(0)
    expect(log).toEqual(['ajusta inicial', `tex ${a.tex[0].id}`, `tex ${a.tex[1].id}`, 'compila inicial'])

    // Após a revelação: alterna para 'suave' (1 textura por quadro + 1 quadro para compileAsync).
    log.length = 0
    fila.definirModo('suave')
    expect(fila.modo()).toBe('suave')
    const b = modelo(2)
    b.g.name = 'corredor'
    await fila(b.g)
    expect(quadrosEsperados).toBe(3)
    expect(log).toEqual([
      'ajusta corredor',
      'quadro', `tex ${b.tex[0].id}`,
      'quadro', `tex ${b.tex[1].id}`,
      'quadro', 'compila corredor',
    ])
  })
})

describe('gpu: perfil leve (celular)', () => {
  it('?perfil=mobile|desktop e ?leve=1|0 selecionam o perfil; sem parâmetro segue o aparelho (aqui, sem janela: desktop)', async () => {
    const { perfilLeve } = await import('./gpu.ts')
    expect(perfilLeve('?perfil=mobile')).toBe(true)
    expect(perfilLeve('?perfil=desktop')).toBe(false)
    expect(perfilLeve('?leve=1')).toBe(true)
    expect(perfilLeve('?x=2&leve=0')).toBe(false)
    expect(perfilLeve('')).toBe(false)
  })

  it('app Apple (#657): macOS desktop não cai no leve, iPhone sempre leve; ?leve=0/1 continua mandando', async () => {
    const { perfilLeve, perfilDoApp } = await import('./gpu.ts')
    const mac = perfilDoApp({ __JOGO_APP__: { plataforma: 'macos', perfil: 'desktop' } })
    const iphone = perfilDoApp({ __JOGO_APP__: { plataforma: 'ios', perfil: 'leve' } })
    expect(mac).toBe('desktop')
    expect(iphone).toBe('leve')
    expect(perfilDoApp({})).toBeUndefined()
    expect(perfilDoApp({ __JOGO_APP__: { plataforma: 'ios' } })).toBe('leve')
    expect(perfilDoApp({ __JOGO_APP__: 'lixo' })).toBeUndefined()
    expect(perfilLeve('', mac)).toBe(false)
    expect(perfilLeve('', iphone)).toBe(true)
    expect(perfilLeve('?leve=1', mac)).toBe(true)
    expect(perfilLeve('?leve=0', iphone)).toBe(false)
  })

  it('macOS em janela pequena (< 700 px) segue no perfil desktop; na web a mesma janela vira leve', async () => {
    const { perfilLeve } = await import('./gpu.ts')
    const g = globalThis as unknown as { window?: unknown }
    const antes = g.window
    g.window = { innerWidth: 600, innerHeight: 500, matchMedia: () => ({ matches: false }) }
    try {
      expect(perfilLeve('', 'desktop')).toBe(false)
      expect(perfilLeve('', undefined)).toBe(true)
      expect(perfilLeve('?leve=0', undefined)).toBe(false)
    } finally { g.window = antes }
  })

  it('tamanhoReduzido: 2048² vira 1024², retângulo mantém proporção em potência de 2, o que cabe fica', async () => {
    const { tamanhoReduzido } = await import('./gpu.ts')
    expect(tamanhoReduzido(2048, 2048)).toEqual({ w: 1024, h: 1024 })
    expect(tamanhoReduzido(4096, 2048)).toEqual({ w: 1024, h: 512 })
    expect(tamanhoReduzido(1024, 1024)).toBeNull()
    expect(tamanhoReduzido(512, 256)).toBeNull()
    expect(tamanhoReduzido(0, 0)).toBeNull()
  })

  it('reduzirTexturas troca só as imagens grandes, libera a original e marca para subir de novo', async () => {
    const { reduzirTexturas } = await import('./gpu.ts')
    const fechou: string[] = []
    const grande = new THREE.Texture({ width: 2048, height: 2048, close: () => fechou.push('g') } as never)
    const pequena = new THREE.Texture({ width: 512, height: 512, close: () => fechou.push('p') } as never)
    const g = new THREE.Group()
    g.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ map: grande, normalMap: pequena })))
    const desenhos: number[][] = []
    const n = reduzirTexturas(g, 1024, (w, h) => ({ canvas: { width: w, height: h }, ctx: { drawImage: (_i, _x, _y, dw, dh) => { desenhos.push([dw, dh]) } } }))
    expect(n).toBe(1)
    expect(desenhos).toEqual([[1024, 1024]])
    expect(fechou).toEqual(['g'])
    expect((grande.image as { width: number }).width).toBe(1024)
    expect(grande.version).toBeGreaterThan(0)
    expect((pequena.image as { width: number }).width).toBe(512)
  })
})
