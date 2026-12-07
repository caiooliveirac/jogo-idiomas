// Contagens de Cairo conferidas pelos testes (turista.test.ts e validar-conteudo.test.ts).
// Zona da cidade: missão de Cairo atualiza SÓ este arquivo, nunca a soma de outra cidade (docs/zonas.md).
import type { Contagem } from './tipo.ts'

export const contagem: Contagem = {
  /** Caminhos da varredura do turista do primeiro botão (moradores × níveis). */
  turista: 18,
  /** Moradores úteis: Ḥasan e ʿAmm Sayyid (#309), Salma, Nadia e Karim (#483) e Dr. Tarek (#544). */
  npcsUteis: 6,
  figurantes: 0,
}
