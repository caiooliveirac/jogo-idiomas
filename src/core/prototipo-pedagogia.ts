// Porta de entrada da fatia jogável da missão #1070 (finalista #1 do crivo: "Conta da palavra").
// Zero DOM, zero rede, zero `if` de personagem ou cidade.
//
// Onde está cada peça da fatia:
// - dados da cidade: `src/content/<cidade>-prototipo-pedagogia.ts` (Freiburg: lousa da Frau Hug,
//   transferência na banca da Frau Yilmaz), com o manifesto `PrototipoPedagogiaDef`;
// - este módulo: contrato do manifesto, validação contra o conteúdo real da cidade e o interruptor
//   `ativo`, que decide o que o jogo oferece (a fatia sai do jogo sem apagar nenhum save);
// - motor da mecânica: `conta-palavra.ts` (abrir, ajuda, quitar, transferência, humor, teto 1/idioma),
//   com o estado salvo em `conta-palavra-estado.ts`; a API dele é reexportada aqui;
// - tela: `src/ui/conta-palavra.ts` (lousa `#conta-palavra` e nota na margem do Caderno), ligada em `src/main.ts`.
// - `reescreverCaminhosRenomeados`: quando o diff do candidato renomeia um arquivo da fatia,
//   a lista de ativos e as evidências de cada requisito passam a citar só o destino vigente.
import {
  abrirContaPalavra,
  contaProxima,
  contaQueBloqueia,
  contasAbertasDoIdioma,
  normalizeContaPalavra,
  normalizeContasPalavraMap,
  notaMargemConta,
  novaTentativaSemAjuda,
  npcValidoParaConta,
  registrarAjudaConta,
  respostasDaConta,
  sairDaContaSemTravar,
  tentarQuitarConta,
  textoEntregaResposta,
  validarContaDef,
  visitarContaPalavra,
  type ContaPalavraDef,
  type ContaPalavraEstado,
  type ContaProximaMatch,
  type ContasPalavraMapa,
  type DesfechoConta,
  type ResultadoTentativaConta,
  type VisitaConta,
} from './conta-palavra.ts'
import { LEVELS, type CityContent, type Level } from './types.ts'

export {
  abrirContaPalavra,
  contaProxima,
  contaQueBloqueia,
  contasAbertasDoIdioma,
  normalizeContaPalavra,
  normalizeContasPalavraMap,
  notaMargemConta,
  novaTentativaSemAjuda,
  npcValidoParaConta,
  registrarAjudaConta,
  respostasDaConta,
  sairDaContaSemTravar,
  tentarQuitarConta,
  textoEntregaResposta,
  validarContaDef,
  visitarContaPalavra,
  type ContaPalavraDef,
  type ContaPalavraEstado,
  type ContaProximaMatch,
  type ContasPalavraMapa,
  type DesfechoConta,
  type ResultadoTentativaConta,
  type VisitaConta,
}

export const PROTOTIPO_PEDAGOGIA_SCHEMA = 1 as const

/** Mecânicas que já têm fatia jogável. Só a finalista #1 foi prototipada; #2 e #3 esperam o sim do Caio. */
export const MECANICAS_PROTOTIPO = ['conta-palavra'] as const
export type MecanicaPrototipo = typeof MECANICAS_PROTOTIPO[number]

/** Manifesto de uma fatia pedagógica numa cidade: o que entra no jogo e de onde veio a decisão. */
export interface PrototipoPedagogiaDef {
  v: typeof PROTOTIPO_PEDAGOGIA_SCHEMA
  id: string
  mecanica: MecanicaPrototipo
  /** Issue da missão que escolheu a mecânica (crivo em `docs/missoes/issue-<missao>/crivo-e-finalistas.md`). */
  missao: number
  /** Posição da mecânica no Top 3 do crivo (1 a 3). */
  finalista: 1 | 2 | 3
  cityId: string
  lang: string
  /**
   * Interruptor da fatia. `false` tira a lousa, a margem do Caderno e a rota `?conta=` do jogo;
   * `g.state.contas` continua sendo lido e salvo como antes, então religar devolve a mesma lousa.
   */
  ativo: boolean
  /** Níveis em que a fatia roda com o mesmo id (graduação i+1, nunca tranca por nível). */
  niveis: readonly Level[]
  contas: readonly ContaPalavraDef[]
}

/** Parte do conteúdo da cidade que o manifesto precisa existir de verdade. */
export type CidadeDoPrototipo = Pick<CityContent, 'id' | 'lang' | 'npcs' | 'lexicon'>

/**
 * Confere o manifesto contra o conteúdo real da cidade: cada lousa passa em `validarContaDef`,
 * fica na cidade e no idioma do manifesto, cita moradores que existem (dono e transferência),
 * usa um termo do léxico da cidade e cobre A1, A2 e B1.
 */
export function validarPrototipoPedagogia(
  proto: PrototipoPedagogiaDef,
  city: CidadeDoPrototipo,
): { ok: boolean; erros: string[] } {
  const erros: string[] = []
  if (proto.v !== PROTOTIPO_PEDAGOGIA_SCHEMA) erros.push(`versão inválida: ${String(proto.v)} (esperado ${PROTOTIPO_PEDAGOGIA_SCHEMA})`)
  if (!proto.id?.trim()) erros.push('id ausente')
  if (!(MECANICAS_PROTOTIPO as readonly string[]).includes(proto.mecanica)) erros.push(`mecânica sem fatia: ${String(proto.mecanica)}`)
  if (!Number.isInteger(proto.missao) || proto.missao <= 0) erros.push(`missão inválida: ${String(proto.missao)}`)
  if (![1, 2, 3].includes(proto.finalista)) erros.push(`finalista fora do Top 3: ${String(proto.finalista)}`)
  if (typeof proto.ativo !== 'boolean') erros.push('ativo precisa ser true ou false')
  if (proto.cityId !== city.id) erros.push(`cidade do manifesto (${proto.cityId}) difere do conteúdo (${city.id})`)
  if (proto.lang !== city.lang) erros.push(`idioma do manifesto (${proto.lang}) difere da cidade (${city.lang})`)

  const niveis = Array.isArray(proto.niveis) ? proto.niveis : []
  for (const level of LEVELS) {
    if (!niveis.includes(level)) erros.push(`nível ${level} fora da fatia (A1, A2 e B1 rodam no mesmo id)`)
  }
  for (const level of niveis) {
    if (!LEVELS.includes(level)) erros.push(`nível desconhecido: ${String(level)}`)
  }

  const contas = Array.isArray(proto.contas) ? proto.contas : []
  if (contas.length === 0) erros.push('nenhuma lousa no manifesto')

  const npcs = new Set(city.npcs.map(n => n.id))
  const termos = new Set(city.lexicon.map(w => w.de))
  const vistos = new Set<string>()
  for (const def of contas) {
    const pre = `conta ${def.id || '(sem id)'}`
    if (vistos.has(def.id)) erros.push(`${pre}: id repetido`)
    vistos.add(def.id)
    for (const e of validarContaDef(def).erros) erros.push(`${pre}: ${e}`)
    if (def.cityId !== proto.cityId) erros.push(`${pre}: cidade ${def.cityId} fora do manifesto (${proto.cityId})`)
    if (def.lang !== proto.lang) erros.push(`${pre}: idioma ${def.lang} fora do manifesto (${proto.lang})`)
    if (!termos.has(def.termo)) erros.push(`${pre}: termo "${def.termo}" fora do léxico da cidade`)
    if (!npcs.has(def.donoNpcId)) erros.push(`${pre}: dono "${def.donoNpcId}" não mora na cidade`)
    for (const npcId of def.transferenciaNpcIds ?? []) {
      if (npcId === def.donoNpcId) erros.push(`${pre}: transferência "${npcId}" é o próprio dono`)
      if (!npcs.has(npcId)) erros.push(`${pre}: morador de transferência "${npcId}" não mora na cidade`)
      if (!def.transferenciaNomes?.[npcId]?.trim()) erros.push(`${pre}: transferência "${npcId}" sem nome na tela`)
    }
  }
  return { ok: erros.length === 0, erros }
}

/** Lousas que o jogo oferece: só as dos manifestos ligados (`ativo: true`). */
export function contasAtivas(protos: readonly PrototipoPedagogiaDef[]): ContaPalavraDef[] {
  return protos.filter(p => p.ativo === true).flatMap(p => p.contas)
}

/** Rota direta `?conta=<id>`: abre a lousa só se ela estiver ligada e for da cidade em jogo. */
export function contaDaRota(
  protos: readonly PrototipoPedagogiaDef[],
  contaId: string | null | undefined,
  cityId: string,
): ContaPalavraDef | null {
  const id = contaId?.trim()
  if (!id) return null
  return contasAtivas(protos).find(c => c.id === id && c.cityId === cityId) ?? null
}

/**
 * Arquivos vigentes da fatia #1, na ordem em que o aceite os espera.
 * O dado de Freiburg entra só pelo nome atual (`freiburg-prototipo-pedagogia.ts`).
 */
export const ARQUIVOS_FATIA_CONTA_PALAVRA = [
  'src/core/prototipo-pedagogia.ts',
  'src/core/conta-palavra.ts',
  'src/core/conta-palavra-estado.ts',
  'src/content/freiburg-prototipo-pedagogia.ts',
  'src/ui/conta-palavra.ts',
  'src/core/prototipo-pedagogia.test.ts',
] as const

/** Um renome visto no diff do candidato: a origem some e o destino vigente fica. */
export interface RenomeCaminho {
  de: string
  para: string
  /** Cópia (`C` no git) preserva a origem no disco e não deve reescrevê-la. */
  copia?: boolean
}

export interface RequisitoCaminhosAceite {
  id?: string
  evidencias_esperadas?: readonly string[]
}

export interface EscopoAceiteSnapshot {
  alvos_runtime?: readonly string[]
  ativos_esperados: readonly string[]
  requisitos: readonly RequisitoCaminhosAceite[]
}

export interface DiffEscopoAceite {
  mudou: boolean
  alvosMudaram: boolean
  ativosMudaram: boolean
  evidenciasMudaram: string[]
}

function caminhoRelativoSeguro(caminho: string): boolean {
  if (!caminho || caminho.trim() !== caminho) return false
  if (caminho.startsWith('/') || caminho.includes('\\') || caminho.includes('\0')) return false
  return !caminho.split('/').includes('..')
}

/**
 * Troca cada origem de `renomes` pelo destino vigente, seguindo cadeia (a→b→c vira c).
 * Ciclo (a→b→a) devolve o caminho original: a lista não pode ser apagada por um diff quebrado.
 * Ignora caminhos inseguros (`..`, absolutos, barra invertida) e cópias (`copia: true`, que não apagam a origem).
 * Comparação exata: um sufixo ou um prefixo do caminho não é outro arquivo.
 */
export function destinoVigente(caminho: string, renomes: readonly RenomeCaminho[]): string {
  const mapa = new Map<string, string>()
  for (const renome of renomes) {
    if (renome.copia === true) continue
    if (!caminhoRelativoSeguro(renome.de) || !caminhoRelativoSeguro(renome.para)) continue
    if (renome.de === renome.para) continue
    if (!mapa.has(renome.de)) mapa.set(renome.de, renome.para)
  }
  let atual = caminho
  const vistos = new Set<string>()
  while (mapa.has(atual)) {
    if (vistos.has(atual)) return caminho
    vistos.add(atual)
    const proximo = mapa.get(atual)!
    if (vistos.has(proximo)) return caminho
    atual = proximo
    if (vistos.size > mapa.size) return caminho
  }
  return atual
}

/**
 * Aplica os renomes do diff candidato nos dois campos que o gate lê:
 * `ativos_esperados` e cada `requisitos[].evidencias_esperadas`.
 * O destino não se repete. A origem ausente não permanece na lista.
 * Requisito sem evidências continua sem o campo. Os outros campos do requisito ficam.
 * Não altera o objeto recebido.
 */
export function reescreverCaminhosRenomeados<R extends RequisitoCaminhosAceite>(
  spec: { ativos_esperados: readonly string[]; requisitos: readonly R[] },
  renomes: readonly RenomeCaminho[],
): {
  ativos_esperados: string[]
  requisitos: Array<Omit<R, 'evidencias_esperadas'> & { evidencias_esperadas?: string[] }>
} {
  const lista = (caminhos: readonly string[]): string[] => {
    const saida: string[] = []
    const ja = new Set<string>()
    for (const caminho of caminhos) {
      const destino = destinoVigente(caminho, renomes)
      if (ja.has(destino)) continue
      ja.add(destino)
      saida.push(destino)
    }
    return saida
  }
  return {
    ativos_esperados: lista(spec.ativos_esperados),
    requisitos: spec.requisitos.map(req => {
      if (req.evidencias_esperadas === undefined) {
        const { evidencias_esperadas: _ausente, ...resto } = req
        return resto
      }
      return { ...req, evidencias_esperadas: lista(req.evidencias_esperadas) }
    }),
  }
}

/**
 * Compara `alvos_runtime`, `ativos_esperados` e `requisitos[].evidencias_esperadas` (por ID)
 * para saber se uma reescrita ou releitura invalidou o escopo confirmado — inclusive quando
 * `alvos_runtime` não mudou mas um ativo ou evidência de requisito mudou.
 */
export function compararEscopoAceite(
  antes: EscopoAceiteSnapshot,
  depois: EscopoAceiteSnapshot,
): DiffEscopoAceite {
  const iguais = (a?: readonly string[], b?: readonly string[]): boolean => {
    const la = a ?? []
    const lb = b ?? []
    return la.length === lb.length && la.every((item, i) => item === lb[i])
  }
  const mapearEvidencias = (reqs: readonly RequisitoCaminhosAceite[]) => {
    const mapa = new Map<string, readonly string[] | undefined>()
    reqs.forEach((req, idx) => {
      const chave = req.id?.trim() || `#${idx}`
      mapa.set(chave, req.evidencias_esperadas)
    })
    return mapa
  }

  const alvosMudaram = !iguais(antes.alvos_runtime, depois.alvos_runtime)
  const ativosMudaram = !iguais(antes.ativos_esperados, depois.ativos_esperados)
  const evAntes = mapearEvidencias(antes.requisitos)
  const evDepois = mapearEvidencias(depois.requisitos)
  const chaves = new Set<string>([...evAntes.keys(), ...evDepois.keys()])
  const evidenciasMudaram: string[] = []
  for (const chave of chaves) {
    const a = evAntes.get(chave)
    const b = evDepois.get(chave)
    if ((a === undefined) !== (b === undefined) || (a !== undefined && b !== undefined && !iguais(a, b))) {
      evidenciasMudaram.push(chave)
    }
  }
  return {
    mudou: alvosMudaram || ativosMudaram || evidenciasMudaram.length > 0,
    alvosMudaram,
    ativosMudaram,
    evidenciasMudaram,
  }
}
