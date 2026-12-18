// Tipos de scripts/integridade.mjs (usado pelos testes em TypeScript).
export interface Etapa { etapa: string; exit: number; segundos: number; sinal?: string }
export interface Marcas { lexico: string | null; arquivosDeTeste: number | null; testes: number | null; testesFalhos: number; roteiro: string | null; entrega: string | null; builds: number }
export interface Recibo {
  versao: number; comando: string; sha: string; impressao: string; arquivosNaImpressao: number; excluidos: string[]
  inicio: string; fim: string; ambiente: { node: string; plataforma: string }
  limpoAntes: boolean; limpoDepois: boolean; sujeiraDepois?: string[]; etapas: Etapa[]; marcas: Marcas; exit: number; ok: boolean
}
export const VERSAO: number
export const ETAPAS: string[]
export const COMANDO: string
export const EXCLUIDOS: string[]
export function semAnsi(t: string): string
export function excluido(caminho: string, excl?: string[]): boolean
export function impressaoDeArvore(lsTreeZ: string, excl?: string[]): { impressao: string; arquivos: number }
export function sujeira(porcelanaZ: string, excl?: string[]): string[]
export function marcasDoLog(log: string): Marcas
export function conferirRecibo(recibo: Partial<Recibo> | null | undefined, impressaoAtual: string): string[]
export function impressaoDoCommit(rev?: string, cwd?: string): { impressao: string; arquivos: number }
