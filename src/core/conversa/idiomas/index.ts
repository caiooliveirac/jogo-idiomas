// Idiomas da conversa livre: cada um em idiomas/<lang>.ts (zona da cidade daquele idioma).
// Idioma novo: crie o arquivo e acrescente uma linha aqui.
import { pacote as ar } from './ar.ts'
import { pacote as arz } from './arz.ts'
import { pacote as de } from './de.ts'
import { pacote as en } from './en.ts'
import { pacote as fr } from './fr.ts'
import { pacote as ja } from './ja.ts'
import { pacote as zh } from './zh.ts'
import type { PacoteIdioma } from './tipo.ts'

export const IDIOMAS_CONVERSA: Record<string, PacoteIdioma> = { ja, zh, arz, ar, de, fr, en }
