// Conversa livre em árabe padrão: o que o prompt do morador muda neste idioma (07/12/2026).
// Só a missão da cidade deste idioma edita este arquivo; o motor (prompt.ts) lê de idiomas/index.ts.
import type { PacoteIdioma } from './tipo.ts'

export const pacote: PacoteIdioma = {
  romanizacao: 'transliteração latina simples (ex.: "marḥaban")',
  escrita: 'árabe padrão moderno em escrita árabe',
}
