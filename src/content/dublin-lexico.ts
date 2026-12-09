// #683 · Léxico de Dublin: os objetos à vista na conversa livre (src/content/conversa/dublin.ts), como itens `en.lex.*`
// prontos para o currículo de inglês (src/content/curriculo/en.ts, parte t1 da missão #674) espalhar no fim da lista,
// do mesmo jeito que fr.ts espalha `lexStrasbourg` (fonte `jogo-strasbourg`). Sem lógica, só dados.
// Slug do id = núcleo do objeto sem artigo, minúsculo, espaço → hífen ("the soda bread" → en.lex.soda-bread).
// Formas: palavra inteira em inglês; nada que o português escreva igual (nem "menu", nem "ticket" solto), para
// "quero um chá" não gerar evidência falsa. Plural natural ("two teas", "postcards") também conta.
import type { ItemCurriculo } from '../core/curriculo.ts'

/** [slug, formas, pt, ordem, seção] */
const LINHAS: [string, string[], string, number, string][] = [
  ['tea', ['tea', 'a tea', 'a cup of tea', 'a pot of tea', 'two teas', 'teas'], 'chá', 1, 'conversa livre · The Liffey Lantern e Merrion Bookshop & Tea Room'],
  ['irish-stew', ['irish stew', 'an irish stew', 'the irish stew', 'stew', 'a stew', 'the stew'], 'ensopado irlandês (Irish stew)', 2, 'conversa livre · The Liffey Lantern'],
  ['fiddle', ['fiddle', 'the fiddle', 'a fiddle', 'fiddles'], 'violino (de música tradicional)', 3, 'conversa livre · The Liffey Lantern'],
  ['soda-bread', ['soda bread', 'a soda bread', 'the soda bread', 'a loaf of soda bread', 'brown bread'], 'pão de soda (soda bread)', 4, 'conversa livre · Moore Street Market'],
  ['vegetables', ['vegetables', 'veg', 'the vegetables', 'some vegetables', 'a bag of vegetables'], 'legumes', 5, 'conversa livre · Moore Street Market'],
  ['basket', ['basket', 'the basket', 'a basket', 'baskets'], 'cesta', 6, 'conversa livre · Moore Street Market'],
  ['suitcase', ['suitcase', 'the suitcase', 'a suitcase', 'my suitcase', 'suitcases', 'luggage'], 'mala', 7, 'conversa livre · Connolly Station'],
  ['platform', ['platform', 'the platform', 'platform one', 'platform two', 'platform three', 'platforms'], 'plataforma', 8, 'conversa livre · Connolly Station'],
  ['timetable', ['timetable', 'the timetable', 'timetables', 'the departures board'], 'quadro de horários', 9, 'conversa livre · Connolly Station'],
  ['library', ['library', 'the library', 'the old library', 'libraries'], 'biblioteca', 10, 'conversa livre · Trinity College'],
  ['book-of-kells', ['book of kells', 'the book of kells'], 'Livro de Kells (manuscrito medieval)', 11, 'conversa livre · Trinity College'],
  ['manuscript', ['manuscript', 'the manuscript', 'a manuscript', 'manuscripts'], 'manuscrito', 12, 'conversa livre · Trinity College'],
  ['postcard', ['postcard', 'a postcard', 'the postcard', 'postcards', 'two postcards'], 'cartão-postal', 13, 'conversa livre · George’s Street Arcade'],
  ['map', ['map', 'a map', 'the map', 'old map', 'an old map', 'vintage map', 'the old map', 'maps'], 'mapa', 14, 'conversa livre · George’s Street Arcade'],
  ['stamp', ['stamp', 'a stamp', 'the stamp', 'stamps'], 'selo', 15, 'conversa livre · George’s Street Arcade'],
  ['guidebook', ['guidebook', 'a guidebook', 'the guidebook', 'pocket guide', 'a pocket guide', 'the pocket guide', 'guide book'], 'guia de bolso', 16, 'conversa livre · Merrion Bookshop & Tea Room'],
  ['door', ['door', 'the door', 'doors', 'the doors', 'red door', 'georgian door', 'georgian doors'], 'porta', 17, 'conversa livre · Merrion Square'],
  // #836: objetos à vista dos 8 moradores que ganharam ficha autoral. `bridge` já estava no currículo (en.lex.bridge).
  ['bridge', ['bridge', 'bridges'], 'ponte', 19, 'conversa livre · Ha’penny Bridge'],
  ['bench', ['bench', 'the bench', 'a bench', 'benches', 'green bench', 'the green bench'], 'banco (do parque)', 22, 'conversa livre · St Stephen’s Green'],
  ['ducks', ['duck', 'ducks', 'the duck', 'the ducks', 'a duck'], 'patos (do lago)', 23, 'conversa livre · St Stephen’s Green'],
  ['bandstand', ['bandstand', 'the bandstand', 'a bandstand', 'bandstands'], 'coreto', 24, 'conversa livre · St Stephen’s Green'],
  ['collar', ['collar', 'the collar', 'a collar', 'collars', 'red collar', 'the red collar'], 'coleira', 25, 'conversa livre · St Stephen’s Green'],
  ['dog', ['dog', 'the dog', 'a dog', 'dogs', 'my dog'], 'cachorro', 26, 'conversa livre · St Stephen’s Green'],
  ['river', ['river', 'the river', 'a river', 'rivers', 'liffey', 'the liffey'], 'rio (o Liffey)', 27, 'conversa livre · Ha’penny Bridge'],
  ['bow', ['bow', 'the bow', 'a bow', 'bows'], 'arco (do violino)', 28, 'conversa livre · Temple Bar'],
  ['whistle', ['whistle', 'the whistle', 'a whistle', 'whistles', 'tin whistle'], 'apito de lata (tin whistle)', 29, 'conversa livre · Temple Bar'],
  ['cabbage', ['cabbage', 'the cabbage', 'a cabbage', 'cabbages'], 'repolho', 30, 'conversa livre · Moore Street Market'],
  ['hat', ['hat', 'the hat', 'a hat', 'hats'], 'chapéu', 31, 'conversa livre · Grafton Street'],
  ['pencil', ['pencil', 'the pencil', 'a pencil', 'pencils'], 'lápis', 32, 'conversa livre · Grafton Street'],
  ['bicycle', ['bicycle', 'the bicycle', 'a bicycle', 'bicycles', 'bike', 'the bike', 'a bike', 'bikes'], 'bicicleta', 33, 'conversa livre · Liffey Quays'],
]

/** Itens `en.lex.*` de Dublin (nível A1, fonte `jogo-dublin`, ordem 6000+ como o léxico de Strasbourg). */
export const LEX_DUBLIN: ItemCurriculo[] = LINHAS.map(([slug, formas, pt, n, secao]) => ({
  id: `en.lex.${slug}`, tipo: 'lex', titulo: pt, nivel: 'A1', ordem: 6000 + n, habilidades: ['vocabulario'],
  fontes: [{ fonte: 'jogo-dublin', secao }], formas, pt,
}))
