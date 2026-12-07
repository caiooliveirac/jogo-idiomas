// Troca de cidade em página (#595): uma cena viva por vez, revelação só depois de pronta + 1º quadro,
// falha recuperável (tentar de novo / voltar). Sem DOM e sem three: main.ts liga a View e a tela.

export type EtapaProgressoCena = 'mapa' | 'texturas' | 'geometria' | 'personagens' | 'gpu' | 'modelos' | 'primeiro-quadro' | 'pronto'

export interface ProgressoCena { carregados: number; total: number; fracao: number; etapa: EtapaProgressoCena }

/** O que main.ts monta para uma cidade (View + jogo). */
export interface CenaMontada {
  pronta: Promise<void>
  onProgress(cb: (p: ProgressoCena) => void): void
  prepararPrimeiroQuadro(): Promise<void>
  descartar(): void
}

export type EstadoViagem = 'ocioso' | 'carregando' | 'erro' | 'pronto'

export interface TelaViagem {
  mostrar(destino: string, origem: string | null): void
  progresso(p: ProgressoCena): void
  erro(msg: string, origem: string | null): void
  esconder(): void
}

export interface MedicaoViagem {
  destino: string
  origem: string | null
  /** ms do pedido até a cena pronta (modelos) */
  prontaMs: number
  /** ms do pedido até a revelação (1º quadro desenhado, interação liberada) */
  interacaoMs: number
  ok: boolean
}

export interface DepsViagem<C extends CenaMontada> {
  /** Aloca a cena do destino (chamado só depois de a anterior ser descartada). */
  montar(cityId: string): C
  /** Liga o jogo do destino à cena (estado salvo, minimapa, URL…), antes do 1º quadro. */
  aoChegar(cityId: string, cena: C, origem: string | null): void
  /** Antes de descartar a cena atual: parar áudio, fechar painéis, salvar. */
  aoSair?(cityId: string): void
  tela: TelaViagem
  /** Sem progresso por tanto tempo = falha (timeout); nunca é espera imposta. */
  limiteMs?: number
  agora?: () => number
}

export function createViagem<C extends CenaMontada>(d: DepsViagem<C>) {
  const agora = d.agora ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()))
  let atual: { id: string; cena: C } | null = null
  let estado: EstadoViagem = 'ocioso'
  let destinoPendente: string | null = null
  let origemPendente: string | null = null
  let vivas = 0
  let maxVivas = 0
  let geracao = 0
  const medicoes: MedicaoViagem[] = []

  const descartar = (c: C) => { c.descartar(); vivas-- }

  function comLimite(p: Promise<void>, ms: number | undefined, marca: { t: number }): Promise<void> {
    if (!ms) return p
    return new Promise((ok, falha) => {
      let fim = false
      const checar = () => {
        if (fim) return
        if (agora() - marca.t > ms) { fim = true; falha(new Error('tempo esgotado')) } else setTimeout(checar, Math.min(ms, 1000))
      }
      setTimeout(checar, Math.min(ms, 1000))
      p.then(() => { fim = true; ok() }, e => { fim = true; falha(e) })
    })
  }

  async function ir(destino: string, origem: string | null = atual?.id ?? null): Promise<boolean> {
    if (estado === 'carregando') return false
    const minha = ++geracao
    const t0 = agora()
    estado = 'carregando'
    destinoPendente = destino
    origemPendente = origem
    d.tela.mostrar(destino, origem)
    // nunca duas cidades: a anterior sai antes de a nova alocar
    if (atual) {
      d.aoSair?.(atual.id)
      descartar(atual.cena)
      atual = null
    }
    let cena: C | null = null
    try {
      cena = d.montar(destino)
      vivas++
      maxVivas = Math.max(maxVivas, vivas)
      const marca = { t: agora() }
      cena.onProgress(p => { marca.t = agora(); if (minha === geracao) d.tela.progresso(p) })
      await comLimite(cena.pronta, d.limiteMs, marca)
      const tPronta = agora()
      d.aoChegar(destino, cena, origem)
      await cena.prepararPrimeiroQuadro()
      atual = { id: destino, cena }
      estado = 'pronto'
      destinoPendente = null
      d.tela.esconder()
      medicoes.push({ destino, origem, prontaMs: tPronta - t0, interacaoMs: agora() - t0, ok: true })
      return true
    } catch (e) {
      if (cena) descartar(cena)
      estado = 'erro'
      medicoes.push({ destino, origem, prontaMs: -1, interacaoMs: agora() - t0, ok: false })
      const msg = e instanceof Error && /tempo/.test(e.message) ? 'O trem demorou demais para chegar (tempo esgotado).' : 'A conexão caiu no meio da viagem.'
      d.tela.erro(msg, origem)
      return false
    }
  }

  return {
    ir,
    /** Repete o destino que falhou. */
    tentarDeNovo: () => (estado === 'erro' && destinoPendente ? ir(destinoPendente, origemPendente) : Promise.resolve(false)),
    /** Volta para a cidade de origem depois de uma falha. */
    voltar: () => (estado === 'erro' && origemPendente ? ir(origemPendente, null) : Promise.resolve(false)),
    estado: () => estado,
    cidade: () => atual?.id ?? null,
    origem: () => origemPendente,
    destino: () => destinoPendente,
    cenasVivas: () => vivas,
    maxCenasVivas: () => maxVivas,
    medicoes: () => medicoes.slice(),
  }
}
