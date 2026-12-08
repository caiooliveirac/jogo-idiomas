// Cartão-postal de viagem (#595) em HTML puro: sem CSS, sem DOM, sem three. Fica separado de
// transicao.ts para o bootstrap (src/entry.ts) mostrar a falha do motor 3D sem baixar mais nada (#663).
import type { ProgressoCena } from './viagem.ts'
import type { DicaEstacao } from '../core/dicas-estacao.ts'
import { langDisplayName, rtlAttr } from './direcao-texto.ts'

const esc = (s: string): string => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))

/** Rótulo da etapa enquanto nada real chegou: o mesmo do cartão já pintado em index.html. */
export const ETAPA_INICIAL = 'Preparando a chegada…'

/** Progresso real da cena; `rotulo` (opcional) troca o texto da etapa sem mudar a etapa (ex.: "Área inicial: Münsterplatz"). */
export type ProgressoTransicao = ProgressoCena & { rotulo?: string }

/**
 * Destinos que o cartão estático de index.html sabe pintar antes do JS (o micro-script inline tem uma
 * cópia; transicao.test.ts confere as duas contra o mundo). Freiburg é o padrão.
 */
export const CARTOES_CHEGADA: Record<string, DestinoTransicao> = {
  freiburg: { cityId: 'freiburg', cidade: 'Freiburg · Münsterplatz', lang: 'de', estacao: 'Freiburg (Breisgau) Hauptbahnhof', estacaoPt: 'estação central de Freiburg' },
  strasbourg: { cityId: 'strasbourg', cidade: 'Strasbourg · Place de la Cathédrale', lang: 'fr', estacao: 'Gare de Strasbourg', estacaoPt: 'estação de Strasbourg' },
  kyoto: { cityId: 'kyoto', cidade: 'Kyoto · rua do templo', lang: 'ja', estacao: '京都駅', estacaoPt: 'estação de Kyoto (Kyōto-eki)' },
  cairo: { cityId: 'cairo', cidade: "Cairo · Shari' al-Muizz", lang: 'arz', estacao: 'محطة مصر', estacaoPt: 'estação Ramsés (Maḥaṭṭet Maṣr)' },
  xian: { cityId: 'xian', cidade: "Xi'an · Beiyuanmen", lang: 'zh', estacao: '西安站', estacaoPt: "estação de Xi'an (Xī'ān zhàn)" },
}

/** Mensagem do bootstrap quando o chunk do motor 3D não baixa (rede caiu). */
export const ERRO_MOTOR_3D = 'Não foi possível carregar o motor 3D.'

export interface DestinoTransicao {
  cityId: string
  cidade: string
  /** nome da estação como na placa local (京都駅, محطة مصر…) */
  estacao?: string
  estacaoPt?: string
  lang: string
}

export interface EstadoTransicao {
  destino: DestinoTransicao
  /** nome da cidade de onde se veio (para o "Voltar") */
  origemNome?: string | null
  progresso?: ProgressoTransicao | null
  /** texto da etapa enquanto `progresso` é nulo (padrão: "Embarcando") */
  rotuloEtapa?: string
  dica?: DicaEstacao | null
  /** há outra dica para rodar? */
  temOutra?: boolean
  /** clipe da dica existe no manifesto */
  audio?: boolean
  salva?: boolean
  erro?: string | null
}

export const ETAPAS: Record<ProgressoCena['etapa'], string> = {
  mapa: 'Preparando o mapa',
  texturas: 'Carregando texturas',
  geometria: 'Carregando a cidade',
  personagens: 'Chamando os moradores',
  gpu: 'Arrumando a cena',
  modelos: 'Carregando a cidade',
  'primeiro-quadro': 'Arrumando a cena',
  pronto: 'Chegando',
}

/** Renderização pura (testável sem navegador). */
export function renderTransicaoHtml(e: EstadoTransicao): string {
  const d = e.destino
  const p = e.progresso
  const pct = pctProgresso(p)
  const etapa = p ? textoEtapa(p) : (e.rotuloEtapa ?? 'Embarcando')
  const dir = rtlAttr(d.lang)
  const estacao = d.estacao
    ? `<p class="tr-estacao"><span lang="${esc(d.lang)}"${dir}>${esc(d.estacao)}</span>${d.estacaoPt ? ` <small>· ${esc(d.estacaoPt)}</small>` : ''}</p>`
    : ''
  const cab = `<header class="tr-cab">` +
    `<p class="tr-kicker">🚆 Próxima parada</p>` +
    `<h2 class="tr-cidade">${esc(d.cidade)}</h2>${estacao}` +
    `<p class="tr-idioma">Idioma: <b>${esc(langDisplayName(d.lang))}</b></p>` +
    `</header>`
  if (e.erro) {
    const voltar = e.origemNome
      ? `<button type="button" class="tr-btn" data-transicao="voltar">Voltar para ${esc(e.origemNome)}</button>` : ''
    return `<div class="tr-postal tr-falha" role="alertdialog" aria-labelledby="tr-erro-titulo">${cab}` +
      `<div class="tr-erro"><p id="tr-erro-titulo"><b>A viagem parou no caminho.</b></p><p>${esc(e.erro)} Seu progresso está salvo.</p>` +
      `<div class="tr-acoes"><button type="button" class="tr-btn tr-principal" data-transicao="tentar">Tentar novamente</button>${voltar}</div></div></div>`
  }
  const barra = `<div class="tr-progresso">` +
    `<div class="tr-barra" role="progressbar" aria-label="Preparando ${esc(d.cidade)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>` +
    `<p class="tr-etapa"><span>${esc(etapa)}</span> <b>${pct}%</b></p></div>`
  return `<div class="tr-postal">${cab}${barra}${e.dica ? renderDicaHtml(e) : ''}</div>`
}

export function renderDicaHtml(e: EstadoTransicao): string {
  const dica = e.dica!
  const dir = rtlAttr(dica.lang)
  const acoes = [
    e.audio ? `<button type="button" class="tr-btn tr-discreto" data-transicao="ouvir">🔊 Ouvir</button>` : '',
    dica.vocab
      ? e.salva
        ? `<button type="button" class="tr-btn tr-discreto tr-salva" data-transicao="salvar" disabled aria-pressed="true">✓ Salva: <span lang="${esc(dica.lang)}"${dir}>${esc(dica.vocab.termo)}</span></button>`
        : `<button type="button" class="tr-btn tr-discreto" data-transicao="salvar">☆ Salvar palavra para revisão: <span lang="${esc(dica.lang)}"${dir}>${esc(dica.vocab.termo)}</span></button>`
      : '',
    e.temOutra ? `<button type="button" class="tr-btn tr-discreto" data-transicao="outra">↻ Outra dica</button>` : '',
  ].join('')
  return `<section class="tr-dica" aria-label="Dica para a estação" data-dica="${esc(dica.id)}" data-nivel="${esc(dica.nivel)}">` +
    `<p class="tr-dica-rotulo">Na estação <small>(${esc(dica.nivel)})</small></p>` +
    `<p class="tr-frase" lang="${esc(dica.lang)}"${dir}>${esc(dica.frase)}</p>` +
    (dica.leitura ? `<p class="tr-leitura" lang="${esc(dica.lang)}-Latn">${esc(dica.leitura)}</p>` : '') +
    `<p class="tr-pt">${esc(dica.pt)}</p>` +
    `<p class="tr-nota">${esc(dica.nota)}</p>` +
    (acoes ? `<div class="tr-acoes">${acoes}</div>` : '') +
    `</section>`
}

/** Texto da etapa: rótulo explícito ou o nome da etapa, com a contagem quando houver. */
export function textoEtapa(p: ProgressoTransicao): string {
  const base = p.rotulo?.trim() || ETAPAS[p.etapa] || 'Carregando'
  return `${base}${p.total ? ` · ${p.carregados}/${p.total}` : ''}`
}

export const pctProgresso = (p: ProgressoTransicao | null | undefined): number =>
  p ? Math.round(Math.max(0, Math.min(1, p.fracao)) * 100) : 0
