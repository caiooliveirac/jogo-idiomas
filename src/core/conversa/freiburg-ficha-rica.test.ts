// Freiburg · fichas ricas (conversa 10→15): faltasFichaRica vazias nos 15, medida do eixo `conversa`,
// ids reais do currículo de alemão, Sie estrito nos 9 de tratamento formal, du estrito nos 6 informais
// e fluxo real no motor (processarTurno sem API): fechada → evidência → aberta.
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../../content/curriculo/index.ts'
import { freiburg } from '../../content/freiburg.ts'
import { freiburgMapa } from '../../content/freiburg-mapa.ts'
import { FICHAS_FREIBURG, PERCURSO_DE } from '../../content/conversa/freiburg.ts'
import { medir } from '../../core/metas.ts'
import { faltasFichaRica } from '../../core/conversa/ficha-rica.ts'
import type { PedidoTurno } from '../../core/conversa/tipos.ts'
import { partidaVazia, processarTurno } from '../../core/conversa/turno.ts'

const ALVO = ['nico', 'hug', 'sommer', 'yilmaz', 'lenz', 'seidel', 'lena', 'mia', 'hoffmann', 'meier', 'joris', 'selin', 'ana', 'haruto', 'vogt'] as const
const SIE = ['hug', 'sommer', 'yilmaz', 'lenz', 'seidel', 'hoffmann', 'meier', 'haruto', 'vogt'] as const
const DU = ['nico', 'lena', 'mia', 'joris', 'selin', 'ana'] as const
const ITENS = CURRICULOS.de.itens
const IDS = new Set(ITENS.map(i => i.id))
const T0 = Date.UTC(2026, 11, 1, 9)
const DIA = 86_400_000
const deps = (agora: number) => ({ fichas: FICHAS_FREIBURG, percurso: PERCURSO_DE, itens: ITENS, agora, modelo: async () => null })
const ped = (turno: string, npc: string, entrada: string): PedidoTurno => ({
  turno, cidade: 'freiburg', npc, entrada, nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 1000, missao: '', revisar: [], camadas: { rom: false, pt: true }, sugestoesMostradas: [],
})

describe('Freiburg · fichas ricas na conversa livre (lote 10→15)', () => {
  it('faltasFichaRica é vazia nos 15 (nico, hug, sommer, yilmaz, lenz, seidel, lena, mia, hoffmann, meier, joris, selin, ana, haruto, vogt)', () => {
    for (const id of ALVO) expect(faltasFichaRica(FICHAS_FREIBURG[id]), id).toEqual([])
  })

  it('o eixo conversa de Freiburg conta exatamente os 15 ids do lote', () => {
    const m = medir(freiburgMapa, freiburg, FICHAS_FREIBURG)
    expect(m.conversa).toBe(15)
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

  it('Sie estrito nos 9 de tratamento formal: nenhuma fala nova usa du/dich/dir/kommst/hast/bist', () => {
    const re = /\b(du|dich|dir|kommst|hast|bist)\b/
    for (const id of SIE) for (const op of FICHAS_FREIBURG[id].oportunidades ?? []) {
      for (const fala of [op.fechada, op.aberta, ...op.alternativas ?? []]) {
        expect(fala.orig, `${id}:${op.situacao}`).not.toMatch(re)
      }
      expect(op.aberta.orig).toMatch(/\bSie\b/)
    }
  })

  it('a fechada não entrega as formas-alvo das expressões (15 fichas)', () => {
    for (const id of ALVO) for (const op of FICHAS_FREIBURG[id].oportunidades ?? []) {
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

  it('du estrito nos 6 informais (nico, lena, mia, joris, selin, ana): nada de Sie/Ihnen e aberta com du', () => {
    const reSie = /\b(Sie|Ihnen)\b/
    for (const id of DU) for (const op of FICHAS_FREIBURG[id].oportunidades ?? []) {
      for (const fala of [op.fechada, op.aberta, ...op.alternativas ?? []]) {
        expect(fala.orig, `${id}:${op.situacao}`).not.toMatch(reSie)
      }
      expect(op.aberta.orig, `${id}:${op.situacao}`).toMatch(/\bdu\b/)
    }
  })

  it('fluxo real: seidel ouve a fechada, "Am Donnerstag ist Stammtisch!" resolve e depois sai a aberta', async () => {
    const p = partidaVazia()
    const abre = await processarTurno(p, ped('t-fr-00051', 'seidel', ''), deps(T0))
    expect(abre.resposta.fala.map(f => f.orig)).toContain('Haben Sie Lust auf eine Geschichte?')
    const diz = await processarTurno(p, ped('t-fr-00052', 'seidel', 'Am Donnerstag ist Stammtisch!'), deps(T0 + 60_000))
    expect(diz.evidencias.some(e => e.item === 'de.lex.Stammtisch' && e.objetivo === 'de.can.dizer-dias-da-semana' && e.resolveu && e.modo === 'autonoma'), JSON.stringify(diz.evidencias)).toBe(true)
    const volta = await processarTurno(p, ped('t-fr-00053', 'seidel', ''), deps(T0 + 2 * DIA))
    expect(volta.resposta.fala.map(f => f.orig)).toContain('Kommen Sie am Donnerstag zum Stammtisch?')
  })

  it('fluxo real: lena ouve a fechada, "Das grüne Boot ist meins!" resolve e depois sai a aberta', async () => {
    const p = partidaVazia()
    const abre = await processarTurno(p, ped('t-fr-00061', 'lena', ''), deps(T0))
    expect(abre.resposta.fala.map(f => f.orig)).toContain('Mein Boot ist heute schnell, oder?')
    const diz = await processarTurno(p, ped('t-fr-00062', 'lena', 'Das grüne Boot ist meins!'), deps(T0 + 60_000))
    expect(diz.evidencias.some(e => e.item === 'de.gram.adjetivo-apos-artigo-definido' && e.objetivo === 'de.can.nomear-cores' && e.resolveu && e.modo === 'autonoma'), JSON.stringify(diz.evidencias)).toBe(true)
    const volta = await processarTurno(p, ped('t-fr-00063', 'lena', ''), deps(T0 + 2 * DIA))
    expect(volta.resposta.fala.map(f => f.orig)).toContain('Welche Farbe magst du am liebsten?')
  })

  it('fluxo real: mia ouve a fechada, "Mein Boot startet am Samstag!" resolve e depois sai a aberta', async () => {
    const p = partidaVazia()
    const abre = await processarTurno(p, ped('t-fr-00071', 'mia', ''), deps(T0))
    expect(abre.resposta.fala.map(f => f.orig)).toContain('Läuft dein Freitag gut?')
    const diz = await processarTurno(p, ped('t-fr-00072', 'mia', 'Mein Boot startet am Samstag!'), deps(T0 + 60_000))
    expect(diz.evidencias.some(e => e.item === 'de.lex.Boot' && e.objetivo === 'de.can.falar-de-esporte-e-competicoes' && e.resolveu && e.modo === 'autonoma'), JSON.stringify(diz.evidencias)).toBe(true)
    const volta = await processarTurno(p, ped('t-fr-00073', 'mia', ''), deps(T0 + 2 * DIA))
    expect(volta.resposta.fala.map(f => f.orig)).toContain('Kommst du am Samstag mit deinem Boot?')
  })

  it('fluxo real: hoffmann ouve a fechada, "Eine kleine Brezel, bitte!" resolve e depois sai a aberta', async () => {
    const p = partidaVazia()
    const abre = await processarTurno(p, ped('t-fr-00081', 'hoffmann', ''), deps(T0))
    expect(abre.resposta.fala.map(f => f.orig)).toContain('Möchten Sie die große oder eine kleine?')
    const diz = await processarTurno(p, ped('t-fr-00082', 'hoffmann', 'Eine kleine Brezel, bitte!'), deps(T0 + 60_000))
    expect(diz.evidencias.some(e => e.item === 'de.lex.Brezel' && e.objetivo === 'de.can.comprar-e-escolher-itens' && e.resolveu && e.modo === 'autonoma'), JSON.stringify(diz.evidencias)).toBe(true)
    const volta = await processarTurno(p, ped('t-fr-00083', 'hoffmann', ''), deps(T0 + 2 * DIA))
    expect(volta.resposta.fala.map(f => f.orig)).toContain('Welche Sorte darf es für Sie sein?')
  })

  it('fluxo real: meier ouve a fechada, "Es ist kalt!" resolve e depois sai a aberta', async () => {
    const p = partidaVazia()
    const abre = await processarTurno(p, ped('t-fr-00091', 'meier', ''), deps(T0))
    expect(abre.resposta.fala.map(f => f.orig)).toContain('Sagen Sie, wird es Regen geben?')
    const diz = await processarTurno(p, ped('t-fr-00092', 'meier', 'Es ist kalt!'), deps(T0 + 60_000))
    expect(diz.evidencias.some(e => e.item === 'de.gram.adjetivo-com-sein' && e.objetivo === 'de.can.falar-do-tempo-e-clima' && e.resolveu && e.modo === 'autonoma'), JSON.stringify(diz.evidencias)).toBe(true)
    const volta = await processarTurno(p, ped('t-fr-00093', 'meier', ''), deps(T0 + 2 * DIA))
    expect(volta.resposta.fala.map(f => f.orig)).toContain('Was sagen Sie: Sonne oder Regen am Samstag?')
  })

  it('a alternativa resolve sem a expressão-alvo (seidel: "Gern, ich komme!")', async () => {
    const p = partidaVazia()
    await processarTurno(p, ped('t-fr-00101', 'seidel', ''), deps(T0))
    const com = await processarTurno(p, ped('t-fr-00102', 'seidel', 'Gern, ich komme!'), deps(T0 + 60_000))
    expect(com.evidencias.some(e => e.item === 'de.can.dizer-dias-da-semana' && e.resolveu), JSON.stringify(com.evidencias)).toBe(true)
  })

  it('fluxo real: joris ouve a fechada, "Ich arbeite heute mit Holz!" resolve e depois sai a aberta', async () => {
    const p = partidaVazia()
    const abre = await processarTurno(p, ped('t-fr-00111', 'joris', ''), deps(T0))
    expect(abre.resposta.fala.map(f => f.orig)).toContain('Für das Dach oder für die Bank?')
    const diz = await processarTurno(p, ped('t-fr-00112', 'joris', 'Ich arbeite heute mit Holz!'), deps(T0 + 60_000))
    expect(diz.evidencias.some(e => e.item === 'de.lex.Holz' && e.objetivo === 'de.can.falar-de-oficina-e-conserto' && e.resolveu && e.modo === 'autonoma'), JSON.stringify(diz.evidencias)).toBe(true)
    const volta = await processarTurno(p, ped('t-fr-00113', 'joris', ''), deps(T0 + 2 * DIA))
    expect(volta.resposta.fala.map(f => f.orig)).toContain('Womit arbeitest du heute?')
  })

  it('a alternativa resolve sem a expressão-alvo (joris: "Gern, ich helfe mit!")', async () => {
    const p = partidaVazia()
    await processarTurno(p, ped('t-fr-00121', 'joris', ''), deps(T0))
    const com = await processarTurno(p, ped('t-fr-00122', 'joris', 'Gern, ich helfe mit!'), deps(T0 + 60_000))
    expect(com.evidencias.some(e => e.item === 'de.can.falar-de-oficina-e-conserto' && e.resolveu), JSON.stringify(com.evidencias)).toBe(true)
    expect(com.evidencias.some(e => e.item === 'de.lex.Holz'), JSON.stringify(com.evidencias)).toBe(false)
  })

  it('fluxo real: selin ouve a fechada, "Ich möchte einen Kuchen, bitte" resolve e depois sai a aberta', async () => {
    const p = partidaVazia()
    const abre = await processarTurno(p, ped('t-fr-00131', 'selin', ''), deps(T0))
    expect(abre.resposta.fala.map(f => f.orig)).toContain('Heiß oder kalt?')
    const diz = await processarTurno(p, ped('t-fr-00132', 'selin', 'Ich möchte einen Kuchen, bitte'), deps(T0 + 60_000))
    expect(diz.evidencias.some(e => e.item === 'de.gram.moegen-e-moechten' && e.objetivo === 'de.can.falar-de-preferencias-alimentares' && e.resolveu && e.modo === 'autonoma'), JSON.stringify(diz.evidencias)).toBe(true)
    const volta = await processarTurno(p, ped('t-fr-00133', 'selin', ''), deps(T0 + 2 * DIA))
    expect(volta.resposta.fala.map(f => f.orig)).toContain('Was nimmst du heute im Café?')
  })

  it('fluxo real: ana ouve a fechada, "Die Bäckerei ist am Münster!" resolve e depois sai a aberta', async () => {
    const p = partidaVazia()
    const abre = await processarTurno(p, ped('t-fr-00141', 'ana', ''), deps(T0))
    expect(abre.resposta.fala.map(f => f.orig)).toContain('Wo suchst du heute?')
    const diz = await processarTurno(p, ped('t-fr-00142', 'ana', 'Die Bäckerei ist am Münster!'), deps(T0 + 60_000))
    expect(diz.evidencias.some(e => e.item === 'de.gram.preposicoes-duplas-dativo' && e.objetivo === 'de.can.perguntar-e-dar-caminho' && e.resolveu && e.modo === 'autonoma'), JSON.stringify(diz.evidencias)).toBe(true)
    const volta = await processarTurno(p, ped('t-fr-00143', 'ana', ''), deps(T0 + 2 * DIA))
    expect(volta.resposta.fala.map(f => f.orig)).toContain('Kennst du schon den Weg zur Bäckerei?')
  })

  it('fluxo real: haruto ouve a fechada, "Kein Nagel, alles Holz!" resolve e depois sai a aberta', async () => {
    const p = partidaVazia()
    const abre = await processarTurno(p, ped('t-fr-00151', 'haruto', ''), deps(T0))
    expect(abre.resposta.fala.map(f => f.orig)).toContain('Neu oder alt?')
    const diz = await processarTurno(p, ped('t-fr-00152', 'haruto', 'Kein Nagel, alles Holz!'), deps(T0 + 60_000))
    expect(diz.evidencias.some(e => e.item === 'de.lex.Holz' && e.objetivo === 'de.can.falar-de-trabalho-e-profissao' && e.resolveu && e.modo === 'autonoma'), JSON.stringify(diz.evidencias)).toBe(true)
    const volta = await processarTurno(p, ped('t-fr-00153', 'haruto', ''), deps(T0 + 2 * DIA))
    expect(volta.resposta.fala.map(f => f.orig)).toContain('Woran arbeiten Sie heute?')
  })

  it('fluxo real: vogt ouve a fechada, "Ich habe das Boot gemacht!" resolve e depois sai a aberta', async () => {
    const p = partidaVazia()
    const abre = await processarTurno(p, ped('t-fr-00161', 'vogt', ''), deps(T0))
    expect(abre.resposta.fala.map(f => f.orig)).toContain('Damals oder heute?')
    const diz = await processarTurno(p, ped('t-fr-00162', 'vogt', 'Ich habe das Boot gemacht!'), deps(T0 + 60_000))
    expect(diz.evidencias.some(e => e.item === 'de.lex.Boot' && e.objetivo === 'de.can.contar-o-que-fez-no-passado' && e.resolveu && e.modo === 'autonoma'), JSON.stringify(diz.evidencias)).toBe(true)
    const volta = await processarTurno(p, ped('t-fr-00163', 'vogt', ''), deps(T0 + 2 * DIA))
    expect(volta.resposta.fala.map(f => f.orig)).toContain('Was haben Sie in Wien gebaut?')
  })
})
