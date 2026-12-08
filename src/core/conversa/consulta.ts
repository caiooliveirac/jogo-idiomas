// Leituras do Caderno "Meu progresso" (sem DOM): o que cada área mostra, a partir do índice da conta, do
// currículo e do conteúdo da cidade. A busca corre sobre a coleção inteira; a tela só monta a página pedida.
import { cobertura, licoesDe, progressoLicoes, servidoPor, trechosDaCidade, type CurriculoIdioma, type EvidenciaNivel, type ItemCurriculo } from '../curriculo.ts'
import { grafiaAr } from './escrita.ts'
import { acharItens } from './motor.ts'
import type { ErroRegistrado, Ficha } from './tipos.ts'
import type { CityContent } from '../types.ts'
import { LEVELS } from '../types.ts'
import type { VocabEntry } from '../vocab.ts'
import { fazSozinho } from './adaptacao.ts'
import { DIA_MS, DIAS_LEMBROU, grauDoIndice, type Amostras, type DetalheItem, type Grau, type Habilidade, type Indice, type IndiceItem, type Marco, type NomeMarco } from './livro.ts'

export type TipoLinha = 'palavra' | 'expressao' | 'construcao' | 'variante' | 'objetivo' | 'outro'
export const TIPO_ROTULO: Record<TipoLinha, string> = { palavra: 'Palavras', expressao: 'Expressões', construcao: 'Construções', variante: 'Variantes', objetivo: 'Objetivos', outro: 'Escrita e som' }
export const GRAU_ROTULO: Record<Grau, string> = { contato: 'só vi', apoio: 'com apoio', recuperacao: 'sozinho', reutilizacao: 'em outro contexto' }

export interface Linha {
  id: string
  tipo: TipoLinha
  rotulo: string
  pt: string
  grau: Grau
  n: IndiceItem['n']
  /** Primeiro e último encontro. */
  t0: number
  t: number
  /** Uma recuperação observada venceu sete dias ou mais. */
  lembrou: boolean
  chave: string
}

/** Texto comparável para a busca: sem acento nem marca, minúsculo; árabe sem harakat; kana e hanzi como estão. */
export function chaveBusca(s: string, lang = ''): string {
  const t = lang === 'ar' || lang === 'arz' ? grafiaAr(s) : s
  return t.normalize('NFKD').replace(/[̀-ًͯ-ْـ]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

const tipoDoId = (id: string): TipoLinha => {
  if (id.startsWith('x:')) return 'variante'
  if (id.startsWith('v:')) return 'palavra'
  const t = id.split('.')[1]
  return t === 'lex' ? 'palavra' : t === 'voc' ? 'expressao' : t === 'gram' ? 'construcao' : t === 'can' ? 'objetivo' : 'outro'
}

/** Coleção do repertório: tudo que a conta já encontrou no idioma (menos objetivos e missões, que têm área própria). */
export function linhasDoRepertorio(ind: Indice, itens: readonly ItemCurriculo[], lang: string): Linha[] {
  const porId = new Map(itens.map(i => [i.id, i]))
  const out: Linha[] = []
  for (const [id, it] of Object.entries(ind)) {
    if (id.startsWith('m:')) continue
    const tipo = tipoDoId(id)
    if (tipo === 'objetivo') continue
    const cat = porId.get(id)
    const rotulo = cat?.formas?.[0] ?? it.f ?? cat?.titulo ?? id.split(/[.:]/).pop() ?? id
    const pt = cat?.pt ?? it.p ?? cat?.titulo ?? ''
    out.push({
      id, tipo, rotulo, pt, grau: grauDoIndice(it), n: it.n, t0: it.t0, t: it.t, lembrou: (it.i ?? 0) >= DIAS_LEMBROU,
      chave: chaveBusca([rotulo, pt, ...(cat?.formas ?? []), ...(cat?.romanizacao ?? []), cat?.titulo ?? ''].join(' '), lang),
    })
  }
  // Ordem de entrada na coleção (o mais novo primeiro): praticar um item não o tira do lugar na lista.
  return out.sort((a, b) => b.t0 - a.t0 || a.rotulo.localeCompare(b.rotulo))
}

export interface Consulta { q: string; tipo: TipoLinha | ''; grau: Grau | 'lembrou' | 'nada' | ''; pagina: number }
export const consultaVazia = (): Consulta => ({ q: '', tipo: '', grau: '', pagina: 0 })
export const POR_PAGINA = 20

/** Busca e filtros sobre a coleção inteira; devolve só a página pedida. */
export function consultar<T extends { chave: string; tipo?: TipoLinha; grau?: Grau | null; lembrou?: boolean }>(linhas: readonly T[], c: Consulta, lang: string, porPagina = POR_PAGINA) {
  const termos = chaveBusca(c.q, lang).split(' ').filter(Boolean)
  const achadas = linhas.filter(l => (!c.tipo || l.tipo === c.tipo)
    && (!c.grau || (c.grau === 'lembrou' ? l.lembrou : c.grau === 'nada' ? !l.grau : c.grau === 'recuperacao' ? l.grau === 'recuperacao' || l.grau === 'reutilizacao' : l.grau === c.grau))
    && termos.every(t => l.chave.includes(t)))
  const paginas = Math.max(1, Math.ceil(achadas.length / porPagina))
  const pagina = Math.min(Math.max(0, c.pagina), paginas - 1)
  return { total: achadas.length, paginas, pagina, linhas: achadas.slice(pagina * porPagina, (pagina + 1) * porPagina) }
}

// ───────────────────────── O que consigo fazer ─────────────────────────

export interface LinhaObjetivo {
  /** `op:<morador>:<objetivo>` (situação de um morador) ou o id do objetivo. */
  chaveId: string
  objetivo: string
  /** Situação concreta ("Pedir uma bebida") ou o objetivo do currículo. */
  rotulo: string
  detalhe: string
  npc: string
  tipo: 'objetivo'
  grau: Grau | null
  lembrou: boolean
  t: number
  chave: string
}

/** Situações (o que os moradores dão para fazer) e objetivos do currículo, com o que a conta já provou em cada um. */
export function linhasDeObjetivos(ind: Indice, itens: readonly ItemCurriculo[], o: { lang: string; fichas?: Record<string, Ficha>; city?: CityContent }): LinhaObjetivo[] {
  const out: LinhaObjetivo[] = []
  const porId = new Map(itens.map(i => [i.id, i]))
  for (const f of Object.values(o.fichas ?? {})) for (const op of f.oportunidades ?? []) {
    const it = ind[op.objetivo]
    const usados = [op.objetivo, ...op.expressoes].map(id => ind[id]).filter(Boolean) as IndiceItem[]
    const grau: Grau | null = fazSozinho(ind, op) ? (usados.some(x => x.n[3]) ? 'reutilizacao' : 'recuperacao') : usados.some(x => x.n[1]) ? 'apoio' : usados.length ? 'contato' : null
    out.push({
      chaveId: `op:${f.id}:${op.objetivo}`, objetivo: op.objetivo, rotulo: op.situacao, detalhe: `com ${f.nome} · ${porId.get(op.objetivo)?.titulo ?? ''}`, npc: f.id, tipo: 'objetivo',
      grau, lembrou: usados.some(x => (x.i ?? 0) >= DIAS_LEMBROU), t: Math.max(0, ...usados.map(x => x.t), it?.t ?? 0), chave: chaveBusca(`${op.situacao} ${f.nome} ${porId.get(op.objetivo)?.titulo ?? ''}`, o.lang),
    })
  }
  const servidos = o.city ? servidoPor(o.city) : new Map<string, string[]>()
  for (const i of itens) {
    if (i.tipo !== 'can' || i.obsoleto || (!ind[i.id] && !servidos.has(i.id))) continue
    const it = ind[i.id]
    out.push({
      chaveId: i.id, objetivo: i.id, rotulo: i.titulo, detalhe: `${i.nivel}${servidos.has(i.id) ? ' · tem cena nesta cidade' : ''}`, npc: '', tipo: 'objetivo',
      grau: it ? grauDoIndice(it) : null, lembrou: (it?.i ?? 0) >= DIAS_LEMBROU, t: it?.t ?? 0, chave: chaveBusca(`${i.titulo} ${(i.formas ?? []).join(' ')}`, o.lang),
    })
  }
  const peso = (l: LinhaObjetivo) => (l.chaveId.startsWith('op:') ? 2 : 0) + (l.grau ? 1 : 0)
  return out.sort((a, b) => peso(b) - peso(a) || b.t - a.t || a.rotulo.localeCompare(b.rotulo))
}

/** "De que outro jeito posso dizer?": frases reais do jogo para o mesmo objetivo (currículo, cenas e moradores). */
export function outrosJeitos(objetivo: string, itens: readonly ItemCurriculo[], o: { lang: string; city?: CityContent; fichas?: Record<string, Ficha>; menos?: readonly string[]; teto?: number }): { orig: string; pt: string; de: string }[] {
  const out: { orig: string; pt: string; de: string }[] = []
  const vistos = new Set((o.menos ?? []).map(x => chaveBusca(x)))
  const por = (orig: string, pt: string, de: string) => { const k = chaveBusca(orig); if (k && !vistos.has(k)) { vistos.add(k); out.push({ orig, pt, de }) } }
  for (const f of Object.values(o.fichas ?? {})) for (const op of f.oportunidades ?? []) if (op.objetivo === objetivo) for (const a of op.alternativas ?? []) por(a.orig, a.pt, `aceito por ${f.nome}`)
  const can = itens.find(i => i.id === objetivo)
  // Numa cena que declara o objetivo, só entra a resposta que de fato o cumpre (uma variante dela traz a
  // frase-modelo); as variantes autorais da mesma resposta dizem o mesmo de outro jeito ("Schwarz, bitte").
  const cumpre = (t: string) => Boolean(can) && acharItens(o.lang, [can!], t).length > 0
  if (o.city) for (const nivel of LEVELS) for (const node of Object.values(o.city.dialog[nivel] ?? {})) {
    if (!(node.curriculo ?? []).includes(objetivo)) continue
    for (const c of node.choices) {
      const textos = [c.de, ...(c.producoes ?? [])]
      if (c.ok && !c.info && textos.some(cumpre)) for (const t of textos) por(t, c.pt, `cena com ${o.city.speakers[node.lines.at(-1)?.who ?? ''] ?? 'morador'}`)
    }
  }
  for (const f of can?.formas ?? []) por(f, can?.pt ?? '', 'frase-modelo do currículo')
  return out.slice(0, o.teto ?? 8)
}

// ───────────────────────── Revisões e dificuldades ─────────────────────────

export interface LinhaRevisao {
  /** Item a praticar (id do índice) ou erro (`e:<id>`). */
  id: string
  item: string | null
  rotulo: string
  pt: string
  motivo: 'erro' | 'vencida' | 'apoio' | 'esfriando' | 'so-vi'
  porque: string
  /** Quando volta (ms); passado = já venceu. */
  quando: number
}

/** O que reencontrar e por quê: erros que voltam, revisão espaçada vencida, o que só saiu com ajuda, o que está esfriando. */
export function linhasDeRevisao(ind: Indice, itens: readonly ItemCurriculo[], o: { lang: string; agora: number; erros: readonly ErroRegistrado[]; vencidas: readonly VocabEntry[]; teto?: number }): LinhaRevisao[] {
  const out: LinhaRevisao[] = []
  const porId = new Map(itens.map(i => [i.id, i]))
  const dias = (ms: number) => Math.max(0, Math.floor(ms / DIA_MS))
  for (const e of o.erros) {
    if (e.lang !== o.lang) continue
    out.push({
      id: `e:${e.id}`, item: e.itens[0] ?? null, rotulo: e.natural.orig, pt: e.natural.pt, motivo: 'erro', quando: e.proxima,
      porque: `Você escreveu "${e.disse.at(-1) ?? ''}". ${e.porque} Errou ${e.vezes}×, acertou sozinho ${e.acertos}×.`,
    })
  }
  for (const v of o.vencidas) {
    out.push({ id: `v:${v.key}`, item: `v:${v.key}`, rotulo: v.termo, pt: v.pt, motivo: 'vencida', quando: v.due, porque: `Revisão espaçada venceu${o.agora - v.due > DIA_MS ? ` há ${dias(o.agora - v.due)} dia(s)` : ' hoje'}: o intervalo era de ${Math.max(1, Math.round(v.intervaloDias))} dia(s).` })
  }
  const ja = new Set(out.map(x => x.item))
  for (const [id, it] of Object.entries(ind)) {
    if (/^[mx]:/.test(id) || id.includes('.can.') || ja.has(id)) continue
    const cat = porId.get(id)
    const rotulo = cat?.formas?.[0] ?? it.f ?? cat?.titulo ?? id
    const pt = cat?.pt ?? it.p ?? cat?.titulo ?? ''
    const sozinho = it.n[2] + it.n[3] > 0
    if (!sozinho && it.n[1] > 0) out.push({ id, item: id, rotulo, pt, motivo: 'apoio', quando: it.t, porque: `Só saiu com ajuda (${it.n[1]}×: sugestão, opção tocada ou resposta à vista). Falta dizer sem apoio.` })
    else if (sozinho && o.agora - it.t >= 14 * DIA_MS) out.push({ id, item: id, rotulo, pt, motivo: 'esfriando', quando: it.t + 14 * DIA_MS, porque: `Você disse sozinho, mas não reencontra há ${dias(o.agora - it.t)} dias.` })
    else if (!sozinho && it.n[1] === 0 && it.n[0] >= 3) out.push({ id, item: id, rotulo, pt, motivo: 'so-vi', quando: it.t, porque: `Apareceu ${it.n[0]}× na fala dos moradores e você ainda não usou.` })
  }
  const ordem: Record<LinhaRevisao['motivo'], number> = { erro: 0, vencida: 1, apoio: 2, esfriando: 3, 'so-vi': 4 }
  return out.sort((a, b) => ordem[a.motivo] - ordem[b.motivo] || a.quando - b.quando).slice(0, o.teto ?? 80)
}

// ───────────────────────── Percurso do idioma ─────────────────────────

export interface LinhaLicao {
  id: string
  secao: string
  fonte: string
  nivel: string
  estado: 'nova' | 'em-curso' | 'firme'
  proxima: boolean
  medidos: number
  ditos: number
  entendidos: number
  vistos: number
  /** Itens da lição que alguma cena ou fala desta cidade já oferece. */
  cobertos: number
  total: number
  faltam: { id: string; titulo: string }[]
  /** Onde praticar (`cidade/nó` ou `cidade/morador:<id>`). */
  onde: string[]
}

/** Lições na ordem da fonte, com o que a conta já provou, quanto a cidade cobre e onde praticar. */
export function percursoDoIdioma(c: CurriculoIdioma, niveis: Map<string, EvidenciaNivel>, city?: CityContent): { fontes: CurriculoIdioma['fontes']; licoes: LinhaLicao[]; firmes: number } {
  const prog = progressoLicoes(c, niveis)
  const porLicao = new Map(prog.licoes.map(p => [p.licao, p]))
  const porId = new Map(c.itens.map(i => [i.id, i]))
  const serve = city ? servidoPor(city) : new Map<string, string[]>()
  const cob = city ? new Map(cobertura(c, trechosDaCidade(city)).map(x => [x.item, x.onde.length > 0])) : new Map<string, boolean>()
  const nomeFonte = (id: string) => (c.fontes.find(f => f.id === id)?.obra ?? id).split(' · ').pop()!.replace(/\s*\(.*$/, '')
  const licoes = licoesDe(c).map((l): LinhaLicao => {
    const p = porLicao.get(l.id)!
    return {
      id: l.id, secao: l.secao, fonte: nomeFonte(l.fonte), nivel: l.nivel, estado: p.estado, proxima: l.id === prog.proxima, medidos: p.medidos,
      ditos: p.porNivel.recuperado + p.porNivel.reutilizado, entendidos: p.porNivel.entendido, vistos: p.porNivel.visto,
      cobertos: l.itens.filter(i => cob.get(i) || serve.has(i)).length, total: l.itens.length,
      faltam: p.faltam.map(id => ({ id, titulo: porId.get(id)?.titulo ?? id })),
      onde: [...new Set(l.itens.flatMap(i => serve.get(i) ?? []))],
    }
  })
  return { fontes: c.fontes, licoes, firmes: licoes.filter(l => l.estado === 'firme').length }
}

// ───────────────────────── Habilidades ─────────────────────────

export const HABILIDADE_ROTULO: Record<Habilidade, string> = { leitura: 'Leitura', escuta: 'Escuta', fala: 'Fala', escrita: 'Escrita', interacao: 'Interação' }
/** Menos que isto de produção (sozinho + apoio) e o jogo diz que faltam amostras. */
export const AMOSTRAS_MINIMAS = 3

export interface LinhaHabilidade {
  id: Habilidade
  rotulo: string
  amostras: Amostras
  faltam: boolean
  /** O que conta como amostra desta habilidade (como o jogo sabe). */
  como: string
  /** Oportunidade que já existe no jogo para colher amostra. */
  oportunidade: string
}

const COMO: Record<Habilidade, string> = {
  leitura: 'Conta quando você responde ao sentido de uma fala escrita. Com a tradução à vista ou tocando numa opção, é leitura com apoio.',
  escuta: 'Conta só quando a tarefa é de ouvir (áudio sem texto antes). Ouvir com o texto na tela é contato.',
  fala: 'Conta só quando o aparelho de fato ouviu sua voz. Digitar não é falar.',
  escrita: 'Conta quando a forma sai digitada por você, sem estar numa sugestão aberta, numa opção ou na fala anterior.',
  interacao: 'Conta quando você produz numa troca ao vivo com um morador (conversa livre ou cena), não numa ficha de prática.',
}

export function linhasDeHabilidade(hab: Record<Habilidade, Amostras>, o: { city?: CityContent; fichas?: Record<string, Ficha> }): LinhaHabilidade[] {
  const desafio = (ok: (d: NonNullable<CityContent['challenges']>[number]) => boolean) => o.city?.challenges?.find(ok)
  const com = (d?: NonNullable<CityContent['challenges']>[number]) => d ? `"${d.titulo}"${d.contexto.npc ? ` com ${o.city?.speakers[d.contexto.npc] ?? d.contexto.npc}` : ''}` : ''
  const morador = Object.values(o.fichas ?? {})[0]?.nome
  const onde: Record<Habilidade, string> = {
    leitura: com(desafio(d => d.skill === 'leitura')) ? `Missão ${com(desafio(d => d.skill === 'leitura'))}: ler e agir sem abrir a tradução.` : 'Nas cenas, esconda a tradução (T) antes de responder.',
    escuta: com(desafio(d => d.skill === 'escuta' || d.modalidade === 'escuta-identificar')) ? `Missão ${com(desafio(d => d.skill === 'escuta' || d.modalidade === 'escuta-identificar'))}: o áudio vem antes do texto.` : 'Nesta cidade ainda não há tarefa só de áudio; ouvir com 🔊 nas cenas conta como contato.',
    fala: com(desafio(d => d.modalidade === 'fala-livre')) ? `Missão ${com(desafio(d => d.modalidade === 'fala-livre'))}: responder pelo microfone.` : 'Nas cenas com campo de texto, use o microfone 🎙 em vez do teclado.',
    escrita: morador ? `Escreva para ${morador} na conversa livre, ou toque em "Tentar em outra situação" numa ficha deste Caderno.` : 'Nas cenas, escreva a resposta com as suas palavras (Enter) ou pratique numa ficha deste Caderno.',
    interacao: morador ? `Procure ${morador} na cidade e puxe assunto: a conversa livre é a troca ao vivo.` : 'Responda aos moradores nas cenas com as suas palavras.',
  }
  return (Object.keys(HABILIDADE_ROTULO) as Habilidade[]).map(id => {
    const a = hab[id] ?? { contato: 0, apoio: 0, sozinho: 0, ultimo: 0 }
    return { id, rotulo: HABILIDADE_ROTULO[id], amostras: a, faltam: a.sozinho + a.apoio < AMOSTRAS_MINIMAS, como: COMO[id], oportunidade: onde[id] }
  })
}

// ───────────────────────── Como o jogo sabe? ─────────────────────────

const CANAL_PT: Record<string, string> = { escrita: 'por escrito', fala: 'falando', escolha: 'tocando numa opção', leitura: 'lendo', escuta: 'ouvindo' }
const ORIGEM_PT: Record<string, string> = { conversa: 'na conversa livre', missao: 'numa cena de missão', caderno: 'numa prática do Caderno', revisao: 'numa revisão' }
export const APOIO_PT: Record<string, string> = {
  sugestao: 'sugestão aberta', eco: 'a forma estava na fala anterior do morador', escolha: 'opção tocada', 'copiou-opcao': 'opção copiada', revelou: 'resposta revelada', copiou: 'resposta copiada',
  'viu-alvo': 'a forma estava na tela pouco antes', traducao: 'tradução à vista', romanizacao: 'romanização à vista', glosa: 'tradução à vista', 'escolha-guiada': 'opção guiada', repetir: 'pediu para repetir', devagar: 'pediu mais devagar', painel: 'painel de palavras',
}
export const MARCO_ROTULO: Record<NomeMarco, string> = { contato: 'Primeiro contato', apoio: 'Primeiro uso com apoio', recuperacao: 'Primeira vez sozinho', reutilizacao: 'Primeira vez em outro contexto', lembrou7: 'Lembrou depois de sete dias' }

export const dataCurta = (t: number) => { const d = new Date(t); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}` }
export function haQuanto(t: number, agora: number): string {
  const d = Math.floor((agora - t) / DIA_MS)
  return d <= 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`
}

/** A frase que explica um marco: quem, quando, como entrou e com que apoio. */
export function explicarMarco(nome: NomeMarco, m: Marco, npc: (id: string) => string): string {
  const quem = m.npc && m.npc !== 'caderno' ? ` com ${npc(m.npc)}` : ''
  const apoio = m.apoios.length ? `, com apoio (${m.apoios.map(a => APOIO_PT[a] ?? a).join('; ')})` : nome === 'recuperacao' || nome === 'reutilizacao' || nome === 'lembrou7' ? ', sem sugestão aberta e sem a forma na fala anterior' : ''
  const extra = (nome === 'lembrou7' ? ` Fazia ${m.dias} dias que a forma não aparecia para você.` : '')
    + (m.juiz === 'modelo' ? ' O morador entendeu o que você quis, sem a frase-modelo: conta a intenção, não uma forma.' : '')
  return `${MARCO_ROTULO[nome]}: ${dataCurta(m.t)}${quem}, ${CANAL_PT[m.canal] ?? m.canal} ${ORIGEM_PT[m.origem] ?? ''}${apoio}.${extra}`
}

/** "Como o jogo sabe?": as contagens do índice ditas em frases, e o que ainda falta para afirmar mais. */
export function comoSabe(it: IndiceItem | undefined, d: DetalheItem | null, npc: (id: string) => string): string[] {
  if (!it) return ['Ainda não há registro deste item na sua conta.']
  const out: string[] = []
  const sozinho = it.n[2] + it.n[3]
  if (it.n[0]) out.push(`Contato: ${it.n[0]}× (apareceu na fala de um morador${it.e ? '; você respondeu ao sentido, o que sugere que entendeu a mensagem' : ''}).`)
  if (it.n[1]) out.push(`Com apoio: ${it.n[1]}× (sugestão aberta, opção tocada, resposta revelada ou a forma na tela logo antes).`)
  if (sozinho) out.push(`Sozinho: ${sozinho}×${it.c?.length ? `, ${it.c.map(c => CANAL_PT[c] ?? c).join(' e ')}` : ''}${it.n[3] ? `; ${it.n[3]}× em outra situação ou com outra pessoa` : ''}.`)
  else out.push('Sozinho: ainda não. O jogo só atribui domínio de uma forma quando ela aparece na SUA frase, sem apoio à vista.')
  if (sozinho) out.push((it.i ?? 0) >= DIAS_LEMBROU
    ? `Lembrou depois de sete dias: sim. Uma recuperação sua venceu um intervalo de ${it.i} dias.`
    : `Lembrou depois de sete dias: ainda não dá para dizer. O maior intervalo vencido por uma recuperação sua foi de ${it.i ?? 0} dia(s).`)
  for (const nome of ['recuperacao', 'reutilizacao', 'lembrou7', 'apoio', 'contato'] as const) {
    const m = d?.marcos[nome]
    if (m) out.push(`${explicarMarco(nome, m, npc)}${m.trecho ? ` «${m.trecho}»` : ''}`)
  }
  return out
}
