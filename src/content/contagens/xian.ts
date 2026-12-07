// Contagens de Xi'an conferidas pelos testes (turista.test.ts e validar-conteudo.test.ts).
// Zona da cidade: missão de Xi'an atualiza SÓ este arquivo, nunca a soma de outra cidade (docs/zonas.md).
import type { Contagem } from './tipo.ts'

export const contagem: Contagem = {
  /** Caminhos da varredura do turista do primeiro botão (moradores × níveis). */
  turista: 30,
  /** Moradores úteis: Xiǎo Yún, Lǎo Mǎ, (#349) Lǎo Bái, Yáng Āyí, Lǎo Zhōu, (#384) Hé Jiě, Liú Shīfu, Ā Qiáng, (#437) Fāng Lì, Sū Jìng. */
  npcsUteis: 10,
  figurantes: 0,
}
