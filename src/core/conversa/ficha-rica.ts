// Régua de "ficha rica" (motor base, 09/12): o mínimo que uma ficha autoral precisa ter para o morador conversar
// de verdade (queixa do Caio na #819: NPC raso que só sabe a própria cena). Vale igual para todas as cidades;
// o eixo `conversa` de core/metas.ts conta só fichas que passam aqui. Sem DOM, sem rede.
import type { Ficha } from './tipos.ts'

/** Campos que a #819 trouxe ao contrato (jeitoDeEnsinar, genero); opcionais aqui para a régua compilar antes e depois. */
type FichaNova = Ficha & { jeitoDeEnsinar?: string; genero?: 'f' | 'm' }

export const REGUA_FICHA_RICA = { gostos: 4, opinioes: 3, relacoes: 3, fatos: 5, improvisavel: 2, desconhece: 2, curiosidades: 2, objetos: 3, oportunidades: 1 } as const

const FALAS_LOCAIS = ['saudacao', 'retorno', 'obrigado', 'naoEntendi', 'outro', 'despedida', 'pergunta'] as const

/** O que falta para a ficha ser rica (lista vazia = rica). */
export function faltasFichaRica(ficha: Ficha): string[] {
  const f = ficha as FichaNova
  const out: string[] = []
  if (f.derivada) return ['ficha derivada (sem autoria)']
  for (const k of ['quem', 'personalidade', 'jeitoDeFalar', 'jeitoDeEnsinar', 'humor', 'motivo'] as const) {
    if (!String(f[k] ?? '').trim()) out.push(`${k} vazio`)
  }
  for (const [k, min] of Object.entries(REGUA_FICHA_RICA)) {
    const n = (f[k as keyof FichaNova] as unknown[] | undefined)?.length ?? 0
    if (n < min) out.push(`${k} ${n}/${min}`)
  }
  for (const p of ['manha', 'tarde', 'noite'] as const) if (!f.rotina?.[p]?.trim()) out.push(`rotina.${p} vazia`)
  for (const k of FALAS_LOCAIS) if (!f.local?.[k]?.length) out.push(`local.${k} vazio`)
  if (!f.genero) out.push('genero ausente')
  return out
}

export const fichaRica = (f: Ficha): boolean => faltasFichaRica(f).length === 0
