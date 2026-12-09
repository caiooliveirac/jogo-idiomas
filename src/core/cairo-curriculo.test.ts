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
  it('versão arz-2026.12.5; objetos das fichas viram itens arz.lex (fonte jogo-cairo, ordem 6001+, latim realista)', () => {
    expect(CURRICULOS.arz.versao).toBe('arz-2026.12.5')
    expect(validarCurriculo(CURRICULOS.arz)).toEqual([])
    const lex = CURRICULOS.arz.itens.filter(i => i.id.startsWith('arz.lex.'))
    expect(lex.length).toBe(20)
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
      'a estação de trem', 'a rua velha', 'a bola de futebol', 'a mesquita grande', 'a farmácia da esquina', 'o remédio para o resfriado', 'a receita médica', 'a água fresca',
      'eu gosto de café e chá', 'quero um chá', 'I say hello'])
      expect(acharItens('arz', CURRICULOS.arz.itens, txt).filter(id => id.startsWith('arz.lex.')), txt).toEqual([])
  })
  it('#790: arz.lex.شاي casa شاي/الشاي/shay/shai (não شايف nem português/say) e arz.can.pedir-comida cobre pedidos egípcios', () => {
    const it = itemCurriculo('arz.lex.شاي')
    expect(it).toMatchObject({ id: 'arz.lex.شاي', nivel: 'A1', ordem: 6020, formas: ['شاي'], romanizacao: ['šāy', 'shay', 'shai'], pt: 'chá' })
    expect(it?.fontes[0].fonte).toBe('jogo-cairo')
    expect(it?.fontes[0].secao).not.toMatch(/\d/)
    for (const t of ['شاي', 'الشاي', 'shay', 'shai', 'عايز شاي', '3ayiz shai', 'shai law samaht'])
      expect(acharItens('arz', CURRICULOS.arz.itens, t), t).toContain('arz.lex.شاي')
    for (const t of ['شايف', 'أنا مش شايف', 'eu gosto de café e chá', 'quero um chá', 'I say hello', 'say'])
      expect(acharItens('arz', CURRICULOS.arz.itens, t), t).not.toContain('arz.lex.شاي')
    for (const t of ['عايز طبق كشري', 'الحساب لو سمحت', 'عايز شاي', 'عايزة شاي', 'شاي لو سمحت', 'ayiz shay', '3ayiz shai', '3ayiz shay', 'aayiz shai', 'ayza shay', 'shai law samaht', 'shai law sama7t'])
      expect(acharItens('arz', CURRICULOS.arz.itens, t), t).toContain('arz.can.pedir-comida')
    for (const t of ['عايز', 'quero um chá', 'I say hello'])
      expect(acharItens('arz', CURRICULOS.arz.itens, t), t).not.toContain('arz.can.pedir-comida')
  })
})
