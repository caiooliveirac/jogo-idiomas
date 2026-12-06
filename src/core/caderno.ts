// Caderno de viagem (sem DOM): os fios do enredo que o jogador já abriu, o passo atual de cada um
// e o que é "hoje" pelo relógio do aparelho. É a resposta para "o que eu faço agora?" sem trilho:
// vários fios abertos ao mesmo tempo, nenhum obrigatório. Dados em `CityContent.fios`.
import type { Fio, FlagCond } from './types.ts'

export interface EtapaVista { objetivo: string; onde?: string; feita: boolean; hoje: boolean; espera: boolean }
export interface FioVisto { id: string; titulo: string; paralelo: boolean; fechado: boolean; etapas: EtapaVista[]; atual?: EtapaVista }

/** `tem` avalia uma condição de flags (inclui as do relógio, como `dia:qui`). */
export function lerCaderno(fios: readonly Fio[], tem: (c?: FlagCond) => boolean): FioVisto[] {
  return fios.filter(f => tem(f.abre)).map(f => {
    const todas = f.etapas.map(e => ({
      objetivo: e.objetivo, onde: e.onde, feita: tem(e.feito),
      hoje: Boolean(e.quando) && tem(e.quando), espera: Boolean(e.quando) && !tem(e.quando),
    }))
    const atual = todas.find(e => !e.feita)
    // Fio em ordem mostra o que já foi feito e só o próximo passo (o resto é surpresa).
    const etapas = f.paralelo ? todas : todas.slice(0, atual ? todas.indexOf(atual) + 1 : todas.length)
    return { id: f.id, titulo: f.titulo, paralelo: Boolean(f.paralelo), fechado: !atual, etapas, atual }
  })
}

/** Uma linha para a dica do HUD: primeiro o que é hoje, depois os fios da história, por último a lista da praça. */
export function proximoObjetivo(fios: readonly Fio[], tem: (c?: FlagCond) => boolean): string | null {
  const abertos = lerCaderno(fios, tem).filter(f => f.atual)
  const nota = (f: FioVisto) => (f.atual!.hoje ? 0 : f.atual!.espera ? 3 : f.paralelo ? 2 : 1)
  const f = [...abertos].sort((a, b) => nota(a) - nota(b))[0]
  if (!f) return null
  const e = f.atual!
  return `${f.titulo}: ${e.objetivo}${e.onde ? ` (${e.onde})` : ''}${e.hoje ? ' · hoje!' : ''}`
}
