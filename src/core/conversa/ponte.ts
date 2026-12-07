// Liga a conversa livre ao jogo que já existe (sem DOM): vocabulário e revisão espaçada (vocab.ts),
// evidência e elo (recordEvidence), dinheiro e itens (rpg.ts). Nada de SRS paralelo.
import type { ItemCurriculo } from '../curriculo.ts'
import { recordEvidence, type Game } from '../game.ts'
import { applyReward } from '../rpg.ts'
import { dueWords, review, saveWord } from '../vocab.ts'
import type { Evidencia, ResultadoTurno } from './tipos.ts'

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
    const it = itens.find(i => i.id === e.item)
    if (!it || !it.formas?.length || it.tipo === 'can') continue
    const lang = e.item.split('.')[0]
    const entrada = saveWord(s.vocab, { lang, termo: it.formas[0], pt: it.pt ?? it.titulo, contexto: `conversa com ${e.npc}: ${e.trecho.slice(0, 80)}`, fonte: 'dialogo', now: agora, saved: false, heard: e.iniciativa === 'npc' })
    if (e.modo === 'assistida' || (e.modo === 'exposicao' && e.nivel === 'entendido')) review(s.vocab, entrada.key, 'reconheceu-assistido', { now: agora })
    if (e.modo === 'autonoma') {
      review(s.vocab, entrada.key, 'recuperou', { now: agora })
      recordEvidence(g, {
        challengeId: `conversa:${e.item}`, lang, skill: 'fala', ok: true, firstTry: true, assists: ['nenhuma'], t: agora,
        modalidade: 'escrita-curta', producaoPropria: true, detalhe: `${e.nivel === 'reutilizado' ? 'Reutilizou' : 'Recuperou'} ${it.formas[0]} conversando com ${e.npc}.`,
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

/** Venda validada pelo motor: paga e entrega o item (com eventos de RPG para a interface). */
export function aplicarVenda(g: Game, r: ResultadoTurno, npcNome: string) {
  if (!r.venda) return
  const s = g.state
  const ev = applyReward(s.hero, { money: -r.venda.preco, item: r.venda.item, provenance: { city: g.city.id, npc: npcNome, story: `Comprado de ${npcNome} pedindo na conversa.` } }, g.rpg)
  for (const e of ev) s.events.push({ ...e, t: s.t })
  s.memoryRevision++
}
