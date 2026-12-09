// Sequência temática das 10 unidades de Le français pour tous (CLE International).
// O índice público de recursos confirma os temas; a divisão A1/A2 (unidades 1–5 / 6–10), objetivos,
// exemplos e construções são nossa adaptação, não inventário oficial do DELF. O índice nomeia a Unité 10
// "raconter à l’imparfait"; pôr o passé composé (contar-passado) nela também é escolha nossa.
import type { CurriculoIdioma, RefExame } from '../../core/curriculo.ts'
import type { Skill } from '../../core/pedagogia.ts'
import { item, montar, type Licao } from './_montar.ts'

const oral = 'Compréhension de l’oral'
const leitura = 'Compréhension des écrits'
const escrita = 'Production écrite'
const fala = 'Production orale'
const delf = (secao: string, interpretacao = true): RefExame => ({ exame: 'DELF', nivel: 'A1', secao, interpretacao })
const exameCan = (hs: Skill[]) => [
  ...hs.includes('escuta') ? [delf(oral)] : [],
  ...hs.includes('fala') ? [delf(fala)] : [],
  ...hs.includes('leitura') ? [delf(leitura)] : [],
  ...hs.includes('escrita') ? [delf(escrita)] : [],
]
const a1: Licao[] = [
  { secao: 'Unité 1', can: [
    ['cumprimentar', 'fe', 'Cumprimentar e despedir-se', ['bonjour', 'au revoir', 'à bientôt', 'bonne journée', 'salut', 'salut mon ami'], undefined, true],
    ['apresentar-se', 'fe', 'Dizer nome e origem', ['je suis Henri', 'je suis Théo', "moi, c’est Théo", "je m’appelle", 'je viens de', 'je suis brésilien'], undefined, true],
    ['falar-do-trabalho', 'fe', 'Dizer a profissão e o que faz', ['je vends des livres', 'je suis musicien', 'je suis charpentier', 'mon travail', 'mon métier']],
    ['nacionalidade', 'fe', 'Dizer a nacionalidade e língua', ['je suis brésilien', 'je suis brésilienne', 'je parle français', 'je parle un peu français']],
  ], gram: [['etre', 'Être no presente para identificar-se', ['je suis', 'nous sommes']], ['venir-de', 'Origem com venir de', ['je viens de', 'il vient de', "vient d’où"]]] },
  { secao: 'Unité 2', can: [
    ['rotina', 'fe', 'Falar dos hábitos diários', ['chaque matin', 'chaque soir', 'je me lève']],
    ['lazer', 'fe', 'Falar de atividades de lazer', ['je joue de l’accordéon', 'je joue de la musique', 'je fais du sport']],
    ['marcar-encontro', 'fe', 'Combinar dia e horário', ['samedi matin', 'samedi, devant', 'quand est-ce que', 'à quelle heure'], undefined, true],
    ['horas', 'fe', 'Perguntar as horas', ['quelle heure est-il', 'il est huit heures']],
  ], gram: [['presente-reflexivo', 'Presente de verbos pronominais', ['je me lève', 'je me couche']]] },
  { secao: 'Unité 3', can: [
    ['descrever', 'fe', 'Descrever pessoas e objetos', ['un vieux livre', 'une vieille maison', 'très beau', 'magnifique']],
    ['localizar', 'fe', 'Localizar pessoas ou objetos', ['où est', 'où sont', 'près de la cathédrale', 'devant la cathédrale'], undefined, true],
    ['moradia', 'fe', 'Descrever a moradia', ['mon appartement', 'la salle de bains', 'une chambre']],
    ['posse', 'fe', 'Dizer a quem pertence algo', ["c’est à moi", 'ce livre est à vous', 'ton cahier']],
  ], gram: [['il-y-a', 'Existência com il y a', ['il y a', "il n’y a pas"]], ['adjetivos', 'Acordo do adjetivo com o substantivo', ['une vieille maison', 'un vieux livre', 'une musique joyeuse']]] },
  { secao: 'Unité 4', can: [
    ['pedir-comida', 'fe', 'Comprar alimentos com cortesia', ["s'il vous plaît", 'je voudrais un croissant', 'un croissant, merci'], undefined, true],
    ['preco', 'fe', 'Perguntar e entender o preço', ['combien ça coûte', 'un euro vingt', 'ça fait combien', 'ce n’est pas juste', 'ce n’est pas bon', 'ce n’est pas ça'], undefined, true],
    ['comprar-alimentos', 'fe', 'Nomear alimentos e bebidas', ['des croissants', 'un café', 'une pomme', 'un verre d’eau']],
  ], gram: [['quantidade', 'Quantidade com de e unidades', ['un kilo de pommes', 'une bouteille d’eau']]] },
  { secao: 'Unité 5', can: [
    ['escolher-prato', 'fe', 'Escolher um prato e pedir o cardápio', ['le plat du jour', 'la carte, s’il vous plaît', 'je prends la soupe']],
    ['preferencias', 'fe', 'Expressar gostos e preferências', ['je préfère', "j’adore", 'vous aimez', 'tu aimes', "j’aime les livres", 'je choisis une valse', 'tu penches plutôt pour']],
    ['perguntar', 'fe', 'Pedir esclarecimento com perguntas simples', ["qu’est-ce que", 'vous vendez quoi', 'vous connaissez', 'qui joue']],
  ], gram: [['interrogacao', 'Pergunta com est-ce que', ['est-ce que vous', 'quand est-ce que', "qu’est-ce que"]], ['querer', 'Fazer pedidos com vouloir', ['je voudrais', 'je veux', 'tu veux']]] },
]
const a2: Licao[] = [
  { secao: 'Unité 6', can: [
    ['saude', 'fe', 'Descrever sintomas', ["j’ai mal à la tête", 'je suis malade']],
    ['orientacao-medica', 'fe', 'Entender orientações de consulta', ['prenez ce médicament', 'reposez-vous']],
  ], gram: [['imperativo', 'Entender instruções no imperativo', ['regarde ce livre', 'regarde bien ce livre', 'lis encore', 'répète la valse', 'reviens demain']], ['comparacao', 'Comparar com plus ou moins', ['plus grand que', 'moins cher que', 'de mieux en mieux']]] },
  { secao: 'Unité 7', can: [
    ['procurar-trabalho', 'fe', 'Pedir oportunidade de trabalho ou aprendizagem', ['je cherche du travail', 'je veux apprendre', 'apprendre votre métier']],
    ['ambiente-trabalho', 'fe', 'Falar dos espaços e objetos do trabalho', ['mon bureau', 'mes collègues', 'premier travail']],
  ] },
  { secao: 'Unité 8', can: [
    ['familia', 'fe', 'Falar da família', ['mon frère', 'ma sœur', 'mes parents']],
    ['relacoes', 'fe', 'Falar de relações e amizades', ['mon ami', 'mon amie', 'une amie']],
    ['aparencia', 'fe', 'Descrever a aparência', ['les cheveux noirs', 'les yeux bleus']],
    ['animais', 'fe', 'Falar de animais domésticos', ['mon chien', 'un chat noir']],
  ] },
  { secao: 'Unité 9', can: [
    ['musica', 'fel', 'Identificar e escolher música', ['une valse calme', 'une musique joyeuse', 'livre de musique', 'avec la musique']],
    ['opiniao', 'fe', 'Dar uma opinião sobre uma obra', ["c’est super", "c’est très beau", "c’est vraiment beau", 'ton toit est magnifique']],
    ['justificar-opiniao', 'fe', 'Justificar uma opinião cultural', ['parce que la mélodie', 'je trouve que ce film']],
    ['cinema-artes', 'fe', 'Falar de cinema e arte', ['un film comique', 'une exposition de peinture']],
  ] },
  { secao: 'Unité 10', can: [
    ['transporte', 'fe', 'Dizer como se desloca', ['en train', 'en autobus', 'à pied'], undefined, true],
    ['viagem', 'fe', 'Preparar uma viagem', ['un billet de train', 'je pars pour', 'réserver une chambre'], undefined, true],
    ['tempo', 'fe', 'Comentar o tempo atmosférico', ['il fait beau', 'il pleut', 'il fait froid']],
    ['contar-passado', 'fe', 'Contar um acontecimento anterior', ['elle a dansé', 'elle a même dansé', 'elle est venue', 'Madame Roux est venue', 'il a joué', 'il a aimé', 'Théo a lu']],
  ], gram: [['imparfait', 'Descrever circunstâncias no imparfait', ["c’était une valse", "c’était une musique", 'il faisait froid']]] },
]
const jogo = (secao: string) => [{ fonte: 'jogo-strasbourg', secao }]
const refA1 = [
  { fonte: 'referentiel-a1', secao: 'Niveau A1', nota: 'referência de nível; só o sumário foi consultado' },
  { fonte: 'inventaire-cecr', secao: 'Annexe E · A1 (p. 56)', nota: 'cruzamento por nível, adaptação nossa' },
]
const prova = (slug: string, titulo: string, habilidade: Skill, secao: string, ordem: number) => item('fr', 'hab', slug, {
  titulo, nivel: 'A1', ordem, habilidades: [habilidade], fontes: [{ fonte: 'delf-a1', secao: '2.4.1 · ' + secao }],
  exames: [delf(secao, false)], foraDoChat: true,
})

/** #555: objetos à vista na conversa livre de Strasbourg (src/content/conversa/strasbourg.ts), amarrados ao currículo.
 *  [slug do id lex, formas, pt, ordem, seção]. O slug troca espaço por hífen (fr.lex.tarte-flambée); a seção não tem
 *  dígito, para os 12 caírem numa lição só (fr.licao.jogo-strasbourg-00) sem tocar as 10 unidades editoriais nem os
 *  percursos locais 1–3. Para café/croissant as formas levam marcador francês (un/le/des), para "quero um café" em
 *  português não gerar evidência falsa. #563: plural natural ("deux pains", "les croissants", "trois croissants", "deux cafés",
 *  "tartes flambées") também gera evidência; "croissants"/"cafés" soltos seguem sem marcador (o português usa igual). */
const lexStrasbourg: [string, string[], string, number, string][] = [
  ['croissant', ['un croissant', 'le croissant', 'des croissants', 'deux croissants', 'les croissants', 'trois croissants'], 'croissant', 1, 'conversa livre · balcão da Madame Roux'],
  ['pain', ['pain', 'un pain', 'le pain', 'du pain', 'des pains', 'pains'], 'pão', 2, 'conversa livre · balcão da Madame Roux'],
  ['café', ['un café', 'le café', 'café crème', 'des cafés', 'deux cafés', 'les cafés'], 'café', 3, 'conversa livre · balcão da Madame Roux'],
  ['four', ['four', 'le four', 'four à bois', 'four à pain', 'fours'], 'forno', 4, 'conversa livre · balcão da Madame Roux'],
  ['tarte-flambée', ['tarte flambée', 'une tarte flambée', 'la tarte flambée', 'des tartes flambées', 'tartes flambées'], 'tarte flambée (massa fina com creme e cebola, da Alsácia)', 5, 'conversa livre · winstub da Lucie'],
  ['jus-de-pomme', ['jus de pomme', 'un jus de pomme', 'le jus de pomme', 'jus de pommes'], 'suco de maçã', 6, 'conversa livre · winstub da Lucie'],
  ['dîner', ['dîner', 'le dîner', 'au dîner', 'ce soir au dîner'], 'jantar', 7, 'conversa livre · winstub da Lucie'],
  ['table', ['table', 'la table', 'une table', 'à table', 'tables'], 'mesa', 8, 'conversa livre · winstub da Lucie'],
  ['horloge', ['horloge', 'l’horloge', 'une horloge', 'horloges'], 'relógio (de torre)', 9, 'conversa livre · diante da Cathédrale com Bastien'],
  ['tram', ['tram', 'le tram', 'en tram', 'des trams', 'trams'], 'bonde', 10, 'conversa livre · diante da Cathédrale com Bastien'],
  ['cathédrale', ['cathédrale', 'la cathédrale', 'une cathédrale', 'cathédrales'], 'catedral', 11, 'conversa livre · diante da Cathédrale com Bastien'],
  ['apôtres', ['apôtres', 'les apôtres', 'apôtre', 'les douze apôtres'], 'apóstolos', 12, 'conversa livre · diante da Cathédrale com Bastien'],
  ['pharmacie', ['pharmacie', 'la pharmacie', 'une pharmacie', 'pharmacie de garde', 'pharmacies'], 'farmácia', 13, 'conversa livre · pharmacie da Odile'],
  ['médicament', ['médicament', 'le médicament', 'un médicament', 'ce médicament', 'médicaments', 'des médicaments'], 'medicamento', 14, 'conversa livre · pharmacie da Odile'],
  ['croix-verte', ['croix verte', 'la croix verte', 'une croix verte', 'croix vertes'], 'cruz verde (sinal das farmácias francesas)', 15, 'conversa livre · pharmacie da Odile'],
  ['eau', ['eau', 'l’eau', 'de l’eau', 'un verre d’eau'], 'água', 16, 'conversa livre · pharmacie da Odile'],
  ['pomme', ['pomme', 'la pomme', 'une pomme', 'pommes', 'les pommes', 'des pommes', 'de pommes'], 'maçã', 17, 'conversa livre · banca da Colette'],
  ['kilo', ['un kilo', 'le kilo', 'deux kilos', 'des kilos', 'un kilo de pommes'], 'quilo', 18, 'conversa livre · banca da Colette'],
  ['marché', ['le marché', 'un marché', 'au marché', 'du marché', 'marché de Noël', 'le marché de Noël', 'les marchés', 'des marchés', 'aux marchés'], 'mercado', 19, 'conversa livre · banca da Colette'],
  ['fruits', ['fruits', 'les fruits', 'des fruits', 'un fruit', 'le fruit', 'fruit'], 'frutas', 20, 'conversa livre · banca da Colette'],
  ['université', ['université', 'l’université', 'une université', 'à l’université', 'universités'], 'universidade', 21, 'conversa livre · Quai de l’Ill com Étienne'],
  ['quai', ['quai', 'le quai', 'un quai', 'sur le quai', 'près du quai', 'les quais', 'des quais', 'aux quais'], 'cais', 22, 'conversa livre · Quai de l’Ill com Étienne'],
  ['rivière', ['rivière', 'la rivière', 'une rivière', 'près de la rivière', 'rivières'], 'rio', 23, 'conversa livre · Quai de l’Ill com Étienne'],
  ['histoire', ['histoire', 'l’histoire', 'une histoire', 'histoires'], 'história', 24, 'conversa livre · Quai de l’Ill com Étienne'],
]

export const curriculoFr: CurriculoIdioma = {
  lang: 'fr', versao: 'fr-2026.12.4', cidade: 'strasbourg',
  fontes: [
    { id: 'francais-pour-tous', obra: 'Le français pour tous / French for everyone (A1–A2)', edicao: 'Livro de aluno, ISBN 9782090395044, 2024 (catálogo bibliográfico); número de edição e sumário impresso não confirmados; sequência pelo índice público de recursos', editora: 'CLE International', ano: 2024, url: 'https://le-francais-pour-tous.cle-international.com/9782090395044/assets/list', papel: 'sequência temática das 10 unidades' },
    { id: 'referentiel-a1', obra: 'Niveau A1 pour le français (Beacco e Porquier)', edicao: '2007, ISBN impresso 978-2-278-05642-5 (o dígito verificador não confere; ISBN-10 2-278-05642-5), conforme a página de créditos do sumário público e a bibliografia do Conselho da Europa; só o sumário (cap. 3 Fonctions, cap. 6 Notions spécifiques) foi consultado, não o conteúdo', editora: 'Didier', ano: 2007, url: 'https://www.coe.int/fr/web/common-european-framework-reference-languages/reference-level-descriptions-rlds-developed-so-far', papel: 'referência de nível A1, não lista de exame' },
    { id: 'inventaire-cecr', obra: 'Inventaire linguistique des contenus clés des niveaux du CECRL', edicao: 'PDF oficial, ano e número de edição não confirmados', editora: 'Disponibilizado por France Éducation international', url: 'https://www.france-education-international.fr/document/cecrl', papel: 'conferência de funções e temas A1 (annexe E, p. 56; compras, p. 22)' },
    { id: 'delf-a1', obra: 'Manuel du candidat DELF A1', edicao: 'Versão de julho de 2026 (Sèvres; versões tout public, scolaire e junior), a que o link entrega em 07/12/2026; §2.4.1, p. 6', editora: 'France Éducation international', ano: 2026, url: 'https://france-education-international.fr/document/manuel-candidat-delf-a1', papel: 'quatro provas oficiais (3 coletivas + produção oral individual)' },
    { id: 'jogo-strasbourg', obra: 'Strasbourg · cenas do jogo', edicao: 'fr-2026.12.4', editora: 'jogo-idiomas', papel: 'objetivos locais, leitura de mensagens e léxico da conversa livre' },
  ],
  itens: [
    ...montar({ lang: 'fr', fonte: 'francais-pour-tous', nivel: 'A1', base: 0, rotuloCan: i => `objetivo ${i} (nosso)`, exameCan, exameGram: [delf(fala)] }, a1)
      .map(i => ({ ...i, fontes: [...i.fontes, ...refA1] })),
    ...montar({ lang: 'fr', fonte: 'francais-pour-tous', nivel: 'A2', base: 500, rotuloCan: i => `objetivo ${i} (nosso)` }, a2),
    item('fr', 'pron', 'nasais', { titulo: 'Distinguir vogais nasais e orais (on, an, in)', nivel: 'A1', ordem: 180, habilidades: ['escuta', 'fala'], fontes: [{ fonte: 'francais-pour-tous', secao: 'Unité 1', nota: 'prática nossa sobre cumprimentos; o índice de recursos não lista fonética nesta unidade' }], foraDoChat: true }),
    item('fr', 'pron', 'liaison', { titulo: 'Praticar liaison em vous avez e les amis', nivel: 'A1', ordem: 181, habilidades: ['escuta', 'fala'], fontes: [{ fonte: 'francais-pour-tous', secao: 'Unité 1', nota: 'prática nossa; o índice de recursos não lista fonética nesta unidade' }], foraDoChat: true }),
    item('fr', 'pron', 'u-ou', { titulo: 'Distinguir /y/ e /u/ em tu e tout', nivel: 'A1', ordem: 182, habilidades: ['escuta', 'fala'], fontes: [{ fonte: 'francais-pour-tous', secao: 'Unité 1', nota: 'prática nossa; o índice de recursos não lista fonética nesta unidade' }], foraDoChat: true }),
    item('fr', 'can', 'dedicar', { titulo: 'Indicar o destinatário de uma dedicatória', nivel: 'A1', ordem: 1100, habilidades: ['fala', 'leitura'], fontes: jogo('Percurso local 1 · dedicatória'), formas: ['pour Madame Roux', 'pour Lena', 'pour les voyageurs', 'pour tous les voyageurs', 'une dédicace pour vous'], exames: [delf(fala)] }),
    item('fr', 'can', 'levar-mensagem', { titulo: 'Entregar carta ou bilhete a alguém', nivel: 'A1', ordem: 1101, habilidades: ['fala', 'leitura'], fontes: jogo('Percurso local 1 · dedicatória'), formas: ['une lettre de Joris', 'un mot de Madame Roux', 'je porte le mot', 'ce mot pour toi'], exames: [delf(fala)] }),
    item('fr', 'can', 'agradecer', { titulo: 'Agradecer e elogiar uma ação', nivel: 'A1', ordem: 1102, habilidades: ['fala'], fontes: jogo('Percurso local 1 · dedicatória'), formas: ['merci pour la valse', 'merci pour la musique', 'merci beaucoup', 'bravo Théo', 'merci Théo', 'merci pour cette chanson'], exames: [delf(fala)] }),
    item('fr', 'can', 'surpresa', { titulo: 'Propor ou comentar uma surpresa', nivel: 'A2', ordem: 1200, habilidades: ['fala', 'escuta'], fontes: jogo('Percurso local 2 · bis'), formas: ['surprends-moi', 'je veux une surprise', 'une surprise pour toi', 'faites-lui une surprise', 'une surprise de Madame Roux', 'c’était une surprise', 'faire une surprise'] }),
    item('fr', 'can', 'repetir-musica', { titulo: 'Pedir repetição ou mudança de música', nivel: 'A2', ordem: 1201, habilidades: ['fala', 'escuta'], fontes: jogo('Percurso local 2 · bis'), formas: ['répète la valse', 'répète la musique', 'rejoue la mélodie', 'change pour un air', 'encore la valse', 'reprends la valse', 'reprends la musique', 'rejoue la même ambiance'] }),
    item('fr', 'can', 'anunciar-bis', { titulo: 'Anunciar uma apresentação futura e seu destinatário', nivel: 'A1', ordem: 1202, habilidades: ['fala', 'escuta'], fontes: jogo('Percurso local 2 · bis'), formas: ['demain, un bis', 'demain, je joue un bis', 'demain, il joue un bis', 'demain soir il joue un bis', 'demain soir je joue un bis'] }),
    item('fr', 'can', 'classificar-livro', { titulo: 'Ler o título e indicar a estante adequada', nivel: 'A1', ordem: 1300, habilidades: ['leitura', 'fala'], fontes: jogo('Percurso local 3 · banca'), formas: ['valses d’Alsace', 'avec les livres de musique', 'avec la musique'], exames: [delf(leitura)] }),
    item('fr', 'hab', 'escuta-sem-legenda', { titulo: 'Compreender anúncio e diálogo reais sem legenda', nivel: 'A1', ordem: 5000, habilidades: ['escuta'], fontes: [{ fonte: 'delf-a1', secao: '2.4.1 · ' + oral }], exames: [delf(oral)], foraDoChat: true, viagem: true }),
    item('fr', 'hab', 'ler-placas', { titulo: 'Ler placas e avisos reais na cidade', nivel: 'A1', ordem: 5001, habilidades: ['leitura'], fontes: [{ fonte: 'delf-a1', secao: '2.4.1 · ' + leitura }], exames: [delf(leitura)], foraDoChat: true, viagem: true }),
    prova('delf-oral', 'Treinar compreensão oral no formato DELF A1', 'escuta', oral, 5002),
    prova('delf-leitura', 'Treinar compreensão escrita no formato DELF A1', 'leitura', leitura, 5003),
    prova('delf-escrita', 'Treinar formulário e mensagem no formato DELF A1', 'escrita', escrita, 5004),
    prova('delf-fala', 'Treinar entrevista e interação oral no formato DELF A1', 'fala', fala, 5005),
    item('fr', 'hab', 'simulado-delf', { titulo: 'Realizar simulado DELF A1 cronometrado nas quatro modalidades', nivel: 'A1', ordem: 5006, habilidades: ['escuta', 'leitura', 'escrita', 'fala'], fontes: [{ fonte: 'delf-a1', secao: '2.4.1' }], exames: [delf(oral), delf(leitura), delf(escrita), delf(fala)], foraDoChat: true }),
    ...lexStrasbourg.map(([lema, formas, pt, n, secao]) => item('fr', 'lex', lema, { titulo: pt, nivel: 'A1', ordem: 6000 + n, habilidades: ['vocabulario'], fontes: [{ fonte: 'jogo-strasbourg', secao }], formas, pt })),
  ],
}
