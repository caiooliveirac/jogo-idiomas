// Servidor da conversa livre: conta por sessão, dois aparelhos, contas separadas, idempotência e queda da API. Cada cidade: server/<cidade>-api.test.ts.
import { describe, expect, it } from 'vitest'
import type { PautaAula } from '../src/core/conversa/tipos.ts'
import { lerPedido } from './app.ts'
import { MUNDO, subir } from './teste-api.ts'

const turno = (id: string, entrada: string, npc = 'haruto') => ({ turno: id, cidade: 'kyoto', npc, entrada, nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 500 })

describe('servidor da conversa livre', () => {
  it('sem sessão: 401; com conta: turno local quando a API cai', async () => {
    const ap = (await subir())()
    expect((await ap('POST', '/conversa/turno', turno('t-00000001', ''))).status).toBe(401)
    expect((await ap('POST', '/conta', { aparelho: 'mac' })).status).toBe(200)
    const r = await ap('POST', '/conversa/turno', turno('t-00000001', ''))
    expect(r.status).toBe(200)
    expect(r.corpo.resultado.metricas.origem).toBe('local')
    expect(r.corpo.resultado.resposta.fala[0].orig).toBeTruthy()
  })

  it('segundo aparelho vinculado por código vê a mesma relação; outra conta não', async () => {
    const novo = await subir()
    const mac = novo(), fone = novo(), outra = novo()
    await mac('POST', '/conta', { aparelho: 'mac' })
    await mac('POST', '/conversa/turno', turno('t-00000001', ''))
    await mac('POST', '/conversa/turno', turno('t-00000002', 'これは何ですか'))
    const { corpo: { codigo } } = await mac('POST', '/conta/codigo')
    expect(codigo).toMatch(/^[A-Z0-9]{6}$/)
    const v = await fone('POST', '/conta/vincular', { codigo, aparelho: 'celular' })
    expect(v.status).toBe(200)
    expect((await fone('POST', '/conta/vincular', { codigo })).status).toBe(404) // uso único
    const p = await fone('GET', '/conta/partida')
    expect(p.corpo.partida.relacoes['kyoto:haruto'].visitas).toBe(1)
    await outra('POST', '/conta', { aparelho: 'outro' })
    expect((await outra('GET', '/conta/partida')).corpo.partida.relacoes['kyoto:haruto']).toBeUndefined()
  })

  it('o mesmo turno salvo duas vezes vira um registro só', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    await ap('POST', '/conversa/turno', turno('t-00000001', ''))
    const a = await ap('POST', '/conversa/turno', turno('t-00000002', 'ありがとうございます'))
    const b = await ap('POST', '/conversa/turno', turno('t-00000002', 'ありがとうございます'))
    expect(b.corpo.resultado.repetido).toBe(true)
    expect(b.corpo.resultado.resposta).toEqual(a.corpo.resultado.resposta)
    const p = (await ap('GET', '/conta/partida')).corpo.partida
    expect(p.relacoes['kyoto:haruto'].turnos).toBe(2)
  })

  it('pedido inválido e morador sem ficha', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    expect((await ap('POST', '/conversa/turno', { turno: 'x' })).status).toBe(400)
    expect((await ap('POST', '/conversa/turno', turno('t-00000009', '', 'ninguem'))).status).toBe(404)
  })
})

describe('caderno pela API', () => {
  it('devolve itens com fonte e evidência da conta', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    await ap('POST', '/conversa/turno', turno('t-c0000001', ''))
    await ap('POST', '/conversa/turno', turno('t-c0000002', 'konnichiwa'))
    const r = await ap('GET', '/conta/caderno?lang=ja')
    expect(r.status).toBe(200)
    expect(r.corpo.caderno.itens.map((i: { id: string }) => i.id)).toContain('ja.lex.こんにちは')
    expect(r.corpo.conversas.length).toBe(1)
  })
})

describe('cena-aula pela API (#846/#912)', () => {
  it('lerPedido valida e repassa pautaId, beatAtual (slug seguro até 64 chars) e beatResolvido sem afetar pedidos comuns', () => {
    const comum = lerPedido({ turno: 't-00000010', cidade: 'kyoto', npc: 'haruto', entrada: 'こんにちは', nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 500 })
    expect(typeof comum).toBe('object')
    if (typeof comum === 'object') {
      expect('pautaId' in comum).toBe(false)
      expect('beatAtual' in comum).toBe(false)
      expect('beatResolvido' in comum).toBe(false)
    }

    const aula = lerPedido({
      turno: 't-00000011', cidade: 'dublin', npc: 'ciaran', entrada: 'Can I help?', nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 500,
      pautaId: 'dublin-mala-ciaran', beatAtual: 'ciaran_mala', beatResolvido: false,
    })
    expect(aula).toMatchObject({ pautaId: 'dublin-mala-ciaran', beatAtual: 'ciaran_mala', beatResolvido: false })

    // Rejeita/filtra slugs inseguros ou acima de 64 chars e tipos inválidos
    const sujo = lerPedido({
      turno: 't-00000012', cidade: 'dublin', npc: 'ciaran', entrada: 'hi', nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 500,
      pautaId: 'mala\ninjecao', beatAtual: 'a'.repeat(65), beatResolvido: 'true',
    })
    expect(typeof sujo).toBe('object')
    if (typeof sujo === 'object') {
      expect(sujo.pautaId).toBeUndefined()
      expect(sujo.beatAtual).toBeUndefined()
      expect(sujo.beatResolvido).toBeUndefined()
    }
  })

  it('POST /conversa/turno passa pautas do mundo para processarTurno e devolve resultado.aula quando pautaId está presente', async () => {
    const pautaMala: PautaAula = {
      id: 'dublin-mala-ciaran', npc: 'ciaran', node: 'ciaran_mala',
      beats: ['ciaran_mala', 'ciaran_etiqueta', 'ciaran_achados'],
      funcao: 'lidar com mala esquecida',
      itensCaderno: [{ orig: 'Can I help?', pt: 'Posso ajudar?' }],
    }
    const contextos: Array<{ pauta?: unknown; fase?: unknown }> = []
    const srv = await subir(async c => {
      contextos.push({ pauta: c.contexto.pauta, fase: c.contexto.fase })
      return {
        r: {
          fala: [{ orig: 'Welcome to Connolly! A green bag is on platform two.', rom: '', pt: 'Bem-vindo a Connolly! Uma mala verde está na plataforma dois.' }],
          sentido: 'ok', entendeu: true, reformulacao: [], correcao: [], ensino: [], sugestoes: [],
          lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: 'mala', acao: 'nenhuma', item: '',
        },
        m: { modelo: 'claude-teste', latenciaMs: 50, entrada: 100, saida: 40, cacheLeitura: 500, cacheEscrita: 0, custoUsd: 0.001, origem: 'api' },
      }
    }, { mundo: { ...MUNDO, pautas: { dublin: [pautaMala] } } })

    const ap = srv()
    await ap('POST', '/conta', {})
    // Sem pautaId: não devolve resultado.aula
    const comum = await ap('POST', '/conversa/turno', {
      turno: 't-a0000001', cidade: 'dublin', npc: 'ciaran', entrada: '', nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 500,
    })
    expect(comum.status).toBe(200)
    expect(comum.corpo.resultado.aula).toBeUndefined()
    expect(contextos[0].pauta).toBeUndefined()

    // Com pautaId: contexto recebe pauta e fase, e resposta traz resultado.aula
    const aula = await ap('POST', '/conversa/turno', {
      turno: 't-a0000002', cidade: 'dublin', npc: 'ciaran', entrada: '', nivel: 'A1', hora: 10, tJogo: 2, dinheiro: 500,
      pautaId: 'dublin-mala-ciaran', beatAtual: 'ciaran_mala', beatResolvido: false,
    })
    expect(aula.status).toBe(200)
    expect(contextos[1]).toEqual({ pauta: { id: 'dublin-mala-ciaran', funcao: 'lidar com mala esquecida', titulo: undefined }, fase: 1 })
    expect(aula.corpo.resultado.aula).toMatchObject({ pautaId: 'dublin-mala-ciaran', fase: 1, beatAtual: 'ciaran_mala', beatResolvido: false })
  })
})
