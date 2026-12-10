// #524 (revisão adversarial da #519): Lǎo Zhōu e Hé Jiě na conversa livre de Xi'an.
// Achados corrigidos, cada um com regressão determinística (sem navegador, sem API paga):
// 1) Pinyin com tom contraditório casava homófono: "wǒ xiǎng dǎ gǔ" (打鼓, tocar tambor — o assunto do fio meitian)
//    dava evidência de zh.lex.大鼓 (dàgǔ) e cumpria alvo de zh-a1-08; "wǒ yào diǎn cài" (要点菜) dava zh.lex.药店 e
//    zh.can.comprar-remedio. No modo local, o Lǎo Zhōu ensinava 大鼓 e a Hé Jiě 药店 para essas frases.
// 2) Nome composto em português: "o que é a torre do tambor?" diante do Lǎo Zhōu ensinava 大鼓 (pelo "tambor");
//    o 鼓楼 é a torre em que ele está. Nome composto citado inteiro vence a palavra solta.
// Além disso, cobre o que a #519 não cobria: sílabas do pinyin separado, objetos com número de tom/separado/sem tom,
// importância 1 nos boatos, percurso com o pinyin do próprio item (com marcas e com números) e escopo intocado.
import { describe, expect, it } from 'vitest'
import { FICHAS } from '../../content/conversa/index.ts'
import { FICHAS_XIAN as F, PERCURSO_ZH, UNIDADES_ZH } from '../../content/conversa/xian.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { pinyinCompativel, temTomPinyin } from './escrita.ts'
import { respostaLocal } from './local.ts'
import { acharItens, aplicarMemoria, memoriaVazia, registroVazio, unidadeAtual } from './motor.ts'
import { sistemaEstavel } from './prompt.ts'
import type { PedidoTurno, RespostaNpc } from './tipos.ts'
import { montarContexto, partidaVazia, relacao } from './turno.ts'

const ITENS = curriculoDe('zh')!.itens
const local = (npc: string, entrada: string, turno = 0) => respostaLocal({ ficha: F[npc], memoria: memoriaVazia(), entrada, turno, sugestoes: [], itens: ITENS })
const lex = (h: string) => ITENS.find(i => i.id === `zh.lex.${h}`)!
const NOVOS = ['laozhou', 'hejie'] as const
const ANTIGOS = ['laoma', 'xiaoyun', 'laobai', 'yangayi'] as const

/** "yàodiàn" → "yao4dian4" (sílaba por sílaba, a partir do pinyin separado do item). */
const MARCA_NUM: Record<string, [string, number]> = Object.fromEntries(
  [['ā', 'a', 1], ['á', 'a', 2], ['ǎ', 'a', 3], ['à', 'a', 4], ['ē', 'e', 1], ['é', 'e', 2], ['ě', 'e', 3], ['è', 'e', 4], ['ī', 'i', 1], ['í', 'i', 2], ['ǐ', 'i', 3], ['ì', 'i', 4],
    ['ō', 'o', 1], ['ó', 'o', 2], ['ǒ', 'o', 3], ['ò', 'o', 4], ['ū', 'u', 1], ['ú', 'u', 2], ['ǔ', 'u', 3], ['ù', 'u', 4]].map(([m, v, n]) => [m as string, [v as string, n as number]]))
const comNumeros = (separado: string) => separado.split(' ').map(s => {
  const c = [...s].find(x => MARCA_NUM[x])
  return c ? s.replace(c, MARCA_NUM[c][0]) + MARCA_NUM[c][1] : s
}).join(' ')
const semTom = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')

describe('#524 achado 1: pinyin com tom contraditório não casa homófono', () => {
  it('打鼓 (dǎ gǔ) não é 大鼓 (dàgǔ); 要点 (yào diǎn) não é 药店 (yàodiàn) — com marca ou número de tom', () => {
    for (const t of ['wǒ xiǎng dǎ gǔ', 'Wǒ xiǎng měitiān dǎ gǔ!', 'wo3 xiang3 da3 gu3', 'liù diǎn dǎ gǔ', 'da3gu3'])
      expect(acharItens('zh', ITENS, t), t).not.toContain('zh.lex.大鼓')
    for (const t of ['wǒ yào diǎn cài', 'wo3 yao4 dian3 cai4', 'yào diǎn'])
      expect(acharItens('zh', ITENS, t), t).not.toEqual(expect.arrayContaining(['zh.lex.药店']))
    for (const t of ['wǒ yào diǎn cài', 'wo3 yao4 dian3 cai4']) expect(acharItens('zh', ITENS, t), t).not.toContain('zh.can.comprar-remedio')
  })
  it('o tom certo, o tom omitido e o pinyin sem tom continuam casando (homófono sem tom é limite aceito)', () => {
    for (const t of ['dà gǔ', 'dàgǔ', 'da4 gu3', 'da4gu3', 'da gu', 'dagu', 'dà gu']) expect(acharItens('zh', ITENS, t), t).toContain('zh.lex.大鼓')
    for (const t of ['yào diàn', 'yao4dian4', 'yaodian', 'yao dian']) expect(acharItens('zh', ITENS, t), t).toContain('zh.lex.药店')
  })
  it('sandhi de 一 e 不 vale qualquer tom; tom neutro do item aceita o tom de citação', () => {
    for (const t of ['yì tiān sān cì', 'yī tiān sān cì', 'yi1 tian1 san1 ci4', 'yi4 tian1 san1 ci4']) expect(acharItens('zh', ITENS, t), t).toContain('zh.can.comprar-remedio')
    for (const t of ['bú yào là de', 'bù yào là de', 'bu4 yao4 la4 de']) expect(acharItens('zh', ITENS, t), t).toContain('zh.can.dizer-restricao-alimentar')
    for (const t of ['nǎr bù shūfu', 'nar3 bu4 shu1 fu5', 'nǎr bù shūfú']) expect(acharItens('zh', ITENS, t), t).toContain('zh.can.explicar-sintomas')
    expect(pinyinCompativel('xiè xiè', 'xièxie')).toBe(true)
    expect(temTomPinyin('da gu')).toBe(false)
    expect(temTomPinyin('da4 gu3')).toBe(true)
    expect(temTomPinyin('dǎ gǔ')).toBe(true)
  })
  it('todo alvo das 11 unidades casa no pinyin do próprio item: com marcas, com números, sem tom, junto e separado', () => {
    for (const u of UNIDADES_ZH) for (const a of u.alvos) {
      const it = ITENS.find(i => i.id === a)!
      const roms = (it.romanizacao ?? []).filter(r => !/[〜~…]/.test(r))
      expect(roms.length, `${a} tem romanização inteira`).toBeGreaterThan(0)
      const r = roms[roms.length - 1]
      for (const t of [r, comNumeros(r), semTom(r), semTom(r).replace(/ /g, '')]) expect(acharItens('zh', ITENS, t), `${u.id} ${a}: ${t}`).toContain(a)
      for (const f of (it.formas ?? []).filter(x => !/[〜~…]/.test(x))) expect(acharItens('zh', ITENS, f), `${u.id} ${a}: ${f}`).toContain(a)
    }
  })
  it('unidadeAtual vai de zh-a1-01 a null com o pinyin dos itens com número de tom (não pula nem trava)', () => {
    const reg = registroVazio()
    for (const u of UNIDADES_ZH) {
      expect(unidadeAtual(PERCURSO_ZH, reg, 'A1')?.id, `foco antes de ${u.id}`).toBe(u.id)
      for (const a of u.alvos) {
        const it = ITENS.find(i => i.id === a)!
        const r = (it.romanizacao ?? []).filter(x => !/[〜~…]/.test(x)).at(-1)!
        for (const id of acharItens('zh', ITENS, comNumeros(r)))
          reg.evidencias.push({ item: id, nivel: 'recuperado', iniciativa: 'jogador', apoios: [], t: 1, onde: 'conversa:x', npc: u.npc, modo: 'autonoma', trecho: r, conversa: '' })
      }
    }
    expect(unidadeAtual(PERCURSO_ZH, reg, 'A1')).toBeNull()
  })
  it('modo local: o Lǎo Zhōu não ensina 大鼓 para 打鼓 com tom; a Hé Jiě não ensina 药店 para 要点 com tom', () => {
    for (const turno of [0, 1, 2, 3]) {
      for (const t of ['wǒ xiǎng dǎ gǔ', 'wo3 xiang3 da3 gu3']) expect(local('laozhou', t, turno).assunto, t).not.toBe('tambor grande')
      for (const t of ['wǒ yào diǎn cài', 'wo3 yao4 dian3 cai4']) expect(local('hejie', t, turno).assunto, t).not.toBe('farmácia')
      expect(local('laozhou', 'dà gǔ shì shénme?', turno).assunto).toBe('tambor grande')
      expect(local('hejie', 'yào diàn', turno).assunto).toBe('farmácia')
    }
  })
})

describe('#524 achado 2: nome composto em português inteiro vence a palavra solta', () => {
  it('"torre do tambor" diante do Lǎo Zhōu ensina 鼓楼 (não 大鼓 pelo "tambor"); "torre do sino" ensina 钟楼', () => {
    for (const turno of [0, 1, 2, 3]) {
      const r = local('laozhou', 'o que é a torre do tambor?', turno)
      expect(r.fala[0]).toEqual({ orig: '这是鼓楼。', rom: `Zhè shì ${lex('鼓楼').romanizacao![0]}.`, pt: 'Isto é Torre do Tambor.' })
      expect(r.acao).toBe('nenhuma')
      expect(local('laozhou', 'como se diz Torre do Sino?', turno).fala[0].orig).toBe('这是钟楼。')
      expect(local('laozhou', 'o que é tambor?', turno).fala[0].orig).toBe('这是大鼓。')
      // a Xiǎo Yún (objeto 鼓楼) segue igual; a Hé Jiě também acha o 鼓楼 pelo nome inteiro
      expect(local('xiaoyun', 'o que é a torre do tambor?', turno).fala[0].orig).toBe('这是鼓楼。')
      expect(local('hejie', 'como se diz torre do tambor?', turno).fala[0].orig).toBe('这是鼓楼。')
      // "água quente" e "remédio para resfriado" inteiros continuam no objeto da Hé Jiě
      expect(local('hejie', 'o que é água quente?', turno).fala[0].orig).toBe('这是热水。')
      expect(local('hejie', 'como se diz remédio para resfriado?', turno).fala[0].orig).toBe('这是感冒药。')
    }
  })
})

describe('#524: bateria dos 2 novos moradores (modo local, prompt, boatos, escopo)', () => {
  it('os 8 objetos: hanzi, pinyin junto/separado, com marca/número/sem tom e português, turnos 0..3, sem sequestro', () => {
    for (const id of NOVOS) for (const o of F[id].objetos) {
      const sep = lex(o.orig).romanizacao![1]
      const formas = [`${o.orig}是什么？`, `这个${o.orig}`, o.rom, sep, comNumeros(sep), comNumeros(sep).replace(/ /g, ''), semTom(sep), semTom(o.rom), `${semTom(sep)} shi shenme`, `o que é ${o.pt}?`, `como se diz ${o.pt}?`]
      for (const turno of [0, 1, 2, 3]) for (const t of formas) {
        const r = local(id, t, turno)
        expect(r.assunto, `${id} t${turno}: ${t}`).toBe(o.pt)
        expect(r.fala[0].orig).toBe(`这是${o.orig}。`)
        expect(r.acao).toBe('nenhuma')
      }
    }
  })
  it('zh.lex: a 2ª romanização tem exatamente 1 sílaba por hanzi, e a 1ª é a 2ª sem espaços', () => {
    const todos = ITENS.filter(i => i.id.startsWith('zh.lex.'))
    expect(todos).toHaveLength(21)
    for (const i of todos) {
      const h = i.id.slice('zh.lex.'.length)
      expect(i.romanizacao![1].split(' '), i.id).toHaveLength([...h].length)
      expect(i.romanizacao![1].replace(/ /g, ''), i.id).toBe(i.romanizacao![0])
    }
  })
  it('falas: só hanzi simplificado (sem kana, árabe, tradicional comum) e pontuação final espelhada entre orig e rom', () => {
    const TRAD = /[們這個麼來會說請謝見點兒熱藥體溫計鐘樓圍頭喫飯後塊錢藥幾氣風聽說樣]/u
    for (const id of NOVOS) {
      const f = F[id]
      const falas = Object.values(f.local).flat()
      for (const x of [...falas, ...f.objetos]) {
        expect(x.orig, `${id}: ${x.orig}`).not.toMatch(/[぀-ヿ؀-ۿ]/u)
        expect(x.orig, `${id}: ${x.orig}`).not.toMatch(TRAD)
      }
      for (const x of [...f.fatos, ...f.objetos.map(o => o.nota ?? '')]) expect(x, `${id}: ${x}`).not.toMatch(/[぀-ヿ؀-ۿ]/u)
      const fim = (s: string) => ({ '。': '.', '！': '!', '？': '?' } as Record<string, string>)[s.trim().slice(-1)] ?? s.trim().slice(-1)
      for (const x of falas) expect(x.rom.trim().slice(-1), `${id}: ${x.orig}`).toBe(fim(x.orig))
    }
  })
  it('sistemaEstavel dos 2: estável, longo, mandarim, sem japonês/árabe/ienes/dados dinâmicos e sem "Vende:"', () => {
    for (const id of NOVOS) {
      const s = sistemaEstavel(F[id])
      expect(sistemaEstavel(F[id])).toBe(s)
      expect(s.length, id).toBeGreaterThan(2500)
      expect(s).toMatch(/mandarim/i)
      expect(s, id).not.toMatch(/[぀-ヿ؀-ۿ]|円|ienes?\b|\bVende:/u)
      expect(s, id).not.toMatch(/\b20\d\d-\d\d-\d\d|\d{2}h\d{2}/)
    }
  })
  it('boatos: importância 1 e lembrança privada não viajam em nenhum sentido; nada vaza para/de os 4 antigos', () => {
    const p = partidaVazia()
    const dez = Date.UTC(2026, 11, 7, 10)
    const as12 = dez + 2 * 3_600_000
    const resp = (texto: string, importancia: 1 | 2 | 3, privada = false): RespostaNpc => ({ fala: [], sentido: '', entendeu: true, reformulacao: [], correcao: [], ensino: [], sugestoes: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: '', acao: 'nenhuma', item: '', lembrar: [{ tipo: 'contou', texto, importancia, privada, quem: '', corrige: '' }] })
    const ped = (npc: string, hora: number, tJogo: number): PedidoTurno => ({ turno: `t524-${npc}-${hora}-${tJogo}`, cidade: 'xian', npc, entrada: '你好', nivel: 'A1', hora, tJogo, dinheiro: 0, missao: '', revisar: [], camadas: { rom: true, pt: true }, sugestoesMostradas: [] })
    const deps = { fichas: F, percurso: PERCURSO_ZH, itens: ITENS, agora: 1_800_000_000_000, modelo: async () => null }
    const ouviu = (npc: string, hora: number, tJogo: number) => montarContexto(p, F[npc], ped(npc, hora, tJogo), deps).lembrancas.filter(l => l.tipo === 'ouviu').map(l => l.texto)
    aplicarMemoria(relacao(p, 'xian', 'laozhou'), resp('o jogador gosta de chá', 1), { t: 1, tJogo: dez })
    aplicarMemoria(relacao(p, 'xian', 'laozhou'), resp('o jogador acorda às sete', 3), { t: 2, tJogo: dez })
    aplicarMemoria(relacao(p, 'xian', 'hejie'), resp('o jogador tem febre', 1), { t: 3, tJogo: dez })
    aplicarMemoria(relacao(p, 'xian', 'hejie'), resp('o jogador está triste', 3, true), { t: 4, tJogo: dez })
    aplicarMemoria(relacao(p, 'xian', 'hejie'), resp('o jogador tem dor de cabeça', 2), { t: 5, tJogo: dez })
    aplicarMemoria(relacao(p, 'xian', 'laoma'), resp('o jogador come paomo', 3), { t: 6, tJogo: dez })
    expect(ouviu('hejie', 12, as12)).toEqual(['o jogador acorda às sete'])
    expect(ouviu('laozhou', 12, as12)).toEqual(['o jogador tem dor de cabeça'])
    expect(ouviu('hejie', 10.5, dez + 1_800_000)).toEqual([])
    expect(ouviu('laozhou', 10.5, dez + 1_800_000)).toEqual([])
    for (const id of ANTIGOS) expect(ouviu(id, 20, dez + 10 * 3_600_000), id).not.toEqual(expect.arrayContaining(['o jogador acorda às sete', 'o jogador tem dor de cabeça']))
  })
  it('escopo: todas as 10 fichas autorais em Xi\'an (#868) e 11 unidades zh preservadas', () => {
    expect(Object.keys(FICHAS.xian).sort()).toEqual(['aqiang', 'fangli', 'hejie', 'laobai', 'laoma', 'laozhou', 'liushifu', 'sujing', 'xiaoyun', 'yangayi'])
    expect(UNIDADES_ZH.map(u => u.id)).toEqual(Array.from({ length: 11 }, (_, k) => `zh-a1-${String(k + 1).padStart(2, '0')}`))
  })
})
