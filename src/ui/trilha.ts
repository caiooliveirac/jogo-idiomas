// 🧭 Trilha: as lições do currículo da cidade, o que já está firme, o que falta e onde praticar.
// Lê o maior nível de evidência por item do registro da conta (conversa livre); nada é gravado aqui.
// Nada bloqueia (T-15): a "próxima" é sugestão. Regras: skill `jogo-curso`, vault `codigo/curriculo.md`.
import { licoesDe, progressoLicoes, servidoPor, type CurriculoIdioma, type EvidenciaNivel } from '../core/curriculo.ts'
import type { CityContent } from '../core/types.ts'
import { avaliarProgressoRoteiro, recomendarSuporte, type EntradaProgressoRoteiro, type Roteiro } from '../core/roteiro.ts'
import roteiroJson from '../content/data/roteiro-a1-b1.json' with { type: 'json' }
import { esc } from './vocab.ts'

/** Roteiro A1→B1 shipped (validado no gate de entrega). */
export const ROTEIRO_A1_B1 = roteiroJson as unknown as Roteiro
const PAPEL_ROTULO = { hospede: 'Hóspede — pedir e entender', colega: 'Colega — fazer junto', anfitriao: 'Anfitrião — ensinar quem chega' } as const

/**
 * Visualização viva do Roteiro no Wanderbuch: cartão da semana atual (suporte sugerido
 * sem trava, carimbos, próximo passo na cidade) + as 12 semanas recolhidas por arco.
 * Nada bloqueia: toda semana é sugestão, e as lições do currículo seguem logo abaixo.
 */
export function renderRoteiroHtml(entrada: EntradaProgressoRoteiro & { lang?: string } = { flags: [] }, roteiro: Roteiro = ROTEIRO_A1_B1): string {
  const prog = avaliarProgressoRoteiro(roteiro, entrada)
  const rec = recomendarSuporte(roteiro, entrada)
  const atual = prog.atual
  const cartao = atual ? `<div class="roteiro-atual">
      <p><b>${esc(atual.semana.titulo)}</b> <small>${atual.semana.nivel} · ${esc(PAPEL_ROTULO[atual.semana.papel])}</small></p>
      <p>Suporte sugerido: <b>${rec.nivelSuporte}</b> · foco em <b>${esc(rec.focoSkill)}</b>${rec.viradaPronta ? ' · <em>virada pronta: tente sem glosa</em>' : ''} <small>(sugestão — nada fica trancado)</small></p>
      <p><small>${esc(rec.motivo)}</small></p>
      <p>Ritual: ${esc(atual.semana.ritual)}</p>
      <p>Próximo passo na cidade: <b>${esc(atual.semana.ondePraticar)}</b> · ${atual.etapasFeitas}/${atual.etapasTotal} etapas</p>
    </div>` : '<p class="roteiro-atual">Wanderbuch completo: os 12 carimbos estão com você. 🎉</p>'
  const arcos = roteiro.arcos.map(arco => {
    const semanas = arco.semanas.map(s => {
      const p = prog.semanas.find(x => x.semana.id === s.id)!
      const carimbo = p.carimbada ? '●' : p.estado === 'em-curso' ? '◐' : '○'
      return `<li class="roteiro-semana ${p.estado}" data-semana="${esc(s.id)}"><details${atual?.semana.id === s.id ? ' open' : ''}>
        <summary class="alvo-toque"><span aria-hidden="true">${carimbo}</span> <b>${esc(s.titulo)}</b> <small>${esc(PAPEL_ROTULO[s.papel].split(' — ')[0])}</small></summary>
        <p>${esc(s.ritual)}</p><p><small>Onde praticar: ${esc(s.ondePraticar)} · Palavras: ${s.vocabulario.map(esc).join(' · ')}</small></p>
        <p><small>${s.etapas.map(e => `${e.virada ? '↯ ' : ''}${esc(e.titulo)}`).join(' → ')}</small></p>
      </details></li>`
    }).join('')
    return `<h4 class="roteiro-arco">${esc(arco.titulo)}</h4><ol class="roteiro-lista">${semanas}</ol>`
  }).join('')
  return `<section class="roteiro" aria-label="Roteiro de aprendizado no Wanderbuch">
    <h3>📖 Roteiro de aprendizado · Wanderbuch <small>${prog.carimbos} de ${prog.carimbosTotal} carimbos</small></h3>
    <p><small>Três papéis, uma palavra: você pede como hóspede, faz junto como colega e ensina como anfitrião. O carimbo vem só do que você demonstrou sem ajuda.</small></p>
    ${cartao}${arcos}</section>`
}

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
