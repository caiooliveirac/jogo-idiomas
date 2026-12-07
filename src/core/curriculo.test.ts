import { describe, expect, it } from 'vitest'
import { CURRICULOS, itemCurriculo } from '../content/curriculo/index.ts'
import { world } from '../content/world.ts'
import { cobertura, normalizar, trechosDaCidade, validarCurriculo } from './curriculo.ts'

describe('currículo versionado', () => {
  for (const c of Object.values(CURRICULOS)) {
    it(`${c.lang}: ids, fontes e seções válidos`, () => expect(validarCurriculo(c)).toEqual([]))
    it(`${c.lang}: todo item de exame marca se a associação é nossa`, () => {
      for (const i of c.itens) for (const e of i.exames ?? []) expect(typeof e.interpretacao, i.id).toBe('boolean')
    })
  }
  it('ids prometidos à conversa livre existem', () => {
    for (const id of ['ja.can.cumprimentar', 'ja.can.apresentar-se', 'ja.can.falar-de-gostos', 'ja.can.pedir-comida', 'ja.can.perguntar-caminho',
      'ja.gram.desu', 'ja.gram.masu', 'ja.gram.ga-suki', 'ja.esc.hiragana', 'ja.esc.katakana', 'ja.hab.escuta-sem-legenda']) expect(itemCurriculo(id), id).toBeTruthy()
  })
  it('Kyoto: o lexicon inteiro está no currículo de japonês', () => {
    const kyoto = world.cities.kyoto!.content
    for (const w of kyoto.lexicon) expect(itemCurriculo(`ja.lex.${w.de}`), w.de).toBeTruthy()
  })
  it('cobertura acha em Kyoto o cumprimento dito pelo jogador', () => {
    const cob = cobertura(CURRICULOS.ja, trechosDaCidade(world.cities.kyoto!.content))
    const oi = cob.find(c => c.item === 'ja.can.cumprimentar')!
    expect(oi.onde.length).toBeGreaterThan(0)
    expect(oi.jogadorDiz).toBe(true)
  })
  it('alemão: normalização ignora maiúsculas/minúsculas e pontuação alemã', () => {
    expect(normalizar('Guten Tag!')).toBe(normalizar('guten tag'))
    expect(normalizar('„Danke schön!“')).toBe(normalizar('danke schön'))
    expect(normalizar('„Nein!“ — sagte Jonas.')).toBe('neinsagtejonas')
    const cob = cobertura(CURRICULOS.de, [
      { texto: 'guten tag! ich hätte gern eine brezel.', onde: 'teste/1', quem: 'jogador' },
      { texto: '„Was kostet eine Brezel?“', onde: 'teste/2', quem: 'npc' },
    ])
    expect(cob.find(c => c.item === 'de.can.cumprimentar')!.onde).toEqual(['teste/1'])
    expect(cob.find(c => c.item === 'de.can.pedir-comida-e-bebida')!.jogadorDiz).toBe(true)
    expect(cob.find(c => c.item === 'de.can.fazer-compras-de-alimentos')!.onde).toContain('teste/2')
  })
  it('cobertura acha em Freiburg cumprimento, pedido e preço ditos pelo jogador', () => {
    const cob = cobertura(CURRICULOS.de, trechosDaCidade(world.cities.freiburg!.content))
    for (const id of ['de.can.cumprimentar', 'de.can.pedir-comida-e-bebida', 'de.can.fazer-compras-de-alimentos', 'de.can.perguntar-e-dar-caminho']) {
      const hit = cob.find(c => c.item === id)!
      expect(hit.onde.length, id).toBeGreaterThan(0)
      expect(hit.jogadorDiz, id).toBe(true)
    }
  })
})

import { licoesDe, progressoLicoes } from './curriculo.ts'
describe('lições sobre o currículo', () => {
  it('japonês: 18 + 18 lições do Irodori na ordem, ids estáveis', () => {
    const ls = licoesDe(CURRICULOS.ja).filter(l => l.fonte.startsWith('irodori'))
    expect(ls.length).toBe(36)
    expect(ls[0].id).toBe('ja.licao.irodori-a1-01')
    expect(ls[4].itens).toContain('ja.can.falar-de-gostos')
    expect(ls[18].id).toBe('ja.licao.irodori-a2-1-01')
  })
  it('progresso: sem evidência a 1ª lição é a próxima; recuperar 80% a firma e a sugestão avança', () => {
    const c = CURRICULOS.ja
    expect(progressoLicoes(c, {}).proxima).toBe('ja.licao.irodori-a1-01')
    const l1 = licoesDe(c)[0]
    const niveis = Object.fromEntries(l1.itens.map(i => [i, 'recuperado' as const]))
    const p = progressoLicoes(c, niveis)
    expect(p.licoes[0].estado).toBe('firme')
    expect(p.proxima).toBe(licoesDe(c)[1].id)
  })
  it('alemão: 12 + 12 lições do Netzwerk neu na ordem, ids estáveis e progresso avança', () => {
    const ls = licoesDe(CURRICULOS.de).filter(l => l.fonte.startsWith('netzwerk-neu'))
    expect(ls.length).toBe(24)
    expect(ls[0].id).toBe('de.licao.netzwerk-neu-a1-01')
    expect(ls[0].itens).toContain('de.can.cumprimentar')
    expect(ls[3].itens).toContain('de.can.fazer-compras-de-alimentos')
    expect(ls[12].id).toBe('de.licao.netzwerk-neu-a2-01')
    expect(ls[23].id).toBe('de.licao.netzwerk-neu-a2-12')
    expect(progressoLicoes(CURRICULOS.de, {}).proxima).toBe('de.licao.netzwerk-neu-a1-01')
    const l1 = ls[0]
    const p = progressoLicoes(CURRICULOS.de, Object.fromEntries(l1.itens.map(i => [i, 'recuperado' as const])))
    expect(p.licoes[0].estado).toBe('firme')
    expect(p.proxima).toBe('de.licao.netzwerk-neu-a1-02')
  })
  it('todo idioma tem lições e nenhuma fica vazia', () => {
    for (const c of Object.values(CURRICULOS)) for (const l of licoesDe(c)) expect(l.itens.length, l.id).toBeGreaterThan(0)
  })
})

import { conferirNorte, servidoPor } from './curriculo.ts'
import { curriculoDe, NORTE_COBRADO } from '../content/curriculo/index.ts'
describe('norte: o conteúdo declara o currículo que segue', () => {
  for (const { content } of Object.values(world.cities)) {
    const cur = curriculoDe(content.lang)
    if (!cur || !NORTE_COBRADO.includes(content.id)) continue
    it(`${content.id}: toda cena declara itens reais do currículo e usa as formas deles`, () => expect(conferirNorte(content, cur)).toEqual([]))
  }
  it('Kyoto: Tanaka serve o pedido de bebida e o Haruto puxa conversa sobre trabalho', () => {
    const s = servidoPor(world.cities.kyoto!.content)
    expect(s.get('ja.can.aceitar-bebida')).toContain('kyoto/tanaka_oi')
    expect(s.get('ja.can.falar-do-trabalho')).toContain('kyoto/morador:haruto')
  })
  it('Freiburg: cenas e moradores servem compras, placas, profissões, tratamento du/Sie e prova de elo', () => {
    const s = servidoPor(world.cities.freiburg!.content)
    expect(s.get('de.can.fazer-compras-de-alimentos')).toEqual(expect.arrayContaining(['freiburg/hug_oi', 'freiburg/hug_tuete', 'freiburg/yilmaz_oi', 'freiburg/hug_prova', 'freiburg/morador:hug']))
    expect(s.get('de.can.falar-de-trabalho-e-profissao')).toEqual(expect.arrayContaining(['freiburg/joris_oi', 'freiburg/sommer_oi', 'freiburg/morador:joris']))
    expect(s.get('de.can.ler-avisos-e-placas-locais')).toEqual(expect.arrayContaining(['freiburg/kroko_schild', 'freiburg/lenz_oi', 'freiburg/morador:jonas']))
    expect(s.get('de.can.tratar-por-du-ou-sie')).toEqual(expect.arrayContaining(['freiburg/hug_du', 'freiburg/morador:hug']))
    expect(s.get('de.can.falar-do-tempo-e-clima')).toEqual(expect.arrayContaining(['freiburg/meier_dia', 'freiburg/seidel_qui', 'freiburg/morador:meier']))
    expect(s.get('de.can.falar-de-arte-e-imagens')).toEqual(expect.arrayContaining(['freiburg/jonas_mosaik', 'freiburg/mosaik_schluessel', 'freiburg/mosaik_buch', 'freiburg/mosaik_traube']))
  })
})
