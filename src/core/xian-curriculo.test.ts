// Currículo × conteúdo de Xi'an (zona da cidade, 07/12/2026). Saiu de curriculo.test.ts, onde cada
// cidade acrescentava o seu bloco no fim do mesmo arquivo e as missões em paralelo colidiam ali.
import { describe, expect, it } from 'vitest'
import { CURRICULOS, itemCurriculo } from '../content/curriculo/index.ts'
import { validarCurriculo, licoesDe } from './curriculo.ts'
import { acharItens } from './conversa/motor.ts'
import { FICHAS_XIAN, PERCURSO_ZH } from '../content/conversa/xian.ts'

describe("mandarim na conversa livre de Xi'an (#461, #519)", () => {
  const NOVOS = ['xiaoyun', 'laobai', 'yangayi', 'laozhou', 'hejie']
  it('versão zh-2026.12.5; objetos das 5 fichas novas viram itens zh.lex (fonte jogo-xian, ordem 6001+, pinyin junto e separado)', () => {
    expect(CURRICULOS.zh.versao).toBe('zh-2026.12.5')
    expect(validarCurriculo(CURRICULOS.zh)).toEqual([])
    const lex = CURRICULOS.zh.itens.filter(i => i.id.startsWith('zh.lex.'))
    expect(lex.length).toBe(21)
    for (const f of NOVOS.map(id => FICHAS_XIAN[id])) for (const o of f.objetos) {
      const it = itemCurriculo(`zh.lex.${o.orig}`)
      expect(it?.formas, `${f.id}: ${o.orig}`).toEqual([o.orig])
      expect(it?.fontes[0].fonte).toBe('jogo-xian')
      expect(it?.fontes[0].secao).not.toMatch(/\d/)
      expect(it?.ordem).toBeGreaterThan(6000)
      expect(it?.nivel).toBe('A1')
      expect(it?.pt).toBeTruthy()
      expect(it?.romanizacao?.[0]).toBe(o.rom)
      // Pinyin curto (< 6 letras) vai também separado por sílaba: o motor só casa colado a partir de 6.
      if (o.rom.normalize('NFD').replace(/[^a-z]/gi, '').length < 6) expect(it?.romanizacao?.some(r => r.includes(' ')), o.orig).toBe(true)
    }
  })
  it('percurso zh só cita ids do currículo e fontes existentes; zh-a1-01 segue primeiro', () => {
    const ids = new Set(CURRICULOS.zh.itens.map(i => i.id))
    const citados = [...PERCURSO_ZH.unidades.flatMap(u => [...u.can, ...u.requer, ...u.alvos]), ...Object.values(FICHAS_XIAN).flatMap(f => (f.oferece ?? []).flatMap(o => o.exige))]
    expect(citados.filter(id => !ids.has(id))).toEqual([])
    const fontes = new Set(CURRICULOS.zh.fontes.map(x => x.id))
    expect(PERCURSO_ZH.unidades.flatMap(u => u.fontes).filter(x => !fontes.has(x.fonte))).toEqual([])
    expect(PERCURSO_ZH.unidades[0].id).toBe('zh-a1-01')
    expect(PERCURSO_ZH.unidades.length).toBe(11)
  })
  it('todos os zh.lex e os itens jogo-xian caem numa lição só: zh.licao.jogo-xian-00', () => {
    const ls = licoesDe(CURRICULOS.zh).filter(l => l.fonte === 'jogo-xian')
    expect(ls.map(l => l.id)).toEqual(['zh.licao.jogo-xian-00'])
    const l = ls[0]
    for (const i of CURRICULOS.zh.itens.filter(x => x.id.startsWith('zh.lex.'))) expect(l.itens, i.id).toContain(i.id)
    expect(l.itens).toEqual(expect.arrayContaining(['zh.can.comer-comida-de-xian', 'zh.can.pagar-com-celular']))
  })
  it('#823: zh.lex.泡馍 casa em hanzi e pinyin (junto e separado) e cai em zh.licao.jogo-xian-00; português não casa', () => {
    const it = itemCurriculo('zh.lex.泡馍')
    expect(it).toMatchObject({ id: 'zh.lex.泡馍', nivel: 'A1', ordem: 6021, formas: ['泡馍'], romanizacao: ['pàomó', 'pào mó'], pt: 'pão partido no caldo (pàomó)' })
    expect(it?.fontes[0].fonte).toBe('jogo-xian')
    expect(it?.fontes[0].secao).not.toMatch(/\d/)
    expect(acharItens('zh', CURRICULOS.zh.itens, '泡馍'), 'hanzi').toContain('zh.lex.泡馍')
    expect(acharItens('zh', CURRICULOS.zh.itens, '一碗泡馍'), 'hanzi com classificador').toContain('zh.lex.泡馍')
    expect(acharItens('zh', CURRICULOS.zh.itens, 'paomo'), 'pinyin junto').toContain('zh.lex.泡馍')
    expect(acharItens('zh', CURRICULOS.zh.itens, 'pào mó'), 'pinyin separado').toContain('zh.lex.泡馍')
    expect(acharItens('zh', CURRICULOS.zh.itens, 'pàomó'), 'pinyin com tom').toContain('zh.lex.泡馍')
    const l = licoesDe(CURRICULOS.zh).find(x => x.id === 'zh.licao.jogo-xian-00')!
    expect(l.itens).toContain('zh.lex.泡馍')
    for (const t of ['o pão partido no caldo é muito gostoso', 'quero um pão com caldo', 'a tigela grande está na mesa', 'o pão está quente'])
      expect(acharItens('zh', CURRICULOS.zh.itens, t).filter(id => id.startsWith('zh.lex.')), t).toEqual([])
  })
  it('#823: zh.can.pedir-comida inclui 来一碗… (lái yì wǎn…) e casa pedido com classificador de tigela', () => {
    const it = itemCurriculo('zh.can.pedir-comida')
    expect(it?.formas).toEqual(expect.arrayContaining(['我要…', '来一个…', '来一碗…', '服务员']))
    expect(it?.romanizacao).toEqual(expect.arrayContaining(['wǒ yào…', 'lái yí gè…', 'lái yì wǎn…', 'fúwùyuán']))
    for (const t of ['来一碗泡馍', '我要一碗泡馍', 'lai yi wan paomo', 'lái yì wǎn'])
      expect(acharItens('zh', CURRICULOS.zh.itens, t), t).toContain('zh.can.pedir-comida')
  })
})
