// A camada de compatibilidade da UI lê PRIMEIRO o pacote declarativo (contrato t1/t2) e só depois
// cai no estado atual do núcleo. Estes testes provam os dois caminhos sem navegador (issue #622).
import { describe, expect, it } from 'vitest'
import { newGame } from '../core/game.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { rpg } from '../content/rpg.ts'
import type { ChallengeDef } from '../core/pedagogia.ts'
import type { CityContent } from '../core/types.ts'
import {
  aguardandoDesafio, atividadeEmAndamento, desafioEventoAtividade, faseExploravel, interacaoAtividade,
  memoriaCidade, npcStatusAtividade, npcsAtividade, participantesAtividade, preservarEmNovaVisita,
  progressoAtividade, resumoFim, subtituloDaCidade, workClock,
} from './cidade-compat.ts'
import { loadSavedMemory } from './pedagogia-bridge.ts'
import { cidadeSintetica, desafioSintetico, mapaSintetico } from './cidade-sintetica.fixture.ts'

describe('hooks genéricos de atividade na cidade sintética (sem Freiburg)', () => {
  const g = newGame(cidadeSintetica, mapaSintetico, 'A1', { now: 1000 }, rpg)

  it('não há atividade de correnteza: interação, progresso e participantes vazios', () => {
    expect(interacaoAtividade(g)).toBeNull()
    expect(progressoAtividade(g)).toBeNull()
    expect(npcsAtividade(g)).toEqual([])
    expect(participantesAtividade(g)).toEqual([])
    expect(atividadeEmAndamento(g, 'zia')).toBe(false)
    expect(npcStatusAtividade(g, 'zia')).toBeNull()
    expect(desafioEventoAtividade(g, desafioSintetico)).toBe(false)
  })

  it('resumo de fim genérico, sem resultado de corrida nem nome de personagem de Freiburg', () => {
    expect(resumoFim(g)).toBe('A praça ainda tem histórias abertas.')
    expect(resumoFim(g)).not.toContain('Lena')
    expect(resumoFim(g)).not.toContain('barquinho')
  })

  it('faseExploravel cobre explorar e a fase de atividade, nunca diálogo/fim', () => {
    expect(faseExploravel('explorar')).toBe(true)
    expect(faseExploravel('regata')).toBe(true)
    expect(faseExploravel('dialogo')).toBe(false)
    expect(faseExploravel('fim')).toBe(false)
  })

  it('workClock lê o relógio de trabalho do núcleo (workClock desde t1; hugWork é fallback legado)', () => {
    const original = (g.state as unknown as { workClock?: number }).workClock
    expect(workClock(g)).toBe(0)
    g.state.hugWork = 0.42
    expect(workClock(g)).toBe(0) // o campo do núcleo vence o espelho legado
    ;(g.state as unknown as { workClock: number }).workClock = 0.7
    expect(workClock(g)).toBe(0.7)
    // Estado legado (anterior a t1), sem workClock: cai no hugWork.
    delete (g.state as unknown as { workClock?: number }).workClock
    expect(workClock(g)).toBe(0.42)
    // Restaura o estado do núcleo para os demais testes deste describe.
    ;(g.state as unknown as { workClock: number }).workClock = original ?? 0
    g.state.hugWork = 0
  })

  it('o desafio sintético não tem espera declarativa: pode começar já', () => {
    expect(aguardandoDesafio(desafioSintetico)).toBeNull()
  })
})

describe('o pacote declarativo vence o fallback de compatibilidade', () => {
  it('subtituloInicio declarado no pacote é o subtítulo da cidade', () => {
    const comPacote = { ...cidadeSintetica, subtituloInicio: 'Uma manhã de teste na vila.' } as CityContent
    expect(subtituloDaCidade(comPacote)).toBe('Uma manhã de teste na vila.')
    // Sem o campo, o fallback transitório por idioma ainda cobre as cidades atuais.
    expect(subtituloDaCidade(strasbourg)).toContain('francês')
  })

  it('preservarEmNovaVisita declarado no pacote substitui os desafios/flags/nós de transição', () => {
    const comPacote = {
      ...cidadeSintetica,
      preservarEmNovaVisita: { desafios: ['vila-sintetica-cumprimento'], flags: ['zia:'], nos: ['zia_'] },
    } as CityContent
    expect(preservarEmNovaVisita(comPacote)).toEqual({ desafios: ['vila-sintetica-cumprimento'], flags: ['zia:'], nos: ['zia_'] })
    // Fallback atual preserva a memória única do Théo enquanto t2 não a declara.
    const semPacote = preservarEmNovaVisita(strasbourg)
    expect(semPacote.desafios).toContain('strasbourg-theo-bis')
    expect(semPacote.flags).toContain('theo')
    expect(semPacote.nos).toContain('theo_')
  })

  it('aguardando declarado no desafio é consumido sem conhecer o ID da missão', () => {
    const comEspera = { ...desafioSintetico, aguardando: { flag: 'zia:convite', texto: 'Zia espera o convite da praça.' } } as ChallengeDef
    expect(aguardandoDesafio(comEspera)).toEqual({ flag: 'zia:convite', texto: 'Zia espera o convite da praça.' })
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

  it('save legado v2 (lenaAmiga global) ainda conta como memória na cidade do encontro', () => {
    const mem = loadSavedMemory(JSON.stringify({ v: 2, lenaAmiga: true, visitas: 1 }), 1000)
    expect(memoriaCidade(freiburg, mem)).toBe(true)
    expect(memoriaCidade(strasbourg, mem)).toBe(false)
  })
})

describe('atividade de correnteza de Freiburg segue exposta pelos hooks genéricos', () => {
  it('barco fugindo com ajuda: progresso sem competidor e fim na grade', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    g.state.boat = 'fugindo'
    g.state.flags.push('ajudando')
    g.state.boats = [{ id: 0, s: 5, pos: { x: 0, z: 0 }, dir: { x: 1, z: 0 }, moving: true, decoy: false }]
    const prog = progressoAtividade(g)!
    expect(prog).not.toBeNull()
    expect(prog.secundario).toBeNull()
    expect(prog.fim).toBe('grade')
    expect(prog.progresso).toBeGreaterThan(0)
    expect(interacaoAtividade(g)?.rotulo).toBe('Pegar este barco')
    expect(atividadeEmAndamento(g, 'lena')).toBe(true)
    expect(atividadeEmAndamento(g, 'hug')).toBe(false)
  })

  it('regata: progresso com competidor, fim no Kaufhaus e botão de empurrar', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    g.state.phase = 'regata'
    g.state.race = {
      mine: { id: 3, s: 2, pos: { x: 0, z: 0 }, dir: { x: 1, z: 0 }, moving: false, decoy: true },
      hers: { id: 4, s: 4, pos: { x: 1, z: 0 }, dir: { x: 1, z: 0 }, moving: true, decoy: true },
      herWait: 0, stuck: true, cleared: [], herCleared: [], start: 0,
    }
    const prog = progressoAtividade(g)!
    expect(prog.secundario).not.toBeNull()
    expect(prog.fim).toBe('Kaufhaus')
    expect(interacaoAtividade(g)?.rotulo).toBe('Empurrar o barco')
    expect(resumoFim({ ...g, state: { ...g.state, flags: ['venceu'] } })).toContain('ganhou a corrida')
  })

  it('participante de atividade ausente do pacote ganha status completo (compat até t2)', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    const status = npcsAtividade(g)
    expect(status.map(s => s.npcId)).toEqual(['lena'])
    expect(status[0]).toMatchObject({ name: 'Lena', available: true, done: false })
    expect(participantesAtividade(g)).toEqual([{ id: 'lena', rotuloY: 1.6 }])
    // Quando o pacote declarar a Lena como NPC, o enriquecimento cobre o NPC real sem duplicar.
    expect(npcStatusAtividade(g, 'lena')).toMatchObject({ npcId: 'lena', available: true })
  })
})
