// Entrada por voz sem navegador: fábrica falsa de SpeechRecognition (zero API paga, zero microfone real).
import { describe, expect, it, vi } from 'vitest'
import {
  codigoVoz,
  criarEntradaVoz,
  fabricaDoNavegador,
  mensagemErroVoz,
  renderVozHtml,
  type ReconhecedorVoz,
} from './voz-entrada.ts'

function reconhecedorFalso() {
  const criados: (ReconhecedorVoz & { iniciado: boolean; parado: boolean })[] = []
  const fabrica = () => {
    const r = {
      lang: '', interimResults: true, onresult: null, onerror: null, onend: null, iniciado: false, parado: false,
      start() { r.iniciado = true },
      stop() { r.parado = true; r.onend?.() },
    } as ReconhecedorVoz & { iniciado: boolean; parado: boolean }
    criados.push(r)
    return r
  }
  return { fabrica, criados }
}

const botao = () => {
  const attrs: Record<string, string> = {}
  const classes = new Set<string>()
  return {
    attrs, classes, disabled: false, title: '',
    classList: { toggle: (c: string, on?: boolean) => (on ? classes.add(c) : classes.delete(c)) },
    setAttribute: (n: string, v: string) => { attrs[n] = v },
  }
}

describe('voz-entrada: reconhecimento de voz do navegador', () => {
  it('sucesso: para o áudio, ouve no idioma da cidade, marca aria-pressed/.on e entrega a transcrição', () => {
    const { fabrica, criados } = reconhecedorFalso()
    const pararAudio = vi.fn()
    const aoTexto = vi.fn()
    const voz = criarEntradaVoz({ fabrica, lang: () => 'de', pararAudio, aoTexto })
    const b = botao()
    voz.ligarBotao(b)
    expect(b.attrs['aria-pressed']).toBe('false')

    expect(voz.iniciar()).toBe(true)
    expect(pararAudio).toHaveBeenCalledTimes(1)
    expect(criados[0].lang).toBe('de-DE')
    expect(criados[0].interimResults).toBe(false)
    expect(criados[0].iniciado).toBe(true)
    expect(voz.ouvindo()).toBe(true)
    expect(b.attrs['aria-pressed']).toBe('true')
    expect(b.classes.has('on')).toBe(true)

    criados[0].onresult?.({ results: [[{ transcript: '  Wo ist die Bäckerei?  ' }]] })
    criados[0].onend?.()
    expect(aoTexto).toHaveBeenCalledWith('Wo ist die Bäckerei?', 'alvo')
    expect(voz.ouvindo()).toBe(false)
    expect(b.attrs['aria-pressed']).toBe('false')
    expect(b.classes.has('on')).toBe(false)

    // `confidence` do reconhecedor segue como 3º argumento (metadado de Evidence.confiancaFala)
    expect(voz.iniciar()).toBe(true)
    criados[1].onresult?.({ results: [[{ transcript: 'Ein Brezel, bitte.', confidence: 0.62 }]] })
    expect(aoTexto).toHaveBeenLastCalledWith('Ein Brezel, bitte.', 'alvo', 0.62)
    criados[1].onend?.()
    expect(voz.iniciar()).toBe(true)
    criados[2].onresult?.({ results: [[{ transcript: 'Danke.', confidence: Number.NaN }]] })
    expect(aoTexto).toHaveBeenLastCalledWith('Danke.', 'alvo')
    criados[2].onend?.()
  })

  it('troca de idioma: alvo ↔ PT (pt-BR), inclusive em ja/zh/arz', () => {
    const { fabrica, criados } = reconhecedorFalso()
    const aoTexto = vi.fn()
    let lang = 'arz'
    const voz = criarEntradaVoz({ fabrica, lang: () => lang, aoTexto })
    voz.iniciar()
    expect(criados[0].lang).toBe('ar-EG')
    expect(voz.alternarIdioma()).toBe('pt')
    expect(criados[0].parado).toBe(true) // trocar o idioma para a escuta em curso
    voz.iniciar()
    expect(criados[1].lang).toBe('pt-BR')
    criados[1].onresult?.({ results: [[{ transcript: 'onde fica o café' }]] })
    expect(aoTexto).toHaveBeenLastCalledWith('onde fica o café', 'pt')
    voz.parar()
    voz.definirIdioma('alvo')
    lang = 'ja'
    voz.iniciar()
    expect(criados[2].lang).toBe('ja-JP')
    expect(codigoVoz('zh', 'alvo')).toBe('zh-CN')
    expect(codigoVoz('zh', 'pt')).toBe('pt-BR')
  })

  it('indisponível: sem SpeechRecognition o botão fica desabilitado com explicação e iniciar não lança', () => {
    expect(fabricaDoNavegador({})).toBeNull()
    expect(fabricaDoNavegador(undefined)).toBeNull()
    const aoErro = vi.fn()
    const voz = criarEntradaVoz({ fabrica: null, lang: () => 'fr', aoTexto: vi.fn(), aoErro })
    const b = botao()
    voz.ligarBotao(b)
    expect(voz.suportado).toBe(false)
    expect(b.disabled).toBe(true)
    expect(b.attrs['aria-disabled']).toBe('true')
    expect(b.title).toMatch(/não reconhece voz/)
    expect(voz.iniciar()).toBe(false)
    expect(aoErro).toHaveBeenCalledWith(expect.stringMatching(/Escreva a pergunta/), 'sem-suporte')

    const html = renderVozHtml({ prefixo: 'guia', lang: 'fr', suportado: false })
    expect(html).toContain('class="guia-mic alvo-toque sem-voz" disabled')
    expect(html).not.toContain('guia-voz-idioma')
  })

  it('webkitSpeechRecognition também serve (Safari/Chrome antigos)', () => {
    class Webkit { lang = ''; interimResults = true; onresult = null; onerror = null; onend = null; start() {} stop() {} }
    const f = fabricaDoNavegador({ webkitSpeechRecognition: Webkit })
    expect(f).not.toBeNull()
    expect(f!()).toBeInstanceOf(Webkit)
  })

  it('erro e exceção: mensagens claras, estado volta a "não ouvindo", nada lança', () => {
    const { fabrica, criados } = reconhecedorFalso()
    const aoErro = vi.fn()
    const voz = criarEntradaVoz({ fabrica, lang: () => 'de', aoTexto: vi.fn(), aoErro })
    voz.iniciar()
    criados[0].onerror?.({ error: 'not-allowed' })
    criados[0].onend?.()
    expect(aoErro).toHaveBeenCalledWith(expect.stringMatching(/Microfone bloqueado/), 'not-allowed')
    expect(voz.ouvindo()).toBe(false)

    // start() que lança (ex.: já iniciado em outra aba) não derruba o jogo
    const quebrada = criarEntradaVoz({
      fabrica: () => ({ lang: '', interimResults: false, onresult: null, onerror: null, onend: null, start() { throw new Error('InvalidStateError') }, stop() {} }),
      lang: () => 'de', aoTexto: vi.fn(), aoErro,
    })
    expect(() => quebrada.iniciar()).not.toThrow()
    expect(quebrada.ouvindo()).toBe(false)
    expect(mensagemErroVoz('no-speech')).toMatch(/Não ouvi/)
    expect(mensagemErroVoz('aborted')).toBe('')
    // resultado vazio não envia nada
    const aoTexto = vi.fn()
    const v2 = criarEntradaVoz({ fabrica, lang: () => 'de', aoTexto })
    v2.iniciar()
    criados[criados.length - 1].onresult?.({ results: [] })
    expect(aoTexto).not.toHaveBeenCalled()
  })

  it('tocar no 🎤 ouvindo para a escuta (alternância)', () => {
    const { fabrica, criados } = reconhecedorFalso()
    const voz = criarEntradaVoz({ fabrica, lang: () => 'de', aoTexto: vi.fn() })
    voz.iniciar()
    expect(voz.iniciar()).toBe(false)
    expect(criados[0].parado).toBe(true)
    expect(voz.ouvindo()).toBe(false)
  })

  it('HTML: 🎤 + seletor "idioma / PT" com aria-pressed, alvo-toque e rótulos em português', () => {
    const html = renderVozHtml({ prefixo: 'npc-ask', lang: 'ja', idioma: 'pt' })
    expect(html).toContain('class="npc-ask-mic alvo-toque" data-voz-mic aria-pressed="false"')
    expect(html).toContain('Perguntar por voz em português')
    expect(html).toContain('data-voz-idioma="pt"')
    expect(html).toContain('<span lang="ja">日</span>/<span lang="pt" class="on">PT</span>')
    expect(renderVozHtml({ prefixo: 'cl', lang: 'arz' })).toContain('Perguntar por voz em árabe egípcio')
  })
})
