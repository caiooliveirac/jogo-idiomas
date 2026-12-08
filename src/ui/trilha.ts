// 🧭 Trilha: as lições do currículo da cidade, o que já está firme, o que falta e onde praticar.
// Lê o maior nível de evidência por item do registro da conta (conversa livre); nada é gravado aqui.
// Nada bloqueia (T-15): a "próxima" é sugestão. Regras: skill `jogo-curso`, vault `codigo/curriculo.md`.
import { licoesDe, progressoLicoes, servidoPor, type CurriculoIdioma, type EvidenciaNivel } from '../core/curriculo.ts'
import type { CityContent } from '../core/types.ts'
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
