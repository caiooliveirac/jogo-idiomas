// Catálogo RPG global (vale em todas as cidades). Proposta pendente do Caio: P-20 a P-24.
import type { ItemDef, RpgCatalog } from '../core/rpg.ts'
import { itensCairo } from './cairo-itens.ts'
import { itensFreiburg } from './freiburg-itens.ts'
import { itensKyoto } from './kyoto-itens.ts'
import { itensStrasbourg } from './strasbourg-itens.ts'
import { itensXian } from './xian-itens.ts'
import { itensDublin } from './dublin-itens.ts'

// Itens ANTIGOS, congelados em 07/12/2026 (zonas). Item novo NÃO entra aqui: vai em
// `src/content/<cidade>-itens.ts`, que só a missão daquela cidade edita. Antes toda missão de cidade
// acrescentava o seu item no fim desta lista e as cidades colidiam na mesma linha. A ordem fica: base, depois cidades.
export const ITENS_BASE: readonly ItemDef[] = Object.freeze([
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
    { id: 'shai', name: 'شاي', pt: 'chá da ahwa do ʿAmm Sayyid', kind: 'comida' },
    { id: 'pain', name: 'Pain de campagne', pt: 'pão rústico da Boulangerie Roux', kind: 'comida' },
    { id: 'cafe-fr', name: 'Café crème', pt: 'café com leite da Boulangerie Roux', kind: 'comida' },
    { id: 'tarte-flambee', name: 'Tarte flambée', pt: 'tarte flambée da winstub da Lucie', kind: 'comida' },
    { id: 'jus-pomme', name: 'Jus de pomme', pt: 'suco de maçã da Lucie', kind: 'comida' },
    { id: 'carte-horloge', name: 'Carte · Horloge astronomique', pt: 'cartão do Relógio Astronômico da catedral, presente do Bastien', kind: 'lembranca' },
    { id: 'dango', name: 'だんご', pt: 'dango (bolinho de arroz no palito)', kind: 'comida' },
    { id: 'paomo', name: '羊肉泡馍', pt: 'paomo de carneiro (pão partido no caldo, de Xi’an)', kind: 'comida' },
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
      id: 'bilhete-trem', name: 'Zugticket', pt: 'bilhete de trem', kind: 'bilhete',
      utility: 'Registro da viagem ferroviária entre todas as cidades (Freiburg, Strasbourg, Kyoto, Cairo e Xi’an): gratuita, instantânea no tempo do jogo e sem bloqueio por nível.',
      routes: ['Embarque gratuito na estação de qualquer cidade', 'Escolha de qualquer destino na estação, sem saldo nem passagem'],
    },
    {
      id: 'carta-weber', name: 'Empfehlungsschreiben von Weber', pt: 'carta de recomendação do Herr Weber', kind: 'bilhete',
      utility: 'Abre diálogo direto, contexto literário e acolhida especial com o livreiro Henri na Maison Kammerzell em Strasbourg.',
      routes: ['Encomenda na Buchhandlung Weber na lateral leste da praça', 'Investigação com Herr Weber após pista da Klara'],
    },
    { id: 'mot-roux', name: 'Mot de Madame Roux', pt: 'bilhete da Madame Roux para o Théo', kind: 'lembranca' },
    { id: 'wanderbuch-dedicace-henri', name: 'Dédicace · Bouquiniste Henri', pt: 'dedicatória do Henri no caderno: primeiro trabalho de aprendiz', kind: 'lembranca' },
    { id: 'wanderbuch-tampon-roux', name: 'Tampon · Boulangerie Roux', pt: 'carimbo da padaria Roux no caderno', kind: 'lembranca' },
    { id: 'partition-ponts', name: 'Partition · Danse des Ponts Couverts', pt: 'partitura do Théo com o verso dos telhados de madeira', kind: 'lembranca' },
    { id: 'baguette-henri', name: 'Baguette bien cuite', pt: 'baguete bem assada que a Madame Roux separa para o Henri', kind: 'comida' },
    { id: 'gravure-cathedrale', name: 'Gravure · Cathédrale', pt: 'gravura antiga da Cathédrale com a sua única flecha', kind: 'lembranca' },
    { id: 'carte-kammerzell', name: 'Carte postale · Maison Kammerzell', pt: 'cartão-postal antigo da Maison Kammerzell e das suas 75 janelas, com o carimbo do Henri', kind: 'lembranca' },
    { id: 'kougelhopf-theo', name: 'Kougelhopf', pt: 'kougelhopf da Madame Roux para o Théo, para o encontro diante do relógio astronômico', kind: 'comida' },
    { id: 'tarte-fournee', name: 'Tarte flambée de la winstub', pt: 'tarte flambée do Mathis, assada no forno a lenha da Madame Roux antes do pão, quando o forno está mais quente', kind: 'comida' },
    {
      id: 'recado-henri', name: 'Billet de Henri', pt: 'recado de Henri', kind: 'lembranca',
      utility: 'Recado literário de Henri que abre a entrega da crônica com Herr Weber em Freiburg.',
      routes: ['Conversa com Henri em Strasbourg, com ou sem pista anterior'],
    },
    {
      id: 'livro-alsacia', name: 'Chronik des Elsass', pt: 'crônica rara da Alsácia', kind: 'lembranca',
      utility: 'Exemplar raro procurado por Herr Weber; conecta a rede de livreiros entre Freiburg e Strasbourg.',
      routes: ['Encomenda de Herr Weber concluída com recado de Henri em Strasbourg', 'Pesquisa literária no eixo Freiburg–Strasbourg'],
    },
    {
      id: 'bestellzettel-hug', name: 'Bestellzettel · Bäckerei Hug', pt: 'comanda da encomenda da Bäckerei Hug', kind: 'bilhete',
      utility: 'Pista do embrulho solicitado.',
      routes: ['Vitrine de encomendas da Bäckerei Hug'],
    },
    {
      id: 'honig', name: 'Schwarzwaldhonig', pt: 'mel da Floresta Negra', kind: 'comida',
      utility: 'Mel regional da barraca da Hanna; serve para fabricar pão temperado com mel.',
      routes: ['Compra na barraca da Hanna na Münsterplatz', 'Compra com desconto após cortesia ou negociação'],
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
      id: 'pao-mel', name: 'Honigbrot', pt: 'pão temperado com mel da Floresta Negra', kind: 'comida',
      utility: 'Receita artesanal que combina pão da padaria com mel da região e gera afinidade no momento da fabricação.',
      routes: ['Fabricar como Gastrônomo ou Viajante combinando pão (Brezel/Laugenstange) e mel (Honig/Waldhonig)'],
    },
    { id: 'wanderbuch', name: 'Wanderbuch', pt: 'caderno de viagem (carimbos dos mestres)', kind: 'lembranca' },
    { id: 'kiesel-rhein', name: 'Rheinkiesel', pt: 'seixo do Reno, presente do Jonas depois da brincadeira dos mosaicos', kind: 'lembranca' },
    { id: 'foto-krokodil', name: 'Foto · Krokodil', pt: 'foto do crocodilo de pedra do canal, presente do Jonas', kind: 'lembranca' },
    { id: 'wanderbuch-stempel-sommer', name: 'Stempel · Frau Sommer', pt: 'carimbo da Frau Sommer no caderno', kind: 'lembranca' },
    { id: 'notiz-lenz', name: 'Notiz von Dr. Lenz', pt: 'anotação do Dr. Lenz: a Brezel medida no Münster', kind: 'lembranca' },
    { id: 'wanderbuch-stempel-hug', name: 'Stempel · Bäckerei Hug', pt: 'carimbo da Frau Hug no caderno', kind: 'lembranca' },
    { id: 'wanderbuch-stempel-vogt', name: 'Widmung · Herr Vogt', pt: 'dedicatória do Opa Vogt no caderno', kind: 'lembranca' },
    { id: 'wanderbuch-stempel-lenz', name: 'Stempel · Stadtarchiv', pt: 'carimbo do Dr. Lenz no caderno', kind: 'lembranca' },
    { id: 'brief-joris', name: 'Brief an Henri', pt: 'carta do Joris para um mestre em Estrasburgo', kind: 'bilhete' },
    { id: 'karte-ana', name: 'Karte von Ana', pt: 'cartão da Ana, a recém-chegada que você recebeu', kind: 'lembranca' },
    { id: 'wanderbuch-stempel-henri', name: 'Tampon · Henri, bouquiniste', pt: 'carimbo do Henri, em Estrasburgo', kind: 'lembranca' },
    { id: 'mein-schiffle', name: 'Mein eigenes Schiffle', pt: 'o seu próprio barquinho, feito na oficina da Sommer', kind: 'lembranca' },
    { id: 'kaffee', name: 'Kaffee vom Fahrrad', pt: 'café da bicicleta do Nico', kind: 'comida' },
    { id: 'birne', name: 'Birne', pt: 'pera', kind: 'comida' },
    { id: 'karte-haruto', name: 'Meishi · Haruto', pt: 'cartão de visita do Haruto, carpinteiro de Kyoto', kind: 'bilhete' },
    {
      id: 'apfel', name: 'Apfel', pt: 'maçã', kind: 'comida',
      utility: 'Fruta fresca da feira da Münsterplatz.',
      routes: ['Compra na barraca da Hanna na Münsterplatz', 'Presente na feira da Münsterplatz'],
    },
    { id: 'bergkaese', name: 'Bergkäse', pt: 'queijo da montanha', kind: 'comida' },
    { id: 'medalha-barco-salvo', name: 'Medaille · Das gerettete Boot', pt: 'medalha: o barquinho salvo do Bächle', kind: 'lembranca' },
    { id: 'medalha-stammkunde', name: 'Medaille · Stammkunde', pt: 'medalha: freguês da Bäckerei Hug ("Wie immer?")', kind: 'lembranca' },
    { id: 'medalha-boato', name: 'Medaille · Gerücht entkräftet', pt: 'medalha: o boato do pão desfeito com as medidas do Münster', kind: 'lembranca' },
    { id: 'medalha-stammtisch', name: 'Medaille · Ein Platz am Stammtisch', pt: 'medalha: um lugar na mesa dos habituais da Weinstube', kind: 'lembranca' },
    { id: 'medalha-opa-trick', name: 'Medaille · Opas Trick', pt: 'medalha: a Mia venceu a corrida com o truque do Opa Vogt', kind: 'lembranca' },
    { id: 'medalha-eigenes-boot', name: 'Medaille · Mein eigenes Boot', pt: 'medalha: o seu próprio barco, feito em três dias', kind: 'lembranca' },
    { id: 'medalha-gastgeber', name: 'Medaille · Gastgeber', pt: 'medalha: de turista a anfitrião: você contou a lenda do Bächle', kind: 'lembranca' },
    { id: 'medalha-du', name: 'Medaille · Das Du', pt: 'medalha: a Frau Hug ofereceu o "du"', kind: 'lembranca' },
    { id: 'medalha-rhein', name: 'Medaille · Über den Rhein', pt: 'medalha: a carta do Joris entregue do outro lado do Reno', kind: 'lembranca' },
    { id: 'elo-de-bronze', name: 'Pokal · Bronze (Deutsch)', pt: 'troféu do elo Bronze em alemão', kind: 'lembranca' },
    { id: 'elo-de-prata', name: 'Pokal · Prata (Deutsch)', pt: 'troféu do elo Prata em alemão', kind: 'lembranca' },
    { id: 'elo-de-ouro', name: 'Pokal · Ouro (Deutsch)', pt: 'troféu do elo Ouro em alemão', kind: 'lembranca' },
    { id: 'elo-de-platina', name: 'Pokal · Platina (Deutsch)', pt: 'troféu do elo Platina em alemão', kind: 'lembranca' },
    { id: 'elo-de-diamante', name: 'Pokal · Diamante (Deutsch)', pt: 'troféu do elo Diamante em alemão', kind: 'lembranca' },
    { id: 'elo-de-mestre', name: 'Pokal · Mestre (Deutsch)', pt: 'troféu do elo Mestre em alemão', kind: 'lembranca' },
    { id: 'elo-de-grao-mestre', name: 'Pokal · Grão-Mestre (Deutsch)', pt: 'troféu do elo Grão-Mestre em alemão', kind: 'lembranca' },
    { id: 'elo-de-desafiante', name: 'Pokal · Desafiante (Deutsch)', pt: 'troféu do elo Desafiante em alemão', kind: 'lembranca' },
    { id: 'elo-fr-bronze', name: 'Pokal · Bronze (français)', pt: 'troféu do elo Bronze em francês', kind: 'lembranca' },
    { id: 'elo-fr-prata', name: 'Pokal · Prata (français)', pt: 'troféu do elo Prata em francês', kind: 'lembranca' },
    { id: 'elo-fr-ouro', name: 'Pokal · Ouro (français)', pt: 'troféu do elo Ouro em francês', kind: 'lembranca' },
    { id: 'elo-fr-platina', name: 'Pokal · Platina (français)', pt: 'troféu do elo Platina em francês', kind: 'lembranca' },
    { id: 'elo-fr-diamante', name: 'Pokal · Diamante (français)', pt: 'troféu do elo Diamante em francês', kind: 'lembranca' },
    { id: 'elo-fr-mestre', name: 'Pokal · Mestre (français)', pt: 'troféu do elo Mestre em francês', kind: 'lembranca' },
    { id: 'elo-fr-grao-mestre', name: 'Pokal · Grão-Mestre (français)', pt: 'troféu do elo Grão-Mestre em francês', kind: 'lembranca' },
    { id: 'elo-fr-desafiante', name: 'Pokal · Desafiante (français)', pt: 'troféu do elo Desafiante em francês', kind: 'lembranca' },
    { id: 'medalha-stempelkarte', name: 'Medaille · Volle Karte', pt: 'medalha: o cartão de carimbos da padaria cheio', kind: 'lembranca' },
    { id: 'medalha-gemerkt', name: 'Medaille · Gut zugehört', pt: 'medalha: você lembrou do que um morador gosta', kind: 'lembranca' },
    {
      id: 'stempelkarte-hug', name: 'Stempelkarte · Bäckerei Hug', pt: 'cartão-fidelidade da Bäckerei Hug', kind: 'lembranca',
      utility: 'Lembrança da entrega correta.',
      routes: ['Retorno da encomenda da Bäckerei Hug'],
    },
    {
      id: 'mapa-praca', name: 'Platzkarte Münsterplatz', pt: 'mapa comentado da Münsterplatz', kind: 'ferramenta',
      utility: 'Reúne placas históricas do Kaufhaus e rotas diretas para Kornhaus, Werkstatt e Buchhandlung Weber.',
      routes: ['Leitura da placa histórica com Klara no Historisches Kaufhaus', 'Orientação cultural na Münsterplatz'],
    },
    { id: 'roteiro-camille', name: 'Plan de Camille', pt: 'roteiro anotado de Strasbourg da Camille', kind: 'ferramenta' },
])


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
  items: [...ITENS_BASE, ...itensFreiburg, ...itensStrasbourg, ...itensKyoto, ...itensXian, ...itensCairo, ...itensDublin],
  // Medalhas de surpresa (vault specs/elos-e-conquistas.md): nunca anunciadas antes; a condição é o que o herói fez.
  medalhas: [
    { id: 'barco-salvo', nome: 'Das gerettete Boot', pt: 'o barquinho salvo do Bächle', quando: 'devolvido' },
    { id: 'stammkunde', nome: 'Stammkunde', pt: 'freguês da Bäckerei Hug ("Wie immer?")', quando: 'hug:stammkunde' },
    { id: 'boato', nome: 'Gerücht entkräftet', pt: 'o boato do pão desfeito com as medidas do Münster', quando: 'pao:gemessen' },
    { id: 'stammtisch', nome: 'Ein Platz am Stammtisch', pt: 'um lugar na mesa dos habituais da Weinstube', quando: 'stammtisch:dabei' },
    { id: 'opa-trick', nome: 'Opas Trick', pt: 'a Mia venceu a corrida com o truque do Opa Vogt', quando: ['rennen:mia', 'vogt:hilft'] },
    { id: 'eigenes-boot', nome: 'Mein eigenes Boot', pt: 'o seu próprio barco, feito em três dias', quando: 'boot:fertig' },
    { id: 'gastgeber', nome: 'Gastgeber', pt: 'de turista a anfitrião: você contou a lenda do Bächle', quando: 'temporada:anfitriao' },
    { id: 'du', nome: 'Das Du', pt: 'a Frau Hug ofereceu o "du"', quando: 'hug:du' },
    { id: 'stempelkarte', nome: 'Volle Karte', pt: 'o cartão de carimbos da padaria cheio', quando: 'hug:karte-voll' },
    { id: 'gemerkt', nome: 'Gut zugehört', pt: 'você lembrou do que um morador gosta', quando: 'sommer:kaffee' },
    { id: 'rhein', nome: 'Über den Rhein', pt: 'a carta do Joris entregue do outro lado do Reno', quando: 'pista:henri' },
  ],
}
