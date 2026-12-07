// Contagens de Freiburg conferidas pelos testes (turista.test.ts e validar-conteudo.test.ts).
// Zona da cidade: missão de Freiburg atualiza SÓ este arquivo, nunca a soma de outra cidade (docs/zonas.md).
import type { Contagem } from './tipo.ts'

export const contagem: Contagem = {
  /** Caminhos da varredura do turista do primeiro botão (moradores × níveis). */
  turista: 66,
  /** Moradores úteis: 17 da main (Frau Hug, Lena, 12 moradores, Jonas, o turista e Haruto) + Hanna, Opa, Klara, Lukas e Weber (#21); figurante: o Flanierer (#21), a multidão faz o resto. */
  npcsUteis: 22,
  figurantes: 1,
}
