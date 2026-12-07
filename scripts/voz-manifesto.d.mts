// Tipos de scripts/voz-manifesto.mjs (usado pelos testes em TypeScript).
export interface Clipe { id: string; file: string; voice: string; scene: string; city: string; lang: string; de: string; pt: string; [k: string]: unknown }
export interface Manifesto { v: number; lang: string; langs: string[]; model: string; flow_id: string; made: string; voices: Record<string, unknown>; clips: Clipe[] }
export interface Partes { base: Pick<Manifesto, 'v' | 'lang' | 'model' | 'flow_id' | 'voices'>; cidades: Record<string, Clipe[]> }
export const BASE_CAMPOS: string[]
export function lerPartes(dir: string, ordem?: string[]): Partes | null
export function montar(partes: Partes, made?: string): Manifesto
export function separar(dir: string, manifesto: Manifesto): void
export function juntar(dir: string, ordem?: string[]): Manifesto
