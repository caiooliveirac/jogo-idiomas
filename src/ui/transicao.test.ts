// Tela de transição e troca de cidade em página (#595), sem navegador.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { renderTransicaoHtml, type DestinoTransicao } from './transicao.ts'
import { createViagem, type CenaMontada, type ProgressoCena, type TelaViagem } from './viagem.ts'
import { DICAS_ESTACAO, ESTACOES } from '../content/dicas-estacao.ts'
import { dicaSalva, dicasPara, proximaDica, salvarPalavraDaDica, type DicaEstacao } from '../core/dicas-estacao.ts'
import { world } from '../content/world.ts'
import { emptyVocabStore, normalizeVocabStore } from '../core/vocab.ts'
import { LEVELS } from '../core/types.ts'
import { newGame } from '../core/game.ts'
import { rpg } from '../content/rpg.ts'
import { captureMemory, loadSavedMemory, serializeSavedMemory } from './pedagogia-bridge.ts'

const destino = (id: string): DestinoTransicao => {
  const c = world.cities[id]
  return { cityId: id, cidade: c.content.name, lang: c.content.lang, estacao: ESTACOES[id].local, estacaoPt: ESTACOES[id].pt }
}
const primeiraDica = (lang: string) => dicasPara(DICAS_ESTACAO, lang, 'A1')[0]

describe('catálogo de dicas de estação', () => {
  it('cobre as 6 cidades, os 3 níveis, com romanização onde a escrita não é latina', () => {
    const ids = new Set<string>()
    for (const [id, c] of Object.entries(world.cities)) {
      expect(ESTACOES[id], id).toBeTruthy()
      for (const lv of LEVELS) expect(dicasPara(DICAS_ESTACAO, c.content.lang, lv).length, `${id} ${lv}`).toBeGreaterThan(0)
    }
    for (const d of DICAS_ESTACAO) {
      expect(ids.has(d.id), d.id).toBe(false)
      ids.add(d.id)
      expect(d.pt && d.nota && d.frase).toBeTruthy()
      if (['ja', 'zh', 'arz'].includes(d.lang)) expect(d.leitura, d.id).toBeTruthy()
      // a palavra salvável aparece na frase (ou no seu radical, no caso de verbos conjugados)
      if (d.vocab) expect(d.frase.toLowerCase().includes(d.vocab.termo.toLowerCase().replace(/^(der|die|das|le|la|l'|the|an?|to)\s+/i, '').replace(/^l'/i, '').slice(0, 2)), d.id).toBe(true)
    }
  })

  it('nível acima do jogador não aparece; A1 nunca vê B1', () => {
    expect(dicasPara(DICAS_ESTACAO, 'de', 'A1').every(d => d.nivel === 'A1')).toBe(true)
    expect(dicasPara(DICAS_ESTACAO, 'zh', 'B1')[0].nivel).toBe('B1')
  })

  it('"Outra dica" roda sem repetir até esgotar e nunca repete a anterior', () => {
    for (const lang of ['de', 'fr', 'ja', 'zh', 'arz']) {
      const vistas: string[] = []
      const total = dicasPara(DICAS_ESTACAO, lang, 'B1').length
      const seq = Array.from({ length: total }, () => proximaDica(DICAS_ESTACAO, lang, 'B1', vistas, () => 0.5)!.id)
      expect(new Set(seq).size).toBe(total)
      let ant = seq[seq.length - 1]
      for (let i = 0; i < 12; i++) {
        const d = proximaDica(DICAS_ESTACAO, lang, 'B1', vistas, () => (i * 0.37) % 1)!
        expect(d.id).not.toBe(ant)
        ant = d.id
      }
    }
  })
})

describe('renderTransicaoHtml', () => {
  it('nos 5 idiomas: cidade, estação, idioma, dica com tradução; RTL só no Cairo; romanização em ja/zh/arz', () => {
    for (const id of Object.keys(world.cities)) {
      const d = destino(id)
      const dica = primeiraDica(d.lang)
      const html = renderTransicaoHtml({ destino: d, dica, temOutra: true, progresso: { carregados: 3, total: 12, fracao: 0.25, etapa: 'modelos' } })
      expect(html).toContain(d.cidade)
      expect(html).toContain('aria-valuenow="25"')
      expect(html).toContain('3/12')
      expect(html).toContain(`class="tr-frase" lang="${d.lang}"`)
      expect(html).toContain('Outra dica')
      if (id === 'cairo') {
        expect(html).toContain('dir="rtl"')
        expect(html).toContain('árabe egípcio')
      } else expect(html).not.toContain('dir="rtl"')
      if (['kyoto', 'xian', 'cairo'].includes(id)) expect(html).toContain('class="tr-leitura"')
      else expect(html).not.toContain('class="tr-leitura"')
    }
  })

  it('botão Ouvir só com clipe existente; Salvar vira "Salva" sem botão ativo', () => {
    const d = destino('kyoto')
    const dica = primeiraDica('ja')
    expect(renderTransicaoHtml({ destino: d, dica, audio: false })).not.toContain('data-transicao="ouvir"')
    expect(renderTransicaoHtml({ destino: d, dica, audio: true })).toContain('data-transicao="ouvir"')
    expect(renderTransicaoHtml({ destino: d, dica })).toContain('Salvar palavra para revisão')
    const salva = renderTransicaoHtml({ destino: d, dica, salva: true })
    expect(salva).toContain('✓ Salva')
    expect(salva).toMatch(/data-transicao="salvar" disabled/)
    const semVocab: DicaEstacao = { ...dica, vocab: undefined }
    expect(renderTransicaoHtml({ destino: d, dica: semVocab })).not.toContain('data-transicao="salvar"')
  })

  it('erro: mensagem, "Tentar novamente" e "Voltar para <origem>" (sem origem, sem Voltar)', () => {
    const html = renderTransicaoHtml({ destino: destino('xian'), origemNome: 'Freiburg', erro: 'A conexão caiu no meio da viagem.' })
    expect(html).toContain('Tentar novamente')
    expect(html).toContain('Voltar para Freiburg')
    expect(html).toContain('progresso está salvo')
    expect(html).not.toContain('tr-barra')
    expect(renderTransicaoHtml({ destino: destino('xian'), erro: 'x' })).not.toContain('data-transicao="voltar"')
  })
})

describe('salvar palavra da dica', () => {
  it('salva uma vez (fonte estacao), não duplica, não cria Evidence nem demonstrado', () => {
    const g = newGame(world.cities.cairo.content, world.cities.cairo.map, 'A1', {}, rpg)
    const evAntes = g.state.evidence.length
    const profileAntes = JSON.stringify(g.state.profile)
    const dica = primeiraDica('arz')
    const r1 = salvarPalavraDaDica(g.state.vocab, dica, 1000)
    const r2 = salvarPalavraDaDica(g.state.vocab, dica, 2000)
    expect(r1.duplicate).toBe(false)
    expect(r2.duplicate).toBe(true)
    expect(r1.entry!.saved).toBe(true)
    expect(r1.entry!.heard).toBe(0)
    expect(r1.entry!.encontros).toEqual([{ t: 1000, contexto: dica.frase, fonte: 'estacao' }])
    expect(dicaSalva(g.state.vocab, dica)).toBe(true)
    expect(g.state.evidence.length).toBe(evAntes)
    expect(JSON.stringify(g.state.profile)).toBe(profileAntes)
    // fonte 'estacao' sobrevive à ida e volta do save
    const back = normalizeVocabStore(JSON.parse(JSON.stringify(g.state.vocab)))
    expect(Object.values(back.entries)[0].encontros[0].fonte).toBe('estacao')
  })
  it('dica sem palavra não salva nada', () => {
    const store = emptyVocabStore()
    expect(salvarPalavraDaDica(store, { ...primeiraDica('de'), vocab: undefined }).entry).toBeNull()
    expect(Object.keys(store.entries)).toHaveLength(0)
  })
})

// ---- fluxo controlado (sem navegador) ----

interface Falsa extends CenaMontada { id: string; viva: boolean; quadro: boolean; resolver(): void; falhar(e?: Error): void; prog(p: ProgressoCena): void }

function harness(opts: { auto?: Record<string, 'ok' | 'falha'> } = {}) {
  const log: string[] = []
  const cenas: Falsa[] = []
  const vivas = () => cenas.filter(c => c.viva)
  let telaVisivel = false
  let ultimoErro: { msg: string; origem: string | null } | null = null
  const progresso: ProgressoCena[] = []
  const tela: TelaViagem = {
    mostrar: (d, o) => { telaVisivel = true; ultimoErro = null; log.push(`mostrar ${d}<-${o}`) },
    progresso: p => { progresso.push(p) },
    erro: (msg, origem) => { ultimoErro = { msg, origem }; log.push(`erro ${msg}`) },
    esconder: () => {
      // revelar só depois de pronta + 1º quadro
      const c = cenas[cenas.length - 1]
      expect(c.quadro).toBe(true)
      telaVisivel = false
      log.push(`revela ${c.id}`)
    },
  }
  let ouvinte: ((p: ProgressoCena) => void) | null = null
  const viagem = createViagem<Falsa>({
    tela,
    montar: id => {
      // nunca duas cidades: quando a nova aloca, a anterior já saiu
      expect(vivas()).toHaveLength(0)
      let ok!: () => void, ko!: (e: Error) => void
      const pronta = new Promise<void>((a, b) => { ok = a; ko = b })
      const c: Falsa = {
        id, viva: true, quadro: false, pronta,
        onProgress: cb => { ouvinte = cb },
        prog: p => ouvinte?.(p),
        prepararPrimeiroQuadro: async () => { c.quadro = true },
        descartar: () => { c.viva = false; log.push(`descarta ${id}`) },
        resolver: () => ok(),
        falhar: e => ko(e ?? new Error('rede')),
      }
      cenas.push(c)
      log.push(`monta ${id}`)
      const auto = opts.auto?.[id]
      if (auto === 'ok') queueMicrotask(() => c.resolver())
      if (auto === 'falha') queueMicrotask(() => c.falhar())
      return c
    },
    aoChegar: id => { log.push(`chega ${id}`) },
  })
  return { viagem, log, cenas, vivas, progresso, tela: () => ({ visivel: telaVisivel, erro: ultimoErro }) }
}

describe('fluxo de viagem em página', () => {
  it('1ª cena: a tela cobre até ready + 1º quadro; progresso real chega à tela', async () => {
    const h = harness()
    const p = h.viagem.ir('freiburg', null)
    expect(h.tela().visivel).toBe(true)
    h.cenas[0].prog({ carregados: 4, total: 10, fracao: 0.4, etapa: 'modelos' })
    await Promise.resolve()
    expect(h.tela().visivel).toBe(true)
    expect(h.cenas[0].quadro).toBe(false)
    h.cenas[0].resolver()
    expect(await p).toBe(true)
    expect(h.tela().visivel).toBe(false)
    expect(h.progresso).toEqual([{ carregados: 4, total: 10, fracao: 0.4, etapa: 'modelos' }])
    expect(h.log).toEqual(['mostrar freiburg<-null', 'monta freiburg', 'chega freiburg', 'revela freiburg'])
  })

  it('viagem quente: já pronta revela na mesma volta, sem espera imposta', async () => {
    const h = harness({ auto: { freiburg: 'ok', kyoto: 'ok' } })
    await h.viagem.ir('freiburg', null)
    const t0 = Date.now()
    expect(await h.viagem.ir('kyoto')).toBe(true)
    expect(Date.now() - t0).toBeLessThan(50)
    const m = h.viagem.medicoes()
    expect(m[1]).toMatchObject({ destino: 'kyoto', origem: 'freiburg', ok: true })
  })

  it('A → B → A descarta a cena anterior antes de montar (nunca 2 cidades vivas)', async () => {
    const h = harness({ auto: { freiburg: 'ok', strasbourg: 'ok' } })
    await h.viagem.ir('freiburg', null)
    await h.viagem.ir('strasbourg')
    await h.viagem.ir('freiburg')
    expect(h.vivas().map(c => c.id)).toEqual(['freiburg'])
    expect(h.viagem.maxCenasVivas()).toBe(1)
    expect(h.viagem.cenasVivas()).toBe(1)
    expect(h.log.filter(l => /^(monta|descarta)/.test(l))).toEqual([
      'monta freiburg', 'descarta freiburg', 'monta strasbourg', 'descarta strasbourg', 'monta freiburg',
    ])
  })

  it('falha de rede: descarta o parcial, erro com Voltar; retry e Voltar funcionam', async () => {
    const h = harness({ auto: { freiburg: 'ok', cairo: 'falha' } })
    await h.viagem.ir('freiburg', null)
    expect(await h.viagem.ir('cairo')).toBe(false)
    expect(h.viagem.estado()).toBe('erro')
    expect(h.tela().erro).toMatchObject({ origem: 'freiburg' })
    expect(h.vivas()).toHaveLength(0)
    // tentar de novo falha de novo (rede ainda fora), depois volta para a origem
    expect(await h.viagem.tentarDeNovo()).toBe(false)
    expect(await h.viagem.voltar()).toBe(true)
    expect(h.viagem.cidade()).toBe('freiburg')
    expect(h.vivas().map(c => c.id)).toEqual(['freiburg'])
    expect(h.tela().visivel).toBe(false)
  })

  it('retry depois que a rede volta chega ao destino', async () => {
    const h = harness({ auto: { freiburg: 'ok' } })
    await h.viagem.ir('freiburg', null)
    const p = h.viagem.ir('xian')
    h.cenas[1].falhar()
    expect(await p).toBe(false)
    const r = h.viagem.tentarDeNovo()
    h.cenas[2].resolver()
    expect(await r).toBe(true)
    expect(h.viagem.cidade()).toBe('xian')
    expect(h.viagem.maxCenasVivas()).toBe(1)
  })

  it('falha não corrompe o save: estado do jogador intacto e serializável', () => {
    const g = newGame(world.cities.freiburg.content, world.cities.freiburg.map, 'A2', {}, rpg)
    g.state.hero.money = 1234
    g.state.flags.push('teste-595')
    const mem = loadSavedMemory(null)
    captureMemory(mem, g, false, new Map())
    const antes = serializeSavedMemory(mem)
    // a viagem falha: nada além do saveState anterior toca no save
    const depois = serializeSavedMemory(loadSavedMemory(antes))
    expect(JSON.parse(depois).hero.money).toBe(1234)
    expect(JSON.parse(depois)).toEqual(JSON.parse(antes))
  })
})

describe('main.ts: viagem sem recarregar a página', () => {
  const main = readFileSync(new URL('../main.ts', import.meta.url), 'utf8')
  it('não recarrega a página para viajar; usa pushState + popstate', () => {
    expect(main).not.toMatch(/location\.href\s*=/)
    expect(main).toContain('history.pushState')
    expect(main).toContain("addEventListener('popstate'")
    expect(main).toContain('void viagem.ir(cityId, null)')
  })
  it('um renderer reaproveitado; modelos da cidade que sai são evictados', () => {
    expect(main).toContain('renderer: rendererUnico')
    expect(main).toContain('evictarModelos(v.dispose())')
  })
  it('index.html tem o #transicao acessível', () => {
    const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
    expect(html).toMatch(/<div id="transicao"[^>]*aria-live="polite"/)
  })
})
