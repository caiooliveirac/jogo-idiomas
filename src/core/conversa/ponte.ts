// Liga a conversa livre ao jogo que já existe (sem DOM): vocabulário e revisão espaçada (vocab.ts),
// evidência e elo (recordEvidence), dinheiro e itens (rpg.ts). Nada de SRS paralelo.
import type { ItemCurriculo } from '../curriculo.ts'
import { recordEvidence, type Game } from '../game.ts'
import { applyReward } from '../rpg.ts'
import { dueWords, review, saveWord } from '../vocab.ts'
import type { Evidencia, ItemCadernoAula, ResultadoTurno } from './tipos.ts'
import { langDe } from './livro.ts'

/** Formas que a revisão espaçada pede hoje neste idioma (para o morador reusar, se couber). */
export function revisarHoje(g: Game, lang: string, agora: number, teto = 3): string[] {
  return dueWords(g.state.vocab, { lang, now: agora, limit: teto }).map(e => e.termo)
}

/**
 * Cada evidência vira o que o jogo já entende: visto = encontro no vocabulário; assistida = reconhecimento
 * assistido (não avança o intervalo); autônoma = recuperação (avança o intervalo) + evidência para o elo.
 */
export function aplicarEvidencias(g: Game, evs: readonly Evidencia[], itens: readonly ItemCurriculo[], agora: number) {
  const s = g.state
  for (const e of evs) {
    // Palavra do vocabulário praticada no Caderno (`v:<chave>`): mesma fila de revisão, sem item de currículo.
    if (e.item.startsWith('v:') && e.iniciativa === 'jogador') {
      const chave = e.item.slice(2)
      if (s.vocab.entries[chave] && e.modo !== 'exposicao') review(s.vocab, chave, e.modo === 'autonoma' ? 'recuperou' : 'reconheceu-assistido', { now: agora })
      continue
    }
    const it = itens.find(i => i.id === e.item)
    if (!it || !it.formas?.length || it.tipo === 'can') continue
    const lang = langDe(e)
    const entrada = saveWord(s.vocab, { lang, termo: it.formas[0], pt: it.pt ?? it.titulo, contexto: `conversa com ${e.npc}: ${e.trecho.slice(0, 80)}`, fonte: 'dialogo', now: agora, saved: false, heard: e.iniciativa === 'npc' })
    if (e.modo === 'assistida' || (e.modo === 'exposicao' && e.nivel === 'entendido')) review(s.vocab, entrada.key, 'reconheceu-assistido', { now: agora })
    if (e.modo === 'autonoma') {
      review(s.vocab, entrada.key, 'recuperou', { now: agora })
      recordEvidence(g, {
        // Modalidade real: digitar na conversa é escrita; só conta como fala quando o aparelho de fato ouviu.
        challengeId: `conversa:${e.item}`, lang, skill: e.canal === 'fala' ? 'fala' : 'escrita', ok: true, firstTry: true, assists: ['nenhuma'], t: agora,
        modalidade: e.canal === 'fala' ? 'fala-livre' : 'escrita-curta', producaoPropria: true, detalhe: `${e.nivel === 'reutilizado' ? 'Reutilizou' : 'Recuperou'} ${it.formas[0]} conversando com ${e.npc}.`,
      }, { alvo: `vocab:${entrada.key}`, cena: `conversa:${e.npc}`, frase: e.trecho, palavras: [entrada.key] })
    }
  }
  s.memoryRevision++
}

/**
 * Erros também entram na revisão espaçada do jogo: a forma natural vira palavra salva com "errou" (volta logo);
 * quando ele acerta sozinho depois, "recuperou" (o intervalo cresce). É o mesmo vocab.ts, nada paralelo.
 */
export function aplicarErros(g: Game, r: ResultadoTurno, agora: number) {
  const s = g.state
  for (const e of r.erros?.novos ?? []) {
    const v = saveWord(s.vocab, { lang: e.lang, termo: e.natural.orig, pt: e.natural.pt, contexto: `você disse "${e.disse[0] ?? ''}" · ${e.porque}`.slice(0, 160), fonte: 'dialogo', now: agora, saved: true, heard: false })
    review(s.vocab, v.key, 'errou', { now: agora })
  }
  for (const e of r.erros?.acertou ?? []) {
    const v = saveWord(s.vocab, { lang: e.lang, termo: e.natural.orig, pt: e.natural.pt, contexto: `acertou sozinho conversando`, fonte: 'dialogo', now: agora, saved: true, heard: false })
    review(s.vocab, v.key, 'recuperou', { now: agora })
  }
  s.memoryRevision++
}

/** Prática do Caderno que não saiu: a forma volta logo na revisão espaçada (o mesmo "errou" dos moradores). */
export function aplicarErroDePratica(g: Game, o: { lang: string; termo: string; pt: string; item: string }, agora: number) {
  const s = g.state
  const chave = o.item.startsWith('v:') ? o.item.slice(2) : saveWord(s.vocab, { lang: o.lang, termo: o.termo, pt: o.pt, contexto: 'prática do Caderno: ainda não saiu', fonte: 'desafio', now: agora, saved: true, heard: false }).key
  if (s.vocab.entries[chave]) review(s.vocab, chave, 'errou', { now: agora })
  s.memoryRevision++
}

/** Venda validada pelo motor: paga e entrega o item (com eventos de RPG para a interface). */
export function aplicarVenda(g: Game, r: ResultadoTurno, npcNome: string) {
  if (!r.venda) return false
  const s = g.state
  // Uma resposta repetida pode ser a primeira que chegou ao aparelho. O recibo local,
  // e não o marcador do servidor, diz se o bolso já foi alterado.
  if (s.hero.vendasConversa?.includes(r.turno) || s.hero.money < r.venda.preco) return false
  s.hero.vendasConversa = [...(s.hero.vendasConversa ?? []), r.turno].slice(-256)
  const ev = applyReward(s.hero, { money: -r.venda.preco, item: r.venda.item, provenance: { city: g.city.id, npc: npcNome, story: `Comprado de ${npcNome} pedindo na conversa.` } }, g.rpg)
  for (const e of ev) s.events.push({ ...e, t: s.t })
  s.memoryRevision++
  return true
}

/**
 * Recapitulação da cena-aula (fase 5): salva 3–6 itens no Caderno e na revisão espaçada (`vocab.ts`),
 * sem criar SRS paralelo. Aceita objetos `ItemCadernoAula` ou strings simples.
 */
export function aplicarRecapitulacaoAula(
  g: Game,
  itens: readonly (ItemCadernoAula | string)[],
  opts: { lang: string; npc: string; pautaId?: string; agora: number },
): number {
  const s = g.state
  let salvos = 0
  for (const bruto of itens) {
    const orig = (typeof bruto === 'string' ? bruto : bruto.orig ?? '').trim()
    if (!orig) continue
    const pt = typeof bruto === 'string' ? '' : (bruto.pt ?? '').trim()
    const nota = typeof bruto === 'string' ? '' : (bruto.nota ?? '').trim()
    const prefixo = opts.pautaId ? `aula (${opts.pautaId}) com ${opts.npc}` : `aula com ${opts.npc}`
    const contexto = (nota ? `${prefixo}: ${nota}` : prefixo).slice(0, 160)
    saveWord(s.vocab, {
      lang: opts.lang,
      termo: orig,
      pt: pt || orig,
      contexto,
      fonte: 'dialogo',
      now: opts.agora,
      saved: true,
      heard: true,
    })
    salvos++
  }
  if (salvos > 0) s.memoryRevision++
  return salvos
}
