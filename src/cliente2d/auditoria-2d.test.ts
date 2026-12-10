// Auditoria independente do cliente integrado: DOM mínimo, modelo sem rede e grafo do build.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve, relative } from 'node:path'
import { gzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { criarAmbienteTeste2D, concluirCaminhoToque, drenarMicrotarefas } from './ambiente-teste-2d.ts'
import { criarSessao2d, MAPA_2D, SPRITES_2D } from './ponte2d.ts'
import * as mapa from './mapa.ts'
import * as sprites from './sprites.ts'
import { criarSessao2D } from './sessao.ts'
import { enviarFala2D, abrirConversa2D } from './conversa.ts'
import { montarCaderno2D } from './caderno.ts'
import { partidaVazia, processarTurno } from '../core/conversa/turno.ts'
import { PERCURSO_EN } from '../content/conversa/dublin.ts'
import { dublin } from '../content/dublin.ts'
import { curriculoEn } from '../content/curriculo/en.ts'
import { criarModelo, somarCustoPorCenaNoLog } from '../../server/modelo.ts'
import { custo, precosDoModelo } from '../core/conversa/resposta.ts'
import type { PedidoTurno } from '../core/conversa/tipos.ts'

const dist = resolve(import.meta.dirname, '../../dist')
function medirBundle(entrada: string, isolado: boolean) {
  const visitados = new Set<string>()
  const fila = [resolve(dist, entrada)]
  let js = 0, gzipJs = 0, total = 0, gzipTotal = 0, bytesThree = 0, tresEmIngles = 0
  while (fila.length) {
    const arquivo = fila.pop()!
    if (visitados.has(arquivo)) continue
    visitados.add(arquivo)
    const dados = readFileSync(arquivo)
    const codigo = dados.toString('utf8')
    total += dados.length
    gzipTotal += gzipSync(dados).length
    if (arquivo.endsWith('.js')) {
      js += dados.length
      gzipJs += gzipSync(dados).length
      if (/\/three-[^/]+\.js$/.test(arquivo)) bytesThree += dados.length
    }
    if (isolado) {
      // 'three' também é vocabulário legítimo de inglês; não apagar conteúdo pedagógico.
      tresEmIngles += [...codigo.matchAll(/\bthree\b/g)].length
      expect(/\b(?:THREE|WebGLRenderer|three\.js)\b|(?:^|[/'`"])three[-/]/.test(codigo), relative(dist, arquivo)).toBe(false)
    }
    // HTML src/href e especificadores de módulos (inclusive imports minificados e preload).
    const refs = arquivo.endsWith('.html')
      ? [...codigo.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css))["']/g)].map(m => m[1])
      : [...codigo.matchAll(/["'`]((?:\.\/|\/jogo\/|assets\/)[^"'`\s]+\.(?:js|css))["'`]/g)].map(m => m[1])
    for (const ref of refs) {
      fila.push(ref.startsWith('/jogo/') ? resolve(dist, ref.slice(6))
        : ref.startsWith('assets/') ? resolve(dist, ref) : resolve(dirname(arquivo), ref))
    }
  }
  expect(js).toBeGreaterThan(0)
  return { js, gzipJs, total, gzipTotal, bytesThree, tresEmIngles, arquivos: [...visitados].map(a => relative(dist, a)).sort() }
}

describe('auditoria integrada de Dublin 2D', () => {
  it('jornada real da interface: mala, estação, pub, rua, dono, pós-mala e Caderno persistido', async () => {
    expect(MAPA_2D).toBe(mapa)
    expect(SPRITES_2D).toBe(sprites)
    const { cliente, doc, storage } = criarAmbienteTeste2D()
    const tocar = async (x: number, y: number) => {
      expect(cliente.tocarNoTile(x, y)).not.toBeNull()
      concluirCaminhoToque(cliente, 40)
      await drenarMicrotarefas()
    }
    const falar = async (texto: string) => {
      doc.getElementById('dialogo-2d-input')!.value = texto
      doc.getElementById('dialogo-2d-form')!.dispatch('submit')
      await drenarMicrotarefas()
    }
    const fechar = () => expect(cliente.ui.fecharPainelAtivo()).toBe(true)
    expect(cliente.obterJogador().mapa).toBe('interior-connolly')
    await tocar(10, 1)
    expect(cliente.ui.painelAtivo()).toBe('inspecao')
    fechar()
    await tocar(3, 5)
    expect(cliente.ui.npcAtual()).toBe('ciaran')
    await falar('Can I help?')
    await falar('I can find the owner.')
    fechar()
    await tocar(6, 10)
    expect(cliente.obterJogador().mapa).toBe('exterior')
    await tocar(5, 14)
    expect(cliente.obterJogador().mapa).toBe('interior-lantern')
    await tocar(10, 2)
    expect(cliente.ui.npcAtual()).toBe('maeve')
    await falar('I found a green bag. Do you know E. D.?')
    fechar()
    const saida = mapa.obterMapa('interior-lantern').portais[0]
    await tocar(saida.x, saida.y)
    expect(cliente.obterJogador().mapa).toBe('exterior')
    await tocar(8, 8)
    expect(cliente.ui.npcAtual()).toBe('eoin')
    await falar('I found your green bag from Belfast at 10:15!')
    expect(cliente.sessao.obterEstado().estadoMala).toBe('resolvida')
    await falar('Are you going to Howth on the DART too?')
    expect(cliente.sessao.obterObjetivo()).toContain('Cena concluída')
    fechar()
    const entrada = mapa.obterMapa('exterior').portais.find(p => p.destinoMapa === 'interior-connolly')!
    await tocar(entrada.x, entrada.y)
    expect(cliente.obterJogador().mapa).toBe('interior-connolly')
    await tocar(10, 1)
    expect(cliente.ui.painelAtivo()).toBe('nenhum')
    expect(cliente.obterJogador()).toMatchObject({ x: 10, y: 1 })
    doc.getElementById('btn-caderno-2d')!.click()
    expect(cliente.ui.painelAtivo()).toBe('caderno')
    expect(doc.getElementById('caderno-2d-corpo')!.textContent).toContain('green bag')
    const restaurada = criarSessao2d({ storage, forcarLocal: true })
    expect(restaurada.obterObjetivo()).toContain('Cena concluída')
    expect(restaurada.gerarCaderno().vocabulario.some(v => v.termo === 'green bag')).toBe(true)
    cliente.destruir()
  })

  it('não permite cruzar turnos enquanto a abertura está pendente; falha de rede libera diálogo', async () => {
    let liberar!: () => void
    let chamadas = 0
    const fetchMock = (async () => {
      chamadas++
      await new Promise<void>(r => { liberar = r })
      return new Response('', { status: 503 })
    }) as typeof fetch
    const { cliente, doc } = criarAmbienteTeste2D({ forcarLocal: false, fetchImpl: fetchMock })
    cliente.tocarNoTile(3, 5)
    concluirCaminhoToque(cliente, 40)
    await drenarMicrotarefas()
    expect(cliente.ui.painelAtivo()).toBe('dialogo')
    const input = doc.getElementById('dialogo-2d-input')!
    expect(input.disabled).toBe(true)
    input.value = 'Can I help?'
    doc.getElementById('dialogo-2d-form')!.dispatch('submit')
    doc.getElementById('btn-caderno-2d')!.click()
    expect(cliente.ui.fecharPainelAtivo()).toBe(false)
    expect(chamadas).toBe(1)
    liberar()
    await drenarMicrotarefas()
    expect(input.disabled).toBe(false)
    expect(cliente.ui.fecharPainelAtivo()).toBe(true)
    expect(cliente.sessao.obterEstado().turnosTotais).toBe(1)
    cliente.destruir()
  })

  it('timeout inclui corpo HTTP que nunca termina e restaura a conversa local', async () => {
    const sessao = criarSessao2D({ storage: null })
    const fetchMock = (async () => new Response(new ReadableStream({ start() {} }))) as typeof fetch
    const r = await abrirConversa2D(sessao, 'ciaran', { fetch: fetchMock, timeoutMs: 20 })
    expect(r.motivoFallback).toBe('timeout')
    expect(r.origem).toBe('local')
    expect(r.resultado.resposta.fala.length).toBeGreaterThan(0)
  })

  it('inventário CC0 cobre todos os recursos visuais efetivamente usados', () => {
    const creditos = readFileSync(resolve(import.meta.dirname, 'CREDITOS-2D.md'), 'utf8')
    expect(creditos).toContain('CC0-1.0')
    expect(Object.keys(sprites.TILES_SPRITES).sort()).toEqual(Object.keys(mapa.TILES_META).sort())
    expect(Object.keys(sprites.TILES_SPRITES)).toHaveLength(28)
    expect(Object.keys(sprites.TILES_ANIMADOS)).toEqual(['agua'])
    expect(Object.values(sprites.SPRITE_JOGADOR).flat()).toHaveLength(8)
    expect(Object.keys(sprites.OBJETOS_SPRITES)).toEqual(['mala-verde'])
    expect(Object.keys(sprites.SPRITES_NPCS).sort()).toEqual([...mapa.NPCS_DUBLIN_2D].sort())
    expect(Object.keys(sprites.RETRATOS_NPCS).sort()).toEqual([...mapa.NPCS_DUBLIN_2D].sort())
    for (const grupo of ['28 tipos (29 frames)', '1 sprite', '8 frames', '6 sprites + 6 retratos']) expect(creditos).toContain(grupo)
  })

  it.skipIf(!existsSync(resolve(dist, '2d/index.html')))('audita os chunks reais após build: nenhum renderizador 3D e JS abaixo de 1 MiB', () => {
    const dois = medirBundle('2d/index.html', true)
    const tres = medirBundle('index.html', false)
    expect(dois.bytesThree).toBe(0)
    expect(dois.js).toBeLessThan(1024 * 1024)
    expect(dois.js).toBeLessThan(tres.js)
    expect(tres.bytesThree).toBeGreaterThan(0)
    console.log('BUNDLE_2D_3D', JSON.stringify({ dois, tres }))
  })

  it('orçamento por cena com prompts reais e cálculo/log do servidor, sem API nem cobrança', async () => {
    const sessao = criarSessao2D({ storage: null, agora: 1_765_320_000_000 })
    const partida = partidaVazia()
    const logs: Record<string, unknown>[] = []
    const medicoes: { bytes: number; entradaEstimada: number }[] = []
    const nomeModelo = 'claude-opus-5-5' // default de server/conversa.ts
    type ClienteModelo = NonNullable<Parameters<typeof criarModelo>[1]>
    const cliente = { messages: { create: async (p: { system?: unknown; messages: unknown; output_config?: unknown }) => {
      // Serialização integral dos blocos reais, incluindo schema; sem tokenizer oficial
      // offline, 4 bytes/token é uma hipótese (não contagem exata). Saída no teto do servidor.
      const bytes = Buffer.byteLength(JSON.stringify({ system: p.system, messages: p.messages, output_config: p.output_config }))
      const entradaEstimada = Math.ceil(bytes / 4)
      medicoes.push({ bytes, entradaEstimada })
      return { model: nomeModelo, stop_reason: 'end_turn', content: [{ type: 'text', text: '{"fala":[{"orig":"Hello!","rom":"","pt":"Olá!"}]}' }],
        usage: { input_tokens: entradaEstimada, output_tokens: 1200, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } }
    } } } as unknown as ClienteModelo
    let gasto = 0
    const modelo = criarModelo({ modelo: nomeModelo, raciocinio: false, maxTokens: 1200, precos: precosDoModelo(nomeModelo),
      registrar: linha => logs.push(linha), podeGastar: () => true, gastou: usd => { gasto += usd } }, cliente)
    const fetchMock = (async (_url, init) => {
      const ped = JSON.parse(String(init?.body)) as PedidoTurno
      // processarTurno chama montarContexto e monta histórico real antes do modelo.
      // Descartamos a fala sintética e usamos o fallback real para manter o roteiro reproduzível.
      const resultado = await processarTurno(partida, ped, {
        fichas: sessao.fichas, percurso: PERCURSO_EN, itens: curriculoEn.itens, pautas: dublin.pautas, // mesma fonte de server/conversa.ts, sem inventar configuração
        agora, modelo: async c => { await modelo(c); return null },
      })
      return new Response(JSON.stringify(resultado))
    }) as typeof fetch
    let agora = 1_765_320_000_000
    const opts = () => ({ fetch: fetchMock, agora: agora += 1000 })
    await abrirConversa2D(sessao, 'ciaran', opts())
    for (const fala of ['Can I help?', 'I can find the owner.', 'Lost and Found, please.', '10:15', 'My name is Ana. Thank you!']) {
      await enviarFala2D(sessao, 'ciaran', fala, opts())
    }
    expect(montarCaderno2D(sessao).progressoCena.malaConcluida).toBe(true)
    await enviarFala2D(sessao, 'ciaran', 'Which platform goes to Howth?', opts())
    await enviarFala2D(sessao, 'eoin', 'Are you going to Howth too?', opts())
    expect(montarCaderno2D(sessao).progressoCena.cenaCompleta).toBe(true)
    const resumo = somarCustoPorCenaNoLog(logs.map(l => JSON.stringify(l)))
    expect(resumo.totalTurnos).toBe(8)
    expect(resumo.porCena[sessao.pauta.id]?.turnos).toBe(3)
    const mala = somarCustoPorCenaNoLog(logs.slice(0, 6).map(l => JSON.stringify(l)))
    const posMala = somarCustoPorCenaNoLog(logs.slice(6).map(l => JSON.stringify(l)))
    expect(mala.totalTurnos).toBe(6)
    expect(posMala.totalTurnos).toBe(2)
    expect(mala.totalUsd + posMala.totalUsd).toBeCloseTo(resumo.totalUsd, 8)
    expect(resumo.totalUsd).toBeCloseTo(gasto, 8)
    expect(resumo.totalUsd).toBeGreaterThan(0)
    expect(resumo.totalUsd).toBeLessThan(0.6)
    expect(logs.every(l => Number.isFinite(l.custoUsd) && l.ok)).toBe(true)
    const haiku = (linhas: typeof logs) => linhas.reduce((acc, l) => acc + custo({
      entrada: Number(l.entrada), saida: Number(l.saida), cacheLeitura: Number(l.cacheLeitura), cacheEscrita: Number(l.cacheEscrita),
    }, precosDoModelo('claude-haiku-5-5')), 0)
    console.log('CUSTO_2D', JSON.stringify({ haikuMalaUsd: haiku(logs.slice(0, 6)), haikuPosMalaUsd: haiku(logs.slice(6)), modelo: nomeModelo, medicoes, resumo, malaUsd: mala.totalUsd, posMalaUsd: posMala.totalUsd }))
  })
})
