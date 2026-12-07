// Contagens de Kyoto conferidas pelos testes (turista.test.ts e validar-conteudo.test.ts).
// Zona da cidade: missão de Kyoto atualiza SÓ este arquivo, nunca a soma de outra cidade (docs/zonas.md).
import type { Contagem } from './tipo.ts'

export const contagem: Contagem = {
  /** Caminhos da varredura do turista do primeiro botão (moradores × níveis). */
  turista: 54,
  /** Moradores úteis: Haruto, Tanaka, Mei, os moradores das lições do Irodori e Fumiko, Kazuo e Kōsei (#476). */
  npcsUteis: 18,
  figurantes: 0,
}
