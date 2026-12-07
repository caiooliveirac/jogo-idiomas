// Lições do currículo em Kyoto, uma por arquivo (`licao-NN.ts`), para agentes trabalharem em paralelo sem
// mexer no mesmo arquivo. Cada uma exporta `LicaoKyoto`: cenas por nível (com `curriculo: [ids]`) e moradores novos.
// Registrar aqui com UMA linha (import + entrada na lista). Regras: skill `jogo-curso`, `conferirNorte` no check.
import type { Dialog, Level, NpcDef } from '../../core/types.ts'

export interface LicaoKyoto {
  /** Id da lição do currículo (`ja.licao.irodori-a1-10`). */
  licao: string
  dialog: Record<Level, Dialog>
  /** Moradores novos desta lição (com `curriculo` e `node` de entrada). */
  npcs?: NpcDef[]
  speakers?: Record<string, string>
  lexicon?: { de: string; pt: string; re: string }[]
}

import { licao13 } from './licao-13.ts'
import { licao14 } from './licao-14.ts'

export const LICOES_KYOTO: LicaoKyoto[] = [
  licao13,
  licao14,
]
