// 📒 Meu progresso (07/12): o Caderno onde dá vontade de ficar. Oito áreas, uma tela por vez no celular
// (índice → lista filtrável → ficha → exemplo ou prática), tudo lido da conta no aparelho (ui/conta.ts).
// Navegar e praticar não chamam modelo: a resposta é conferida pelo motor (core/conversa/fontes.ts).
// As funções `render*` são puras (HTML em texto) e testadas sem navegador; `criarProgresso` liga os toques.
import { avaliarPratica, evidenciaDeRevelar, situacaoDeLacuna, situacoesPara, type ResultadoPratica, type Situacao } from '../core/conversa/fontes.ts'
import {
  APOIO_PT, comoSabe, consultar, consultaVazia, dataCurta, explicarMarco, GRAU_ROTULO, haQuanto, linhasDeHabilidade, linhasDeObjetivos, linhasDeRevisao,
  linhasDoRepertorio, MARCO_ROTULO, outrosJeitos, percursoDoIdioma, POR_PAGINA, TIPO_ROTULO, type Consulta, type Linha, type LinhaObjetivo, type LinhaRevisao, type TipoLinha,
} from '../core/conversa/consulta.ts'
import { idVariante } from '../core/conversa/adaptacao.ts'
import { paginaDoHistorico, type DetalheItem, type Episodio, type Exemplo, type Grau, type Indice } from '../core/conversa/livro.ts'
import { gerarPraticaDeOcorrencia, listarOcorrenciasAjuda, type FuncaoAjuda } from '../core/conversa/memoria-ajudas.ts'
import { niveisPorItem } from '../core/conversa/motor.ts'
import type { Evidencia, Ficha, OrigemEvidencia } from '../core/conversa/tipos.ts'
import type { CurriculoIdioma, ItemCurriculo } from '../core/curriculo.ts'
import { avaliarRoteiro, recomendarSuporte, type EstadoJogador, type Roteiro } from '../core/roteiro.ts'
import type { CityContent, Level, Line } from '../core/types.ts'
import type { VocabEntry } from '../core/vocab.ts'
import { ESTADO_ROTULO, type Conta, type EstadoSinc, type PainelConta } from './conta.ts'
import { langDisplayName, rtlAttr } from './direcao-texto.ts'
import {
  buscarOcorrenciaAjuda, estatisticasPorSubacao, idiomasDisponiveisAjudas, lerEstatisticasAjudas, lerMemoriaAjudas,
  POR_PAGINA_AJUDAS, renderDetalheOcorrenciaAjuda, renderPainelAjudas, resumoChamadaAjudas, sincronizarAjudas,
} from './progresso-ajudas.ts'
import { nomeDoLugar, renderRoteiroHtml } from './trilha.ts'
import { esc } from './vocab.ts'

export type Area = 'resumo' | 'fazer' | 'habilidades' | 'repertorio' | 'revisoes' | 'percurso' | 'historico' | 'ajudas'
export const AREAS: readonly { id: Area; titulo: string; sub: string }[] = [
  { id: 'resumo', titulo: 'Resumo', sub: 'o que mudou em 7 e 30 dias' },
  { id: 'fazer', titulo: 'O que consigo fazer', sub: 'objetivos e situações' },
  { id: 'habilidades', titulo: 'Habilidades', sub: 'leitura, escuta, fala, escrita e interação' },
  { id: 'repertorio', titulo: 'Repertório', sub: 'palavras, expressões, construções e variantes' },
  { id: 'revisoes', titulo: 'Revisões e dificuldades', sub: 'o que reencontrar e por quê' },
  { id: 'percurso', titulo: 'Percurso do idioma', sub: 'roteiro por semanas, lições, fonte e onde praticar' },
  { id: 'historico', titulo: 'Histórico', sub: 'episódios pessoais com evidência' },
  { id: 'ajudas', titulo: 'Ajudas na conversa', sub: 'tradutor, apoios, ocorrências e prática' },
]

type Tela =
  | { t: 'indice' }
  | { t: Area }
  | { t: 'ficha'; id: string; sit?: string }
  | { t: 'pratica'; alvo: string; k: number; origem: 'caderno' | 'revisao'; lang?: string }
  | { t: 'episodio'; id: string; lang?: string }
  | { t: 'ocorrencia-ajuda'; id: string }
interface Passo { tela: Tela; rolagem: number; foco: string }

export interface DepsProgresso {
  raiz: HTMLElement
  conta: Conta
  lang(): string
  nomeIdioma(): string
  curriculo(): CurriculoIdioma | undefined
  city(): CityContent | undefined
  fichas(): Record<string, Ficha> | undefined
  nivel(): Level
  /** Palavras que a revisão espaçada pede hoje (vocab.ts). */
  vencidas(): VocabEntry[]
  agora(): number
  /** Aplica a prática na revisão espaçada e no perfil do jogo (ponte.ts) e salva. */
  aoPraticar(evs: Evidencia[], r: ResultadoPratica, sit: Situacao): void
  /** Lookup opcional por idioma/cidade para filtrar ajudas e gerar prática em qualquer idioma da conta. */
  idiomasSuportados?(): readonly string[]
  nomeIdiomaPorLang?(lang: string): string
  curriculoPorLang?(lang: string): CurriculoIdioma | undefined
  cityPorLang?(lang: string, cidade?: string): CityContent | undefined
  fichasPorLang?(lang: string, cidade?: string): Record<string, Ficha> | undefined
  /** Toca o áudio gravado da fala, se existir. */
  temAudio?(l: Line): boolean
  tocar?(l: Line): void
  /** Roteiro A1→B1 do idioma e o estado do jogo (flags, itens, perfil, vocabulário): mostrado no Percurso, nunca tranca. */
  roteiro?(): { roteiro: Roteiro; estado: EstadoJogador; cidades: Record<string, CityContent | undefined>; cidadeAtual?: string } | undefined
  /** Leva o herói até o morador (fecha o Caderno). Devolve false se ele não está na rua. */
  irAteMorador?(npc: string): boolean
  aoFechar?(): void
}

const alvo = (texto: string, lang: string) => `<span class="pg-alvo" lang="${esc(lang)}"${rtlAttr(lang)}>${esc(texto)}</span>`
const selo = (g: Grau | null) => `<em class="pg-grau" data-grau="${g ?? 'nada'}">${g ? GRAU_ROTULO[g] : 'ainda não'}</em>`
const chip = (attr: string, valor: string, rotulo: string, ligado: boolean) => `<button type="button" class="pg-chip alvo-toque" ${attr}="${esc(valor)}" aria-pressed="${ligado}">${esc(rotulo)}</button>`
const ORIGEM_ROTULO: Record<OrigemEvidencia, string> = { conversa: 'Conversa', missao: 'Missão', caderno: 'Caderno', revisao: 'Revisão' }
const CANAL_ROTULO: Record<string, string> = { escrita: 'por escrito', fala: 'falando', escolha: 'tocando numa opção', leitura: 'lendo', escuta: 'ouvindo' }

export interface InfoSincronia {
  /** Quantos aparelhos estão ligados à conta (0 quando ainda sem conta). */
  aparelhos?: number
  /** Nome do último aparelho que atualizou o progresso na conta. */
  ultimoAparelho?: string | null
  /** Nome deste aparelho, para distinguir progresso vindo deste aparelho vs de outro. */
  esteAparelho?: string
  /** De onde vêm os números exibidos agora (`'conta'` ou `'aparelho'`). */
  origem?: 'conta' | 'aparelho'
  /** Conta reconhecida automaticamente pelo Cloudflare Access. */
  identidadeAtiva?: boolean
  erro?: string | null
}

function tempoRelativoSinc(t: number, agora: number): string {
  const seg = Math.max(0, Math.floor((agora - t) / 1000))
  if (seg < 60) return seg <= 5 ? 'há instantes' : `há ${seg} s`
  const min = Math.floor(seg / 60)
  if (min < 60) return `há ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `há ${h} h`
  const d = Math.floor(h / 24)
  return `há ${d} ${d === 1 ? 'dia' : 'dias'}`
}

function textoAparelhos(n: number): string {
  return n > 0 ? `${n} ${n === 1 ? 'aparelho' : 'aparelhos'}` : ''
}

function origemSinc(estado: EstadoSinc, info?: InfoSincronia): string {
  if (estado === 'aparelho' || info?.origem === 'aparelho') return 'deste aparelho'
  const ult = info?.ultimoAparelho?.trim()
  if (ult) {
    if (info?.esteAparelho && ult === info.esteAparelho) return 'da conta (deste aparelho)'
    return `da conta · último: ${ult}`
  }
  return 'da conta'
}

/** Barra de estado da sincronia: estado real, tempo relativo, aparelhos, origem do progresso e acesso. */
export function renderSincronia(
  estado: EstadoSinc,
  pendentes: number,
  sincronizadoEm: number,
  agora: number,
  info?: InfoSincronia,
): string {
  const apTxt = textoAparelhos(info?.aparelhos ?? 0)
  const acesso = info?.identidadeAtiva ? ' · reconhecido pelo acesso' : ''
  if (estado === 'sincronizado') {
    const quando = sincronizadoEm ? tempoRelativoSinc(sincronizadoEm, agora) : ''
    const titulo = [
      quando ? `${ESTADO_ROTULO.sincronizado} ${quando}` : ESTADO_ROTULO.sincronizado,
      apTxt,
    ].filter(Boolean).join(' · ')
    const detalhe = `progresso ${origemSinc(estado, info)}${acesso}`
    return `<i aria-hidden="true"></i><b>${esc(titulo)}</b><small>${esc(detalhe)}</small>`
  }
  const partes: string[] = []
  if (estado === 'aguardando') {
    partes.push(pendentes > 0 ? `${pendentes} tentativa(s) na fila deste aparelho` : 'alterações deste aparelho aguardando envio')
    if (apTxt) partes.push(apTxt)
    partes.push(`progresso ${origemSinc(estado, info)}`)
  } else {
    partes.push('progresso deste aparelho')
    partes.push('ainda sem ligação com a conta')
  }
  if (info?.erro) partes.push(info.erro)
  const detalhe = `${partes.join(' · ')}${acesso}`
  return `<i aria-hidden="true"></i><b>${ESTADO_ROTULO[estado]}</b><small>${esc(detalhe)}</small><button type="button" class="pg-mini alvo-toque" data-acao="sincronizar">Sincronizar agora</button>`
}

/** Seção para ligar outro aparelho: informa quando o acesso automático está ativo e mantém o código como alternativa. */
export function renderLigarConta(identidadeAtiva = false): string {
  const aviso = identidadeAtiva
    ? '<p class="pg-nota">Conta reconhecida automaticamente pelo seu acesso. Outro navegador ou app com o mesmo acesso entra direto; o código de 6 caracteres continua como alternativa.</p>'
    : ''
  return `<details class="pg-sabe pg-ligar"><summary class="alvo-toque" data-k="ligar">Usar esta conta em outro aparelho</summary>
      ${aviso}
      <button type="button" class="pg-mini alvo-toque" data-acao="codigo">Gerar código para o outro aparelho</button>
      <form data-form="vincular"><input name="c" maxlength="8" placeholder="tenho um código" autocomplete="off" autocapitalize="characters" aria-label="código do outro aparelho"><button type="submit" class="pg-mini alvo-toque">Ligar</button></form>
      <p class="pg-nota" data-ligar-msg role="status"></p></details>`
}

/** Índice de áreas: oito botões com o que há dentro de cada uma. */
export function renderIndice(chamadas: Record<Area, string>, atual: string): string {
  return AREAS.map(a => `<button type="button" class="pg-area alvo-toque" data-area="${a.id}" data-k="area-${a.id}" aria-current="${atual === a.id}"><b>${esc(a.titulo)}</b><small>${esc(a.sub)}</small><span>${esc(chamadas[a.id] ?? '')}</span></button>`).join('')
}

export function renderResumo(p: PainelConta, dias: 7 | 30, o: { lang: string; rotulo(id: string): string; npc(id: string): string; pendentes: number; oportunidade: string }): string {
  const r = p.resumo[dias]
  const porOrigem = (Object.entries(r.porOrigem) as [OrigemEvidencia, number][]).filter(([, n]) => n > 0).map(([k, n]) => `${ORIGEM_ROTULO[k].toLowerCase()} ${n}`).join(' · ')
  const conquistas = r.conquistas.map(c => `<li class="pg-conquista">
      <button type="button" class="pg-linha alvo-toque" data-ir="ficha" data-id="${esc(c.item)}" data-k="cq-${esc(c.item)}-${c.marco}"><span class="pg-rot">${alvo(o.rotulo(c.item), o.lang)}</span><small>${esc(MARCO_ROTULO[c.marco])} · ${dataCurta(c.m.t)}</small></button>
      <details class="pg-sabe"><summary class="alvo-toque">Como o jogo sabe?</summary><p>${esc(explicarMarco(c.marco, c.m, o.npc))}</p>${c.m.trecho ? `<p class="pg-trecho">«${alvo(c.m.trecho, o.lang)}»</p>` : ''}</details></li>`).join('')
  return `<div class="pg-periodo" role="group" aria-label="período">${chip('data-periodo', '7', '7 dias', dias === 7)}${chip('data-periodo', '30', '30 dias', dias === 30)}</div>
    ${p.origem === 'aparelho' ? '<p class="pg-nota">Números deste aparelho (a conta ainda não respondeu).</p>' : ''}
    ${o.pendentes ? `<p class="pg-nota">${o.pendentes} tentativa(s) deste aparelho aguardam sincronização.</p>` : ''}
    <dl class="pg-numeros">
      <div><dt>Dias com prática</dt><dd>${r.diasAtivos} de ${dias}</dd></div>
      <div><dt>Tentativas</dt><dd>${r.tentativas}${porOrigem ? ` <small>${esc(porOrigem)}</small>` : ''}</dd></div>
      <div><dt>Disse sozinho pela 1ª vez</dt><dd>${r.novos[2]}</dd></div>
      <div><dt>Usou em outro contexto pela 1ª vez</dt><dd>${r.novos[3]}</dd></div>
      <div><dt>Lembrou depois de sete dias</dt><dd>${r.lembrou7}</dd></div>
      <div><dt>Primeiros contatos</dt><dd>${r.novos[0]}</dd></div>
    </dl>
    <h3>O que mudou</h3>
    ${conquistas ? `<ul class="pg-lista-simples">${conquistas}</ul>` : `<p class="pg-vazio">Nada novo nestes ${dias} dias. ${esc(o.oportunidade)}</p>`}`
}

/** Linha de uma coleção: o rótulo no idioma, o sentido e o grau. Só a página pedida é montada. */
export function renderLinhas(linhas: readonly (Linha | LinhaObjetivo)[], lang: string): string {
  return linhas.map(l => {
    const obj = 'chaveId' in l
    return `<li><button type="button" class="pg-linha alvo-toque" data-ir="ficha" data-id="${esc(obj ? l.objetivo : l.id)}"${obj && l.chaveId !== l.objetivo ? ` data-sit="${esc(l.chaveId)}"` : ''} data-k="l-${esc(obj ? l.chaveId : l.id)}">
      <span class="pg-rot">${obj ? esc(l.rotulo) : alvo(l.rotulo, lang)}</span><small>${esc(obj ? l.detalhe : l.pt)}</small>${selo(l.grau)}${l.lembrou ? '<em class="pg-grau" data-grau="lembrou">7+ dias</em>' : ''}</button></li>`
  }).join('')
}

export function renderPaginacao(total: number, pagina: number, paginas: number, montadas: number): string {
  return `<p class="pg-pag" data-montadas="${montadas}"><button type="button" class="pg-mini alvo-toque" data-pagina="${pagina - 1}" data-k="pag-ant"${pagina <= 0 ? ' disabled' : ''}>‹ Anterior</button>
    <span>Página ${pagina + 1} de ${paginas} · ${total} ${total === 1 ? 'item' : 'itens'}</span>
    <button type="button" class="pg-mini alvo-toque" data-pagina="${pagina + 1}" data-k="pag-prox"${pagina >= paginas - 1 ? ' disabled' : ''}>Próxima ›</button></p>`
}

/** Busca e filtros de uma coleção. O campo aceita qualquer escrita (kana, hanzi, árabe) e a direção acompanha o texto. */
export function renderFiltros(area: 'fazer' | 'repertorio', c: Consulta, lang: string): string {
  const tipos: [TipoLinha | '', string][] = [['', 'Tudo'], ['palavra', TIPO_ROTULO.palavra], ['expressao', TIPO_ROTULO.expressao], ['construcao', TIPO_ROTULO.construcao], ['variante', TIPO_ROTULO.variante]]
  const graus: [Consulta['grau'], string][] = area === 'repertorio'
    ? [['', 'Qualquer estado'], ['recuperacao', 'Sozinho'], ['apoio', 'Com apoio'], ['contato', 'Só vi'], ['lembrou', 'Lembrei após 7+ dias']]
    : [['', 'Tudo'], ['recuperacao', 'Sozinho'], ['apoio', 'Com apoio'], ['contato', 'Só vi'], ['nada', 'Ainda não']]
  return `<label class="pg-busca"><span>Buscar</span><input type="search" data-busca value="${esc(c.q)}" placeholder="${area === 'repertorio' ? 'palavra, sentido ou forma' : 'situação ou objetivo'}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search" dir="auto" lang="${esc(lang)}" data-k="busca"></label>
    ${area === 'repertorio' ? `<div class="pg-chips" role="group" aria-label="tipo">${tipos.map(([v, r]) => chip('data-tipo', v, r, c.tipo === v)).join('')}</div>` : ''}
    <div class="pg-chips" role="group" aria-label="estado">${graus.map(([v, r]) => chip('data-grau-filtro', v, r, c.grau === v)).join('')}</div>`
}

const apoiosTexto = (apoios: readonly string[]) => (apoios.length ? `com apoio (${apoios.map(a => APOIO_PT[a] ?? a).join('; ')})` : 'sem ajuda')

/** Um exemplo concreto: a frase, com quem, quando, por onde entrou e com que apoio; a reformulação ao lado, se houve. */
export function renderExemplo(x: Exemplo, o: { lang: string; agora: number; npc(id: string): string }): string {
  const quem = x.npc && x.npc !== 'caderno' ? `com ${o.npc(x.npc)}` : 'no Caderno'
  const meu = x.grau !== 'contato' || x.acao === 'escreveu' || x.acao === 'falou'
  return `<li class="pg-exemplo" data-grau="${x.grau}">
    ${x.natural ? `<div class="pg-lado"><p><small>Você escreveu</small>${alvo(x.trecho, o.lang)}</p><p><small>Forma natural</small>${alvo(x.natural, o.lang)}</p></div>` : `<p class="pg-trecho">${meu ? '' : '<small>fala do morador</small> '}«${alvo(x.trecho, o.lang)}»</p>`}
    <small>${esc(quem)} · ${haQuanto(x.t, o.agora)} · ${CANAL_ROTULO[x.canal] ?? x.canal} · ${esc(x.grau === 'contato' ? (x.acao === 'revelou' ? 'resposta revelada' : 'contato') : apoiosTexto(x.apoios))}${x.juiz === 'modelo' ? ' · o morador entendeu a intenção' : ''}</small>
    <button type="button" class="pg-mini alvo-toque" data-ir="episodio" data-id="${esc(x.tentativa)}" data-k="ex-${esc(x.ev)}">Ver o episódio</button></li>`
}

export interface DadosFicha {
  id: string
  lang: string
  agora: number
  item?: ItemCurriculo
  /** Situação de um morador, quando a ficha foi aberta por ela (o selo é o da situação: objetivo OU expressão). */
  situacao?: { rotulo: string; npc: string; npcNome: string; grau: Grau | null }
  rotulo: string
  pt: string
  indice: Indice
  detalhe: DetalheItem | null
  /** Exemplos das expressões que servem ao objetivo (ficha de objetivo). */
  exemplosDasExpressoes: Exemplo[]
  expressoes: { id: string; rotulo: string; grau: Grau | null }[]
  objetivos: { id: string; titulo: string }[]
  jeitos: { orig: string; pt: string; de: string }[]
  /** Moradores e cenas onde isto se pratica nesta cidade. */
  onde: string[]
  npcParaProcurar: { id: string; nome: string } | null
  carregando: boolean
  npc(id: string): string
}

export function renderFicha(d: DadosFicha): string {
  const it = d.indice[d.id]
  const grau: Grau | null = d.situacao ? d.situacao.grau : it ? (it.n[3] ? 'reutilizacao' : it.n[2] ? 'recuperacao' : it.n[1] ? 'apoio' : 'contato') : null
  const objetivo = d.id.includes('.can.')
  // A mesma frase pode provar coisas diferentes (o objetivo com apoio, a expressão sozinho): mostra-se uma vez,
  // pelo que ela provou de mais forte; a ficha de cada item guarda a evidência dele.
  const forca = (g: Grau) => ['contato', 'apoio', 'recuperacao', 'reutilizacao'].indexOf(g)
  const exemplos = [...(d.detalhe?.exemplos ?? []), ...d.exemplosDasExpressoes].sort((a, b) => forca(b.grau) - forca(a.grau) || b.t - a.t)
  const vistos = new Set<string>()
  const unicos = exemplos.filter(x => !vistos.has(x.tentativa + x.trecho) && vistos.add(x.tentativa + x.trecho)).sort((a, b) => Number(b.grau !== 'contato') - Number(a.grau !== 'contato') || b.t - a.t).slice(0, 8)
  const outras = (d.item?.formas ?? []).slice(1, 6)
  return `<article class="pg-ficha">
    <h3 class="pg-ficha-titulo">${objetivo ? esc(d.situacao?.rotulo ?? d.rotulo) : alvo(d.rotulo, d.lang)}</h3>
    <p class="pg-ficha-sub">${esc(objetivo ? (d.situacao ? `com ${d.situacao.npcNome} · ${d.rotulo}` : 'objetivo comunicativo') : d.pt)} ${selo(grau)}${(it?.i ?? 0) >= 7 ? '<em class="pg-grau" data-grau="lembrou">lembrou após 7+ dias</em>' : ''}</p>
    ${outras.length ? `<p class="pg-formas"><small>também:</small> ${outras.map(f => alvo(f, d.lang)).join(' · ')}</p>` : ''}
    <details class="pg-sabe"><summary class="alvo-toque" data-k="sabe">Como o jogo sabe?</summary>
      ${d.situacao ? `<p>A situação conta como feita ${grau === 'recuperacao' || grau === 'reutilizacao' ? 'sozinho porque' : 'sozinho quando'} o objetivo ou uma expressão dele ${grau === 'recuperacao' || grau === 'reutilizacao' ? 'saiu' : 'sair'} de você sem apoio${d.expressoes.some(e => e.grau === 'recuperacao' || e.grau === 'reutilizacao') ? `: ${d.expressoes.filter(e => e.grau === 'recuperacao' || e.grau === 'reutilizacao').map(e => `«${alvo(e.rotulo, d.lang)}»`).join(', ')}` : ''}.</p><p class="pg-nota">Do objetivo em si, o registro é:</p>` : ''}
      <ul>${comoSabe(it, d.detalhe, d.npc).map(l => `<li>${esc(l)}</li>`).join('')}</ul>
      ${objetivo ? '<p class="pg-nota">Objetivo resolvido não prova cada palavra: cada expressão tem a própria ficha, com a própria evidência.</p>' : ''}</details>
    <details class="pg-secao" open><summary class="alvo-toque" data-k="onde-encontrei">Onde encontrei isso?</summary>
      ${unicos.length ? `<ul class="pg-lista-simples">${unicos.map(x => renderExemplo(x, d)).join('')}</ul>` : `<p class="pg-vazio">${d.carregando ? 'Buscando seus exemplos na conta…' : 'Ainda sem exemplo seu guardado.'}${d.onde.length ? ` Onde aparece: ${esc(d.onde.join(', '))}.` : ''}</p>`}</details>
    <details class="pg-secao"${d.jeitos.length ? '' : ' hidden'}><summary class="alvo-toque" data-k="outro-jeito">De que outro jeito posso dizer?</summary>
      <ul class="pg-lista-simples">${d.jeitos.map(j => `<li class="pg-jeito">${alvo(j.orig, d.lang)}<small>${esc(j.pt)} · ${esc(j.de)}</small></li>`).join('')}</ul></details>
    ${d.expressoes.length ? `<h4>${objetivo ? 'Expressões para isto' : 'Expressões vizinhas'}</h4><ul class="pg-lista-simples">${d.expressoes.map(e => `<li><button type="button" class="pg-linha alvo-toque" data-ir="ficha" data-id="${esc(e.id)}" data-k="e-${esc(e.id)}"><span class="pg-rot">${alvo(e.rotulo, d.lang)}</span>${selo(e.grau)}</button></li>`).join('')}</ul>` : ''}
    ${d.objetivos.length ? `<h4>Serve para</h4><ul class="pg-lista-simples">${d.objetivos.map(o => `<li><button type="button" class="pg-linha alvo-toque" data-ir="ficha" data-id="${esc(o.id)}" data-k="o-${esc(o.id)}"><span class="pg-rot">${esc(o.titulo)}</span></button></li>`).join('')}</ul>` : ''}
    ${d.onde.length ? `<p class="pg-nota">Onde praticar na cidade: ${esc(d.onde.join(', '))}.</p>` : ''}
    <div class="pg-acoes">
      <button type="button" class="pg-botao alvo-toque" data-acao="praticar" data-id="${esc(d.id)}" data-k="tentar">Tentar em outra situação</button>
      ${d.npcParaProcurar ? `<button type="button" class="pg-botao sec alvo-toque" data-acao="procurar" data-npc="${esc(d.npcParaProcurar.id)}" data-k="procurar">Procurar ${esc(d.npcParaProcurar.nome)} na cidade</button>` : ''}
    </div></article>`
}

export interface DadosPratica { sit: Situacao; k: number; total: number; lang: string; nomeNpc: string; temAudio: boolean; revelada: boolean; resultado: ResultadoPratica | null; rotuloAlvo: string; texto: string; procurar: { id: string; nome: string } | null; relacionada: { id: string; rotulo: string } | null }

export function renderRetorno(d: DadosPratica): string {
  const r = d.resultado
  if (!r) return ''
  const aceita = r.aceita ? `«${alvo(r.aceita.orig, d.lang)}»` : ''
  const apoio = r.apoios.map(a => APOIO_PT[a] ?? a).join('; ')
  const texto = r.veredito === 'sozinho' ? `<b>Saiu de você, sem ajuda.</b> ${alvo(d.rotuloAlvo, d.lang)} conta como ${r.grau === 'reutilizacao' ? 'reutilização: você já tinha dito sozinho em outra situação' : 'recuperação por escrito'}.`
    : r.veredito === 'apoio' ? `<b>Certo, com apoio</b> (${esc(apoio)}). Fica como uso com apoio; para contar como recuperação, tente de novo mais tarde, sem a forma à vista.`
      : r.veredito === 'outra-expressao' ? `<b>Resolveu com outras palavras:</b> ${aceita}. A intenção conta; a evidência de ${alvo(d.rotuloAlvo, d.lang)} continua como estava.`
        : d.sit.cloze ? `<b>Ainda não é a palavra da lacuna.</b> Tente de novo mais tarde ou revele a resposta (revelar registra ajuda).`
          : `<b>Não reconheci como resposta para esta situação.</b> Tente de outro jeito ou revele a resposta (revelar registra ajuda).`
  return `<div class="pg-retorno-caixa" data-veredito="${r.veredito}"><p>${texto}</p>${r.feedback ? `<p class="pg-feedback-lacuna">${esc(r.feedback)}</p>` : ''}
    <div class="pg-acoes">
      <button type="button" class="pg-botao alvo-toque" data-acao="continuar" data-k="continuar">Continuar praticando</button>
      <button type="button" class="pg-botao sec alvo-toque" data-ir="episodio" data-id="${esc(r.evidencias[0]?.tentativa ?? '')}" data-k="ver-historico">Ver no histórico</button>
      ${d.relacionada ? `<button type="button" class="pg-botao sec alvo-toque" data-ir="ficha" data-id="${esc(d.relacionada.id)}" data-k="relacionada">Explorar: ${alvo(d.relacionada.rotulo, d.lang)}</button>` : ''}
      ${d.procurar ? `<button type="button" class="pg-botao sec alvo-toque" data-acao="procurar" data-npc="${esc(d.procurar.id)}" data-k="procurar">Procurar ${esc(d.procurar.nome)} na cidade</button>` : ''}
    </div></div>`
}

export function renderPratica(d: DadosPratica): string {
  const s = d.sit
  return `<section class="pg-pratica">
    <p class="pg-passo">Situação ${d.k + 1} de ${d.total} · ${s.tipo === 'cena' ? 'cena da cidade' : s.tipo === 'oportunidade' ? 'pergunta do morador' : s.tipo === 'lacuna' ? 'frase com lacuna' : 'de memória'}</p>
    <p class="pg-pedido">${esc(s.pedido)}</p>
    ${s.cloze ? `<blockquote class="pg-lacuna"><p>${alvo(s.cloze.frase, d.lang)}</p><small>${esc([s.aceitas[0]?.pt, s.cloze.traducao, s.cloze.pista].filter(Boolean).join(' · '))}</small></blockquote>` : ''}
    ${s.deixa ? `<blockquote class="pg-deixa">${d.temAudio ? '<button type="button" class="pg-mini alvo-toque" data-acao="ouvir" aria-label="Ouvir a fala">🔊 Ouvir</button>' : ''}<p>${d.nomeNpc ? `<b>${esc(d.nomeNpc)}</b> ` : ''}${alvo(s.deixa.orig, d.lang)}</p><small>${esc(s.deixa.pt)}</small></blockquote>` : ''}
    <form class="pg-form" data-form="pratica"><label><span>${s.cloze ? 'A palavra que falta' : 'Sua resposta, com as suas palavras'}</span>
      <input name="r" type="text" value="${esc(d.texto)}" maxlength="300" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="text" enterkeyhint="send" lang="${esc(d.lang)}"${rtlAttr(d.lang) || ' dir="auto"'} data-k="resposta"></label>
      <button type="submit" class="pg-botao alvo-toque" data-k="enviar">Enviar</button></form>
    <div class="pg-ajuda">${d.revelada
      ? `<p class="pg-revelada">Resposta: «${alvo(s.aceitas[0]?.orig ?? '', d.lang)}» <small>${esc(s.aceitas[0]?.pt ?? '')}</small></p><button type="button" class="pg-mini alvo-toque" data-acao="copiar" data-k="copiar">Copiar para o campo</button><small>Revelar e copiar ficam registrados como ajuda.</small>`
      : `<button type="button" class="pg-mini alvo-toque" data-acao="revelar" data-k="revelar">Revelar a resposta</button><small>registra ajuda</small>`}</div>
    <div class="pg-retorno" role="status" aria-live="polite">${renderRetorno(d)}</div></section>`
}

export function renderEpisodio(e: Episodio, o: { lang: string; agora: number; npc(id: string): string; rotulo(id: string): string; titulo(id: string): string }): string {
  const quem = e.npc && e.npc !== 'caderno' ? `com ${o.npc(e.npc)}` : 'no Caderno'
  return `<article class="pg-ficha">
    <h3 class="pg-ficha-titulo">${ORIGEM_ROTULO[e.origem]} · ${dataCurta(e.t)}</h3>
    <p class="pg-ficha-sub">${esc(quem)} · ${haQuanto(e.t, o.agora)} · ${new Date(e.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</p>
    ${e.natural ? `<div class="pg-lado"><p><small>Você escreveu</small>${alvo(e.trecho, o.lang)}</p><p><small>Forma natural</small>${alvo(e.natural, o.lang)}</p></div>` : `<p class="pg-trecho">«${alvo(e.trecho, o.lang)}»</p>`}
    <dl class="pg-numeros um">
      <div><dt>O que você fez</dt><dd>${esc(e.acao ?? (e.canal === 'leitura' ? 'leu' : 'respondeu'))} · ${CANAL_ROTULO[e.canal] ?? e.canal}</dd></div>
      <div><dt>Apoio</dt><dd>${esc(e.apoios.length ? e.apoios.map(a => APOIO_PT[a] ?? a).join('; ') : 'nenhum')}</dd></div>
      ${e.pista ? `<div><dt>O que estava à vista</dt><dd>${alvo(e.pista, o.lang)}</dd></div>` : ''}
      ${e.objetivo ? `<div><dt>Objetivo</dt><dd>${esc(o.titulo(e.objetivo))} · ${e.resolveu === false ? 'não resolveu desta vez' : 'resolveu a intenção'}</dd></div>` : ''}
      <div><dt>Onde</dt><dd>${esc(e.onde)}</dd></div>
    </dl>
    <h4>O que este episódio prova</h4>
    <ul class="pg-lista-simples">${e.itens.filter(([id]) => !id.startsWith('m:')).map(([id, g]) => `<li><button type="button" class="pg-linha alvo-toque" data-ir="ficha" data-id="${esc(id)}" data-k="ep-${esc(id)}"><span class="pg-rot">${id.includes('.can.') ? esc(o.titulo(id)) : alvo(o.rotulo(id), o.lang)}</span>${selo(g)}</button></li>`).join('') || '<li class="pg-vazio">Conclusão de missão: fato do jogo, sem evidência de expressão.</li>'}</ul></article>`
}

export function renderHistorico(eps: readonly Episodio[], origem: OrigemEvidencia | '', o: { lang: string; agora: number; npc(id: string): string; temMais: boolean; naConta: boolean; pagina: number }): string {
  const linhas = eps.map(e => `<li><button type="button" class="pg-linha alvo-toque" data-ir="episodio" data-id="${esc(e.id)}" data-k="h-${esc(e.id)}">
      <span class="pg-rot">«${alvo(e.trecho.slice(0, 80), o.lang)}»</span><small>${dataCurta(e.t)} · ${ORIGEM_ROTULO[e.origem]}${e.npc && e.npc !== 'caderno' ? ` · ${esc(o.npc(e.npc))}` : ''} · ${e.acao === 'revelou' ? 'revelou a resposta' : e.acao === 'concluiu' ? 'missão concluída' : CANAL_ROTULO[e.canal] ?? e.canal}</small>
      ${e.acao === 'concluiu' || e.acao === 'revelou' ? '' : selo(e.itens.reduce<Grau | null>((m, [, g]) => (!m || ['contato', 'apoio', 'recuperacao', 'reutilizacao'].indexOf(g) > ['contato', 'apoio', 'recuperacao', 'reutilizacao'].indexOf(m) ? g : m), null))}</button></li>`).join('')
  const origens: [OrigemEvidencia | '', string][] = [['', 'Tudo'], ['conversa', 'Conversa'], ['missao', 'Missões'], ['caderno', 'Caderno'], ['revisao', 'Revisão']]
  return `<div class="pg-chips" role="group" aria-label="origem">${origens.map(([v, r]) => chip('data-origem', v, r, origem === v)).join('')}</div>
    <ul class="pg-lista-simples" data-montadas="${eps.length}">${linhas || '<li class="pg-vazio">Nenhum episódio aqui ainda. Uma conversa, uma cena ou uma prática do Caderno aparece assim que acontece.</li>'}</ul>
    <p class="pg-pag"><button type="button" class="pg-mini alvo-toque" data-hist="-1" data-k="hist-novos"${o.pagina <= 0 ? ' disabled' : ''}>‹ Mais recentes</button><span>Página ${o.pagina + 1}</span>
      <button type="button" class="pg-mini alvo-toque" data-hist="1" data-k="hist-antigos"${o.temMais || o.naConta ? '' : ' disabled'}>Mais antigos ›</button></p>`
}

export function renderRevisoes(linhas: readonly LinhaRevisao[], lang: string, agora: number): string {
  const MOTIVO: Record<LinhaRevisao['motivo'], string> = { erro: 'erro que volta', vencida: 'revisão vencida', apoio: 'só com apoio', esfriando: 'esfriando', 'so-vi': 'só vi' }
  if (!linhas.length) return '<p class="pg-vazio">Nada pedindo reencontro agora. O que você usar com ajuda, errar ou deixar de ver por duas semanas aparece aqui, com o motivo.</p>'
  return `<ul class="pg-lista-simples">${linhas.map(l => `<li class="pg-revisao" data-motivo="${l.motivo}">
      <p><b>${esc(l.pt || 'sem tradução guardada')}</b> <em class="pg-grau" data-grau="${l.motivo === 'erro' ? 'erro' : 'apoio'}">${MOTIVO[l.motivo]}</em>${l.quando > agora ? ` <small>volta ${dataCurta(l.quando)}</small>` : ''}</p>
      <p class="pg-nota">${esc(l.porque)}</p>
      <details class="pg-sabe" data-ver="${esc(l.item ?? l.id)}"><summary class="alvo-toque" data-k="ver-${esc(l.id)}">Ver a forma (conta como apoio se praticar em seguida)</summary><p>${alvo(l.rotulo, lang)}</p></details>
      <div class="pg-acoes"><button type="button" class="pg-botao alvo-toque" data-acao="praticar" data-origem="revisao" data-id="${esc(l.item ?? l.id)}" data-rev="${esc(l.id)}" data-k="rev-${esc(l.id)}">Tentar agora</button>
      ${l.item && !l.item.startsWith('v:') ? `<button type="button" class="pg-botao sec alvo-toque" data-ir="ficha" data-id="${esc(l.item)}" data-k="revf-${esc(l.id)}">Abrir a ficha</button>` : ''}</div></li>`).join('')}</ul>`
}

export function renderHabilidades(linhas: ReturnType<typeof linhasDeHabilidade>, agora: number): string {
  return `<ul class="pg-lista-simples">${linhas.map(h => {
    const a = h.amostras
    return `<li class="pg-hab" data-falta="${h.faltam}"><h3>${esc(h.rotulo)}</h3>
      <p class="pg-amostras"><b>${a.sozinho}</b> sozinho · <b>${a.apoio}</b> com apoio · <b>${a.contato}</b> só contato${a.ultimo ? ` · última ${haQuanto(a.ultimo, agora)}` : ''}</p>
      ${h.faltam ? `<p class="pg-falta"><b>Faltam amostras</b> (${a.sozinho + a.apoio} de 3): o jogo ainda não pode afirmar nada sobre a sua ${esc(h.rotulo.toLowerCase())}.</p><p class="pg-nota"><b>Onde colher:</b> ${esc(h.oportunidade)}</p>` : ''}
      <details class="pg-sabe"><summary class="alvo-toque" data-k="hab-${h.id}">Como o jogo sabe?</summary><p>${esc(h.como)}</p>${h.faltam ? '' : `<p class="pg-nota"><b>Onde colher mais:</b> ${esc(h.oportunidade)}</p>`}</details></li>`
  }).join('')}</ul>`
}

export function renderPercurso(p: ReturnType<typeof percursoDoIdioma>, city: CityContent | undefined): string {
  const ICONE = { firme: '✓', 'em-curso': '✱', nova: '○' } as const
  return `<p class="pg-nota">${p.firmes} de ${p.licoes.filter(l => l.medidos > 0).length} lições firmes. Firme = 80% dos itens já saíram de você sem ajuda. Nada fica trancado.</p>
    <details class="pg-sabe"><summary class="alvo-toque" data-k="fontes">Fontes do percurso</summary><ul>${p.fontes.map(f => `<li><b>${esc(f.obra)}</b> · ${esc(f.edicao)} · ${esc(f.editora)}${f.ano ? ` · ${f.ano}` : ''} <small>(${esc(f.papel)})</small></li>`).join('')}</ul></details>
    <ol class="pg-lista-simples">${p.licoes.filter(l => l.medidos > 0).map(l => {
      const onde = [...new Set(l.onde.map(x => nomeDoLugar(city, x)))]
      return `<li class="pg-licao ${l.estado}${l.proxima ? ' proxima' : ''}"><details${l.proxima ? ' open' : ''}><summary class="alvo-toque" data-k="lic-${esc(l.id)}"><span aria-hidden="true">${ICONE[l.estado]}</span> <b>${esc(l.secao)}</b> <small>${esc(l.fonte)} · ${l.nivel}</small>${l.proxima ? ' <em class="pg-grau" data-grau="apoio">próxima</em>' : ''}
          <span class="pg-barra" role="img" aria-label="${l.ditos} de ${l.medidos} ditos sem ajuda"><i style="width:${Math.round((100 * l.ditos) / l.medidos)}%"></i></span></summary>
        <p>${l.ditos}/${l.medidos} ditos sem ajuda · ${l.entendidos} entendidos · ${l.vistos} vistos</p>
        <p>Cobertura: esta cidade oferece ${l.cobertos} de ${l.total} itens da lição.</p>
        <p>${onde.length ? `Onde praticar: ${onde.map(esc).join(', ')}.` : 'Ainda sem cena nesta cidade: dá para puxar o assunto na conversa livre.'}</p>
        ${l.faltam.length ? `<p>Falta dizer sozinho:</p><ul class="pg-lista-simples">${l.faltam.slice(0, 6).map(f => `<li><button type="button" class="pg-linha alvo-toque" data-ir="ficha" data-id="${esc(f.id)}" data-k="lf-${esc(f.id)}"><span class="pg-rot">${esc(f.titulo)}</span></button></li>`).join('')}</ul>` : ''}
      </details></li>`
    }).join('')}</ol>`
}

/** Lições do currículo abaixo do roteiro: uma linha recolhida com o placar; o conteúdo é o mesmo `renderPercurso`. */
export function renderLicoesRecolhidas(p: ReturnType<typeof percursoDoIdioma> | undefined, licoes: string): string {
  const medidas = p ? p.licoes.filter(l => l.medidos > 0).length : 0
  const prox = p?.licoes.find(l => l.proxima && l.medidos > 0)
  return `<details class="pg-percurso-licoes"><summary class="alvo-toque" data-k="licoes"><b>Lições do currículo (livres)</b> <small>${p ? `${p.firmes}/${medidas} firmes${prox ? ` · próxima: ${esc(prox.secao)}` : ''}` : 'sem currículo nesta cidade'}</small></summary>${licoes}</details>`
}

/** Caixa do Caderno (cabeçalho, estado da sincronia, índice de áreas e a página). */
export function renderCasca(nomeIdioma: string): string {
  return `<div class="pg" role="dialog" aria-modal="true" aria-label="Meu progresso" data-tela="indice">
    <header class="pg-topo"><button type="button" class="pg-voltar alvo-toque" data-voltar aria-label="Voltar"><span aria-hidden="true">‹</span> Voltar</button>
      <h2 class="pg-titulo" tabindex="-1">Meu progresso <small>${esc(nomeIdioma)}</small></h2>
      <button type="button" class="pg-fechar alvo-toque" data-fechar aria-label="Fechar (Esc)">✕</button></header>
    <p class="pg-sinc" role="status"></p>
    <div class="pg-meio"><nav class="pg-areas" aria-label="Áreas do Caderno"></nav><main class="pg-corpo" tabindex="-1"></main></div></div>`
}

export function criarProgresso(d: DepsProgresso) {
  const raiz = d.raiz
  let pilha: Passo[] = []
  let dias: 7 | 30 = 7
  const consultas: Record<'fazer' | 'repertorio', Consulta> = { fazer: consultaVazia(), repertorio: consultaVazia() }
  let origemHist: OrigemEvidencia | '' = ''
  let cursores: number[] = []
  let langPadraoAjudas = d.lang()
  const filtroAjudas: { lang: string; nivel: Level | ''; funcao: FuncaoAjuda | ''; pagina: number } = {
    lang: langPadraoAjudas,
    nivel: '',
    funcao: '',
    pagina: 0,
  }
  /** Quando a forma de cada item esteve na tela (ficha, exemplo, resposta revelada). */
  const vistoEm = new Map<string, number>()
  let pratica: { sits: Situacao[]; revelada: boolean; copiou: boolean; resultado: ResultadoPratica | null; texto: string; tentativa: number } | null = null
  let cacheLinhas: { rev: number; lang: string; rep: Linha[]; obj: LinhaObjetivo[] } | null = null
  let revisao = 0
  const medidas = { abrirMs: 0, buscaMs: 0, linhasMontadas: 0, colecao: 0 }

  const $ = <T extends HTMLElement>(sel: string) => raiz.querySelector(sel) as T
  const lang = () => d.lang()
  const nomeDoIdioma = (l: string) => d.nomeIdiomaPorLang?.(l) ?? (l === lang() ? d.nomeIdioma() : langDisplayName(l))
  const curriculoDeLang = (l: string) => d.curriculoPorLang?.(l) ?? (l === lang() ? d.curriculo() : undefined)
  const itensDeLang = (l: string): readonly ItemCurriculo[] => curriculoDeLang(l)?.itens ?? []
  const cityDeLang = (l: string, cidade?: string) => d.cityPorLang?.(l, cidade) ?? (l === lang() || (cidade && cidade === d.city()?.id) ? d.city() : undefined)
  const fichasDeLang = (l: string, cidade?: string) => d.fichasPorLang?.(l, cidade) ?? (l === lang() || (cidade && cidade === d.city()?.id) ? d.fichas() : undefined)
  const indDeLang = (l: string): Indice => d.conta.partida().registro.indice?.[l] ?? {}
  const porIdDeLang = (l: string, id: string) => itensDeLang(l).find(i => i.id === id)
  const rotuloDeLang = (l: string, id: string) => porIdDeLang(l, id)?.formas?.[0] ?? indDeLang(l)[id]?.f ?? porIdDeLang(l, id)?.titulo ?? id.split(/[.:]/).pop() ?? id
  const tituloDeLang = (l: string, id: string) => porIdDeLang(l, id)?.titulo ?? rotuloDeLang(l, id)
  const npcDeLang = (l: string, id: string, cidade?: string) => fichasDeLang(l, cidade)?.[id]?.nome ?? cityDeLang(l, cidade)?.speakers[id] ?? id
  const cidadeNomeDeLang = (l: string, id: string) => cityDeLang(l, id)?.name.split('·')[0].trim() ?? id

  const itens = (): readonly ItemCurriculo[] => itensDeLang(lang())
  const ind = (): Indice => indDeLang(lang())
  const porId = (id: string) => porIdDeLang(lang(), id)
  const rotulo = (id: string) => rotuloDeLang(lang(), id)
  const titulo = (id: string) => tituloDeLang(lang(), id)
  const npc = (id: string) => npcDeLang(lang(), id)
  const atual = () => pilha.at(-1)!.tela
  const aberto = () => !raiz.hidden

  function linhas() {
    if (!cacheLinhas || cacheLinhas.rev !== revisao || cacheLinhas.lang !== lang()) {
      cacheLinhas = { rev: revisao, lang: lang(), rep: linhasDoRepertorio(ind(), itens(), lang()), obj: linhasDeObjetivos(ind(), itens(), { lang: lang(), fichas: d.fichas(), city: d.city() }) }
    }
    return cacheLinhas
  }
  const revisoes = () => linhasDeRevisao(ind(), itens(), { lang: lang(), agora: d.agora(), erros: d.conta.partida().registro.erros ?? [], vencidas: d.vencidas() })

  function chamadas(): Record<Area, string> {
    const p = d.conta.painel(lang()), l = linhas()
    const soz = (xs: readonly { grau: Grau | null }[]) => xs.filter(x => x.grau === 'recuperacao' || x.grau === 'reutilizacao').length
    const c = d.curriculo()
    const per = c ? percursoDoIdioma(c, niveisPorItem(d.conta.partida().registro, lang()), undefined) : null
    return {
      resumo: `${p.resumo[7].tentativas} tentativa(s) em 7 dias`,
      fazer: `${l.obj.length} situações e objetivos · ${soz(l.obj)} sozinho`,
      habilidades: `${Object.values(p.hab).filter(a => a.sozinho + a.apoio >= 3).length} de 5 com amostras`,
      repertorio: `${l.rep.length} itens · ${soz(l.rep)} sozinho`,
      revisoes: `${revisoes().length} para reencontrar`,
      percurso: per ? `${per.firmes} de ${per.licoes.filter(x => x.medidos > 0).length} lições firmes` : 'sem currículo nesta cidade',
      historico: `${p.tentativas} episódio(s)`,
      ajudas: resumoChamadaAjudas(d.conta, lang()),
    }
  }

  function desenharSinc() {
    const el = $('.pg-sinc')
    if (!el) return
    el.dataset.estado = d.conta.estado()
    const painel = d.conta.painel(lang())
    el.innerHTML = renderSincronia(d.conta.estado(), d.conta.pendentes(), d.conta.sincronizadoEm(), d.agora(), {
      aparelhos: d.conta.aparelhos(),
      ultimoAparelho: d.conta.ultimoAparelho(),
      esteAparelho: d.conta.aparelho(),
      origem: painel.origem,
      identidadeAtiva: d.conta.identidadeAtiva(),
      erro: d.conta.erroSinc(),
    })
  }

  /** Onde praticar um item na cidade (nomes que o jogador conhece) e quem procurar. */
  function ondePraticar(id: string, sits: readonly Situacao[]) {
    const nomes = [...new Set(sits.filter(s => s.npc).map(s => npc(s.npc)))]
    const naRua = sits.map(s => s.npc).find(n => n && d.city()?.npcs.some(x => x.id === n))
    return { nomes, procurar: naRua ? { id: naRua, nome: npc(naRua) } : null }
  }
  function situacoes(id: string, evitar: readonly string[] = []): Situacao[] {
    const it = porId(id) ?? { id, formas: [rotulo(id)], pt: ind()[id]?.p ?? '', titulo: ind()[id]?.p ?? rotulo(id) }
    const sits = situacoesPara(it, { lang: lang(), city: d.city(), nivel: d.nivel(), fichas: d.fichas(), evitar, nomeIdioma: d.nomeIdioma() })
    // Palavra vencida na revisão espaçada: primeiro a lacuna numa frase que ele já ouviu (cloze), depois o resto.
    const palavra = id.startsWith('v:') ? d.vencidas().find(e => `v:${e.key}` === id && e.lang === lang()) : undefined
    const lacuna = palavra ? situacaoDeLacuna(palavra, { cidade: d.city()?.id }) : null
    return lacuna ? [lacuna, ...sits] : sits
  }

  function dadosFicha(tela: Extract<Tela, { t: 'ficha' }>, carregando: boolean) {
    const id = tela.id, it = porId(id), i = ind()
    const objetivo = id.includes('.can.')
    const op = tela.sit ? Object.values(d.fichas() ?? {}).flatMap(f => (f.oportunidades ?? []).map(o => ({ f, o }))).find(x => `op:${x.f.id}:${x.o.objetivo}` === tela.sit) : undefined
    const idsExpr = objetivo
      ? [...new Set([...(op?.o.expressoes ?? []), ...itens().filter(x => x.serve?.includes(id) && x.formas?.length && i[x.id]).map(x => x.id), ...Object.entries(i).filter(([k, v]) => k.startsWith('x:') && v.o === id).map(([k]) => k)])]
      : [...new Set(itens().filter(x => x.id !== id && x.formas?.length && i[x.id] && x.serve?.some(c => it?.serve?.includes(c))).map(x => x.id))]
    const sits = situacoes(id)
    const { nomes, procurar } = ondePraticar(id, sits)
    const detalhe = d.conta.detalheLocal(lang(), id)
    const doObjetivo = objetivo ? idsExpr.flatMap(e => (d.conta.detalheLocal(lang(), e)?.exemplos ?? []).filter(x => x.grau !== 'contato')) : []
    const frases = [...(detalhe?.exemplos ?? []), ...doObjetivo].map(x => x.trecho)
    const cans = objetivo ? [id] : (it?.serve ?? (i[id]?.o ? [i[id].o!] : []))
    const dados: DadosFicha = {
      id, lang: lang(), agora: d.agora(), item: it, rotulo: objetivo ? titulo(id) : rotulo(id), pt: it?.pt ?? i[id]?.p ?? it?.titulo ?? '',
      situacao: op ? { rotulo: op.o.situacao, npc: op.f.id, npcNome: op.f.nome, grau: linhas().obj.find(x => x.chaveId === tela.sit)?.grau ?? null } : undefined, indice: i, detalhe, exemplosDasExpressoes: doObjetivo,
      expressoes: idsExpr.slice(0, 8).map(e => ({ id: e, rotulo: rotulo(e), grau: i[e] ? (i[e].n[3] ? 'reutilizacao' : i[e].n[2] ? 'recuperacao' : i[e].n[1] ? 'apoio' : 'contato') : null })),
      objetivos: objetivo ? [] : cans.slice(0, 4).map(c => ({ id: c, titulo: titulo(c) })),
      jeitos: cans.flatMap(c => outrosJeitos(c, itens(), { lang: lang(), city: d.city(), fichas: d.fichas(), menos: frases, teto: 6 })).slice(0, 8),
      onde: nomes, npcParaProcurar: op && d.city()?.npcs.some(x => x.id === op.f.id) ? { id: op.f.id, nome: op.f.nome } : procurar, carregando, npc,
    }
    // A forma esteve na tela: uma tentativa logo em seguida guarda esse contexto (não vira recuperação).
    const agora = d.agora()
    for (const e of [id, ...idsExpr]) vistoEm.set(e, agora)
    return dados
  }

  function dadosPratica(tela: Extract<Tela, { t: 'pratica' }>): DadosPratica {
    const p = pratica!
    const l = tela.lang ?? lang()
    const sit = p.sits[tela.k % p.sits.length]
    const fala: Line | null = sit.deixa && sit.quem ? { who: sit.quem, de: sit.deixa.orig, pt: sit.deixa.pt } : null
    const cans = porIdDeLang(l, tela.alvo)?.serve ?? (sit.objetivo ? [sit.objetivo] : [])
    const variante = p.resultado?.veredito === 'outra-expressao' && p.resultado.aceita ? idVariante(l, p.resultado.aceita.orig) : null
    const rel = variante ?? sit.objetivo ?? cans[0] ?? null
    const mesmaCidade = !sit.cidade || sit.cidade === d.city()?.id
    const naRua = sit.npc && mesmaCidade && d.city()?.npcs.some(x => x.id === sit.npc) ? { id: sit.npc, nome: npcDeLang(l, sit.npc, sit.cidade) } : null
    const rotuloAlvo = porIdDeLang(l, tela.alvo)?.formas?.[0] ?? indDeLang(l)[tela.alvo]?.f ?? sit.aceitas[0]?.orig ?? rotuloDeLang(l, tela.alvo)
    return {
      sit, k: tela.k % p.sits.length, total: p.sits.length, lang: l, nomeNpc: sit.npc ? npcDeLang(l, sit.npc, sit.cidade) : '', temAudio: Boolean(fala && d.temAudio?.(fala)),
      revelada: p.revelada, resultado: p.resultado, rotuloAlvo, texto: p.texto, procurar: naRua,
      relacionada: rel && rel !== tela.alvo && l === lang() ? { id: rel, rotulo: rel.includes('.can.') ? tituloDeLang(l, rel) : rotuloDeLang(l, rel) } : null,
    }
  }

  function tituloESub(tela: Tela): { titulo: string; sub: string } {
    const area = AREAS.find(a => a.id === tela.t)
    if (tela.t === 'ajudas') {
      return { titulo: area!.titulo, sub: filtroAjudas.lang ? nomeDoIdioma(filtroAjudas.lang) : 'todos os idiomas' }
    }
    if (tela.t === 'ocorrencia-ajuda') {
      const oc = buscarOcorrenciaAjuda(lerMemoriaAjudas(d.conta), tela.id, d.conta.partida().registro)
      return { titulo: 'Ocorrência de ajuda', sub: oc ? nomeDoIdioma(oc.evento.lang) : d.nomeIdioma() }
    }
    if (tela.t === 'pratica') {
      return { titulo: 'Praticar', sub: tela.lang ? nomeDoIdioma(tela.lang) : d.nomeIdioma() }
    }
    if (tela.t === 'episodio') {
      return { titulo: 'Episódio', sub: tela.lang ? nomeDoIdioma(tela.lang) : d.nomeIdioma() }
    }
    return { titulo: area?.titulo ?? (tela.t === 'ficha' ? 'Ficha' : 'Meu progresso'), sub: d.nomeIdioma() }
  }

  function desenharAjudas() {
    const mem = lerMemoriaAjudas(d.conta)
    const reg = d.conta.partida().registro
    const filtroRecorte = {
      ...(filtroAjudas.lang ? { lang: filtroAjudas.lang } : {}),
      ...(filtroAjudas.nivel ? { nivel: filtroAjudas.nivel } : {}),
    }
    const est = lerEstatisticasAjudas(d.conta, filtroRecorte)
    const geral = filtroAjudas.lang || filtroAjudas.nivel ? lerEstatisticasAjudas(d.conta, {}) : est
    const subacoes = estatisticasPorSubacao(mem, filtroRecorte)
    const pagina = listarOcorrenciasAjuda(mem, {
      ...filtroRecorte,
      ...(filtroAjudas.funcao ? { funcao: filtroAjudas.funcao } : {}),
      limite: POR_PAGINA_AJUDAS,
      offset: filtroAjudas.pagina * POR_PAGINA_AJUDAS,
    }, reg)
    const idiomas = idiomasDisponiveisAjudas(lang(), geral.idiomas, d.idiomasSuportados?.())
    const cab = tituloESub({ t: 'ajudas' })
    $('.pg-titulo').innerHTML = `${esc(cab.titulo)} <small>${esc(cab.sub)}</small>`
    $('.pg-corpo').innerHTML = renderPainelAjudas({
      langAtual: lang(),
      filtro: { lang: filtroAjudas.lang, nivel: filtroAjudas.nivel, funcao: filtroAjudas.funcao },
      idiomas,
      est,
      subacoes,
      pagina,
      paginaAtual: filtroAjudas.pagina,
      agora: d.agora(),
      nomeIdioma: nomeDoIdioma,
      npc: npcDeLang,
      cidade: cidadeNomeDeLang,
    })
  }

  function desenharOcorrenciaAjuda(id: string) {
    const corpo = $<HTMLElement>('.pg-corpo')
    const oc = buscarOcorrenciaAjuda(lerMemoriaAjudas(d.conta), id, d.conta.partida().registro)
    if (!oc) {
      corpo.innerHTML = '<p class="pg-vazio">Esta ocorrência ainda não está neste aparelho. Sincronize a conta para trazê-la.</p>'
      return
    }
    const ev = oc.evento
    const recNpc = oc.recuperacao.npc ? npcDeLang(ev.lang, oc.recuperacao.npc, ev.cidade) : undefined
    const ocFmt = recNpc ? { ...oc, recuperacao: { ...oc.recuperacao, npc: recNpc } } : oc
    const mesmaCidade = ev.cidade === d.city()?.id
    const naRua = ev.npc && mesmaCidade && d.city()?.npcs.some(n => n.id === ev.npc)
      ? { id: ev.npc, nome: npcDeLang(ev.lang, ev.npc, ev.cidade) }
      : null
    corpo.innerHTML = renderDetalheOcorrenciaAjuda({
      ocorrencia: ocFmt,
      agora: d.agora(),
      nomeIdioma: nomeDoIdioma(ev.lang),
      nomeNpc: ev.npc ? npcDeLang(ev.lang, ev.npc, ev.cidade) : '',
      nomeCidade: ev.cidade ? cidadeNomeDeLang(ev.lang, ev.cidade) : '',
      npcParaProcurar: naRua,
    })
  }

  function desenhar(restaurar?: Passo) {
    const tela = atual()
    const pg = $('.pg'), corpo = $<HTMLElement>('.pg-corpo')
    pg.dataset.tela = tela.t
    const cab = tituloESub(tela)
    $('.pg-titulo').innerHTML = `${esc(cab.titulo)} <small>${esc(cab.sub)}</small>`
    $('.pg-voltar').hidden = pilha.length <= 1
    $('.pg-areas').innerHTML = renderIndice(chamadas(), pilha.find(p => AREAS.some(a => a.id === p.tela.t))?.tela.t ?? '') + renderLigarConta(d.conta.identidadeAtiva())
    desenharSinc()
    const l = lang(), agora = d.agora()
    if (tela.t === 'indice' || tela.t === 'resumo') {
      const primeira = Object.values(d.fichas() ?? {}).flatMap(f => (f.oportunidades ?? []).map(o => `${o.situacao} com ${f.nome}`))[0]
      corpo.innerHTML = renderResumo(d.conta.painel(l), dias, { lang: l, rotulo: id => (id.includes('.can.') ? titulo(id) : rotulo(id)), npc, pendentes: d.conta.pendentes(), oportunidade: primeira ? `Uma oportunidade que já existe: ${primeira}, ou uma prática em "Revisões e dificuldades".` : 'Uma oportunidade que já existe: conversar com um morador ou praticar em "Revisões e dificuldades".' })
    } else if (tela.t === 'fazer' || tela.t === 'repertorio') {
      corpo.innerHTML = `${renderFiltros(tela.t, consultas[tela.t], l)}<div class="pg-resultado"></div>`
      desenharLista()
    } else if (tela.t === 'habilidades') corpo.innerHTML = renderHabilidades(linhasDeHabilidade(d.conta.painel(l).hab, { city: d.city(), fichas: d.fichas() }), agora)
    else if (tela.t === 'revisoes') corpo.innerHTML = renderRevisoes(revisoes(), l, agora)
    else if (tela.t === 'percurso') {
      const c = d.curriculo()
      const rt = d.roteiro?.()
      const roteiroHtml = rt ? (() => { const av = avaliarRoteiro(rt.roteiro, rt.estado); return renderRoteiroHtml(rt.roteiro, av, recomendarSuporte(rt.roteiro, av, rt.estado), rt.cidades, rt.cidadeAtual) })() : ''
      const pc = c ? percursoDoIdioma(c, niveisPorItem(d.conta.partida().registro, l), d.city()) : undefined
      const licoes = pc ? renderPercurso(pc, d.city()) : '<p class="pg-vazio">Esta cidade ainda não tem currículo.</p>'
      // Com roteiro, as lições do currículo ficam numa linha (abrem com um toque): a aba inteira cabe em pouco mais de uma tela.
      corpo.innerHTML = roteiroHtml ? `${roteiroHtml}${renderLicoesRecolhidas(pc, licoes)}` : licoes
    }
    else if (tela.t === 'historico') desenharHistorico()
    else if (tela.t === 'ajudas') desenharAjudas()
    else if (tela.t === 'ocorrencia-ajuda') {
      desenharOcorrenciaAjuda(tela.id)
      if (!buscarOcorrenciaAjuda(lerMemoriaAjudas(d.conta), tela.id, d.conta.partida().registro)) {
        void sincronizarAjudas(d.conta).then(ok => {
          const t = atual()
          if (ok && aberto() && t.t === 'ocorrencia-ajuda' && t.id === tela.id) desenharOcorrenciaAjuda(tela.id)
        })
      }
    } else if (tela.t === 'ficha') {
      corpo.innerHTML = renderFicha(dadosFicha(tela, Boolean(d.conta.contaId())))
      void d.conta.detalhe(l, tela.id).then(() => {
        const t = atual()
        if (!aberto() || t.t !== 'ficha' || t.id !== tela.id) return
        const rolagem = corpo.scrollTop, abertos = [...corpo.querySelectorAll<HTMLDetailsElement>('details')].map(x => x.open)
        corpo.innerHTML = renderFicha(dadosFicha(tela, false))
        corpo.querySelectorAll<HTMLDetailsElement>('details').forEach((x, k) => { if (abertos[k] !== undefined) x.open = abertos[k] })
        corpo.scrollTop = rolagem
      })
    } else if (tela.t === 'pratica') corpo.innerHTML = renderPratica(dadosPratica(tela))
    else if (tela.t === 'episodio') {
      const epLang = tela.lang ?? l
      const achar = () => d.conta.livro(epLang).episodios.find(x => x.id === tela.id)
      const mostrar = () => {
        const e = achar()
        corpo.innerHTML = e
          ? renderEpisodio(e, {
              lang: epLang,
              agora,
              npc: id => npcDeLang(epLang, id),
              rotulo: id => rotuloDeLang(epLang, id),
              titulo: id => tituloDeLang(epLang, id),
            })
          : '<p class="pg-vazio">Este episódio está guardado na conta e não veio para este aparelho. Com conexão, o Histórico traz os mais recentes.</p>'
      }
      mostrar()
      // Episódio de outro aparelho: busca a página mais recente do histórico na conta e tenta de novo.
      if (!achar()) void d.conta.carregarHistorico(epLang).then(() => { const t = atual(); if (aberto() && t.t === 'episodio' && t.id === tela.id && achar()) mostrar() })
    }
    corpo.scrollTop = restaurar?.rolagem ?? 0
    const foco = restaurar?.foco ? raiz.querySelector<HTMLElement>(`[data-k="${CSS.escape(restaurar.foco)}"]`) : null
    ;(foco ?? (tela.t === 'pratica' ? raiz.querySelector<HTMLElement>('[data-k="resposta"]') : $('.pg-titulo')))?.focus({ preventScroll: Boolean(restaurar) })
  }

  function desenharLista() {
    const tela = atual()
    if (tela.t !== 'fazer' && tela.t !== 'repertorio') return
    const t0 = performance.now()
    const todas = tela.t === 'fazer' ? linhas().obj : linhas().rep
    const r = consultar<Linha | LinhaObjetivo>(todas, consultas[tela.t], lang())
    consultas[tela.t].pagina = r.pagina
    const vazio = todas.length
      ? `<p class="pg-vazio">Nada encontrado${consultas[tela.t].q ? ` para "${esc(consultas[tela.t].q)}"` : ''}. A busca olha a coleção inteira (${todas.length} itens).</p>`
      : `<p class="pg-vazio">${tela.t === 'repertorio' ? 'Seu repertório começa na primeira conversa: cada forma que aparecer ou sair de você entra aqui.' : 'Nenhuma situação com registro ainda. Procure um morador na cidade e puxe assunto.'}</p>`
    $('.pg-resultado').innerHTML = r.linhas.length ? `<ul class="pg-lista-simples pg-colecao">${renderLinhas(r.linhas, lang())}</ul>${renderPaginacao(r.total, r.pagina, r.paginas, r.linhas.length)}` : vazio
    medidas.buscaMs = performance.now() - t0
    medidas.linhasMontadas = r.linhas.length
    medidas.colecao = todas.length
  }

  function desenharHistorico() {
    const l = lang(), livro = d.conta.livro(l)
    const antes = cursores.at(-1)
    const pag = paginaDoHistorico(livro, { limite: POR_PAGINA, ...(antes ? { antes } : {}), ...(origemHist ? { origem: origemHist } : {}) })
    $('.pg-corpo').innerHTML = renderHistorico(pag.episodios, origemHist, { lang: l, agora: d.agora(), npc, temMais: pag.proximo !== null, naConta: Boolean(d.conta.contaId()), pagina: cursores.length })
    $('.pg-corpo').dataset.proximo = String(pag.proximo ?? pag.episodios.at(-1)?.t ?? '')
  }

  /** A conta respondeu: a tela se atualiza sem apagar o que está sendo digitado nem tirar o jogador do lugar. */
  function refrescar() {
    revisao++
    if (!aberto()) return
    const tela = atual()
    if (tela.t === 'pratica') return desenharSinc()
    if (tela.t === 'fazer' || tela.t === 'repertorio') { desenharSinc(); return desenharLista() }
    desenhar({ tela, rolagem: $('.pg-corpo').scrollTop, foco: (document.activeElement as HTMLElement | null)?.dataset?.k ?? '' })
  }

  /** `de`: o botão que abriu a tela nova. Ao voltar, o foco retorna a ele (no toque, o botão nem sempre fica focado). */
  function ir(tela: Tela, de = '') {
    const topo = pilha.at(-1)
    if (topo) { topo.rolagem = $('.pg-corpo').scrollTop; topo.foco = de || ((document.activeElement as HTMLElement | null)?.dataset?.k ?? '') }
    // Trocar de área pelo índice não empilha áreas: volta-se sempre ao índice.
    if (AREAS.some(a => a.id === tela.t)) pilha = [pilha[0]]
    pilha.push({ tela, rolagem: 0, foco: '' })
    if (tela.t === 'historico') { cursores = []; void d.conta.carregarHistorico(lang()).then(r => { if (r.vieram && aberto() && atual().t === 'historico') desenharHistorico() }) }
    if (tela.t === 'ajudas') {
      filtroAjudas.pagina = 0
      void sincronizarAjudas(d.conta).then(ok => { if (ok && aberto() && atual().t === 'ajudas') refrescar() })
    }
    desenhar()
  }
  function voltar() {
    if (pilha.length <= 1) return fechar()
    pilha.pop()
    desenhar(pilha.at(-1))
  }
  function fechar() {
    if (raiz.hidden) return false
    raiz.hidden = true
    raiz.innerHTML = ''
    pratica = null
    d.aoFechar?.()
    return true
  }

  function comecarPratica(id: string, origem: 'caderno' | 'revisao', de = '') {
    const evitar = [...new Set((d.conta.detalheLocal(lang(), id)?.exemplos ?? []).filter(x => x.grau !== 'contato').map(x => x.npc))]
    const sits = situacoes(id, evitar)
    if (!sits.length) return
    pratica = { sits, revelada: false, copiou: false, resultado: null, texto: '', tentativa: 0 }
    ir({ t: 'pratica', alvo: id, k: 0, origem }, de)
  }

  function comecarPraticaAjuda(id: string, de = '') {
    const oc = buscarOcorrenciaAjuda(lerMemoriaAjudas(d.conta), id, d.conta.partida().registro)
    if (!oc) return
    const ev = oc.evento
    const l = ev.lang
    const cityAlvo = cityDeLang(l, ev.cidade)
    const fichasAlvo = fichasDeLang(l, ev.cidade)
    const itensAlvo = itensDeLang(l)
    const evitarNpcs = ev.npc ? [ev.npc] : []
    const evitarCenas = [ev.cena, ev.missao].filter((s): s is string => Boolean(s))
    const sit = gerarPraticaDeOcorrencia(ev, {
      itens: itensAlvo,
      city: cityAlvo,
      fichas: fichasAlvo,
      nivel: ev.nivel,
      nomeIdioma: nomeDoIdioma(l),
      evitarNpcs,
      evitarCenas,
    })
    const itemAlvo = porIdDeLang(l, sit.alvo)
    const extras = itemAlvo
      ? situacoesPara(itemAlvo, {
          lang: l,
          city: cityAlvo,
          nivel: ev.nivel,
          fichas: fichasAlvo,
          evitar: evitarNpcs,
          nomeIdioma: nomeDoIdioma(l),
        }).filter(s => s.id !== sit.id && (!s.npc || !evitarNpcs.includes(s.npc)) && !evitarCenas.includes(s.id))
      : []
    pratica = { sits: [sit, ...extras], revelada: false, copiou: false, resultado: null, texto: '', tentativa: 0 }
    ir({ t: 'pratica', alvo: sit.alvo, k: 0, origem: 'caderno', lang: l }, de)
  }

  const novaTentativa = () => `p-${d.agora().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

  function enviarPratica(texto: string) {
    const tela = atual()
    if (tela.t !== 'pratica' || !pratica || !texto.trim() || pratica.resultado) return
    const l = tela.lang ?? lang()
    const sit = pratica.sits[tela.k % pratica.sits.length]
    const agora = d.agora()
    const visto = vistoEm.get(tela.alvo)
    const r = avaliarPratica(d.conta.partida().registro, sit, { texto, canal: 'escrita', revelou: pratica.revelada, copiou: pratica.copiou, viuAlvoHaMs: visto === undefined ? null : agora - visto },
      { lang: l, itens: itensDeLang(l), t: agora, tentativa: novaTentativa(), origem: tela.origem })
    pratica.resultado = r
    pratica.texto = texto
    d.conta.registrar(r.evidencias)
    d.aoPraticar(r.evidencias, r, sit)
    d.conta.vocabMudou()
    // O retorno mostra a forma: praticar de novo em seguida guarda esse contexto.
    vistoEm.set(tela.alvo, agora)
    revisao++
    $('.pg-retorno').innerHTML = renderRetorno(dadosPratica(tela))
    raiz.querySelector<HTMLInputElement>('[data-k="resposta"]')!.readOnly = true
    raiz.querySelector<HTMLElement>('[data-k="continuar"]')?.focus()
    desenharSinc()
  }

  raiz.addEventListener('click', ev => {
    const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-voltar],[data-fechar],[data-area],[data-ir],[data-acao],[data-pagina],[data-periodo],[data-tipo],[data-grau-filtro],[data-origem],[data-hist],[data-ajuda-lang],[data-ajuda-nivel],[data-ajuda-funcao],[data-ajuda-pagina]')
    if (!el || (el as HTMLButtonElement).disabled) return
    const ds = el.dataset
    if ('voltar' in ds) return voltar()
    if ('fechar' in ds) return void fechar()
    if (ds.area) return ir({ t: ds.area as Area }, ds.k)
    if (ds.ir === 'ficha') return ir({ t: 'ficha', id: ds.id!, ...(ds.sit ? { sit: ds.sit } : {}) }, ds.k)
    if (ds.ir === 'ocorrencia-ajuda') return ir({ t: 'ocorrencia-ajuda', id: ds.id! }, ds.k)
    const tela = atual()
    if (ds.ir === 'episodio') {
      const epLang = tela.t === 'pratica' ? tela.lang : undefined
      return ir({ t: 'episodio', id: ds.id!, ...(epLang ? { lang: epLang } : {}) }, ds.k)
    }
    if (ds.periodo) { dias = ds.periodo === '30' ? 30 : 7; return desenhar({ tela: atual(), rolagem: 0, foco: '' }) }
    if (tela.t === 'ajudas') {
      if (ds.ajudaLang !== undefined) {
        filtroAjudas.lang = ds.ajudaLang
        filtroAjudas.pagina = 0
        desenharAjudas()
        void sincronizarAjudas(d.conta).then(ok => { if (ok && aberto() && atual().t === 'ajudas') desenharAjudas() })
        return
      }
      if (ds.ajudaNivel !== undefined) {
        filtroAjudas.nivel = ds.ajudaNivel as Level | ''
        filtroAjudas.pagina = 0
        return desenharAjudas()
      }
      if (ds.ajudaFuncao !== undefined) {
        const alvoFuncao = ds.ajudaFuncao as FuncaoAjuda | ''
        filtroAjudas.funcao = filtroAjudas.funcao === alvoFuncao ? '' : alvoFuncao
        filtroAjudas.pagina = 0
        return desenharAjudas()
      }
      if (ds.ajudaPagina !== undefined) {
        filtroAjudas.pagina = Math.max(0, Number(ds.ajudaPagina))
        desenharAjudas()
        raiz.querySelector<HTMLElement>('.pg-aj-ocorrencias .pg-linha')?.focus({ preventScroll: true })
        return
      }
    }
    if (tela.t === 'fazer' || tela.t === 'repertorio') {
      const c = consultas[tela.t]
      if (ds.pagina !== undefined) { c.pagina = Number(ds.pagina); desenharLista(); $('.pg-corpo').scrollTop = 0; raiz.querySelector<HTMLElement>('.pg-colecao .pg-linha')?.focus({ preventScroll: true }); return }
      if (ds.tipo !== undefined || ds.grauFiltro !== undefined) {
        if (ds.tipo !== undefined) c.tipo = ds.tipo as Consulta['tipo']
        if (ds.grauFiltro !== undefined) c.grau = ds.grauFiltro as Consulta['grau']
        c.pagina = 0
        raiz.querySelectorAll<HTMLElement>('[data-tipo]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tipo === c.tipo)))
        raiz.querySelectorAll<HTMLElement>('[data-grau-filtro]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.grauFiltro === c.grau)))
        return desenharLista()
      }
    }
    if (tela.t === 'historico') {
      if (ds.origem !== undefined) { origemHist = ds.origem as OrigemEvidencia | ''; cursores = []; return desenharHistorico() }
      if (ds.hist === '-1') { cursores.pop(); return desenharHistorico() }
      if (ds.hist === '1') {
        const proximo = Number($('.pg-corpo').dataset.proximo)
        if (!proximo) return
        // Acabaram os episódios deste aparelho: busca mais uma página na conta antes de virar.
        void d.conta.carregarHistorico(lang(), proximo).finally(() => { if (aberto() && atual().t === 'historico') { cursores.push(proximo); desenharHistorico(); $('.pg-corpo').scrollTop = 0 } })
        return
      }
    }
    if (ds.acao === 'sincronizar') { el.textContent = 'Sincronizando…'; return void Promise.all([d.conta.carregarProgresso(lang()), sincronizarAjudas(d.conta)]).then(refrescar) }
    if (ds.acao === 'praticar') return comecarPratica(ds.id!, ds.origem === 'revisao' ? 'revisao' : 'caderno', ds.k)
    if (ds.acao === 'praticar-ajuda') return comecarPraticaAjuda(ds.id!, ds.k)
    if (ds.acao === 'procurar') { if (d.irAteMorador?.(ds.npc!)) fechar(); else el.textContent = 'Não está na rua agora'; return }
    if (ds.acao === 'codigo') { const msg = $('[data-ligar-msg]'); return void d.conta.codigo().then(c => { msg.textContent = c ? `No outro aparelho: Meu progresso → "Usar esta conta em outro aparelho" → ${c} (vale 10 min, uma vez).` : 'Sem conexão com o servidor agora.' }) }
    if (tela.t !== 'pratica' || !pratica) return
    const l = tela.lang ?? lang()
    const sit = pratica.sits[tela.k % pratica.sits.length]
    if (ds.acao === 'ouvir' && sit.deixa && sit.quem) return d.tocar?.({ who: sit.quem, de: sit.deixa.orig, pt: sit.deixa.pt })
    if (ds.acao === 'revelar' && !pratica.resultado) {
      // Revelar já registra a ajuda, mesmo que ele não responda depois.
      pratica.revelada = true
      pratica.texto = raiz.querySelector<HTMLInputElement>('[data-k="resposta"]')?.value ?? ''
      vistoEm.set(tela.alvo, d.agora())
      d.conta.registrar(evidenciaDeRevelar(sit, { lang: l, t: d.agora(), tentativa: novaTentativa(), origem: tela.origem, temItem: Boolean(porIdDeLang(l, tela.alvo)) }))
      revisao++
      return desenhar({ tela, rolagem: $('.pg-corpo').scrollTop, foco: 'copiar' })
    }
    if (ds.acao === 'copiar') {
      pratica.copiou = true
      const campo = raiz.querySelector<HTMLInputElement>('[data-k="resposta"]')!
      campo.value = sit.aceitas[0]?.orig ?? ''
      void navigator.clipboard?.writeText(campo.value).catch(() => undefined)
      return campo.focus()
    }
    if (ds.acao === 'continuar') {
      pratica = { ...pratica, revelada: false, copiou: false, resultado: null, texto: '' }
      pilha[pilha.length - 1] = { tela: { ...tela, k: tela.k + 1 }, rolagem: 0, foco: '' }
      return desenhar()
    }
  })
  raiz.addEventListener('submit', ev => {
    ev.preventDefault()
    const form = ev.target as HTMLFormElement
    if (form.dataset.form === 'pratica') enviarPratica((form.elements.namedItem('r') as HTMLInputElement).value)
    if (form.dataset.form === 'vincular') {
      const v = (form.elements.namedItem('c') as HTMLInputElement).value.trim().toUpperCase()
      const msg = $('[data-ligar-msg]')
      if (v) void d.conta.vincular(v).then(ok => { msg.textContent = ok ? 'Pronto: este aparelho agora é a mesma conta.' : 'Código inválido ou vencido.'; if (ok) { revisao++; void d.conta.carregarProgresso(lang()) } })
    }
  })
  raiz.addEventListener('input', ev => {
    const campo = ev.target as HTMLInputElement
    const tela = atual()
    if (!('busca' in campo.dataset) || (tela.t !== 'fazer' && tela.t !== 'repertorio')) return
    consultas[tela.t].q = campo.value
    consultas[tela.t].pagina = 0
    desenharLista()
  })
  // Abrir "ver a forma" numa revisão: a forma esteve na tela, e o Caderno guarda isso.
  raiz.addEventListener('toggle', ev => {
    const det = ev.target as HTMLDetailsElement
    if (det.open && det.dataset?.ver) vistoEm.set(det.dataset.ver, d.agora())
  }, true)
  raiz.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.stopPropagation(); voltar() } })
  // Teclado do celular: a caixa acompanha a área visível, e o campo de resposta não fica atrás do teclado.
  const vv = typeof visualViewport === 'undefined' ? null : visualViewport
  vv?.addEventListener('resize', () => {
    if (!aberto()) return
    raiz.style.setProperty('--pg-altura', `${Math.round(vv.height)}px`)
    ;(document.activeElement as HTMLElement | null)?.scrollIntoView?.({ block: 'nearest' })
  })

  return {
    aberta: aberto,
    fechar,
    voltar,
    /** Para a tela se atualizar quando a conta muda (sincronizou, chegou evidência de uma cena). */
    atualizar() { revisao++; if (aberto()) desenharSinc() },
    abrir(area?: Area) {
      const t0 = performance.now()
      const lAtual = lang()
      if (lAtual !== langPadraoAjudas) {
        if (filtroAjudas.lang === langPadraoAjudas) filtroAjudas.lang = lAtual
        langPadraoAjudas = lAtual
      }
      raiz.innerHTML = renderCasca(d.nomeIdioma())
      raiz.hidden = false
      if (vv) raiz.style.setProperty('--pg-altura', `${Math.round(vv.height)}px`)
      pilha = [{ tela: { t: 'indice' }, rolagem: 0, foco: '' }]
      revisao++
      desenhar()
      if (area) ir({ t: area })
      medidas.abrirMs = performance.now() - t0
      // Com rede, a conta responde e a tela se atualiza; sem rede, fica o que o aparelho sabe.
      void d.conta.carregarProgresso(lAtual).then(ok => { if (ok) refrescar() })
      void sincronizarAjudas(d.conta).then(ok => { if (ok && aberto()) refrescar() })
    },
    /** Tempos observados (abrir, última busca) e quantas linhas estão montadas, para medir em escala. */
    medidas: () => ({ ...medidas }),
  }
}
