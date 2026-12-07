// Contagens de Strasbourg conferidas pelos testes (turista.test.ts e validar-conteudo.test.ts).
// Zona da cidade: missão de Strasbourg atualiza SÓ este arquivo, nunca a soma de outra cidade (docs/zonas.md).
import type { Contagem } from './tipo.ts'

export const contagem: Contagem = {
  /** Caminhos da varredura do turista do primeiro botão (moradores × níveis). */
  turista: 36,
  /** Moradores úteis: 10 com corpo (Madame Roux, Henri, Joris, Mathis, Lucie, Bastien, Odile, Colette, Étienne e Marguerite #540) + Camille e Théo (#21). */
  npcsUteis: 12,
  figurantes: 0,
}
