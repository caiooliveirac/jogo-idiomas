// Testes do Roteiro de Aprendizado A1→B1 (Proposta C, #1073): validador, suporte sem
// trava, progresso só por evidência/flags reais e o arco 1 jogável nos 3 níveis.
import { describe, expect, it } from 'vitest'
import roteiroJson from '../content/data/roteiro-a1-b1.json' with { type: 'json' }
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { choose, newGame, npcPos, sayFree, step, visibleChoices } from './game.ts'
import { resolveNpcNode } from './storylets.ts'
import { emptyLangProfile, type ProfileByLang } from './pedagogia.ts'
import {
  avaliarProgressoRoteiro, recomendarSuporte, validarRoteiro, type Roteiro,
} from './roteiro.ts'
import { LEVELS } from './types.ts'

const roteiro = roteiroJson as unknown as Roteiro
const curriculoIds = new Set([...(CURRICULOS.de?.itens.map(i => i.id) ?? []), ...(CURRICULOS.fr?.itens.map(i => i.id) ?? [])])
const MP3 = new Set(['hug-zjgggl.mp3', 'yilmaz-7qsvv6.mp3', 'yilmaz-za7y3t.mp3', 'passant-100m2cr.mp3', 'passant-19j0422.mp3', 'passant-1c78hmr.mp3'])
const clone = () => structuredClone(roteiro) as Roteiro

describe('roteiro A1→B1: validador determinístico', () => {
  it('o roteiro shipped é válido contra mundo, currículo e os 6 mp3 reais', () => {
    const r = validarRoteiro(roteiro, {
      cities: Object.values(world.cities).map(c => c.content), curriculoIds, audioFiles: MP3,
    })
    expect(r.erros).toEqual([])
    expect(r.ok).toBe(true)
    const semanas = roteiro.arcos.flatMap(a => a.semanas)
    expect(semanas).toHaveLength(12)
    expect(new Set(semanas.map(s => s.papel))).toEqual(new Set(['hospede', 'colega', 'anfitriao']))
    expect(semanas.every(s => s.bloqueadaPorNivel === false)).toBe(true)
    // Honestidade: nenhuma etapa shipped declara escuta (não há mp3 novo).
    expect(semanas.flatMap(s => s.etapas).filter(e => e.modalidade === 'escuta-identificar')).toEqual([])
  })

  it('bloqueia escuta sem mp3 real, trava CEFR, crédito por ajuda e digitação=fala', () => {
    const escuta = clone()
    escuta.arcos[0].semanas[0].etapas[0] = { ...escuta.arcos[0].semanas[0].etapas[0], modalidade: 'escuta-identificar', skill: 'escuta' }
    expect(validarRoteiro(escuta, { audioFiles: MP3 }).erros.join(' ')).toMatch(/escuta-identificar sem clipes/)

    const clipeFalso = clone()
    clipeFalso.arcos[0].semanas[0].etapas[0] = { ...clipeFalso.arcos[0].semanas[0].etapas[0], modalidade: 'escuta-identificar', skill: 'escuta', clipes: ['inventado.mp3'] }
    expect(validarRoteiro(clipeFalso, { audioFiles: MP3 }).erros.join(' ')).toMatch(/sem \.mp3 real/)

    const clipeReal = clone()
    clipeReal.arcos[0].semanas[0].etapas[0] = { ...clipeReal.arcos[0].semanas[0].etapas[0], modalidade: 'escuta-identificar', skill: 'escuta', clipes: ['hug-zjgggl.mp3'] }
    expect(validarRoteiro(clipeReal, { audioFiles: MP3, curriculoIds, cities: [freiburg, world.cities.strasbourg!.content] }).ok).toBe(true)

    const trava = clone() as unknown as { arcos: { semanas: { bloqueadaPorNivel: boolean }[] }[] }
    trava.arcos[0].semanas[0].bloqueadaPorNivel = true
    expect(validarRoteiro(trava, { audioFiles: MP3 }).erros.join(' ')).toMatch(/CEFR nunca tranca/)

    const ajuda = clone()
    ajuda.arcos[0].semanas[0].etapas[0].creditoComAjuda = true
    expect(validarRoteiro(ajuda, {}).erros.join(' ')).toMatch(/ajuda ≠ domínio/)

    const digita = clone()
    digita.arcos[0].semanas[0].etapas[0] = { ...digita.arcos[0].semanas[0].etapas[0], modalidade: 'escrita-curta', skill: 'fala' }
    expect(validarRoteiro(digita, {}).erros.join(' ')).toMatch(/digitação ≠ fala/)

    const semB1 = clone()
    semB1.arcos = semB1.arcos.filter(a => a.nivel !== 'B1')
    expect(validarRoteiro(semB1, {}).erros.join(' ')).toMatch(/sem arco B1/)
  })
})

describe('roteiro: progresso por evidência e suporte adaptativo sem trava', () => {
  it('carimbo só com as flags reais das etapas; nenhuma semana bloqueia', () => {
    const vazio = avaliarProgressoRoteiro(roteiro, { flags: [] })
    expect(vazio.carimbos).toBe(0)
    expect(vazio.atual?.semana.id).toBe('a1-s1-morgenrunde')
    expect(vazio.semanas.every(s => s.bloqueada === false)).toBe(true)
    const feito = avaliarProgressoRoteiro(roteiro, { flags: ['roteiro:abriu', 'roteiro:ritual', 'roteiro:virada1'] })
    expect(feito.semanas[0].estado).toBe('carimbada')
    expect(feito.semanas[0].viradaFeita).toBe(true)
    expect(feito.carimbos).toBe(1)
    expect(feito.atual?.semana.id).toBe('a1-s2-balcao')
  })

  it('exposição sozinha não sobe o suporte; demonstrado sobe; recomendação nunca bloqueia', () => {
    const soExposicao = emptyLangProfile()
    soExposicao.fala.exposicao = 50
    const r1 = recomendarSuporte(roteiro, { flags: [], profile: { de: soExposicao } as ProfileByLang, lang: 'de' })
    expect(r1.nivelSuporte).toBe('A1')
    expect(r1.bloqueada).toBe(false)

    const demonstrado = emptyLangProfile()
    demonstrado.leitura.demonstrado = 5; demonstrado.vocabulario.demonstrado = 5; demonstrado.fala.demonstrado = 5
    const r2 = recomendarSuporte(roteiro, {
      flags: ['roteiro:abriu', 'roteiro:ritual'],
      profile: { de: demonstrado } as ProfileByLang, lang: 'de',
    })
    expect(r2.nivelSuporte).toBe('B1')
    expect(r2.viradaPronta).toBe(true)
    expect(r2.semanaSugerida).toBe('a1-s1-morgenrunde')
    expect(r2.ondePraticar).toContain('Hanna')
  })
})

describe('roteiro: arco 1 jogável em Freiburg (A1/A2/B1)', () => {
  it('nós, storylets, desafio, fio e item do Wanderbuch estão integrados sem reescrever o MVP', () => {
    for (const nivel of LEVELS) {
      for (const no of ['roteiro_abertura', 'roteiro_ritual', 'roteiro_virada']) expect(freiburg.dialog[nivel][no], `${nivel}/${no}`).toBeDefined()
      expect(freiburg.dialog[nivel].roteiro_virada.semGlosa).toBe(true)
      expect(freiburg.dialog[nivel].lena_oi).toBeDefined() // MVP intacto
    }
    expect(freiburg.storylets?.map(s => s.id)).toEqual(expect.arrayContaining(['roteiro-abertura', 'roteiro-ritual', 'roteiro-virada']))
    expect(freiburg.challenges?.map(c => c.id)).toContain('freiburg-roteiro-morgenrunde')
    // Nenhum ChallengeDef se ancora na cena semGlosa da virada (contrato de sem-glosa.test.ts).
    expect(freiburg.challenges?.flatMap(c => [c.contexto.no, ...(c.contexto.nos ?? [])])).not.toContain('roteiro_virada')
    expect(freiburg.fios?.find(f => f.id === 'roteiro-wanderbuch')?.etapas).toHaveLength(3)
    expect(rpg.items.map(i => i.id)).toContain('wanderbuch-freiburg')
  })

  for (const nivel of LEVELS) {
    it(`${nivel}: abertura → ritual → virada carimbam o Wanderbuch; errar reformula sem travar`, () => {
      const g = newGame(freiburg, freiburgMapa, nivel, { now: 1000 }, rpg)
      g.state.flags.push('hanna:feito', 'pista:strasbourg-feira')
      g.state.completedStorylets.push('hanna-feira')
      g.state.player = { ...npcPos(g, 'hanna') }
      step(g, 0.1)
      expect(g.state.node).toBe('roteiro_abertura')
      choose(g, visibleChoices(g).find(c => c.ok && !c.info)!)
      expect(g.state.flags).toContain('roteiro:abriu')
      expect(g.state.hero.items['wanderbuch-freiburg']).toBe(1)

      expect(resolveNpcNode(g.state, freiburg, 'hanna')).toBe('roteiro_ritual')

      const gR = newGame(freiburg, freiburgMapa, nivel, { now: 1000 }, rpg)
      gR.state.flags.push('hanna:feito', 'roteiro:abriu')
      gR.state.completedStorylets.push('hanna-feira', 'roteiro-abertura')
      gR.state.player = { ...npcPos(gR, 'hanna') }
      step(gR, 0.1)
      expect(gR.state.node).toBe('roteiro_ritual')
      choose(gR, visibleChoices(gR).find(c => c.ok && !c.info)!)
      expect(gR.state.flags).toContain('roteiro:ritual')

      const g2 = newGame(freiburg, freiburgMapa, nivel, { now: 1000 }, rpg)
      g2.state.flags.push('roteiro:abriu', 'roteiro:ritual', 'kroko:c1')
      g2.state.completedStorylets.push('roteiro-abertura', 'roteiro-ritual')
      g2.state.player = { ...npcPos(g2, 'jonas') }
      step(g2, 0.1)
      expect(g2.state.node).toBe('roteiro_virada')
      // Erro reformula e a cena continua (nunca trava); concluir depois não demonstra.
      choose(g2, visibleChoices(g2).find(c => !c.ok)!)
      expect(g2.state.node).toBe('roteiro_virada')
      expect(g2.state.flags).not.toContain('roteiro:carimbo1')
      const producao = freiburg.dialog[nivel].roteiro_virada.choices.find(c => c.ok)!.producoes![0]
      expect(sayFree(g2, producao, 'fala')?.ok).toBe(true)
      expect(g2.state.flags).toEqual(expect.arrayContaining(['roteiro:virada1', 'roteiro:carimbo1']))
      expect(g2.state.flags).not.toContain('roteiro:virada-prova')

      // Produção própria (fala) na primeira tentativa demonstra e grava a prova.
      const g3 = newGame(freiburg, freiburgMapa, nivel, { now: 1000 }, rpg)
      g3.state.flags.push('roteiro:abriu', 'roteiro:ritual', 'kroko:c1')
      g3.state.completedStorylets.push('roteiro-abertura', 'roteiro-ritual')
      g3.state.player = { ...npcPos(g3, 'jonas') }
      step(g3, 0.1)
      expect(g3.state.node).toBe('roteiro_virada')
      expect(sayFree(g3, producao, 'fala')?.ok).toBe(true)
      expect(g3.state.flags).toEqual(expect.arrayContaining(['roteiro:virada1', 'roteiro:carimbo1', 'roteiro:virada-prova']))
    })
  }

  it('clique na resposta certa conclui a virada sem demonstrar produção (ajuda ≠ domínio)', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    g.state.flags.push('roteiro:abriu', 'roteiro:ritual', 'kroko:c1')
    g.state.completedStorylets.push('roteiro-abertura', 'roteiro-ritual')
    g.state.player = { ...npcPos(g, 'jonas') }
    step(g, 0.1)
    expect(g.state.node).toBe('roteiro_virada')
    choose(g, visibleChoices(g).find(c => c.ok && !c.info)!)
    expect(g.state.flags).toContain('roteiro:virada1')
    expect(g.state.flags).not.toContain('roteiro:virada-prova')
  })
})
