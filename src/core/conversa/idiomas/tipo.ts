// O que cada idioma muda no prompt da conversa livre (07/12/2026, zonas). Um arquivo por idioma em
// idiomas/<lang>.ts, na zona da cidade daquele idioma; antes as cidades editavam juntas as tabelas de prompt.ts.

/** Trechos das regras que dependem do idioma (o padrão, escrito para o japonês, fica em prompt.ts). */
export interface Dicas { troca: string; intencao: string; regraEx: string; naoErros: string; cena: string; convite: string; ajuda: string; trabalhoEx: string; escreve: string; perderEx: string }

export interface PacoteIdioma {
  /** Como preencher "rom" (romanização) neste idioma. */
  romanizacao?: string
  /** Como escrever "orig" neste idioma (registro, escrita, nomes estrangeiros). */
  escrita?: string
  /** Trechos das regras; o que faltar usa o padrão. */
  dicas?: Partial<Dicas>
  /** Turnos de referência (padrão, não falas para copiar). */
  exemplos?: string
}
