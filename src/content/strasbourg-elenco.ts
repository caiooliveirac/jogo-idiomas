// Elenco de Strasbourg (zona da cidade, 07/12/2026): corpo, altura, clipes e gestos dos moradores NOVOS da cidade.
// Só missão de Strasbourg edita este arquivo. Os moradores antigos continuam em `./elenco.ts` (ELENCO_BASE, congelado).
// Formato de cada entrada: `Papel` (ver `./elenco.ts`); exemplo pronto para copiar: qualquer morador do ELENCO_BASE em `./elenco.ts`.
import type { Papel } from './elenco.ts'

export const elencoStrasbourg = {
} satisfies Record<string, Papel>
