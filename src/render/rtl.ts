// Direção do texto pintado em canvas (placas 3D de rua e quadros de interior): árabe vai da direita
// para a esquerda. Sem DOM aqui: só olha o texto e ajusta o contexto 2D que já existe.

/** Escrita árabe (Árabe, Suplemento Árabe, Árabe Estendido-A). */
export const ESCRITA_ARABE = /[؀-ۿݐ-ݿࢠ-ࣿ]/

export function direcaoDoTexto(texto: string): 'rtl' | 'ltr' {
  return ESCRITA_ARABE.test(texto) ? 'rtl' : 'ltr'
}

/** Define `ctx.direction` antes do `fillText`. Defensivo: mocks de canvas (testes) podem não ter o setter. */
export function aplicarDirecao(ctx: CanvasRenderingContext2D, texto: string): 'rtl' | 'ltr' {
  const dir = direcaoDoTexto(texto)
  try { ctx.direction = dir } catch { /* contexto sem `direction`: segue LTR */ }
  return dir
}
