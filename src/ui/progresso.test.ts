// 📒 Meu progresso (sem navegador): com 5.000 entradas a busca alcança a coleção inteira e a tela só monta a
// página pedida; escrita japonesa e árabe (direita para a esquerda); campos prontos para o teclado do celular;
// a fila do aparelho sincroniza sem abrir morador e o estado dito é o estado real.
import { describe, expect, it } from 'vitest'
import { FICHAS } from '../content/conversa/index.ts'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { freiburg } from '../content/freiburg.ts'
import { chaveBusca, comoSabe, consultar, consultaVazia, linhasDeHabilidade, linhasDeObjetivos, linhasDeRevisao, linhasDoRepertorio, outrosJeitos, percursoDoIdioma, POR_PAGINA } from '../core/conversa/consulta.ts'
import { avaliarPratica, situacoesPara } from '../core/conversa/fontes.ts'
import { DIA_MS, livroVazio, type Indice } from '../core/conversa/livro.ts'
import { niveisPorItem, registrar, registroVazio } from '../core/conversa/motor.ts'
import type { Evidencia } from '../core/conversa/tipos.ts'
import { comOportunidade } from '../core/conversa/oportunidade-exemplo.ts'
import { criarConta } from './conta.ts'
import { AREAS, renderFicha, renderFiltros, renderIndice, renderLigarConta, renderLinhas, renderPaginacao, renderPratica, renderSincronia, type DadosFicha } from './progresso.ts'

const T0 = Date.UTC(2026, 11, 7, 12)
const OHNE = 'de.gram.preposicao-ohne-acusativo'
const PEDIR = 'de.can.pedir-comida-e-bebida'
const FICHAS_FB = comOportunidade(FICHAS.freiburg, 'nico')

/** Massa de escala (só para este teste): 5.000 palavras num idioma, com rótulo próprio. */
function indiceDeEscala(lang: string, rotulo: (n: number) => string): Indice {
  const ind: Indice = {}
  for (let n = 0; n < 5000; n++) ind[`v:${lang}:w${n}`] = { n: [1, n % 3 === 1 ? 1 : 0, n % 3 === 0 ? 1 : 0, 0], t0: T0 + n * 1000, t: T0 + n * 1000, f: rotulo(n), p: `palavra ${n}`, ...(n % 30 === 0 ? { i: 9 } : {}) }
  return ind
}

describe('coleção com 5.000 entradas', () => {
  const linhas = linhasDoRepertorio(indiceDeEscala('de', n => `Wort${String(n).padStart(4, '0')}`), CURRICULOS.de.itens, 'de')

  it('a busca alcança a coleção inteira e só a página pedida é montada', () => {
    expect(linhas).toHaveLength(5000)
    const tudo = consultar(linhas, consultaVazia(), 'de')
    expect(tudo).toMatchObject({ total: 5000, paginas: 250, pagina: 0 })
    expect(tudo.linhas).toHaveLength(POR_PAGINA)
    // o item do fim da coleção (o mais antigo) aparece pela busca, pelo rótulo ou pelo sentido
    expect(consultar(linhas, { ...consultaVazia(), q: 'wort0000' }, 'de').linhas.map(l => l.id)).toEqual(['v:de:w0'])
    expect(consultar(linhas, { ...consultaVazia(), q: 'PALAVRA 4999' }, 'de').linhas.map(l => l.rotulo)).toEqual(['Wort4999'])
    // e pela paginação: a última página traz os últimos, nunca mais que uma página
    const fim = consultar(linhas, { ...consultaVazia(), pagina: 249 }, 'de')
    expect(fim.linhas.at(-1)!.id).toBe('v:de:w0')
    expect(fim.linhas).toHaveLength(POR_PAGINA)
    const html = renderLinhas(fim.linhas, 'de')
    expect(html.match(/class="pg-linha/g)).toHaveLength(POR_PAGINA)
    expect(renderPaginacao(fim.total, fim.pagina, fim.paginas, fim.linhas.length)).toContain('Página 250 de 250 · 5000 itens')
    // filtros combinam com a busca: sozinho, com apoio, e "lembrei após 7+ dias" só com recuperação que venceu o intervalo
    expect(consultar(linhas, { ...consultaVazia(), grau: 'recuperacao' }, 'de').total).toBe(1667)
    expect(consultar(linhas, { ...consultaVazia(), grau: 'apoio', q: 'wort00' }, 'de').total).toBe(33)
    expect(consultar(linhas, { ...consultaVazia(), grau: 'lembrou' }, 'de').total).toBe(167)
    expect(consultar(linhas, { ...consultaVazia(), tipo: 'construcao' }, 'de').total).toBe(0)
  })

  it('a busca em 5.000 itens fica abaixo de um quadro de tela', () => {
    const t = performance.now()
    for (const q of ['w', 'wort', 'wort49', 'palavra 4999', 'xyz']) consultar(linhas, { ...consultaVazia(), q }, 'de')
    expect((performance.now() - t) / 5).toBeLessThan(16)
  })

  it('escrita japonesa: kana e kanji buscam como estão; romaji do currículo também acha', () => {
    // um item real do currículo japonês, com kanji ou kana na forma e romaji declarado
    const item = CURRICULOS.ja.itens.find(i => i.tipo === 'lex' && i.formas?.length && i.romanizacao?.length)!
    const ja = linhasDoRepertorio({ ...indiceDeEscala('ja', n => `ことば${n}`), [item.id]: { n: [1, 0, 1, 0], t0: 1, t: 2 } }, CURRICULOS.ja.itens, 'ja')
    expect(consultar(ja, { ...consultaVazia(), q: 'ことば4999' }, 'ja').linhas.map(l => l.rotulo)).toEqual(['ことば4999'])
    expect(consultar(ja, { ...consultaVazia(), q: item.formas![0] }, 'ja').linhas.map(l => l.id)).toContain(item.id)
    expect(consultar(ja, { ...consultaVazia(), q: item.romanizacao![0] }, 'ja').linhas.map(l => l.id)).toContain(item.id)
    expect(renderLinhas(consultar(ja, { ...consultaVazia(), q: item.formas![0] }, 'ja').linhas, 'ja')).toContain('<span class="pg-alvo" lang="ja">')
  })

  it('árabe: busca sem harakat, texto da direita para a esquerda isolado e campo que acompanha a escrita', () => {
    const ar = linhasDoRepertorio({ 'v:arz:1': { n: [1, 0, 0, 0], t0: 1, t: 1, f: 'السَّلامُ عَلَيْكُم', p: 'a paz esteja com vocês' }, 'v:arz:2': { n: [1, 0, 1, 0], t0: 1, t: 2, f: 'شُكْرًا', p: 'obrigado' } }, [], 'arz')
    expect(chaveBusca('السَّلامُ', 'arz')).toBe(chaveBusca('السلام', 'arz'))
    expect(consultar(ar, { ...consultaVazia(), q: 'السلام' }, 'arz').linhas.map(l => l.id)).toEqual(['v:arz:1'])
    expect(consultar(ar, { ...consultaVazia(), q: 'obrigado' }, 'arz').linhas.map(l => l.id)).toEqual(['v:arz:2'])
    const html = renderLinhas(ar, 'arz')
    expect(html).toContain('<span class="pg-alvo" lang="arz" dir="rtl">')
    // o sentido em português fica fora do trecho RTL
    expect(html).toMatch(/<small>obrigado<\/small>/)
    const filtros = renderFiltros('repertorio', consultaVazia(), 'arz')
    expect(filtros).toContain('dir="auto"')
    expect(filtros).toContain('enterkeyhint="search"')
  })
})

describe('telas do Caderno', () => {
  const reg = registroVazio()
  const ev = (item: string, extra: Partial<Evidencia>): Evidencia => ({ item, nivel: 'recuperado', modo: 'autonoma', iniciativa: 'jogador', apoios: [], t: T0, onde: 'conversa:nico:pedido', npc: 'nico', trecho: 'Ohne Milch, bitte', conversa: '', tentativa: 't-000001', canal: 'escrita', ...extra })
  registrar(reg, [ev(OHNE, {}), ev(PEDIR, { nivel: 'entendido', modo: 'assistida', apoios: ['eco'] })])
  const ind = reg.indice!.de

  it('índice: oito áreas navegáveis, cada uma com o que há dentro', () => {
    expect(AREAS.map(a => a.titulo)).toEqual(['Resumo', 'O que consigo fazer', 'Habilidades', 'Repertório', 'Revisões e dificuldades', 'Percurso do idioma', 'Histórico', 'Ajudas na conversa'])
    const html = renderIndice(Object.fromEntries(AREAS.map(a => [a.id, `x-${a.id}`])) as never, 'repertorio')
    expect(html.match(/class="pg-area alvo-toque"/g)).toHaveLength(8)
    expect(html).toContain('data-area="repertorio" data-k="area-repertorio" aria-current="true"')
    expect(html).toContain('data-area="ajudas" data-k="area-ajudas"')
  })

  it('"Pedir uma bebida" aparece como situação do Nico, feita sozinho pela expressão que saiu sem apoio', () => {
    const objs = linhasDeObjetivos(ind, CURRICULOS.de.itens, { lang: 'de', fichas: FICHAS_FB, city: freiburg })
    expect(objs[0]).toMatchObject({ chaveId: `op:nico:${PEDIR}`, rotulo: 'Pedir uma bebida', npc: 'nico', grau: 'recuperacao' })
    // o objetivo do currículo, por si, só tem o que a evidência dele prova (aqui: com apoio)
    expect(objs.find(o => o.chaveId === PEDIR)).toMatchObject({ grau: 'apoio' })
    expect(consultar(objs, { ...consultaVazia(), q: 'bebida nico' }, 'de').linhas[0].rotulo).toBe('Pedir uma bebida')
    expect(consultar(objs, { ...consultaVazia(), grau: 'nada' }, 'de').total).toBeGreaterThan(10)
  })

  it('ficha: "Como o jogo sabe?", "Onde encontrei isso?" e "De que outro jeito posso dizer?" levam a exemplos concretos', () => {
    const livro = livroVazio('de')
    const jeitos = outrosJeitos(PEDIR, CURRICULOS.de.itens, { lang: 'de', city: freiburg, fichas: FICHAS_FB, menos: ['Ohne Milch, bitte'] })
    expect(jeitos.map(j => j.orig)).toContain('Schwarz, bitte')
    expect(jeitos.map(j => j.orig)).not.toContain('Ohne Milch, bitte.')
    expect(jeitos.some(j => /cena com/.test(j.de))).toBe(true)
    const dados: DadosFicha = {
      id: OHNE, lang: 'de', agora: T0 + 2 * DIA_MS, item: CURRICULOS.de.itens.find(i => i.id === OHNE), rotulo: 'Ohne Milch', pt: 'sem leite', indice: ind,
      detalhe: { u: T0, marcos: { recuperacao: { t: T0, ev: 't-000001#0', trecho: 'Ohne Milch, bitte', onde: 'conversa:nico:pedido', npc: 'nico', canal: 'escrita', origem: 'conversa', apoios: [] } },
        exemplos: [{ ev: 't-000001#0', tentativa: 't-000001', t: T0, grau: 'recuperacao', canal: 'escrita', origem: 'conversa', npc: 'nico', onde: 'conversa:nico:pedido', trecho: 'Ich möchte Kaffee ohne Milch bitte', natural: 'Ich möchte einen Kaffee ohne Milch, bitte.', apoios: [] }] },
      exemplosDasExpressoes: [], expressoes: [], objetivos: [{ id: PEDIR, titulo: 'Pedir comida e bebida' }], jeitos, onde: ['Nico'], npcParaProcurar: { id: 'nico', nome: 'Nico' }, carregando: false, npc: id => (id === 'nico' ? 'Nico' : id),
    }
    void livro
    const html = renderFicha(dados)
    expect(html).toContain('Como o jogo sabe?')
    expect(html).toContain('Primeira vez sozinho: 07/12/2026 com Nico, por escrito na conversa livre, sem sugestão aberta e sem a forma na fala anterior.')
    expect(html).toContain('Onde encontrei isso?')
    // a minha frase ao lado da reformulação do morador
    expect(html).toContain('<small>Você escreveu</small><span class="pg-alvo" lang="de">Ich möchte Kaffee ohne Milch bitte</span>')
    expect(html).toContain('<small>Forma natural</small><span class="pg-alvo" lang="de">Ich möchte einen Kaffee ohne Milch, bitte.</span>')
    expect(html).toContain('com Nico · há 2 dias · por escrito · sem ajuda')
    expect(html).toContain('De que outro jeito posso dizer?')
    expect(html).toContain('Tentar em outra situação')
    expect(html).toContain('Procurar Nico na cidade')
    // "lembrou depois de sete dias" só com recuperação que venceu o intervalo: aqui ainda não
    expect(comoSabe(ind[OHNE], dados.detalhe, dados.npc).join(' ')).toContain('Lembrou depois de sete dias: ainda não dá para dizer')
    expect(comoSabe({ ...ind[OHNE], i: 9 }, null, dados.npc).join(' ')).toContain('Lembrou depois de sete dias: sim')
  })

  it('prática: cena real da cidade, campo pronto para o teclado do celular e ajuda dita como ajuda', () => {
    const alvo = CURRICULOS.de.itens.find(i => i.id === OHNE)!
    const sits = situacoesPara(alvo, { lang: 'de', city: freiburg, nivel: 'A1', fichas: FICHAS_FB, nomeIdioma: 'alemão' })
    const cena = sits.find(s => s.tipo === 'cena')!
    // a deixa é a pergunta que o morador sempre faz, não uma fala do dia
    expect(cena.deixa!.orig).toBe('Mit Milch oder ohne?')
    expect(cena.aceitas[0].orig).toMatch(/ohne/i)
    const base = { sit: cena, k: 0, total: sits.length, lang: 'de', nomeNpc: 'Nico', temAudio: true, rotuloAlvo: 'Ohne Milch', texto: '', procurar: { id: 'nico', nome: 'Nico' }, relacionada: null }
    const html = renderPratica({ ...base, revelada: false, resultado: null })
    expect(html).toContain('Mit Milch oder ohne?')
    expect(html).toContain('🔊 Ouvir')
    expect(html).toMatch(/<input name="r" type="text"[^>]*autocapitalize="off"[^>]*inputmode="text" enterkeyhint="send" lang="de" dir="auto"/)
    expect(html).toContain('Revelar a resposta')
    expect(renderPratica({ ...base, revelada: true, resultado: null })).toContain('Revelar e copiar ficam registrados como ajuda.')
    const r = avaliarPratica(reg, cena, { texto: 'Schwarz, bitte', canal: 'escrita', revelou: false, copiou: false, viuAlvoHaMs: null }, { lang: 'de', itens: CURRICULOS.de.itens, t: T0, tentativa: 'p-000001', origem: 'caderno' })
    const retorno = renderPratica({ ...base, revelada: false, resultado: r, texto: 'Schwarz, bitte' })
    expect(retorno).toContain('Resolveu com outras palavras')
    expect(retorno).toContain('continua como estava')
    for (const botao of ['Continuar praticando', 'Ver no histórico', 'Procurar Nico na cidade']) expect(retorno).toContain(botao)
    // árabe: o campo de resposta nasce da direita para a esquerda
    expect(renderPratica({ ...base, lang: 'arz', revelada: false, resultado: null })).toContain('lang="arz" dir="rtl"')
  })

  it('habilidades com poucas amostras dizem isso e apontam uma oportunidade que existe; revisões dizem o porquê', () => {
    const hab = linhasDeHabilidade(livroVazio('de').hab, { city: freiburg, fichas: FICHAS_FB })
    expect(hab.map(h => h.id)).toEqual(['leitura', 'escuta', 'fala', 'escrita', 'interacao'])
    expect(hab.every(h => h.faltam && h.oportunidade.length > 20)).toBe(true)
    expect(hab.find(h => h.id === 'interacao')!.oportunidade).toContain('Frau Hug')
    expect(hab.find(h => h.id === 'fala')!.como).toContain('Digitar não é falar')
    const rev = linhasDeRevisao({ ...ind, 'de.lex.Kaffee': { n: [0, 2, 0, 0], t0: T0, t: T0 }, 'de.lex.Milch': { n: [0, 0, 1, 0], t0: T0, t: T0 } }, CURRICULOS.de.itens, { lang: 'de', agora: T0 + 20 * DIA_MS, erros: [], vencidas: [] })
    expect(rev.find(r => r.item === 'de.lex.Kaffee')).toMatchObject({ motivo: 'apoio' })
    expect(rev.find(r => r.item === OHNE)!.porque).toBe('Você disse sozinho, mas não reencontra há 20 dias.')
    const per = percursoDoIdioma(CURRICULOS.de, niveisPorItem(reg, 'de'), freiburg)
    expect(per.fontes[0].obra.length).toBeGreaterThan(3)
    expect(per.licoes.some(l => l.cobertos > 0 && l.onde.length > 0)).toBe(true)
  })
})

describe('a conta no aparelho', () => {
  function aparelho(rede: { ligada: boolean }, pedidos: { rota: string; corpo: any }[]) {
    const mem = new Map<string, string>()
    const vistas = new Set<string>()
    const conta = criarConta({
      vocabLocal: () => ({ v: 1, entries: {} }), aoVocabDaConta: () => undefined, agora: () => T0,
      armazenamento: { getItem: k => mem.get(k) ?? null, setItem: (k, v) => { mem.set(k, v) } },
      fetch: (async (url: string, init?: RequestInit) => {
        if (!rede.ligada) throw new Error('sem rede')
        const rota = String(url).replace('/jogo/api', ''), corpo = init?.body ? JSON.parse(String(init.body)) : null
        pedidos.push({ rota, corpo })
        const novas = [...new Set<string>((corpo?.evidencias ?? []).map((e: Evidencia) => e.tentativa))].filter(t => !vistas.has(t))
        for (const t of novas) vistas.add(t)
        const resposta = rota === '/conta' ? { conta: 'c1', partida: null, vocab: null, aceitas: novas } : { conta: 'c1', ok: true, aceitas: novas, repetidas: [] }
        return { ok: true, status: 200, json: async () => resposta } as Response
      }) as typeof fetch,
    })
    return { conta, mem }
  }
  const pratica = (tentativa: string): Evidencia[] => [{ item: OHNE, nivel: 'recuperado', modo: 'autonoma', iniciativa: 'jogador', apoios: [], t: T0, onde: 'caderno:item', npc: 'caderno', trecho: 'Ohne Milch', conversa: '', tentativa, id: `${tentativa}#0`, origem: 'caderno', canal: 'escrita' }]

  it('prática sem rede fica "salva neste aparelho", depois "aguardando" e por fim "sincronizada", sem abrir morador', async () => {
    const rede = { ligada: false }, pedidos: { rota: string; corpo: any }[] = []
    const { conta, mem } = aparelho(rede, pedidos)
    conta.registrar(pratica('p-000001'))
    expect(conta.estado()).toBe('aparelho')
    expect(conta.pendentes()).toBe(1)
    expect(conta.partida().registro.indice!.de[OHNE].n).toEqual([0, 0, 1, 0]) // já aparece no Caderno
    expect(await conta.sincronizar()).toBe(false)
    expect(JSON.parse(mem.get('jogo-idiomas:fila')!)).toHaveLength(1) // sobrevive a fechar o jogo
    // volta a rede (ou o jogador reabre o jogo): a fila segue na ligação com a conta
    rede.ligada = true
    expect(await conta.sincronizar()).toBe(true)
    // a ligação é um pedido pequeno; a fila segue em fatias que cabem nos 64 KB do servidor
    expect(pedidos[0]).toMatchObject({ rota: '/conta', corpo: { aparelho: 'aparelho' } })
    expect(pedidos[0].corpo.evidencias).toBeUndefined()
    expect(pedidos[1]).toMatchObject({ rota: '/conta/progresso/evidencias', corpo: { evidencias: [{ tentativa: 'p-000001' }] } })
    expect(conta.estado()).toBe('sincronizado')
    expect(conta.pendentes()).toBe(0)
    // com conta e sem rede: "aguardando sincronização"; ao sincronizar, a mesma tentativa não vai duas vezes
    rede.ligada = false
    conta.registrar(pratica('p-000002'))
    expect(conta.estado()).toBe('aguardando')
    expect(renderSincronia(conta.estado(), conta.pendentes(), conta.sincronizadoEm(), T0)).toContain('1 tentativa(s) na fila deste aparelho')
    rede.ligada = true
    await conta.sincronizar()
    await conta.sincronizar()
    expect(pedidos.filter(p => p.rota === '/conta/progresso/evidencias').map(p => p.corpo.evidencias.map((e: Evidencia) => e.tentativa))).toEqual([['p-000001'], ['p-000002']])
    expect(conta.estado()).toBe('sincronizado')
    expect(renderSincronia('sincronizado', 0, T0, T0)).not.toContain('Sincronizar agora')
  })

  it('fila grande, memória dos moradores e vocabulário sobem em pedidos de menos de 64 KB (limite do servidor)', async () => {
    const rede = { ligada: false }, pedidos: { rota: string; corpo: any }[] = []
    const mem = new Map<string, string>()
    const entries = Object.fromEntries(Array.from({ length: 400 }, (_, k) => [`de:w${k}`, { key: `de:w${k}`, lang: 'de', termo: `Wort${k}`, pt: `palavra ${k}`, encontros: [{ t: T0, contexto: 'x'.repeat(120), fonte: 'dialogo' as const }], saved: true, heard: 1, understood: 0, said: 0, reconhecimentos: 1, recuperacoes: 0, erros: 0, intervaloDias: 1, ease: 2.5, due: T0, ultimo: T0 }]))
    const conta = criarConta({
      vocabLocal: () => ({ v: 1, entries }), aoVocabDaConta: () => undefined, agora: () => T0,
      armazenamento: { getItem: k => mem.get(k) ?? null, setItem: (k, v) => { mem.set(k, v) } },
      fetch: (async (url: string, init?: RequestInit) => {
        if (!rede.ligada) throw new Error('sem rede')
        const corpo = init?.body ? String(init.body) : ''
        pedidos.push({ rota: String(url).replace('/jogo/api', ''), corpo: new TextEncoder().encode(corpo).length })
        return { ok: true, status: 200, json: async () => ({ conta: 'c1', aceitas: [...new Set<string>((JSON.parse(corpo || '{}').evidencias ?? []).map((e: Evidencia) => e.tentativa!))], repetidas: [] }) } as Response
      }) as typeof fetch,
    })
    // 300 tentativas com frases longas em japonês (3 bytes por letra) + uma relação feita sem rede
    for (let k = 0; k < 300; k++) conta.registrar([{ ...pratica(`p-${String(k).padStart(6, '0')}`)[0], item: 'ja.lex.水', trecho: 'みずをください。'.repeat(12) }])
    conta.partida().relacoes['kyoto:haruto'] = { visitas: 3, ultimaVisita: T0, turnos: 9, apelido: '', lembrancas: Array.from({ length: 40 }, (_, k) => ({ id: `m${k}`, tipo: 'contou' as const, texto: `o jogador contou a história número ${k} com bastante detalhe`.repeat(2), importancia: 2 as const, privada: false, t: T0, tJogo: 1, mencionadaEm: 0 })), improvisos: [], assuntos: [], resumo: '', recentes: [], ultimasFalas: [], ultimoTurno: T0 }
    conta.partidaMudouSemRede()
    expect(conta.estado()).toBe('aparelho')
    rede.ligada = true
    expect(await conta.sincronizar()).toBe(true)
    expect(pedidos.length).toBeGreaterThan(5)
    expect(Math.max(...pedidos.map(p => p.corpo))).toBeLessThan(64 * 1024)
    expect(pedidos.filter(p => p.rota === '/conta/vocab').length).toBeGreaterThan(1)
    expect(pedidos.filter(p => p.rota === '/conta/progresso/evidencias').length).toBeGreaterThan(1)
    expect(conta.pendentes()).toBe(0)
    expect(conta.estado()).toBe('sincronizado')
  })

  it('reabrir o jogo recarrega a fila guardada e o livro deste aparelho', async () => {
    const rede = { ligada: false }, pedidos: { rota: string; corpo: any }[] = []
    const a = aparelho(rede, pedidos)
    a.conta.registrar(pratica('p-000009'))
    const mem = a.mem
    const outra = criarConta({
      vocabLocal: () => ({ v: 1, entries: {} }), aoVocabDaConta: () => undefined, agora: () => T0,
      armazenamento: { getItem: k => mem.get(k) ?? null, setItem: (k, v) => { mem.set(k, v) } }, fetch: (async () => { throw new Error('sem rede') }) as typeof fetch,
    })
    expect(outra.pendentes()).toBe(1)
    expect(outra.livro('de').episodios.map(e => e.id)).toEqual(['p-000009'])
    expect(outra.painel('de')).toMatchObject({ origem: 'aparelho', tentativas: 1 })
    expect(outra.painel('de').hab.escrita.sozinho).toBe(1)
  })

  it('renderSincronia mostra tempo relativo, aparelhos (plural e singular), origem do progresso e acesso automático', () => {
    const dois = renderSincronia('sincronizado', 0, T0 - 120_000, T0, {
      aparelhos: 2,
      ultimoAparelho: 'Chrome Mac',
      esteAparelho: 'Safari iPhone',
      origem: 'conta',
      identidadeAtiva: true,
    })
    expect(dois).toContain('sincronizado há 2 min · 2 aparelhos')
    expect(dois).toContain('progresso da conta · último: Chrome Mac')
    expect(dois).toContain('reconhecido pelo acesso')
    expect(dois).not.toContain('Sincronizar agora')

    const um = renderSincronia('sincronizado', 0, T0 - 30_000, T0, {
      aparelhos: 1,
      ultimoAparelho: 'Chrome Mac',
      esteAparelho: 'Chrome Mac',
      origem: 'conta',
      identidadeAtiva: false,
    })
    expect(um).toContain('sincronizado há 30 s · 1 aparelho')
    expect(um).not.toContain('1 aparelhos')
    expect(um).toContain('progresso da conta (deste aparelho)')
    expect(um).not.toContain('reconhecido pelo acesso')

    const local = renderSincronia('aparelho', 0, 0, T0, { origem: 'aparelho' })
    expect(local).toContain('salvo neste aparelho')
    expect(local).toContain('progresso deste aparelho')
    expect(local).toContain('Sincronizar agora')

    const aguardandoSave = renderSincronia('aguardando', 0, T0 - 60_000, T0, { aparelhos: 2, origem: 'aparelho', identidadeAtiva: true })
    expect(aguardandoSave).toContain('aguardando sincronização')
    expect(aguardandoSave).toContain('alterações deste aparelho aguardando envio')
    expect(aguardandoSave).toContain('2 aparelhos')
    expect(aguardandoSave).toContain('progresso deste aparelho')

    const ligarComAcesso = renderLigarConta(true)
    expect(ligarComAcesso).toContain('reconhecida automaticamente pelo seu acesso')
    expect(ligarComAcesso).toContain('código de 6 caracteres')
    expect(ligarComAcesso).toContain('data-acao="codigo"')
    expect(ligarComAcesso).toContain('data-form="vincular"')
    expect(renderLigarConta(false)).not.toContain('reconhecida automaticamente')
  })
})
