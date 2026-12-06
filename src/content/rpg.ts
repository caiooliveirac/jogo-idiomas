// Catálogo RPG global (vale em todas as cidades). Proposta pendente do Caio: P-20 a P-24.
import type { RpgCatalog } from '../core/rpg.ts'

export const rpg: RpgCatalog = {
  jobs: [
    { id: 'viajante', name: 'Reisende', pt: 'Viajante', resumo: 'Traça rotas regionais, descobre pistas de trem e entalha lembranças na oficina.' },
    { id: 'gastronomo', name: 'Gastronom', pt: 'Gastrônomo', resumo: 'Investiga ingredientes locais, registra receitas no diário e monta lanches artesanais.' },
    { id: 'mercador', name: 'Händler', pt: 'Mercador', resumo: 'Avalia o preço justo na feira e pechincha descontos reais nas bancas.' },
    { id: 'investigador', name: 'Ermittler', pt: 'Investigador', resumo: 'Cruza versões entre moradores e aponta contradições para abrir pistas.' },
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
    { id: 'brezel', name: 'Brezel', pt: 'pretzel', kind: 'comida', utility: 'Lanche clássico da Bäckerei Hug na Münsterplatz.' },
    { id: 'laugenstange', name: 'Laugenstange', pt: 'palito de pretzel', kind: 'comida', utility: 'Alternativa salgada recém-saída do forno da Frau Hug.' },
    { id: 'nusszopf', name: 'Nusszopf', pt: 'trança de nozes', kind: 'comida', utility: 'Doce artesanal escolhido quando as Brezeln acabam.' },
    { id: 'tuete', name: 'Papiertüte', pt: 'saquinho de papel', kind: 'ferramenta', utility: 'Carrega pães frescos sem amassar durante o passeio.' },
    { id: 'schiffle', name: 'Opas Schiffle', pt: 'o barquinho do avô da Lena', kind: 'lembranca', utility: 'Barquinho de madeira para corridas no Bächle e memória da amizade com a Lena.' },
    { id: 'lenda-baechle', name: 'Die Bächle-Legende', pt: 'a lenda do Bächle', kind: 'lembranca', utility: 'Registro cultural da lenda local de Freiburg.' },
    { id: 'apfel-markt', name: 'Schwarzwald-Äpfel', pt: 'maçãs da Floresta Negra', kind: 'comida', utility: 'Frutas frescas da barraca da Klara na Münstermarkt.' },
    { id: 'holz-stempel', name: 'Holzstempel', pt: 'carimbo de madeira do Opa', kind: 'ferramenta', utility: 'Peça artesanal feita na oficina do Opa atrás do Münster.' },
    { id: 'notiz-lukas', name: 'Stadtchronik-Notiz', pt: 'anotação histórica do Lukas', kind: 'lembranca', utility: 'Resumo das lendas do Kaufhaus e do Bächle.' },
    { id: 'brief-weber', name: 'Brief für Monsieur Henri', pt: 'carta do Herr Weber para Strasbourg', kind: 'bilhete', utility: 'Pista narrativa que liga o Kornhaus de Freiburg à livraria de Monsieur Henri em Strasbourg.' },
    { id: 'lanche-artesanal', name: 'Markt-Proviant', pt: 'lanche artesanal da praça', kind: 'comida', utility: 'Montado com técnica de Gastrônomo usando ingredientes locais.' },
    { id: 'talisma-madeira', name: 'Holz-Talisman', pt: 'talismã de madeira', kind: 'lembranca', utility: 'Entalhado na oficina para abrir conversas sobre artesanato em outras cidades.' },
    { id: 'recibo-anotado', name: 'Frachtschein-Notiz', pt: 'recibo anotado', kind: 'ferramenta', utility: 'Comprova a contradição de entrega rumo à Maison Kammerzell em Strasbourg.' },
    { id: 'croissant', name: 'Croissant', pt: 'croissant', kind: 'comida', utility: 'Folhado fresco da banca da Madame Roux em Strasbourg.' },
    { id: 'livre-alsace', name: 'Cahier d’Alsace', pt: 'caderno alsaciano do Monsieur Henri', kind: 'lembranca', utility: 'Edição rara encontrada em Strasbourg em resposta à pista do Herr Weber.' },
    { id: 'carte-camille', name: 'Carte gravée', pt: 'cartão gravado da Camille', kind: 'lembranca', utility: 'Gravura da Place de la Cathédrale negociada no ateliê.' },
    { id: 'plan-theo', name: 'Plan de la Cathédrale', pt: 'mapa comentado do Théo', kind: 'ferramenta', utility: 'Guia rápido da catedral, do rio l’Ill e do trem de volta a Freiburg.' },
    { id: 'bilhete-trem', name: 'Zugticket', pt: 'bilhete de trem', kind: 'bilhete', utility: 'Permite cruzar a fronteira de trem entre Freiburg e Strasbourg.' },
  ],
}
