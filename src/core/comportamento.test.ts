import { describe, expect, it } from 'vitest'
import { comportamento, type Contexto, type Gesto } from './comportamento.ts'
import { elenco } from '../content/elenco.ts'

const quadro = 1 / 30
function rodar(id: string, papel: keyof typeof elenco, segundos: number, ctx: (t: number) => Partial<Contexto> = () => ({})) {
  const m = comportamento(id, elenco[papel].perfil)
  const linha: Gesto[] = []
  for (let t = 0; t < segundos; t += quadro) linha.push(m.decidir({ t, velocidade: 0, conversando: false, distJogador: Infinity, ...ctx(t) }).gesto)
  return { m, linha }
}
/** Trechos contínuos do mesmo gesto, em segundos. */
const trechos = (linha: Gesto[]) => {
  const r: { g: Gesto; s: number }[] = []
  for (const g of linha) { if (r.at(-1)?.g === g) r.at(-1)!.s += quadro; else r.push({ g, s: quadro }) }
  return r
}

describe('motor de comportamento dos personagens', () => {
  it('parado 2 min, ninguém fica sempre do mesmo jeito: ≥ 3 gestos, nunca o mesmo duas vezes seguidas, nenhum trecho > 10 s', () => {
    for (const papel of Object.keys(elenco) as (keyof typeof elenco)[]) {
      if (papel === 'hug') continue // a Hug depende do lugar: teste próprio abaixo
      const { linha } = rodar(papel, papel, 120)
      const t = trechos(linha)
      expect(new Set(linha).size, papel).toBeGreaterThanOrEqual(3)
      expect(t.length, papel).toBeGreaterThanOrEqual(12)
      expect(Math.max(...t.map(x => x.s)), papel).toBeLessThanOrEqual(10)
      for (let i = 1; i < t.length; i++) expect(t[i].g).not.toBe(t[i - 1].g)
    }
  })

  it('é repetível pelo id e diferente entre personagens com o mesmo perfil', () => {
    expect(rodar('lena', 'lena', 60).linha).toEqual(rodar('lena', 'lena', 60).linha)
    expect(rodar('lena', 'lena', 60).linha).not.toEqual(rodar('outra-crianca', 'lena', 60).linha)
  })

  it('Frau Hug: na estante arruma os pães, no balcão atende; trocar de ponta troca a atividade na hora', () => {
    const estante = rodar('hug', 'hug', 60, () => ({ lugar: 'estante' })).linha
    expect(new Set(estante)).toEqual(new Set<Gesto>(['arrumar', 'olhar']))
    const balcao = rodar('hug', 'hug', 60, () => ({ lugar: 'balcao' })).linha
    expect(new Set(balcao)).toEqual(new Set<Gesto>(['cobrar', 'ocioso', 'cintura']))
    const troca = rodar('hug', 'hug', 8, t => ({ lugar: t < 4 ? 'estante' : 'balcao' })).linha
    expect(['cobrar', 'ocioso', 'cintura']).toContain(troca[Math.ceil(4 / quadro) + 1])
  })

  it('na conversa: cumprimenta primeiro, depois alterna ≥ 3 gestos de fala em 15 s, sempre olhando o jogador', () => {
    const m = comportamento('hug', elenco.hug.perfil)
    const linha: Gesto[] = []
    for (let t = 0; t < 15; t += quadro) {
      const d = m.decidir({ t, velocidade: 0, conversando: true, distJogador: 1.2, lugar: 'balcao' })
      expect(d.olharJogador).toBe(true)
      linha.push(d.gesto)
    }
    expect(linha[0]).toBe('acenar')
    expect(new Set(linha.slice(Math.ceil(2 / quadro))).size).toBeGreaterThanOrEqual(3)
  })

  it('nota o jogador chegando: um cumprimento só, e não de novo antes do intervalo', () => {
    const perto = (t: number) => ({ distJogador: (t > 5 && t < 15) || t > 20 ? 2 : 10 })
    const { linha } = rodar('lena', 'lena', 30, perto)
    const acenos = trechos(linha).filter(x => x.g === 'acenar')
    expect(acenos).toHaveLength(1)
    expect(linha[Math.ceil(5 / quadro) + 1]).toBe('acenar')
  })

  it('andando: correr só acima do limite do perfil; meia-volta curta não pisca para parado', () => {
    const mia = rodar('mia', 'mia', 6, t => ({ velocidade: t < 3 ? 1.2 : 2.2 })).linha
    expect(mia[Math.ceil(1 / quadro)]).toBe('saltitar')
    expect(mia[Math.ceil(5 / quadro)]).toBe('correr')
    // velocidade 0 por 0,2 s no meio do passeio (vira de lado) mantém o andar
    const meiaVolta = rodar('mia', 'mia', 4, t => ({ velocidade: t > 2 && t < 2.2 ? 0 : 1.2 })).linha
    expect(new Set(meiaVolta)).toEqual(new Set(['saltitar']))
  })
})

import { perfilFigurante } from '../render/animador.ts'
describe('semente extra: fase inicial própria por personagem (#592)', () => {
  function rodarCom(id: string, papel: keyof typeof elenco, segundos: number, semente: number, ctx: (t: number) => Partial<Contexto> = () => ({})) {
    const m = comportamento(id, elenco[papel].perfil, semente)
    const linha: Gesto[] = []
    for (let t = 0; t < segundos; t += quadro) linha.push(m.decidir({ t, velocidade: 0, conversando: false, distJogador: Infinity, ...ctx(t) }).gesto)
    return linha
  }

  it('com semente 0 é idêntico ao padrão; com semente é determinístico', () => {
    expect(rodarCom('lena', 'lena', 60, 0)).toEqual(rodar('lena', 'lena', 60).linha)
    expect(rodarCom('lena', 'lena', 60, 7)).toEqual(rodarCom('lena', 'lena', 60, 7))
  })

  it('sementes diferentes não começam em uníssono: primeiro gesto e primeira troca variam', () => {
    const padrao = rodar('lena', 'lena', 30).linha
    const linhas = [1, 2, 3, 4, 5, 6, 7, 8].map(s => rodarCom('lena', 'lena', 30, s))
    expect(new Set(linhas.map(l => l[0])).size).toBeGreaterThanOrEqual(2)
    expect(linhas.some(l => l.join() !== padrao.join())).toBe(true)
    // a primeira troca de gesto acontece em instantes diferentes
    const primeiraTroca = (l: Gesto[]) => l.findIndex(g => g !== l[0])
    expect(new Set(linhas.map(primeiraTroca)).size).toBeGreaterThanOrEqual(3)
  })

  it('o jeito de andar inicial varia com a semente (não é sempre o primeiro do perfil)', () => {
    const estilos = new Set<Gesto>()
    for (let s = 1; s <= 30; s++) {
      const m = comportamento('lena', elenco.lena.perfil, s)
      estilos.add(m.decidir({ t: 0, velocidade: 1.2, conversando: false, distJogador: Infinity }).gesto)
    }
    expect(estilos).toEqual(new Set<Gesto>(['andar', 'apressado']))
  })

  it('perfis de figurante: parado 2 min alterna ≥ 3 gestos, nunca repete em seguida, nenhum trecho > 10 s', () => {
    for (const corpo of ['homem', 'mulher', 'idoso', 'crianca'] as const) {
      const perfil = perfilFigurante(corpo)
      const m = comportamento(`fig-${corpo}`, perfil, 5)
      const linha: Gesto[] = []
      for (let t = 0; t < 120; t += quadro) linha.push(m.decidir({ t, velocidade: 0, conversando: false, distJogador: Infinity }).gesto)
      const tr = trechos(linha)
      expect(new Set(linha).size, corpo).toBeGreaterThanOrEqual(3)
      expect(tr.length, corpo).toBeGreaterThanOrEqual(12)
      expect(Math.max(...tr.map(x => x.s)), corpo).toBeLessThanOrEqual(10)
      for (let i = 1; i < tr.length; i++) expect(tr[i].g, corpo).not.toBe(tr[i - 1].g)
    }
  })

  it('atividades do lugar: na barraca o figurante pega/cobra/olha; no marco olha em volta; andando alterna jeitos', () => {
    const perfil = perfilFigurante('homem')
    const naBarraca = new Set<Gesto>()
    const m = comportamento('fig-barraca', perfil, 3)
    for (let t = 0; t < 90; t += quadro) naBarraca.add(m.decidir({ t, velocidade: 0, conversando: false, distJogador: Infinity, lugar: 'barraca' }).gesto)
    expect([...naBarraca].some(g => ['pegar', 'cobrar', 'falar'].includes(g))).toBe(true)
    const noMarco = new Set<Gesto>()
    const m2 = comportamento('fig-marco', perfil, 3)
    for (let t = 0; t < 90; t += quadro) noMarco.add(m2.decidir({ t, velocidade: 0, conversando: false, distJogador: Infinity, lugar: 'marco' }).gesto)
    expect(noMarco.has('olhar')).toBe(true)
    expect([...noMarco].some(g => ['pegar', 'cobrar'].includes(g))).toBe(false)
    // andando a 1,2 m/s por 60 s: os dois jeitos de andar aparecem (andar e apressado)
    const andando = new Set<Gesto>()
    const m3 = comportamento('fig-anda', perfil, 3)
    for (let t = 0; t < 60; t += quadro) andando.add(m3.decidir({ t, velocidade: 1.2, conversando: false, distJogador: Infinity }).gesto)
    expect(andando).toEqual(new Set<Gesto>(['andar', 'apressado']))
  })
})
