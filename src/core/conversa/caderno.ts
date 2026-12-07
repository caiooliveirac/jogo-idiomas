// Caderno do jogador: o registro da conversa livre lido contra o currículo. Mesma função para a tela do jogo
// (📒 caderno) e para o servidor (GET /jogo/api/conta/caderno): itens que apareceram, de que fonte, com que
// evidência, o que falta, e a preparação para viagem e prova (inclusive o que só se treina fora do chat).
import type { ItemCurriculo, RefExame } from '../curriculo.ts'
import { EVIDENCIA_NIVEIS, type EvidenciaNivel } from '../curriculo.ts'
import { alvosUsados, niveisPorItem, nivelIndex, resumoItens, type RegistroAprendizado, type ResumoItem } from './motor.ts'
import type { Percurso } from './tipos.ts'

export interface LinhaCaderno extends ResumoItem {
  titulo: string
  tipo: string
  fontes: string[]
  exames: string[]
  /** Últimos trechos que geraram evidência (o que o jogador ou o morador disse). */
  trechos: { modo: string; npc: string; trecho: string }[]
}

export interface Caderno {
  lang: string
  porNivel: Record<EvidenciaNivel, number>
  itens: LinhaCaderno[]
  unidades: { id: string; titulo: string; nivel: string; alvos: string[]; usados: string[]; estado: 'feita' | 'em curso' | 'dispensada' | 'por vir' }[]
  lacunas: { id: string; titulo: string; nivel: EvidenciaNivel; porque: string }[]
  viagem: { total: number; recuperados: number; faltam: string[] }
  prova: { exame: string; secao: string; total: number; vistos: number; recuperados: number; interpretacao: boolean }[]
  foraDoChat: { id: string; titulo: string; como: string }[]
  /** Erros corrigidos pelos moradores: quantas vezes, acertos depois e quando voltam. */
  erros: { natural: string; pt: string; disse: string[]; porque: string; tipo: string; vezes: number; acertos: number; proxima: number; npc: string; itens: string[] }[]
}

const exameRotulo = (e: RefExame) => `${e.exame} ${e.nivel} · ${e.secao ?? ''}`

const COMO_FORA: Record<string, string> = {
  escuta: 'ouvir sem legenda: desligue romaji e tradução e peça 🔊 de novo antes de ler',
  leitura: 'ler placas e cardápios reais (fotos da viagem, sites de lojas) sem romaji',
  escrita: 'digitar no teclado do celular em kana, sem copiar a sugestão',
}

export function caderno(reg: RegistroAprendizado, itens: readonly ItemCurriculo[], lang: string, percurso?: Percurso): Caderno {
  const porId = new Map(itens.map(i => [i.id, i]))
  const niv = niveisPorItem(reg, lang)
  const ids = [...niv.keys()].sort((a, b) => (porId.get(a)?.ordem ?? 9e9) - (porId.get(b)?.ordem ?? 9e9))
  const linhas: LinhaCaderno[] = resumoItens(reg, ids).map(r => {
    const it = porId.get(r.id)
    return {
      ...r, titulo: it?.titulo ?? r.id, tipo: it?.tipo ?? '?',
      fontes: (it?.fontes ?? []).map(f => `${f.fonte} · ${f.secao}`),
      exames: (it?.exames ?? []).map(exameRotulo),
      trechos: reg.evidencias.filter(e => e.item === r.id).slice(-3).map(e => ({ modo: e.modo, npc: e.npc, trecho: e.trecho })),
    }
  })
  const porNivel = Object.fromEntries(EVIDENCIA_NIVEIS.map(n => [n, linhas.filter(l => l.nivel === n).length])) as Record<EvidenciaNivel, number>
  const unidades = (percurso?.unidades ?? []).filter(u => u.lang === lang).sort((a, b) => a.ordem - b.ordem).map(u => {
    const usados = alvosUsados(reg, u)
    const estado = reg.dispensadas.includes(u.id) ? 'dispensada' as const : usados.length === u.alvos.length ? 'feita' as const
      : u.alvos.some(a => niv.has(a)) ? 'em curso' as const : 'por vir' as const
    return { id: u.id, titulo: u.titulo, nivel: u.nivel, alvos: u.alvos, usados, estado }
  })
  const lacunas = linhas.filter(l => l.nivel && nivelIndex(l.nivel) < nivelIndex('recuperado')).slice(0, 8).map(l => ({
    id: l.id, titulo: l.titulo, nivel: l.nivel!,
    porque: l.nivel === 'visto' ? 'ouviu, mas não mostrou que entendeu' : l.assistida ? 'só usou com sugestão ou repetindo o morador' : 'entendeu, ainda não disse sozinho',
  }))
  const daViagem = itens.filter(i => i.viagem && !i.obsoleto)
  const recuperado = (id: string) => { const n = niv.get(id); return Boolean(n && nivelIndex(n) >= nivelIndex('recuperado')) }
  const secoes = new Map<string, { exame: string; secao: string; ids: string[]; interpretacao: boolean }>()
  for (const i of itens) for (const e of i.exames ?? []) {
    const secao = e.secao ?? ''
    if (!secao || secao === '—') continue
    const k = `${e.exame} ${e.nivel}|${secao}`
    const s = secoes.get(k) ?? { exame: `${e.exame} ${e.nivel}`, secao, ids: [] as string[], interpretacao: false }
    s.ids.push(i.id); s.interpretacao ||= e.interpretacao
    secoes.set(k, s)
  }
  return {
    lang, porNivel, itens: linhas, unidades, lacunas,
    erros: (reg.erros ?? []).filter(e => e.lang === lang).sort((a, b) => b.vezes - a.vezes || b.t - a.t).slice(0, 30)
      .map(e => ({ natural: e.natural.orig, pt: e.natural.pt, disse: e.disse, porque: e.porque, tipo: e.tipo, vezes: e.vezes, acertos: e.acertos, proxima: e.proxima, npc: e.npc, itens: e.itens })),
    viagem: { total: daViagem.length, recuperados: daViagem.filter(i => recuperado(i.id)).length, faltam: daViagem.filter(i => !recuperado(i.id)).slice(0, 5).map(i => i.titulo) },
    prova: [...secoes.values()].map(s => ({ exame: s.exame, secao: s.secao, total: s.ids.length, vistos: s.ids.filter(id => niv.has(id)).length, recuperados: s.ids.filter(recuperado).length, interpretacao: s.interpretacao })),
    foraDoChat: itens.filter(i => i.foraDoChat && !i.obsoleto).map(i => ({ id: i.id, titulo: i.titulo, como: i.habilidades.map(h => COMO_FORA[h]).filter(Boolean)[0] ?? 'praticar fora do chat, no tempo da prova' })),
  }
}
