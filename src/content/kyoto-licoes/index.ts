// Lições do currículo em Kyoto, uma por arquivo (`licao-NN.ts`), para agentes trabalharem em paralelo sem
// mexer no mesmo arquivo. Cada uma exporta `LicaoKyoto`: cenas por nível (com `curriculo: [ids]`) e moradores novos.
// Registrar aqui com UMA linha (import + entrada na lista). Regras: skill `jogo-curso`, `conferirNorte` no check.
import type { Dialog, Level, NpcDef } from '../../core/types.ts'
import { licao02 } from './licao-02.ts'
import { licao04 } from './licao-04.ts'
import { licao05 } from './licao-05.ts'
import { licao06 } from './licao-06.ts'
import { licao07 } from './licao-07.ts'
import { licao09 } from './licao-09.ts'
import { licao10 } from './licao-10.ts'
import { licao11 } from './licao-11.ts'
import { licao12 } from './licao-12.ts'
import { licao13 } from './licao-13.ts'
import { licao14 } from './licao-14.ts'
import { licao15 } from './licao-15.ts'
import { licao16 } from './licao-16.ts'
import { licao17 } from './licao-17.ts'
import { licao18 } from './licao-18.ts'

export interface LicaoKyoto {
  /** Id da lição do currículo (`ja.licao.irodori-a1-10`). */
  licao: string
  dialog: Record<Level, Dialog>
  /** Moradores novos desta lição (com `curriculo` e `node` de entrada). */
  npcs?: NpcDef[]
  speakers?: Record<string, string>
  lexicon?: { de: string; pt: string; re: string }[]
}

export const LICOES_KYOTO: LicaoKyoto[] = [
  licao02,
  licao04,
  licao05,
  licao06,
  licao07,
  licao09,
  licao10,
  licao11,
  licao12,
  licao13,
  licao14,
  licao15,
  licao16,
  licao17,
  licao18,
]
