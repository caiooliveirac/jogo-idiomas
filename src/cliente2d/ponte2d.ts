// Adaptador de apresentação: sessão e dados têm uma única implementação.
import * as mapa from './mapa.ts'
import * as sprites from './sprites.ts'
import { criarSessao2D, estadoCenaMala, inspecionarMalaVerde, trocarNivel2D, reiniciarCena2D } from './sessao.ts'
import { enviarFala2D, sugestoesIniciais2D } from './conversa.ts'
import { montarCaderno2D } from './caderno.ts'
import type { Fala, ResultadoTurno } from '../core/conversa/tipos.ts'
import type { Caderno } from '../core/conversa/caderno.ts'
import type { EvidenciaNivel } from '../core/curriculo.ts'
import type { Level } from '../core/types.ts'
import type { NpcId2D } from './mapa.ts'
export * from './mapa.ts'
export type { Sprite16, ContextoDesenho2D, PaletaCores } from './sprites.ts'
export const MAPA_2D = mapa
export const SPRITES_2D = sprites
export type ModuloMapa2D = typeof mapa
export type ModuloSprites2D = typeof sprites
export type EstadoMala2D = 'inicio' | 'investigando' | 'encontrada' | 'resolvida'

export type DesfechoMala2D = 'devolvida_eoin' | 'registrada_ciaran' | null

export type ModoConversa2D = 'online' | 'local'

export interface NotaPedagogica2D {
  readonly tipo: 'ensino' | 'reformulacao' | 'correcao'
  readonly titulo: string
  readonly orig: string
  readonly pt: string
  readonly detalhe: string
}

export interface MensagemDialogo2D {
  readonly quem: 'jogador' | 'npc'
  readonly falas: readonly Fala[]
  readonly notas?: readonly NotaPedagogica2D[]
  readonly origem?: 'api' | 'local'
  readonly t: number
}

export interface TurnoConversa2D {
  readonly npcId: NpcId2D
  readonly npcNome: string
  readonly npcPapel: string
  readonly falas: readonly Fala[]
  readonly sugestoes: readonly Fala[]
  readonly notas: readonly NotaPedagogica2D[]
  readonly origem: 'api' | 'local'
  readonly custoUsd: number
  readonly resolveuMalaAgora: boolean
  readonly estadoMala: EstadoMala2D
  readonly resultado: ResultadoTurno
}

export interface InfoMala2D {
  readonly titulo: string
  readonly resumo: string
  readonly pistas: readonly string[]
  readonly vocabulos: readonly { readonly orig: string; readonly pt: string }[]
  readonly estadoMala: EstadoMala2D
}

export interface ItemVocabularioCaderno2D {
  readonly id: string
  readonly termo: string
  readonly pt: string
  readonly nivel: EvidenciaNivel | 'pauta'
  readonly nivelRotulo: string
  readonly contexto: string
  readonly daCenaMala: boolean
}

export interface DicaCaderno2D {
  readonly frase: string
  readonly nota: string
}

export interface ErroCaderno2D {
  readonly disse: string
  readonly natural: string
  readonly pt: string
  readonly porque: string
  readonly tipo: string
}

export interface ResumoCaderno2D {
  readonly estadoMala: EstadoMala2D
  readonly desfechoMala: DesfechoMala2D
  readonly resumoCena: string
  readonly modo: ModoConversa2D
  readonly turnosTotais: number
  readonly custoUsdTotal: number
  readonly totalAprendidas: number
  readonly vocabulario: readonly ItemVocabularioCaderno2D[]
  readonly dicas: readonly DicaCaderno2D[]
  readonly erros: readonly ErroCaderno2D[]
  readonly cadernoBruto: Caderno
}

export interface EstadoSessao2D {
  readonly nivel: Level
  readonly modo: ModoConversa2D
  readonly estadoMala: EstadoMala2D
  readonly desfechoMala: DesfechoMala2D
  readonly turnosTotais: number
  readonly custoUsdTotal: number
  readonly totalPalavrasAprendidas: number
  readonly npcsConversados: readonly NpcId2D[]
}

export interface ArmazenamentoTexto {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface OpcoesSessao2D {
  readonly apiBase?: string
  readonly fetchImpl?: typeof fetch
  readonly storage?: ArmazenamentoTexto
  readonly agora?: () => number
  readonly forcarLocal?: boolean
  readonly nivelInicial?: Level
}

export interface Sessao2D {
  obterEstado(): EstadoSessao2D
  obterObjetivo(): string
  definirNivel(nivel: Level): void
  inspecionarMala(): InfoMala2D
  obterHistorico(npcId: NpcId2D): readonly MensagemDialogo2D[]
  obterSugestoes(npcId: NpcId2D): readonly Fala[]
  abrirConversa(npcId: NpcId2D): Promise<TurnoConversa2D>
  enviarFala(npcId: NpcId2D, texto: string, opcoes?: { deSugestao?: boolean }): Promise<TurnoConversa2D>
  gerarCaderno(): ResumoCaderno2D
  reiniciarCena(): void
  assinar(listener: () => void): () => void
}


export function criarSessao2d(opcoes: OpcoesSessao2D = {}): Sessao2D {
  const agora = opcoes.agora ?? Date.now
  const sessao = criarSessao2D({ storage: opcoes.storage, nivel: opcoes.nivelInicial, agora: agora() })
  const listeners = new Set<() => void>()
  const sugestoes = new Map<NpcId2D, Fala[]>()
  let modo: ModoConversa2D = 'local'
  const notificar = () => listeners.forEach(fn => fn())
  const estado = (): EstadoMala2D => {
    const e = estadoCenaMala(sessao)
    return e.resolvida ? 'resolvida' : e.inspecionada ? 'encontrada' : e.aberta ? 'investigando' : 'inicio'
  }
  const desfecho = (): DesfechoMala2D => {
    const e = estadoCenaMala(sessao)
    return e.devolvida ? 'devolvida_eoin' : e.achados ? 'registrada_ciaran' : null
  }
  const gerarCaderno = (): ResumoCaderno2D => {
    const c = montarCaderno2D(sessao)
    return {
      estadoMala: estado(), desfechoMala: desfecho(),
      resumoCena: (desfecho() === 'devolvida_eoin' ? 'Mala devolvida a Eoin Duffy. ' : '') + estadoCenaMala(sessao).objetivoAtual, modo,
      turnosTotais: sessao.telemetria.turnosTotais, custoUsdTotal: sessao.telemetria.custoUsdTotal,
      totalAprendidas: c.palavras.length,
      vocabulario: c.palavras.map(p => ({ id: p.chave, termo: p.termo, pt: p.pt, nivel: p.nivel,
        nivelRotulo: p.nivelRotulo, contexto: p.trecho, daCenaMala: p.essencialMala })),
      dicas: c.notasGramaticaERegistros.filter(n => n.vistoNaAula).map(n => ({ frase: n.exemplo, nota: n.explicacao })),
      erros: c.errosCorrigidos.map(e => ({ ...e, disse: e.disse.join('; ') })),
      cadernoBruto: c.motor,
    }
  }
  const obterSugestoes = (npc: NpcId2D) => sugestoes.get(npc) ?? sugestoesIniciais2D(sessao, npc)
  const rodar = async (npc: NpcId2D, texto: string): Promise<TurnoConversa2D> => {
    const antes = estado()
    const t = agora()
    const r = await enviarFala2D(sessao, npc, texto, {
      agora: t, offline: opcoes.forcarLocal, fetch: opcoes.fetchImpl,
      endpoint: opcoes.apiBase ? opcoes.apiBase.replace(/\/+$/, '') + '/conversa/turno' : undefined,
      sugestoesMostradas: [...obterSugestoes(npc)],
    })
    modo = r.origem === 'api' ? 'online' : 'local'
    sugestoes.set(npc, r.sugestoes)
    notificar()
    const n = mapa.listarTodosNpcs().find(n => n.id === npc)!
    return {
      npcId: npc, npcNome: n.rotulo, npcPapel: n.papel,
      falas: r.resultado.resposta.fala, sugestoes: r.sugestoes,
      notas: [
        ...r.resultado.resposta.ensino.map(n => ({ tipo: 'ensino' as const, titulo: 'Outra forma de dizer', orig: n.orig, pt: n.pt, detalhe: n.nota })),
        ...r.resultado.resposta.reformulacao.map(n => ({ tipo: 'reformulacao' as const, titulo: 'Forma mais natural', orig: n.orig, pt: n.pt, detalhe: '' })),
        ...r.resultado.resposta.correcao.map(n => ({ tipo: 'correcao' as const, titulo: 'Correção', orig: n.natural.orig, pt: n.natural.pt, detalhe: n.porque })),
      ],
      origem: r.origem, custoUsd: r.resultado.metricas.custoUsd ?? 0,
      resolveuMalaAgora: antes !== 'resolvida' && estado() === 'resolvida',
      estadoMala: estado(), resultado: r.resultado,
    }
  }
  return {
    obterEstado: () => ({ nivel: sessao.nivel, modo, estadoMala: estado(), desfechoMala: desfecho(),
      turnosTotais: sessao.telemetria.turnosTotais, custoUsdTotal: sessao.telemetria.custoUsdTotal,
      totalPalavrasAprendidas: gerarCaderno().totalAprendidas,
      npcsConversados: mapa.listarTodosNpcs().filter(n => sessao.historicoPorNpc[n.id]?.length).map(n => n.id) }),
    obterObjetivo: () => {
      const e = estadoCenaMala(sessao)
      if (!e.resolvida && e.pistaDono) return 'Encontre Eoin junto à ponte na rua e descreva a mala.'
      if (!e.resolvida && e.investigando) return 'Pergunte a Maeve ou Aoife no pub The Liffey Lantern, ou volte ao Ciarán.'
      return e.objetivoAtual
    },
    definirNivel: n => { trocarNivel2D(sessao, n, agora()); notificar() },
    inspecionarMala: () => {
      const r = inspecionarMalaVerde(sessao, agora())
      notificar()
      return { titulo: 'Mala verde', resumo: r.etiqueta.local, pistas: [r.etiqueta.etiqueta],
        vocabulos: r.termosSalvos.map(p => ({ orig: p.termo, pt: p.pt })), estadoMala: estado() }
    },
    obterHistorico: npc => sessao.historicoPorNpc[npc] ?? [],
    obterSugestoes,
    abrirConversa: npc => rodar(npc, ''),
    enviarFala: (npc, texto) => rodar(npc, texto),
    gerarCaderno,
    reiniciarCena: () => { reiniciarCena2D(sessao, { agora: agora() }); sugestoes.clear(); modo = 'local'; notificar() },
    assinar: fn => { listeners.add(fn); return () => { listeners.delete(fn) } },
  }
}
