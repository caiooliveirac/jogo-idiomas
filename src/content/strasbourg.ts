// Esboço da 2ª cidade (prova de reaproveitamento): mesma engine, outro idioma, outro mapa.
// Conteúdo provisório (P-25): uma conversa curta na banca da Madame Roux.
import type { CityContent, Dialog, NpcDef, Speaker, Word } from '../core/types.ts'
import type { ChallengeDef } from '../core/pedagogia.ts'
import type { StoryletDef } from '../core/storylets.ts'
import { DESAFIO_ROUX } from './desafios.ts'
import strasbourgPackRaw from './data/strasbourg-storylets.json' with { type: 'json' }

const strasbourgPack = strasbourgPackRaw as {
  speakers: Partial<Record<Speaker, string>>
  npcs: NpcDef[]
  lexicon: Word[]
  storylets: StoryletDef[]
  challenges: ChallengeDef[]
  dialog: { A1: Dialog; A2: Dialog; B1: Dialog }
}

const A1: Dialog = {
  roux_oi: {
    lines: [{ who: 'roux', de: 'Bonjour ! Un croissant ?', pt: 'Bom dia! Um croissant?' }],
    choices: [
      { de: 'Oui, s’il vous plaît !', pt: 'Sim, por favor!', ok: true, producoes: ['Je voudrais un croissant.'], next: 'roux_pago' },
      { de: 'Ein Brezel?', pt: 'Um pretzel?', ok: false, reply: [{ who: 'roux', de: 'Ah, l’allemand ! Ici, on parle français. Un croissant ?', pt: 'Ah, alemão! Aqui se fala francês. Um croissant?' }] },
    ],
  },
  roux_pago: {
    lines: [{ who: 'roux', de: 'Un euro vingt, merci !', pt: 'Um euro e vinte, obrigada!' }],
    choices: [{ de: 'Merci, au revoir !', pt: 'Obrigado, tchau!', ok: true, cost: 120, reward: { item: 'croissant', xp: 10 }, effect: 'fim' }],
  },
}
const A2: Dialog = {
  roux_oi: {
    lines: [{ who: 'roux', de: 'Bonjour ! Vous désirez ?', pt: 'Bom dia! O que deseja?' }],
    choices: [
      { de: 'Un croissant, s’il vous plaît.', pt: 'Um croissant, por favor.', ok: true, producoes: ['Je voudrais un croissant.'], next: 'roux_pago' },
      { de: 'Où est la gare ?', pt: 'Onde fica a estação?', ok: false, reply: [{ who: 'roux', de: 'La gare ? Derrière vous ! Mais ici, c’est une boulangerie.', pt: 'A estação? Atrás do senhor! Mas aqui é uma padaria.' }] },
    ],
  },
  roux_pago: {
    lines: [{ who: 'roux', de: 'Voilà. Ça fait un euro vingt.', pt: 'Aqui está. Dá um euro e vinte.' }],
    choices: [{ de: 'Merci, bonne journée !', pt: 'Obrigado, bom dia!', ok: true, cost: 120, reward: { item: 'croissant', xp: 10 }, effect: 'fim' }],
  },
}
const B1: Dialog = {
  roux_oi: {
    lines: [{ who: 'roux', de: 'Bonjour ! Les croissants sortent du four, mais il ne reste plus de pains au chocolat.', pt: 'Bom dia! Os croissants estão saindo do forno, mas não sobrou pain au chocolat.' }],
    choices: [
      { de: 'Alors je prends un croissant.', pt: 'Então levo um croissant.', ok: true, producoes: ['Je voudrais un croissant.'], next: 'roux_pago' },
      { de: 'Un pain au chocolat, s’il vous plaît.', pt: 'Um pain au chocolat, por favor.', ok: false, reply: [{ who: 'roux', de: 'Je viens de vous dire qu’il n’y en a plus !', pt: 'Acabei de dizer que não tem mais!' }] },
    ],
  },
  roux_pago: {
    lines: [{ who: 'roux', de: 'Un euro vingt. Vous venez d’arriver ?', pt: 'Um euro e vinte. Acabou de chegar?' }],
    choices: [{ de: 'Oui, j’arrive de Fribourg en train.', pt: 'Sim, cheguei de Freiburg de trem.', ok: true, cost: 120, reward: { item: 'croissant', xp: 10 }, effect: 'fim' }],
  },
}

const bark = { wie_bitte: { who: 'roux' as const, de: 'Pardon ? Je n’ai pas compris.', pt: 'Como? Não entendi.' } }

export const strasbourg: CityContent = {
  id: 'strasbourg',
  name: 'Strasbourg · Place de la Cathédrale',
  lang: 'fr',
  challenges: [DESAFIO_ROUX, ...strasbourgPack.challenges],
  storylets: strasbourgPack.storylets,
  intro: 'Strasbourg! Escolha livre na Place de la Cathédrale: Madame Roux, Monsieur Henri, Camille ou Théo.',
  npcs: [
    { id: 'roux', who: 'roux', at: { x: 6, z: 9.6 }, node: 'roux_oi', done: 'roux', color: '#3a5f8a', apron: '#f0e6d0', work: true },
    ...strasbourgPack.npcs,
  ],
  speakers: { roux: 'Madame Roux', ...strasbourgPack.speakers },
  dialog: {
    A1: { ...A1, ...strasbourgPack.dialog.A1 },
    A2: { ...A2, ...strasbourgPack.dialog.A2 },
    B1: { ...B1, ...strasbourgPack.dialog.B1 },
  },
  barks: { A1: bark, A2: bark, B1: bark },
  tuning: {
    A1: { boatSpeed: 1.3, headStart: 3, boatVisible: Infinity, marker: true, lenaWait: 3, gloss: 'sempre' },
    A2: { boatSpeed: 1.7, headStart: 6, boatVisible: Infinity, marker: false, lenaWait: 2.6, gloss: 'toque' },
    B1: { boatSpeed: 2.3, headStart: 16, boatVisible: 7, marker: false, lenaWait: 2, gloss: 'ajuda' },
  },
  lexicon: [
    { de: 'bonjour', pt: 'bom dia', re: 'bonjour' },
    { de: 'le croissant', pt: 'o croissant', re: 'croissant' },
    { de: 'merci', pt: 'obrigado', re: 'merci' },
    { de: 's’il vous plaît', pt: 'por favor', re: 's.il vous pla' },
    { de: 'la gare', pt: 'a estação', re: '\\bgare\\b' },
    ...strasbourgPack.lexicon,
  ],
  helpers: { repeat: 'Encore une fois, s’il vous plaît.', slow: 'Plus lentement, s’il vous plaît.' },
}
