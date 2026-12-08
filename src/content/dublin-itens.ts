// Itens de Dublin (zona `cidade:dublin`, missão #674/t3): comida, lembrança, bilhete ou ferramenta que só esta cidade dá.
// Só a missão desta cidade edita este arquivo. Preços dos compráveis (centavos de euro) são a tabela canônica
// compartilhada com t4 (Guia/dicas): não mudar ids nem preços. Cada item tem utilidade prática e mais de uma rota (Princípio #7).
import type { ItemDef } from '../core/rpg.ts'

/** Preço base de referência (1ª venda e Guia). Desconto lembrado por vendedor sai de `npcMemory[npc].priceDelta`. */
export const PRECOS_DUBLIN = {
  'dublin-tea': 250,
  'dublin-irish-stew': 850,
  'dublin-soda-bread': 300,
  'dublin-stew-veg': 450,
  'dublin-postcard': 200,
  'dublin-vintage-map': 500,
  'dublin-pocket-guide': 400,
} as const satisfies Record<string, number>

export const itensDublin: readonly ItemDef[] = Object.freeze([
  // ── compráveis ──
  {
    id: 'dublin-tea', name: 'a cup of tea', pt: 'chá preto com leite', kind: 'comida',
    utility: 'Chá servido no The Liffey Lantern e no tea room do Séamus; abre conversa calma com quem está no balcão.',
    routes: ['Pedido à Aoife no The Liffey Lantern (€2,50)', 'Cortesia do Séamus no tea room depois do recado de Merrion Square'],
  },
  {
    id: 'dublin-irish-stew', name: 'Irish stew', pt: 'ensopado irlandês de carneiro', kind: 'comida',
    utility: 'Prato do The Liffey Lantern; serve de referência de preço para o jantar comunitário feito com legumes da Moore Street.',
    routes: ['Pedido à Aoife no The Liffey Lantern (€8,50)', 'Prato do jantar comunitário, se o jantar for no pub'],
  },
  {
    id: 'dublin-soda-bread', name: 'soda bread', pt: 'pão de bicarbonato (soda bread)', kind: 'comida',
    utility: 'Pão da banca da Niamh na Moore Street; leva ao jantar comunitário com a Aoife ou com o Séamus.',
    routes: ['Compra na banca da Niamh, Moore Street (€3,00; freguês que volta paga menos)', 'Sobra do jantar comunitário'],
  },
  {
    id: 'dublin-stew-veg', name: 'stew vegetables', pt: 'legumes para ensopado (batata, cenoura, cebola)', kind: 'comida',
    utility: 'Legumes da banca do Pádraig; sem eles não há jantar comunitário. A negociação deixa desconto lembrado.',
    routes: ['Compra na banca do Pádraig, Moore Street (€4,50)', 'Desconto de freguês depois de negociar com o Pádraig'],
  },
  {
    id: 'dublin-postcard', name: 'postcard', pt: 'cartão-postal da Ha’penny Bridge', kind: 'lembranca',
    utility: 'Postal para escrever em inglês a quem ficou em Freiburg ou Strasbourg; o Séamus corrige uma frase.',
    routes: ['Compra no Merrion Bookshop & Tea Room (€2,00)', 'Presente da Siobhán na Ha’penny Bridge depois da pista da mala'],
  },
  {
    id: 'dublin-vintage-map', name: 'vintage map of Dublin', pt: 'mapa antigo de Dublin', kind: 'ferramenta',
    utility: 'Mapa antigo da Orla: mostra Merrion Square e as quays; ajuda a achar a porta certa e a contar a história do medalhão.',
    routes: ['Compra no antiquário da Orla, George’s Street Arcade (€5,00)', 'Desconto da Orla depois de provar a procedência do medalhão'],
  },
  {
    id: 'dublin-pocket-guide', name: 'pocket guide', pt: 'guia de bolso de Dublin', kind: 'ferramenta',
    utility: 'Guia de bolso em inglês simples: horários do DART em Connolly e dos parques; reforça a leitura de avisos.',
    routes: ['Compra no Merrion Bookshop & Tea Room (€4,00)', 'Indicação do Ciarán em Connolly Station'],
  },
  // ── narrativos e de procedência ──
  {
    id: 'dublin-luggage-tag', name: 'luggage tag', pt: 'etiqueta da mala esquecida', kind: 'bilhete',
    utility: 'Iniciais E. D., trem das 10:15 de Belfast e mala verde: é a pista que se cruza com moradores para achar o dono.',
    routes: ['Ler a etiqueta com o Ciarán na plataforma de Connolly', 'Cópia pedida ao Ciarán no balcão de Lost & Found'],
  },
  {
    id: 'dublin-lost-found-receipt', name: 'Lost & Found receipt', pt: 'protocolo do Achados e Perdidos', kind: 'bilhete',
    utility: 'Prova de que a mala foi registrada em Connolly; o Eoin o reconhece quando retira a mala.',
    routes: ['Registrar a mala com o Ciarán (rota B)', 'Segunda via com o Ciarán, se perdeu a primeira'],
  },
  {
    id: 'dublin-eoin-thanks-note', name: 'thank-you note from Eoin', pt: 'bilhete de agradecimento do Eoin', kind: 'lembranca',
    utility: 'Bilhete do Eoin por receber a mala das suas mãos; a Maeve e o Ciarán comentam ao vê-lo.',
    routes: ['Devolver a mala direto ao Eoin (rota A)', 'Cartão do Eoin entregue pela Maeve se você já o devolveu'],
  },
  {
    id: 'dublin-trad-tune-sheet', name: 'trad tune sheet', pt: 'partitura da sessão de folk', kind: 'lembranca',
    utility: 'A música que o Declan tocou no estilo que você escolheu (slow air ou jig); a Aisling canta junto se você mostrar.',
    routes: ['Voltar para a sessão do Declan no horário combinado', 'Cópia da Aisling em Grafton Street'],
  },
  {
    id: 'dublin-arcade-locket-note', name: 'locket provenance note', pt: 'nota de procedência do medalhão', kind: 'bilhete',
    utility: 'Fato (oficina de Dublin, década de 1890) separado do boato de turista; a Orla passa a dar desconto.',
    routes: ['Cruzar os arquivos da Maeve com a Orla', 'Cruzar a memória de Merrion Square do Séamus com a Orla'],
  },
  {
    id: 'dublin-trinity-pass', name: 'Trinity visitor pass', pt: 'passe de visitante do Trinity College', kind: 'bilhete',
    utility: 'Entrada da palestra sobre o Book of Kells; a Maeve abre os arquivos com ele (mala e medalhão).',
    routes: ['Ler o aviso da palestra com a Maeve em Front Square', 'Convite da Maeve depois de ajudar com a mala'],
  },
  {
    id: 'dublin-green-sketch', name: 'St Stephen’s Green sketch', pt: 'desenho do lago de St Stephen’s Green', kind: 'lembranca',
    utility: 'Desenho da Fiona com o lago, o banco e a árvore: lembra as preposições de lugar que acharam a coleira.',
    routes: ['Achar a coleira do Biscuit com a Fiona', 'Pedir à Fiona depois de conversar com o Rónán'],
  },
  {
    id: 'dublin-merrion-key-card', name: 'Merrion Square note card', pt: 'cartão da casa de porta azul, nº 18', kind: 'bilhete',
    utility: 'Recado do Séamus para a avó do Colin; entregue na porta certa, abre a viagem grátis por Connolly.',
    routes: ['Levar o recado do Séamus a Merrion Square', 'Pedir o endereço ao Colin nas quays'],
  },
  {
    id: 'dublin-stew-home', name: 'home-made stew', pt: 'ensopado do jantar comunitário', kind: 'comida',
    utility: 'O ensopado feito com o que você comprou na Moore Street; lembrança de quem jantou com você.',
    routes: ['Jantar comunitário no The Liffey Lantern com a Aoife', 'Jantar no tea room do Séamus em Merrion Square'],
  },
])
