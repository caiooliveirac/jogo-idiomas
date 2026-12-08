// Oportunidade de exemplo para os testes do motor (zona `motor`): o caso "Pedir uma bebida" do Nico, igual ao
// que a ficha de Freiburg declara. Fica aqui para as regras gerais serem provadas sem depender do conteúdo de
// uma cidade; o conteúdo real tem o próprio teste na zona dela.
import type { Ficha, Oportunidade } from './tipos.ts'

export const PEDIR_UMA_BEBIDA: Oportunidade = {
  situacao: 'Pedir uma bebida',
  objetivo: 'de.can.pedir-comida-e-bebida',
  motivo: 'Vende café na bicicleta e quer saber como o jogador toma o dele.',
  expressoes: ['de.gram.preposicao-ohne-acusativo', 'de.gram.dativo-com-mit-e-lugar'],
  fechada: { orig: 'Mit Milch?', rom: '', pt: 'Com leite?' },
  aberta: { orig: 'Wie trinkst du deinen Kaffee?', rom: '', pt: 'Como você toma o seu café?' },
  alternativas: [{ orig: 'Schwarz, bitte', rom: '', pt: 'Preto, por favor' }],
  reencontro: 'A Frau Hug pergunta o mesmo ao servir o café da padaria; a Selin, no café dela.',
}

/** As fichas dadas, com a oportunidade de exemplo no morador `npc`. */
export const comOportunidade = (fichas: Record<string, Ficha>, npc: string, op: Oportunidade = PEDIR_UMA_BEBIDA): Record<string, Ficha> =>
  ({ ...fichas, [npc]: { ...fichas[npc], oportunidades: [op] } })
