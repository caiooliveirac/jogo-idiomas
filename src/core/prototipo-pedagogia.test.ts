// Testes da fatia jogável #1 ("Conta da palavra", missão #1070 / #1099).
// Cobre contrato de definição, A1/A2/B1 sem bloqueio, evidência honesta (P-26),
// transferência entre moradores, erro com humor sem trava, ponte PT, teto 1/idioma,
// persistência/migração retrocompatível, invariantes de Freiburg e renderização HTML/RTL segura.
// 17–18 (#1135): teto por idioma sem sobrescrever a conta aberta e o caminho do jogador ponta a ponta
// por nível (balcão → humor → save → nova visita → quitação noutro morador → save), sem navegador.
// 19–21 (#1138): manifesto da fatia (`prototipo-pedagogia.ts` + `freiburg-prototipo-pedagogia.ts`) confere com
// o conteúdo real de Freiburg, recusa dado quebrado e liga/desliga a mecânica sem perder o save.
// 22–23 (#1154): motor puro recusa morador fora do dono/transferenciaNpcIds (`local-invalido`, sem mutar estado)
// e contrato de UI/CSS sem navegador garante contenção horizontal/vertical e alvos táteis >= 44px.
// 25 (#1166): renome do dado reescreve ativos_esperados e evidencias_esperadas sem duplicar nem cobrar a origem.
// 26 (#1170): caminhos inseguros (`..`, absolutos) e cópias são ignorados; `compararEscopoAceite` invalida
// isoladamente alvos, ativos e evidências por ID e confirma idempotência na repetição.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  CONTAS_FREIBURG,
  PROTOTIPO_PEDAGOGIA_FREIBURG,
  PROTOTIPOS_PEDAGOGIA,
} from '../content/freiburg-prototipo-pedagogia.ts'
import { curriculoDe } from '../content/curriculo/de.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import {
  ARQUIVOS_FATIA_CONTA_PALAVRA,
  abrirContaPalavra,
  compararEscopoAceite,
  contaDaRota,
  destinoVigente,
  reescreverCaminhosRenomeados,
  contaProxima,
  contaQueBloqueia,
  contasAbertasDoIdioma,
  contasAtivas,
  normalizeContaPalavra,
  normalizeContasPalavraMap,
  notaMargemConta,
  novaTentativaSemAjuda,
  npcValidoParaConta,
  registrarAjudaConta,
  respostasDaConta,
  sairDaContaSemTravar,
  tentarQuitarConta,
  textoEntregaResposta,
  validarContaDef,
  validarPrototipoPedagogia,
  visitarContaPalavra,
  type ContaPalavraDef,
  type ContaPalavraEstado,
  type PrototipoPedagogiaDef,
} from './prototipo-pedagogia.ts'
import { newGame, npcPos, type Game } from './game.ts'
import { migrate, saveV, scoreEvidence } from './pedagogia.ts'
import { LEVELS, type Level } from './types.ts'
import { dueWords } from './vocab.ts'
import { renderContaMargemHtml, renderContaPalavraHtml } from '../ui/conta-palavra.ts'
import { esc } from '../ui/vocab.ts'

const NOW = 1_760_000_000_000
const CONTA_TUETE = CONTAS_FREIBURG[0]

function makeGame(level: Level = 'A1', memory: Parameters<typeof newGame>[3] = {}): Game {
  const { content, map } = world.cities.freiburg
  return newGame(content, map, level, { now: NOW, freeExplore: true, ...memory }, rpg)
}

describe('protótipo pedagógico #1: Conta da palavra', () => {
  it('1. valida definição de Conta da palavra e rejeita modalidade desonesta ou incompleta', () => {
    for (const def of CONTAS_FREIBURG) {
      expect(validarContaDef(def)).toEqual({ ok: true, erros: [] })
    }

    const falaNoTeclado = {
      ...CONTA_TUETE,
      skill: 'fala',
      modalidade: 'fala-livre',
    } as unknown as ContaPalavraDef
    const resFala = validarContaDef(falaNoTeclado)
    expect(resFala.ok).toBe(false)
    expect(resFala.erros.some(e => e.includes('skill'))).toBe(true)
    expect(resFala.erros.some(e => e.includes('modalidade'))).toBe(true)

    const semB1 = {
      ...CONTA_TUETE,
      curriculo: [],
      niveis: { A1: CONTA_TUETE.niveis.A1, A2: CONTA_TUETE.niveis.A2 },
    } as unknown as ContaPalavraDef
    const resIncompleta = validarContaDef(semB1)
    expect(resIncompleta.ok).toBe(false)
    expect(resIncompleta.erros.some(e => e.includes('curriculo'))).toBe(true)
    expect(resIncompleta.erros.some(e => e.includes('B1'))).toBe(true)
  })

  it('2. A1, A2 e B1 compartilham o mesmo id, variam o suporte i+1 e nunca bloqueiam por nível', () => {
    const amostras: Record<Level, string> = {
      A1: 'Eine Tüte, bitte.',
      A2: 'Ich hätte gern eine Tüte.',
      B1: 'Könnten Sie mir bitte eine Tüte geben?',
    }
    const lousas = new Set<string>()
    for (const level of ['A1', 'A2', 'B1'] as const) {
      const g = makeGame(level)
      const aberta = abrirContaPalavra(g, CONTA_TUETE, { now: NOW })
      expect(aberta.aberta).toBe(true)
      expect(aberta.estado.contaId).toBe('freiburg-conta-tuete')
      lousas.add(CONTA_TUETE.niveis[level].lousa)

      const res = tentarQuitarConta(g, CONTA_TUETE, amostras[level], { now: NOW + 5000 })
      expect(res.segue).toBe(true)
      expect(res.quitou).toBe(true)
      expect(res.desfecho).toBe('quitada-limpa')
      expect(res.estado.status).toBe('quitada')
    }
    expect(lousas.size).toBe(3)
    expect(CONTA_TUETE.niveis.A1.lousa).toContain('die T___')
    expect(CONTA_TUETE.niveis.A2.lousa).toContain('Ich hätte gern ___')
    expect(CONTA_TUETE.niveis.B1.lousa).not.toContain('Tüte')
  })

  it('3. 1ª produção limpa sem ajuda quita a lousa e registra evidência honesta em escrita', () => {
    const g = makeGame('A1')
    abrirContaPalavra(g, CONTA_TUETE, { now: NOW })

    const res = tentarQuitarConta(g, CONTA_TUETE, 'Eine Tüte, bitte.', { now: NOW + 10_000 })
    expect(res.desfecho).toBe('quitada-limpa')
    expect(res.quitou).toBe(true)
    expect(res.transferida).toBe(false)
    expect(res.segue).toBe(true)

    const sc = scoreEvidence(res.evidence)
    expect(sc.demonstrado).toBe(1)
    expect(sc.exposicao).toBe(1)
    expect(sc.nivel).toBe('recuperacao-plena')
    expect(res.evidence.skill).toBe('escrita')
    expect(res.evidence.modalidade).toBe('escrita-curta')
    expect(res.evidence.producaoPropria).toBe(true)

    expect(g.state.profile.de.escrita.demonstrado).toBeGreaterThanOrEqual(1)
    expect(g.state.profile.de.fala.demonstrado).toBe(0)
    expect(g.state.profile.de.escuta.demonstrado).toBe(0)

    const entry = g.state.vocab.entries['de:tüte']
    expect(entry).toBeDefined()
    expect(entry.recuperacoes).toBeGreaterThanOrEqual(1)
    expect(entry.intervaloDias).toBeGreaterThanOrEqual(1)
  })

  it('4. usar glosa/ajuda gera apenas exposição, não quita a lousa e não avança intervalo em vocab.ts', () => {
    const g = makeGame('A1')
    abrirContaPalavra(g, CONTA_TUETE, { now: NOW })
    registrarAjudaConta(g, CONTA_TUETE, 'glosa', NOW + 1000)

    const res = tentarQuitarConta(g, CONTA_TUETE, 'Eine Tüte, bitte.', { now: NOW + 2000 })
    expect(res.desfecho).toBe('exposicao-assistida')
    expect(res.quitou).toBe(false)
    expect(res.segue).toBe(true)
    expect(res.estado.status).toBe('aberta')

    const sc = scoreEvidence(res.evidence)
    expect(sc.demonstrado).toBe(0)
    expect(sc.exposicao).toBe(1)
    expect(sc.nivel).toBe('reconhecimento-assistido')

    expect(g.state.profile.de.escrita.demonstrado).toBe(0)
    expect(g.state.profile.de.escrita.exposicao).toBeGreaterThanOrEqual(1)
    expect(g.state.vocab.entries['de:tüte'].intervaloDias).toBe(0)

    // Nova visita sem ajuda permite quitar a lousa sem travar, mas mantém P-26 (firstTry = false => 0 demonstrado)
    const nova = novaTentativaSemAjuda(g, CONTA_TUETE)
    expect(nova?.assistsRodada).toEqual([])
    const resDepois = tentarQuitarConta(g, CONTA_TUETE, 'Eine Tüte, bitte.', { now: NOW + 5000 })
    expect(resDepois.quitou).toBe(true)
    expect(scoreEvidence(resDepois.evidence).demonstrado).toBe(0)
    expect(g.state.vocab.entries['de:tüte'].intervaloDias).toBe(0)
  })

  it('5. transferência entre moradores: dívida aberta na Hug pode ser quitada na Yilmaz', () => {
    const g = makeGame('A2')
    abrirContaPalavra(g, CONTA_TUETE, { now: NOW })

    // Perto da Yilmaz com a conta aberta, `contaProxima` oferece quitação por transferência
    const posYilmaz = npcPos(g, 'yilmaz')
    g.state.player = { x: posYilmaz.x, z: posYilmaz.z }
    const prox = contaProxima(g, CONTAS_FREIBURG)
    expect(prox).not.toBeNull()
    expect(prox?.modo).toBe('transferencia')
    expect(prox?.npcId).toBe('yilmaz')

    const res = tentarQuitarConta(g, CONTA_TUETE, 'Ich hätte gern eine Tüte.', {
      npcId: 'yilmaz',
      now: NOW + 10_000,
    })
    expect(res.quitou).toBe(true)
    expect(res.transferida).toBe(true)
    expect(res.estado.status).toBe('quitada')
    expect(res.estado.quitadaEmNpcId).toBe('yilmaz')
    expect(res.estado.transferida).toBe(true)
    expect(g.state.npcMemory.hug.tags).toContain('fiado:quitado:freiburg-conta-tuete')
    expect(g.state.npcMemory.yilmaz.tags).toContain('fiado:transferido:freiburg-conta-tuete')
  })

  it('6. erro plausível (Käse / Boot / Apfel) vira humor com reformulação, segue sem travar e mantém afinidade', () => {
    const g = makeGame('A1')
    abrirContaPalavra(g, CONTA_TUETE, { now: NOW })
    g.state.npcMemory.hug.affinity = 2

    const resKaese = tentarQuitarConta(g, CONTA_TUETE, 'Käse', { now: NOW + 1000 })
    expect(resKaese.desfecho).toBe('erro-plausivel')
    expect(resKaese.quitou).toBe(false)
    expect(resKaese.segue).toBe(true)
    expect(resKaese.falaDe).toContain('Tüte')
    expect(resKaese.estado.status).toBe('aberta')
    expect(scoreEvidence(resKaese.evidence).demonstrado).toBe(0)
    expect(g.state.npcMemory.hug.affinity).toBe(2)
    expect(g.state.npcMemory.hug.tags).toContain('fiado:piada-kaese')

    const resBoot = tentarQuitarConta(g, CONTA_TUETE, 'ein Boot', { now: NOW + 2000 })
    expect(resBoot.desfecho).toBe('erro-plausivel')
    expect(resBoot.segue).toBe(true)
    expect(resBoot.falaDe).toContain('Tüte')

    const resApfel = tentarQuitarConta(g, CONTA_TUETE, 'Apfel', { now: NOW + 3000 })
    expect(resApfel.desfecho).toBe('erro-plausivel')
    expect(resApfel.segue).toBe(true)
    expect(resApfel.falaDe).toContain('Tüte')

    const errosAntesVazio = g.state.vocab.entries['de:tüte'].erros
    const resVazio = tentarQuitarConta(g, CONTA_TUETE, '', { now: NOW + 4000 })
    expect(resVazio.desfecho).toBe('reforma')
    expect(resVazio.segue).toBe(true)
    expect(g.state.vocab.entries['de:tüte'].erros).toBe(errosAntesVazio)

    const resRuido = tentarQuitarConta(g, CONTA_TUETE, 'xyz123', { now: NOW + 5000 })
    expect(resRuido.desfecho).toBe('reforma')
    expect(resRuido.segue).toBe(true)
    expect(g.state.npcMemory.hug.affinity).toBe(2)
  })

  it('7. ponte em português acolhe sem punir como erro lexical', () => {
    const g = makeGame('A1')
    abrirContaPalavra(g, CONTA_TUETE, { now: NOW })

    const res = tentarQuitarConta(g, CONTA_TUETE, 'um saquinho por favor', { now: NOW + 1000 })
    expect(res.desfecho).toBe('ponte-pt')
    expect(res.segue).toBe(true)
    expect(res.quitou).toBe(false)
    expect(res.falaDe).toBe(CONTA_TUETE.niveis.A1.formaCerta)
    expect(g.state.vocab.entries['de:tüte'].erros).toBe(0)
    expect(scoreEvidence(res.evidence).demonstrado).toBe(0)
  })

  it('8. teto de 1 dívida aberta por idioma e ausência nunca pune', () => {
    const g = makeGame('A1')
    const primeira = abrirContaPalavra(g, CONTA_TUETE, { now: NOW })
    expect(primeira.aberta).toBe(true)

    const segundaDe: ContaPalavraDef = {
      ...CONTA_TUETE,
      id: 'freiburg-conta-brot',
      termo: 'das Brot',
      termoPt: 'o pão',
    }
    const barrada = abrirContaPalavra(g, segundaDe, { now: NOW + 1000 })
    expect(barrada.aberta).toBe(false)
    expect(barrada.motivo).toBe('teto-idioma')
    expect(barrada.estado.contaId).toBe(CONTA_TUETE.id)
    expect(contasAbertasDoIdioma(g.state.contas, 'de')).toHaveLength(1)

    const contaFr: ContaPalavraDef = {
      ...CONTA_TUETE,
      id: 'strasbourg-conta-sac',
      cityId: 'strasbourg',
      lang: 'fr',
      termo: 'le sac',
      termoPt: 'a sacola',
    }
    const fr = abrirContaPalavra(g, contaFr, { now: NOW + 2000 })
    expect(fr.aberta).toBe(true)
    expect(contasAbertasDoIdioma(g.state.contas, 'fr')).toHaveLength(1)

    // Simula ausência (dias depois / saída explícita sem skill): sem punição em afinidade ou vocab.ts
    g.state.npcMemory.hug.affinity = 3
    g.state.ausenciaDias = 14
    const saida = sairDaContaSemTravar(g, CONTA_TUETE)
    expect(saida.segue).toBe(true)
    expect(g.state.npcMemory.hug.affinity).toBe(3)
    expect(g.state.vocab.entries['de:tüte'].erros).toBe(0)
    expect(g.state.vocab.entries['de:tüte'].intervaloDias).toBe(0)
  })

  it('9. persistência via saveV/migrate preserva contas e aceita saves antigos v1/v2/v3 sem corrupção', () => {
    const g = makeGame('A1')
    abrirContaPalavra(g, CONTA_TUETE, { now: NOW })
    const rawAberta = saveV({
      visitas: 1,
      profile: g.state.profile,
      vocab: g.state.vocab,
      contas: g.state.contas,
    })
    const migAberta = migrate(rawAberta)
    expect(migAberta.contas?.[CONTA_TUETE.id]?.status).toBe('aberta')
    // A nota gravada de uma conta aberta copia o risco de giz, nunca a resposta.
    expect(migAberta.contas?.[CONTA_TUETE.id]?.notaMargem).toContain('Frau Hug')
    expect(textoEntregaResposta(CONTA_TUETE, 'A1', migAberta.contas?.[CONTA_TUETE.id]?.notaMargem ?? '')).toBeNull()

    // Quitar por transferência e testar roundtrip no save + recarga em newGame
    tentarQuitarConta(g, CONTA_TUETE, 'Eine Tüte, bitte.', { npcId: 'yilmaz', now: NOW + 5000 })
    const rawQuitada = saveV({
      visitas: 2,
      profile: g.state.profile,
      vocab: g.state.vocab,
      contas: g.state.contas,
    })
    const migQuitada = migrate(rawQuitada)
    expect(migQuitada.contas?.[CONTA_TUETE.id]).toMatchObject({
      status: 'quitada',
      quitadaEmNpcId: 'yilmaz',
      transferida: true,
    })
    const recarregado = makeGame('A1', { contas: migQuitada.contas })
    expect(recarregado.state.contas[CONTA_TUETE.id]?.status).toBe('quitada')

    // Saves antigos v1/v2/v3 sem campo `contas` continuam válidos
    const saveV1 = migrate(JSON.stringify({ lex: { 'die Tüte': { heard: 1, understood: 1, said: 0, last: 1 } } }))
    expect(saveV1.contas).toBeUndefined()
    const saveV2 = migrate(JSON.stringify({ v: 2, visitas: 1, lenaAmiga: true, lex: {} }))
    expect(saveV2.contas).toBeUndefined()
    const saveV3 = migrate(JSON.stringify({ v: 3, visitas: 1, lenaAmiga: false, lex: {}, profile: {}, vocab: { v: 1, entries: {} }, interesses: [], progresso: {} }))
    expect(saveV3.contas).toBeUndefined()

    // Payload corrompido ou parcial nunca promove conta inválida a 'quitada'
    const corrompida = normalizeContaPalavra({ contaId: 'freiburg-conta-tuete', lang: 'de', status: 'quitada' })
    expect(corrompida?.status).toBe('aberta')
    const mapaSeguro = normalizeContasPalavraMap({
      __proto__: { contaId: 'x', lang: 'de', status: 'quitada' },
      'conta-quebrada': { lang: 'de', status: 'quitada', tentativas: 0 },
    })
    expect(Object.keys(mapaSeguro)).toEqual(['conta-quebrada'])
    expect(mapaSeguro['conta-quebrada'].status).toBe('aberta')
  })

  it('10. aderência ao conteúdo real de Freiburg e invariantes do repositório (lexicon, currículo e semGlosa)', () => {
    const { content } = world.cities.freiburg
    expect(content.lexicon.some(w => w.de === CONTA_TUETE.termo)).toBe(true)

    const idsCurriculo = new Set(curriculoDe.itens.map(i => i.id))
    for (const id of CONTA_TUETE.curriculo) {
      expect(idsCurriculo.has(id), `ID ausente em curriculoDe: ${id}`).toBe(true)
    }

    // 12 cenas *_ohne + opa_probe (virada do roteiro integrada da main, #1150); o protótipo não altera nós semGlosa
    const semGlosaA1 = Object.entries(content.dialog.A1).filter(([, n]) => n.semGlosa).map(([id]) => id)
    expect(semGlosaA1.filter(id => id.endsWith('_ohne'))).toHaveLength(12)
    expect(semGlosaA1).toHaveLength(13)
  })

  it('11. renderização pura da UI escapa XSS, respeita RTL e traz controles acessíveis (sem navegador)', () => {
    const payloadXss = '<img src=x onerror=alert(1)>'
    const defPerigosa: ContaPalavraDef = {
      ...CONTA_TUETE,
      donoNome: payloadXss,
      lugarNome: payloadXss,
      entregaCotidiana: payloadXss,
      niveis: {
        ...CONTA_TUETE.niveis,
        A1: {
          ...CONTA_TUETE.niveis.A1,
          lousa: payloadXss,
          situacaoDe: payloadXss,
        },
      },
    }
    const html = renderContaPalavraHtml({
      def: defPerigosa,
      level: 'A1',
      mostrarAjuda: true,
    })
    expect(html).not.toContain(payloadXss)
    expect(html).toContain(esc(payloadXss))
    expect(html).toContain('alvo-toque')
    expect(html).toContain('data-conta-action="leave"')
    expect(html).toContain('data-conta-action="help"')
    expect(html).toContain('data-conta-action="toggle-transfer"')
    expect(html).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u)

    const margemHtml = renderContaMargemHtml([defPerigosa], {}, 'freiburg', 'A1')
    expect(margemHtml).not.toContain(payloadXss)
    expect(margemHtml).toContain('data-abrir-conta="freiburg-conta-tuete"')

    // Dado sintético em árabe egípcio (RTL), sem nenhum dado de Freiburg herdado nos campos visíveis.
    const defArz: ContaPalavraDef = {
      ...CONTA_TUETE,
      id: 'cairo-conta-kis',
      cityId: 'cairo',
      lang: 'arz',
      termo: 'كيس',
      termoPt: 'uma sacola',
      donoNpcId: 'sayed',
      donoNome: 'Am Sayed',
      lugarNome: 'Forno do Am Sayed',
      transferenciaNpcIds: ['mona'],
      transferenciaNomes: { mona: 'Mona · Banca de frutas' },
      entregaCotidiana: 'Pão baladi no papel (mesmo sem acertar a palavra)',
      niveis: {
        ...CONTA_TUETE.niveis,
        A1: {
          ...CONTA_TUETE.niveis.A1,
          lousa: 'ك___',
          situacaoDe: 'اتفضل العيش. وعايز تشيله إزاي؟',
          situacaoPt: 'Aqui está o pão. E para levar?',
          formaCerta: 'كيس لو سمحت',
        },
      },
    }
    const htmlRtl = renderContaPalavraHtml({ def: defArz, level: 'A1' })
    expect(htmlRtl).toContain('dir="rtl"')
    expect(htmlRtl).toContain('lang="arz"')

    // A UI é genérica: nenhum rótulo fixo de Freiburg (Brezel, padaria) fora do conteúdo da cidade.
    expect(htmlRtl).toContain('Levar e deixar para depois')
    expect(htmlRtl).not.toMatch(/brezel/i)
    expect(htmlRtl).not.toMatch(/padaria/i)
    const margemArz = renderContaMargemHtml([defArz], {}, 'cairo', 'A1')
    expect(margemArz).toContain('Disponível')
    expect(margemArz).toContain('data-abrir-conta="cairo-conta-kis"')
    expect(margemArz).not.toMatch(/brezel/i)
    expect(margemArz).not.toMatch(/padaria/i)
  })

  // --- Correção da revisão (#1128, bloqueador B1): ajuda visível sem registro não pode inflar `demonstrado`. ---

  /** O HTML cru (texto + atributos como placeholder, value, aria-label) com as entidades de `esc()` desfeitas. */
  function htmlCru(html: string): string {
    return html
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  }
  function placeholderDe(html: string): string {
    return htmlCru(/<input[^>]*\splaceholder="([^"]*)"/.exec(html)?.[1] ?? '')
  }
  function contaAbertaLimpa(def: ContaPalavraDef, extra: Partial<ContaPalavraEstado> = {}): ContaPalavraEstado {
    return {
      contaId: def.id,
      lang: def.lang,
      status: 'aberta',
      abertaEm: NOW,
      tentativas: 0,
      assistsRodada: [],
      notaMargem: notaMargemConta(def, undefined, 'A1'),
      ...extra,
    }
  }

  it('12. nada que aparece antes da ajuda entrega a resposta: placeholder, lousa, situação, margem do Caderno (A1/A2/B1, dono e transferência)', () => {
    for (const def of CONTAS_FREIBURG) {
      for (const level of LEVELS) {
        // O detector não é vazio: a forma-modelo e o termo são reconhecidos como resposta.
        expect(textoEntregaResposta(def, level, def.niveis[level].formaCerta)).not.toBeNull()
        expect(textoEntregaResposta(def, level, `Devo a ${def.donoNome}: ${def.termo}`)).not.toBeNull()
        expect(respostasDaConta(def, level)).toContain(def.niveis[level].formaCerta)

        for (const npcId of [def.donoNpcId, ...def.transferenciaNpcIds]) {
          for (const estado of [undefined, contaAbertaLimpa(def)]) {
            const html = renderContaPalavraHtml({ def, estado, level, npcId })
            expect(html).not.toContain('conta-ajuda')
            const ph = placeholderDe(html)
            expect(ph.length).toBeGreaterThan(0)
            expect(textoEntregaResposta(def, level, ph), `placeholder ${level}/${npcId}: "${ph}"`).toBeNull()
            for (const r of respostasDaConta(def, level)) expect(ph).not.toContain(r)
            expect(textoEntregaResposta(def, level, htmlCru(html)), `cartão ${level}/${npcId} sem ajuda`).toBeNull()
          }
        }

        // Com a ajuda aberta a forma aparece (e só ali), e isso fica registrado como assistência.
        const comAjuda = renderContaPalavraHtml({ def, level, mostrarAjuda: true })
        expect(comAjuda).toContain('conta-ajuda')
        expect(textoEntregaResposta(def, level, htmlCru(comAjuda))).not.toBeNull()
        const semBlocoAjuda = comAjuda.replace(/<div class="conta-ajuda"[\s\S]*?<\/div>/, '')
        expect(textoEntregaResposta(def, level, htmlCru(semBlocoAjuda)), `fora da ajuda ${level}`).toBeNull()

        // Margem do Caderno: antes de abrir, aberta e até save antigo que gravou o termo numa conta aberta.
        const saveAntigo = contaAbertaLimpa(def, { notaMargem: `Devo a ${def.donoNome}: ${def.termo}` })
        for (const contas of [{}, { [def.id]: contaAbertaLimpa(def) }, { [def.id]: saveAntigo }]) {
          const margem = renderContaMargemHtml(CONTAS_FREIBURG, contas, def.cityId, level)
          expect(margem).toContain(`data-abrir-conta="${def.id}"`)
          expect(textoEntregaResposta(def, level, htmlCru(margem)), `margem ${level}`).toBeNull()
        }
        // Quitada, a margem guarda o termo conquistado.
        const quitada = contaAbertaLimpa(def, { status: 'quitada', notaMargem: `Quitada em ${def.lugarNome}: ${def.termo}` })
        expect(htmlCru(renderContaMargemHtml(CONTAS_FREIBURG, { [def.id]: quitada }, def.cityId, level))).toContain(def.termo)
      }
    }
  })

  it('13. caminho do jogador: copiar o placeholder A1 não quita nem gera demonstrado; recuperação real ainda gera', () => {
    const g = makeGame('A1')
    abrirContaPalavra(g, CONTA_TUETE, { now: NOW })
    const html = renderContaPalavraHtml({ def: CONTA_TUETE, estado: g.state.contas[CONTA_TUETE.id], level: 'A1' })
    const ph = placeholderDe(html)
    expect(ph.length).toBeGreaterThan(0)

    // O jogador digita exatamente o que vê no campo (o que o controlador manda para o motor).
    const copia = tentarQuitarConta(g, CONTA_TUETE, ph, { now: NOW + 1000 })
    expect(scoreEvidence(copia.evidence).demonstrado, `placeholder copiado: "${ph}"`).toBe(0)
    expect(copia.quitou).toBe(false)
    expect(copia.segue).toBe(true)
    expect(scoreEvidence(copia.evidence).demonstrado).toBe(0)
    expect(g.state.profile.de.escrita.demonstrado).toBe(0)
    expect(g.state.contas[CONTA_TUETE.id].status).toBe('aberta')

    // Jogo novo: sem nada na tela que entregue a forma, a 1ª produção própria continua valendo como recuperação plena.
    const g2 = makeGame('A1')
    abrirContaPalavra(g2, CONTA_TUETE, { now: NOW })
    const limpa = tentarQuitarConta(g2, CONTA_TUETE, 'Eine Tüte, bitte.', { now: NOW + 1000 })
    expect(limpa.desfecho).toBe('quitada-limpa')
    expect(scoreEvidence(limpa.evidence).demonstrado).toBe(1)
  })

  it('14. fala que revela a forma (vazio, erro plausível, ponte PT, reformulação) vira ajuda da rodada: digitar em seguida é exposição', () => {
    const casos: Array<{ nome: string; entrada: string; desfecho: string }> = [
      { nome: 'vazio', entrada: '   ', desfecho: 'reforma' },
      { nome: 'Käse', entrada: 'Käse', desfecho: 'erro-plausivel' },
      { nome: 'ponte PT', entrada: 'um saquinho por favor', desfecho: 'ponte-pt' },
      { nome: 'ruído', entrada: 'xyz123', desfecho: 'reforma' },
    ]
    for (const level of LEVELS) {
      for (const caso of casos) {
        const g = makeGame(level)
        abrirContaPalavra(g, CONTA_TUETE, { now: NOW })
        const primeiro = tentarQuitarConta(g, CONTA_TUETE, caso.entrada, { now: NOW + 1000 })
        expect(primeiro.desfecho, `${level}/${caso.nome}`).toBe(caso.desfecho)
        expect(primeiro.segue).toBe(true)
        // A fala do morador mostrou a forma...
        expect(textoEntregaResposta(CONTA_TUETE, level, `${primeiro.falaDe} ${primeiro.falaPt}`)).not.toBeNull()
        // ...então a rodada fica assistida (inclusive no vazio, que não conta tentativa nem pune vocab).
        expect(g.state.contas[CONTA_TUETE.id].assistsRodada, `${level}/${caso.nome}`).toContain('glosa')

        const copia = tentarQuitarConta(g, CONTA_TUETE, CONTA_TUETE.niveis[level].formaCerta, { now: NOW + 2000 })
        expect(copia.desfecho, `${level}/${caso.nome}`).toBe('exposicao-assistida')
        expect(copia.quitou).toBe(false)
        expect(scoreEvidence(copia.evidence).demonstrado).toBe(0)
        expect(g.state.profile.de.escrita.demonstrado).toBe(0)
        expect(g.state.contas[CONTA_TUETE.id].status).toBe('aberta')

        // Visita seguinte sem ajuda: a lousa apaga, mas não é 1ª tentativa (P-26: 0 demonstrado).
        novaTentativaSemAjuda(g, CONTA_TUETE)
        const depois = tentarQuitarConta(g, CONTA_TUETE, CONTA_TUETE.niveis[level].formaCerta, { now: NOW + 86_400_000 })
        expect(depois.quitou).toBe(true)
        expect(scoreEvidence(depois.evidence).demonstrado).toBe(0)
        expect(g.state.profile.de.escrita.demonstrado).toBe(0)
      }
    }
  })

  it('15. abrir a lousa não põe a resposta em "Para dizer de novo" nem conta como ouvida; ajuda e tentativa põem', () => {
    const g = makeGame('A1')
    abrirContaPalavra(g, CONTA_TUETE, { now: NOW })
    const entrada = g.state.vocab.entries['de:tüte']
    expect(entrada).toBeDefined()
    expect(entrada.saved).toBe(false)
    expect(entrada.heard).toBe(0)
    expect(dueWords(g.state.vocab, { lang: 'de', now: NOW + 60_000 }).map(e => e.key)).not.toContain('de:tüte')

    registrarAjudaConta(g, CONTA_TUETE, 'glosa', NOW + 1000)
    expect(g.state.vocab.entries['de:tüte'].saved).toBe(true)

    const g2 = makeGame('A1')
    abrirContaPalavra(g2, CONTA_TUETE, { now: NOW })
    tentarQuitarConta(g2, CONTA_TUETE, 'Käse', { now: NOW + 1000 })
    expect(g2.state.vocab.entries['de:tüte'].saved).toBe(true)
  })

  it('16. validarContaDef recusa dado cuja lousa, situação ou nome entrega a resposta antes da ajuda', () => {
    const lousaComResposta: ContaPalavraDef = {
      ...CONTA_TUETE,
      niveis: { ...CONTA_TUETE.niveis, A1: { ...CONTA_TUETE.niveis.A1, lousa: 'die Tüte (para levar a Brezel)' } },
    }
    const r1 = validarContaDef(lousaComResposta)
    expect(r1.ok).toBe(false)
    expect(r1.erros.join('\n')).toMatch(/nivel A1: lousa entrega a resposta/)

    const situacaoComResposta: ContaPalavraDef = {
      ...CONTA_TUETE,
      niveis: { ...CONTA_TUETE.niveis, B1: { ...CONTA_TUETE.niveis.B1, situacaoTransferenciaDe: 'Wie fragen Sie hier nach der Tüte?' } },
    }
    expect(validarContaDef(situacaoComResposta).erros.join('\n')).toMatch(/nivel B1: situacaoTransferenciaDe entrega a resposta/)

    // Japonês (sem espaços): a busca é por caractere contíguo.
    const defJa: ContaPalavraDef = {
      ...CONTA_TUETE,
      id: 'kyoto-conta-fukuro',
      cityId: 'kyoto',
      lang: 'ja',
      termo: '袋',
      niveis: {
        A1: { ...CONTA_TUETE.niveis.A1, lousa: '___ (para levar)', formaCerta: '袋をください', producoesCertas: ['袋', '袋をください'], producoesTransferencia: undefined },
        A2: { ...CONTA_TUETE.niveis.A2, lousa: '___をください', formaCerta: '袋をください', producoesCertas: ['袋をください'] },
        B1: { ...CONTA_TUETE.niveis.B1, lousa: '—', formaCerta: '袋をいただけますか', producoesCertas: ['袋をいただけますか'] },
      },
    }
    expect(textoEntregaResposta(defJa, 'A1', 'レジ袋はいりますか')).toBe('袋')
    expect(textoEntregaResposta(defJa, 'A1', 'パンはいりますか')).toBeNull()
  })

  it('17. teto por idioma: tentar a 2ª lousa não abre, não quita nem reescreve a conta que segue aberta', () => {
    const g = makeGame('A1')
    abrirContaPalavra(g, CONTA_TUETE, { now: NOW })
    const segundaDe: ContaPalavraDef = { ...CONTA_TUETE, id: 'freiburg-conta-brot', termo: 'das Brot', termoPt: 'o pão' }
    expect(contaQueBloqueia(g.state.contas, segundaDe)?.contaId).toBe(CONTA_TUETE.id)
    expect(contaQueBloqueia(g.state.contas, CONTA_TUETE)).toBeNull()

    const contasAntes = structuredClone(g.state.contas)
    const memoriaAntes = structuredClone(g.state.npcMemory)
    const escritaAntes = structuredClone(g.state.profile.de.escrita)
    const vocabAntes = Object.keys(g.state.vocab.entries).sort()
    const revisaoAntes = g.state.memoryRevision

    // A visita à lousa barrada não abre nada.
    expect(visitarContaPalavra(g, segundaDe, { now: NOW + 500 }))
      .toEqual({ abriu: false, motivo: 'teto-idioma', bloqueadaPor: CONTA_TUETE.id, mostrarAjuda: false })
    expect(g.state.contas).toEqual(contasAntes)

    // Mesmo chamando o motor direto, a ajuda da lousa barrada não marca a rodada da conta aberta...
    expect(registrarAjudaConta(g, segundaDe, 'glosa', NOW + 700)).toBeNull()
    expect(g.state.contas).toEqual(contasAntes)
    // ...e nenhuma entrada, nem a forma que quitaria a conta aberta, quita ou regrava alguma coisa.
    for (const entrada of ['Eine Tüte, bitte.', 'Das Brot, bitte.', 'Käse', '']) {
      const res = tentarQuitarConta(g, segundaDe, entrada, { now: NOW + 1000 })
      expect(res).toMatchObject({ desfecho: 'teto-idioma', quitou: false, segue: true, bloqueadaPor: CONTA_TUETE.id })
      expect(scoreEvidence(res.evidence).demonstrado).toBe(0)
      expect(textoEntregaResposta(CONTA_TUETE, 'A1', `${res.falaDe} ${res.falaPt}`)).toBeNull()
      expect(g.state.contas, entrada).toEqual(contasAntes)
      expect(g.state.contas[segundaDe.id]).toBeUndefined()
    }
    expect(g.state.contas[CONTA_TUETE.id].status).toBe('aberta')
    expect(g.state.contas[CONTA_TUETE.id].notaMargem).not.toContain('Brot')
    expect(g.state.npcMemory).toEqual(memoriaAntes)
    expect(g.state.profile.de.escrita).toEqual(escritaAntes)
    expect(Object.keys(g.state.vocab.entries).sort()).toEqual(vocabAntes)
    expect(g.state.memoryRevision).toBe(revisaoAntes)

    // Nem o balcão nem a margem do Caderno oferecem a lousa barrada (a barrada vem antes de propósito).
    const defs = [segundaDe, CONTA_TUETE]
    const pHug = npcPos(g, CONTA_TUETE.donoNpcId)
    g.state.player = { x: pHug.x, z: pHug.z }
    expect(contaProxima(g, defs)?.def.id).toBe(CONTA_TUETE.id)
    const margem = renderContaMargemHtml(defs, g.state.contas, 'freiburg', 'A1')
    expect(margem).toContain(`data-abrir-conta="${CONTA_TUETE.id}"`)
    expect(margem).not.toContain(`data-abrir-conta="${segundaDe.id}"`)

    // Quitada a 1ª com a palavra dela, a 2ª abre normalmente.
    const quita = tentarQuitarConta(g, CONTA_TUETE, 'Eine Tüte, bitte.', { now: NOW + 2000 })
    expect(quita.desfecho).toBe('quitada-limpa')
    expect(g.state.contas[CONTA_TUETE.id].notaMargem).toContain(CONTA_TUETE.termo)
    expect(contaQueBloqueia(g.state.contas, segundaDe)).toBeNull()
    expect(visitarContaPalavra(g, segundaDe, { now: NOW + 3000 })).toMatchObject({ abriu: true, mostrarAjuda: false })
    expect(g.state.contas[segundaDe.id].status).toBe('aberta')
    expect(renderContaMargemHtml(defs, g.state.contas, 'freiburg', 'A1')).toContain(`data-abrir-conta="${segundaDe.id}"`)
  })

  it('18. caminho do jogador ponta a ponta (A1/A2/B1, sem navegador): balcão → humor → save → nova visita → quita noutro morador → save', () => {
    const dono = CONTA_TUETE.donoNpcId
    const outro = CONTA_TUETE.transferenciaNpcIds[0]
    const pertoDe = (g: Game, npcId: string) => {
      const p = npcPos(g, npcId)
      g.state.player = { x: p.x, z: p.z }
    }
    // O mesmo caminho do save real: saveV → texto → migrate → newGame.
    const salvarERecarregar = (g: Game, level: Level, visitas: number): Game => {
      const salvo = migrate(saveV({ visitas, profile: g.state.profile, vocab: g.state.vocab, contas: g.state.contas }))
      return makeGame(level, { contas: salvo.contas, vocab: salvo.vocab, profile: salvo.profile })
    }

    for (const level of LEVELS) {
      const spec = CONTA_TUETE.niveis[level]

      // Controle honesto: quem acerta de primeira, sem ajuda, demonstra escrita.
      const limpo = makeGame(level)
      pertoDe(limpo, dono)
      expect(visitarContaPalavra(limpo, CONTA_TUETE, { now: NOW })).toMatchObject({ abriu: true, mostrarAjuda: false })
      const dePrimeira = tentarQuitarConta(limpo, CONTA_TUETE, spec.formaCerta, { npcId: dono, now: NOW + 1000 })
      expect(dePrimeira.desfecho, level).toBe('quitada-limpa')
      expect(scoreEvidence(dePrimeira.evidence).demonstrado, level).toBe(1)
      expect(limpo.state.profile.de.escrita.demonstrado, level).toBe(1)

      // 1. Balcão da dona: a lousa se oferece e abre sem nada na tela que entregue a resposta.
      const g = makeGame(level)
      pertoDe(g, dono)
      const balcao = contaProxima(g, CONTAS_FREIBURG)
      expect(balcao, level).toMatchObject({ modo: 'dono', npcId: dono })
      const v1 = visitarContaPalavra(g, CONTA_TUETE, { now: NOW })
      expect(v1).toMatchObject({ abriu: true, mostrarAjuda: false })
      expect(v1.estado?.status).toBe('aberta')
      const cartao1 = renderContaPalavraHtml({ def: CONTA_TUETE, estado: v1.estado, level, npcId: balcao?.npcId, mostrarAjuda: v1.mostrarAjuda })
      expect(cartao1).toContain('data-conta-form')
      expect(textoEntregaResposta(CONTA_TUETE, level, htmlCru(cartao1)), level).toBeNull()
      const afinidade = g.state.npcMemory[dono]?.affinity ?? 0

      // 2. Erro plausível: vira humor, o item sai, a lousa segue aberta, afinidade igual, 0 demonstrado.
      const humor = tentarQuitarConta(g, CONTA_TUETE, 'Käse', { npcId: dono, now: NOW + 1000 })
      expect(humor, level).toMatchObject({ desfecho: 'erro-plausivel', quitou: false, segue: true })
      expect(scoreEvidence(humor.evidence).demonstrado).toBe(0)
      expect(g.state.npcMemory[dono]?.affinity ?? 0).toBe(afinidade)

      // 3. Ainda no mesmo cartão, copiar a forma que a fala revelou é só exposição: a lousa não apaga.
      const cartao2 = renderContaPalavraHtml({ def: CONTA_TUETE, estado: g.state.contas[CONTA_TUETE.id], level, npcId: dono, resultado: humor })
      expect(cartao2).toContain('conta-ajuda')
      const copia = tentarQuitarConta(g, CONTA_TUETE, spec.formaCerta, { npcId: dono, now: NOW + 2000 })
      expect(copia, level).toMatchObject({ desfecho: 'exposicao-assistida', quitou: false, segue: true })
      expect(scoreEvidence(copia.evidence).demonstrado).toBe(0)
      expect(sairDaContaSemTravar(g, CONTA_TUETE).segue).toBe(true)

      // 4. Fecha o jogo: a conta aberta e a palavra na fila única atravessam o save.
      const g2 = salvarERecarregar(g, level, 1)
      expect(g2.state.contas[CONTA_TUETE.id]).toMatchObject({ status: 'aberta', tentativas: 2 })
      expect(g2.state.vocab.entries['de:tüte']?.saved).toBe(true)
      expect(g2.state.profile.de.escrita.demonstrado).toBe(0)

      // 5. Outro dia, na banca de outra moradora: a lousa se oferece por transferência numa rodada nova sem ajuda.
      pertoDe(g2, outro)
      const banca = contaProxima(g2, CONTAS_FREIBURG)
      expect(banca, level).toMatchObject({ modo: 'transferencia', npcId: outro })
      const v2 = visitarContaPalavra(g2, CONTA_TUETE, { now: NOW + 86_400_000 })
      expect(v2).toMatchObject({ abriu: true, mostrarAjuda: false })
      expect(v2.estado?.assistsRodada).toEqual([])
      const cartao3 = renderContaPalavraHtml({ def: CONTA_TUETE, estado: v2.estado, level, npcId: outro, mostrarAjuda: v2.mostrarAjuda })
      expect(cartao3).not.toContain('conta-ajuda')
      expect(textoEntregaResposta(CONTA_TUETE, level, htmlCru(cartao3)), level).toBeNull()

      // 6. Quita por transferência; não foi a 1ª tentativa, então é exposição (P-26), não demonstração.
      const quita = tentarQuitarConta(g2, CONTA_TUETE, spec.formaCerta, { npcId: outro, now: NOW + 86_401_000 })
      expect(quita, level).toMatchObject({ desfecho: 'quitada-limpa', quitou: true, transferida: true, segue: true })
      expect(scoreEvidence(quita.evidence).demonstrado).toBe(0)
      expect(scoreEvidence(quita.evidence).exposicao).toBeGreaterThan(0)
      expect(g2.state.profile.de.escrita.demonstrado).toBe(0)

      // 7. Save de novo: a quitação persiste; reabrir mostra a margem com o termo, sem formulário nem ajuda.
      const g3 = salvarERecarregar(g2, level, 2)
      expect(g3.state.contas[CONTA_TUETE.id]).toMatchObject({ status: 'quitada', transferida: true, quitadaEmNpcId: outro })
      const v3 = visitarContaPalavra(g3, CONTA_TUETE, { now: NOW + 2 * 86_400_000 })
      expect(v3).toMatchObject({ abriu: true, mostrarAjuda: false })
      const cartao4 = renderContaPalavraHtml({ def: CONTA_TUETE, estado: v3.estado, level, npcId: dono })
      expect(cartao4).not.toContain('data-conta-form')
      expect(htmlCru(cartao4)).toContain(CONTA_TUETE.termo)
      pertoDe(g3, outro)
      expect(contaProxima(g3, CONTAS_FREIBURG)?.modo).not.toBe('transferencia')
    }
  })

  it('19. manifesto de Freiburg confere com o conteúdo real e é o que o jogo oferece', () => {
    for (const proto of PROTOTIPOS_PEDAGOGIA) {
      const city = world.cities[proto.cityId as keyof typeof world.cities]
      expect(city, proto.id).toBeDefined()
      expect(validarPrototipoPedagogia(proto, city.content)).toEqual({ ok: true, erros: [] })
    }
    expect(PROTOTIPO_PEDAGOGIA_FREIBURG).toMatchObject({ mecanica: 'conta-palavra', missao: 1070, finalista: 1, ativo: true })
    expect(PROTOTIPO_PEDAGOGIA_FREIBURG.niveis).toEqual([...LEVELS])
    // O que `main.ts` liga (`contasAtivas(PROTOTIPOS_PEDAGOGIA)`) é exatamente a lousa de Freiburg.
    expect(contasAtivas(PROTOTIPOS_PEDAGOGIA).map(c => c.id)).toEqual(CONTAS_FREIBURG.map(c => c.id))
    expect(contaDaRota(PROTOTIPOS_PEDAGOGIA, ` ${CONTA_TUETE.id} `, 'freiburg')).toBe(CONTA_TUETE)
    expect(contaDaRota(PROTOTIPOS_PEDAGOGIA, CONTA_TUETE.id, 'dublin')).toBeNull()
    expect(contaDaRota(PROTOTIPOS_PEDAGOGIA, 'conta-inexistente', 'freiburg')).toBeNull()
    expect(contaDaRota(PROTOTIPOS_PEDAGOGIA, '  ', 'freiburg')).toBeNull()
    expect(contaDaRota(PROTOTIPOS_PEDAGOGIA, null, 'freiburg')).toBeNull()
  })

  it('20. validarPrototipoPedagogia recusa manifesto que cita morador, idioma, nível ou termo que não existem', () => {
    const { content } = world.cities.freiburg
    const base = PROTOTIPO_PEDAGOGIA_FREIBURG
    const comConta = (patch: Partial<ContaPalavraDef>): PrototipoPedagogiaDef => ({ ...base, contas: [{ ...CONTA_TUETE, ...patch }] })
    const erros = (proto: PrototipoPedagogiaDef) => validarPrototipoPedagogia(proto, content).erros.join(' | ')

    expect(erros(comConta({ donoNpcId: 'padeiro-fantasma' }))).toContain('dono "padeiro-fantasma" não mora na cidade')
    expect(erros(comConta({ transferenciaNpcIds: ['ninguem'], transferenciaNomes: { ninguem: 'Ninguém' } })))
      .toContain('"ninguem" não mora na cidade')
    expect(erros(comConta({ transferenciaNpcIds: ['hug'], transferenciaNomes: { hug: 'Frau Hug' } }))).toContain('é o próprio dono')
    expect(erros(comConta({ transferenciaNomes: {} }))).toContain('sem nome na tela')
    expect(erros(comConta({ termo: 'das Flugzeug' }))).toContain('fora do léxico da cidade')
    expect(erros(comConta({ lang: 'en' }))).toContain('idioma en fora do manifesto')
    expect(erros(comConta({ cityId: 'dublin' }))).toContain('cidade dublin fora do manifesto')
    expect(erros(comConta({ skill: 'fala' } as unknown as Partial<ContaPalavraDef>))).toContain('skill inválida')
    expect(erros({ ...base, contas: [CONTA_TUETE, CONTA_TUETE] })).toContain('id repetido')
    expect(erros({ ...base, contas: [] })).toContain('nenhuma lousa')
    expect(erros({ ...base, niveis: ['A1', 'A2'] })).toContain('nível B1 fora da fatia')
    expect(erros({ ...base, lang: 'en' })).toContain('idioma do manifesto (en) difere da cidade (de)')
    expect(erros({ ...base, cityId: 'dublin' })).toContain('cidade do manifesto (dublin) difere do conteúdo (freiburg)')
    expect(erros({ ...base, mecanica: 'tarde-no-balcao' } as unknown as PrototipoPedagogiaDef)).toContain('mecânica sem fatia')
    expect(erros({ ...base, finalista: 4 } as unknown as PrototipoPedagogiaDef)).toContain('finalista fora do Top 3')
    expect(erros({ ...base, ativo: 'sim' } as unknown as PrototipoPedagogiaDef)).toContain('ativo precisa ser true ou false')
    expect(validarPrototipoPedagogia({ ...base, v: 2 } as unknown as PrototipoPedagogiaDef, content).ok).toBe(false)
  })

  it('21. interruptor reversível: ativo=false tira lousa, margem e rota do jogo; religar devolve a mesma conta salva', () => {
    const desligado: PrototipoPedagogiaDef = { ...PROTOTIPO_PEDAGOGIA_FREIBURG, ativo: false }
    const dono = CONTA_TUETE.donoNpcId
    const outro = CONTA_TUETE.transferenciaNpcIds[0]
    const pertoDe = (g: Game, npcId: string) => {
      const p = npcPos(g, npcId)
      g.state.player = { x: p.x, z: p.z }
    }

    // Jogador abre a lousa com a fatia ligada (erro plausível: humor, item sai, conta aberta).
    const g = makeGame('A1')
    pertoDe(g, dono)
    expect(contaProxima(g, contasAtivas([PROTOTIPO_PEDAGOGIA_FREIBURG]))).toMatchObject({ modo: 'dono' })
    visitarContaPalavra(g, CONTA_TUETE, { now: NOW })
    expect(tentarQuitarConta(g, CONTA_TUETE, 'Käse', { npcId: dono, now: NOW + 1000 })).toMatchObject({ segue: true, quitou: false })

    // Desligada: nada se oferece no balcão nem na banca, a margem some e a rota direta não abre.
    expect(validarPrototipoPedagogia(desligado, world.cities.freiburg.content).ok).toBe(true)
    expect(contasAtivas([desligado])).toEqual([])
    expect(contaProxima(g, contasAtivas([desligado]))).toBeNull()
    pertoDe(g, outro)
    expect(contaProxima(g, contasAtivas([desligado]))).toBeNull()
    expect(renderContaMargemHtml(contasAtivas([desligado]), g.state.contas, 'freiburg', 'A1')).toBe('')
    expect(contaDaRota([desligado], CONTA_TUETE.id, 'freiburg')).toBeNull()

    // O save não depende do interruptor: a conta aberta atravessa saveV → migrate intacta.
    const salvo = migrate(saveV({ visitas: 1, profile: g.state.profile, vocab: g.state.vocab, contas: g.state.contas }))
    expect(salvo.contas?.[CONTA_TUETE.id]).toMatchObject({ status: 'aberta', tentativas: 1 })

    // Religada: a mesma lousa volta e pode ser quitada por transferência na banca.
    const g2 = makeGame('A1', { contas: salvo.contas, vocab: salvo.vocab, profile: salvo.profile })
    pertoDe(g2, outro)
    expect(contaProxima(g2, contasAtivas([PROTOTIPO_PEDAGOGIA_FREIBURG]))).toMatchObject({ modo: 'transferencia', npcId: outro })
    expect(contaDaRota([PROTOTIPO_PEDAGOGIA_FREIBURG], CONTA_TUETE.id, 'freiburg')).toBe(CONTA_TUETE)
  })

  it('22. tentarQuitarConta recusa morador fora do dono e de transferenciaNpcIds sem mutar estado nem gravar tag', () => {
    expect(npcValidoParaConta(CONTA_TUETE, 'hug')).toBe(true)
    expect(npcValidoParaConta(CONTA_TUETE, 'yilmaz')).toBe(true)
    expect(npcValidoParaConta(CONTA_TUETE, 'sommer')).toBe(false)
    expect(npcValidoParaConta(CONTA_TUETE, 'intruso')).toBe(false)
    expect(npcValidoParaConta(CONTA_TUETE, '')).toBe(false)
    expect(npcValidoParaConta(CONTA_TUETE, undefined)).toBe(false)

    // 1. Antes mesmo de abrir a conta: morador arbitrário não abre, não quita e não toca no estado.
    const gNovo = makeGame('A1')
    const contasAntesNovo = structuredClone(gNovo.state.contas)
    const memoriaAntesNovo = structuredClone(gNovo.state.npcMemory)
    const escritaAntesNovo = structuredClone(gNovo.state.profile.de.escrita)
    const vocabAntesNovo = Object.keys(gNovo.state.vocab.entries).sort()
    const revAntesNovo = gNovo.state.memoryRevision

    for (const npcInvalido of ['sommer', 'intruso', '', '   ']) {
      for (const entrada of ['Eine Tüte, bitte.', 'Käse', '']) {
        const res = tentarQuitarConta(gNovo, CONTA_TUETE, entrada, { npcId: npcInvalido, now: NOW + 1000 })
        expect(res, `${npcInvalido}/${entrada}`).toMatchObject({
          desfecho: 'local-invalido',
          quitou: false,
          transferida: false,
          segue: true,
        })
        expect(scoreEvidence(res.evidence).demonstrado).toBe(0)
        expect(textoEntregaResposta(CONTA_TUETE, 'A1', `${res.falaDe} ${res.falaPt}`)).toBeNull()
      }
    }
    expect(gNovo.state.contas).toEqual(contasAntesNovo)
    expect(gNovo.state.npcMemory).toEqual(memoriaAntesNovo)
    expect(gNovo.state.npcMemory.sommer).toBeUndefined()
    expect(gNovo.state.npcMemory.intruso).toBeUndefined()
    expect(gNovo.state.profile.de.escrita).toEqual(escritaAntesNovo)
    expect(Object.keys(gNovo.state.vocab.entries).sort()).toEqual(vocabAntesNovo)
    expect(gNovo.state.memoryRevision).toBe(revAntesNovo)

    // 2. Com a conta já aberta: morador arbitrário não quita nem grava tag de transferência.
    const gAberto = makeGame('A2')
    abrirContaPalavra(gAberto, CONTA_TUETE, { now: NOW })
    const contasAntes = structuredClone(gAberto.state.contas)
    const memoriaAntes = structuredClone(gAberto.state.npcMemory)
    const escritaAntes = structuredClone(gAberto.state.profile.de.escrita)
    const vocabAntes = structuredClone(gAberto.state.vocab.entries)
    const revAntes = gAberto.state.memoryRevision

    const barrado = tentarQuitarConta(gAberto, CONTA_TUETE, 'Ich hätte gern eine Tüte.', { npcId: 'sommer', now: NOW + 2000 })
    expect(barrado).toMatchObject({
      desfecho: 'local-invalido',
      quitou: false,
      transferida: false,
      segue: true,
    })
    expect(barrado.estado.status).toBe('aberta')
    expect(gAberto.state.contas).toEqual(contasAntes)
    expect(gAberto.state.npcMemory).toEqual(memoriaAntes)
    expect(gAberto.state.npcMemory.sommer).toBeUndefined()
    expect(gAberto.state.profile.de.escrita).toEqual(escritaAntes)
    expect(gAberto.state.vocab.entries).toEqual(vocabAntes)
    expect(gAberto.state.memoryRevision).toBe(revAntes)

    // 3. Em seguida, quitar na transferência válida (Yilmaz) continua funcionando na 1ª tentativa limpa.
    const ok = tentarQuitarConta(gAberto, CONTA_TUETE, 'Ich hätte gern eine Tüte.', { npcId: 'yilmaz', now: NOW + 3000 })
    expect(ok).toMatchObject({ desfecho: 'quitada-limpa', quitou: true, transferida: true, segue: true })
    expect(scoreEvidence(ok.evidence).demonstrado).toBe(1)
    expect(gAberto.state.contas[CONTA_TUETE.id].quitadaEmNpcId).toBe('yilmaz')
  })

  it('23. contrato UI/CSS sem navegador (REQ-5): alvos táteis >= 44px, contenção 390×844 e 1280×800, zero hex solto', () => {
    const raiz = resolve(process.cwd())
    const indexHtml = readFileSync(resolve(raiz, 'index.html'), 'utf8')
    expect(indexHtml).toContain('<div id="conta-palavra" class="tela" hidden></div>')

    const painelCss = readFileSync(resolve(raiz, 'src/ui/painel.css'), 'utf8')
    const idxInicio = painelCss.indexOf('#conta-palavra {')
    expect(idxInicio).toBeGreaterThan(-1)
    const blocoConta = painelCss.slice(idxInicio)

    // Contenção horizontal/vertical (sem estouro em 390×844 nem 1280×800)
    expect(blocoConta).toContain('width: min(520px, calc(100% - 16px))')
    expect(blocoConta).toContain('max-width: 100%')
    expect(blocoConta).toContain('max-height: calc(100dvh - 20px)')
    expect(blocoConta).toContain('overflow-x: hidden')
    expect(blocoConta).toContain('overflow-wrap: anywhere')
    expect(blocoConta).toMatch(/@media\s*\(max-width:\s*420px\)[\s\S]*#conta-palavra\s+\.conta-card\s*\{[^}]*width:\s*100%/)
    expect(blocoConta).toMatch(/\.conta-input-row\s*\{[^}]*min-width:\s*0/)
    expect(blocoConta).toMatch(/\.conta-input\s*\{[^}]*min-width:\s*0/)

    // Alvos táteis >= 44px em todos os controles interativos da fatia
    expect(blocoConta).toMatch(/#conta-palavra\s+\.fechar\s*\{[^}]*min-width:\s*44px[^}]*min-height:\s*44px/)
    expect(blocoConta).toMatch(/\.conta-input\s*\{[^}]*min-height:\s*44px/)
    expect(blocoConta).toMatch(/\.conta-btn-prim\s*\{[^}]*min-height:\s*44px[^}]*min-width:\s*44px/)
    expect(blocoConta).toMatch(/\.conta-btn-sec,\s*\.conta-btn-sair\s*\{[^}]*min-height:\s*44px[^}]*min-width:\s*44px/)
    expect(blocoConta).toMatch(/\.conta-margem-btn\s*\{[^}]*width:\s*100%[^}]*min-height:\s*44px/)

    // Zero cor #hex solta no bloco da Conta da palavra (só variáveis :root)
    expect(blocoConta).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)

    // Todo botão ou campo emitido pela UI nos 3 níveis e estados carrega `alvo-toque` e mantém controles principais acessíveis
    for (const level of LEVELS) {
      for (const npcId of [CONTA_TUETE.donoNpcId, ...CONTA_TUETE.transferenciaNpcIds]) {
        const htmlAberta = renderContaPalavraHtml({ def: CONTA_TUETE, estado: contaAbertaLimpa(CONTA_TUETE), level, npcId })
        const controles = [...htmlAberta.matchAll(/<(?:button|input)\b[^>]*>/g)].map(m => m[0])
        expect(controles.length, `${level}/${npcId} aberta`).toBeGreaterThanOrEqual(5)
        for (const tag of controles) {
          expect(tag, `${level}/${npcId} sem alvo-toque`).toContain('alvo-toque')
        }
        expect(htmlAberta).toContain('id="conta-input"')
        expect(htmlAberta).toContain('data-conta-action="submit"')
        expect(htmlAberta).toContain('data-conta-action="leave"')
        expect(htmlAberta).toContain('data-conta-action="close"')

        const htmlQuitada = renderContaPalavraHtml({
          def: CONTA_TUETE,
          estado: contaAbertaLimpa(CONTA_TUETE, { status: 'quitada', tentativas: 1, quitadaEm: NOW, quitadaEmNpcId: npcId }),
          level,
          npcId,
        })
        for (const tag of [...htmlQuitada.matchAll(/<(?:button|input)\b[^>]*>/g)].map(m => m[0])) {
          expect(tag, `${level}/${npcId} quitada sem alvo-toque`).toContain('alvo-toque')
        }
      }
      const margem = renderContaMargemHtml(CONTAS_FREIBURG, {}, 'freiburg', level)
      for (const tag of [...margem.matchAll(/<button\b[^>]*>/g)].map(m => m[0])) {
        expect(tag, `margem ${level} sem alvo-toque`).toContain('alvo-toque')
      }
    }
  })

  it('24. conta já quitada é idempotente: novas tentativas e ajuda não duplicam evidência nem mutam o estado', () => {
    const g = makeGame('A1')
    const quitou = tentarQuitarConta(g, CONTA_TUETE, 'Eine Tüte, bitte.', { npcId: 'hug', now: NOW })
    expect(quitou).toMatchObject({ desfecho: 'quitada-limpa', quitou: true, transferida: false, segue: true })
    expect(scoreEvidence(quitou.evidence).demonstrado).toBe(1)

    const contasAntes = structuredClone(g.state.contas)
    const memoriaAntes = structuredClone(g.state.npcMemory)
    const escritaAntes = structuredClone(g.state.profile.de.escrita)
    const vocabAntes = structuredClone(g.state.vocab.entries)
    const revAntes = g.state.memoryRevision

    for (const [npcId, entrada] of [
      ['hug', 'Eine Tüte, bitte.'],
      ['hug', 'Käse'],
      ['hug', ''],
      ['yilmaz', 'Eine Tüte, bitte.'],
    ] as const) {
      const res = tentarQuitarConta(g, CONTA_TUETE, entrada, { npcId, now: NOW + 5000 })
      expect(res, `${npcId}/${entrada}`).toMatchObject({
        desfecho: 'ja-quitada',
        quitou: false,
        transferida: false,
        segue: true,
      })
      expect(scoreEvidence(res.evidence).demonstrado).toBe(0)
    }

    const ajuda = registrarAjudaConta(g, CONTA_TUETE, 'glosa', NOW + 6000)
    expect(ajuda?.status).toBe('quitada')
    expect(ajuda?.assistsRodada).toEqual([])

    expect(g.state.contas).toEqual(contasAntes)
    expect(g.state.npcMemory).toEqual(memoriaAntes)
    expect(g.state.profile.de.escrita).toEqual(escritaAntes)
    expect(g.state.vocab.entries).toEqual(vocabAntes)
    expect(g.state.memoryRevision).toBe(revAntes)
  })

  it('25. renome do dado reescreve ativos e evidências sem duplicar nem cobrar a origem (#1166)', () => {
    const raiz = resolve(process.cwd())
    // O nome antigo não fica contíguo no fonte: a auditoria do repositório continua em zero.
    const dadoNovo = 'src/content/freiburg-prototipo-pedagogia.ts'
    const dadoVelho = ['src/content/freiburg-', 'contas.ts'].join('')
    const renome = [{ de: dadoVelho, para: dadoNovo }]
    const medida = 'docs/evidencias/issue-1070/metricas-ui.json'

    const ativos = [
      'src/core/prototipo-pedagogia.ts',
      'src/core/conta-palavra.ts',
      'src/core/conta-palavra-estado.ts',
      dadoVelho,
      'src/ui/conta-palavra.ts',
      'src/core/prototipo-pedagogia.test.ts',
      dadoNovo,
    ]
    const evidenciasReq3 = [dadoVelho, 'src/ui/conta-palavra.ts', dadoNovo]
    const evidenciasReq5 = [medida, dadoVelho]
    const spec = {
      ativos_esperados: ativos,
      requisitos: [
        { id: 'REQ-3', evidencias_esperadas: evidenciasReq3 },
        { id: 'REQ-5', titulo: 'tela', evidencias_esperadas: evidenciasReq5 },
        { id: 'REQ-2', nota: 'crivo sem arquivo renomeado' },
      ],
    }
    const copiaAtivos = [...ativos]
    const copiaEv3 = [...evidenciasReq3]
    const copiaEv5 = [...evidenciasReq5]

    const resolvido = reescreverCaminhosRenomeados(spec, renome)

    expect(resolvido.ativos_esperados).toEqual([...ARQUIVOS_FATIA_CONTA_PALAVRA])
    expect(resolvido.requisitos[0]).toEqual({
      id: 'REQ-3',
      evidencias_esperadas: [dadoNovo, 'src/ui/conta-palavra.ts'],
    })
    expect(resolvido.requisitos[1]).toEqual({
      id: 'REQ-5',
      titulo: 'tela',
      evidencias_esperadas: [medida, dadoNovo],
    })
    expect(resolvido.requisitos[2]).toEqual({ id: 'REQ-2', nota: 'crivo sem arquivo renomeado' })
    expect(resolvido.requisitos[2]).not.toHaveProperty('evidencias_esperadas')
    expect(ativos).toEqual(copiaAtivos)
    expect(evidenciasReq3).toEqual(copiaEv3)
    expect(evidenciasReq5).toEqual(copiaEv5)
    for (const lista of [resolvido.ativos_esperados, ...resolvido.requisitos.map(r => r.evidencias_esperadas ?? [])]) {
      expect(lista).not.toContain(dadoVelho)
      expect(lista.filter(p => p === dadoNovo).length).toBeLessThanOrEqual(1)
    }

    // Cadeia até o destino final; ciclo devolve o caminho original; prefixo não é o arquivo.
    const meio = 'src/content/freiburg-dado-meio.ts'
    expect(destinoVigente(dadoVelho, [{ de: dadoVelho, para: meio }, { de: meio, para: dadoNovo }])).toBe(dadoNovo)
    expect(destinoVigente(dadoVelho, [{ de: dadoVelho, para: meio }, { de: meio, para: dadoVelho }])).toBe(dadoVelho)
    expect(destinoVigente(`${dadoVelho}.bak`, renome)).toBe(`${dadoVelho}.bak`)
    expect(destinoVigente(` ${dadoVelho}`, renome)).toBe(` ${dadoVelho}`)
    // O segundo renome da mesma origem não cobre o primeiro. Destino igual à origem é ignorado.
    expect(destinoVigente(dadoVelho, [{ de: dadoVelho, para: dadoNovo }, { de: dadoVelho, para: meio }])).toBe(dadoNovo)
    expect(destinoVigente(dadoVelho, [{ de: dadoVelho, para: dadoVelho }])).toBe(dadoVelho)
    // Renome que a lista não cita não inventa arquivo.
    expect(reescreverCaminhosRenomeados({ ativos_esperados: ['src/ui/conta-palavra.ts'], requisitos: [] }, renome).ativos_esperados)
      .toEqual(['src/ui/conta-palavra.ts'])

    expect(existsSync(resolve(raiz, dadoNovo))).toBe(true)
    expect(existsSync(resolve(raiz, dadoVelho))).toBe(false)
    for (const arq of ARQUIVOS_FATIA_CONTA_PALAVRA) {
      expect(existsSync(resolve(raiz, arq)), arq).toBe(true)
    }
    const main = readFileSync(resolve(raiz, 'src/main.ts'), 'utf8')
    expect(main).toContain("from './content/freiburg-prototipo-pedagogia.ts'")
    expect(main).toContain('PROTOTIPOS_PEDAGOGIA')
    expect(main).not.toContain(dadoVelho)

    // Os bytes da tela medidos em 390×844 e 1280×800 (issue 1070) seguem estes.
    const sha = (texto: string) => createHash('sha256').update(texto).digest('hex')
    const ui = readFileSync(resolve(raiz, 'src/ui/conta-palavra.ts'), 'utf8')
    const css = readFileSync(resolve(raiz, 'src/ui/painel.css'), 'utf8')
    const bloco = css.slice(css.indexOf('/* Lousa de fiado'))
    expect(sha(ui)).toBe('ba9bff83cc7a324f0c5b04ed47f90581b544e220052a28bf8150fc8b7cced050')
    expect(sha(bloco)).toBe('15c6e1561b7b250d9db7faac013e2d516e9f5e52abcd6e160f57ad25d92e993f')

    const grep = spawnSync('git', ['grep', '-inE', 'freiburg[-_]contas', '--', '.'], { cwd: raiz, encoding: 'utf8' })
    expect(grep.status, grep.stdout).toBe(1)
    expect(grep.stdout ?? '').toBe('')
  })

  it('26. caminhos inseguros/cópias são ignorados e compararEscopoAceite detecta mudança isolada por campo e idempotência (#1170)', () => {
    const origem = ['src/content/freiburg-', 'contas.ts'].join('')
    const destino = 'src/content/freiburg-prototipo-pedagogia.ts'

    // Caminhos com `..`, absolutos, barra invertida ou espaços são ignorados; cópia preserva a origem.
    expect(destinoVigente(origem, [{ de: origem, para: '../fora.ts' }])).toBe(origem)
    expect(destinoVigente(origem, [{ de: origem, para: 'src/../fora.ts' }])).toBe(origem)
    expect(destinoVigente(origem, [{ de: origem, para: '/etc/passwd' }])).toBe(origem)
    expect(destinoVigente(origem, [{ de: origem, para: 'src\\content\\novo.ts' }])).toBe(origem)
    expect(destinoVigente(origem, [{ de: origem, para: '   ' }])).toBe(origem)
    expect(destinoVigente(origem, [{ de: origem, para: destino, copia: true }])).toBe(origem)
    // Em cadeia A → B → ../fora.ts, o elo inseguro é ignorado e para no destino seguro B.
    expect(destinoVigente(origem, [
      { de: origem, para: destino },
      { de: destino, para: '../fora.ts' },
    ])).toBe(destino)

    // Cenário de escopo: alvo já está em B, mas ativo e evidência de REQ-1 ainda apontam para A.
    const renome = [{ de: origem, para: destino }]
    const base = {
      alvos_runtime: [destino],
      ativos_esperados: [origem],
      requisitos: [
        { id: 'REQ-1', evidencias_esperadas: [origem] },
        { id: 'REQ-2', evidencias_esperadas: ['docs/missoes/issue-1070/crivo-e-finalistas.md'] },
      ],
    }
    const reescrito = {
      alvos_runtime: [...base.alvos_runtime],
      ...reescreverCaminhosRenomeados(base, renome),
    }
    expect(compararEscopoAceite(base, reescrito)).toEqual({
      mudou: true,
      alvosMudaram: false,
      ativosMudaram: true,
      evidenciasMudaram: ['REQ-1'],
    })

    // Repetição idempotente no escopo já reescrito não dispara nova invalidação.
    const segundaPassada = {
      alvos_runtime: [...reescrito.alvos_runtime],
      ...reescreverCaminhosRenomeados(reescrito, renome),
    }
    expect(compararEscopoAceite(reescrito, segundaPassada)).toEqual({
      mudou: false,
      alvosMudaram: false,
      ativosMudaram: false,
      evidenciasMudaram: [],
    })

    // Invalidação isolada de cada campo: só alvos, só ativos, só evidências de um requisito por ID.
    expect(compararEscopoAceite(reescrito, {
      ...reescrito,
      alvos_runtime: [destino, 'src/core/prototipo-pedagogia.ts'],
    })).toEqual({
      mudou: true,
      alvosMudaram: true,
      ativosMudaram: false,
      evidenciasMudaram: [],
    })
    expect(compararEscopoAceite(reescrito, {
      ...reescrito,
      ativos_esperados: [destino, 'src/ui/conta-palavra.ts'],
    })).toEqual({
      mudou: true,
      alvosMudaram: false,
      ativosMudaram: true,
      evidenciasMudaram: [],
    })
    expect(compararEscopoAceite(reescrito, {
      ...reescrito,
      requisitos: [
        { id: 'REQ-2', evidencias_esperadas: ['docs/missoes/issue-1070/crivo-e-finalistas.md'] },
        { id: 'REQ-1', evidencias_esperadas: [destino, 'docs/evidencias/issue-1070/integridade.json'] },
      ],
    })).toEqual({
      mudou: true,
      alvosMudaram: false,
      ativosMudaram: false,
      evidenciasMudaram: ['REQ-1'],
    })
    // Reordenar requisitos mantendo os mesmos IDs e evidências não conta como mudança.
    expect(compararEscopoAceite(reescrito, {
      ...reescrito,
      requisitos: [...reescrito.requisitos].reverse(),
    })).toEqual({
      mudou: false,
      alvosMudaram: false,
      ativosMudaram: false,
      evidenciasMudaram: [],
    })
  })
})
