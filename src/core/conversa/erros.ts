// Erros do jogador como itens de revisão (estilo "revisar meus erros"): cada correção do morador vira um registro
// com a forma natural; ele volta na boca dos moradores em intervalos crescentes até o jogador acertar sozinho.
// Errar de novo zera o intervalo. Mora na partida (conta), então sobrevive a troca de aparelho.
import { acharItens, type RegistroAprendizado } from './motor.ts'
import { ehLatino, normalizar, normalizarLatino } from './escrita.ts'
import type { ItemCurriculo } from '../curriculo.ts'
import type { Correcao, ErroRegistrado } from './tipos.ts'

const DIA = 86_400_000
/** Intervalos (dias) depois de cada acerto autônomo. O primeiro reaparecimento é na conversa seguinte (1 h). */
export const INTERVALOS = [1 / 24, 1, 3, 7, 21, 60]
const TETO = 300

/** Romaji comparável: sem acento, minúsculo, só letras, vogal longa encurtada (ohayou = ohayō = ohayo). */
export function romComparavel(t: string): string {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim()
    .replace(/ou/g, 'o').replace(/uu/g, 'u').replace(/oo/g, 'o').replace(/aa/g, 'a').replace(/ii/g, 'i')
}

/** O jogador já disse a forma natural (na escrita nativa ou em romaji)? */
function contem(lang: string, dito: string, natural: { orig: string; rom?: string }): boolean {
  const n = normalizar(lang, natural.orig)
  if (n && normalizar(lang, dito).includes(n)) return true
  const r = romComparavel(natural.rom ?? '')
  return r.length >= 3 && ` ${romComparavel(dito)} `.includes(` ${r} `)
}

/** Correção de várias frases ("Caio desu. Burajiru kara kimashita."): basta dizer certa uma frase que ele tinha errado. */
function acertouOQueErrou(entrada: string, e: ErroRegistrado): boolean {
  // Alfabeto latino (alemão): rom é vazio, então as frases vêm do orig, comparadas por palavra inteira (ß/trema dobrados).
  if (ehLatino(e.lang)) {
    const frases = e.natural.orig.split(/[.!?…]+/).map(normalizarLatino).filter(f => f.trim().length >= 3)
    if (frases.length < 2) return false
    const ditas = e.disse.map(normalizarLatino)
    const erradas = frases.filter(f => !ditas.some(d => d.includes(f)))
    const ent = normalizarLatino(entrada)
    return erradas.some(f => ent.includes(f))
  }
  const frases = (e.natural.rom ?? '').split(/[.!?。！？]+/).map(romComparavel).filter(f => f.length >= 3)
  if (frases.length < 2) return false
  const ditas = e.disse.map(d => ` ${romComparavel(d)} `)
  const erradas = frases.filter(f => !ditas.some(d => d.includes(` ${f} `)))
  const ent = ` ${romComparavel(entrada)} `
  return erradas.some(f => ent.includes(` ${f} `))
}

/** Correções que valem: tira as que só repetem o que ele disse certo. */
export function correcoesValidas(lang: string, cs: readonly Correcao[], entrada: string): Correcao[] {
  return cs.filter(c => normalizar(lang, c.natural.orig) && !contem(lang, c.disse, c.natural) && !contem(lang, entrada, c.natural))
}

export const errosDe = (reg: RegistroAprendizado): ErroRegistrado[] => (reg.erros ??= [])

/** Guarda as correções do turno. Mesma forma natural = mesmo erro (vezes++ e intervalo zera). */
export function registrarErros(reg: RegistroAprendizado, cs: readonly Correcao[], o: { lang: string; npc: string; t: number; itens: readonly ItemCurriculo[] }): ErroRegistrado[] {
  const lista = errosDe(reg)
  const out: ErroRegistrado[] = []
  for (const c of cs) {
    const chave = normalizar(o.lang, c.natural.orig)
    if (!chave || contem(o.lang, c.disse, c.natural)) continue // "correção" igual ao que ele disse não é erro
    let e = lista.find(x => x.lang === o.lang && x.chave === chave)
    if (e) {
      e.vezes++; e.intervalo = 0; e.proxima = o.t + INTERVALOS[0] * DIA; e.t = o.t; e.npc = o.npc
      e.disse = [...new Set([c.disse, ...e.disse])].slice(0, 4); if (c.porque) e.porque = c.porque
    } else {
      e = { id: `e${(lista.length + 1).toString(36)}-${o.t.toString(36).slice(-4)}`, chave, lang: o.lang, natural: c.natural, disse: [c.disse], porque: c.porque, tipo: c.tipo,
        itens: acharItens(o.lang, o.itens, c.natural.orig), npc: o.npc, vezes: 1, acertos: 0, t: o.t, proxima: o.t + INTERVALOS[0] * DIA, intervalo: 0 }
      lista.push(e)
    }
    out.push(e)
  }
  lista.splice(0, Math.max(0, lista.length - TETO))
  return out
}

/**
 * O jogador escreveu sozinho (sem sugestão nem eco) a forma que antes errou: acerto, o intervalo cresce.
 * Só conta se o erro já estava vencido ou se passou ao menos 10 min (repetir logo depois da correção é eco).
 */
export function conferirAcertos(reg: RegistroAprendizado, entrada: string, o: { lang: string; t: number; assistida: boolean; corrigidoAgora: readonly string[] }): ErroRegistrado[] {
  if (o.assistida || !entrada.trim()) return []
  const t = normalizar(o.lang, entrada)
  const out: ErroRegistrado[] = []
  for (const e of errosDe(reg)) {
    if (e.lang !== o.lang || o.corrigidoAgora.includes(e.chave)) continue
    if (o.t - e.t < 10 * 60_000) continue
    if (!t.includes(e.chave) && !contem(o.lang, entrada, e.natural) && !acertouOQueErrou(entrada, e)) continue
    e.acertos++
    e.intervalo = Math.min(INTERVALOS.length - 1, e.intervalo + 1)
    e.proxima = o.t + INTERVALOS[e.intervalo] * DIA
    out.push(e)
  }
  return out
}

/** Erros vencidos para o morador reexpor hoje (mais repetidos primeiro). */
export function errosParaRever(reg: RegistroAprendizado, lang: string, agora: number, teto = 3): ErroRegistrado[] {
  return errosDe(reg).filter(e => e.lang === lang && e.proxima <= agora && e.intervalo < INTERVALOS.length - 1)
    .sort((a, b) => b.vezes - a.vezes || a.proxima - b.proxima).slice(0, teto)
}

/** Junta erros de dois aparelhos (o mais recente de cada chave vence). */
export function juntarErros(conta: RegistroAprendizado, local: RegistroAprendizado) {
  const lista = errosDe(conta)
  for (const e of local.erros ?? []) {
    const c = lista.find(x => x.lang === e.lang && x.chave === e.chave)
    if (!c) lista.push(e)
    else if (e.t > c.t) Object.assign(c, e)
  }
}
