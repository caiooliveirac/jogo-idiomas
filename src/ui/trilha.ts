// 🧭 Trilha e Roteiro A1→B1 (Wanderbuch): lições do currículo e jornada multi-semana Freiburg ↔ Estrasburgo.
// Lê evidências reais do perfil, vocabulário e currículo; nada é gravado aqui e nada fica trancado por CEFR (T-15).
import roteiroRaw from '../content/data/roteiro-a1-b1.json' with { type: 'json' }
import { licoesDe, progressoLicoes, servidoPor, type CurriculoIdioma, type EvidenciaNivel } from '../core/curriculo.ts'
import type { Skill } from '../core/pedagogia.ts'
import {
  avaliarProgressoRoteiro,
  recomendarSuporteRoteiro,
  type ProgressoRoteiro,
  type ProgressoRoteiroInput,
  type RecomendacaoSuporte,
  type RoteiroDef,
} from '../core/roteiro.ts'
import type { CityContent, Level } from '../core/types.ts'
import { esc } from './vocab.ts'

export const ROTEIRO_PADRAO: RoteiroDef = roteiroRaw as RoteiroDef

const ICONE = { firme: '✓', 'em-curso': '✱', nova: '○' } as const
const ICONE_SEMANA = { consolidada: '✓', 'em-curso': '✱', 'nao-iniciada': '○' } as const
const NOME_FONTE = (c: CurriculoIdioma, id: string) => (c.fontes.find(f => f.id === id)?.obra ?? id).split(' · ').pop()!.replace(/\s*\(.*$/, '')
const SKILL_ROTULO: Record<Skill, string> = {
  leitura: 'Leitura',
  escuta: 'Escuta',
  fala: 'Fala',
  escrita: 'Escrita',
  gramatica: 'Gramática',
  vocabulario: 'Vocabulário',
}
const CIDADE_ROTULO: Record<string, string> = {
  freiburg: 'Freiburg',
  strasbourg: 'Estrasburgo',
}
const MODALIDADE_ROTULO: Record<string, string> = {
  'escolha-dialogo': 'Diálogo',
  cloze: 'Lacuna',
  'escuta-identificar': 'Escuta (MP3)',
  'leitura-identificar': 'Leitura',
  'leitura-placa': 'Placa',
  'fala-livre': 'Fala',
  'escrita-curta': 'Escrita',
}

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

function nomeMorador(city: CityContent | undefined, npcId: string): string {
  const npc = city?.npcs.find(n => n.id === npcId)
  if (npc) return city?.speakers[npc.who] ?? city?.speakers[npc.id] ?? npc.id
  return city?.speakers[npcId] ?? npcId.charAt(0).toUpperCase() + npcId.slice(1)
}

export interface RenderRoteiroOptions {
  roteiro?: RoteiroDef
  progresso: ProgressoRoteiro
  recomendacao: RecomendacaoSuporte
  city?: CityContent
  nivelAtual?: Level
}

/**
 * Renderiza o Roteiro de Aprendizado A1→B1 (Wanderbuch) para a aba Percurso de Meu progresso:
 * - Cabeçalho + cartão da semana/arco atual sempre visíveis na 1ª tela sem rolar;
 * - 3 arcos recolhíveis (apenas o atual aberto por padrão) mantendo a rolagem compacta;
 * - Zero bloqueio por CEFR: todas as semanas são abertas e livres.
 */
export function renderRoteiroHtml(opts: RenderRoteiroOptions): string {
  const roteiro = opts.roteiro ?? ROTEIRO_PADRAO
  const { progresso, recomendacao, city } = opts
  const semAtualDef = roteiro.semanas.find(s => s.id === progresso.semanaAtualId) ?? roteiro.semanas[0]
  const semAtualProg = progresso.semanas.find(s => s.semanaId === semAtualDef.id) ?? progresso.semanas[0]
  const arcoAtualDef = roteiro.arcos.find(a => a.id === semAtualDef.arcoId) ?? roteiro.arcos[0]

  const pctCarimbos = progresso.totalCarimbos > 0
    ? Math.round((100 * progresso.carimbosConquistados) / progresso.totalCarimbos)
    : 0
  const nivelVisivel = opts.nivelAtual ?? recomendacao.nivelSugerido
  const naMesmaCidade = !city || city.id === semAtualDef.cidade
  const primeiroNpcNaRua = naMesmaCidade
    ? semAtualDef.moradores.find(id => city?.npcs.some(n => n.id === id))
    : undefined
  const nomesPratica = semAtualDef.moradores.slice(0, 4).map(id => nomeMorador(city, id))
  const retomar = recomendacao.palavrasParaRetomar.slice(0, 3).map(w => w.termo)

  const arcosHtml = roteiro.arcos.map(arco => {
    const ap = progresso.arcos.find(x => x.arcoId === arco.id)
    const aberto = arco.id === arcoAtualDef.id
    const semanasDoArco = arco.semanasIds
      .map(id => roteiro.semanas.find(s => s.id === id))
      .filter((s): s is RoteiroDef['semanas'][number] => Boolean(s))
      .map(sem => {
        const sp = progresso.semanas.find(x => x.semanaId === sem.id)!
        const atual = sem.id === semAtualDef.id
        const npcBtn = city && city.id === sem.cidade
          ? sem.moradores.find(id => city.npcs.some(n => n.id === id))
          : undefined
        const modsAtivas = [...new Set(sem.modalidades.ativas.map(m => MODALIDADE_ROTULO[m.modalidade] ?? m.modalidade))]
        const escutaInfo = sem.modalidades.escutaAmbientalMp3?.length
          ? `${sem.modalidades.escutaAmbientalMp3.length} áudio(s) ambiental(is) real(is)`
          : 'escuta ativa aguardando gravação'
        const supAtual = sem.suportePorNivel[nivelVisivel]
        return `<li class="rt-semana ${sp.estado}${atual ? ' atual' : ''}" data-semana="${esc(sem.id)}" data-bloqueada="false">
          <details>
            <summary class="alvo-toque" data-k="sem-${esc(sem.id)}">
              <span class="rt-icone" aria-hidden="true">${ICONE_SEMANA[sp.estado]}</span>
              <span class="rt-sem-titulo"><b>Sem. ${sem.numero} · ${esc(sem.titulo)}</b>
                <small>${esc(CIDADE_ROTULO[sem.cidade] ?? sem.cidade)} · ${sem.nivelSugerido} sugerido</small></span>
              <em class="pg-grau" data-grau="${sp.carimboConquistado ? 'recuperacao' : atual ? 'apoio' : 'nada'}">${sp.carimboConquistado ? 'Carimbo ✓' : atual ? 'Atual' : 'Livre'}</em>
            </summary>
            <div class="rt-sem-corpo">
              <p class="rt-sem-sub">${esc(sem.subtitulo)}</p>
              <p><b>Wanderbuch:</b> ${esc(sem.marcoWanderbuch.titulo)} <small>(${sp.carimboConquistado ? 'conquistado por evidência' : 'fecha com evidência sem ajuda'})</small></p>
              <p><b>Virada${sem.virada.semGlosa ? ' sem glosa' : ''}:</b> ${esc(sem.virada.titulo)}</p>
              <p><b>Blocos prontos:</b> ${sem.blocosProntos.map(b => `<span class="pg-alvo" lang="${esc(sem.lang)}">«${esc(b.frase)}»</span>`).join(' · ')}</p>
              ${sem.retomadas.length ? `<p><b>Voltam na história:</b> ${sem.retomadas.map(r => `${esc(r.palavra)} (${esc(nomeMorador(city, r.origemNpc))} → ${esc(nomeMorador(city, r.retornoNpc))})`).join(' · ')}</p>` : ''}
              <p><b>Canais:</b> ${esc(modsAtivas.join(' · '))} <small>(${esc(escutaInfo)})</small></p>
              <p><b>Suporte ${nivelVisivel}:</b> ${esc(supAtual.apoio)} <small>Nada bloqueia A1/A2/B1.</small></p>
              <p><b>Onde praticar:</b> ${sem.moradores.map(id => esc(nomeMorador(city, id))).join(', ')}</p>
              ${npcBtn ? `<button type="button" class="pg-mini alvo-toque" data-acao="procurar" data-npc="${esc(npcBtn)}" data-k="rt-ir-${esc(sem.id)}">Procurar ${esc(nomeMorador(city, npcBtn))} na cidade</button>` : ''}
            </div>
          </details>
        </li>`
      })
      .join('')

    return `<details class="rt-arco ${ap?.estado ?? 'nao-iniciada'}" data-arco="${esc(arco.id)}" data-bloqueado="false"${aberto ? ' open' : ''}>
      <summary class="alvo-toque" data-k="arco-${esc(arco.id)}">
        <span class="rt-arco-cab"><b>${esc(arco.titulo)}</b> <small>${esc(arco.papelSocial)} · ${arco.nivelSugerido}</small></span>
        <span class="rt-arco-meta">${ap?.carimbosConquistados ?? 0}/${ap?.totalCarimbos ?? arco.semanasIds.length} carimbos</span>
      </summary>
      <ol class="rt-arco-lista">${semanasDoArco}</ol>
    </details>`
  }).join('')

  return `<section class="rt-roteiro" aria-label="Roteiro de aprendizado A1 a B1">
    <header class="rt-topo">
      <div class="rt-topo-linha">
        <h3 class="rt-titulo">Roteiro · Wanderbuch</h3>
        <em class="pg-grau" data-grau="recuperacao" data-livre="true">Livre · nada tranca</em>
      </div>
      <div class="rt-progresso-linha">
        <span><b>${progresso.carimbosConquistados}/${progresso.totalCarimbos}</b> carimbos · <b>${progresso.viradasConcluidas}/${progresso.totalViradas}</b> viradas</span>
        <span class="rt-barra" role="img" aria-label="${progresso.carimbosConquistados} de ${progresso.totalCarimbos} carimbos conquistados"><i style="width:${pctCarimbos}%"></i></span>
      </div>
    </header>

    <article class="rt-atual" data-semana-atual="${esc(semAtualDef.id)}" data-nivel-sugerido="${recomendacao.nivelSugerido}">
      <div class="rt-atual-cab">
        <div>
          <p class="rt-kicker">Arco ${arcoAtualDef.ordem} · Semana&nbsp;${semAtualDef.numero} · ${esc(CIDADE_ROTULO[semAtualDef.cidade] ?? semAtualDef.cidade)}</p>
          <h4 class="rt-atual-titulo">${esc(semAtualDef.titulo)}</h4>
        </div>
        <em class="pg-grau" data-grau="apoio">Suporte ${recomendacao.nivelSugerido}</em>
      </div>
      <p class="rt-atual-sub">${esc(semAtualDef.subtitulo)}</p>
      <div class="rt-atual-grid">
        <div class="rt-meta-box">
          <small>Wanderbuch</small>
          <b>${esc(semAtualDef.marcoWanderbuch.titulo)}</b>
          <span>${semAtualProg.carimboConquistado ? 'Carimbo conquistado por evidência' : `${semAtualProg.evidenciasDemonstradas} evidência(s) sem ajuda · fecha na virada`}</span>
        </div>
        <div class="rt-meta-box">
          <small>Suporte adaptativo (sem trava)</small>
          <b>${recomendacao.nivelSugerido} sugerido · foco em ${esc(SKILL_ROTULO[recomendacao.habilidadeFoco])}</b>
          <span>${esc(recomendacao.motivoNivel)}</span>
        </div>
      </div>
      <p class="rt-virada-linha"><b>Próxima virada${semAtualDef.virada.semGlosa ? ' (sem glosa)' : ''}:</b> ${esc(semAtualDef.virada.titulo)}</p>
      <p class="rt-onde-linha"><b>Onde praticar em ${esc(CIDADE_ROTULO[semAtualDef.cidade] ?? semAtualDef.cidade)}:</b> ${nomesPratica.map(esc).join(', ')}${retomar.length ? ` · <small>Voltam: ${retomar.map(esc).join(', ')}</small>` : ''}</p>
      ${primeiroNpcNaRua ? `<div class="rt-acoes"><button type="button" class="pg-botao rt-cta alvo-toque" data-acao="procurar" data-npc="${esc(primeiroNpcNaRua)}" data-k="rt-cta">Procurar ${esc(nomeMorador(city, primeiroNpcNaRua))} na cidade</button></div>` : ''}
    </article>

    <div class="rt-semanas" aria-label="Arcos e semanas do roteiro">
      ${arcosHtml}
    </div>
  </section>`
}

/** Constrói o bloco do Roteiro A1→B1 para uma cidade/idioma coberto (ou string vazia para idiomas fora deste roteiro). */
export function renderRoteiroParaCidade(
  lang: string,
  city: CityContent | undefined,
  input: ProgressoRoteiroInput & { nivelAtual?: Level; evidenciasDoIdioma?: Record<string, EvidenciaNivel> | Map<string, EvidenciaNivel> },
  roteiro: RoteiroDef = ROTEIRO_PADRAO,
): string {
  const normLang = lang.trim().toLowerCase()
  if (!roteiro.idiomas.includes(normLang)) return ''
  const progresso = avaliarProgressoRoteiro(roteiro, {
    ...input,
    cidadeAtual: city?.id ?? input.cidadeAtual,
    langAtual: normLang,
  })
  const recomendacao = recomendarSuporteRoteiro(roteiro, progresso, {
    lang: normLang,
    cidadeAtual: city?.id ?? input.cidadeAtual,
    nivelEscolhido: input.nivelAtual,
    profile: input.profile,
    vocab: input.vocab,
    evidenciasCurriculo: input.evidenciasDoIdioma ?? input.evidenciasCurriculo?.[normLang],
    agora: input.agora,
  })
  return renderRoteiroHtml({ roteiro, progresso, recomendacao, city, nivelAtual: input.nivelAtual })
}

/** HTML da trilha de lições do currículo. `niveis`: maior nível por item (`niveisPorItem`); `city` diz onde praticar. */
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
