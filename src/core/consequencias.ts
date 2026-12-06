// Mapa de consequências (ferramenta de autoria, sem DOM): quem grava cada flag e quem reage a ela.
// Serve a agentes que expandem o jogo: acha escolhas que o jogo salva e ninguém lembra depois
// (ex.: `pista:jonas`) e condições que nada no conteúdo produz. Determinístico e barato em tokens.
import type { CityContent, FlagCond, Level } from './types.ts'
import { LEVELS } from './types.ts'
import { ehRelogio } from './relogio.ts'

export interface Uso { cidade: string; nivel: Level; no: string; quem?: string; texto?: string }
export interface FlagMapa { flag: string; grava: Uso[]; reage: Uso[]; motor: boolean }

const conds = (c?: FlagCond): string[] =>
  (c === undefined ? [] : Array.isArray(c) ? c : [c as string]).map(f => f.replace(/^!/, '')).filter(Boolean)

/** Monta o mapa de todas as flags das cidades. `motor` = flags que o código do núcleo lê ou grava. */
export function mapaConsequencias(cidades: CityContent[], flagsDoMotor: Set<string> = new Set()): FlagMapa[] {
  const m = new Map<string, FlagMapa>()
  const pega = (f: string) => {
    let e = m.get(f)
    if (!e) m.set(f, (e = { flag: f, grava: [], reage: [], motor: flagsDoMotor.has(f) }))
    return e
  }
  for (const c of cidades) {
    const doneByWho = new Map(c.npcs.filter(n => n.done).map(n => [n.who, n.done!]))
    for (const nivel of LEVELS) {
      for (const [no, node] of Object.entries(c.dialog[nivel] ?? {})) {
        const who = node.lines[0]?.who
        const npcDone = who ? doneByWho.get(who) : undefined
        for (const l of node.lines) for (const f of conds(l.if)) pega(f).reage.push({ cidade: c.id, nivel, no, quem: l.who, texto: l.de })
        for (const ch of node.choices) {
          for (const f of ch.set ?? []) pega(f).grava.push({ cidade: c.id, nivel, no, quem: who, texto: ch.de })
          for (const f of ch.consequences?.setFlags ?? []) pega(f).grava.push({ cidade: c.id, nivel, no, quem: who, texto: ch.de })
          for (const cl of ch.consequences?.clues ?? []) {
            const f = cl.startsWith('pista:') ? cl : `pista:${cl}`
            pega(f).grava.push({ cidade: c.id, nivel, no, quem: who, texto: ch.de })
          }
          if (ch.effect && npcDone) pega(npcDone).grava.push({ cidade: c.id, nivel, no, quem: who, texto: ch.de })
          for (const f of conds(ch.if)) pega(f).reage.push({ cidade: c.id, nivel, no, texto: ch.de })
          for (const r of ch.reply ?? []) for (const f of conds(r.if)) pega(f).reage.push({ cidade: c.id, nivel, no, quem: r.who, texto: r.de })
        }
        for (const mo of node.motifs ?? []) for (const f of conds(mo.if)) pega(f).reage.push({ cidade: c.id, nivel, no })
      }
    }
    for (const st of c.storylets ?? []) {
      const quem = c.npcs.find(n => n.id === st.npcId)?.who ?? st.npcId
      for (const f of [...conds(st.conditions?.ifFlags), ...conds(st.conditions?.notFlags)]) {
        pega(f).reage.push({ cidade: c.id, nivel: 'A1', no: `storylet:${st.id}`, quem })
      }
    }
    for (const lead of c.travelLeads ?? []) {
      for (const f of [...conds(lead.ifFlags), ...conds(lead.notFlags)]) {
        pega(f).reage.push({ cidade: c.id, nivel: 'A1', no: `viagem:${lead.id}` })
      }
    }
    // `done` (fim de conversa) é do motor: não conta como reação de morador.
    for (const n of c.npcs) {
      for (const f of conds(n.if)) pega(f).reage.push({ cidade: c.id, nivel: 'A1', no: `npc:${n.id}`, quem: n.who })
      for (const cap of n.capitulos ?? []) for (const f of conds(cap.if)) pega(f).reage.push({ cidade: c.id, nivel: 'A1', no: cap.node, quem: n.who })
    }
    for (const s of c.spots ?? []) {
      for (const e of s.entries) for (const f of conds(e.if)) pega(f).reage.push({ cidade: c.id, nivel: 'A1', no: `spot:${s.id}` })
    }
  }
  return [...m.values()].filter(f => !ehRelogio(f.flag)).sort((a, b) => a.flag.localeCompare(b.flag))
}

/** Escolhas gravadas que ninguém lembra depois (nem conteúdo nem motor): consequência por escrever. */
export const semConsequencia = (mapa: FlagMapa[]) => mapa.filter(f => f.grava.length && !f.reage.length && !f.motor)
/** Condições que o conteúdo nunca grava e o motor não conhece: provável erro de digitação ou cena faltando. */
export const semOrigem = (mapa: FlagMapa[]) => mapa.filter(f => f.reage.length && !f.grava.length && !f.motor)
/** Só quem gravou lembra: a escolha não atravessa a cidade (ex.: dedicatória a Roux que só o Théo relê). */
export const soQuemGravou = (mapa: FlagMapa[]) => mapa.filter(f => {
  const autores = new Set(f.grava.map(u => u.quem).filter(Boolean))
  const quem = f.reage.map(u => u.quem).filter(Boolean)
  return autores.size > 0 && quem.length > 0 && quem.every(q => autores.has(q))
})
