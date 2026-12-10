// Freiburg · fichas ricas (conversa 0→5): faltasFichaRica vazias nos 5, medida do eixo `conversa`,
// ids reais do currículo de alemão, Sie estrito nos 4 de tratamento formal e fluxo real no motor
// (processarTurno sem API) das 4 oportunidades novas: fechada → evidência → aberta.
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../../content/curriculo/index.ts'
import { freiburg } from '../../content/freiburg.ts'
import { freiburgMapa } from '../../content/freiburg-mapa.ts'
import { FICHAS_FREIBURG, PERCURSO_DE } from '../../content/conversa/freiburg.ts'
import { medir } from '../../core/metas.ts'
import { faltasFichaRica } from '../../core/conversa/ficha-rica.ts'
import type { PedidoTurno } from '../../core/conversa/tipos.ts'
import { partidaVazia, processarTurno } from '../../core/conversa/turno.ts'

const ALVO = ['nico', 'hug', 'sommer', 'yilmaz', 'lenz'] as const
const SIE = ['hug', 'sommer', 'yilmaz', 'lenz'] as const
const ITENS = CURRICULOS.de.itens
const IDS = new Set(ITENS.map(i => i.id))
const T0 = Date.UTC(2026, 11, 1, 9)
const DIA = 86_400_000
const deps = (agora: number) => ({ fichas: FICHAS_FREIBURG, percurso: PERCURSO_DE, itens: ITENS, agora, modelo: async () => null })
const ped = (turno: string, npc: string, entrada: string): PedidoTurno => ({
  turno, cidade: 'freiburg', npc, entrada, nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 1000, missao: '', revisar: [], camadas: { rom: false, pt: true }, sugestoesMostradas: [],
})

describe('Freiburg · fichas ricas na conversa livre (lote 0→5)', () => {
  it('faltasFichaRica é vazia para nico, hug, sommer, yilmaz e lenz', () => {
    for (const id of ALVO) expect(faltasFichaRica(FICHAS_FREIBURG[id]), id).toEqual([])
  })

  it('o eixo conversa de Freiburg conta exatamente os 5 ids do lote', () => {
    const m = medir(freiburgMapa, freiburg, FICHAS_FREIBURG)
    expect(m.conversa).toBe(5)
    expect(m.nomes.conversa?.slice().sort()).toEqual([...ALVO].sort())
  })

  it('todos os ids das oportunidades existem no currículo e as expressões têm formas', () => {
    for (const id of ALVO) for (const op of FICHAS_FREIBURG[id].oportunidades ?? []) {
      expect(IDS.has(op.objetivo), op.objetivo).toBe(true)
      for (const e of op.expressoes) {
        expect(IDS.has(e), e).toBe(true)
        const item = ITENS.find(i => i.id === e)!
        if (e.startsWith('de.lex.') || e.startsWith('de.gram.')) expect(item.formas?.length, e).toBeGreaterThan(0)
      }
      for (const fala of [op.fechada, op.aberta, ...op.alternativas]) {
        expect(fala.rom, `${id} ${op.situacao}`).toBe('')
      }
    }
  })

  it('Sie estrito nos 4 de tratamento formal: nenhuma fala nova usa du/dich/dir/kommst/hast/bist', () => {
    const re = /\b(du|dich|dir|kommst|hast|bist)\b/
    for (const id of SIE) for (const op of FICHAS_FREIBURG[id].oportunidades ?? []) {
      for (const fala of [op.fechada, op.aberta, ...op.alternativas ?? []]) {
        expect(fala.orig, `${id}:${op.situacao}`).not.toMatch(re)
      }
      expect(op.aberta.orig).toMatch(/\bSie\b/)
    }
  })

  it('a fechada não entrega as formas-alvo das expressões', () => {
    for (const id of SIE) for (const op of FICHAS_FREIBURG[id].oportunidades ?? []) {
      const formas = op.expressoes.flatMap(e => ITENS.find(i => i.id === e)?.formas ?? []).map(f => f.toLowerCase())
      const fechada = op.fechada.orig.toLowerCase()
      for (const f of formas) if (f.split(' ').length <= 1) expect(fechada, `${id}:${op.situacao}:${f}`).not.toContain(f)
    }
    // trava da hug: nada de "ohne" na oportunidade (o aprendizado pós-7-dias exige a forma não vista antes)
    const hugOp = FICHAS_FREIBURG.hug.oportunidades![0]
    expect(`${hugOp.fechada.orig} ${hugOp.aberta.orig}`).not.toMatch(/ohne/i)
  })

  it('fluxo real: hug ouve a fechada, "Eine Brezel, bitte" resolve e depois sai a aberta', async () => {
    const p = partidaVazia()
    const abre = await processarTurno(p, ped('t-fr-00001', 'hug', ''), deps(T0))
    expect(abre.resposta.fala.map(f => f.orig)).toContain('Herzhaft oder süß?')
    const pede = await processarTurno(p, ped('t-fr-00002', 'hug', 'Eine Brezel, bitte'), deps(T0 + 60_000))
    expect(pede.evidencias.some(e => e.item === 'de.lex.Brezel' && e.objetivo === 'de.can.fazer-compras-de-alimentos' && e.resolveu), JSON.stringify(pede.evidencias)).toBe(true)
    const volta = await processarTurno(p, ped('t-fr-00003', 'hug', ''), deps(T0 + 2 * DIA))
    expect(volta.resposta.fala.map(f => f.orig)).toContain('Was möchten Sie heute nehmen?')
  })

  it('fluxo real: sommer ouve a fechada, "Die Uhr ist kaputt" resolve e depois sai a aberta', async () => {
    const p = partidaVazia()
    const abre = await processarTurno(p, ped('t-fr-00011', 'sommer', ''), deps(T0))
    expect(abre.resposta.fala.map(f => f.orig)).toContain('Reparieren oder neu machen?')
    const diz = await processarTurno(p, ped('t-fr-00012', 'sommer', 'Die Uhr ist kaputt'), deps(T0 + 60_000))
    expect(diz.evidencias.some(e => e.item === 'de.lex.Uhr' && e.objetivo === 'de.can.falar-de-oficina-e-conserto' && e.resolveu), JSON.stringify(diz.evidencias)).toBe(true)
    const volta = await processarTurno(p, ped('t-fr-00013', 'sommer', ''), deps(T0 + 2 * DIA))
    expect(volta.resposta.fala.map(f => f.orig)).toContain('Was kann ich für Sie tun?')
  })

  it('fluxo real: yilmaz ouve a fechada, "Zwei Birnen, bitte" resolve e depois sai a aberta', async () => {
    const p = partidaVazia()
    const abre = await processarTurno(p, ped('t-fr-00021', 'yilmaz', ''), deps(T0))
    expect(abre.resposta.fala.map(f => f.orig)).toContain('Obst aus der Region?')
    // "Birnen", não "Äpfel": a saudação da banca já traz "Äpfel" e o uso assistido não faz o morador passar à pergunta aberta.
    const escolhe = await processarTurno(p, ped('t-fr-00022', 'yilmaz', 'Zwei Birnen, bitte'), deps(T0 + 60_000))
    expect(escolhe.evidencias.some(e => e.item === 'de.lex.Birne' && e.objetivo === 'de.can.comprar-e-escolher-itens' && e.resolveu), JSON.stringify(escolhe.evidencias)).toBe(true)
    const volta = await processarTurno(p, ped('t-fr-00023', 'yilmaz', ''), deps(T0 + 2 * DIA))
    expect(volta.resposta.fala.map(f => f.orig)).toContain('Was darf es für Sie sein?')
  })

  it('fluxo real: lenz ouve a fechada, "Auf dem Schild steht es" resolve e depois sai a aberta', async () => {
    const p = partidaVazia()
    const abre = await processarTurno(p, ped('t-fr-00031', 'lenz', ''), deps(T0))
    expect(abre.resposta.fala.map(f => f.orig)).toContain('Wollen Sie es aus dem Buch wissen?')
    const aponta = await processarTurno(p, ped('t-fr-00032', 'lenz', 'Auf dem Schild steht es'), deps(T0 + 60_000))
    expect(aponta.evidencias.some(e => e.item === 'de.lex.Schild' && e.objetivo === 'de.can.ler-avisos-e-placas-locais' && e.resolveu), JSON.stringify(aponta.evidencias)).toBe(true)
    const volta = await processarTurno(p, ped('t-fr-00033', 'lenz', ''), deps(T0 + 2 * DIA))
    expect(volta.resposta.fala.map(f => f.orig)).toContain('Haben Sie es schon gelesen?')
  })

  it('as alternativas resolvem sem a expressão-alvo (hug: "Zwei Stück, bitte"; lenz: "Nur die Inschrift, bitte")', async () => {
    const p1 = partidaVazia()
    await processarTurno(p1, ped('t-fr-00041', 'hug', ''), deps(T0))
    const com = await processarTurno(p1, ped('t-fr-00042', 'hug', 'Zwei Stück, bitte'), deps(T0 + 60_000))
    expect(com.evidencias.some(e => e.item === 'de.can.fazer-compras-de-alimentos' && e.resolveu), JSON.stringify(com.evidencias)).toBe(true)
    const p2 = partidaVazia()
    await processarTurno(p2, ped('t-fr-00043', 'lenz', ''), deps(T0))
    const com2 = await processarTurno(p2, ped('t-fr-00044', 'lenz', 'Nur die Inschrift, bitte'), deps(T0 + 60_000))
    expect(com2.evidencias.some(e => e.item === 'de.can.ler-avisos-e-placas-locais' && e.resolveu), JSON.stringify(com2.evidencias)).toBe(true)
  })
})
