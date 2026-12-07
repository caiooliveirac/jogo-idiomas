// Currículo × conteúdo de Cairo (zona da cidade, 07/12/2026). Saiu de curriculo.test.ts, onde cada
// cidade acrescentava o seu bloco no fim do mesmo arquivo e as missões em paralelo colidiam ali.
import { describe, expect, it } from 'vitest'
import { CURRICULOS, itemCurriculo } from '../content/curriculo/index.ts'
import { validarCurriculo, licoesDe } from './curriculo.ts'
import { acharItens } from './conversa/motor.ts'
import { FICHAS_CAIRO, PERCURSO_ARZ } from '../content/conversa/cairo.ts'

describe('árabe egípcio na conversa livre do Cairo (#517/#544)', () => {
  // #544: hasan e tarek ganham ficha; os objetos deles (8 lemas novos) viram itens arz.lex (ordem 6012+).
  const NOVOS = ['salma', 'nadia', 'karim', 'hasan', 'tarek']
  it('versão arz-2026.12.4; objetos das fichas viram itens arz.lex (fonte jogo-cairo, ordem 6001+, latim realista)', () => {
    expect(CURRICULOS.arz.versao).toBe('arz-2026.12.4')
    expect(validarCurriculo(CURRICULOS.arz)).toEqual([])
    const lex = CURRICULOS.arz.itens.filter(i => i.id.startsWith('arz.lex.'))
    expect(lex.length).toBe(19)
    for (const f of NOVOS.map(id => FICHAS_CAIRO[id])) for (const o of f.objetos) {
      const it = itemCurriculo(`arz.lex.${o.orig}`)
      expect(it?.formas, `${f.id}: ${o.orig}`).toEqual([o.orig])
      expect(it?.fontes[0].fonte).toBe('jogo-cairo')
      expect(it?.fontes[0].secao).not.toMatch(/\d/)
      expect(it?.ordem).toBeGreaterThan(6000)
      expect(it?.nivel).toBe('A1')
      expect(it?.pt).toBeTruthy()
      // cada lema casa em árabe E em pelo menos uma variante de romanização realista (piso do motor)
      expect(acharItens('arz', CURRICULOS.arz.itens, o.orig), o.orig).toContain(it!.id)
      expect(it!.romanizacao!.some(r => acharItens('arz', CURRICULOS.arz.itens, r).includes(it!.id)), `${o.orig}: ${it!.romanizacao}`).toBe(true)
    }
  })
  it('todos os arz.lex e os itens jogo-cairo caem numa lição só: arz.licao.jogo-cairo-00', () => {
    const ls = licoesDe(CURRICULOS.arz).filter(l => l.fonte === 'jogo-cairo')
    expect(ls.map(l => l.id)).toEqual(['arz.licao.jogo-cairo-00'])
    const l = ls[0]
    for (const i of CURRICULOS.arz.itens.filter(x => x.id.startsWith('arz.lex.'))) expect(l.itens, i.id).toContain(i.id)
    expect(l.itens).toContain('arz.can.negociar-no-khan')
  })
  it('percurso arz só cita ids do currículo e fontes existentes; arz-a1-01 segue primeiro; gramática curta nunca em alvos', () => {
    const ids = new Set(CURRICULOS.arz.itens.map(i => i.id))
    const citados = [...PERCURSO_ARZ.unidades.flatMap(u => [...u.can, ...u.requer, ...u.alvos]), ...Object.values(FICHAS_CAIRO).flatMap(f => (f.oferece ?? []).flatMap(o => o.exige))]
    expect(citados.filter(id => !ids.has(id))).toEqual([])
    const fontes = new Set(CURRICULOS.arz.fontes.map(x => x.id))
    expect(PERCURSO_ARZ.unidades.flatMap(u => u.fontes).filter(x => !fontes.has(x.fonte))).toEqual([])
    expect(PERCURSO_ARZ.unidades[0].id).toBe('arz-a1-01')
    expect(PERCURSO_ARZ.unidades.length).toBe(11)
    for (const u of PERCURSO_ARZ.unidades.slice(1)) expect(u.alvos.filter(a => a.includes('.gram.')), u.id).toEqual([])
  })
  it('português não casa o léxico árabe novo (sem falso positivo por palavra normalizada)', () => {
    for (const txt of ['a santa da igreja', 'o banco de dinheiro', 'quero um quilo de bananas', 'o celular quebrou', 'a tâmara é doce',
      'a estação de trem', 'a rua velha', 'a bola de futebol', 'a mesquita grande', 'a farmácia da esquina', 'o remédio para o resfriado', 'a receita médica', 'a água fresca'])
      expect(acharItens('arz', CURRICULOS.arz.itens, txt).filter(id => id.startsWith('arz.lex.')), txt).toEqual([])
  })
})
