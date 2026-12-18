// Testes da fatia jogável #1 ("Conta da palavra", missão #1070 / #1099).
// Cobre contrato de definição, A1/A2/B1 sem bloqueio, evidência honesta (P-26),
// transferência entre moradores, erro com humor sem trava, ponte PT, teto 1/idioma,
// persistência/migração retrocompatível, invariantes de Freiburg e renderização HTML/RTL segura.
import { describe, expect, it } from 'vitest'
import { CONTAS_FREIBURG } from '../content/freiburg-contas.ts'
import { curriculoDe } from '../content/curriculo/de.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import {
  abrirContaPalavra,
  contaProxima,
  contasAbertasDoIdioma,
  normalizeContaPalavra,
  normalizeContasPalavraMap,
  notaMargemConta,
  novaTentativaSemAjuda,
  registrarAjudaConta,
  respostasDaConta,
  sairDaContaSemTravar,
  tentarQuitarConta,
  textoEntregaResposta,
  validarContaDef,
  type ContaPalavraDef,
  type ContaPalavraEstado,
} from './conta-palavra.ts'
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

  it('10. aderência ao conteúdo real de Freiburg e invariantes do repositório (lexicon, currículo e 12 semGlosa)', () => {
    const { content } = world.cities.freiburg
    expect(content.lexicon.some(w => w.de === CONTA_TUETE.termo)).toBe(true)

    const idsCurriculo = new Set(curriculoDe.itens.map(i => i.id))
    for (const id of CONTA_TUETE.curriculo) {
      expect(idsCurriculo.has(id), `ID ausente em curriculoDe: ${id}`).toBe(true)
    }

    const semGlosaA1 = Object.entries(content.dialog.A1).filter(([, n]) => n.semGlosa).map(([id]) => id)
    expect(semGlosaA1).toHaveLength(12)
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
})
