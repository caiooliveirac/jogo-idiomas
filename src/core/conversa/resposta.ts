// Valida a resposta do modelo: o jogo nunca confia em JSON cru (campos faltando, tamanhos, ação desconhecida).
import type { Fala, Metricas, RespostaNpc } from './tipos.ts'

const str = (x: unknown, max = 400) => (typeof x === 'string' ? x : '').trim().slice(0, max)
function fala(x: unknown): Fala | null {
  const o = x as Record<string, unknown> | null
  if (!o || typeof o !== 'object') return null
  const f = { orig: str(o.orig, 200), rom: str(o.rom, 300), pt: str(o.pt, 300) }
  return f.orig ? f : null
}
const falas = (x: unknown, max: number) => (Array.isArray(x) ? x : []).map(fala).filter((f): f is Fala => f !== null).slice(0, max)
const textos = (x: unknown, max: number) => (Array.isArray(x) ? x : []).map(v => str(v, 140)).filter(Boolean).slice(0, max)

/** Lê o texto do modelo (JSON, às vezes cercado de ```), devolve null se não houver ao menos uma fala. */
export function lerResposta(texto: string): RespostaNpc | null {
  const ini = texto.indexOf('{'), fim = texto.lastIndexOf('}')
  if (ini < 0 || fim <= ini) return null
  let o: Record<string, unknown>
  try { o = JSON.parse(texto.slice(ini, fim + 1)) } catch { return null }
  const r: RespostaNpc = {
    fala: falas(o.fala, 4),
    sentido: str(o.sentido, 200),
    entendeu: o.entendeu !== false,
    reformulacao: falas(o.reformulacao, 1),
    ensino: (Array.isArray(o.ensino) ? o.ensino : []).map(e => {
      const f = fala(e)
      return f ? { ...f, nota: str((e as Record<string, unknown>).nota, 1200) } : null
    }).filter((e): e is Fala & { nota: string } => e !== null).slice(0, 3),
    correcao: (Array.isArray(o.correcao) ? o.correcao : []).slice(0, 2).map(x => {
      const c = x as Record<string, unknown>
      const natural = fala(c?.natural)
      const tipo = ['gramatica', 'vocabulario', 'escrita', 'registro', 'sentido'].includes(c?.tipo as string) ? c.tipo as RespostaNpc['correcao'][number]['tipo'] : 'gramatica'
      return natural ? { disse: str(c.disse, 200), natural, porque: str(c.porque, 300), tipo } : null
    }).filter((c): c is RespostaNpc['correcao'][number] => c !== null),
    sugestoes: falas(o.sugestoes, 3),
    lembrar: (Array.isArray(o.lembrar) ? o.lembrar : []).slice(0, 3).map(x => {
      const l = x as Record<string, unknown>
      const tipo = l?.tipo === 'presenciou' || l?.tipo === 'prometeu' ? l.tipo : 'contou'
      const imp = Number(l?.importancia)
      return {
        tipo, texto: str(l?.texto, 160), importancia: (imp === 3 ? 3 : imp === 1 ? 1 : 2) as 1 | 2 | 3, privada: l?.privada === true,
        quem: l?.quem === 'jogador' || l?.quem === 'npc' ? l.quem : '', corrige: str(l?.corrige, 12),
      } as RespostaNpc['lembrar'][number]
    }).filter(l => l.texto),
    mencionadas: textos(o.mencionadas, 6),
    cumpridas: textos(o.cumpridas, 3),
    apelido: str(o.apelido, 30),
    improvisos: textos(o.improvisos, 2),
    assunto: str(o.assunto, 40),
    acao: o.acao === 'oferecer_item' || o.acao === 'despedir' ? o.acao : 'nenhuma',
    item: str(o.item, 40),
    resolveu: textos(o.resolveu, 4),
  }
  return r.fala.length ? r : null
}

/** Preço por milhão de tokens (USD). Haiku 5.5 até 100 mil tokens de prompt; o servidor aceita outros pela env. */
export interface Precos { entrada: number; saida: number; cacheEscrita: number; cacheLeitura: number }
export const PRECO_HAIKU_55: Precos = { entrada: 0.10, saida: 0.50, cacheEscrita: 0.125, cacheLeitura: 0.01 }
/** Tabela de referência do Opus 5.5 (avaliação #285, USD por milhão de tokens). */
export const PRECO_OPUS_55: Precos = { entrada: 5, saida: 25, cacheEscrita: 6.25, cacheLeitura: 0.5 }

/** Seleciona a tabela de preços pelo identificador do modelo (Opus 5.5 para `claude-opus*`; Haiku 5.5 por padrão). */
export function precosDoModelo(modelo: string): Precos {
  return /^claude-opus/i.test(modelo.trim()) ? PRECO_OPUS_55 : PRECO_HAIKU_55
}

export function custo(u: { entrada: number; saida: number; cacheEscrita: number; cacheLeitura: number }, p: Precos = PRECO_HAIKU_55): number {
  const usd = (u.entrada * p.entrada + u.saida * p.saida + u.cacheEscrita * p.cacheEscrita + u.cacheLeitura * p.cacheLeitura) / 1e6
  return Math.round(usd * 1e8) / 1e8
}

/** Soma de métricas de uma conversa (latência média, tokens, custo). */
export function somarMetricas(ms: Metricas[]) {
  const api = ms.filter(m => m.origem === 'api')
  const soma = (k: keyof Metricas) => api.reduce((a, m) => a + (m[k] as number), 0)
  const lat = api.map(m => m.latenciaMs).sort((a, b) => a - b)
  return {
    turnos: ms.length, turnosApi: api.length, turnosLocais: ms.length - api.length,
    latenciaMediaMs: lat.length ? Math.round(soma('latenciaMs') / lat.length) : 0,
    latenciaP90Ms: lat.length ? lat[Math.min(lat.length - 1, Math.floor(lat.length * 0.9))] : 0,
    entrada: soma('entrada'), saida: soma('saida'), cacheLeitura: soma('cacheLeitura'), cacheEscrita: soma('cacheEscrita'),
    custoUsd: Math.round(soma('custoUsd') * 1e6) / 1e6,
  }
}
