// Fala adiantada (#1050): o morador aparece assim que o modelo fecha o array "fala", antes do resto do JSON.
import { describe, expect, it } from 'vitest'
import { falaDoJsonParcial } from './modelo.ts'
import { lerCorpoTurno } from '../src/ui/conversa-livre.ts'
import { temperoDoTurno } from '../src/core/conversa/prompt.ts'

describe('falaDoJsonParcial', () => {
  const completo = '{"analise":"ele quer comida [ok]","fala":[{"orig":"Try the stew! \\"Really\\" [good]","rom":"","pt":"Prove o ensopado!"},{"orig":"Do you like fish?","rom":"","pt":"Gosta de peixe?"}],"sentido":"'
  it('cada balão entra quando o objeto dele fecha, ignorando colchetes, chaves e aspas dentro do texto', () => {
    const fim1 = completo.indexOf('},{') + 1
    for (let i = 0; i < fim1; i++) expect(falaDoJsonParcial(completo.slice(0, i))).toBeNull()
    expect(falaDoJsonParcial(completo.slice(0, fim1))).toEqual([{ orig: 'Try the stew! "Really" [good]', rom: '', pt: 'Prove o ensopado!' }])
    expect(falaDoJsonParcial(completo.slice(0, completo.indexOf('],"sentido"')))?.length).toBe(2)
    const f = falaDoJsonParcial(completo)
    expect(f).toEqual([
      { orig: 'Try the stew! "Really" [good]', rom: '', pt: 'Prove o ensopado!' },
      { orig: 'Do you like fish?', rom: '', pt: 'Gosta de peixe?' },
    ])
  })
  it('array vazio ou sem fala: null', () => {
    expect(falaDoJsonParcial('{"analise":"x","fala":[],"s')).toBeNull()
    expect(falaDoJsonParcial('{"analise":"x"')).toBeNull()
  })
})

describe('lerCorpoTurno', () => {
  const resultado = { turno: 't1', resposta: { fala: [] }, metricas: { origem: 'api' } }
  it('em linhas: entrega a parcial e devolve o resultado final', async () => {
    const um = [{ orig: 'Hi!', rom: '', pt: 'Oi!' }]
    const dois = [...um, { orig: 'Rain?', rom: '', pt: 'Chuva?' }]
    const corpo = `${JSON.stringify({ parcial: { fala: um } })}\n${JSON.stringify({ parcial: { fala: dois } })}\n${JSON.stringify({ ok: true, resultado })}\n`
    const r = new Response(corpo, { headers: { 'content-type': 'application/x-ndjson' } })
    const vistas: unknown[] = []
    const b = await lerCorpoTurno(r, f => vistas.push(f))
    expect(vistas).toEqual([um, dois])
    expect(b?.resultado).toEqual(resultado)
  })
  it('em linhas com erro no fim: null (o aparelho cai no caminho de falha)', async () => {
    const corpo = `${JSON.stringify({ parcial: { fala: [{ orig: 'Hi!', rom: '', pt: 'Oi!' }] } })}\n${JSON.stringify({ erro: 'serviço indisponível', status: 500 })}\n`
    expect(await lerCorpoTurno(new Response(corpo, { headers: { 'content-type': 'application/x-ndjson' } }))).toBeNull()
  })
  it('JSON único continua valendo', async () => {
    const b = await lerCorpoTurno(new Response(JSON.stringify({ ok: true, resultado }), { headers: { 'content-type': 'application/json' } }))
    expect(b?.resultado).toEqual(resultado)
  })
})

describe('temperoDoTurno', () => {
  it('é estável para o mesmo turno e varia ao longo da conversa', () => {
    expect(temperoDoTurno('eoin', 'hi', 2)).toBe(temperoDoTurno('eoin', 'hi', 2))
    const vistos = new Set(Array.from({ length: 40 }, (_, n) => temperoDoTurno('eoin', 'hi', n)))
    expect(vistos.size).toBeGreaterThan(4)
    expect(vistos.has('')).toBe(true)
  })
})

describe('POST /conversa/turno com x-jogo-parcial', () => {
  it('manda a fala numa primeira linha e o resultado completo na última', async () => {
    const { subir } = await import('./teste-api.ts')
    const fala = [{ orig: 'Grand. Try the stew.', rom: '', pt: 'Ótimo. Prove o ensopado.' }]
    const modelo: import('./modelo.ts').ModeloComSinal = async (_c, opts) => {
      opts?.aoFala?.(fala)
      await new Promise(r => setTimeout(r, 20))
      return {
        r: {
          fala, sentido: 'pediu dica', entendeu: true, reformulacao: [], ensino: [], correcao: [], sugestoes: [], lembrar: [],
          mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: 'comida', acao: 'nenhuma', item: '',
        },
        m: { modelo: 'teste', latenciaMs: 1, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' },
      }
    }
    const ap = (await subir(modelo))()
    await ap('POST', '/conta', {})
    const corpo = { turno: 't-parcial-01', cidade: 'dublin', npc: 'eoin', entrada: 'What should I eat?', nivel: 'A1', hora: 19, tJogo: 0, dinheiro: 500, revisar: [] }
    const r = await ap.raw('POST', '/conversa/turno', {
      headers: { 'content-type': 'application/json', 'x-jogo-parcial': '1' }, body: JSON.stringify(corpo),
    })
    expect(r.headers.get('content-type')).toMatch(/ndjson/)
    const vistas: unknown[] = []
    const b = await lerCorpoTurno(r, f => vistas.push(f))
    expect(vistas).toEqual([fala])
    expect(b?.resultado?.resposta.fala[0].orig).toBe('Grand. Try the stew.')
    expect(b?.resultado?.metricas.origem).toBe('api')
  })
})

describe('jaEnsinadoNaCidade (#1052)', () => {
  it('lista o que o aparte já mostrou na cidade, do mais recente, sem repetir e sem turnos locais', async () => {
    const { jaEnsinadoNaCidade, partidaVazia } = await import('../src/core/conversa/turno.ts')
    const p = partidaVazia()
    const turno = (t: number, cidade: string, origem: string, ensino: string[]) => ({
      t, cidade, resultado: { metricas: { origem }, resposta: { ensino: ensino.map(orig => ({ orig, rom: '', pt: '', nota: '' })) } },
    })
    Object.assign(p.turnos, {
      a: turno(1, 'dublin', 'api', ['I lost my bag.', 'Sorry, where\'s X?']),
      b: turno(2, 'dublin', 'api', ['I lost my bag.', 'lashing']),
      c: turno(3, 'dublin', 'local', ['fala de reserva']),
      d: turno(4, 'kyoto', 'api', ['おいしいですね']),
    })
    expect(jaEnsinadoNaCidade(p as never, 'dublin')).toEqual(['I lost my bag.', 'lashing', 'Sorry, where\'s X?'])
  })
})
