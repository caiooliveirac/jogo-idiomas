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
  novaTentativaSemAjuda,
  registrarAjudaConta,
  sairDaContaSemTravar,
  tentarQuitarConta,
  validarContaDef,
  type ContaPalavraDef,
} from './conta-palavra.ts'
import { newGame, npcPos, type Game } from './game.ts'
import { migrate, saveV, scoreEvidence } from './pedagogia.ts'
import type { Level } from './types.ts'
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
    expect(migAberta.contas?.[CONTA_TUETE.id]?.notaMargem).toContain('die Tüte')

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

    const margemHtml = renderContaMargemHtml([defPerigosa], {}, 'freiburg')
    expect(margemHtml).not.toContain(payloadXss)
    expect(margemHtml).toContain('data-abrir-conta="freiburg-conta-tuete"')

    // Dado sintético em árabe egípcio (RTL)
    const defArz: ContaPalavraDef = {
      ...CONTA_TUETE,
      id: 'cairo-conta-kis',
      cityId: 'cairo',
      lang: 'arz',
      termo: 'كيس',
      termoPt: 'uma sacola',
      niveis: {
        ...CONTA_TUETE.niveis,
        A1: {
          ...CONTA_TUETE.niveis.A1,
          lousa: 'ك___',
          situacaoDe: 'عايز كيس؟',
          formaCerta: 'كيس لو سمحت',
        },
      },
    }
    const htmlRtl = renderContaPalavraHtml({ def: defArz, level: 'A1' })
    expect(htmlRtl).toContain('dir="rtl"')
    expect(htmlRtl).toContain('lang="arz"')
  })
})
