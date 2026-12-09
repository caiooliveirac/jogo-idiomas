// Renderização pura (sem DOM) dos cartões das 5 fases da tarefa comunicativa e da seção do Caderno.
// Segue a régua de UX da conversa livre: texto >= 14 px, alvos de toque >= 44 px (.alvo-toque), sem campo duplicado.
import type {
  EstadoTarefaSalvo,
  InstanciaTarefa,
  PapelExpressao,
  ProgressoTarefas,
  ReencontroPendente,
  RotaId,
  TipoVariacaoTarefa,
} from '../core/conversa/tarefa-estado.ts'
import type { Fala } from '../core/conversa/tipos.ts'
import type { VocabStore } from '../core/vocab.ts'
import { rotuloDir, rtlAttr } from './direcao-texto.ts'
import { ic } from './icones.ts'
import { esc } from './vocab.ts'

export interface CamadasTarefa {
  orig: boolean
  rom: boolean
  pt: boolean
}

const ROTULO_ROTA: Record<RotaId, string> = {
  completa: 'Completa',
  curta: 'Curta',
  minima: 'Mínima · apontar + palavra',
}

const ROTULO_PAPEL_EXPR: Record<PapelExpressao, string> = {
  completa: 'Completa',
  curta: 'Curta',
  minima: 'Mínima',
  preco: 'Preço',
  troco: 'Troco',
  extra: 'Extra',
}

const ROTULO_VARIACAO: Record<TipoVariacaoTarefa, string> = {
  cor: 'Mudança de cor',
  quantidade: 'Mudança de quantidade',
  horario: 'Mudança de horário',
  item: 'Mudança no pedido',
  outro: 'Variação',
}

const DICA_ROTA: Record<RotaId, string> = {
  completa: 'Frase completa sozinho — rende o prêmio máximo e conta como recuperação autônoma.',
  curta: 'Pedido curto direto ao ponto — resolve com apoio e corrige o troco.',
  minima: 'Aponte o item e diga só uma palavra — ninguém trava, você sempre consegue concluir.',
}

function renderFalaSimples(f: Fala, lang: string, c: CamadasTarefa): string {
  return `<span class="cl-tarefa-orig" lang="${esc(lang)}"${rtlAttr(lang)}>${esc(f.orig)}</span>`
    + (f.rom && c.rom ? `<span class="cl-tarefa-rom">${esc(f.rom)}</span>` : '')
    + (f.pt ? `<span class="cl-tarefa-pt">${esc(f.pt)}</span>` : '')
}

/** Fase 1 (Gancho): cartão do pedido/obstáculo ao falar com `ganchoNpc`. */
export function renderFaseGanchoHtml(o: {
  instancia: InstanciaTarefa
  estado?: EstadoTarefaSalvo
  mentorNome: string
  obstaculoNome: string
  camadas: CamadasTarefa
  podeTrocarNpc?: boolean
}): string {
  const { instancia: t, estado, mentorNome, obstaculoNome, camadas, podeTrocarNpc } = o
  const iniciada = Boolean(estado && estado.fase !== 'gancho')
  return `<div class="cl-tarefa-card" data-tarefa-fase="gancho" data-tarefa-id="${esc(t.id)}">
    <div class="cl-tarefa-topo">
      <span class="cl-tarefa-selo">Fase 1 · Gancho</span>
      <span class="cl-tarefa-nivel">${esc(t.nivel)}</span>
    </div>
    <p class="cl-tarefa-situacao">${esc(t.gancho.situacao)}</p>
    <p class="cl-tarefa-fala">${renderFalaSimples(t.gancho.fala, t.lang, camadas)}</p>
    <p class="cl-tarefa-obj"><b>Objetivo:</b> ${esc(t.objetivoObservavel)}</p>
    <div class="cl-tarefa-acoes">
      ${iniciada
        ? `<span class="cl-tarefa-ok">✓ Tarefa iniciada — fale com ${esc(mentorNome)} ou vá direto a ${esc(obstaculoNome)}.</span>
           ${podeTrocarNpc ? `<button type="button" class="cl-tarefa-primario alvo-toque" data-tarefa-acao="ir-npc" data-npc="${esc(t.mentorNpc)}">Falar com ${esc(mentorNome)} (Mentor)</button>` : ''}`
        : `<button type="button" class="cl-tarefa-primario alvo-toque" data-tarefa-acao="iniciar">Aceitar e iniciar tarefa</button>`}
    </div>
  </div>`
}

/** Comentário posterior de `ganchoNpc` quando o jogador concluiu sem notar o troco errado. */
export function renderComentarioSemNotarHtml(o: {
  instancia: InstanciaTarefa
  camadas: CamadasTarefa
}): string {
  const { instancia: t, camadas } = o
  const p = t.premios.semNotar
  if (!p) return ''
  return `<div class="cl-tarefa-card" data-tarefa-fase="comenta" data-tarefa-id="${esc(t.id)}">
    <div class="cl-tarefa-topo">
      <span class="cl-tarefa-selo">Retorno do pedido</span>
    </div>
    <p class="cl-tarefa-situacao">${esc(p.texto)}</p>
    ${p.fala ? `<p class="cl-tarefa-fala">${renderFalaSimples(p.fala, t.lang, camadas)}</p>` : ''}
  </div>`
}

/** Fase 2 (Mentor ensina): 6–10 expressões com áudio opcional, abas das 3 rotas e botão de ensaio. */
export function renderFaseMentorHtml(o: {
  instancia: InstanciaTarefa
  estado?: EstadoTarefaSalvo
  mentorNome: string
  obstaculoNome: string
  rotaAtiva: RotaId
  ensaiando: boolean
  ocultarEnsaio: boolean
  camadas: CamadasTarefa
  temAudio: (orig: string) => boolean
  podeTrocarNpc?: boolean
}): string {
  const { instancia: t, estado, mentorNome, obstaculoNome, rotaAtiva, ensaiando, ocultarEnsaio, camadas, temAudio, podeTrocarNpc } = o
  const rota = t.rotas[rotaAtiva] ?? t.rotas.completa ?? t.rotas.curta ?? t.rotas.minima
  const abas = (['completa', 'curta', 'minima'] as const).map(rid => {
    const ativa = rid === rotaAtiva
    return `<button type="button" class="cl-tarefa-aba alvo-toque" role="tab" aria-selected="${ativa}" data-tarefa-rota="${rid}">${esc(ROTULO_ROTA[rid])}</button>`
  }).join('')

  const listaExpr = t.expressoes.map((exp, i) => {
    const podeOuvir = temAudio(exp.fala.orig)
    const destaque = exp.papel === rotaAtiva ? ' cl-tarefa-expr-destaque' : ''
    return `<li class="cl-tarefa-expr${destaque}" data-papel="${esc(exp.papel)}">
      ${podeOuvir
        ? `<button type="button" class="cl-tarefa-audio alvo-toque" data-tarefa-ouvir="${i}" aria-label="Ouvir expressão">${ic('som')}</button>`
        : ''}
      <div class="cl-tarefa-expr-txt">
        <span class="cl-tarefa-tag">${esc(ROTULO_PAPEL_EXPR[exp.papel])}</span>
        ${renderFalaSimples(exp.fala, t.lang, camadas)}
      </div>
    </li>`
  }).join('')

  const idxRota = t.expressoes.findIndex(e => e.papel === rotaAtiva)
  const audioRota = rota ? temAudio(rota.fala.orig) : false

  const blocoEnsaio = ensaiando && rota
    ? `<div class="cl-tarefa-ensaio-box" data-tarefa-ensaio>
        <p class="cl-tarefa-sub"><b>Ensaio (${esc(ROTULO_ROTA[rotaAtiva])}):</b> repita em voz alta ou mentalmente antes de ir ao balcão.</p>
        <p class="cl-tarefa-fala">${ocultarEnsaio
          ? `<span class="cl-tarefa-oculto">Frase oculta — tente lembrar: ${esc(rota.fala.pt)}</span>`
          : renderFalaSimples(rota.fala, t.lang, camadas)}</p>
        <div class="cl-tarefa-acoes">
          ${audioRota && idxRota >= 0 ? `<button type="button" class="cl-tarefa-sec alvo-toque" data-tarefa-ouvir="${idxRota}">${ic('som')} Ouvir modelo</button>` : ''}
          <button type="button" class="cl-tarefa-sec alvo-toque" data-tarefa-acao="ensaio-ocultar">${ocultarEnsaio ? 'Mostrar frase' : 'Testar de memória'}</button>
          <button type="button" class="cl-tarefa-primario alvo-toque" data-tarefa-acao="confirmar-ensaio">✓ Concluir ensaio</button>
        </div>
      </div>`
    : ''

  return `<div class="cl-tarefa-card" data-tarefa-fase="mentor" data-tarefa-id="${esc(t.id)}">
    <div class="cl-tarefa-topo">
      <span class="cl-tarefa-selo">Fase 2 · ${esc(mentorNome)} ensina (${t.expressoes.length} expressões)</span>
      ${estado?.ensaiou ? '<span class="cl-tarefa-ok">✓ Ensaiado</span>' : ''}
    </div>
    <div class="cl-tarefa-abas" role="tablist" aria-label="Três rotas da tarefa">${abas}</div>
    ${rota ? `<div class="cl-tarefa-rota-destaque" data-rota-ativa="${rotaAtiva}">
      <p class="cl-tarefa-fala">${renderFalaSimples(rota.fala, t.lang, camadas)}</p>
      <small class="cl-tarefa-sub">${esc(DICA_ROTA[rotaAtiva])}</small>
    </div>` : ''}
    ${blocoEnsaio}
    <ul class="cl-tarefa-lista">${listaExpr}</ul>
    <div class="cl-tarefa-acoes">
      <button type="button" class="cl-tarefa-sec alvo-toque" data-tarefa-acao="ensaiar" aria-pressed="${ensaiando}">${ic('mic')} ${ensaiando ? 'Fechar ensaio' : 'Ensaiar'}</button>
      <button type="button" class="cl-tarefa-primario alvo-toque" data-tarefa-acao="avancar-fazer">Pronto · fazer de verdade</button>
      ${podeTrocarNpc ? `<button type="button" class="cl-tarefa-sec alvo-toque" data-tarefa-acao="ir-npc" data-npc="${esc(t.obstaculoNpc)}">Ir falar com ${esc(obstaculoNome)}</button>` : ''}
    </div>
  </div>`
}

/**
 * Aparte do professor (Canal 2, compatível com #819): agrupa os itens didáticos de forma legível e não intrusiva
 * junto à conversa, sem teto de palavras nem truncamento e com direção RTL segura.
 */
export function renderAparteProfessorHtml(
  ensino: readonly (Fala & { nota?: string })[],
  camadas: CamadasTarefa,
  lang: string,
  renderizarFala?: (f: Fala) => string,
): string {
  const validos = ensino.filter(x => Boolean(x.orig?.trim() || x.nota?.trim()))
  if (!validos.length) return ''
  const itens = validos.map(x => {
    const nota = x.nota?.trim() ?? ''
    const dirNota = nota ? rotuloDir(nota, lang) : {}
    const attrNota = dirNota.dir ? ` lang="${esc(dirNota.lang ?? lang)}" dir="rtl"` : ''
    const corpoFala = x.orig?.trim()
      ? (renderizarFala ? renderizarFala(x) : renderFalaSimples(x, lang, camadas))
      : ''
    return `<p class="cl-ensino">${corpoFala}${nota ? `<small class="cl-ensino-nota"${attrNota}>${esc(nota)}</small>` : ''}</p>`
  }).join('')
  return `<aside class="cl-ensino-grupo" aria-label="Aparte do professor"><span class="cl-ensino-titulo">${ic('livro')} Aparte do professor</span>${itens}</aside>`
}

/** Fase 3 (Fazer de verdade): lembrete discreto do objetivo + variação opcional + gesto "Apontar" + etapa do troco. */
export function renderFaseFazerHtml(o: {
  instancia: InstanciaTarefa
  estado?: EstadoTarefaSalvo
  apontou: boolean
  dica?: string
  escolhasVariacao?: readonly Fala[]
  camadas: CamadasTarefa
}): string {
  const { instancia: t, estado, apontou, dica, camadas } = o
  const etapa = estado?.subetapa === 'variacao' ? 'variacao' : (estado?.etapaFazer ?? 'pedido')
  const minima = t.rotas.minima

  if (etapa === 'variacao' && t.variacao) {
    const v = t.variacao
    const eixo = ROTULO_VARIACAO[v.tipo ?? 'outro']
    const escolhas = !estado?.oferecendoEscolha ? [] : (o.escolhasVariacao?.length ? o.escolhasVariacao : v.escolhasGuiadas?.length ? v.escolhasGuiadas : v.respostasValidas.slice(0, 2)).slice(0, 3)
    return `<div class="cl-tarefa-card cl-tarefa-compacto" data-tarefa-fase="fazer" data-tarefa-id="${esc(t.id)}" data-tarefa-etapa="variacao" data-tarefa-subetapa="variacao">
      <div class="cl-tarefa-topo">
        <span class="cl-tarefa-selo">Fase 3 · Fazer de verdade</span>
        <span class="cl-tarefa-passo">Passo 2 · ${esc(eixo)}</span>
      </div>
      <div class="cl-tarefa-variacao-box" data-tarefa-variacao>
        <span class="cl-tarefa-eixo">${esc(eixo)}</span>
        <p class="cl-tarefa-situacao">${esc(v.descricaoPt)}</p>
        ${v.fala.orig ? `<p class="cl-tarefa-fala">${renderFalaSimples(v.fala, t.lang, camadas)}</p>` : ''}
      </div>
      ${dica && dica !== v.descricaoPt ? `<p class="cl-tarefa-dica" role="status">${esc(dica)}</p>` : ''}
      <p class="cl-tarefa-sub">Responda no campo da conversa abaixo ou escolha uma ajuda guiada:</p>
      ${escolhas.length ? `<div class="cl-tarefa-acoes">
        ${escolhas.map((e, i) => `<button type="button" class="cl-tarefa-ajuda-btn alvo-toque" data-tarefa-acao="ajuda-variacao" data-tarefa-escolha="${i}">
          <span class="cl-tarefa-orig" lang="${esc(t.lang)}"${rtlAttr(t.lang)}>${esc(e.orig)}</span>
          ${e.pt ? `<small class="cl-tarefa-pt">${esc(e.pt)}</small>` : ''}
        </button>`).join('')}
      </div>` : ''}
    </div>`
  }

  const passoLabel = etapa === 'troco'
    ? (estado?.variacaoConcluida ? 'Passo 3 · Conferir o troco' : 'Passo 2 · Conferir o troco')
    : 'Passo 1 · Fazer o pedido'
  return `<div class="cl-tarefa-card cl-tarefa-compacto" data-tarefa-fase="fazer" data-tarefa-id="${esc(t.id)}" data-tarefa-etapa="${etapa}">
    <div class="cl-tarefa-topo">
      <span class="cl-tarefa-selo">Fase 3 · Fazer de verdade</span>
      <span class="cl-tarefa-passo">${esc(passoLabel)}</span>
    </div>
    <p class="cl-tarefa-obj">${esc(t.objetivoObservavel)}</p>
    ${etapa === 'troco' && t.fazer?.fala
      ? `<p class="cl-tarefa-fala">${renderFalaSimples(t.fazer.fala, t.lang, camadas)}</p>`
      : ''}
    ${dica ? `<p class="cl-tarefa-dica" role="status">${esc(dica)}</p>` : ''}
    <div class="cl-tarefa-acoes">
      ${etapa === 'pedido'
        ? `<button type="button" class="cl-tarefa-apontar alvo-toque" data-tarefa-acao="apontar" aria-pressed="${apontou}">${ic('pino')} Apontar${apontou ? ' (ativo)' : ''}</button>
           ${apontou && minima ? `<button type="button" class="cl-tarefa-primario alvo-toque" data-tarefa-acao="usar-minima">${esc(minima.fala.orig)} <small>(${esc(minima.fala.pt)})</small></button>` : ''}`
        : `<button type="button" class="cl-tarefa-sec alvo-toque" data-tarefa-acao="aceitar-troco">Aceitar o troco e sair</button>`}
    </div>
  </div>`
}

/**
 * Fase 4 (Fechamento — subetapa `conversa_pos_problema`): continuação no personagem sem encerrar cedo nem esconder
 * o campo único da conversa; oferece botão explícito para concluir sem nunca travar.
 */
export function renderFaseConversaPosProblemaHtml(o: {
  instancia: InstanciaTarefa
  estado: EstadoTarefaSalvo
  dica?: string
  camadas: CamadasTarefa
}): string {
  const { instancia: t, dica, camadas } = o
  const pos = t.conversaPosProblema
  if (!pos) return ''
  const escolhas = o.estado.oferecendoEscolha ? (pos.escolhasGuiadas ?? []).slice(0, 3) : []
  return `<div class="cl-tarefa-card cl-tarefa-pos-problema" data-tarefa-fase="fechamento" data-tarefa-subetapa="conversa_pos_problema" data-tarefa-id="${esc(t.id)}">
    <div class="cl-tarefa-topo">
      <span class="cl-tarefa-selo">Fase 4 · Conversa de fechamento</span>
      <span class="cl-tarefa-passo">Continuação no personagem</span>
    </div>
    <div class="cl-tarefa-pos-box">
      ${pos.situacaoPt ? `<p class="cl-tarefa-situacao">${esc(pos.situacaoPt)}</p>` : ''}
      ${pos.abertura.orig ? `<p class="cl-tarefa-fala">${renderFalaSimples(pos.abertura, t.lang, camadas)}</p>` : ''}
      ${o.estado.oferecendoEscolha && pos.expressoesAlvo?.length ? `<div class="cl-tarefa-alvos" aria-label="Expressões recém-ensinadas">
        <span class="cl-tarefa-sub">Expressões para retomar:</span>
        <div class="cl-tarefa-alvo-lista">${pos.expressoesAlvo.map(ex => `<span class="cl-tarefa-alvo-chip" lang="${esc(t.lang)}"${rtlAttr(t.lang)}>${esc(ex)}</span>`).join('')}</div>
      </div>` : ''}
    </div>
    ${dica && dica !== pos.situacaoPt ? `<p class="cl-tarefa-dica" role="status">${esc(dica)}</p>` : ''}
    <p class="cl-tarefa-sub">Responda no campo da conversa abaixo para continuar no personagem, ou conclua quando quiser:</p>
    <div class="cl-tarefa-acoes">
      ${escolhas.map((e, i) => `<button type="button" class="cl-tarefa-ajuda-btn alvo-toque" data-tarefa-acao="ajuda-pos-problema" data-tarefa-escolha="${i}">
        <span class="cl-tarefa-orig" lang="${esc(t.lang)}"${rtlAttr(t.lang)}>${esc(e.orig)}</span>
        ${e.pt ? `<small class="cl-tarefa-pt">${esc(e.pt)}</small>` : ''}
      </button>`).join('')}
      <button type="button" class="cl-tarefa-primario alvo-toque" data-tarefa-acao="concluir-pos-problema">Concluir e ver resumo</button>
    </div>
  </div>`
}

/** Fase 4 (Fechamento): recapitulação no personagem (quando houver), "você disse / um nativo diria / também dá para dizer", usadas, faltantes e Caderno. */
export function renderFaseFechamentoHtml(o: {
  instancia: InstanciaTarefa
  estado: EstadoTarefaSalvo
  camadas: CamadasTarefa
  reencontroNomes?: string[]
}): string {
  const { instancia: t, estado, camadas, reencontroNomes } = o
  const f = estado.fechamento
  if (!f) return ''
  const qual = estado.qualidade ?? 'comAjuda'
  const premio = t.premios[qual]
  const totalGravadas = f.expressoesUsadas.length + f.expressoesFaltantes.length
  const recap = estado.conversaPosProblemaConcluida && t.conversaPosProblema?.recapitulacao?.orig
    ? t.conversaPosProblema.recapitulacao
    : null
  return `<div class="cl-tarefa-card cl-tarefa-fechamento" data-tarefa-fase="fechamento" data-tarefa-id="${esc(t.id)}" data-tarefa-qualidade="${esc(qual)}">
    <div class="cl-tarefa-topo">
      <span class="cl-tarefa-selo">Fase 4 · Fechamento</span>
      <span class="cl-tarefa-nivel">${esc(estado.rotaUsada ?? 'concluída')}</span>
    </div>
    ${premio?.texto ? `<p class="cl-tarefa-premio">✓ ${esc(premio.texto)}</p>` : ''}
    ${recap ? `<div class="cl-tarefa-recap" data-tarefa-recap>
      <span class="cl-tarefa-tag">Recapitulação no personagem</span>
      <p class="cl-tarefa-fala">${renderFalaSimples(recap, t.lang, camadas)}</p>
    </div>` : ''}
    ${estado.variacaoConcluida ? `<p class="cl-tarefa-sub">Variação: ${estado.variacaoAutonoma ? 'resolvida sozinho' : 'resolvida com ajuda guiada'}.</p>` : ''}
    <dl class="cl-tarefa-comparacao">
      <div><dt>Você disse:</dt><dd lang="${esc(t.lang)}"${rtlAttr(t.lang)}>${esc(f.voceDisse)}</dd></div>
      <div><dt>Um nativo diria:</dt><dd>${renderFalaSimples(f.nativoDiria, t.lang, camadas)}</dd></div>
      <div><dt>Também dá para dizer:</dt><dd>${renderFalaSimples(f.tambemDaParaDizer, t.lang, camadas)}</dd></div>
    </dl>
    <div class="cl-tarefa-listas-fech">
      <div>
        <b>Expressões usadas (${f.expressoesUsadas.length})</b>
        <ul>${f.expressoesUsadas.map(e => `<li><span lang="${esc(t.lang)}"${rtlAttr(t.lang)}>${esc(e.termo)}</span>${e.pt ? ` <small>— ${esc(e.pt)}</small>` : ''}</li>`).join('')}</ul>
      </div>
      <div>
        <b>Expressões faltantes (${f.expressoesFaltantes.length})</b>
        ${f.expressoesFaltantes.length
          ? `<ul>${f.expressoesFaltantes.map(e => `<li><span lang="${esc(t.lang)}"${rtlAttr(t.lang)}>${esc(e.termo)}</span>${e.pt ? ` <small>— ${esc(e.pt)}</small>` : ''}</li>`).join('')}</ul>`
          : '<p class="cl-tarefa-sub">Você usou todas as expressões da tarefa!</p>'}
      </div>
    </div>
    <p class="cl-tarefa-caderno-ok">${ic('caderno')} ${f.gravadoNoCaderno ? `Gravado no Caderno (${totalGravadas} expressões no seu vocabulário).` : 'Pronto para o Caderno.'}</p>
    ${reencontroNomes?.length ? `<p class="cl-tarefa-sub">Fase 5 · Reencontro: estas expressões voltam nas próximas 3 missões com ${esc(reencontroNomes.join(', '))}.</p>` : ''}
    <div class="cl-tarefa-acoes">
      <button type="button" class="cl-tarefa-primario alvo-toque" data-tarefa-acao="abrir-caderno">${ic('caderno')} Ver no Caderno</button>
    </div>
  </div>`
}

/** Fase 5 (Reencontro): cartão discreto quando um morador de reencontro traz de volta expressões da tarefa. */
export function renderFaseReencontroHtml(o: {
  reencontro: ReencontroPendente
  camadas: CamadasTarefa
  cumprido?: boolean
}): string {
  const { reencontro: r, camadas, cumprido } = o
  return `<div class="cl-tarefa-card cl-tarefa-compacto" data-tarefa-fase="reencontro" data-tarefa-id="${esc(r.tarefaId)}">
    <div class="cl-tarefa-topo">
      <span class="cl-tarefa-selo">Fase 5 · Reencontro</span>
      ${cumprido ? '<span class="cl-tarefa-ok">✓ Reencontro concluído</span>' : `<span class="cl-tarefa-passo">restam ${r.missoesRestantes} missões</span>`}
    </div>
    <p class="cl-tarefa-situacao">${esc(r.situacao)}</p>
    <p class="cl-tarefa-fala">${renderFalaSimples(r.fala, r.lang, camadas)}</p>
  </div>`
}

/** Seção do sub-painel 📒 Caderno exibindo tarefas concluídas, fechamentos e expressões gravadas em vocab.ts. */
export function renderCadernoTarefasHtml(
  progresso: ProgressoTarefas | undefined,
  vocab: VocabStore | undefined,
  lang: string,
): string {
  const l = lang.trim().toLowerCase()
  const feitas = Object.values(progresso?.porId ?? {}).filter(t => (!t.lang || t.lang === l) && t.fechamento)
  const salvas = Object.values(vocab?.entries ?? {})
    .filter(e => e.lang === l && e.saved)
    .sort((a, b) => b.ultimo - a.ultimo)
    .slice(0, 20)
  const pendentes = (progresso?.reencontros ?? []).filter(r => (!r.lang || r.lang === l) && !r.cumprido && r.missoesRestantes > 0)
  if (!feitas.length && !salvas.length && !pendentes.length) return ''
  return `<div class="cl-caderno-tarefas" data-caderno-tarefas>
    ${feitas.length ? `<h4>Tarefas concluídas</h4><ul>${feitas.map(t => {
      const f = t.fechamento!
      return `<li><b>${esc(t.id)}</b> (${esc(t.rotaUsada ?? t.qualidade ?? 'feita')})<br>
        <small>Você disse: ${esc(f.voceDisse)} · Um nativo diria: ${esc(f.nativoDiria.orig)} · Também dá para dizer: ${esc(f.tambemDaParaDizer.orig)}</small></li>`
    }).join('')}</ul>` : ''}
    ${salvas.length ? `<h4>Expressões no Caderno (vocab.ts)</h4><ul>${salvas.map(e =>
      `<li><span lang="${esc(l)}"${rtlAttr(l)}>${esc(e.termo)}</span>${e.pt ? ` <small>— ${esc(e.pt)}</small>` : ''} <small>(${e.recuperacoes > 0 ? 'recuperada' : 'para praticar'})</small></li>`
    ).join('')}</ul>` : ''}
    ${pendentes.length ? `<h4>Próximos reencontros</h4><ul>${pendentes.map(r =>
      `<li><b>${esc(r.npc)}</b>: ${esc(r.situacao)} <small>(janela: ${r.missoesRestantes} missões)</small></li>`
    ).join('')}</ul>` : ''}
  </div>`
}

/** Cartão das tarefas comunicativas no quadro de missões da praça (#missao). */
export function renderTarefasPracaHtml(o: {
  instancias: readonly InstanciaTarefa[]
  progresso?: ProgressoTarefas
  nomeNpc: (id: string) => string
}): string {
  if (!o.instancias.length) return ''
  const itens = o.instancias.map(t => {
    const est = o.progresso?.porId[t.id]
    const npcAlvo = !est || est.fase === 'gancho'
      ? t.ganchoNpc
      : est.fase === 'mentor'
        ? t.mentorNpc
        : t.obstaculoNpc
    const status = est?.premioAplicado
      ? `✓ Concluída (${est.rotaUsada ?? est.qualidade ?? 'feita'})`
      : est?.fase === 'fazer'
        ? `Em andamento · falar com ${o.nomeNpc(t.obstaculoNpc)}`
        : est?.fase === 'mentor'
          ? `Em andamento · aprender com ${o.nomeNpc(t.mentorNpc)}`
          : `Disponível · falar com ${o.nomeNpc(t.ganchoNpc)}`
    return `<div class="missao-tarefa-item" data-tarefa-praca="${esc(t.id)}">
      <p><b>${esc(t.nivel)} · ${esc(t.lugar || t.id)}</b> — ${esc(status)}</p>
      <p>${esc(t.objetivoObservavel)}</p>
      <div class="missao-tarefa-acoes">
        <button type="button" class="alvo-toque" data-tarefa-praca-abrir="${esc(t.id)}" data-npc="${esc(npcAlvo)}">${ic('conversa')} Abrir tarefa (${esc(o.nomeNpc(npcAlvo))})</button>
        <button type="button" class="alvo-toque" data-tarefa-praca-ir="${esc(npcAlvo)}">${ic('bussola')} Ir até ${esc(o.nomeNpc(npcAlvo))}</button>
      </div>
    </div>`
  }).join('')
  return `<section class="missao-tarefas" data-missao-tarefas><h4>Tarefas comunicativas (5 fases)</h4>${itens}</section>`
}
