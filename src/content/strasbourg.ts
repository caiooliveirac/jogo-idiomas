// 2ª cidade (Strasbourg) como pacote JSON portável de dados: mesma engine, idioma francês, 4 NPCs simultâneos.
// Regras 4 e 9 (docs/direcao.md): zero código específico de cidade no motor.
import type { CityContent } from '../core/types.ts'
import { loadStoryletPack, type StoryletPackJson } from './data/storylet-pack.ts'
import strasbourgPack from './data/strasbourg-storylets.json' with { type: 'json' }

export const strasbourg: CityContent = loadStoryletPack(strasbourgPack as unknown as StoryletPackJson)
