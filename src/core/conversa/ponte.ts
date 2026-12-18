// Liga a conversa livre ao jogo que já existe (sem DOM): vocabulário e revisão espaçada (vocab.ts),
// evidência e elo (recordEvidence), dinheiro e itens (rpg.ts). Nada de SRS paralelo.
import type { ItemCurriculo } from '../curriculo.ts'
import { recordEvidence, type Game } from '../game.ts'
import { sanitizarConfiancaFala } from '../pedagogia.ts'
import { applyReward, type Reward } from '../rpg.ts'
import { dueWords, review, saveWord } from '../vocab.ts'
import type { Evidencia, ItemCadernoAula, ResultadoTurno } from './tipos.ts'
import { langDe } from './livro.ts'
import {
  avancarJanelaReencontros, normalizarProgressoTarefas, progressoTarefasVazio,
  type ConclusaoTarefa, type ResultadoConclusaoTarefa,
} from './tarefa-estado.ts'
export type { ConclusaoTarefa, ResultadoConclusaoTarefa } from './tarefa-estado.ts'

/** Formas que a revisão espaçada pede hoje neste idioma (para o morador reusar, se couber). */
export function revisarHoje(g: Game, lang: string, agora: number, teto = 3): string[] {
  return dueWords(g.state.vocab, { lang, now: agora, limit: teto }).map(e => e.termo)
}

/**
 * Cada evidência vira o que o jogo já entende: visto = encontro no vocabulário; assistida = reconhecimento
 * assistido (não avança o intervalo); autônoma = recuperação (avança o intervalo) + evidência para o elo.
 * `opts.confiancaFala` é o `confidence` do microfone no turno falado: vai como metadado só para evidência de
 * fala (régua de src/core/pedagogia.ts), sem mudar crédito; turno digitado nunca o carrega.
 */
export function aplicarEvidencias(g: Game, evs: readonly Evidencia[], itens: readonly ItemCurriculo[], agora: number, opts: { confiancaFala?: number } = {}) {
  const s = g.state
  const confiancaFala = sanitizarConfiancaFala(opts.confiancaFala)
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
        ...(e.canal === 'fala' && confiancaFala !== undefined ? { confiancaFala } : {}),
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
 * Conclui uma tarefa comunicativa das 5 fases no núcleo do jogo (idempotente):
 * 1) aplica o prêmio por qualidade via `applyReward`;
 * 2) registra evidência pedagógica honesta via `recordEvidence` (separando recuperação autônoma de ajuda/rota mínima);
 * 3) grava no `vocab.ts` (sem SRS paralelo) todas as expressões usadas e faltantes do fechamento;
 * 4) atualiza `g.state.tarefas` e agenda os reencontros (Fase 5) para as próximas 3 missões.
 */
export function aplicarConclusaoTarefa(g: Game, conclusao: ConclusaoTarefa, agora: number, opts: { contarMissao?: boolean } = {}): ResultadoConclusaoTarefa {
  const s = g.state
  const progresso = s.tarefas ? normalizarProgressoTarefas(s.tarefas) : progressoTarefasVazio()
  s.tarefas = progresso
  const existente = progresso.porId[conclusao.tarefaId]
  if (existente?.premioAplicado) {
    return { aplicada: false, eventos: [], evidenciasRegistradas: 0, termosSalvos: [], autonoma: false }
  }

  const lang = (conclusao.lang || g.city.lang).trim().toLowerCase()
  const cidade = (conclusao.cidade || g.city.id).trim().toLowerCase()
  const autonoma = conclusao.qualidade === 'sozinho'
    && !conclusao.assistida
    && !conclusao.apontou
    && conclusao.rota !== 'minima'
    && conclusao.variacaoAutonoma !== false

  // 1) Prêmio por qualidade via applyReward
  const xpPadrao = conclusao.qualidade === 'sozinho' ? 35 : conclusao.qualidade === 'comAjuda' ? 20 : 10
  const provenance = {
    city: cidade,
    npc: conclusao.npcObstaculoNome ?? conclusao.npcObstaculo,
    story: conclusao.premio.texto || `Tarefa comunicativa ${conclusao.tarefaId}.`,
  }
  const rewardBase: Reward = conclusao.premio.reward
    ? { ...conclusao.premio.reward, ...(conclusao.premio.reward.item ? { provenance: conclusao.premio.reward.provenance ?? provenance } : {}) }
    : {
      xp: conclusao.premio.xp ?? xpPadrao,
      ...(typeof conclusao.premio.trocoCentavos === 'number' && conclusao.premio.trocoCentavos > 0
        ? { money: conclusao.premio.trocoCentavos } : {}),
      ...(conclusao.premio.item ? { item: conclusao.premio.item, provenance } : {}),
    }
  const eventos = applyReward(s.hero, rewardBase, g.rpg)
  for (const e of eventos) s.events.push({ ...e, t: s.t })

  // 2) Evidência pedagógica honesta via recordEvidence (ajuda / rota mínima ≠ domínio)
  const falado = conclusao.canal === 'fala'
  const skill = falado ? 'fala' : 'escrita'
  const assists = autonoma
    ? (['nenhuma'] as const)
    : (conclusao.apontou || conclusao.rota === 'minima' ? (['seta', 'escolha-guiada'] as const) : (['escolha-guiada'] as const))
  const detalhe = autonoma
    ? `Concluiu tarefa ${conclusao.tarefaId} sozinho (${conclusao.rota}) com ${conclusao.npcObstaculoNome ?? conclusao.npcObstaculo}.`
    : `Concluiu tarefa ${conclusao.tarefaId} com apoio (${conclusao.rota} · ${conclusao.qualidade}) com ${conclusao.npcObstaculoNome ?? conclusao.npcObstaculo}.`
  recordEvidence(g, {
    challengeId: `tarefa:${conclusao.tarefaId}`,
    lang,
    skill,
    ok: true,
    firstTry: true,
    assists: [...assists],
    t: agora,
    modalidade: autonoma ? (falado ? 'fala-livre' : 'escrita-curta') : 'escolha-dialogo',
    producaoPropria: autonoma,
    detalhe,
  }, {
    alvo: `tarefa:${conclusao.tarefaId}`,
    cena: `conversa:${conclusao.npcObstaculo}`,
    frase: conclusao.fechamento.voceDisse,
  })
  let evidenciasRegistradas = 1

  // Evidência separada para a subetapa de variação em `fazer` (recuperação autônoma ≠ ajuda guiada).
  if (conclusao.variacaoConcluida) {
    const varAutonoma = conclusao.variacaoAutonoma === true
    recordEvidence(g, {
      challengeId: `tarefa:${conclusao.tarefaId}:variacao`,
      lang,
      skill,
      ok: true,
      firstTry: varAutonoma,
      assists: varAutonoma ? ['nenhuma'] : ['escolha-guiada'],
      t: agora,
      modalidade: varAutonoma ? (falado ? 'fala-livre' : 'escrita-curta') : 'escolha-dialogo',
      producaoPropria: varAutonoma,
      detalhe: varAutonoma
        ? `Recuperou sozinho a variação da tarefa ${conclusao.tarefaId} com ${conclusao.npcObstaculoNome ?? conclusao.npcObstaculo}.`
        : `Resolveu a variação da tarefa ${conclusao.tarefaId} com ajuda guiada com ${conclusao.npcObstaculoNome ?? conclusao.npcObstaculo}.`,
    }, {
      alvo: `tarefa:${conclusao.tarefaId}:variacao`,
      cena: `conversa:${conclusao.npcObstaculo}`,
      frase: conclusao.variacaoFalaJogador ?? conclusao.fechamento.voceDisse,
    })
    evidenciasRegistradas++
  }

  // 3) Gravar no vocab.ts (sem SRS paralelo) todas as expressões usadas e faltantes do fechamento
  const termosSalvos: string[] = []
  const chavesSalvas = new Set<string>()
  const salvarTermo = (termo: string, pt: string, contexto: string, outcome: 'recuperou' | 'reconheceu-assistido') => {
    const limpo = termo.trim()
    if (!limpo) return
    const entrada = saveWord(s.vocab, {
      lang,
      termo: limpo,
      pt,
      contexto,
      fonte: 'quest',
      now: agora,
      saved: true,
      heard: false,
    })
    if (!chavesSalvas.has(entrada.key)) {
      chavesSalvas.add(entrada.key)
      termosSalvos.push(entrada.termo)
      review(s.vocab, entrada.key, outcome, { now: agora })
    }
  }

  for (const exp of conclusao.fechamento.expressoesUsadas) {
    salvarTermo(exp.termo, exp.pt, `tarefa ${conclusao.tarefaId}: usada (${conclusao.rota})`, autonoma ? 'recuperou' : 'reconheceu-assistido')
  }
  for (const exp of conclusao.fechamento.expressoesFaltantes) {
    salvarTermo(exp.termo, exp.pt, `tarefa ${conclusao.tarefaId}: faltante (praticar no Caderno)`, 'reconheceu-assistido')
  }
  // Garante também as formas do fechamento ("Um nativo diria" / "Também dá para dizer") no Caderno.
  salvarTermo(conclusao.fechamento.nativoDiria.orig, conclusao.fechamento.nativoDiria.pt, `tarefa ${conclusao.tarefaId}: um nativo diria`, 'reconheceu-assistido')
  salvarTermo(conclusao.fechamento.tambemDaParaDizer.orig, conclusao.fechamento.tambemDaParaDizer.pt, `tarefa ${conclusao.tarefaId}: também dá para dizer`, 'reconheceu-assistido')
  // Expressões adicionais da variação e da conversa pós-problema entram na mesma fila única de vocab.ts.
  for (const exp of conclusao.expressoesExtras ?? []) {
    const varAut = exp.origem === 'variacao' && conclusao.variacaoAutonoma === true && exp.usada === true
    const ctx = exp.origem === 'variacao'
      ? `tarefa ${conclusao.tarefaId}: variação (${varAut ? 'sozinho' : 'apoio'})`
      : `tarefa ${conclusao.tarefaId}: conversa de fechamento`
    salvarTermo(exp.termo, exp.pt, ctx, varAut ? 'recuperou' : 'reconheceu-assistido')
  }

  // 4) Atualizar ProgressoTarefas + janela de 3 missões dos reencontros (Fase 5)
  if (opts.contarMissao !== false) avancarJanelaReencontros(progresso, agora)

  const novosReencontros = (conclusao.reencontros ?? []).map(r => ({
    tarefaId: conclusao.tarefaId,
    cidade,
    lang,
    npc: r.npc,
    situacao: r.situacao,
    fala: r.fala,
    expressao: r.expressao,
    missoesRestantes: 3,
  }))
  for (const nr of novosReencontros) {
    if (!progresso.reencontros.some(x => x.tarefaId === nr.tarefaId && x.npc === nr.npc)) {
      progresso.reencontros.push(nr)
    }
  }
  progresso.porId[conclusao.tarefaId] = {
    ...(existente ?? { id: conclusao.tarefaId, cidade, lang, iniciadaEm: agora }),
    id: conclusao.tarefaId,
    cidade,
    lang,
    fase: novosReencontros.length ? 'reencontro' : 'concluida',
    rotaUsada: conclusao.rota,
    qualidade: conclusao.qualidade,
    etapaFazer: 'concluida',
    subetapa: undefined,
    ...(conclusao.apontou ? { apontou: true } : {}),
    ...(conclusao.assistida ? { usouAjuda: true } : {}),
    ...(conclusao.variacaoConcluida ? { variacaoConcluida: true } : {}),
    ...(typeof conclusao.variacaoAutonoma === 'boolean' ? { variacaoAutonoma: conclusao.variacaoAutonoma } : {}),
    ...(conclusao.variacaoFalaJogador ? { variacaoFalaJogador: conclusao.variacaoFalaJogador } : {}),
    ...(conclusao.conversaPosProblemaConcluida ? { conversaPosProblemaConcluida: true } : {}),
    ...(conclusao.conversaPosProblemaFalaJogador ? { conversaPosProblemaFalaJogador: conclusao.conversaPosProblemaFalaJogador } : {}),
    fechamento: { ...conclusao.fechamento, gravadoNoCaderno: true },
    concluidaEm: agora,
    atualizadaEm: agora,
    premioAplicado: true,
  }

  const flagFeita = `tarefa:${conclusao.tarefaId}:feita`
  const flagQual = `tarefa:${conclusao.tarefaId}:${conclusao.qualidade}`
  if (!s.flags.includes(flagFeita)) s.flags.push(flagFeita)
  if (!s.flags.includes(flagQual)) s.flags.push(flagQual)

  s.memoryRevision++
  return { aplicada: true, eventos, evidenciasRegistradas, termosSalvos, autonoma }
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
