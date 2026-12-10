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
  ['bridge', ['bridge', 'a bridge', 'the bridge', 'bridges', 'footbridge', 'the white bridge'], 'ponte', 18, 'conversa livre · Ha’penny Bridge'],
  ['river', ['river', 'a river', 'the river', 'rivers', 'river liffey'], 'rio', 19, 'conversa livre · Ha’penny Bridge'],
  ['arch', ['arch', 'an arch', 'the arch', 'arches', 'stone arch'], 'arco', 20, 'conversa livre · Ha’penny Bridge'],
  ['notebook', ['notebook', 'a notebook', 'the notebook', 'my notebook', 'notebooks'], 'caderno', 21, 'conversa livre · Merrion Square e Trinity College'],
  ['red-collar', ['red collar', 'a red collar', 'the red collar', 'small red collar', 'red collars', 'dog collar', 'dog collars', 'collar', 'a collar', 'the collar', 'collars'], 'coleira vermelha', 22, 'conversa livre · St Stephen’s Green'],
  ['lead', ['lead', 'a lead', 'the lead', 'dog lead', 'dog leads', 'leads', 'leash', 'a leash', 'the leash', 'leashes'], 'guia (de cachorro)', 23, 'conversa livre · St Stephen’s Green'],
  ['bench', ['bench', 'a bench', 'the bench', 'green bench', 'the green bench', 'park bench', 'benches'], 'banco (de parque)', 24, 'conversa livre · St Stephen’s Green'],
  ['lake', ['lake', 'a lake', 'the lake', 'lakes', 'park lake'], 'lago', 25, 'conversa livre · St Stephen’s Green'],
  ['flowerbed', ['flowerbed', 'a flowerbed', 'the flowerbed', 'flowerbeds', 'flower bed', 'flower beds'], 'canteiro de flores', 26, 'conversa livre · St Stephen’s Green'],
  ['tune-sheet', ['tune sheet', 'a tune sheet', 'the tune sheet', 'tune sheets', 'sheet music'], 'partitura da melodia', 27, 'conversa livre · Temple Bar'],
  ['bow', ['bow', 'a bow', 'the bow', 'fiddle bow', 'bows'], 'arco (de violino)', 28, 'conversa livre · Temple Bar'],
  ['scales', ['scales', 'the scales', 'a scale', 'the scale', 'market scales', 'weighing scales'], 'balança (de feira)', 29, 'conversa livre · Moore Street Market'],
  ['sketchbook', ['sketchbook', 'a sketchbook', 'the sketchbook', 'my sketchbook', 'sketchbooks', 'sketch book', 'sketch books'], 'caderno de desenhos', 30, 'conversa livre · Grafton Street'],
  ['watercolours', ['watercolours', 'the watercolours', 'watercolour', 'a watercolour', 'watercolors', 'the watercolors', 'watercolor', 'a watercolor'], 'aquarelas', 31, 'conversa livre · Grafton Street'],
  ['bicycle', ['bicycle', 'a bicycle', 'the bicycle', 'my bicycle', 'bicycles', 'a bike', 'the bike', 'my bike', 'bikes'], 'bicicleta', 32, 'conversa livre · Liffey Quays'],
  ['quay-wall', ['quay wall', 'a quay wall', 'the quay wall', 'quay walls', 'the quays', 'liffey quays'], 'muro do cais', 33, 'conversa livre · Liffey Quays'],
  ['train', ['train', 'trains'], 'trem', 34, 'cena-aula · Connolly Station'],
  ['green-bag', ['green bag', 'green suitcase'], 'mala verde', 35, 'cena-aula · Connolly Station'],
  ['luggage-tag', ['luggage tag', 'luggage tags', 'the tag', 'the tags'], 'etiqueta da mala', 36, 'cena-aula · Connolly Station'],
  ['receipt', ['receipt', 'receipts'], 'recibo', 37, 'cena-aula · Connolly Station'],
  ['owner', ['owner', 'owners'], 'dono', 38, 'cena-aula · Connolly Station'],
  ['lost-and-found', ['lost and found', 'lost & found'], 'achados e perdidos', 39, 'cena-aula · Connolly Station'],
  ['help-with', ['help with', 'give you a hand'], 'ajudar com', 40, 'cena-aula · Connolly Station'],
  ['left-behind', ['left behind', 'left my bag', 'left the bag'], 'deixou para trás', 41, 'cena-aula · Connolly Station'],
  ['collect-bag', ['collect the bag', 'collect my bag', 'pick up the bag'], 'retirar a mala', 42, 'cena-aula · Connolly Station'],
]

/** Itens `en.lex.*` de Dublin (nível A1, fonte `jogo-dublin`, ordem 6000+ como o léxico de Strasbourg). */
export const LEX_DUBLIN: ItemCurriculo[] = LINHAS.map(([slug, formas, pt, n, secao]) => ({
  id: `en.lex.${slug}`, tipo: 'lex', titulo: pt, nivel: 'A1', ordem: 6000 + n, habilidades: ['vocabulario'],
  fontes: [{ fonte: 'jogo-dublin', secao }], formas, pt,
}))
