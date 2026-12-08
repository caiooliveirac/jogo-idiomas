// Multidão da cidade: gente sem fala que dá vida às ruas (passantes, clientes da feira, crianças
// brincando, quem dá milho aos pombos, ciclistas). Pura e determinística: a mesma hora do mesmo
// dia dá as mesmas pessoas nos mesmos caminhos, e cada hora troca o elenco. Densidade segue o
// relógio do aparelho (src/core/relogio.ts). Prova: src/core/multidao.test.ts.
import { isBlocked, walkingRoute, type MapData } from './map.ts'
import { sorteador, type Gesto } from './comportamento.ts'
import { DIAS } from './relogio.ts'
import type { Vec } from './types.ts'

export type Corpo = 'homem' | 'mulher' | 'idoso' | 'crianca'
export type Papel = 'passante' | 'cliente' | 'brincando' | 'pombos' | 'ciclista'

export interface PontoCidade {
  id: string
  at: Vec
  /** que papéis param aqui e com que gesto */
  serve: Partial<Record<Papel, Gesto[]>>
  /** só existe na feira (Münstermarkt, seg–sáb 7–14h) */
  feira?: boolean
  /** para onde quem para aqui olha (a barraca, a fonte, o marco); sem isso, olha em frente */
  olharPara?: Vec
  /** que lugar é este para as atividades do comportamento ('barraca', 'padaria', 'fonte'…) */
  lugar?: string
}

export interface ConteudoMultidao {
  pontos: PontoCidade[]
  /** volta fechada por onde passam os ciclistas (ruas largas) */
  voltaCiclistas: Vec[]
  /** pessoas a pé por hora do dia (0–23); a feira soma `extraFeira` */
  porHora: number[]
  extraFeira: number
  /** fração do domingo (cidade mais vazia, sem feira) */
  domingo: number
  ciclistas: number
  /** teto de figurantes animados de uma vez (celular) */
  teto: number
}

export interface Parada {
  at: Vec
  gesto: Gesto
  dur: number
  /** gestos da parada em rodízio (o primeiro é `gesto`); sem isso, só `gesto` */
  gestos?: Gesto[]
  /** para onde olhar durante a parada (a barraca, a fonte, o marco) */
  olharPara?: Vec
  /** lugar para as atividades do comportamento */
  lugar?: string
}

/** Perfil visual e de ritmo de um figurante, sorteado uma vez por hora, independente do matiz. */
export interface Aparencia {
  /** índice no pool de modelos do corpo (render/multidao.ts › corposFigurantes) */
  modeloIdx: number
  /** índice na paleta de roupas (render/multidao.ts › paletas) */
  paletaIdx: number
  /** multiplicador da altura (0,94–1,06): pés continuam no chão */
  escalaAltura: number
  /** multiplicador da largura (0,92–1,08): silhueta mais larga ou mais estreita */
  escalaLargura: number
  /** postura/respiração/atenção (render/vivacidade.ts › jeitos) */
  jeito: JeitoFigurante
  /** ritmo das atividades e da troca de gesto na parada (0,85–1,15) */
  ritmo: number
  /** índice do jeito de andar inicial no perfil */
  estiloAndar: number
  /** fase inicial na volta (0–1 do ciclo): entrar na mesma hora em instantes diferentes dá posições diferentes */
  fase: number
}

export type JeitoFigurante = 'normal' | 'idoso' | 'ereto' | 'agitado' | 'crianca'

/** Nº de paletas de roupa que o render oferece (render/multidao.ts › paletas). */
export const PALETAS_N = 8
/** Nº máximo de modelos por corpo em corposFigurantes. */
export const MODELOS_N = 3

export interface Figurante {
  id: string
  corpo: Corpo
  papel: Papel
  /** variação de cor da roupa, 0–1 (legado; a aparência vem de `aparencia`) */
  matiz: number
  /** m/s andando */
  velocidade: number
  /** caminho em laço: trechos andando entre paradas */
  trechos: { de: Vec; caminho: Vec[]; parada: Parada }[]
  /** segundos que leva uma volta inteira */
  ciclo: number
  /** aparência, silhueta, postura e ritmo próprios (anti-clonagem entre vizinhos) */
  aparencia: Aparencia
}

const PAPEIS_A_PE: { papel: Papel; peso: number; corpos: Corpo[] }[] = [
  { papel: 'passante', peso: 5, corpos: ['homem', 'mulher', 'idoso', 'mulher', 'homem'] },
  { papel: 'cliente', peso: 3, corpos: ['mulher', 'idoso', 'homem'] },
  { papel: 'brincando', peso: 2, corpos: ['crianca'] },
  { papel: 'pombos', peso: 1, corpos: ['idoso'] },
]

/** Hora e dia (0 = domingo) do instante, no fuso do aparelho. */
export function quando(ms: number) {
  const d = new Date(ms)
  return { hora: d.getHours(), dia: d.getDay() }
}

export function ehFeira(ms: number) {
  const { hora, dia } = quando(ms)
  return dia !== 0 && hora >= 7 && hora < 14
}

/** Quantas pessoas a pé nesta hora (sem contar ciclistas), já com teto. */
export function quantos(c: ConteudoMultidao, ms: number) {
  const { hora, dia } = quando(ms)
  let n = c.porHora[hora] ?? 0
  if (ehFeira(ms)) n += c.extraFeira
  if (dia === 0) n = Math.round(n * c.domingo)
  return Math.min(c.teto, Math.max(0, n))
}

function caminhoLivre(m: MapData, de: Vec, cam: Vec[]) {
  let a = de
  for (const p of cam) {
    const n = Math.max(1, Math.ceil(Math.hypot(p.x - a.x, p.z - a.z) / 0.25))
    for (let i = 1; i <= n; i++) if (isBlocked(m, { x: a.x + (p.x - a.x) * i / n, z: a.z + (p.z - a.z) * i / n })) return false
    a = p
  }
  return true
}

const comprimento = (de: Vec, cam: Vec[]) => {
  let L = 0, a = de
  for (const p of cam) { L += Math.hypot(p.x - a.x, p.z - a.z); a = p }
  return L
}

/**
 * Elenco da hora: quem está na rua, com caminho e paradas. Calcular uma vez por hora (as rotas usam
 * o mesmo desvio de obstáculos do herói) e depois só ler `ondeEsta`.
 */
export function multidao(c: ConteudoMultidao, mapa: MapData, ms: number): Figurante[] {
  const { hora, dia } = quando(ms)
  const r = sorteador((dia * 24 + hora) * 7919 + 17)
  const feira = ehFeira(ms)
  const pontos = c.pontos.filter(p => feira || !p.feira)
  const out: Figurante[] = []
  const n = quantos(c, ms)
  const total = PAPEIS_A_PE.reduce((s, x) => s + x.peso, 0)
  // anti-clonagem: os últimos figurantes gerados e as paletas já usadas em cada ponto.
  // Vizinhos (consecutivos na lista) e quem compartilha barraca/praça não vestem a mesma combinação.
  const recentes: { modeloIdx: number; paletaIdx: number; jeito: JeitoFigurante }[] = []
  const paletaNoPonto = new Map<string, Set<number>>()
  function aparenciaDe(i: number, corpo: Corpo, pontosIds: string[]): Aparencia {
    // gerador próprio por figurante: não perturba o sorteio das rotas (o elenco da hora não muda)
    const ra = sorteador(((dia * 24 + hora) * 104729 + i * 613 + 11) >>> 0)
    const jeitosOk: JeitoFigurante[] = corpo === 'crianca' ? ['crianca']
      : corpo === 'idoso' ? ['idoso', 'idoso', 'normal', 'ereto']
      : ['normal', 'normal', 'ereto', 'agitado']
    // paletas ainda não usadas nos pontos deste figurante: quem compartilha barraca/praça
    // veste cores distintas por construção (enquanto houver paleta disponível)
    const usadas = new Set<number>()
    for (const id of pontosIds) for (const p of paletaNoPonto.get(id) ?? []) usadas.add(p)
    const todas = Array.from({ length: PALETAS_N }, (_, k) => k)
    const livres = todas.filter(k => !usadas.has(k))
    const opcoesPaleta = livres.length ? livres : todas
    let ap: Aparencia | null = null
    for (let tent = 0; tent < 12 && !ap; tent++) {
      const modeloIdx = Math.floor(ra() * MODELOS_N)
      const paletaIdx = opcoesPaleta[Math.floor(ra() * opcoesPaleta.length)]
      const jeito = jeitosOk[Math.floor(ra() * jeitosOk.length)]
      const clone = recentes.some(x => x.modeloIdx === modeloIdx && x.paletaIdx === paletaIdx)
      const mesmoJeito = jeitosOk.length > 1 && recentes.at(-1)?.jeito === jeito
      if ((clone || mesmoJeito) && tent < 11) continue
      ap = {
        modeloIdx, paletaIdx, jeito,
        escalaAltura: 0.94 + ra() * 0.12,
        escalaLargura: 0.92 + ra() * 0.16,
        ritmo: 0.85 + ra() * 0.3,
        estiloAndar: Math.floor(ra() * MODELOS_N),
        fase: ra(),
      }
    }
    const a = ap!
    recentes.push({ modeloIdx: a.modeloIdx, paletaIdx: a.paletaIdx, jeito: a.jeito })
    if (recentes.length > 3) recentes.shift()
    for (const id of pontosIds) {
      if (!paletaNoPonto.has(id)) paletaNoPonto.set(id, new Set())
      paletaNoPonto.get(id)!.add(a.paletaIdx)
    }
    return a
  }
  for (let i = 0; i < n; i++) {
    let x = r() * total
    const tipo = PAPEIS_A_PE.find(t => (x -= t.peso) < 0) ?? PAPEIS_A_PE[0]
    const servem = pontos.filter(p => p.serve[tipo.papel]?.length)
    if (!servem.length) continue
    const corpo = tipo.corpos[Math.floor(r() * tipo.corpos.length)]
    // 2 a 4 paradas, sem repetir a mesma em seguida
    const k = tipo.papel === 'brincando' || tipo.papel === 'pombos' ? 1 : 2 + Math.floor(r() * 3)
    const escolhidos: PontoCidade[] = []
    for (let j = 0; j < k; j++) {
      const ops = servem.filter(p => p !== escolhidos.at(-1))
      escolhidos.push(ops[Math.floor(r() * ops.length)] ?? servem[0])
    }
    // quem brinca ou dá milho aos pombos fica ali, mudando de lugar só um pouco
    if (k === 1) escolhidos.push({ ...escolhidos[0], at: { x: escolhidos[0].at.x + (r() - 0.5) * 3, z: escolhidos[0].at.z + (r() - 0.5) * 3 } })
    const desloca = (p: Vec) => {
      // cada um para num ponto um pouco diferente (não todos no mesmo centímetro)
      for (let t = 0; t < 6; t++) {
        const q = { x: p.x + (r() - 0.5) * 2.2, z: p.z + (r() - 0.5) * 2.2 }
        if (!isBlocked(mapa, q)) return q
      }
      return p
    }
    const alvos = escolhidos.map(p => ({ at: desloca(p.at), ponto: p }))
    const vel = corpo === 'idoso' ? 0.9 + r() * 0.2 : corpo === 'crianca' ? 1.0 + r() * 0.3 : 1.15 + r() * 0.3
    const trechos = alvos.map((a, j) => {
      const de = alvos[(j + alvos.length - 1) % alvos.length].at
      const caminho = walkingRoute(mapa, de, a.at)
      const lista = a.ponto.serve[tipo.papel]!
      const gesto = lista[Math.floor(r() * lista.length)]
      // a parada alterna os gestos do lugar em vez de repetir um só por 4–45 s
      const gestos = [gesto, ...lista.filter(g => g !== gesto)]
      const dur = tipo.papel === 'brincando' || tipo.papel === 'pombos' ? 20 + r() * 25 : 4 + r() * 10
      return { de, caminho, parada: { at: a.at, gesto, gestos, dur, olharPara: a.ponto.olharPara, lugar: a.ponto.lugar } }
    })
    // rota que o desvio não resolveu (atravessaria prédio ou água): essa pessoa não sai hoje
    if (!trechos.every(t => caminhoLivre(mapa, t.de, t.caminho))) continue
    const ciclo = trechos.reduce((s, t) => s + comprimento(t.de, t.caminho) / vel + t.parada.dur, 0)
    const aparencia = aparenciaDe(i, corpo, escolhidos.map(p => p.id))
    out.push({ id: `f${dia}-${hora}-${i}`, corpo, papel: tipo.papel, matiz: r(), velocidade: vel, trechos, ciclo, aparencia })
  }
  for (let i = 0; i < c.ciclistas && quantos(c, ms) > 2; i++) {
    const corpo: Corpo = r() < 0.5 ? 'homem' : 'mulher'
    out.push({ id: `c${dia}-${hora}-${i}`, corpo, papel: 'ciclista', matiz: r(), velocidade: 3.6 + r() * 1.2,
      trechos: [], ciclo: 0, aparencia: aparenciaDe(n + i, corpo, []) })
  }
  return out
}

/** Estado de uma parada no instante u (s desde o início dela): gesto em rodízio e olhar para o lugar. */
function naParada(f: Figurante, p: Parada, u: number): { pos: Vec; dir: Vec; v: number; gesto: Gesto; olharPara?: Vec; lugar?: string; gestos: Gesto[] } {
  const gestos = p.gestos?.length ? p.gestos : [p.gesto]
  // cada gesto fica ~5 s (ajustado pelo ritmo próprio): uma parada de 20–45 s alterna atividades
  const seg = 5 / f.aparencia.ritmo
  const gesto = gestos[Math.floor(u / seg) % gestos.length]
  let dir = { x: 0, z: 1 }
  if (p.olharPara) {
    const dx = p.olharPara.x - p.at.x, dz = p.olharPara.z - p.at.z, L = Math.hypot(dx, dz) || 1
    dir = { x: dx / L, z: dz / L }
  }
  return { pos: p.at, dir, v: 0, gesto, olharPara: p.olharPara, lugar: p.lugar, gestos }
}

export interface EstadoFigurante { pos: Vec; dir: Vec; v: number; gesto: Gesto | null; olharPara?: Vec; lugar?: string; gestos?: Gesto[] }

/** Onde o figurante a pé está no instante t (s), indo ou parado, e o gesto. Começa em fase própria. */
export function ondeEsta(f: Figurante, t: number): EstadoFigurante {
  if (!f.trechos.length || f.ciclo <= 0) return { pos: { x: 0, z: 0 }, dir: { x: 0, z: 1 }, v: 0, gesto: null }
  let u = ((t + f.aparencia.fase * f.ciclo) % f.ciclo + f.ciclo) % f.ciclo
  for (const tr of f.trechos) {
    const L = comprimento(tr.de, tr.caminho), dur = L / f.velocidade
    if (u < dur) {
      let s = u * f.velocidade, a = tr.de
      for (const p of tr.caminho) {
        const l = Math.hypot(p.x - a.x, p.z - a.z)
        if (s <= l) {
          const k = l ? s / l : 0
          return { pos: { x: a.x + (p.x - a.x) * k, z: a.z + (p.z - a.z) * k }, dir: { x: (p.x - a.x) / (l || 1), z: (p.z - a.z) / (l || 1) }, v: f.velocidade, gesto: null }
        }
        s -= l; a = p
      }
      return { pos: a, dir: { x: 0, z: 1 }, v: 0, gesto: null }
    }
    u -= dur
    if (u < tr.parada.dur) return naParada(f, tr.parada, u)
    u -= tr.parada.dur
  }
  const ult = f.trechos.at(-1)!
  return naParada(f, ult.parada, ult.parada.dur * 0.999)
}

export const nomeDia = (ms: number) => DIAS[quando(ms).dia]

export interface Heroi { pos: Vec; bicicleta: boolean; v: number; rumo: number; campainhaEm: number }
export interface Reacao { gesto: Gesto | null; olhar: boolean; desvio: Vec }

/**
 * Como um figurante reage ao herói neste instante: olha quando ele chega perto, acena de vez em quando,
 * sai da frente da bicicleta e se vira (ou acena, se for criança) ao ouvir a campainha.
 * `ultimoAceno` é do próprio figurante (s); devolve o novo valor em `acenou`.
 */
export function reagir(f: { corpo: Corpo; pos: Vec; ultimoAceno: number }, h: Heroi, t: number): Reacao & { acenou: number } {
  const dx = f.pos.x - h.pos.x, dz = f.pos.z - h.pos.z, d = Math.hypot(dx, dz)
  const out: Reacao & { acenou: number } = { gesto: null, olhar: false, desvio: { x: 0, z: 0 }, acenou: f.ultimoAceno }
  // bicicleta vindo: se está no corredor à frente dela, dá um passo para o lado (o lado em que já está)
  if (h.bicicleta && h.v > 1.2) {
    const fx = Math.sin(h.rumo), fz = Math.cos(h.rumo)
    const frente = dx * fx + dz * fz, lado = dx * fz - dz * fx
    const corredor = 1.3, alcance = 2 + h.v * 1.2
    if (frente > 0 && frente < alcance && Math.abs(lado) < corredor) {
      const s = lado >= 0 ? 1 : -1, quanto = (corredor - Math.abs(lado)) * (1 - frente / alcance)
      out.desvio = { x: fz * s * quanto, z: -fx * s * quanto }
      out.olhar = true
    }
  }
  // campainha: quem está até 9 m se vira; criança acena
  if (t - h.campainhaEm < 2.2 && d < 9) {
    out.olhar = true
    if (f.corpo === 'crianca') out.gesto = 'acenar'
  }
  // a pé, chegando perto de alguém parado: olha; acena no máximo a cada 30 s
  if (!h.bicicleta && d < 2.4) {
    out.olhar = true
    if (t - f.ultimoAceno > 30) { out.gesto = 'acenar'; out.acenou = t }
    else if (t - f.ultimoAceno < 2.2) out.gesto = 'acenar'
  }
  return out
}
