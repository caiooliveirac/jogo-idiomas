// Dados locais (#657): inventário das chaves oficiais (e livros por idioma), hidratação a partir do espelho
// nativo do app Apple e espelho via webkit.messageHandlers.jogoDadosLocais — sem navegador.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  CHAVES_DADOS_LOCAIS, CHAVE_MARCA_LOCAL, descarregarEspelho, ehChaveDadoLocal, espelharDadosLocais, gravarDadoLocal, gravarPreferenciasLocais, hidratarDadosLocais,
  lerPreferenciasLocais, montarSnapshot, observarPreferenciasLocais, ponteNativa, armazenamentoDaSessao, valorValido, type SnapshotDadosLocais,
} from './dados-locais.ts'
import { memoryStorage } from './memoria.ts'
import { lerAmbienteApp } from './app-ambiente.ts'
import { SAVE_VERSION } from '../core/pedagogia.ts'

function armazenamento(inicial: Record<string, string> = {}) {
  const m = new Map(Object.entries(inicial))
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) } }
}
const memoria = (visitas: number, extra: Record<string, unknown> = {}) => JSON.stringify({ v: 3, visitas, lenaAmiga: false, lex: {}, profile: {}, vocab: {}, interesses: [], progresso: {}, ...extra })
const snap = (chaves: Record<string, string>, atualizadoEm = 2_000): SnapshotDadosLocais => ({ v: 1, atualizadoEm, chaves })
const ponte = () => { const msgs: SnapshotDadosLocais[] = []; return { msgs, postMessage: (s: SnapshotDadosLocais) => { msgs.push(s) } } }

afterEach(() => { vi.useRealTimers() })

describe('dados locais: inventário', () => {
  it('as chaves fixas oficiais são imutáveis e livros por idioma são reconhecidos', () => {
    expect([...CHAVES_DADOS_LOCAIS]).toEqual([
      'freiburg-memoria-v1', 'jogo-idiomas:conversa', 'jogo-idiomas:camadas', 'jogo-idiomas:carimbosVistos',
      'jogo-idiomas:estiloAndar', 'jogo-idiomas:conversa-continua', 'jogo-idiomas:fila', 'jogo-idiomas:conta',
      'jogo-idiomas:tamanhoLetra',
      'jogo-idiomas:ajudas', 'jogo-idiomas:fila-ajudas', 'jogo-idiomas:voz-teste',
    ])
    expect(Object.isFrozen(CHAVES_DADOS_LOCAIS)).toBe(true)
    expect(ehChaveDadoLocal('jogo-idiomas:livro:de')).toBe(true)
    expect(ehChaveDadoLocal('jogo-idiomas:livro:arz')).toBe(true)
    expect(ehChaveDadoLocal('jogo-idiomas:livro:DE')).toBe(false)
    expect(ehChaveDadoLocal('jogo-idiomas:livro:../x')).toBe(false)
  })

  it('nenhuma chave de localStorage fora do catálogo no código de src/ (fora testes)', () => {
    const arquivos = ['ui/memoria.ts', 'ui/conta.ts', 'ui/conversa-livre.ts', 'ui/painel.ts', 'ui/acoes-heroi.ts']
    for (const a of arquivos) {
      const s = readFileSync(join(__dirname, '..', a), 'utf8')
      const chaves = [...s.matchAll(/const (?:KEY|VISTO|ESTILO|CHAVE_\w+) = '([^']+)'/g)].map(x => x[1])
      expect(chaves.length, a).toBeGreaterThan(0)
      for (const k of chaves) expect(CHAVES_DADOS_LOCAIS as readonly string[], `${a}: ${k}`).toContain(k)
      expect(s, a).not.toMatch(/localStorage\.setItem|st\.setItem|storage\(\)\.setItem/)
    }
  })
})

describe('dados locais: hidratação na abertura', () => {
  it('1ª abertura após atualização (WebKit limpou o localStorage): restaura todas as chaves válidas e livros', () => {
    const st = armazenamento()
    const chaves = {
      'freiburg-memoria-v1': memoria(4), 'jogo-idiomas:conversa': JSON.stringify({ v: 1, conversas: [], registro: {}, relacoes: {}, turnos: {} }),
      'jogo-idiomas:camadas': JSON.stringify({ orig: true, rom: false, pt: true }),
      'jogo-idiomas:carimbosVistos': JSON.stringify({ freiburg: 3 }), 'jogo-idiomas:estiloAndar': '2',
      'jogo-idiomas:conversa-continua': '1',
      'jogo-idiomas:tamanhoLetra': 'grande',
      'jogo-idiomas:fila': JSON.stringify([{ item: 'de.lex.Brezel' }]),
      'jogo-idiomas:conta': JSON.stringify({ id: '', sincronizadoEm: 0, legadoEnviado: false, partidaSuja: true, vocab: '' }),
      'jogo-idiomas:ajudas': JSON.stringify({ v: 1, eventos: [{ id: 'ev-1', funcao: 'ideias' }], turnosElegiveis: [{ turno: 't-1' }], vistos: ['ev-1'] }),
      'jogo-idiomas:fila-ajudas': JSON.stringify({ eventos: [{ id: 'ev-1' }], turnosElegiveis: [] }),
      'jogo-idiomas:voz-teste': JSON.stringify({ perfil: 'alto-falante', pausa: 1500 }),
      'jogo-idiomas:livro:de': JSON.stringify({ v: 1, lang: 'de', itens: {}, dias: {}, episodios: [], vistos: [], hab: {}, evidencias: 0, tentativas: 0 }),
    }
    const r = hidratarDadosLocais(st, snap(chaves))
    expect(r.restauradas.sort()).toEqual([...Object.keys(chaves)].sort())
    for (const [k, v] of Object.entries(chaves)) expect(st.m.get(k)).toBe(v)
    expect(Number(st.m.get(CHAVE_MARCA_LOCAL))).toBe(2_000)
  })

  it('não sobrescreve save local mais novo nem com mais progresso', () => {
    const st = armazenamento({ 'freiburg-memoria-v1': memoria(9), 'jogo-idiomas:estiloAndar': '1', [CHAVE_MARCA_LOCAL]: '5000' })
    const r = hidratarDadosLocais(st, snap({ 'freiburg-memoria-v1': memoria(2), 'jogo-idiomas:estiloAndar': '3' }, 4_000))
    expect(r.restauradas).toEqual([])
    expect(st.m.get('freiburg-memoria-v1')).toBe(memoria(9))
    expect(st.m.get('jogo-idiomas:estiloAndar')).toBe('1')
    // Mesmo com snapshot mais recente, o save principal com menos progresso não troca o local.
    const r2 = hidratarDadosLocais(st, snap({ 'freiburg-memoria-v1': memoria(2), 'jogo-idiomas:estiloAndar': '3' }, 9_000))
    expect(st.m.get('freiburg-memoria-v1')).toBe(memoria(9))
    expect(r2.restauradas).toEqual(['jogo-idiomas:estiloAndar'])
  })

  it('snapshot nativo mais novo e mais completo recupera o que o localStorage perdeu', () => {
    const st = armazenamento({ 'freiburg-memoria-v1': memoria(1), [CHAVE_MARCA_LOCAL]: '1000' })
    hidratarDadosLocais(st, snap({ 'freiburg-memoria-v1': memoria(6) }, 3_000))
    expect(st.m.get('freiburg-memoria-v1')).toBe(memoria(6))
  })

  it('nunca escreve vazio, inválido, chave desconhecida nem snapshot de outra versão', () => {
    const st = armazenamento({ 'freiburg-memoria-v1': memoria(3) })
    hidratarDadosLocais(st, snap({ 'freiburg-memoria-v1': '{}', 'jogo-idiomas:conversa': 'não é json', 'jogo-idiomas:estiloAndar': '', 'outra:chave': 'x' }, 9e12))
    expect(st.m.get('freiburg-memoria-v1')).toBe(memoria(3))
    expect(st.m.has('jogo-idiomas:conversa')).toBe(false)
    expect(st.m.has('outra:chave')).toBe(false)
    for (const lixo of [null, undefined, 'x', { v: 2, chaves: { 'jogo-idiomas:estiloAndar': '1' } }, { v: 1 }]) {
      expect(hidratarDadosLocais(st, lixo).restauradas).toEqual([])
    }
    // localStorage indisponível não derruba a abertura.
    expect(hidratarDadosLocais({ getItem: () => { throw new Error('negado') }, setItem: () => { throw new Error('negado') } }, snap({ 'jogo-idiomas:estiloAndar': '1' })).restauradas).toEqual([])
  })

  it('freiburg-memoria-v1 legado (v1/v2) atravessa o espelho intacto e migra para o save atual na leitura', () => {
    const legado = JSON.stringify({ v: 2, visitas: 5, lenaAmiga: true, lex: { 'die Brezel': { heard: 2, understood: 1, said: 0, last: 1 } }, profile: {}, interesses: [] })
    const st = armazenamento()
    hidratarDadosLocais(st, snap({ 'freiburg-memoria-v1': legado }))
    expect(st.m.get('freiburg-memoria-v1')).toBe(legado)
    const mem = memoryStorage(false, () => st).load()
    expect(mem.v).toBe(SAVE_VERSION)
    expect(mem.visitas).toBe(5)
    expect(mem.lenaAmiga).toBe(true)
    // Salvar grava a versão atual e marca a hora local.
    memoryStorage(false, () => st).save(mem)
    expect(JSON.parse(st.m.get('freiburg-memoria-v1')!).v).toBe(SAVE_VERSION)
    expect(Number(st.m.get(CHAVE_MARCA_LOCAL))).toBeGreaterThan(0)
  })
})

describe('dados locais: espelho nativo', () => {
  it('posta o snapshot completo das chaves presentes para webkit.messageHandlers.jogoDadosLocais', () => {
    const p = ponte()
    const alvo = { webkit: { messageHandlers: { jogoDadosLocais: p } } }
    expect(ponteNativa(alvo)).toBe(p)
    const st = armazenamento({ 'freiburg-memoria-v1': memoria(2), 'jogo-idiomas:estiloAndar': '1', 'outra': 'x', [CHAVE_MARCA_LOCAL]: '1' })
    expect(espelharDadosLocais(st, ponteNativa(alvo))).toBe(true)
    expect(p.msgs).toHaveLength(1)
    expect(p.msgs[0].v).toBe(1)
    expect(p.msgs[0].atualizadoEm).toBeGreaterThan(0)
    expect(p.msgs[0].chaves).toEqual({ 'freiburg-memoria-v1': memoria(2), 'jogo-idiomas:estiloAndar': '1' })
  })

  it('web sem ponte (ou ponte que lança): falha em silêncio', () => {
    expect(ponteNativa({})).toBeNull()
    expect(ponteNativa(globalThis)).toBeNull()
    const st = armazenamento({ 'jogo-idiomas:estiloAndar': '1' })
    expect(espelharDadosLocais(st, null)).toBe(false)
    expect(espelharDadosLocais(st)).toBe(false)
    expect(espelharDadosLocais(st, { postMessage: () => { throw new Error('ponte caiu') } })).toBe(false)
    expect(gravarDadoLocal(st, 'jogo-idiomas:estiloAndar', '2')).toBe(true)
    expect(st.m.get('jogo-idiomas:estiloAndar')).toBe('2')
    expect(gravarDadoLocal({ getItem: () => null, setItem: () => { throw new Error('cheio') } }, 'jogo-idiomas:estiloAndar', '2')).toBe(false)
  })

  it('gravações seguidas viram um só envio; o flush manda na hora', () => {
    vi.useFakeTimers()
    const p = ponte()
    const st = armazenamento()
    gravarDadoLocal(st, 'jogo-idiomas:estiloAndar', '1', p)
    gravarDadoLocal(st, 'jogo-idiomas:camadas', JSON.stringify({ orig: true, rom: true, pt: true }), p)
    expect(p.msgs).toHaveLength(0)
    vi.advanceTimersByTime(1000)
    expect(p.msgs).toHaveLength(1)
    expect(Object.keys(p.msgs[0].chaves).sort()).toEqual(['jogo-idiomas:camadas', 'jogo-idiomas:estiloAndar'])
    gravarDadoLocal(st, 'jogo-idiomas:estiloAndar', '3', p)
    expect(descarregarEspelho(st, p)).toBe(true)
    expect(p.msgs).toHaveLength(2)
    vi.advanceTimersByTime(1000)
    expect(p.msgs).toHaveLength(2)
    expect(p.msgs[1].chaves['jogo-idiomas:estiloAndar']).toBe('3')
  })

  it('o snapshot montado volta pela hidratação idêntico (ida e volta, incluindo conta, fila e livro)', () => {
    const livroDe = JSON.stringify({ v: 1, lang: 'de', itens: {}, dias: {}, episodios: [], vistos: [], hab: {}, evidencias: 1, tentativas: 1 })
    const origem = armazenamento({
      'freiburg-memoria-v1': memoria(7),
      'jogo-idiomas:carimbosVistos': JSON.stringify({ kyoto: 2 }),
      'jogo-idiomas:conversa-continua': '1',
      'jogo-idiomas:tamanhoLetra': 'maior',
      'jogo-idiomas:fila': JSON.stringify([{ item: 'de.lex.Brezel' }]),
      'jogo-idiomas:conta': JSON.stringify({ id: '', sincronizadoEm: 0, legadoEnviado: false, partidaSuja: true, vocab: '' }),
      'jogo-idiomas:ajudas': JSON.stringify({ v: 1, eventos: [], turnosElegiveis: [], vistos: [] }),
      'jogo-idiomas:fila-ajudas': JSON.stringify({ eventos: [], turnosElegiveis: [] }),
      'jogo-idiomas:livro:de': livroDe,
    })
    const destino = armazenamento()
    hidratarDadosLocais(destino, JSON.parse(JSON.stringify(montarSnapshot(origem))))
    expect(destino.m.get('freiburg-memoria-v1')).toBe(memoria(7))
    expect(destino.m.get('jogo-idiomas:carimbosVistos')).toBe(JSON.stringify({ kyoto: 2 }))
    expect(destino.m.get('jogo-idiomas:conversa-continua')).toBe('1')
    expect(destino.m.get('jogo-idiomas:tamanhoLetra')).toBe('maior')
    expect(destino.m.get('jogo-idiomas:fila')).toBe(JSON.stringify([{ item: 'de.lex.Brezel' }]))
    expect(destino.m.get('jogo-idiomas:conta')).toBe(JSON.stringify({ id: '', sincronizadoEm: 0, legadoEnviado: false, partidaSuja: true, vocab: '' }))
    expect(destino.m.get('jogo-idiomas:ajudas')).toBe(JSON.stringify({ v: 1, eventos: [], turnosElegiveis: [], vistos: [] }))
    expect(destino.m.get('jogo-idiomas:fila-ajudas')).toBe(JSON.stringify({ eventos: [], turnosElegiveis: [] }))
    expect(destino.m.get('jogo-idiomas:livro:de')).toBe(livroDe)
  })
})

describe('ambiente do app', () => {
  it('web: sem __JOGO_APP__', () => {
    expect(lerAmbienteApp({})).toEqual({ nativo: false, plataforma: 'web', perfil: null, apiBase: '/jogo/api' })
    expect(lerAmbienteApp(globalThis).plataforma).toBe('web')
    expect(lerAmbienteApp({ __JOGO_APP__: { plataforma: 'android' } }).nativo).toBe(false)
  })
  it('macOS e iPhone: perfil, versão e apiBase injetados', () => {
    expect(lerAmbienteApp({ __JOGO_APP__: { plataforma: 'macos', perfil: 'desktop', versao: '1.0', bundleId: 'b.id', esquema: 'jogo-idiomas' } }))
      .toEqual({ nativo: true, plataforma: 'macos', perfil: 'desktop', apiBase: '/jogo/api', versao: '1.0', bundleId: 'b.id' })
    const ios = lerAmbienteApp({ __JOGO_APP__: { plataforma: 'ios', perfil: 'x', apiBase: 'https://exemplo.test/jogo/api/', dadosLocaisCaminho: '/AS/dados.json' } })
    expect(ios.perfil).toBe('leve')
    expect(ios.apiBase).toBe('https://exemplo.test/jogo/api')
    expect(ios.dadosLocaisCaminho).toBe('/AS/dados.json')
  })
})

describe('regressões da auditoria Apple #685', () => {
  it('snapshot enviado depois não fabrica uma marca mais nova que a gravação', () => {
    const st = armazenamento({ 'jogo-idiomas:estiloAndar': '2', [CHAVE_MARCA_LOCAL]: '1000' })
    const atraso = montarSnapshot(st)
    expect(atraso.atualizadoEm).toBe(1000)
    const novo = armazenamento({ 'jogo-idiomas:estiloAndar': '3', [CHAVE_MARCA_LOCAL]: '2000' })
    hidratarDadosLocais(novo, atraso)
    expect(novo.getItem('jogo-idiomas:estiloAndar')).toBe('3')
  })
  it('hidrata a marca mesmo quando os valores já são idênticos (relógio voltou ou marca foi perdida)', () => {
    vi.useFakeTimers()
    vi.setSystemTime(1000)
    const st = armazenamento({ 'jogo-idiomas:estiloAndar': '2' })
    const res = hidratarDadosLocais(st, snap({ 'jogo-idiomas:estiloAndar': '2' }, 3000))
    expect(res.restauradas).toEqual([])
    gravarDadoLocal(st, 'jogo-idiomas:estiloAndar', '3')
    expect(montarSnapshot(st).atualizadoEm).toBe(3001)
  })
  it('timestamp inválido ou valores JSON sem estrutura não entram no espelho', () => {
    const st = armazenamento({ 'freiburg-memoria-v1': memoria(5) })
    for (const atualizadoEm of [NaN, Infinity, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, '2000']) {
      expect(hidratarDadosLocais(st, { ...snap({ 'freiburg-memoria-v1': memoria(9) }), atualizadoEm }).restauradas).toEqual([])
    }
    const ruins = {
      'freiburg-memoria-v1': '{"v":3,"visitas":5,"vocab":[]}',
      'jogo-idiomas:conversa': '{"v":1,"conversas":{}}',
      'jogo-idiomas:camadas': '{"orig":"true","rom":false,"pt":true}',
      'jogo-idiomas:carimbosVistos': '{"freiburg":-1}',
      'jogo-idiomas:estiloAndar': '1e99',
      'jogo-idiomas:conversa-continua': '2',
      'jogo-idiomas:tamanhoLetra': 'gigante',
      'jogo-idiomas:fila': '{"nao":"array"}',
      'jogo-idiomas:conta': '{"id":123}',
      'jogo-idiomas:ajudas': '{"v":2,"eventos":[],"turnosElegiveis":[]}',
      'jogo-idiomas:fila-ajudas': '{"eventos":"nao","turnosElegiveis":[]}',
      'jogo-idiomas:livro:de': '{"v":1,"lang":"fr","itens":{},"dias":{},"episodios":[],"vistos":[],"hab":{},"evidencias":0,"tentativas":0}',
    }
    for (const [k, v] of Object.entries(ruins)) expect(valorValido(k, v)).toBe(false)
    expect(montarSnapshot(armazenamento(ruins)).chaves).toEqual({})
    expect(gravarDadoLocal(st, 'freiburg-memoria-v1', ruins['freiburg-memoria-v1'])).toBe(false)
    expect(st.getItem('freiburg-memoria-v1')).toBe(memoria(5))
  })
  it('save ilegível existente não é sobrescrito com estado vazio', () => {
    const st = armazenamento({ 'freiburg-memoria-v1': '{incompleto' })
    const mem = memoryStorage(false, () => st)
    mem.save(mem.load())
    expect(st.getItem('freiburg-memoria-v1')).toBe('{incompleto')
  })
  it('falha ao gravar valor não avança a marca', () => {
    const st = armazenamento({ [CHAVE_MARCA_LOCAL]: '42' })
    const bloqueado = { ...st, setItem: (k: string, v: string) => {
      if (k === 'jogo-idiomas:estiloAndar') throw new Error('cheio')
      st.setItem(k, v)
    } }
    expect(gravarDadoLocal(bloqueado, 'jogo-idiomas:estiloAndar', '2')).toBe(false)
    expect(st.getItem(CHAVE_MARCA_LOCAL)).toBe('42')
  })
  it('bot não toca nas preferências nem nos dados do jogador; os donos usam a fronteira', () => {
    for (const v of ['padrao', 'grande', 'maior']) expect(valorValido('jogo-idiomas:tamanhoLetra', v)).toBe(true)
    for (const v of ['', 'pequeno', '1.12', null, 1]) expect(valorValido('jogo-idiomas:tamanhoLetra', v)).toBe(false)
    const real = vi.fn(() => armazenamento({ 'jogo-idiomas:estiloAndar': '3' }))
    expect(armazenamentoDaSessao(true, real)).toBeNull()
    expect(real).not.toHaveBeenCalled()
    expect(armazenamentoDaSessao(false, real)?.getItem('jogo-idiomas:estiloAndar')).toBe('3')
    const ler = (a: string) => readFileSync(join(__dirname, '..', a), 'utf8')
    expect(ler('ui/acoes-heroi.ts')).toContain('armazenamentoDaSessao(bot, () => localStorage)')
    expect(ler('ui/painel.ts')).toContain('armazenamentoDaSessao(o.bot, () => localStorage)')
    expect(ler('main.ts')).toContain('acoesHeroi(view, keys, () => !!ref.current && !overlayOpen(), bot)')
    expect(ler('main.ts')).toContain('const conta = bot ? null : criarConta(')
    expect(ler('main.ts')).toContain('Object.keys(fichas).length && conta ? criarConversaLivre')
  })

  it('jogo-idiomas:conta aceita formato legado e campos novos opcionais de sincronia; rejeita tipos inválidos', () => {
    const legado = JSON.stringify({ id: 'c1', sincronizadoEm: 1000, legadoEnviado: true, partidaSuja: false, vocab: '0:0:0' })
    const novo = JSON.stringify({
      id: 'c1', sincronizadoEm: 2000, legadoEnviado: true, partidaSuja: false, vocab: '1:10:2',
      aparelhos: 2, ultimoAparelho: 'Chrome Mac', identidadeAtiva: true,
      saveAssinatura: 'abcd1234:80', saveSujo: false, saveAtualizadoEm: 1999,
    })
    const novoNulo = JSON.stringify({
      id: 'c1', sincronizadoEm: 2000, legadoEnviado: true, partidaSuja: false, vocab: '1:10:2',
      aparelhos: 1, ultimoAparelho: null, identidadeAtiva: false,
    })
    expect(valorValido('jogo-idiomas:conta', legado)).toBe(true)
    expect(valorValido('jogo-idiomas:conta', novo)).toBe(true)
    expect(valorValido('jogo-idiomas:conta', novoNulo)).toBe(true)
    for (const invalido of [
      { id: 'c1', sincronizadoEm: 0, legadoEnviado: false, partidaSuja: false, vocab: '', aparelhos: -1 },
      { id: 'c1', sincronizadoEm: 0, legadoEnviado: false, partidaSuja: false, vocab: '', aparelhos: '2' },
      { id: 'c1', sincronizadoEm: 0, legadoEnviado: false, partidaSuja: false, vocab: '', ultimoAparelho: 42 },
      { id: 'c1', sincronizadoEm: 0, legadoEnviado: false, partidaSuja: false, vocab: '', identidadeAtiva: 'sim' },
      { id: 'c1', sincronizadoEm: 0, legadoEnviado: false, partidaSuja: false, vocab: '', saveAssinatura: 123 },
      { id: 'c1', sincronizadoEm: 0, legadoEnviado: false, partidaSuja: false, vocab: '', saveSujo: 'nao' },
      { id: 'c1', sincronizadoEm: 0, legadoEnviado: false, partidaSuja: false, vocab: '', saveAtualizadoEm: -10 },
    ]) {
      expect(valorValido('jogo-idiomas:conta', JSON.stringify(invalido))).toBe(false)
    }
  })

  it('lerPreferenciasLocais, gravarPreferenciasLocais e observarPreferenciasLocais sincronizam preferências válidas', () => {
    const st = armazenamento()
    const eventos: string[] = []
    const parar = observarPreferenciasLocais(k => eventos.push(k))
    try {
      expect(lerPreferenciasLocais(st)).toEqual({})
      expect(gravarPreferenciasLocais(st, {
        camadas: { orig: true, rom: false, pt: true },
        estiloAndar: 2,
        conversaContinua: true,
        carimbosVistos: { freiburg: 3, kyoto: 1 },
      }, null)).toBe(true)
      expect(eventos.sort()).toEqual([
        'jogo-idiomas:camadas',
        'jogo-idiomas:carimbosVistos',
        'jogo-idiomas:conversa-continua',
        'jogo-idiomas:estiloAndar',
      ])
      expect(lerPreferenciasLocais(st)).toEqual({
        camadas: { orig: true, rom: false, pt: true },
        estiloAndar: 2,
        conversaContinua: true,
        carimbosVistos: { freiburg: 3, kyoto: 1 },
      })
      // Gravar os mesmos valores não dispara novas gravações nem eventos.
      eventos.length = 0
      expect(gravarPreferenciasLocais(st, lerPreferenciasLocais(st), null)).toBe(false)
      expect(eventos).toEqual([])
      // Gravar chave fora de preferências não dispara observador de preferências.
      gravarDadoLocal(st, 'freiburg-memoria-v1', memoria(2), null)
      expect(eventos).toEqual([])
    } finally {
      parar()
    }
  })
})
