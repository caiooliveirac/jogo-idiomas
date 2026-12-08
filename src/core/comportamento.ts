// Motor de comportamento dos personagens: decide, a cada quadro, qual gesto cada um faz.
// Puro (sem three.js nem DOM) e determinístico: o mesmo id e o mesmo relógio dão o mesmo gesto,
// então dá para provar em teste que ninguém fica parado sempre do mesmo jeito.
// Os nomes de gesto são abstratos ('ocioso', 'falar'…); cada modelo diz que clipes servem a cada um
// em src/content/elenco.ts.

export type Gesto =
  | 'ocioso' | 'olhar' | 'espreguicar' | 'cocar' | 'balancar'
  | 'andar' | 'apressado' | 'correr' | 'virarEsq' | 'virarDir'
  | 'acenar' | 'concordar' | 'ombros' | 'falar' | 'ouvir' | 'negar' | 'cintura'
  | 'comemorar' | 'arrumar' | 'pegar' | 'cobrar'
  | 'pular' | 'saltitar' | 'brincar' | 'socorro' | 'birra'
  | 'telefone' | 'beber' | 'brindar' | 'inspecionar' | 'apregoar' | 'carregar' | 'cansado' | 'sentarChao'
  | 'pularCorda' | 'chutar' | 'agachar'
  | 'pularCorrendo' | 'rolar' | 'reverencia' | 'dancar' | 'joinha'

export interface Atividade {
  gesto: Gesto
  /** segundos que dura, sorteado entre os dois */
  dur: [number, number]
  peso: number
  /** só vale quando o personagem está neste lugar (ex.: 'estante', 'balcao') */
  lugar?: string
}

export interface Perfil {
  /** o que faz parado, sem ninguém por perto */
  ocioso: Atividade[]
  /** gestos de fala, alternados durante a conversa */
  conversa: Gesto[]
  /** gesto ao notar o jogador chegando (uma vez, com intervalo) */
  cumprimento: Gesto[]
  /** jeitos de andar; o motor troca de tempos em tempos para não andar sempre igual */
  andar: Gesto[]
  /** distância (m) em que nota o jogador */
  raioNotar: number
  /** segundos mínimos entre dois cumprimentos ao mesmo jogador */
  intervaloCumprimento: number
  /** acima disso (m/s) corre; padrão 2,7 */
  correrAcima?: number
}

export interface Contexto {
  t: number
  /** velocidade horizontal em m/s */
  velocidade: number
  conversando: boolean
  /** distância até o jogador em metros (Infinity se não se aplica) */
  distJogador: number
  /** onde está parado agora, para escolher a atividade do lugar */
  lugar?: string
}

export interface Decisao {
  gesto: Gesto
  /** vira o rosto/corpo para o jogador */
  olharJogador: boolean
}

export interface Comportamento {
  decidir(ctx: Contexto): Decisao
  readonly historico: Gesto[]
}

/** Gerador pseudoaleatório pequeno (mulberry32) para sorteios repetíveis. */
export function sorteador(semente: number) {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function sementeDe(id: string) {
  let h = 2166136261
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}

const CORRER = 2.7, ANDAR = 0.2
/** parada mais curta que isso (s) não interrompe o andar: evita piscar entre andar e parado na meia-volta */
const FOLGA_PARADA = 0.4

/** O que se faz parado num lugar da rotina quando o perfil não diz nada próprio dele (ronda com `lugar`). */
export const GESTO_DO_LUGAR: Partial<Record<string, Gesto>> = {
  barraca: 'inspecionar', vitrine: 'olhar', fonte: 'olhar', marco: 'olhar', banco: 'cansado',
  bachle: 'olhar', mapa: 'telefone', estante: 'arrumar', balcao: 'cobrar', entrega: 'carregar',
}

/**
 * `sementeExtra` (opcional) varia a fase inicial: primeiro gesto, tempo até a primeira troca e
 * jeito de andar inicial. Com 0 (padrão), tudo começa como antes — determinismo preservado.
 * Dois personagens com o mesmo perfil e sementes extras diferentes não gesticulam em uníssono.
 */
export function comportamento(id: string, perfil: Perfil, sementeExtra = 0): Comportamento {
  const r = sorteador(sementeExtra ? (sementeDe(id) + Math.imul(sementeExtra, 0x9e3779b9)) >>> 0 : sementeDe(id))
  const entre = ([a, b]: [number, number]) => a + (b - a) * r()
  let atual: Gesto = perfil.ocioso[0]?.gesto ?? 'ocioso'
  let ate = 0
  let modo: 'ocioso' | 'andar' | 'conversa' | 'cumprimento' = 'ocioso'
  let estiloAndar = perfil.andar[0] ?? 'andar'
  if (sementeExtra && perfil.ocioso.length) {
    // primeira atividade sorteada (como em sortearOcioso) e fase dentro dela: ninguém começa no gesto 0.
    // Só as sem lugar: a atividade do lugar entra quando o personagem chega lá (ctx.lugar).
    const livres = perfil.ocioso.filter(a => !a.lugar)
    const base = livres.length ? livres : perfil.ocioso
    const total = base.reduce((s, a) => s + a.peso, 0)
    let x = r() * total
    const a0 = base.find(o => (x -= o.peso) < 0) ?? base[0]
    atual = a0.gesto
    ate = entre(a0.dur) * r()
    if (perfil.andar.length) estiloAndar = perfil.andar[Math.floor(r() * perfil.andar.length)]
  }
  let trocaAndar = 0
  let falaIdx = 0
  let perto = false
  let movendoAte = -Infinity
  let ultimoCumprimento = -Infinity
  const historico: Gesto[] = []
  const marca = (g: Gesto) => { if (historico.at(-1) !== g) historico.push(g); if (historico.length > 64) historico.shift(); return g }

  let lugarAntes: string | undefined
  function sortearOcioso(t: number, lugar?: string) {
    const doLugar = perfil.ocioso.filter(a => !a.lugar || a.lugar === lugar)
    const proprio = lugar ? GESTO_DO_LUGAR[lugar] : undefined
    if (lugar && proprio && !perfil.ocioso.some(a => a.lugar === lugar)) doLugar.push({ gesto: proprio, dur: [2.5, 5], peso: 4, lugar })
    const base = doLugar.length ? doLugar : perfil.ocioso.filter(a => !a.lugar)
    // nunca repete a mesma atividade em seguida quando há outra
    const outras = base.filter(a => a.gesto !== atual)
    const opcoes = outras.length ? outras : base
    const total = opcoes.reduce((s, a) => s + a.peso, 0)
    let x = r() * total
    const a = opcoes.find(o => (x -= o.peso) < 0) ?? opcoes[0]
    atual = a?.gesto ?? 'ocioso'
    ate = t + (a ? entre(a.dur) : 4)
  }

  return {
    historico,
    decidir(ctx) {
      const { t } = ctx
      const chegou = ctx.distJogador < perfil.raioNotar
      const acabouDeChegar = chegou && !perto
      perto = chegou

      if (ctx.conversando) {
        if (modo !== 'conversa') { modo = 'conversa'; atual = perfil.cumprimento[0] ?? 'acenar'; ate = t + 1.6 }
        else if (t >= ate && perfil.conversa.length) {
          atual = perfil.conversa[falaIdx++ % perfil.conversa.length]
          ate = t + entre([2.2, 3.6])
        }
        return { gesto: marca(atual), olharJogador: true }
      }
      if (modo === 'conversa') { modo = 'ocioso'; ate = 0; ultimoCumprimento = t }

      if (ctx.velocidade > ANDAR) movendoAte = t + FOLGA_PARADA
      if (ctx.velocidade > ANDAR || (modo === 'andar' && t < movendoAte)) {
        if (modo !== 'andar' || t >= trocaAndar) {
          // troca o jeito de andar a cada 6–14 s
          if (modo === 'andar' && perfil.andar.length > 1) estiloAndar = perfil.andar.filter(g => g !== estiloAndar)[Math.floor(r() * (perfil.andar.length - 1))]
          trocaAndar = t + entre([6, 14])
          modo = 'andar'
        }
        atual = ctx.velocidade > (perfil.correrAcima ?? CORRER) ? 'correr' : estiloAndar
        return { gesto: marca(atual), olharJogador: false }
      }
      if (modo === 'andar') { modo = 'ocioso'; ate = 0 }

      if (acabouDeChegar && t - ultimoCumprimento >= perfil.intervaloCumprimento && perfil.cumprimento.length) {
        modo = 'cumprimento'
        atual = perfil.cumprimento[Math.floor(r() * perfil.cumprimento.length)]
        ate = t + 2.2
        ultimoCumprimento = t
      } else if (t >= ate || (modo === 'ocioso' && ctx.lugar !== lugarAntes)) {
        modo = 'ocioso'
        sortearOcioso(t, ctx.lugar)
      }
      lugarAntes = ctx.lugar
      return { gesto: marca(atual), olharJogador: chegou }
    },
  }
}
