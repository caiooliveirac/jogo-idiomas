// Currículos por idioma (dados). Tipos e regras: src/core/curriculo.ts. Matriz: npm run curriculo.
import type { CurriculoIdioma, IdiomaCurriculo } from '../../core/curriculo.ts'
import { curriculoDe as curriculoAlem } from './de.ts'
import { curriculoJa } from './ja.ts'
import { curriculoZh } from './zh.ts'
import { curriculoAr, curriculoArz } from './arz.ts'

import { curriculoFr } from './fr.ts'
import { curriculoEn } from './en.ts'

export const CURRICULOS: Record<IdiomaCurriculo, CurriculoIdioma> = { de: curriculoAlem, ja: curriculoJa, zh: curriculoZh, arz: curriculoArz, ar: curriculoAr, fr: curriculoFr, en: curriculoEn }

export const curriculoDe = (lang: string): CurriculoIdioma | undefined => CURRICULOS[lang as IdiomaCurriculo]

/** Busca um item em qualquer idioma pelo id (o prefixo diz o idioma). */
export function itemCurriculo(id: string) {
  return curriculoDe(id.split('.')[0])?.itens.find(i => i.id === id)
}

/** Cidades onde o check já cobra o norte (toda cena declara `curriculo`). Entra aqui quando a cidade inteira estiver marcada. */
export const NORTE_COBRADO = ['kyoto', 'freiburg', 'xian', 'cairo', 'strasbourg']
