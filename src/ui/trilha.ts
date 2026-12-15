// 🧭 Trilha: as lições do currículo da cidade, o que já está firme, o que falta e onde praticar.
// Lê o maior nível de evidência por item do registro da conta (conversa livre); nada é gravado aqui.
// Nada bloqueia (T-15): a "próxima" é sugestão. Regras: skill `jogo-curso`, vault `codigo/curriculo.md`.
import { licoesDe, progressoLicoes, servidoPor, type CurriculoIdioma, type EvidenciaNivel } from '../core/curriculo.ts'
import type { AvaliacaoRoteiro, AvaliacaoSemana, OndePraticar, Roteiro, SugestaoSuporte } from '../core/roteiro.ts'
import type { CityContent } from '../core/types.ts'
import { ic } from './icones.ts'
import { esc } from './vocab.ts'

const ICONE = { firme: '✓', 'em-curso': '✱', nova: '○' } as const
const NOME_FONTE = (c: CurriculoIdioma, id: string) => (c.fontes.find(f => f.id === id)?.obra ?? id).split(' · ').pop()!.replace(/\s*\(.*$/, '')

/** Quem atende num lugar do currículo (`cidade/nó` ou `cidade/morador:<id>`): o nome que o jogador conhece. */
export function nomeDoLugar(city: CityContent | undefined, onde: string): string {
  const resto = onde.split('/')[1] ?? onde
  if (resto.startsWith('morador:')) {
    const id = resto.slice(8)
    const npc = city?.npcs.find(n => n.id === id)
    return city?.speakers[npc?.who ?? id] ?? city?.speakers[id] ?? id
  }
  const npc = city?.npcs.find(n => n.node === resto || n.capitulos?.some(k => k.node === resto))
  if (npc) return city?.speakers[npc.who] ?? city?.speakers[npc.id] ?? npc.id
  const spot = city?.spots?.find(s => s.entries.some(e => e.node === resto))
  if (spot) return (spot.speaker && city?.speakers[spot.speaker]) || spot.label
  const prefixo = resto.split('_')[0]
  const npcPref = city?.npcs.find(n => n.id === prefixo)
  return city?.speakers[npcPref?.who ?? prefixo] ?? city?.speakers[prefixo] ?? prefixo
}

/** HTML da trilha. `niveis`: maior nível por item (`niveisPorItem` da conversa livre); `city` diz onde praticar. */
export function renderTrilhaHtml(c: CurriculoIdioma | undefined, niveis: Map<string, EvidenciaNivel> | Record<string, EvidenciaNivel>, city?: CityContent): string {
  if (!c) return '<section class="trilha"><h3>🧭 Trilha</h3><p>Esta cidade ainda não tem currículo.</p></section>'
  const prog = progressoLicoes(c, niveis)
  const licoes = new Map(licoesDe(c).map(l => [l.id, l]))
  const porId = new Map(c.itens.map(i => [i.id, i]))
  const serve = city ? servidoPor(city) : new Map<string, string[]>()
  const nomeNpc = (onde: string) => nomeDoLugar(city, onde)
  const firmes = prog.licoes.filter(l => l.estado === 'firme').length
  const linhas = prog.licoes.filter(l => l.medidos > 0).map(p => {
    const l = licoes.get(p.licao)!
    const n = p.porNivel
    const ditos = n.recuperado + n.reutilizado
    const proxima = p.licao === prog.proxima
    const onde = [...new Set(l.itens.flatMap(i => serve.get(i) ?? []).map(nomeNpc))]
    const faltam = p.faltam.slice(0, 4).map(i => esc(porId.get(i)?.titulo ?? i))
    return `<li class="trilha-licao ${p.estado}${proxima ? ' proxima' : ''}" data-licao="${esc(p.licao)}">
      <details${proxima ? ' open' : ''}><summary><span class="trilha-icone" aria-hidden="true">${ICONE[p.estado]}</span>
        <b>${esc(l.secao)}</b> <small>${esc(NOME_FONTE(c, l.fonte))} · ${l.nivel}</small>${proxima ? ' <em>próxima</em>' : ''}
        <span class="trilha-barra" role="img" aria-label="${ditos} de ${p.medidos} ditos sem ajuda"><i style="width:${Math.round((100 * ditos) / p.medidos)}%"></i></span></summary>
        <p>${ditos}/${p.medidos} ditos sem ajuda · ${n.entendido} entendidos · ${n.visto} vistos</p>
        ${faltam.length ? `<p>Falta: ${faltam.join(' · ')}${p.faltam.length > 4 ? ` <small>+${p.faltam.length - 4}</small>` : ''}</p>` : ''}
        <p>${onde.length ? `Onde praticar: ${onde.map(esc).join(', ')}` : '<small>Ainda sem cena nesta cidade: dá para puxar o assunto na conversa livre.</small>'}</p>
      </details></li>`
  })
  return `<section class="trilha" aria-label="Trilha de lições">
    <h3>🧭 Trilha · ${esc(c.lang)} <small>${firmes} de ${linhas.length} lições firmes</small></h3>
    <p><small>Uma lição fica firme quando 80% dos itens já saíram de você sem ajuda. Nada fica trancado: siga a sugestão ou escolha outra.</small></p>
    <ol class="trilha-lista">${linhas.join('')}</ol></section>`
}

// ── 🧭 Roteiro A1→B1 (ano de estrada): semanas, carimbos, viradas e a sugestão de suporte. Nada tranca. ──

const ICONE_SEMANA: Record<AvaliacaoSemana['estado'], string> = { feita: '✓', 'em-curso': '✱', aberta: '○', planejada: '◌' }
const ROTULO_SEMANA: Record<AvaliacaoSemana['estado'], string> = { feita: 'feita', 'em-curso': 'em curso', aberta: 'aberta', planejada: 'em preparação' }
const ROTULO_VIRADA: Record<AvaliacaoSemana['virada'], string> = { demonstrada: 'virada feita por você', tentada: 'virada tentada: falta a frase sua', pendente: 'virada à frente', 'sem-virada': '' }
const NOME_CIDADE: Record<string, string> = { freiburg: 'Freiburg', strasbourg: 'Strasbourg' }

/** Nome do morador de uma semana (pode ser de outra cidade do roteiro). */
function nomeMorador(cidades: Record<string, CityContent | undefined>, cidade: string, npc: string): string {
  const c = cidades[cidade]
  const n = c?.npcs.find(x => x.id === npc)
  return c?.speakers[n?.who ?? npc] ?? c?.speakers[npc] ?? npc
}

/** Botão "procurar na cidade" só para quem está na rua desta cidade; fora dela, o nome e o lugar. */
function ondeHtml(o: OndePraticar, cidade: string, cidadeAtual: string | undefined, cidades: Record<string, CityContent | undefined>, k: string): string {
  const nome = nomeMorador(cidades, cidade, o.npc)
  const naRua = cidade === cidadeAtual && !!cidades[cidade]?.npcs.some(n => n.id === o.npc)
  return naRua
    ? `<li><button type="button" class="pg-botao sec alvo-toque rt-onde" data-acao="procurar" data-npc="${esc(o.npc)}" data-k="${esc(k)}"><b>${esc(nome)}</b> <small>${esc(o.oQue)}</small></button></li>`
    : `<li class="rt-onde-longe"><b>${esc(nome)}</b> <small>em ${esc(NOME_CIDADE[cidade] ?? cidade)} · ${esc(o.oQue)}</small></li>`
}

/**
 * HTML do roteiro. Puro: recebe a avaliação (`avaliarRoteiro`) e a sugestão (`recomendarSuporte`).
 * Ordem pensada para o celular: cabeçalho e a semana atual cabem na primeira tela; a lista das semanas é compacta.
 */
export function renderRoteiroHtml(r: Roteiro, av: AvaliacaoRoteiro, sug: SugestaoSuporte, cidades: Record<string, CityContent | undefined>, cidadeAtual?: string): string {
  const semanas = r.arcos.flatMap(a => a.semanas)
  const s = semanas.find(x => x.id === av.atual) ?? semanas[0]
  const a = av.semanas.find(x => x.id === s?.id)
  const jogaveis = av.semanas.filter(x => x.estado !== 'planejada').length
  const comMarca = semanas.filter(x => x.marca).length
  const nivelTxt = sug.nivelAtual && sug.nivelAtual !== sug.nivel
    ? `Pelo que já saiu de você, o apoio ${sug.nivel} cabe; você joga em ${sug.nivelAtual} e troca só se quiser.`
    : `Apoio sugerido: ${sug.nivel}.`
  const atual = s && a ? `<article class="rt-atual" data-semana="${esc(s.id)}" aria-labelledby="rt-atual-t">
      <p class="rt-rotulo">Semana ${s.n} de ${semanas.length} · sugerida ${esc(s.nivelSugerido)} · ${esc(NOME_CIDADE[s.cidade] ?? s.cidade)} · <b>${esc(ROTULO_SEMANA[a.estado])}</b></p>
      <h4 id="rt-atual-t"><span aria-hidden="true">${ICONE_SEMANA[a.estado]}</span> <span lang="${esc(r.lang)}">${esc(s.titulo)}</span></h4>
      <p>${esc(s.gancho)}</p>
      ${a.total ? `<span class="pg-barra" role="img" aria-label="${a.feitas} de ${a.total} passos"><i style="width:${Math.round((100 * a.feitas) / a.total)}%"></i></span>` : ''}
      <p class="rt-sinais">${a.total ? `<span>${a.feitas}/${a.total} passos</span>` : ''}${s.marca ? `<span>${ic('selo')} ${a.marca ? 'carimbo no Wanderbuch' : 'carimbo à frente'}</span>` : ''}${a.virada !== 'sem-virada' ? `<span>${esc(ROTULO_VIRADA[a.virada])}</span>` : ''}</p>
      <div class="rt-sugestao" data-foco="${sug.foco}">${sug.foco === 'semana'
        ? `<p><b>Sugestão:</b> comece por ${esc(nomeMorador(cidades, s.cidade, sug.onde[0]?.npc ?? s.moradores[0] ?? ''))}.</p><p class="pg-nota">${esc(nivelTxt)}</p>`
        : `<p><b>Sugestão:</b> ${esc(sug.titulo)}</p><p class="pg-nota">${esc(sug.porque)} ${esc(nivelTxt)}</p>`}</div>
      ${sug.onde.length ? `<ul class="pg-lista-simples rt-ondes">${sug.onde.slice(0, 4).map((o, i) => ondeHtml(o, s.cidade, cidadeAtual, cidades, `rt-sug-${i}`)).join('')}</ul>` : ''}
    </article>` : ''
  const lista = r.arcos.map(arco => `<li class="rt-arco"><p class="rt-arco-t"><b>${esc(arco.titulo)}</b> <small>${esc(arco.nivel)} · ${esc(arco.resumo)}</small></p>
    <ol class="pg-lista-simples">${arco.semanas.map(sem => {
      const v = av.semanas.find(x => x.id === sem.id)!
      return `<li class="rt-semana ${v.estado}${sem.id === av.atual ? ' atual' : ''}" data-semana="${esc(sem.id)}"><details><summary class="alvo-toque" data-k="rt-${esc(sem.id)}"><span aria-hidden="true">${ICONE_SEMANA[v.estado]}</span> <span class="rt-n">S${String(sem.n).padStart(2, '0')}</span> <span class="rt-t" lang="${esc(r.lang)}">${esc(sem.titulo)}</span>${v.marca ? ` <span role="img" aria-label="carimbo">${ic('selo')}</span>` : ''}${v.virada === 'demonstrada' ? ' <span aria-label="virada feita">⤴</span>' : ''}</summary>
        <p>${esc(sem.gancho)}</p>
        <p class="pg-nota">${esc(ROTULO_SEMANA[v.estado])}${v.total ? ` · ${v.feitas}/${v.total} passos` : ''} · moradores: ${sem.moradores.map(m => esc(nomeMorador(cidades, sem.cidade, m))).join(', ')}${sem.ritual ? ` · ritual: ${esc(sem.ritual.titulo)} (${sem.ritual.minutos} min)` : ''}</p>
        ${sem.virada ? `<p class="pg-nota"><b>Virada:</b> ${esc(sem.virada.descricao)} Se errar: ${esc(sem.virada.seErrar)}</p>` : ''}
        ${sem.voltam.length ? `<p class="pg-nota"><b>Voltam:</b> <span lang="${esc(r.lang)}">${sem.voltam.map(esc).join(', ')}</span></p>` : ''}
        ${sem.ponte ? `<p class="pg-nota"><b>Ponte:</b> ${esc(sem.ponte)}</p>` : ''}
        ${sem.estado === 'jogavel' && sem.praticar.length ? `<ul class="pg-lista-simples rt-ondes">${sem.praticar.slice(0, 4).map((o, i) => ondeHtml(o, sem.cidade, cidadeAtual, cidades, `rt-${sem.id}-${i}`)).join('')}</ul>` : sem.estado === 'planejada' ? '<p class="pg-nota">Semana em preparação: os moradores já estão na cidade para conversar.</p>' : ''}
      </details></li>`
    }).join('')}</ol></li>`).join('')
  return `<section class="rt" aria-label="Roteiro">
    <header class="rt-topo"><h3>${ic('bussola')} ${esc(r.titulo)}</h3>
      <p class="pg-nota">${jogaveis} de ${semanas.length} semanas jogáveis · ${av.marcas}/${comMarca} carimbos · ${av.viradas} virada${av.viradas === 1 ? '' : 's'} feita${av.viradas === 1 ? '' : 's'}${av.voltamHoje.length ? ` · ${av.voltamHoje.length} palavra${av.voltamHoje.length === 1 ? ' volta' : 's voltam'} hoje` : ''}. Nada fica trancado: qualquer semana, qualquer nível, e as lições abaixo continuam livres.</p></header>
    ${atual}
    <h4 class="rt-semanas-t">As ${semanas.length} semanas do ano de estrada</h4><ol class="pg-lista-simples rt-arcos">${lista}</ol>
  </section>`
}
