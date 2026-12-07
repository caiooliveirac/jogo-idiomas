// Tipos de scripts/dados/regua.mjs: mesmo formato do antigo regua-base.json inteiro.
import type { Base } from '../../src/core/lexico.ts'
export function lerRegua(dir?: URL): Base & { nota: string; referencia: Record<string, unknown>; semFrequencia: Record<string, string>; raridadeInformativa: Record<string, string>; nucleo: Record<string, string[]> }
