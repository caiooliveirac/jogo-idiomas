// Prova de portabilidade dos hooks reais do núcleo/pacote consumidos pela UI (sem camada transitória).
import { describe, expect, it } from 'vitest'
import {
  atividadeEmAndamento, barraAtividade, desafioDeAtividadeEmCurso, faseExploravel, interacaoAtividade,
  newGame, npcStatusAtividade, subtituloFim,
} from '../core/game.ts'
import { preservarEmNovaVisita, subtituloDaCidade } from '../core/pacote-cidade.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { rpg } from '../content/rpg.ts'
import type { CityContent } from '../core/types.ts'
import { cityNpcStatuses, loadSavedMemory, memoriaCidade } from './pedagogia-bridge.ts'
import { cidadeSintetica, desafioSintetico, mapaSintetico } from './cidade-sintetica.fixture.ts'

describe('hooks reais do núcleo na cidade sintética (sem Freiburg)', () => {
  const g = newGame(cidadeSintetica, mapaSintetico, 'A1', { now: 1000 }, rpg)

  it('não há atividade de correnteza: interação, barra e status de atividade vazios', () => {
    expect(interacaoAtividade(g)).toBeNull()
    expect(barraAtividade(g)).toBeNull()
    expect(atividadeEmAndamento(g, 'zia')).toBe(false)
    expect(npcStatusAtividade(g, 'zia')).toBeNull()
    expect(desafioDeAtividadeEmCurso(g, desafioSintetico.id)).toBe(false)
  })

  it('subtítulo de fim genérico, sem resultado de corrida nem nome de personagem de Freiburg', () => {
    expect(subtituloFim(g)).toBe('A praça ainda tem histórias abertas.')
    expect(subtituloFim(g)).not.toContain('Lena')
    expect(subtituloFim(g)).not.toContain('barquinho')
  })

  it('faseExploravel cobre explorar e a fase de atividade, nunca diálogo/fim', () => {
    expect(faseExploravel('explorar')).toBe(true)
    expect(faseExploravel('regata')).toBe(true)
    expect(faseExploravel('dialogo')).toBe(false)
    expect(faseExploravel('fim')).toBe(false)
  })

  it('workClock vive estritamente no estado do núcleo, sem espelho legado', () => {
    expect(g.state.workClock).toBe(0)
    expect('hugWork' in g.state).toBe(false)
    expect('lena' in g.state).toBe(false)
  })

  it('o desafio sintético não tem espera declarativa: pode começar já', () => {
    expect(desafioSintetico.aguardando).toBeUndefined()
  })
})

describe('identidade e memória vêm diretamente do pacote da cidade', () => {
  it('subtituloDaCidade lê pacote.idioma.subtituloInicio sem fallback por idioma', () => {
    expect(subtituloDaCidade(cidadeSintetica)).toBeUndefined()
    const comPacote: CityContent = {
      ...cidadeSintetica,
      pacote: { idioma: { subtituloInicio: 'Uma manhã de teste na vila.' } },
    }
    expect(subtituloDaCidade(comPacote)).toBe('Uma manhã de teste na vila.')
    expect(subtituloDaCidade(freiburg)).toBe('Uma praça viva com vários moradores disponíveis ao mesmo tempo.')
    expect(subtituloDaCidade(strasbourg)).toContain('francês')
  })

  it('preservarEmNovaVisita lê pacote.preservarEmNovaVisita sem fallback hardcoded de Théo', () => {
    expect(preservarEmNovaVisita(cidadeSintetica)).toEqual({ desafios: [], flags: ['zia:'], nos: [] })
    const comPacote: CityContent = {
      ...cidadeSintetica,
      pacote: { preservarEmNovaVisita: { desafios: ['vila-sintetica-cumprimento'], flags: ['zia:'], nos: ['zia_'] } },
    }
    expect(preservarEmNovaVisita(comPacote)).toEqual({ desafios: ['vila-sintetica-cumprimento'], flags: ['zia:'], nos: ['zia_'] })
    const st = preservarEmNovaVisita(strasbourg)
    expect(st.desafios).toContain('strasbourg-theo-bis')
    expect(st.flags).toContain('theo')
    expect(st.nos).toContain('theo_')
  })
})

describe('memória genérica da cidade para a tela inicial', () => {
  it('cidade sem progresso salvo não promete memória', () => {
    const vazio = loadSavedMemory(null, 1000)
    expect(memoriaCidade(cidadeSintetica, vazio)).toBe(false)
    expect(memoriaCidade(strasbourg, vazio)).toBe(false)
  })

  it('progresso do mundo da própria cidade conta como memória, em qualquer idioma', () => {
    const mem = loadSavedMemory(null, 1000)
    mem.world = { strasbourg: { flags: ['theo:ouviu'], completedStorylets: [], npcMemory: {} } }
    expect(memoriaCidade(strasbourg, mem)).toBe(true)
    expect(memoriaCidade(cidadeSintetica, mem)).toBe(false)
  })

  it('save legado v2 (lenaAmiga global) ainda conta como memória em Freiburg', () => {
    const mem = loadSavedMemory(JSON.stringify({ v: 2, lenaAmiga: true, visitas: 1 }), 1000)
    expect(memoriaCidade(freiburg, mem)).toBe(true)
    expect(memoriaCidade(strasbourg, mem)).toBe(false)
  })
})

describe('atividade de correnteza de Freiburg exposta pelos hooks reais do núcleo', () => {
  it('barco fugindo com ajuda: barra sem competidor, fim na grade e botão de pegar', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    g.state.boat = 'fugindo'
    g.state.flags.push('ajudando')
    g.state.boats = [{ id: 0, s: 5, pos: { x: 0, z: 0 }, dir: { x: 1, z: 0 }, moving: true, decoy: false }]
    g.state.player = { x: 0, z: 0 }
    const prog = barraAtividade(g)!
    expect(prog).not.toBeNull()
    expect(prog.secundario).toBeNull()
    expect(prog.fim).toBe('grade')
    expect(prog.progresso).toBeGreaterThan(0)
    expect(interacaoAtividade(g)?.rotulo).toBe('Pegar este barco')
    expect(atividadeEmAndamento(g, 'lena')).toBe(true)
    expect(atividadeEmAndamento(g, 'hug')).toBe(false)
    expect(desafioDeAtividadeEmCurso(g, 'freiburg-barco-escuta')).toBe(true)
  })

  it('regata: barra com competidor, fim no Kaufhaus, botão de empurrar e subtítulo de fim', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    g.state.phase = 'regata'
    g.state.race = {
      mine: { id: 3, s: 2, pos: { x: 0, z: 0 }, dir: { x: 1, z: 0 }, moving: false, decoy: true },
      hers: { id: 4, s: 4, pos: { x: 1, z: 0 }, dir: { x: 1, z: 0 }, moving: true, decoy: true },
      herWait: 0, stuck: true, cleared: [], herCleared: [], start: 0,
    }
    g.state.player = { x: 0, z: 0 }
    const prog = barraAtividade(g)!
    expect(prog.secundario).not.toBeNull()
    expect(prog.fim).toBe('Kaufhaus')
    expect(interacaoAtividade(g)?.rotulo).toBe('Empurrar o barco')
    expect(subtituloFim({ ...g, state: { ...g.state, flags: ['venceu'] } })).toContain('ganhou a corrida')
    expect(subtituloFim({ ...g, state: { ...g.state, flags: ['perdeu'] } })).toContain('barquinho de madeira')
  })

  it('morador de atividade entra uma única vez em cityNpcStatuses com status completo do núcleo', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    const statuses = cityNpcStatuses(g)
    const lenas = statuses.filter(s => s.npcId === 'lena')
    expect(lenas).toHaveLength(1)
    expect(lenas[0]).toMatchObject({ npcId: 'lena', name: 'Lena', available: true, done: false })
  })
})
