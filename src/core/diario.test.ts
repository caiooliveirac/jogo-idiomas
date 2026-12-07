import { describe, expect, it } from 'vitest'
import {
  DIARY_SCHEMA,
  addDiaryEntry,
  diaryForCity,
  emptyDiary,
  normalizeDiary,
  resolveDiaryEntry,
  travelCluesFromDiary,
} from './diario.ts'

describe('diário estruturado (src/core/diario.ts)', () => {
  it('inicia vazio no schema v1 e grava entradas sem mutar o estado anterior', () => {
    const s0 = emptyDiary()
    expect(s0).toEqual({ v: DIARY_SCHEMA, entries: [] })

    const s1 = addDiaryEntry(
      s0,
      {
        id: 'pista:weber-strasbourg',
        city: 'freiburg',
        kind: 'viagem',
        title: 'Livro raro para Herr Weber',
        detail: 'Procurar Henri na Maison Kammerzell em Strasbourg.',
        npcId: 'henri',
        place: 'Maison Kammerzell',
        targetCity: 'strasbourg',
      },
      1_700_000_000_000,
    )

    expect(s0.entries).toHaveLength(0)
    expect(s1.entries).toHaveLength(1)
    expect(s1.entries[0]).toMatchObject({
      id: 'pista:weber-strasbourg',
      city: 'freiburg',
      kind: 'viagem',
      npcId: 'henri',
      place: 'Maison Kammerzell',
      targetCity: 'strasbourg',
      t: 1_700_000_000_000,
    })
    expect(s1.entries[0].resolved).toBeUndefined()
  })

  it('deduplica entradas por id preservando timestamp e estado resolved', () => {
    let store = emptyDiary()
    store = addDiaryEntry(
      store,
      {
        id: 'encaminhamento:freiburg:oficina-opa',
        city: 'freiburg',
        kind: 'encaminhamento',
        title: 'Perguntar ao Opa',
        detail: 'Frau Hug encaminhou para a oficina atrás do Münster.',
        t: 1000,
      },
    )
    store = resolveDiaryEntry(store, 'encaminhamento:freiburg:oficina-opa')

    const afterDup = addDiaryEntry(
      store,
      {
        id: 'encaminhamento:freiburg:oficina-opa',
        city: 'freiburg',
        kind: 'encaminhamento',
        title: 'Título diferente ignorado',
        detail: 'Detalhe diferente ignorado',
        npcId: 'opa',
        place: 'Oficina atrás do Münster',
        t: 9999,
      },
    )

    expect(afterDup.entries).toHaveLength(1)
    expect(afterDup.entries[0].t).toBe(1000)
    expect(afterDup.entries[0].resolved).toBe(true)
    expect(afterDup.entries[0].npcId).toBe('opa')
    expect(afterDup.entries[0].place).toBe('Oficina atrás do Münster')
  })

  it('resolve pista específica sem alterar as demais entradas', () => {
    let store = emptyDiary()
    store = addDiaryEntry(store, {
      id: 'pista:1',
      city: 'freiburg',
      kind: 'pista',
      title: 'Pista 1',
      detail: 'Detalhe 1',
      t: 10,
    })
    store = addDiaryEntry(store, {
      id: 'pista:2',
      city: 'freiburg',
      kind: 'npc',
      title: 'Pista 2',
      detail: 'Detalhe 2',
      t: 20,
    })

    const resolved = resolveDiaryEntry(store, 'pista:1')
    expect(store.entries[0].resolved).toBeUndefined()
    expect(resolved.entries.find(e => e.id === 'pista:1')?.resolved).toBe(true)
    expect(resolved.entries.find(e => e.id === 'pista:2')?.resolved).toBeUndefined()
  })

  it('filtra entradas por cidade e extrai pistas de viagem saindo da cidade', () => {
    let store = emptyDiary()
    store = addDiaryEntry(store, {
      id: 'fr-local',
      city: 'freiburg',
      kind: 'fato',
      title: 'Lenda do Bächle',
      detail: 'Quem pisa casa em Freiburg.',
      t: 100,
    })
    store = addDiaryEntry(store, {
      id: 'fr-viagem-1',
      city: 'freiburg',
      kind: 'viagem',
      title: 'Livro em Strasbourg',
      detail: 'Henri tem o livro de Herr Weber.',
      npcId: 'henri',
      place: 'Maison Kammerzell',
      targetCity: 'strasbourg',
      t: 200,
    })
    store = addDiaryEntry(store, {
      id: 'fr-viagem-2',
      city: 'freiburg',
      kind: 'pista',
      title: 'Trem para Strasbourg',
      detail: '80 min na Hauptbahnhof.',
      place: 'Hauptbahnhof',
      targetCity: 'strasbourg',
      t: 300,
    })
    store = addDiaryEntry(store, {
      id: 'st-local',
      city: 'strasbourg',
      kind: 'pista',
      title: 'Volta para Freiburg',
      detail: 'Entregar livro para Herr Weber.',
      npcId: 'weber',
      targetCity: 'freiburg',
      t: 400,
    })

    expect(diaryForCity(store, 'freiburg').map(e => e.id)).toEqual(['fr-local', 'fr-viagem-1', 'fr-viagem-2'])
    expect(diaryForCity(store, 'strasbourg').map(e => e.id)).toEqual(['st-local'])
    expect(diaryForCity(store, 'strasbourg', { includeIncoming: true }).map(e => e.id)).toEqual([
      'fr-viagem-1',
      'fr-viagem-2',
      'st-local',
    ])

    const resolvedOne = resolveDiaryEntry(store, 'fr-viagem-2')
    expect(travelCluesFromDiary(resolvedOne, 'freiburg').map(e => e.id)).toEqual(['fr-viagem-1', 'fr-viagem-2'])
    expect(travelCluesFromDiary(resolvedOne, 'freiburg', { onlyUnresolved: true }).map(e => e.id)).toEqual([
      'fr-viagem-1',
    ])
    expect(travelCluesFromDiary(resolvedOne, 'strasbourg').map(e => e.id)).toEqual(['st-local'])
  })

  it('normaliza e desserializa dados corrompidos ou parciais com segurança', () => {
    expect(normalizeDiary(null)).toEqual(emptyDiary())
    expect(normalizeDiary('invalido')).toEqual(emptyDiary())
    expect(normalizeDiary({ v: 99, entries: 'nao-array' })).toEqual(emptyDiary())

    const raw = JSON.parse(
      JSON.stringify({
        v: 1,
        entries: [
          null,
          { id: '', city: 'freiburg', kind: 'pista', title: 'Sem id', detail: 'x', t: 1 },
          { id: 'ok-1', city: ' freiburg ', kind: 'pista', title: ' Pista válida ', detail: ' Detalhe ', t: -5 },
          { id: 'ok-1', city: 'freiburg', kind: 'fato', title: 'Duplicada', detail: 'Ignorar', t: 50 },
          { id: 'bad-kind', city: 'freiburg', kind: 'invalido', title: 'X', detail: 'Y', t: 10 },
          {
            id: 'ok-2',
            city: 'strasbourg',
            kind: 'encaminhamento',
            title: 'Falar com Henri',
            detail: 'Na Maison Kammerzell',
            npcId: 'henri',
            place: 'Maison Kammerzell',
            t: 1234.9,
            resolved: true,
          },
        ],
      }),
    )

    const norm = normalizeDiary(raw)
    expect(norm.v).toBe(1)
    expect(norm.entries).toEqual([
      {
        id: 'ok-1',
        city: 'freiburg',
        kind: 'pista',
        title: 'Pista válida',
        detail: 'Detalhe',
        t: 0,
      },
      {
        id: 'ok-2',
        city: 'strasbourg',
        kind: 'encaminhamento',
        title: 'Falar com Henri',
        detail: 'Na Maison Kammerzell',
        npcId: 'henri',
        place: 'Maison Kammerzell',
        t: 1234,
        resolved: true,
      },
    ])
  })
})
