// Catálogo RPG global (vale em todas as cidades). Proposta pendente do Caio: P-20 a P-24.
import type { RpgCatalog } from '../core/rpg.ts'

export const rpg: RpgCatalog = {
  jobs: [
    { id: 'viajante', name: 'Reisende', pt: 'Viajante', resumo: 'Orienta o mapa e fabrica vela reserva na oficina do Opa ou Honigbrot (pão com mel).' },
    { id: 'gastronomo', name: 'Gastronom', pt: 'Gastrônomo', resumo: 'Investiga ingredientes locais e fabrica vela reserva artesanal ou Honigbrot (pão com mel).' },
    { id: 'mercador', name: 'Händler', pt: 'Mercador', resumo: 'Avalia o preço justo do mel no Kornhaus e negocia descontos reais persistentes na feira.' },
    { id: 'investigador', name: 'Ermittler', pt: 'Investigador', resumo: 'Cruza versões de Lena/Jonas e pistas do Herr Weber para verificar segredos no Diário.' },
  ],
  skills: [
    { id: 'orientacao', job: 'viajante', level: 2, name: 'Orientierung', pt: 'Orientação (moradores no minimapa)' },
    { id: 'ingredientes', job: 'gastronomo', level: 1, name: 'Zutaten', pt: 'Perguntar ingredientes' },
    { id: 'receita', job: 'gastronomo', level: 2, name: 'Rezept', pt: 'Entender uma receita' },
    { id: 'pechinchar', job: 'mercador', level: 1, name: 'Feilschen', pt: 'Pechinchar' },
    { id: 'avaliar', job: 'mercador', level: 2, name: 'Schätzen', pt: 'Avaliar o preço justo' },
    { id: 'versoes', job: 'investigador', level: 1, name: 'Nachfragen', pt: 'Perguntar a versão de cada um' },
    { id: 'contradicao', job: 'investigador', level: 2, name: 'Widerspruch', pt: 'Perceber contradição' },
  ],
  items: [
    {
      id: 'brezel', name: 'Brezel', pt: 'pretzel', kind: 'comida',
      utility: 'Lanche tradicional de Freiburg; pode ser combinado com mel da Floresta Negra na receita de pão temperado.',
      routes: ['Pedido na Bäckerei Hug', 'Cortesia da Frau Hug após ajudar a Lena'],
    },
    {
      id: 'laugenstange', name: 'Laugenstange', pt: 'palito de pretzel', kind: 'comida',
      utility: 'Pãozinho de soda servido na padaria; também serve de base para fabricar pão temperado com mel.',
      routes: ['Pedido na Bäckerei Hug (B1)', 'Cortesia da Frau Hug após ajudar a Lena'],
    },
    {
      id: 'nusszopf', name: 'Nusszopf', pt: 'trança de nozes', kind: 'comida',
      utility: 'Doce artesanal da padaria da Frau Hug para viagens e conversas na praça.',
      routes: ['Pedido de opção doce na Bäckerei Hug (B1)'],
    },
    {
      id: 'tuete', name: 'Papiertüte', pt: 'saquinho de papel', kind: 'ferramenta',
      utility: 'Embalagem prática para carregar pães e especiarias da feira.',
      routes: ['Aceitar embalagem na Bäckerei Hug'],
    },
    {
      id: 'schiffle', name: 'Opas Schiffle', pt: 'o barquinho do avô da Lena', kind: 'lembranca',
      utility: 'Lembrança da corrida feita pelo Opa Schreiner; personalização com vela é uma possibilidade futura.',
      routes: ['Reencontro e corrida no Bächle com a Lena'],
    },
    {
      id: 'lenda-baechle', name: 'Die Bächle-Legende', pt: 'a lenda do Bächle', kind: 'lembranca',
      utility: 'Registro cultural da Münsterplatz lembrado pelos moradores.',
      routes: ['Pisar acidentalmente no Bächle', 'Conversar com Klara ou moradores sobre o Bächle'],
    },
    {
      id: 'croissant', name: 'Croissant', pt: 'croissant', kind: 'comida',
      utility: 'Pão clássico da Boulangerie Roux em Strasbourg.',
      routes: ['Pedido em francês na Boulangerie Roux'],
    },
    {
      id: 'recado-henri', name: 'Billet de Henri', pt: 'recado de Henri', kind: 'lembranca',
      utility: 'Recado literário de Henri que abre a entrega da crônica com Herr Weber em Freiburg.',
      routes: ['Conversa com Henri em Strasbourg, com ou sem pista anterior'],
    },
    {
      id: 'cancao-alsacia', name: 'Chanson d’Alsace', pt: 'canção alsaciana do Théo', kind: 'lembranca',
      utility: 'Lembrança musical compartilhada por Théo junto ao rio l’Ill em Strasbourg.',
      routes: ['Conversar com Théo no Quai de l’Ill em Strasbourg', 'Estreia junto ao estojo de acordeão no Quai de l’Ill'],
    },
    {
      id: 'dedicatoria-ill', name: 'Dédicace de l’Ill', pt: 'cartão de dedicatória do bis do Théo', kind: 'lembranca',
      utility: 'Cartão assinado por Théo com a melodia tocada no bis e a dedicatória escolhida à beira do l’Ill.',
      routes: ['Voltar ao estojo de acordeão no Quai de l’Ill após ouvir Théo e dedicar o bis'],
    },
    {
      id: 'honig', name: 'Schwarzwaldhonig', pt: 'mel da Floresta Negra', kind: 'comida',
      utility: 'Mel regional da barraca da Hanna; serve para fabricar pão temperado com mel.',
      routes: ['Compra na barraca da Hanna na Münsterplatz', 'Compra com desconto após cortesia ou negociação'],
    },
    {
      id: 'apfel', name: 'Marktapfel', pt: 'maçã da feira', kind: 'comida',
      utility: 'Fruta fresca da feira da Münsterplatz.',
      routes: ['Compra na barraca da Hanna na Münsterplatz'],
    },
    {
      id: 'bilhete-trem', name: 'Zugticket', pt: 'bilhete de trem', kind: 'bilhete',
      utility: 'Passagem ferroviária entre Freiburg (Hauptbahnhof) e Strasbourg (Gare), sem bloqueio por nível.',
      routes: ['Compra na estação Hauptbahnhof em Freiburg', 'Compra na estação Gare em Strasbourg'],
    },
    {
      id: 'carta-weber', name: 'Empfehlungsschreiben von Weber', pt: 'carta de recomendação do Herr Weber', kind: 'bilhete',
      utility: 'Abre diálogo direto, contexto literário e acolhida especial com o livreiro Henri na Maison Kammerzell em Strasbourg.',
      routes: ['Encomenda na Buchhandlung Weber na lateral leste da praça', 'Investigação com Herr Weber após pista da Klara'],
    },
    {
      id: 'mel-floresta', name: 'Kornhaus-Waldhonig', pt: 'mel silvestre do Kornhaus', kind: 'comida',
      utility: 'Mel silvestre selecionado no Kornhaus; ingrediente nobre para fabricar pão temperado e negociar na feira.',
      routes: ['Compra direta na banca do Lukas no Kornhaus', 'Avaliação e negociação de mercador com Lukas'],
    },
    {
      id: 'vela-madeira', name: 'Ersatzsegel aus Holz', pt: 'vela reserva artesanal de madeira', kind: 'ferramenta',
      utility: 'Peça artesanal da oficina do Opa; uso como reparo do Schiffle ainda não é uma mecânica.',
      routes: ['Encomenda em alemão na oficina do Opa Schreiner', 'Fabricação na bancada com habilidade de receita/oficina'],
    },
    {
      id: 'livro-alsacia', name: 'Chronik des Elsass', pt: 'crônica rara da Alsácia', kind: 'lembranca',
      utility: 'Exemplar raro procurado por Herr Weber; conecta a rede de livreiros entre Freiburg e Strasbourg.',
      routes: ['Encomenda de Herr Weber concluída com recado de Henri em Strasbourg', 'Pesquisa literária no eixo Freiburg–Strasbourg'],
    },
    {
      id: 'mapa-praca', name: 'Platzkarte Münsterplatz', pt: 'mapa comentado da Münsterplatz', kind: 'ferramenta',
      utility: 'Reúne placas históricas do Kaufhaus e rotas diretas para Kornhaus, Werkstatt e Buchhandlung Weber.',
      routes: ['Leitura da placa histórica com Klara no Historisches Kaufhaus', 'Orientação cultural na Münsterplatz'],
    },
    {
      id: 'pao-mel', name: 'Honigbrot', pt: 'pão temperado com mel da Floresta Negra', kind: 'comida',
      utility: 'Receita artesanal que combina pão da padaria com mel da região e gera afinidade no momento da fabricação.',
      routes: ['Fabricar como Gastrônomo ou Viajante combinando pão (Brezel/Laugenstange) e mel (Honig/Waldhonig)'],
    },
    {
      id: 'bestellzettel-hug', name: 'Bestellzettel · Bäckerei Hug', pt: 'comanda da encomenda da Bäckerei Hug', kind: 'bilhete',
      utility: 'Pista do embrulho solicitado.',
      routes: ['Vitrine de encomendas da Bäckerei Hug'],
    },
    {
      id: 'stempelkarte-hug', name: 'Stempelkarte · Bäckerei Hug', pt: 'cartão-fidelidade da Bäckerei Hug', kind: 'lembranca',
      utility: 'Lembrança da entrega correta.',
      routes: ['Retorno da encomenda da Bäckerei Hug'],
    },
    { id: 'wanderbuch', name: 'Wanderbuch', pt: 'caderno de viagem (carimbos dos mestres)', kind: 'lembranca' },
    { id: 'wanderbuch-stempel-sommer', name: 'Stempel · Frau Sommer', pt: 'carimbo da Frau Sommer no caderno', kind: 'lembranca' },
    { id: 'notiz-lenz', name: 'Notiz von Dr. Lenz', pt: 'anotação do Dr. Lenz: a Brezel medida no Münster', kind: 'lembranca' },
    { id: 'bergkaese', name: 'Bergkäse', pt: 'queijo da montanha', kind: 'comida' },
  ],
}
