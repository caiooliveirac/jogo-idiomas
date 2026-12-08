// Painel "Ajudas na conversa" do Caderno (sem DOM): estatísticas por função/subação/idioma/nível,
// separação pedagógica honesta (abertura × uso efetivo, falha × concluído, consulta de intenção ×
// exposição à forma × produção assistida × recuperação independente posterior) e revisão de ocorrências.
import { dataCurta, haQuanto } from '../core/conversa/consulta.ts'
import {
  ehAberturaPainel,
  ehFalhaAjuda,
  estatisticasAjudas,
  FUNCOES_AJUDA,
  FUNCOES_CONSULTA_INTENCAO,
  memoriaAjudasVazia,
  recuperacaoPosteriorDe,
  SUBACOES_AJUDA,
  type DesfechoAjuda,
  type EstatisticasAjudas,
  type EventoAjuda,
  type FiltroAjudas,
  type FuncaoAjuda,
  type MemoriaAjudas,
  type OcorrenciaAjuda,
  type PaginaOcorrenciasAjuda,
  type SubacaoAjuda,
  type TipoPedagogicoOcorrencia,
} from '../core/conversa/memoria-ajudas.ts'
import type { RegistroAprendizado } from '../core/conversa/motor.ts'
import { LEVELS, type Level } from '../core/types.ts'
import type { Conta } from './conta.ts'
import { langDisplayName, rtlAttr } from './direcao-texto.ts'
import { esc } from './vocab.ts'

export const POR_PAGINA_AJUDAS = 20
export const IDIOMAS_AJUDA_PADRAO = ['zh', 'de', 'fr', 'ja', 'arz', 'en'] as const

/** Extensão opcional de `Conta` entregue pela sincronização de ajudas (t3): mantém compatibilidade antes e depois do merge. */
export interface ContaComAjudas {
  memoriaAjudas?(): MemoriaAjudas
  estatisticasAjudas?(filtro?: FiltroAjudas): EstatisticasAjudas
  carregarAjudas?(filtro?: FiltroAjudas): Promise<unknown>
}

export const FUNCAO_AJUDA_META: Record<FuncaoAjuda, { titulo: string; sub: string; tipo: 'intencao' | 'forma' }> = {
  traduzir: { titulo: 'Tradutor', sub: 'traduzir e simplificar', tipo: 'forma' },
  entender: { titulo: 'O que quis dizer?', sub: 'intenção e situação social', tipo: 'intencao' },
  ideias: { titulo: 'Me dá uma ideia', sub: 'rumos possíveis na cena', tipo: 'intencao' },
  falta_palavra: { titulo: 'Só me falta uma palavra', sub: 'completar trecho ou lacuna', tipo: 'forma' },
  comeco: { titulo: 'Me dá só o começo', sub: 'abertura e pistas graduais', tipo: 'forma' },
  parecido: { titulo: 'Já sei dizer algo parecido?', sub: 'memória real adaptada', tipo: 'forma' },
  ensaiar: { titulo: 'Quero ensaiar antes de falar', sub: 'ensaio privado com voz', tipo: 'forma' },
  naturalidade: { titulo: 'Soa natural?', sub: 'naturalidade e ajuste de tom', tipo: 'forma' },
}

export const SUBACAO_AJUDA_ROTULO: Record<SubacaoAjuda, string> = {
  abrir_painel: 'Abertura do painel',
  traduzir_auto: 'Tradutor · detecção automática',
  traduzir_manual: 'Tradutor · idioma manual',
  corrigir_origem: 'Tradutor · corrigir idioma de origem',
  simplificar: 'Tradutor · mais fácil de falar',
  explicar_intencao: 'O que quis dizer? · explicar intenção',
  escolher_ideia: 'Me dá uma ideia · escolher sugestão',
  ideia_autoral: 'Me dá uma ideia · ideia autoral',
  inserir_palavra: 'Só me falta uma palavra · inserir no trecho',
  comeco_continuar: 'Me dá só o começo · tentar continuar',
  comeco_pista_extra: 'Me dá só o começo · outra pista',
  comeco_frase_inteira: 'Me dá só o começo · mostrar frase inteira',
  parecido_adaptar: 'Algo parecido · adaptar da memória',
  parecido_aprender_nova: 'Algo parecido · aprender expressão nova',
  ensaio_ouvir_normal: 'Ensaio · ouvir normal',
  ensaio_ouvir_devagar: 'Ensaio · ouvir devagar',
  ensaio_ocultar_texto: 'Ensaio · ocultar texto',
  ensaio_gravar: 'Ensaio · gravar voz',
  ensaio_repetir: 'Ensaio · repetir',
  naturalidade_checar: 'Soa natural? · checar naturalidade',
  naturalidade_ajustar_tom: 'Soa natural? · ajustar tom',
}

export const DESFECHO_AJUDA_ROTULO: Record<DesfechoAjuda, string> = {
  consultou: 'Apenas consultou',
  inseriu: 'Inseriu no rascunho',
  editou: 'Editou antes de decidir',
  enviou: 'Enviou ao morador',
  descartou: 'Descartou / abandonou',
  falhou: 'Falhou',
}

export const TIPO_PEDAGOGICO_ROTULO: Record<TipoPedagogicoOcorrencia, string> = {
  abertura_painel: 'Abertura do painel',
  falha: 'Falha',
  consulta_intencao: 'Consulta de intenção',
  exposicao_forma: 'Exposição à forma',
  producao_assistida: 'Produção assistida',
}

export const NOTA_HONESTIDADE_AJUDAS =
  'Uma frase sugerida, traduzida ou completada com ajuda e enviada ao morador conta como produção assistida — não comprova domínio. Só o uso posterior sem ajuda comprova recuperação independente.'

const alvo = (texto: string, lang: string) => `<span class="pg-alvo" lang="${esc(lang)}"${rtlAttr(lang)}>${esc(texto)}</span>`
const chip = (attr: string, valor: string, rotulo: string, ligado: boolean) =>
  `<button type="button" class="pg-chip alvo-toque" ${attr}="${esc(valor)}" aria-pressed="${ligado}">${esc(rotulo)}</button>`
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)
const pct = (parte: number, total: number): number => (total > 0 ? Math.round((parte / total) * 1000) / 10 : 0)

export function formatarPct(valor: number): string {
  if (!Number.isFinite(valor) || valor <= 0) return '0%'
  return Number.isInteger(valor) ? `${valor}%` : `${valor.toFixed(1).replace('.', ',')}%`
}

// ───────────────────────── Adaptador de Conta ─────────────────────────

export function lerMemoriaAjudas(conta: Conta): MemoriaAjudas {
  const c = conta as Conta & ContaComAjudas
  if (typeof c.memoriaAjudas === 'function') {
    const m = c.memoriaAjudas()
    if (m && typeof m === 'object' && Array.isArray(m.eventos)) return m
  }
  return memoriaAjudasVazia()
}

export function lerEstatisticasAjudas(conta: Conta, filtro: FiltroAjudas = {}): EstatisticasAjudas {
  const c = conta as Conta & ContaComAjudas
  if (typeof c.estatisticasAjudas === 'function') {
    try {
      const est = c.estatisticasAjudas(filtro)
      if (
        est
        && typeof est === 'object'
        && est.porFuncao
        && est.filtro?.lang === (filtro.lang ?? '')
        && est.filtro?.nivel === (filtro.nivel ?? '')
      ) {
        return est
      }
    } catch {
      // Fallback para o cálculo puro sobre a memória local.
    }
  }
  return estatisticasAjudas(lerMemoriaAjudas(conta), filtro, conta.partida().registro)
}

export function sincronizarAjudas(conta: Conta, filtro?: FiltroAjudas): Promise<boolean> {
  const c = conta as Conta & ContaComAjudas
  if (typeof c.carregarAjudas !== 'function') return Promise.resolve(false)
  return Promise.resolve(c.carregarAjudas(filtro)).then(r => Boolean(r)).catch(() => false)
}

/** Chamada resumida da área "Ajudas na conversa" no índice do Caderno. */
export function resumoChamadaAjudas(conta: Conta, langAtual: string): string {
  const est = lerEstatisticasAjudas(conta, { lang: langAtual })
  if (est.turnosElegiveis > 0) {
    return `${est.turnosAssistidos}/${est.turnosElegiveis} turnos assistidos (${formatarPct(est.percentualTurnosAssistidos)})`
  }
  if (est.usosEfetivos > 0) {
    return `${est.usosEfetivos} uso(s) efetivo(s) · ${est.turnosAssistidos} turno(s)`
  }
  const geral = lerEstatisticasAjudas(conta, {})
  if (geral.turnosElegiveis > 0) {
    return `${geral.turnosAssistidos}/${geral.turnosElegiveis} turnos em todos os idiomas`
  }
  if (geral.usosEfetivos > 0) {
    return `${geral.usosEfetivos} uso(s) em outros idiomas`
  }
  return '0/0 turnos assistidos'
}

// ───────────────────────── Helpers puros de recorte ─────────────────────────

export function idiomasDisponiveisAjudas(
  langAtual: string,
  idiomasComDados: readonly string[],
  suportados: readonly string[] = IDIOMAS_AJUDA_PADRAO,
): string[] {
  const out: string[] = []
  const add = (l: string) => {
    const clean = l.trim()
    if (clean && !out.includes(clean)) out.push(clean)
  }
  add(langAtual)
  for (const l of idiomasComDados) add(l)
  for (const l of suportados) add(l)
  return out
}

export interface EstatisticaSubacaoAjuda {
  subacao: SubacaoAjuda
  funcao: FuncaoAjuda
  usos: number
  turnosDistintos: number
  percentualSobreElegiveis: number
}

/** Breakdown por subação com usos efetivos, turnos distintos e % sobre turnos elegíveis do recorte. */
export function estatisticasPorSubacao(mem: MemoriaAjudas, filtro: FiltroAjudas = {}): EstatisticaSubacaoAjuda[] {
  const casa = (x: { lang: string; nivel: Level }) =>
    (!filtro.lang || x.lang === filtro.lang) && (!filtro.nivel || x.nivel === filtro.nivel)

  const elegiveisSet = new Set(mem.turnosElegiveis.filter(casa).map(t => t.turno))
  const turnosElegiveis = elegiveisSet.size

  const usos = new Map<SubacaoAjuda, number>()
  const funcaoPorSub = new Map<SubacaoAjuda, FuncaoAjuda>()
  const turnosTodos = new Map<SubacaoAjuda, Set<string>>()
  const turnosEleg = new Map<SubacaoAjuda, Set<string>>()

  for (const ev of mem.eventos) {
    if (!casa(ev)) continue
    if (ehFalhaAjuda(ev) || ehAberturaPainel(ev)) continue
    usos.set(ev.subacao, (usos.get(ev.subacao) ?? 0) + 1)
    if (!funcaoPorSub.has(ev.subacao)) funcaoPorSub.set(ev.subacao, ev.funcao)
    if (ev.turno) {
      let sTodos = turnosTodos.get(ev.subacao)
      if (!sTodos) { sTodos = new Set(); turnosTodos.set(ev.subacao, sTodos) }
      sTodos.add(ev.turno)
      if (elegiveisSet.has(ev.turno)) {
        let sEleg = turnosEleg.get(ev.subacao)
        if (!sEleg) { sEleg = new Set(); turnosEleg.set(ev.subacao, sEleg) }
        sEleg.add(ev.turno)
      }
    }
  }

  const ordem = new Map<SubacaoAjuda, number>(SUBACOES_AJUDA.map((s, i) => [s, i]))
  return [...usos.entries()]
    .map(([subacao, total]) => {
      const distintos = turnosElegiveis > 0
        ? (turnosEleg.get(subacao)?.size ?? 0)
        : (turnosTodos.get(subacao)?.size ?? 0)
      return {
        subacao,
        funcao: funcaoPorSub.get(subacao)!,
        usos: total,
        turnosDistintos: distintos,
        percentualSobreElegiveis: pct(distintos, turnosElegiveis),
      }
    })
    .sort((a, b) => b.usos - a.usos || (ordem.get(a.subacao) ?? 0) - (ordem.get(b.subacao) ?? 0))
}

/** Busca uma ocorrência específica pelo `id` e calcula tipo pedagógico + status de recuperação posterior. */
export function buscarOcorrenciaAjuda(
  mem: MemoriaAjudas,
  id: string,
  registro?: RegistroAprendizado,
): OcorrenciaAjuda | null {
  const ev = mem.eventos.find(e => e.id === id)
  if (!ev) return null
  const tipoPedagogico: TipoPedagogicoOcorrencia = ehFalhaAjuda(ev)
    ? 'falha'
    : ehAberturaPainel(ev)
      ? 'abertura_painel'
      : FUNCOES_CONSULTA_INTENCAO.has(ev.funcao) || ev.classe === 'consulta_intencao'
        ? 'consulta_intencao'
        : ev.desfecho === 'enviou'
          ? 'producao_assistida'
          : 'exposicao_forma'
  return {
    evento: ev,
    tipoPedagogico,
    recuperacao: recuperacaoPosteriorDe(ev, registro),
  }
}

// ───────────────────────── Renderizadores puros ─────────────────────────

export interface DadosPainelAjudas {
  langAtual: string
  filtro: { lang: string; nivel: Level | ''; funcao: FuncaoAjuda | '' }
  idiomas: readonly string[]
  est: EstatisticasAjudas
  subacoes: readonly EstatisticaSubacaoAjuda[]
  pagina: PaginaOcorrenciasAjuda
  paginaAtual: number
  agora: number
  nomeIdioma(lang: string): string
  npc(lang: string, id: string, cidade?: string): string
  cidade(lang: string, id: string): string
}

function seloOcorrencia(oc: OcorrenciaAjuda): string {
  const ev = oc.evento
  const selos: string[] = []
  if (oc.recuperacao.recuperou) {
    selos.push('<em class="pg-grau" data-grau="recuperacao">recuperou sozinho</em>')
  }
  if (ev.desfecho === 'descartou') {
    selos.push('<em class="pg-grau" data-grau="nada">descartou</em>')
  } else if (oc.tipoPedagogico === 'producao_assistida') {
    selos.push('<em class="pg-grau" data-grau="apoio">produção assistida</em>')
  } else if (oc.tipoPedagogico === 'exposicao_forma') {
    selos.push('<em class="pg-grau" data-grau="contato">exposição</em>')
  } else if (oc.tipoPedagogico === 'consulta_intencao') {
    selos.push('<em class="pg-grau" data-grau="intencao">intenção</em>')
  }
  return selos.join('')
}

/** Tela principal da área "Ajudas na conversa": filtros, métricas honestas, breakdowns e lista de ocorrências. */
export function renderPainelAjudas(d: DadosPainelAjudas): string {
  const { est, filtro } = d
  const nomeLang = (l: string) => cap(d.nomeIdioma(l) || langDisplayName(l))

  const chipsIdioma = [
    chip('data-ajuda-lang', '', 'Todos os idiomas', filtro.lang === ''),
    ...d.idiomas.map(l =>
      chip(
        'data-ajuda-lang',
        l,
        l === d.langAtual ? `${nomeLang(l)} (atual)` : nomeLang(l),
        filtro.lang === l,
      ),
    ),
  ].join('')

  const chipsNivel = [
    chip('data-ajuda-nivel', '', 'Todos', filtro.nivel === ''),
    ...LEVELS.map(n => chip('data-ajuda-nivel', n, n, filtro.nivel === n)),
  ].join('')

  const desfechosEfetivos = (['enviou', 'editou', 'inseriu', 'consultou', 'descartou'] as const)
    .filter(k => est.porDesfecho[k] > 0)
    .map(k => `${DESFECHO_AJUDA_ROTULO[k].toLowerCase()}: ${est.porDesfecho[k]}`)
    .join(' · ')

  const linhasFuncoes = FUNCOES_AJUDA.map(f => {
    const fn = est.porFuncao[f]
    const meta = FUNCAO_AJUDA_META[f]
    const ativa = filtro.funcao === f
    const detalheTipo = meta.tipo === 'intencao'
      ? `intenção (${fn.consultasIntencao})`
      : `exposição (${fn.exposicoesForma}) · assistida (${fn.producoesAssistidas}) · recuperou depois (${fn.recuperacoesPosteriores})`
    const descartouTxt = fn.desfechos.descartou ? ` · descartou (${fn.desfechos.descartou})` : ''
    const largura = Math.min(100, Math.max(0, Math.round(fn.percentualSobreElegiveis)))
    return `<li class="pg-aj-funcao" data-funcao="${f}" data-tipo="${meta.tipo}">
      <button type="button" class="pg-aj-funcao-btn alvo-toque" data-ajuda-funcao="${f}" aria-pressed="${ativa}" data-k="ajf-${f}">
        <span class="pg-aj-funcao-topo"><b>${esc(meta.titulo)}</b> <em class="pg-grau" data-grau="${meta.tipo === 'intencao' ? 'intencao' : 'apoio'}">${meta.tipo === 'intencao' ? 'intenção' : 'forma'}</em></span>
        <small class="pg-aj-funcao-nums">${fn.usos} uso(s) efetivo(s) · ${fn.turnosDistintos} turno(s) distinto(s) · ${esc(formatarPct(fn.percentualSobreElegiveis))} dos elegíveis</small>
        <span class="pg-barra" role="img" aria-label="${esc(formatarPct(fn.percentualSobreElegiveis))} dos turnos elegíveis"><i style="width:${largura}%"></i></span>
        <small class="pg-aj-funcao-det">${esc(detalheTipo + descartouTxt)}</small>
      </button></li>`
  }).join('')

  const linhasSubacoes = d.subacoes.length
    ? `<ul class="pg-lista-simples pg-aj-subacoes">${d.subacoes.map(s => `<li class="pg-aj-subacao" data-subacao="${s.subacao}">
        <span class="pg-aj-sub-rot">${esc(SUBACAO_AJUDA_ROTULO[s.subacao])}</span>
        <small>${s.usos} uso(s) efetivo(s) · ${s.turnosDistintos} turno(s) distinto(s) · ${esc(formatarPct(s.percentualSobreElegiveis))} dos elegíveis</small>
      </li>`).join('')}</ul>`
    : '<p class="pg-vazio">Nenhuma subação efetiva registrada neste recorte.</p>'

  const linhasOcorrencias = d.pagina.ocorrencias.map(oc => {
    const ev = oc.evento
    const meta = FUNCAO_AJUDA_META[ev.funcao]
    const resumoTexto = ev.trechoOuIntencao || ev.pistaRevelada || ev.falaMotivadora || SUBACAO_AJUDA_ROTULO[ev.subacao]
    const quem = ev.npc ? d.npc(ev.lang, ev.npc, ev.cidade) : ''
    const onde = ev.cidade ? d.cidade(ev.lang, ev.cidade) : ''
    const contexto = [
      dataCurta(ev.t),
      nomeLang(ev.lang),
      ev.nivel,
      quem,
      onde,
      DESFECHO_AJUDA_ROTULO[ev.desfecho],
    ].filter(Boolean).join(' · ')
    return `<li><button type="button" class="pg-linha alvo-toque" data-ir="ocorrencia-ajuda" data-id="${esc(ev.id)}" data-k="aj-${esc(ev.id)}">
      <span class="pg-rot">${esc(meta.titulo)}: <span class="pg-aj-resumo" dir="auto">${esc(resumoTexto.slice(0, 88))}</span></span>
      <small>${esc(contexto)}</small>
      ${seloOcorrencia(oc)}
    </button></li>`
  }).join('')

  const totalPaginas = Math.max(1, Math.ceil(d.pagina.total / POR_PAGINA_AJUDAS))
  const paginacao = d.pagina.total > POR_PAGINA_AJUDAS
    ? `<p class="pg-pag" data-montadas="${d.pagina.ocorrencias.length}">
        <button type="button" class="pg-mini alvo-toque" data-ajuda-pagina="${d.paginaAtual - 1}" data-k="aj-pag-ant"${d.paginaAtual <= 0 ? ' disabled' : ''}>‹ Anterior</button>
        <span>Página ${d.paginaAtual + 1} de ${totalPaginas} · ${d.pagina.total} ocorrência(s)</span>
        <button type="button" class="pg-mini alvo-toque" data-ajuda-pagina="${d.paginaAtual + 1}" data-k="aj-pag-prox"${d.paginaAtual >= totalPaginas - 1 ? ' disabled' : ''}>Próxima ›</button></p>`
    : ''

  const avisoFiltroFuncao = filtro.funcao
    ? `<p class="pg-nota pg-aj-filtro-ativo">Mostrando ocorrências de <b>${esc(FUNCAO_AJUDA_META[filtro.funcao].titulo)}</b>. <button type="button" class="pg-mini alvo-toque" data-ajuda-funcao="" data-k="ajf-limpar">Mostrar todas</button></p>`
    : ''

  return `<section class="pg-ajudas" data-filtro-lang="${esc(filtro.lang)}" data-filtro-nivel="${esc(filtro.nivel)}">
    <div class="pg-chips" role="group" aria-label="idioma">${chipsIdioma}</div>
    <div class="pg-chips" role="group" aria-label="nível">${chipsNivel}</div>

    <dl class="pg-numeros" aria-label="Resumo de turnos e usos efetivos">
      <div data-metrica="turnos-elegiveis"><dt>Turnos elegíveis</dt><dd>${est.turnosElegiveis}</dd></div>
      <div data-metrica="turnos-assistidos"><dt>Turnos assistidos</dt><dd>${est.turnosAssistidos} <small>${esc(formatarPct(est.percentualTurnosAssistidos))} dos elegíveis · 2+ ajudas no mesmo turno = 1 turno</small></dd></div>
      <div data-metrica="usos-efetivos"><dt>Usos efetivos</dt><dd>${est.usosEfetivos} <small>concluídos no recorte</small></dd></div>
    </dl>

    <h3>Separação pedagógica</h3>
    <dl class="pg-numeros" aria-label="Separação pedagógica">
      <div data-metrica="consultas-intencao"><dt>Consultas de intenção</dt><dd>${est.consultasIntencao} <small>só intenção em português</small></dd></div>
      <div data-metrica="exposicoes-forma"><dt>Exposições à forma</dt><dd>${est.exposicoesForma} <small>forma no idioma-alvo vista</small></dd></div>
      <div data-metrica="producoes-assistidas"><dt>Produções assistidas</dt><dd>${est.producoesAssistidas} <small>enviou após ver forma</small></dd></div>
      <div data-metrica="recuperacoes-posteriores"><dt>Recuperação independente posterior</dt><dd>${est.recuperacoesIndependentesPosteriores} <small>${est.itensRecuperadosPosteriores.length ? `${est.itensRecuperadosPosteriores.length} item(ns) sem ajuda depois` : 'uso autônomo em turno posterior'}</small></dd></div>
    </dl>
    <p class="pg-aj-aviso">${esc(NOTA_HONESTIDADE_AJUDAS)}</p>

    <h3>Painel, falhas e desfechos</h3>
    <dl class="pg-numeros" aria-label="Aberturas, falhas e usos efetivos">
      <div data-metrica="aberturas-painel"><dt>Aberturas do painel</dt><dd>${est.aberturasPainel} <small>fora dos usos efetivos</small></dd></div>
      <div data-metrica="falhas"><dt>Falhas</dt><dd>${est.falhas} <small>fora dos usos concluídos</small></dd></div>
      <div data-metrica="descartou"><dt>Descartes / abandonos</dt><dd>${est.porDesfecho.descartou} <small>consultou e não enviou</small></dd></div>
    </dl>
    ${desfechosEfetivos ? `<p class="pg-nota">Desfechos dos usos efetivos: ${esc(desfechosEfetivos)}.</p>` : ''}

    <h3>Por função</h3>
    <p class="pg-nota">Toque numa função para filtrar as ocorrências abaixo. Duas ajudas no mesmo turno contam 1 em cada função e 1 turno assistido no total.</p>
    <ul class="pg-lista-simples pg-aj-funcoes">${linhasFuncoes}</ul>

    <h3>Por subação</h3>
    ${linhasSubacoes}

    <h3>Ocorrências para rever (${d.pagina.total})</h3>
    ${avisoFiltroFuncao}
    <ul class="pg-lista-simples pg-aj-ocorrencias" data-montadas="${d.pagina.ocorrencias.length}">${linhasOcorrencias || '<li class="pg-vazio">Nenhuma ocorrência efetiva neste recorte. Use o tradutor ou "Me ajuda a responder" numa conversa livre para rever aqui e praticar depois.</li>'}</ul>
    ${paginacao}
  </section>`
}

export interface DadosDetalheOcorrencia {
  ocorrencia: OcorrenciaAjuda
  agora: number
  nomeIdioma: string
  nomeNpc: string
  nomeCidade: string
  npcParaProcurar: { id: string; nome: string } | null
}

/** Tela de detalhe de uma ocorrência (`{ t: 'ocorrencia-ajuda', id }`) com revisão completa e botão de prática. */
export function renderDetalheOcorrenciaAjuda(d: DadosDetalheOcorrencia): string {
  const oc = d.ocorrencia
  const ev = oc.evento
  const meta = FUNCAO_AJUDA_META[ev.funcao]
  const hora = new Date(ev.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  const cenaOuMissao = [ev.missao, ev.cena && ev.cena !== ev.missao ? ev.cena : ''].filter(Boolean).join(' · ')

  const blocoRec = oc.recuperacao.recuperou
    ? `<div class="pg-aj-rec" data-status="recuperou">
        <p><b>Recuperação independente posterior confirmada</b></p>
        <p>Você retomou sem ajuda ${oc.recuperacao.total} vez(es)${oc.recuperacao.primeiraEm ? ` a partir de ${dataCurta(oc.recuperacao.primeiraEm)}` : ''}${oc.recuperacao.npc ? ` (${esc(oc.recuperacao.npc)})` : ''}.</p>
        ${oc.recuperacao.trecho ? `<p class="pg-trecho">«${alvo(oc.recuperacao.trecho, ev.lang)}»</p>` : ''}
      </div>`
    : oc.tipoPedagogico === 'consulta_intencao'
      ? `<div class="pg-aj-rec" data-status="intencao">
          <p><b>Consulta de intenção</b></p>
          <p>Esta ajuda tratou apenas da intenção em português e não revelou forma no idioma-alvo.</p>
        </div>`
      : `<div class="pg-aj-rec" data-status="pendente">
          <p><b>Ainda sem recuperação independente posterior</b></p>
          <p>${esc(NOTA_HONESTIDADE_AJUDAS)}</p>
        </div>`

  return `<article class="pg-ficha pg-aj-detalhe" data-ocorrencia-id="${esc(ev.id)}">
    <h3 class="pg-ficha-titulo">${esc(meta.titulo)}</h3>
    <p class="pg-ficha-sub">${esc(SUBACAO_AJUDA_ROTULO[ev.subacao])} · ${esc(cap(d.nomeIdioma))} · ${esc(ev.nivel)} ${seloOcorrencia(oc)}</p>

    <dl class="pg-numeros um">
      <div><dt>Data</dt><dd>${dataCurta(ev.t)} às ${esc(hora)} · ${esc(haQuanto(ev.t, d.agora))}</dd></div>
      <div><dt>Cidade</dt><dd>${esc(d.nomeCidade || ev.cidade || '—')}</dd></div>
      <div><dt>Morador (NPC)</dt><dd>${esc(d.nomeNpc || ev.npc || '—')}</dd></div>
      ${cenaOuMissao ? `<div><dt>Cena / Missão</dt><dd>${esc(cenaOuMissao)}</dd></div>` : ''}
      <div><dt>Desfecho</dt><dd>${esc(DESFECHO_AJUDA_ROTULO[ev.desfecho])}</dd></div>
      <div><dt>Classificação pedagógica</dt><dd>${esc(TIPO_PEDAGOGICO_ROTULO[oc.tipoPedagogico])}</dd></div>
    </dl>

    <h4>Situação original</h4>
    <dl class="pg-numeros um">
      <div><dt>Fala que motivou a ajuda</dt><dd>${ev.falaMotivadora ? `«${alvo(ev.falaMotivadora, ev.lang)}»` : '—'}</dd></div>
      <div><dt>Trecho ou intenção trabalhada</dt><dd><span dir="auto">${esc(ev.trechoOuIntencao || '—')}</span></dd></div>
      ${ev.pistaRevelada ? `<div><dt>Pista revelada</dt><dd>${alvo(ev.pistaRevelada, ev.lang)}</dd></div>` : ''}
    </dl>

    <h4>Recuperação independente posterior</h4>
    ${blocoRec}

    <div class="pg-acoes">
      <button type="button" class="pg-botao alvo-toque" data-acao="praticar-ajuda" data-id="${esc(ev.id)}" data-k="praticar-ajuda">Praticar em outra situação</button>
      ${d.npcParaProcurar ? `<button type="button" class="pg-botao sec alvo-toque" data-acao="procurar" data-npc="${esc(d.npcParaProcurar.id)}" data-k="procurar">Procurar ${esc(d.npcParaProcurar.nome)} na cidade</button>` : ''}
    </div>
  </article>`
}
