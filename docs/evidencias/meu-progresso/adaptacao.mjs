// Duas contas de teste na API: A pratica no Caderno (menu), B é nova. O que o Nico diz a cada uma na visita seguinte.
const BASE = process.argv[2] ?? 'http://127.0.0.1:4181/jogo/api'
function aparelho() {
  let cookie = ''
  return async (metodo, rota, corpo) => {
    const r = await fetch(BASE + rota, { method: metodo, headers: { 'content-type': 'application/json', cookie }, body: corpo ? JSON.stringify(corpo) : undefined })
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]
    return r.json()
  }
}
const OHNE = 'de.gram.preposicao-ohne-acusativo'
const turno = (id, entrada) => ({ turno: id, cidade: 'freiburg', npc: 'nico', entrada, nivel: 'A1', hora: 10, tJogo: Date.now(), dinheiro: 1000, missao: '', revisar: [], camadas: { rom: false, pt: true }, sugestoesMostradas: [] })
const rid = () => Math.random().toString(36).slice(2, 10)
const A = aparelho(), B = aparelho()
await A('POST', '/conta', { aparelho: 'teste-A' }); await B('POST', '/conta', { aparelho: 'teste-B' })
// Sessão 1 da conta A: prática no menu ("Diga em alemão: sem leite"), escrita sem ajuda
const tentativa = `p-demo-${rid()}`
const ev = { item: OHNE, tentativa, id: `${tentativa}#0`, t: Date.now(), iniciativa: 'jogador', modo: 'autonoma', nivel: 'recuperado', apoios: [], onde: `caderno:item:${OHNE}`, npc: 'caderno', trecho: 'Ohne Milch', conversa: '', origem: 'caderno', canal: 'escrita', acao: 'escreveu', resolveu: true }
const aceite = await A('POST', '/conta/progresso/evidencias', { evidencias: [ev] })
const item = await A('GET', `/conta/progresso/item?lang=de&id=${encodeURIComponent(OHNE)}`)
// Sessão 2: visita ao Nico
const a = await A('POST', '/conversa/turno', turno(`t-a-${rid()}`, ''))
const a2 = await A('POST', '/conversa/turno', turno(`t-a-${rid()}`, 'Wie bitte?'))
const a3 = await A('POST', '/conversa/turno', turno(`t-a-${rid()}`, 'Was ist das Fahrrad?'))
const b = await B('POST', '/conversa/turno', turno(`t-b-${rid()}`, ''))
const falas = r => r.resultado.resposta.fala.map(f => f.orig)
console.log(JSON.stringify({
  evidenciaDoMenu: { aceitas: aceite.aceitas, indice: item.indice, marco: item.detalhe.marcos.recuperacao },
  contaA_nico: { origem: a.resultado.metricas.origem, abre: falas(a), pedeParaRepetir: falas(a2), perguntaPelaBicicleta: falas(a3) },
  contaB_nova_nico: { origem: b.resultado.metricas.origem, abre: falas(b) },
}, null, 1))
