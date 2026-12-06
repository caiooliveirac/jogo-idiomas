// Catálogo RPG global (vale em todas as cidades). Proposta pendente do Caio: P-20 a P-24.
import type { RpgCatalog } from '../core/rpg.ts'

export const rpg: RpgCatalog = {
  jobs: [
    { id: 'viajante', name: 'Reisende', pt: 'Viajante' },
    { id: 'gastronomo', name: 'Gastronom', pt: 'Gastrônomo' },
    { id: 'mercador', name: 'Händler', pt: 'Mercador' },
    { id: 'investigador', name: 'Ermittler', pt: 'Investigador' },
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
    { id: 'brezel', name: 'Brezel', pt: 'pretzel', kind: 'comida' },
    { id: 'laugenstange', name: 'Laugenstange', pt: 'palito de pretzel', kind: 'comida' },
    { id: 'nusszopf', name: 'Nusszopf', pt: 'trança de nozes', kind: 'comida' },
    { id: 'tuete', name: 'Papiertüte', pt: 'saquinho de papel', kind: 'ferramenta' },
    { id: 'schiffle', name: 'Opas Schiffle', pt: 'o barquinho do avô da Lena', kind: 'lembranca' },
    { id: 'lenda-baechle', name: 'Die Bächle-Legende', pt: 'a lenda do Bächle', kind: 'lembranca' },
    { id: 'croissant', name: 'Croissant', pt: 'croissant', kind: 'comida' },
    { id: 'cancao-alsacia', name: 'Chanson d’Alsace', pt: 'canção alsaciana do Théo', kind: 'lembranca' },
    { id: 'dedicatoria-ill', name: 'Dédicace de l’Ill', pt: 'cartão de dedicatória do bis do Théo', kind: 'lembranca' },
    { id: 'bilhete-trem', name: 'Zugticket', pt: 'bilhete de trem', kind: 'bilhete' },
    { id: 'carta-weber', name: 'Empfehlungsschreiben von Weber', pt: 'carta de recomendação do Herr Weber', kind: 'bilhete' },
    { id: 'recado-henri', name: 'Billet de Henri', pt: 'recado de Henri', kind: 'lembranca' },
    { id: 'livro-alsacia', name: 'Chronik des Elsass', pt: 'crônica rara da Alsácia', kind: 'lembranca' },
    { id: 'bestellzettel-hug', name: 'Bestellzettel · Bäckerei Hug', pt: 'comanda da encomenda da Bäckerei Hug', kind: 'bilhete' },
    { id: 'wanderbuch', name: 'Wanderbuch', pt: 'caderno de viagem (carimbos dos mestres)', kind: 'lembranca' },
    { id: 'wanderbuch-stempel-sommer', name: 'Stempel · Frau Sommer', pt: 'carimbo da Frau Sommer no caderno', kind: 'lembranca' },
    { id: 'notiz-lenz', name: 'Notiz von Dr. Lenz', pt: 'anotação do Dr. Lenz: a Brezel medida no Münster', kind: 'lembranca' },
    { id: 'apfel', name: 'Apfel', pt: 'maçã', kind: 'comida' },
    { id: 'bergkaese', name: 'Bergkäse', pt: 'queijo da montanha', kind: 'comida' },
    { id: 'stempelkarte-hug', name: 'Stempelkarte · Bäckerei Hug', pt: 'cartão-fidelidade da Bäckerei Hug', kind: 'lembranca' },
    { id: 'mapa-praca', name: 'Platzkarte Münsterplatz', pt: 'mapa comentado da Münsterplatz', kind: 'ferramenta' },
    { id: 'roteiro-camille', name: 'Plan de Camille', pt: 'roteiro anotado de Strasbourg da Camille', kind: 'ferramenta' },
  ],
}
