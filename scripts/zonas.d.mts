// Tipos de scripts/zonas.mjs (usado pelos testes em TypeScript).
export interface Zona { paralelo: boolean; nota?: string; idiomas?: string[]; arquivos: string[] }
export interface MapaZonas { versao: number; nota: string; zonas: Record<string, Zona> }
export function mapa(arq?: URL): MapaZonas
export function globRegex(padrao: string): RegExp
export function zonaDe(caminho: string, m?: MapaZonas): string | null
export function classificar(arquivos: string[], m?: MapaZonas): Record<string, string[]>
export function foraDaZona(arquivos: string[], zona: string, m?: MapaZonas): string[]
export function sobreposicoes(arquivos: string[], m?: MapaZonas): string[]
