// Revisão #689: a ponte render ↔ contrato de perfis (t1) decide a variante ANTES do 1º pedido.
// Defeito travado aqui: sem `?perfil=`/`?leve=`, um celular real recebia 'desktop' (GLBs 2K).
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  definirIndicePerfisTeste, definirPerfilAssetsTeste, obterIndicePerfisAssets,
  resolverUrlModelo, resolverUrlTextura, selecionarPerfilAssets,
} from './perfis-bridge.ts'

const celular = () => vi.stubGlobal('window', { matchMedia: () => ({ matches: true }), innerWidth: 390, innerHeight: 844 })
const desktop = () => vi.stubGlobal('window', { matchMedia: () => ({ matches: false }), innerWidth: 1280, innerHeight: 720 })

afterEach(() => {
  vi.unstubAllGlobals()
  definirIndicePerfisTeste(null)
  definirPerfilAssetsTeste(null)
})

describe('perfis-bridge (#689)', () => {
  it('celular real sem parâmetro escolhe mobile; desktop real escolhe desktop', () => {
    celular()
    expect(selecionarPerfilAssets('')).toBe('mobile')
    expect(selecionarPerfilAssets('?cidade=freiburg&nivel=A1&medir=1')).toBe('mobile')
    desktop()
    expect(selecionarPerfilAssets('')).toBe('desktop')
  })

  it('parâmetros da URL vencem o aparelho e `celular` explícito vence a detecção', () => {
    celular()
    expect(selecionarPerfilAssets('?perfil=desktop')).toBe('desktop')
    expect(selecionarPerfilAssets('?leve=0')).toBe('desktop')
    desktop()
    expect(selecionarPerfilAssets('?perfil=mobile')).toBe('mobile')
    expect(selecionarPerfilAssets('?leve=1')).toBe('mobile')
    expect(selecionarPerfilAssets('', true)).toBe('mobile')
  })

  it('sem argumentos o perfil da página é decidido uma vez: redimensionar a janela não troca a variante (nem baixa as duas)', () => {
    vi.stubGlobal('location', { search: '?cidade=freiburg' })
    celular()
    expect(selecionarPerfilAssets()).toBe('mobile')
    desktop() // janela cresceu no meio da carga
    expect(selecionarPerfilAssets()).toBe('mobile')
    expect(resolverUrlModelo('frau_hug', { base: '/jogo/' })).toBe('/jogo/mobile/modelos/frau_hug.glb')
    vi.stubGlobal('location', { search: '?perfil=desktop' }) // outra URL (navegação) decide de novo
    expect(selecionarPerfilAssets()).toBe('desktop')
  })

  it('o índice injetado no build lista as variantes reais (frau_hug) e não lista pacotes sem textura (anim/heroi)', () => {
    const indice = obterIndicePerfisAssets()
    expect(indice.modelos).toContain('frau_hug')
    expect(indice.modelos).not.toContain('anim/heroi')
  })

  it('celular sem parâmetro: 1º pedido já é a variante mobile; sem variante usa o canônico (nunca os dois)', () => {
    celular()
    const base = '/jogo/'
    expect(resolverUrlModelo('frau_hug', { base, busca: '' })).toBe('/jogo/mobile/modelos/frau_hug.glb')
    expect(resolverUrlModelo('/jogo/modelos/frau_hug.glb', { base, busca: '' })).toBe('/jogo/mobile/modelos/frau_hug.glb')
    expect(resolverUrlModelo('anim/heroi', { base, busca: '' })).toBe('/jogo/modelos/anim/heroi.glb')
    desktop()
    expect(resolverUrlModelo('frau_hug', { base, busca: '' })).toBe('/jogo/modelos/frau_hug.glb')
  })

  it('texturas soltas: variante mobile só quando listada; desktop nunca pede mobile/', () => {
    definirIndicePerfisTeste({ modelos: [], texturas: ['chao_2k.jpg'] })
    expect(resolverUrlTextura('chao_2k.jpg', { perfil: 'mobile', base: '/jogo/' })).toBe('/jogo/mobile/texturas/chao_2k.jpg')
    expect(resolverUrlTextura('/jogo/texturas/chao_2k.jpg', { perfil: 'mobile', base: '/jogo/' })).toBe('/jogo/mobile/texturas/chao_2k.jpg')
    expect(resolverUrlTextura('agua_normal1.jpg', { perfil: 'mobile', base: '/jogo/' })).toBe('/jogo/texturas/agua_normal1.jpg')
    expect(resolverUrlTextura('chao_2k.jpg', { perfil: 'desktop', base: '/jogo/' })).toBe('/jogo/texturas/chao_2k.jpg')
  })

  it('app Apple (#657): macOS em janela pequena segue desktop (2K) e iOS segue mobile; ?perfil= continua vencendo', () => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }), innerWidth: 600, innerHeight: 500 })
    vi.stubGlobal('__JOGO_APP__', { plataforma: 'macos', perfil: 'desktop' })
    expect(selecionarPerfilAssets('')).toBe('desktop')
    expect(selecionarPerfilAssets('?perfil=mobile')).toBe('mobile')

    desktop()
    vi.stubGlobal('__JOGO_APP__', { plataforma: 'ios', perfil: 'leve' })
    expect(selecionarPerfilAssets('')).toBe('mobile')
    expect(selecionarPerfilAssets('?perfil=desktop')).toBe('desktop')
  })
})
