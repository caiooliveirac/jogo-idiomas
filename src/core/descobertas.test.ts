import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DISCOVERIES, discoveryById } from '../content/descobertas/index.ts'
import {
  activeDiscoveryDestination,
  activeDiscoveryPointInCity,
  activeDiscoveryTravelPrompts,
  auditarIsolamentoVisaoDescoberta,
  auditDiscoveriesFirstButton,
  confirmDiscoveryArrival,
  consultDiscoveryWord,
  discoveryChallengeId,
  discoveryEvidenceChallenge,
  discoveryLexiconForLang,
  discoveryPointPosition,
  discoveryRewardFlags,
  getActiveDiscoveryVariant,
  getDiscoveryProgress,
  inspectDiscoverySource,
  inspectDiscoveryTarget,
  nearbyDiscoveryArrival,
  nearbyDiscoveryPoint,
  openDiscovery,
  PROPRIEDADES_GABARITO_DESCOBERTA,
  recordDiscoveryAudioPlayed,
  recordDiscoveryTextPresented,
  requestDiscoveryHint,
  resetDiscoveryForNextVariant,
  resolveDiscoveryViewMode,
  restoreDiscoveries,
  revealDiscoveryGloss,
  saveDiscoveryWord,
  submitDiscoveryChoice,
  submitDiscoveryProduction,
  validateDiscoveryDef,
  type DiscoveryArtwork,
  type DiscoveryDef,
  type VisaoDescoberta,
} from './descobertas.ts'
import { newGame, TALK_RADIUS } from './game.ts'
import { isBlocked, type MapData } from './map.ts'
import {
  applyEvidenceByLang,
  migrate,
  normalizeDiscoveriesMap,
  normalizeDiscoveryProgress,
  SAVE_VERSION,
  saveV,
  scoreEvidence,
  validateChallenge,
  vocabReviewEvidence,
} from './pedagogia.ts'
import type { RpgCatalog } from './rpg.ts'
import { temRegressao } from './turista.ts'
import { LEVELS, type CityContent } from './types.ts'
import { findPaidApiReferences, validateContentPurity } from './validar-conteudo.ts'
import { DAY_MS, dueWords, review } from './vocab.ts'
import type { WorldDef } from './world.ts'

function makeTestArtwork(color: string, alt: string): DiscoveryArtwork {
  return {
    viewBox: '0 0 120 80',
    alt,
    background: '#f4ecd8',
    layers: [
      { kind: 'rect', attrs: { x: 4, y: 4, width: 112, height: 72, rx: 6, fill: '#f4ecd8', stroke: '#4a3b2c', 'stroke-width': 2 } },
      { kind: 'circle', attrs: { cx: 60, cy: 40, r: 18, fill: color, opacity: 0.9 } },
    ],
  }
}

function makeTestMap(): MapData {
  return {
    bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 },
    ground: '#d4c3a3',
    boxes: [
      { x: 0, z: -12, w: 6, d: 4, h: 5, color: '#9c7a5b', name: 'Nordbau' },
    ],
    props: [],
    water: [],
    branchOk: [],
    branchWrong: [],
    anchors: {
      start: { x: 0, z: 0 },
      hug: { x: 10, z: 10 },
      lena: { x: -10, z: 10 },
      lenaWait: { x: -10, z: 10 },
      decoys: [],
      clumps: [],
    },
    labels: [
      { text: 'Markt', at: { x: 0, z: 0 } },
    ],
    stations: [{ id: 'bahnhof', at: { x: 16, z: 0 }, label: 'Bahnhof' }],
  }
}

function makeTestCity(id: string, lang: string): CityContent {
  return {
    id,
    name: `Cidade ${id}`,
    lang,
    speakers: { guia: 'Guia Local' },
    npcs: [
      { id: 'guia', who: 'guia', at: { x: -14, z: -14 }, color: '#445566' },
    ],
    intro: 'Explore a praça.',
    dialog: { A1: {}, A2: {}, B1: {} },
    barks: {
      A1: { wie_bitte: { who: 'guia', de: 'Wie bitte?', pt: 'Como?' } },
      A2: { wie_bitte: { who: 'guia', de: 'Noch einmal?', pt: 'Mais uma vez?' } },
      B1: { wie_bitte: { who: 'guia', de: 'Entschuldigung?', pt: 'Desculpe?' } },
    },
    tuning: {
      A1: { boatSpeed: 1.3, headStart: 3, boatVisible: Infinity, marker: true, lenaWait: 3, gloss: 'sempre' },
      A2: { boatSpeed: 1.7, headStart: 6, boatVisible: Infinity, marker: false, lenaWait: 2.6, gloss: 'toque' },
      B1: { boatSpeed: 2.3, headStart: 16, boatVisible: 7, marker: false, lenaWait: 2, gloss: 'ajuda' },
    },
    lexicon: lang === 'de'
      ? [{ de: 'der Turm', pt: 'a torre', re: '\\bTurm\\b' }]
      : [{ de: 'le pont', pt: 'a ponte', re: '\\bpont\\b' }],
    helpers: { repeat: 'Noch einmal.', slow: 'Langsamer.' },
  }
}

const TEST_RPG: RpgCatalog = {
  jobs: [{ id: 'viajante', name: 'Reisende', pt: 'Viajante' }],
  skills: [],
  items: [
    { id: 'kompass-notiz', name: 'Kompassnotiz', pt: 'Nota da bússola', kind: 'lembranca' },
    { id: 'stempel-nord', name: 'Nordstempel', pt: 'Carimbo do norte', kind: 'lembranca' },
    { id: 'carnet-sud', name: 'Carnet du Sud', pt: 'Caderno do sul', kind: 'lembranca' },
    { id: 'medaille-sud', name: 'Médaille du Sud', pt: 'Medalha do sul', kind: 'lembranca' },
  ],
}

const TEST_WORLD: WorldDef = {
  cities: {
    'stadt-nord': { content: makeTestCity('stadt-nord', 'de'), map: makeTestMap(), country: 'Alemanha' },
    'ville-sud': { content: makeTestCity('ville-sud', 'fr'), map: makeTestMap(), country: 'França' },
  },
  rails: [{ a: 'stadt-nord', b: 'ville-sud', minutes: 45, price: 990, returnIfBroke: true }],
}

function makeGermanDiscovery(): DiscoveryDef {
  return {
    id: 'nord-karte',
    title: 'Alte Platzkarte',
    summary: 'Ler pistas em alemão em um mapa histórico para localizar um dos três marcos da praça.',
    lang: 'de',
    challengeId: 'nord-karte-descoberta',
    pedagogy: {
      title: 'Mapa histórico da praça (alemão)',
      vocabAlvo: ['der Brunnen', 'die Uhr', 'die Brücke'],
      interest: { id: 'interesse:mapa-nord', titulo: 'Pistas no mapa antigo', detalhe: 'Interpretar símbolos e rumos.' },
    },
    sourcePoint: {
      cityId: 'stadt-nord',
      at: { x: 2, z: 2 },
      label: 'Kartentisch am Platz',
      propKind: 'mapa',
      actionLabel: 'Examinar mapa antigo',
      color: '#5a4636',
    },
    targets: [
      {
        id: 'ziel-brunnen',
        title: 'Steinbrunnen',
        subtitle: 'Am Ostbogen',
        at: { x: 10, z: 4 },
        featureLabel: 'fonte de pedra com leão',
        artwork: makeTestArtwork('#3c8dad', 'Steinbrunnen mit Löwenkopf'),
        caption: { text: 'Alter Steinbrunnen mit klarem Wasser.', pt: 'Antiga fonte de pedra com água clara.' },
        description: {
          text: 'Ein runder Steinbrunnen mit bronzenem Löwenkopf und zwei Stufen aus Granit.',
          pt: 'Uma fonte redonda de pedra com cabeça de leão de bronze e dois degraus de granito.',
        },
        inspect: {
          A1: { text: 'Hier steht der runde Steinbrunnen.', pt: 'Aqui fica a fonte de pedra redonda.' },
          A2: { text: 'Der Steinbrunnen hat klares Wasser und einen Löwenkopf.', pt: 'A fonte de pedra tem água clara e cabeça de leão.' },
          B1: { text: 'Am Ostbogen sprudelt der alte Steinbrunnen über zwei Stufen aus Granit.', pt: 'No arco leste jorra a antiga fonte de pedra sobre dois degraus de granito.' },
        },
        arrivalScene: {
          A1: { speaker: 'Placa', lines: [{ text: 'Willkommen am Steinbrunnen.', pt: 'Bem-vindo à fonte de pedra.' }] },
          A2: { speaker: 'Placa', lines: [{ text: 'Du stehst jetzt direkt vor dem alten Steinbrunnen.', pt: 'Você está agora bem diante da antiga fonte de pedra.' }] },
          B1: { speaker: 'Placa', lines: [{ text: 'Das rauschende Wasser bestätigt den alten Steinbrunnen am Ostbogen.', pt: 'A água corrente confirma a antiga fonte de pedra no arco leste.' }] },
        },
      },
      {
        id: 'ziel-uhrturm',
        title: 'Glockenturm',
        subtitle: 'Am Nordrand',
        at: { x: -8, z: -4 },
        featureLabel: 'torre do relógio com sino dourado',
        artwork: makeTestArtwork('#c79a3b', 'Hoher Glockenturm mit goldener Uhr'),
        caption: { text: 'Hoher Glockenturm mit großer Uhr.', pt: 'Torre alta do sino com relógio grande.' },
        description: {
          text: 'Ein schlanker Glockenturm mit blauem Zifferblatt und goldener Wetterfahne ganz oben.',
          pt: 'Uma torre esguia com mostrador azul e cata-vento dourado bem no topo.',
        },
        inspect: {
          A1: { text: 'Das ist der hohe Glockenturm.', pt: 'Esta é a torre alta do sino.' },
          A2: { text: 'Der Glockenturm zeigt die Zeit mit einer großen Uhr.', pt: 'A torre do sino mostra a hora com um relógio grande.' },
          B1: { text: 'Über den Dächern ragt der Glockenturm mit blauem Zifferblatt und Wetterfahne.', pt: 'Acima dos telhados ergue-se a torre do sino com mostrador azul e cata-vento.' },
        },
        arrivalScene: {
          A1: { speaker: 'Placa', lines: [{ text: 'Willkommen am Glockenturm.', pt: 'Bem-vindo à torre do sino.' }] },
          A2: { speaker: 'Placa', lines: [{ text: 'Hier schlägt jede Stunde der alte Glockenturm.', pt: 'Aqui toca a cada hora a antiga torre do sino.' }] },
          B1: { speaker: 'Placa', lines: [{ text: 'Die metallische Glocke über dem Zifferblatt bestätigt den Glockenturm.', pt: 'O sino metálico sobre o mostrador confirma a torre do sino.' }] },
        },
      },
      {
        id: 'ziel-bogenbruecke',
        title: 'Holzbrücke',
        subtitle: 'Am Westkanal',
        at: { x: -10, z: 8 },
        featureLabel: 'ponte de madeira sobre o canal oeste',
        artwork: makeTestArtwork('#8c5b3f', 'Kleine Holzbrücke über dem Westkanal'),
        caption: { text: 'Schmale Holzbrücke über den Kanal.', pt: 'Ponte estreita de madeira sobre o canal.' },
        description: {
          text: 'Eine gewölbte Holzbrücke mit dunklem Geländer über dem schmalen Westkanal.',
          pt: 'Uma ponte arqueada de madeira com corrimão escuro sobre o estreito canal oeste.',
        },
        inspect: {
          A1: { text: 'Dort liegt die kleine Holzbrücke.', pt: 'Ali fica a pequena ponte de madeira.' },
          A2: { text: 'Die Holzbrücke führt über den ruhigen Westkanal.', pt: 'A ponte de madeira passa sobre o tranquilo canal oeste.' },
          B1: { text: 'Mit dunklem Geländer überspannt die alte Holzbrücke den schmalen Westkanal.', pt: 'Com corrimão escuro a antiga ponte de madeira atravessa o estreito canal oeste.' },
        },
        arrivalScene: {
          A1: { speaker: 'Placa', lines: [{ text: 'Willkommen an der Holzbrücke.', pt: 'Bem-vindo à ponte de madeira.' }] },
          A2: { speaker: 'Placa', lines: [{ text: 'Unter deinen Füßen knarrt die alte Holzbrücke.', pt: 'Sob seus pés range a antiga ponte de madeira.' }] },
          B1: { speaker: 'Placa', lines: [{ text: 'Das dunkle Geländer über dem Westkanal bestätigt die Holzbrücke.', pt: 'O corrimão escuro sobre o canal oeste confirma a ponte de madeira.' }] },
        },
      },
    ],
    variants: [
      {
        id: 'var-brunnen',
        correctTargetId: 'ziel-brunnen',
        summary: 'Localizar a fonte de pedra pelo símbolo da água e do leão',
        source: {
          A1: {
            speaker: 'Archiv',
            heading: 'Karte Nr. 1',
            lines: [
              { text: 'Suche das Wasser am Steinbrunnen mit Löwenkopf.', pt: 'Procure a água na fonte de pedra com cabeça de leão.', audioClipId: 'nord-v1-a1' },
            ],
          },
          A2: {
            speaker: 'Archiv',
            heading: 'Notiz Nr. 1',
            lines: [
              { text: 'Gehe nicht zum Glockenturm, sondern zum alten Steinbrunnen mit klarem Wasser.', pt: 'Não vá à torre do sino, mas sim à antiga fonte de pedra com água clara.', audioClipId: 'nord-v1-a2' },
            ],
          },
          B1: {
            speaker: 'Archiv',
            heading: 'Chronik Nr. 1',
            lines: [
              { text: 'Folge dem Ostbogen bis zu den zwei Stufen aus Granit und dem bronzenen Löwenkopf, nicht zur Holzbrücke.', pt: 'Siga o arco leste até os dois degraus de granito e a cabeça de leão de bronze, não à ponte de madeira.', audioClipId: 'nord-v1-b1' },
            ],
          },
        },
        hint: {
          A1: { text: 'Tipp: Dort fließt klares Wasser.', pt: 'Dica: Ali corre água clara.' },
          A2: { text: 'Hinweis: Achte auf den bronzenen Löwenkopf im Osten.', pt: 'Dica: Repare na cabeça de leão de bronze a leste.' },
          B1: { text: 'Spur: Am Ostbogen ruhen zwei Stufen aus Granit um das Becken.', pt: 'Pista: No arco leste há dois degraus de granito ao redor da bacia.' },
        },
        wrongFeedback: {
          A1: { text: 'Nein, dort gibt es kein Wasser. Schau nochmal auf die Karte.', pt: 'Não, ali não há água. Olhe de novo o mapa.' },
          A2: { text: 'Das passt noch nicht: die Notiz nennt klares Wasser im Osten.', pt: 'Isso ainda não combina: a nota menciona água clara a leste.' },
          B1: { text: 'Prüfe die Chronik erneut: gesucht wird der Ort am Ostbogen mit Granitstufen.', pt: 'Confira a crônica novamente: busca-se o lugar no arco leste com degraus de granito.' },
        },
        wrongTargetFeedback: {
          'ziel-uhrturm': {
            A1: { text: 'Das ist der Turm mit der Uhr, nicht der Ort mit Wasser.', pt: 'Essa é a torre com o relógio, não o lugar com água.' },
            A2: { text: 'Der Glockenturm steht im Norden, aber die Spur zeigt nach Osten ans Wasser.', pt: 'A torre do sino fica ao norte, mas a pista aponta para o leste junto à água.' },
            B1: { text: 'Am Glockenturm fehlen die Granitstufen und der Löwenkopf aus der Chronik.', pt: 'Na torre do sino faltam os degraus de granito e a cabeça de leão da crônica.' },
          },
        },
        rightFeedback: {
          A1: { text: 'Genau! Der Weg führt zum Steinbrunnen.', pt: 'Exato! O caminho leva à fonte de pedra.' },
          A2: { text: 'Richtig erkannt! Geh jetzt zum Steinbrunnen im Osten.', pt: 'Reconhecido certo! Vá agora à fonte de pedra a leste.' },
          B1: { text: 'Stimmt genau: die Spur der Chronik weist zum Ostbogen mit dem Steinbrunnen.', pt: 'Bate certinho: a pista da crônica aponta para o arco leste com a fonte de pedra.' },
        },
        arrivalConfirm: {
          A1: {
            speaker: 'Archiv',
            firstTry: [{ text: 'Super! Du hast den Steinbrunnen sofort gefunden.', pt: 'Ótimo! Você encontrou a fonte de pedra de primeira.' }],
            afterRecovery: [{ text: 'Gut gemacht! Nach dem zweiten Blick bist du am Steinbrunnen.', pt: 'Muito bem! Depois do segundo olhar você chegou à fonte de pedra.' }],
          },
          A2: {
            speaker: 'Archiv',
            firstTry: [{ text: 'Stark! Du hast die Notiz beim ersten Versuch richtig gelesen.', pt: 'Mandou bem! Você leu a nota corretamente na primeira tentativa.' }],
            afterRecovery: [{ text: 'Sehr schön! Mit der Korrektur hast du den richtigen Platz erreicht.', pt: 'Muito bom! Com a correção você chegou ao lugar certo.' }],
          },
          B1: {
            speaker: 'Archiv',
            firstTry: [{ text: 'Beeindruckend: ohne Umweg hast du den Ort aus der Chronik bestätigt.', pt: 'Impressionante: sem desvio você confirmou o local da crônica.' }],
            afterRecovery: [{ text: 'Angekommen! Nach der Überprüfung stimmt der Fund am Ostbogen.', pt: 'Chegou! Após a verificação o achado no arco leste confere.' }],
          },
        },
        producoes: {
          A1: ['Ich gehe zum Steinbrunnen.', 'Wir suchen das Wasser am Ostbogen.'],
          A2: ['Mein Ziel ist der runde Steinbrunnen.', 'Ich laufe direkt zum Steinbrunnen.'],
          B1: ['Die Chronik verweist auf den alten Steinbrunnen.', 'Ich begebe mich zum Steinbrunnen am Ostbogen.'],
        },
      },
      {
        id: 'var-uhrturm',
        correctTargetId: 'ziel-uhrturm',
        summary: 'Localizar a torre do relógio pelo mostrador azul e sino',
        source: {
          A1: {
            speaker: 'Archiv',
            heading: 'Karte Nr. 2',
            lines: [
              { text: 'Suche die große Uhr hoch oben am Glockenturm.', pt: 'Procure o grande relógio lá no alto da torre do sino.', audioClipId: 'nord-v2-a1' },
            ],
          },
          A2: {
            speaker: 'Archiv',
            heading: 'Notiz Nr. 2',
            lines: [
              { text: 'Gehe nicht zum Steinbrunnen, sondern zum hohen Glockenturm mit großer Uhr.', pt: 'Não vá à fonte de pedra, mas sim à alta torre do sino com relógio grande.', audioClipId: 'nord-v2-a2' },
            ],
          },
          B1: {
            speaker: 'Archiv',
            heading: 'Chronik Nr. 2',
            lines: [
              { text: 'Blicke nach dem blauen Zifferblatt und der goldenen Wetterfahne hoch über den Dächern, nicht nach der Holzbrücke.', pt: 'Procure o mostrador azul e o cata-vento dourado bem acima dos telhados, não a ponte de madeira.', audioClipId: 'nord-v2-b1' },
            ],
          },
        },
        hint: {
          A1: { text: 'Tipp: Dort oben zeigt eine Uhr die Zeit.', pt: 'Dica: Lá em cima um relógio mostra a hora.' },
          A2: { text: 'Hinweis: Schau nach Norden zum hohen Gebäude mit Glocke.', pt: 'Dica: Olhe para o norte rumo ao prédio alto com sino.' },
          B1: { text: 'Spur: Ganz oben dreht sich eine goldene Wetterfahne im Wind.', pt: 'Pista: Bem no topo gira um cata-vento dourado ao vento.' },
        },
        wrongFeedback: {
          A1: { text: 'Nein, dort gibt es keine Uhr. Prüfe die Karte noch einmal.', pt: 'Não, ali não há relógio. Verifique o mapa mais uma vez.' },
          A2: { text: 'Noch nicht richtig: die Notiz sucht eine hohe Uhr im Norden.', pt: 'Ainda não está certo: a nota busca um relógio alto ao norte.' },
          B1: { text: 'Das widerspricht der Chronik: gesucht ist das blaue Zifferblatt über den Dächern.', pt: 'Isso contraria a crônica: busca-se o mostrador azul acima dos telhados.' },
        },
        rightFeedback: {
          A1: { text: 'Genau! Geh jetzt zum Glockenturm.', pt: 'Exato! Vá agora à torre do sino.' },
          A2: { text: 'Treffer! Der Glockenturm im Norden ist das richtige Ziel.', pt: 'Na mosca! A torre do sino ao norte é o destino certo.' },
          B1: { text: 'Korrekt gedeutet: das blaue Zifferblatt gehört zum Glockenturm am Nordrand.', pt: 'Interpretado corretamente: o mostrador azul pertence à torre do sino na borda norte.' },
        },
        arrivalConfirm: {
          A1: {
            speaker: 'Archiv',
            firstTry: [{ text: 'Toll! Du hast den Glockenturm gleich gefunden.', pt: 'Demais! Você encontrou a torre do sino logo de cara.' }],
            afterRecovery: [{ text: 'Geschafft! Jetzt stehst du am richtigen Glockenturm.', pt: 'Conseguiu! Agora você está na torre do sino certa.' }],
          },
          A2: {
            speaker: 'Archiv',
            firstTry: [{ text: 'Klasse! Du hast die Uhr auf Anhieb richtig zugeordnet.', pt: 'Excelente! Você associou o relógio de primeira.' }],
            afterRecovery: [{ text: 'Wunderbar! Nach der Korrektur passt der Glockenturm genau.', pt: 'Maravilha! Depois da correção a torre do sino encaixa certinho.' }],
          },
          B1: {
            speaker: 'Archiv',
            firstTry: [{ text: 'Vorbildlich: direkt bis unter die goldene Wetterfahne navigiert.', pt: 'Exemplar: navegou direto até debaixo do cata-vento dourado.' }],
            afterRecovery: [{ text: 'Endlich da: nach dem Umweg bestätigt die Glocke dein Ziel.', pt: 'Enfim chegou: após o desvio o sino confirma seu destino.' }],
          },
        },
        producoes: {
          A1: ['Ich gehe zum Glockenturm.', 'Wir schauen oben nach der Uhr.'],
          A2: ['Mein Ziel ist der hohe Glockenturm.', 'Ich laufe direkt zum Glockenturm.'],
          B1: ['Die Chronik beschreibt den Glockenturm am Nordrand.', 'Ich orientiere mich am blauen Zifferblatt des Turms.'],
        },
      },
    ],
    lexicon: {
      de: [
        { de: 'der Steinbrunnen', pt: 'a fonte de pedra', re: 'Steinbrunnen' },
        { de: 'die Uhr', pt: 'o relógio', re: '\\bUhr\\b' },
      ],
    },
    actions: {
      inspectSourceLabel: 'Examinar mapa',
      inspectTargetPrompt: {
        A1: { text: 'Ort ansehen', pt: 'Ver lugar' },
        A2: { text: 'Detail prüfen', pt: 'Verificar detalhe' },
        B1: { text: 'Beschreibung lesen', pt: 'Ler descrição' },
      },
      hintLabel: 'Pedir pista',
      chooseLabel: 'Escolher destino',
      productionPlaceholder: 'Escreva o destino em alemão…',
      arrivalActionLabel: 'Confirmar chegada',
      retryHint: 'Releia o detalhe concreto na fonte e tente novamente.',
    },
    discoverReward: {
      reward: { xp: 15, item: 'kompass-notiz' },
      flags: ['nord-karte:descoberto'],
      alreadyRewardedIfFlag: 'nord-karte:legacy-discover',
    },
    arrivalReward: {
      reward: { xp: 25, collect: 'stempel-nord' },
      flags: ['nord-karte:concluido'],
      alreadyRewardedIfFlag: 'nord-karte:legacy-arrival',
    },
    travelPrompts: [
      {
        fromCity: 'stadt-nord',
        toCity: 'ville-sud',
        when: 'after-complete',
        title: 'Seguir pista até a cidade do sul',
        summary: 'O carimbo do norte menciona uma nova pista em francês no sul.',
      },
    ],
  }
}

function makeFrenchDiscovery(): DiscoveryDef {
  return {
    id: 'sud-itineraire',
    title: 'Carnet d’itinéraire',
    summary: 'Interpretar indicações em francês para encontrar o ponto de encontro entre três marcos.',
    lang: 'fr',
    challengeId: 'sud-itineraire-descoberta',
    sourcePoint: {
      cityId: 'ville-sud',
      at: { x: 2, z: -2 },
      label: 'Kiosque du carnet',
      propKind: 'placa',
      actionLabel: 'Ler indicações em francês',
    },
    targets: [
      {
        id: 'cible-kiosque',
        title: 'Kiosque à musique',
        at: { x: 8, z: -6 },
        featureLabel: 'coreto verde no jardim',
        artwork: makeTestArtwork('#4c956c', 'Kiosque à musique vert'),
        caption: { text: 'Petit kiosque vert au milieu du jardin.', pt: 'Pequeno coreto verde no meio do jardim.' },
        description: {
          text: 'Un pavillon octogonal peint en vert avec un toit pointu entouré de tilleuls.',
          pt: 'Um pavilhão octogonal pintado de verde com telhado pontudo cercado de tílias.',
        },
        inspect: {
          A1: { text: 'Voici le kiosque vert du jardin.', pt: 'Eis o coreto verde do jardim.' },
          A2: { text: 'Le kiosque à musique est entouré d’arbres verts.', pt: 'O coreto está cercado de árvores verdes.' },
          B1: { text: 'Ce pavillon octogonal abrite les musiciens sous un toit pointu parmi les tilleuls.', pt: 'Este pavilhão octogonal abriga os músicos sob um telhado pontudo entre as tílias.' },
        },
        arrivalScene: {
          A1: { speaker: 'Panneau', lines: [{ text: 'Bienvenue au kiosque vert.', pt: 'Bem-vindo ao coreto verde.' }] },
          A2: { speaker: 'Panneau', lines: [{ text: 'Vous êtes arrivé devant le kiosque à musique.', pt: 'Você chegou diante do coreto.' }] },
          B1: { speaker: 'Panneau', lines: [{ text: 'Les tilleuls et le toit octogonal confirment le kiosque à musique.', pt: 'As tílias e o telhado octogonal confirmam o coreto.' }] },
        },
      },
      {
        id: 'cible-passerelle',
        title: 'Passerelle de fer',
        at: { x: -9, z: 6 },
        featureLabel: 'passarela de ferro azul sobre o riacho',
        artwork: makeTestArtwork('#3f6fa1', 'Passerelle de fer bleue'),
        caption: { text: 'Passerelle de fer bleue sur la rivière.', pt: 'Passarela de ferro azul sobre o rio.' },
        description: {
          text: 'Une passerelle métallique peinte en bleu avec des lanternes suspendues au-dessus du courant.',
          pt: 'Uma passarela metálica pintada de azul com lanternas suspensas sobre a correnteza.',
        },
        inspect: {
          A1: { text: 'C’est la passerelle de fer bleue.', pt: 'É a passarela de ferro azul.' },
          A2: { text: 'La passerelle bleue traverse doucement la rivière.', pt: 'A passarela azul atravessa suavemente o rio.' },
          B1: { text: 'Des lanternes suspendues éclairent cette passerelle métallique au-dessus du courant.', pt: 'Lanternas suspensas iluminam esta passarela metálica acima da correnteza.' },
        },
        arrivalScene: {
          A1: { speaker: 'Panneau', lines: [{ text: 'Bienvenue sur la passerelle bleue.', pt: 'Bem-vindo à passarela azul.' }] },
          A2: { speaker: 'Panneau', lines: [{ text: 'L’eau coule sous la passerelle de fer.', pt: 'A água corre sob a passarela de ferro.' }] },
          B1: { speaker: 'Panneau', lines: [{ text: 'Les lanternes suspendues au-dessus du courant confirment la passerelle.', pt: 'As lanternas suspensas sobre a correnteza confirmam a passarela.' }] },
        },
      },
      {
        id: 'cible-cadran',
        title: 'Cadran solaire',
        at: { x: 11, z: 9 },
        featureLabel: 'relógio de sol em pedra clara',
        artwork: makeTestArtwork('#d4a359', 'Cadran solaire en pierre dorée'),
        caption: { text: 'Ancien cadran solaire en pierre dorée.', pt: 'Antigo relógio de sol em pedra dourada.' },
        description: {
          text: 'Un socle en pierre dorée gravé de chiffres romains qui marque midi au soleil.',
          pt: 'Um pedestal em pedra dourada gravado com algarismos romanos que marca o meio-dia ao sol.',
        },
        inspect: {
          A1: { text: 'Ici se trouve le cadran solaire.', pt: 'Aqui fica o relógio de sol.' },
          A2: { text: 'Le cadran solaire porte des chiffres romains gravés.', pt: 'O relógio de sol traz algarismos romanos gravados.' },
          B1: { text: 'Son socle en pierre dorée affiche des chiffres romains qui mesurent l’ombre de midi.', pt: 'Seu pedestal de pedra dourada exibe algarismos romanos que medem a sombra do meio-dia.' },
        },
        arrivalScene: {
          A1: { speaker: 'Panneau', lines: [{ text: 'Bienvenue au cadran solaire.', pt: 'Bem-vindo ao relógio de sol.' }] },
          A2: { speaker: 'Panneau', lines: [{ text: 'Les chiffres romains brillent sur le cadran solaire.', pt: 'Os algarismos romanos brilham no relógio de sol.' }] },
          B1: { speaker: 'Panneau', lines: [{ text: 'L’ombre sur les chiffres romains confirme exactement le cadran solaire.', pt: 'A sombra sobre os algarismos romanos confirma exatamente o relógio de sol.' }] },
        },
      },
    ],
    variants: [
      {
        id: 'var-passerelle',
        correctTargetId: 'cible-passerelle',
        summary: 'Encontrar a passarela de ferro azul sobre o rio',
        source: {
          A1: {
            speaker: 'Guide',
            heading: 'Note A',
            lines: [
              { text: 'Va vers la passerelle de fer bleue sur la rivière.', pt: 'Vá até a passarela de ferro azul sobre o rio.', audioClipId: 'sud-v1-a1' },
            ],
          },
          A2: {
            speaker: 'Guide',
            heading: 'Direction A',
            lines: [
              { text: 'Ne t’arrête pas au kiosque vert, traverse jusqu’à la passerelle bleue sur la rivière.', pt: 'Não pare no coreto verde, atravesse até a passarela azul sobre o rio.', audioClipId: 'sud-v1-a2' },
            ],
          },
          B1: {
            speaker: 'Guide',
            heading: 'Itinéraire A',
            lines: [
              { text: 'Rejoins l’ouvrage métallique aux lanternes suspendues au-dessus du courant, sans passer par le cadran solaire.', pt: 'Alcance a estrutura metálica com lanternas suspensas sobre a correnteza, sem passar pelo relógio de sol.', audioClipId: 'sud-v1-b1' },
            ],
          },
        },
        hint: {
          A1: { text: 'Indice : c’est bleu et au-dessus de l’eau.', pt: 'Dica: é azul e fica acima da água.' },
          A2: { text: 'Astuce : cherche ce qui enjambe la rivière en métal bleu.', pt: 'Dica: procure o que atravessa o rio em metal azul.' },
          B1: { text: 'Piste : des lanternes suspendues pendent juste au-dessus du courant.', pt: 'Pista: lanternas suspensas pendem bem acima da correnteza.' },
        },
        wrongFeedback: {
          A1: { text: 'Non, ce n’est pas sur la rivière. Regarde encore.', pt: 'Não, não fica sobre o rio. Olhe de novo.' },
          A2: { text: 'Pas encore : la direction indique une structure bleue sur l’eau.', pt: 'Ainda não: a direção indica uma estrutura azul sobre a água.' },
          B1: { text: 'Relis l’itinéraire : on cherche les lanternes suspendues au-dessus du courant.', pt: 'Releia o itinerário: buscamos as lanternas suspensas sobre a correnteza.' },
        },
        rightFeedback: {
          A1: { text: 'Oui ! C’est bien la passerelle bleue.', pt: 'Sim! É mesmo a passarela azul.' },
          A2: { text: 'Exact ! Direction la passerelle de fer sur la rivière.', pt: 'Exato! Rumo à passarela de ferro sobre o rio.' },
          B1: { text: 'Parfaitement compris : l’ouvrage métallique aux lanternes correspond à la passerelle.', pt: 'Perfeitamente compreendido: a estrutura metálica com lanternas corresponde à passarela.' },
        },
        arrivalConfirm: {
          A1: {
            speaker: 'Guide',
            firstTry: [{ text: 'Bravo ! Tu as trouvé la passerelle tout de suite.', pt: 'Bravo! Você achou a passarela imediatamente.' }],
            afterRecovery: [{ text: 'Très bien ! Te voilà enfin sur la passerelle.', pt: 'Muito bem! Enfim você está na passarela.' }],
          },
          A2: {
            speaker: 'Guide',
            firstTry: [{ text: 'Super ! Tu as suivi la direction du premier coup.', pt: 'Ótimo! Você seguiu a direção de primeira.' }],
            afterRecovery: [{ text: 'Bien joué ! Après correction, la passerelle est le bon endroit.', pt: 'Boa! Após a correção, a passarela é o lugar certo.' }],
          },
          B1: {
            speaker: 'Guide',
            firstTry: [{ text: 'Remarquable : tu as déchiffré l’itinéraire sans aucune hésitation.', pt: 'Notável: você decifrou o itinerário sem nenhuma hesitação.' }],
            afterRecovery: [{ text: 'Te voilà au bon repère après avoir revérifié les indices.', pt: 'Aqui está você no marco certo após conferir de novo as pistas.' }],
          },
        },
        producoes: {
          A1: ['Je vais à la passerelle bleue.', 'On marche vers la rivière.'],
          A2: ['Je choisis la passerelle métallique.', 'Mon rendez-vous est sur la passerelle.'],
          B1: ['L’itinéraire mène directement à la passerelle de fer.', 'Je m’oriente vers les lanternes de la passerelle.'],
        },
      },
      {
        id: 'var-cadran',
        correctTargetId: 'cible-cadran',
        summary: 'Encontrar o relógio de sol pelos algarismos romanos',
        source: {
          A1: {
            speaker: 'Guide',
            heading: 'Note B',
            lines: [
              { text: 'Cherche le cadran solaire en pierre dorée.', pt: 'Procure o relógio de sol em pedra dourada.', audioClipId: 'sud-v2-a1' },
            ],
          },
          A2: {
            speaker: 'Guide',
            heading: 'Direction B',
            lines: [
              { text: 'Ne va pas à la passerelle bleue, trouve le cadran solaire aux chiffres romains.', pt: 'Não vá à passarela azul, encontre o relógio de sol com algarismos romanos.', audioClipId: 'sud-v2-a2' },
            ],
          },
          B1: {
            speaker: 'Guide',
            heading: 'Itinéraire B',
            lines: [
              { text: 'Repère le socle en pierre dorée gravé de chiffres romains qui mesure l’ombre de midi, pas le kiosque vert.', pt: 'Localize o pedestal em pedra dourada gravado com algarismos romanos que mede a sombra do meio-dia, não o coreto verde.', audioClipId: 'sud-v2-b1' },
            ],
          },
        },
        hint: {
          A1: { text: 'Indice : c’est en pierre dorée au soleil.', pt: 'Dica: é de pedra dourada ao sol.' },
          A2: { text: 'Astuce : cherche des chiffres romains gravés dans la pierre.', pt: 'Dica: procure algarismos romanos gravados na pedra.' },
          B1: { text: 'Piste : son ombre indique midi sur un socle doré.', pt: 'Pista: sua sombra indica o meio-dia em um pedestal dourado.' },
        },
        wrongFeedback: {
          A1: { text: 'Non, il n’y a pas de pierre dorée ici. Essaie encore.', pt: 'Não, não há pedra dourada aqui. Tente de novo.' },
          A2: { text: 'Ce n’est pas cela : la direction parle de chiffres romains.', pt: 'Não é esse: a direção fala de algarismos romanos.' },
          B1: { text: 'Vérifie l’itinéraire : il décrit un socle gravé mesurant l’ombre de midi.', pt: 'Verifique o itinerário: ele descreve um pedestal gravado medindo a sombra do meio-dia.' },
        },
        rightFeedback: {
          A1: { text: 'Oui ! C’est le cadran solaire.', pt: 'Sim! É o relógio de sol.' },
          A2: { text: 'Bravo ! Le cadran solaire aux chiffres romains est juste là.', pt: 'Bravo! O relógio de sol com algarismos romanos fica logo ali.' },
          B1: { text: 'Juste ! Le socle en pierre dorée désigne bien le cadran solaire.', pt: 'Certo! O pedestal em pedra dourada designa mesmo o relógio de sol.' },
        },
        arrivalConfirm: {
          A1: {
            speaker: 'Guide',
            firstTry: [{ text: 'Bravo ! Tu as trouvé le cadran solaire du premier coup.', pt: 'Bravo! Você achou o relógio de sol de primeira.' }],
            afterRecovery: [{ text: 'Bien ! Après un détour, tu es au cadran solaire.', pt: 'Bem! Depois de um desvio, você está no relógio de sol.' }],
          },
          A2: {
            speaker: 'Guide',
            firstTry: [{ text: 'Excellent ! Les chiffres romains t’ont guidé sans erreur.', pt: 'Excelente! Os algarismos romanos guiaram você sem erro.' }],
            afterRecovery: [{ text: 'Parfait ! Tu as corrigé ta route jusqu’au cadran solaire.', pt: 'Perfeito! Você corrigiu sua rota até o relógio de sol.' }],
          },
          B1: {
            speaker: 'Guide',
            firstTry: [{ text: 'Précis : tu es arrivé directement au pied du cadran solaire.', pt: 'Preciso: você chegou diretamente ao pé do relógio de sol.' }],
            afterRecovery: [{ text: 'Mission remplie après vérification des indices de pierre dorée.', pt: 'Missão cumprida após verificação das pistas de pedra dourada.' }],
          },
        },
        producoes: {
          A1: ['Je vais au cadran solaire.', 'On cherche la pierre dorée.'],
          A2: ['Je me rends au cadran aux chiffres romains.', 'Mon objectif est le cadran solaire.'],
          B1: ['L’itinéraire conduit au cadran solaire en pierre dorée.', 'Je rejoins le monument qui mesure midi au soleil.'],
        },
      },
    ],
    lexicon: {
      fr: [
        { de: 'la passerelle', pt: 'a passarela', re: 'passerelle' },
        { de: 'le cadran', pt: 'o mostrador', re: '\\bcadran\\b' },
      ],
    },
    actions: {
      inspectSourceLabel: 'Ler carnet',
      inspectTargetPrompt: {
        A1: { text: 'Voir le lieu', pt: 'Ver o local' },
        A2: { text: 'Vérifier le détail', pt: 'Verificar detalhe' },
        B1: { text: 'Lire la description', pt: 'Ler a descrição' },
      },
      hintLabel: 'Pedir ajuda',
      chooseLabel: 'Escolher marco',
      productionPlaceholder: 'Escreva o destino em francês…',
      arrivalActionLabel: 'Confirmar chegada',
      retryHint: 'Releia a pista e experimente outro marco.',
    },
    discoverReward: {
      reward: { xp: 15, item: 'carnet-sud' },
      flags: ['sud-itineraire:descoberto'],
    },
    arrivalReward: {
      reward: { xp: 25, collect: 'medaille-sud' },
      flags: ['sud-itineraire:concluido'],
    },
    travelPrompts: [
      {
        fromCity: 'stadt-nord',
        toCity: 'ville-sud',
        when: 'to-source',
        title: 'Conhecer o itinerário do sul',
        summary: 'Há um carnet em francês esperando no sul.',
      },
    ],
  }
}

describe('pureza, fronteiras e ausência de hardcoding da fábrica de descobertas', () => {
  it('src/core/descobertas.ts não importa DOM/three/audio/rede/content nem cita nomes hardcoded', () => {
    const src = readFileSync(join(process.cwd(), 'src/core/descobertas.ts'), 'utf8')
    expect(src).not.toMatch(/from\s+['"]three/)
    expect(src).not.toMatch(/from\s+['"]\.\.\/(audio|ui|render|content)/)
    expect(src.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')).not.toMatch(
      /\b(document|window|localStorage|sessionStorage|HTMLAudioElement|fetch|XMLHttpRequest|WebSocket)\b/,
    )
    expect(src.toLowerCase()).not.toMatch(/\b(klara|camille|freiburg|strasbourg|lena|weber|henri|roux)\b/)
    expect(findPaidApiReferences(src)).toEqual([])
  })

  it('src/content/descobertas/index.ts é catálogo puro aprovado por validateContentPurity', () => {
    expect(Array.isArray(DISCOVERIES)).toBe(true)
    for (const d of DISCOVERIES) expect(discoveryById(d.id)).toBe(d)
    expect(discoveryById('inexistente')).toBeUndefined()
    const indexSrc = readFileSync(join(process.cwd(), 'src/content/descobertas/index.ts'), 'utf8')
    expect(validateContentPurity('descobertas/index.ts', indexSrc)).toEqual([])
    expect(findPaidApiReferences(indexSrc)).toEqual([])
    expect(SAVE_VERSION).toBe(3)
  })
})

describe('validador declarativo validateDiscoveryDef e contrato de desafio', () => {
  it('aprova fixtures genéricas em dois idiomas (de e fr) e gera ChallengeDef válido', () => {
    const deDef = makeGermanDiscovery()
    const frDef = makeFrenchDiscovery()
    expect(validateDiscoveryDef(deDef, { world: TEST_WORLD, rpg: TEST_RPG })).toEqual({ ok: true, errors: [] })
    expect(validateDiscoveryDef(frDef, { world: TEST_WORLD, rpg: TEST_RPG })).toEqual({ ok: true, errors: [] })

    for (const mode of ['leitura', 'escuta', 'escrita', 'fala'] as const) {
      const ch = discoveryEvidenceChallenge(deDef, mode)
      expect(validateChallenge(ch)).toEqual({ ok: true, erros: [] })
      expect(ch.id).toBe(discoveryChallengeId(deDef))
      expect(ch.skill).toBe(mode)
    }

    const lex = discoveryLexiconForLang(deDef, 'de', TEST_WORLD.cities['stadt-nord'].content.lexicon, 'de')
    expect(lex.map(w => w.de)).toEqual(['der Steinbrunnen', 'die Uhr', 'der Turm'])
  })

  it('rejeita < 3 targets, bloqueio, variante sem contraste, textos repetidos, produção copiada, SVG inseguro, regex e RPG', () => {
    const broken = makeGermanDiscovery()
    broken.sourcePoint.at = { x: 0, z: -12 } // dentro de Nordbau (bloqueado)
    broken.targets[0].at = { x: 0, z: -12 } // bloqueado
    broken.targets[0].artwork.viewBox = 'javascript:alert(1)'
    broken.targets[0].artwork.layers.push({ kind: 'script' as unknown as 'rect', attrs: { onload: 'evil()', fill: 'url(#x)' } })
    broken.targets[1].inspect.A2.text = broken.targets[1].inspect.A1.text // nível duplicado
    broken.variants[0].producoes.A1 = [broken.targets[0].title] // cópia literal do title
    broken.variants[0].producoes.B1 = [broken.variants[0].source.B1.lines[0].text] // cópia literal da fonte
    broken.variants[1].correctTargetId = broken.targets[0].id // sem cobertura em posições distintas
    broken.lexicon = { de: [{ de: 'x', pt: 'y', re: '[quebrada' }] }
    broken.lang = 'es' // incompatível com stadt-nord (de)
    broken.discoverReward = { reward: { item: 'item-inexistente' } }
    broken.arrivalReward = { reward: { collect: 'colecao-inexistente' } }

    const res = validateDiscoveryDef(broken, { world: TEST_WORLD, rpg: TEST_RPG })
    expect(res.ok).toBe(false)
    expect(res.errors.some(e => e.includes('sourcePoint não é caminhável'))).toBe(true)
    expect(res.errors.some(e => e.includes('não é caminhável'))).toBe(true)
    expect(res.errors.some(e => e.includes('viewBox inválido'))).toBe(true)
    expect(res.errors.some(e => e.includes('kind não permitido'))).toBe(true)
    expect(res.errors.some(e => e.includes('atributo SVG não permitido: onload'))).toBe(true)
    expect(res.errors.some(e => e.includes('valor SVG inválido em fill'))).toBe(true)
    expect(res.errors.some(e => e.includes('textos distintos entre A1, A2 e B1'))).toBe(true)
    expect(res.errors.some(e => e.includes('copia título ou fala visível'))).toBe(true)
    expect(res.errors.some(e => e.includes('pelo menos 2 posições distintas'))).toBe(true)
    expect(res.errors.some(e => e.includes('regex inválida'))).toBe(true)
    expect(res.errors.some(e => e.includes('idioma incompatível'))).toBe(true)
    expect(res.errors.some(e => e.includes('item-inexistente'))).toBe(true)
    expect(res.errors.some(e => e.includes('colecao-inexistente'))).toBe(true)

    const tooFew = makeGermanDiscovery()
    tooFew.targets = tooFew.targets.slice(0, 2)
    tooFew.variants = tooFew.variants.slice(0, 1)
    const rFew = validateDiscoveryDef(tooFew, { world: TEST_WORLD, rpg: TEST_RPG })
    expect(rFew.ok).toBe(false)
    expect(rFew.errors.some(e => e.includes('pelo menos 3 destinos'))).toBe(true)
    expect(rFew.errors.some(e => e.includes('pelo menos 2 variantes'))).toBe(true)
  })

  it('resolve e valida sourcePoint.mapAnchor (placa válida, placa inexistente, bloqueio e raio de NPC)', () => {
    const city = TEST_WORLD.cities['stadt-nord']

    // Placa válida prevalece sobre fallback bloqueado e passa em validateDiscoveryDef
    const anchored = makeGermanDiscovery()
    anchored.sourcePoint.at = { x: 0, z: -12 } // fallback bloqueado dentro de Nordbau
    anchored.sourcePoint.mapAnchor = { label: 'Markt', offset: { x: 4, z: -2 } }
    expect(discoveryPointPosition(anchored.sourcePoint, city.content, city.map)).toEqual({ x: 4, z: -2 })
    expect(discoveryPointPosition(anchored.sourcePoint, city.content)).toEqual({ x: 0, z: -12 }) // sem map usa fallback
    expect(validateDiscoveryDef(anchored, { world: TEST_WORLD, rpg: TEST_RPG })).toEqual({ ok: true, errors: [] })

    // Quando npcId existe na cidade, resolve mapAnchor antes de desviar do raio do NPC
    const anchoredNpc = makeGermanDiscovery()
    anchoredNpc.sourcePoint.npcId = 'guia'
    anchoredNpc.sourcePoint.at = { x: 4, z: 4 }
    anchoredNpc.sourcePoint.mapAnchor = { label: 'Markt', offset: { x: -14, z: -14 } } // coincide com guia (-14, -14)
    const adjusted = discoveryPointPosition(anchoredNpc.sourcePoint, city.content, city.map)
    expect(isBlocked(city.map, adjusted)).toBe(false)
    expect(Math.hypot(adjusted.x - (-14), adjusted.z - (-14))).toBeGreaterThan(TALK_RADIUS + 0.6)
    expect(validateDiscoveryDef(anchoredNpc, { world: TEST_WORLD, rpg: TEST_RPG })).toEqual({ ok: true, errors: [] })

    // Placa inexistente é rejeitada
    const missingLabel = makeGermanDiscovery()
    missingLabel.sourcePoint.mapAnchor = { label: 'Placa Inexistente', offset: { x: 1, z: 1 } }
    expect(discoveryPointPosition(missingLabel.sourcePoint, city.content, city.map)).toEqual(missingLabel.sourcePoint.at)
    const resMissing = validateDiscoveryDef(missingLabel, { world: TEST_WORLD, rpg: TEST_RPG })
    expect(resMissing.ok).toBe(false)
    expect(resMissing.errors.some(e => e.includes('sourcePoint.mapAnchor: placa inexistente'))).toBe(true)

    // Formato inválido ou ponto resolvido bloqueado / colado em NPC é rejeitado
    const badAnchor = makeGermanDiscovery()
    badAnchor.sourcePoint.mapAnchor = { label: '  ', offset: { x: Number.NaN, z: 0 } }
    const resBad = validateDiscoveryDef(badAnchor, { world: TEST_WORLD, rpg: TEST_RPG })
    expect(resBad.ok).toBe(false)
    expect(resBad.errors.some(e => e.includes('sourcePoint.mapAnchor inválido'))).toBe(true)

    const blockedAnchor = makeGermanDiscovery()
    blockedAnchor.sourcePoint.mapAnchor = { label: 'Markt', offset: { x: 0, z: -12 } } // dentro de Nordbau
    const resBlocked = validateDiscoveryDef(blockedAnchor, { world: TEST_WORLD, rpg: TEST_RPG })
    expect(resBlocked.ok).toBe(false)
    expect(resBlocked.errors.some(e => e.includes('sourcePoint não é caminhável'))).toBe(true)

    const blockedWithNpc = makeGermanDiscovery()
    blockedWithNpc.sourcePoint.npcId = 'guia'
    blockedWithNpc.sourcePoint.mapAnchor = blockedAnchor.sourcePoint.mapAnchor
    expect(validateDiscoveryDef(blockedWithNpc, { world: TEST_WORLD, rpg: TEST_RPG }).errors.some(e => e.includes('sourcePoint não é caminhável'))).toBe(true)

    const nearNpc = makeGermanDiscovery()
    nearNpc.sourcePoint.mapAnchor = { label: 'Markt', offset: { x: -13.5, z: -14 } } // 0,5 m do guia sem npcId
    const resNpc = validateDiscoveryDef(nearNpc, { world: TEST_WORLD, rpg: TEST_RPG })
    expect(resNpc.ok).toBe(false)
    expect(resNpc.errors.some(e => e.includes('sourcePoint interfere no raio de conversa de NPC'))).toBe(true)
  })
})

describe('fluxo completo em A1/A2/B1, variantes, erro recuperável e chegada física no mundo', () => {
  it('percorre todas as variantes de ambos os idiomas nos 3 níveis com efeito físico e perfil isolado por idioma', () => {
    const cases = [
      { def: makeGermanDiscovery(), cityId: 'stadt-nord' as const },
      { def: makeFrenchDiscovery(), cityId: 'ville-sud' as const },
    ]
    for (const { def, cityId } of cases) {
      const city = TEST_WORLD.cities[cityId]
      for (const level of LEVELS) {
        for (const variant of def.variants) {
          const g = newGame(city.content, city.map, level, { now: 1000 }, TEST_RPG)
          expect(activeDiscoveryDestination(def, getDiscoveryProgress(g, def))).toBeNull()
          expect(resolveDiscoveryViewMode(def, getDiscoveryProgress(g, def), def.sourcePoint)).toBe('source')
          expect(resolveDiscoveryViewMode(def, getDiscoveryProgress(g, def), def.targets[0])).toBe('need-source')

          const opened = openDiscovery(g, def, { variantId: variant.id })
          expect(opened.newlyStarted).toBe(true)
          expect(opened.variant.id).toBe(variant.id)
          expect(opened.progress.stage).toBe('fonte-aberta')
          expect(opened.progress.inspectedSource).toBe(false)

          // Reabrir nunca troca variante
          const otherId = def.variants.find(v => v.id !== variant.id)!.id
          const reopened = openDiscovery(g, def, { variantId: otherId })
          expect(reopened.newlyStarted).toBe(false)
          expect(reopened.variant.id).toBe(variant.id)

          const src = inspectDiscoverySource(g, def)
          expect(src.ok).toBe(true)
          expect(src.progress.inspectedSource).toBe(true)

          const ins = inspectDiscoveryTarget(g, def, variant.correctTargetId)
          expect(ins.ok).toBe(true)
          expect(ins.showArtwork).toBe(level === 'A1')
          expect(ins.showCaption).toBe(level === 'A1' || level === 'A2')
          expect(ins.showDescription).toBe(level === 'B1')

          const choice = submitDiscoveryChoice(g, def, variant.correctTargetId, { audio: { muted: true } })
          expect(choice.ok).toBe(true)
          expect(choice.stage).toBe('destino-descoberto')
          expect(choice.rewardGranted).toBe(true)
          expect(choice.progress.resolvedMode).toBe('leitura')
          expect(choice.progress.resolvedFirstTry).toBe(true)

          // Idempotência de escolha já resolvida
          const dupChoice = submitDiscoveryChoice(g, def, variant.correctTargetId)
          expect(dupChoice.alreadyResolved).toBe(true)
          expect(dupChoice.rewardGranted).toBe(false)

          // Destino ativo no mundo agora aponta para o marco certo
          const activeDest = activeDiscoveryDestination(def, getDiscoveryProgress(g, def))
          expect(activeDest?.target.id).toBe(variant.correctTargetId)
          expect(activeDiscoveryPointInCity(def, getDiscoveryProgress(g, def), cityId)?.mode).toBe('arrival')
          expect(resolveDiscoveryViewMode(def, getDiscoveryProgress(g, def), def.sourcePoint)).toBe('discovered-wait-arrival')
          expect(resolveDiscoveryViewMode(def, getDiscoveryProgress(g, def), activeDest!.target)).toBe('arrival')

          // Chegada presencial dentro de TALK_RADIUS sem precisar passar arrivedTargetId
          g.state.player = { x: activeDest!.target.at.x + 1.0, z: activeDest!.target.at.z }
          const nearArr = nearbyDiscoveryArrival(g, [def])
          expect(nearArr?.target.id).toBe(variant.correctTargetId)
          expect(nearArr?.isExpectedDestination).toBe(true)

          const arr = confirmDiscoveryArrival(g, def)
          expect(arr.ok).toBe(true)
          expect(arr.stage).toBe('concluida')
          expect(arr.firstTry).toBe(true)
          expect(arr.rewardGranted).toBe(true)
          expect(arr.lines).toEqual(variant.arrivalConfirm[level].firstTry)
          expect(arr.progress.completedVariants).toContain(variant.id)

          // Idempotência da chegada
          const arrAgain = confirmDiscoveryArrival(g, def)
          expect(arrAgain.alreadyCompleted).toBe(true)
          expect(arrAgain.rewardGranted).toBe(false)
          expect(activeDiscoveryDestination(def, getDiscoveryProgress(g, def))).toBeNull()

          // Perfil pedagógico: A1 só exposição; A2 e B1 demonstrado = 1 apenas no idioma certo
          const otherLang = def.lang === 'de' ? 'fr' : 'de'
          const prof = g.state.profile[def.lang]
          expect(prof.leitura.demonstrado).toBe(level === 'A1' ? 0 : 1)
          expect(prof.leitura.exposicao).toBe(1)
          expect(prof.escuta.demonstrado).toBe(0)
          expect(prof.escrita.demonstrado).toBe(0)
          expect(prof.fala.demonstrado).toBe(0)
          expect(g.state.profile[otherLang]?.leitura.demonstrado ?? 0).toBe(0)
        }
      }
    }
  })

  it('erro recuperável na escolha e chegada em marco errado nunca travam e diferenciam afterRecovery', () => {
    const def = makeGermanDiscovery()
    const city = TEST_WORLD.cities['stadt-nord']
    const g = newGame(city.content, city.map, 'B1', { now: 1000 }, TEST_RPG)

    openDiscovery(g, def, { variantId: 'var-brunnen' })
    inspectDiscoverySource(g, def)

    // 1) Escolha errada -> feedback específico do alvo errado, exposição 0.3, não trava
    const wrong = submitDiscoveryChoice(g, def, 'ziel-uhrturm', { audio: { muted: true } })
    expect(wrong.ok).toBe(false)
    expect(wrong.stage).toBe('fonte-aberta')
    expect(wrong.canRetry).toBe(true)
    expect(wrong.progress.wrongAttempts).toBe(1)
    expect(wrong.progress.firstTry).toBe(false)
    expect(wrong.progress.lastWrongTargetId).toBe('ziel-uhrturm')
    expect(wrong.feedback?.text).toContain('Glockenturm')
    expect(scoreEvidence(wrong.evidences[0])).toMatchObject({ demonstrado: 0, exposicao: 0.3 })

    // 2) Correção -> avança sem crédito autônomo
    const right = submitDiscoveryChoice(g, def, 'ziel-brunnen', { audio: { muted: true } })
    expect(right.ok).toBe(true)
    expect(right.recovered).toBe(true)
    expect(right.stage).toBe('destino-descoberto')
    expect(right.progress.resolvedFirstTry).toBe(false)
    expect(g.state.profile.de.leitura.demonstrado).toBe(0)
    expect(g.state.profile.de.leitura.exposicao).toBe(1.3)

    // 3) Longe de qualquer marco -> tooFar
    g.state.player = { x: 0, z: 0 }
    const far = confirmDiscoveryArrival(g, def)
    expect(far.ok).toBe(false)
    expect(far.tooFar).toBe(true)

    // 4) Chegada a marco errado da mesma descoberta (por ID e por proximidade física)
    g.state.player = { ...def.targets.find(t => t.id === 'ziel-uhrturm')!.at }
    const wrongLandmark = confirmDiscoveryArrival(g, def, 'ziel-uhrturm')
    expect(wrongLandmark.ok).toBe(false)
    expect(wrongLandmark.wrongLandmark).toBe(true)
    expect(wrongLandmark.stage).toBe('destino-descoberto')
    expect(wrongLandmark.progress.wrongArrivals).toBe(1)
    expect(wrongLandmark.feedback?.text).toContain('Glockenturm')

    g.state.player = { ...def.targets[2].at } // ziel-bogenbruecke (errado)
    const wrongByWalk = confirmDiscoveryArrival(g, def)
    expect(wrongByWalk.ok).toBe(false)
    expect(wrongByWalk.wrongLandmark).toBe(true)
    expect(wrongByWalk.progress.wrongArrivals).toBe(2)

    // 5) Chegada ao marco certo -> conclui com cena afterRecovery
    g.state.player = { ...def.targets.find(t => t.id === 'ziel-brunnen')!.at }
    const okArr = confirmDiscoveryArrival(g, def, 'ziel-brunnen')
    expect(okArr.ok).toBe(true)
    expect(okArr.stage).toBe('concluida')
    expect(okArr.firstTry).toBe(false)
    expect(okArr.lines).toEqual(def.variants[0].arrivalConfirm.B1.afterRecovery)
  })

  it('localiza ponto consultável próximo, respeita distância de NPC e gera prompts de viagem', () => {
    const deDef = makeGermanDiscovery()
    const frDef = makeFrenchDiscovery()
    const city = TEST_WORLD.cities['stadt-nord']
    const g = newGame(city.content, city.map, 'B1', { now: 1000 }, TEST_RPG)

    // Fora do raio
    g.state.player = { x: 15, z: 15 }
    expect(nearbyDiscoveryPoint(g, [deDef, frDef])).toBeNull()

    // Dentro do raio da fonte
    g.state.player = { x: deDef.sourcePoint.at.x + 1, z: deDef.sourcePoint.at.z }
    const near = nearbyDiscoveryPoint(g, [deDef, frDef])
    expect(near?.discovery.id).toBe('nord-karte')
    expect(near?.mode).toBe('source')

    // Ponto acoplado a NPC existente desloca-se para fora do TALK_RADIUS do NPC
    const npcPoint = { ...deDef.sourcePoint, at: { x: -14, z: -14 }, npcId: 'guia' }
    const adjusted = discoveryPointPosition(npcPoint, city.content, city.map)
    expect(isBlocked(city.map, adjusted)).toBe(false)
    expect(Math.hypot(adjusted.x - (-14), adjusted.z - (-14))).toBeGreaterThan(TALK_RADIUS)

    // Prompts de viagem: to-source ativo antes de iniciar, after-complete ativo só após concluir
    const beforePrompts = activeDiscoveryTravelPrompts([deDef, frDef], g.state.discoveries, 'stadt-nord')
    expect(beforePrompts.map(p => p.discoveryId)).toEqual(['sud-itineraire'])

    openDiscovery(g, deDef, { variantId: 'var-brunnen' })
    inspectDiscoverySource(g, deDef)
    submitDiscoveryChoice(g, deDef, 'ziel-brunnen')
    g.state.player = { ...deDef.targets.find(t => t.id === 'ziel-brunnen')!.at }
    confirmDiscoveryArrival(g, deDef, 'ziel-brunnen')
    const afterPrompts = activeDiscoveryTravelPrompts([deDef, frDef], g.state.discoveries, 'stadt-nord')
    expect(afterPrompts.map(p => p.discoveryId)).toEqual(['nord-karte', 'sud-itineraire'])
  })
})

describe('ajudas graduadas, palpite cego, anti-burla A1→B1 e vocabulário único', () => {
  it('glosa, dica, painel de vocabulário, palpite cego e A1 aberto → fechar → trocar para B1 geram apenas exposição', () => {
    const def = makeGermanDiscovery()
    const city = TEST_WORLD.cities['stadt-nord']

    // 1) Glosa em B1
    const gGloss = newGame(city.content, city.map, 'B1', { now: 1000 }, TEST_RPG)
    openDiscovery(gGloss, def, { variantId: 'var-brunnen' })
    inspectDiscoverySource(gGloss, def)
    expect(revealDiscoveryGloss(gGloss, def)).toBe(true)
    submitDiscoveryChoice(gGloss, def, 'ziel-brunnen')
    expect(gGloss.state.profile.de.leitura.demonstrado).toBe(0)
    expect(gGloss.state.profile.de.leitura.exposicao).toBe(1)

    // 2) Ajuda graduada (dica) em B1
    const gHint = newGame(city.content, city.map, 'B1', { now: 1000 }, TEST_RPG)
    openDiscovery(gHint, def, { variantId: 'var-brunnen' })
    inspectDiscoverySource(gHint, def)
    const hintRes = requestDiscoveryHint(gHint, def)
    expect(hintRes.ok).toBe(true)
    expect(hintRes.assisted).toBe(true)
    expect(hintRes.progress.hintUsed).toBe(true)
    expect(hintRes.hint?.text).toBe(def.variants[0].hint.B1.text)
    submitDiscoveryChoice(gHint, def, 'ziel-brunnen')
    expect(gHint.state.profile.de.leitura.demonstrado).toBe(0)
    expect(gHint.state.profile.de.leitura.exposicao).toBe(1)

    // 3) Consulta no painel de vocabulário + salvamento único com dedup
    const gPanel = newGame(city.content, city.map, 'B1', { now: 1000 }, TEST_RPG)
    openDiscovery(gPanel, def, { variantId: 'var-brunnen' })
    inspectDiscoverySource(gPanel, def)
    const word = def.lexicon!.de[0]
    const consulted = consultDiscoveryWord(gPanel, def, word, 'Am Steinbrunnen', false)
    expect(consulted.saved).toBe(false)
    expect(consulted.intervaloDias).toBe(0)
    expect(gPanel.state.profile.de.vocabulario.demonstrado).toBe(0)
    expect(gPanel.state.profile.de.vocabulario.exposicao).toBe(1)

    const saved1 = saveDiscoveryWord(gPanel, def, word, 'Am Steinbrunnen')
    expect(saved1.duplicate).toBe(false)
    expect(saved1.entry.saved).toBe(true)
    // Deduplicação por artigo/caixa
    const saved2 = saveDiscoveryWord(gPanel, def, { de: 'steinbrunnen', pt: 'fonte', re: 'Steinbrunnen' }, 'Outro')
    expect(saved2.duplicate).toBe(true)
    expect(saved2.entry.key).toBe(saved1.entry.key)
    expect(dueWords(gPanel.state.vocab, { lang: 'de', now: 1000 }).map(e => e.key)).toContain(saved1.entry.key)

    // Consulta durante tentativa impede demonstração autônoma em leitura
    submitDiscoveryChoice(gPanel, def, 'ziel-brunnen')
    expect(gPanel.state.profile.de.leitura.demonstrado).toBe(0)
    expect(gPanel.state.profile.de.leitura.exposicao).toBe(1)

    // Recuperação genuína na fila de vocabulário avança intervalo e credita apenas vocabulario
    const rev = review(gPanel.state.vocab, saved1.entry.key, 'recuperou', { now: 2000 })!
    expect(rev.intervaloDias).toBe(1)
    expect(rev.due).toBe(2000 + DAY_MS)
    gPanel.state.profile = applyEvidenceByLang(gPanel.state.profile, vocabReviewEvidence(rev, 'recuperou', 2000))
    expect(gPanel.state.profile.de.vocabulario.demonstrado).toBe(1)
    expect(gPanel.state.profile.de.leitura.demonstrado).toBe(0)

    // 4) Palpite cego em B1 e A2 (sem examinar a fonte nem ouvir áudio) -> escolha-guiada = 0 demonstrado
    for (const lv of ['A2', 'B1'] as const) {
      const gBlind = newGame(city.content, city.map, lv, { now: 1000 }, TEST_RPG)
      openDiscovery(gBlind, def, { variantId: 'var-brunnen' })
      const res = submitDiscoveryChoice(gBlind, def, 'ziel-brunnen')
      expect(res.ok).toBe(true)
      expect(res.evidences[0].assists).toContain('escolha-guiada')
      expect(gBlind.state.profile.de.leitura.demonstrado).toBe(0)
      expect(gBlind.state.profile.de.leitura.exposicao).toBe(1)
    }

    // 5) Anti-burla: abrir em A1 → fechar → trocar nível para B1 → inspecionar e acertar
    const gSwitch = newGame(city.content, city.map, 'A1', { now: 1000 }, TEST_RPG)
    openDiscovery(gSwitch, def, { variantId: 'var-brunnen' })
    gSwitch.state.level = 'B1'
    inspectDiscoverySource(gSwitch, def)
    const switchRes = submitDiscoveryChoice(gSwitch, def, 'ziel-brunnen')
    expect(switchRes.ok).toBe(true)
    expect(switchRes.evidences[0].assists).toContain('glosa')
    expect(gSwitch.state.profile.de.leitura.demonstrado).toBe(0)
    expect(gSwitch.state.profile.de.leitura.exposicao).toBe(1)

    // 6) Anti-burla inversa: abrir em B1 → espiar em A1 → voltar para B1
    const gPeek = newGame(city.content, city.map, 'B1', { now: 1000 }, TEST_RPG)
    openDiscovery(gPeek, def, { variantId: 'var-brunnen' })
    gPeek.state.level = 'A1'
    openDiscovery(gPeek, def)
    gPeek.state.level = 'B1'
    inspectDiscoverySource(gPeek, def)
    submitDiscoveryChoice(gPeek, def, 'ziel-brunnen')
    expect(gPeek.state.profile.de.leitura.demonstrado).toBe(0)
  })
})

describe('não-intercambialidade estrita: leitura ≠ escuta ≠ escrita ≠ fala ≠ vocabulário', () => {
  it('escuta só é creditada com !muted, audioOnly, !writtenSeen, MP3 real e clipe declarado na fonte', () => {
    const def = makeGermanDiscovery()
    const city = TEST_WORLD.cities['stadt-nord']
    const validClips = new Set(['nord-v1-b1', 'nord-v2-b1', 'hug-zjgggl'])

    // Caso 1: Mudo -> recusa escuta
    const gMuted = newGame(city.content, city.map, 'B1', { now: 1000 }, TEST_RPG)
    openDiscovery(gMuted, def, { variantId: 'var-brunnen' })
    expect(recordDiscoveryAudioPlayed(gMuted, def, 'nord-v1-b1', { muted: true, audioOnly: true, availableAudioIds: validClips })).toBe(false)

    // Caso 2: Sem MP3 no manifesto -> recusa escuta
    expect(recordDiscoveryAudioPlayed(gMuted, def, 'nord-v1-b1', { muted: false, audioOnly: true, availableAudioIds: new Set() })).toBe(false)

    // Caso 3: audioOnly false -> recusa escuta
    expect(recordDiscoveryAudioPlayed(gMuted, def, 'nord-v1-b1', { muted: false, audioOnly: false, availableAudioIds: validClips })).toBe(false)

    // Caso 4: Clipe alheio (de outro desafio ou de outra variante) -> recusa escuta
    expect(recordDiscoveryAudioPlayed(gMuted, def, 'hug-zjgggl', { muted: false, audioOnly: true, availableAudioIds: validClips })).toBe(false)
    expect(recordDiscoveryAudioPlayed(gMuted, def, 'nord-v2-b1', { muted: false, audioOnly: true, availableAudioIds: validClips })).toBe(false)

    // Caso 5: Texto exibido antes do áudio -> writtenSeen bloqueia escuta
    const gTextBefore = newGame(city.content, city.map, 'B1', { now: 1000 }, TEST_RPG)
    openDiscovery(gTextBefore, def, { variantId: 'var-brunnen' })
    recordDiscoveryTextPresented(gTextBefore, def)
    expect(recordDiscoveryAudioPlayed(gTextBefore, def, 'nord-v1-b1', { muted: false, audioOnly: true, availableAudioIds: validClips })).toBe(false)

    // Caso 6: Texto exibido DEPOIS do áudio invalida audioVerified -> cai para leitura
    const gTextAfter = newGame(city.content, city.map, 'B1', { now: 1000 }, TEST_RPG)
    openDiscovery(gTextAfter, def, { variantId: 'var-brunnen' })
    expect(recordDiscoveryAudioPlayed(gTextAfter, def, 'nord-v1-b1', { muted: false, audioOnly: true, availableAudioIds: validClips })).toBe(true)
    inspectDiscoverySource(gTextAfter, def)
    expect(getDiscoveryProgress(gTextAfter, def)?.audioVerified).toBeUndefined()
    submitDiscoveryChoice(gTextAfter, def, 'ziel-brunnen', { audio: { muted: false, audioOnly: true, availableAudioIds: validClips } })
    expect(gTextAfter.state.profile.de.escuta.demonstrado).toBe(0)
    expect(gTextAfter.state.profile.de.leitura.demonstrado).toBe(1)

    // Caso 7: A1 -> recusa escuta
    const gA1 = newGame(city.content, city.map, 'A1', { now: 1000 }, TEST_RPG)
    openDiscovery(gA1, def, { variantId: 'var-brunnen' })
    expect(recordDiscoveryAudioPlayed(gA1, def, 'nord-v1-a1', { muted: false, audioOnly: true, availableAudioIds: new Set(['nord-v1-a1']) })).toBe(false)

    // Caso 7b: Pedir dica após tocar áudio invalida escuta e derruba demonstrado
    const gHintAudio = newGame(city.content, city.map, 'B1', { now: 1000 }, TEST_RPG)
    openDiscovery(gHintAudio, def, { variantId: 'var-brunnen' })
    expect(recordDiscoveryAudioPlayed(gHintAudio, def, 'nord-v1-b1', { muted: false, audioOnly: true, availableAudioIds: validClips })).toBe(true)
    requestDiscoveryHint(gHintAudio, def)
    expect(getDiscoveryProgress(gHintAudio, def)?.audioVerified).toBeUndefined()
    submitDiscoveryChoice(gHintAudio, def, 'ziel-brunnen', { audio: { muted: false, audioOnly: true, availableAudioIds: validClips } })
    expect(gHintAudio.state.profile.de.escuta.demonstrado).toBe(0)
    expect(gHintAudio.state.profile.de.leitura.demonstrado).toBe(0)

    // Caso 8: Escuta genuína verificada -> credita EXCLUSIVAMENTE escuta (nunca leitura/escrita/fala/vocabulario)
    const gListen = newGame(city.content, city.map, 'B1', { now: 1000 }, TEST_RPG)
    openDiscovery(gListen, def, { variantId: 'var-brunnen' })
    expect(recordDiscoveryAudioPlayed(gListen, def, 'nord-v1-b1', { muted: false, audioOnly: true, availableAudioIds: validClips })).toBe(true)
    const res = submitDiscoveryChoice(gListen, def, 'ziel-brunnen', {
      audio: { muted: false, audioOnly: true, availableAudioIds: validClips },
    })
    expect(res.ok).toBe(true)
    expect(res.progress.resolvedMode).toBe('escuta')
    expect(res.evidences[0].skill).toBe('escuta')
    expect(res.evidences[0].modalidade).toBe('escuta-identificar')
    expect(gListen.state.profile.de.escuta.demonstrado).toBe(1)
    expect(gListen.state.profile.de.leitura.demonstrado).toBe(0)
    expect(gListen.state.profile.de.escrita.demonstrado).toBe(0)
    expect(gListen.state.profile.de.fala.demonstrado).toBe(0)
    expect(gListen.state.profile.de.vocabulario.demonstrado).toBe(0)
  })

  it('produção própria separa estritamente escrita vs fala, rejeita cópia literal da cena e não aceita fuzzy match', () => {
    const def = makeFrenchDiscovery()
    const city = TEST_WORLD.cities['ville-sud']

    // 1) Escrita válida com variação de caixa/pontuação/apóstrofo -> credita SOMENTE escrita
    const gWrite = newGame(city.content, city.map, 'B1', { now: 1000 }, TEST_RPG)
    openDiscovery(gWrite, def, { variantId: 'var-passerelle' })
    inspectDiscoverySource(gWrite, def)
    const resW = submitDiscoveryProduction(gWrite, def, "  l'itinéraire mène directement à la passerelle de fer!!! ", 'escrita')
    expect(resW.ok).toBe(true)
    expect(resW.rejectedAsCopy).toBe(false)
    expect(resW.progress.resolvedMode).toBe('escrita')
    expect(resW.evidences[0].skill).toBe('escrita')
    expect(resW.evidences[0].modalidade).toBe('escrita-curta')
    expect(gWrite.state.profile.fr.escrita.demonstrado).toBe(1)
    expect(gWrite.state.profile.fr.fala.demonstrado).toBe(0)
    expect(gWrite.state.profile.fr.leitura.demonstrado).toBe(0)
    expect(gWrite.state.profile.fr.escuta.demonstrado).toBe(0)
    expect(gWrite.state.profile.fr.vocabulario.demonstrado).toBe(0)

    // 2) Fala válida -> credita SOMENTE fala
    const gSpeak = newGame(city.content, city.map, 'B1', { now: 1000 }, TEST_RPG)
    openDiscovery(gSpeak, def, { variantId: 'var-passerelle' })
    inspectDiscoverySource(gSpeak, def)
    const resS = submitDiscoveryProduction(gSpeak, def, "Je m’oriente vers les lanternes de la passerelle", 'fala')
    expect(resS.ok).toBe(true)
    expect(resS.progress.resolvedMode).toBe('fala')
    expect(resS.evidences[0].skill).toBe('fala')
    expect(resS.evidences[0].modalidade).toBe('fala-livre')
    expect(gSpeak.state.profile.fr.fala.demonstrado).toBe(1)
    expect(gSpeak.state.profile.fr.escrita.demonstrado).toBe(0)
    expect(gSpeak.state.profile.fr.leitura.demonstrado).toBe(0)
    expect(gSpeak.state.profile.fr.escuta.demonstrado).toBe(0)
    expect(gSpeak.state.profile.fr.vocabulario.demonstrado).toBe(0)

    // 3) Rejeita cópia de título, cópia de fala da fonte e fuzzy match sem travar
    const gReject = newGame(city.content, city.map, 'B1', { now: 1000 }, TEST_RPG)
    openDiscovery(gReject, def, { variantId: 'var-passerelle' })
    inspectDiscoverySource(gReject, def)

    const copyTitle = submitDiscoveryProduction(gReject, def, 'Passerelle de fer', 'escrita')
    expect(copyTitle.ok).toBe(false)
    expect(copyTitle.rejectedAsCopy).toBe(true)
    expect(copyTitle.canRetry).toBe(true)
    expect(copyTitle.stage).toBe('fonte-aberta')

    const copySource = submitDiscoveryProduction(gReject, def, 'lanternes suspendues au-dessus du courant', 'fala')
    expect(copySource.ok).toBe(false)
    expect(copySource.rejectedAsCopy).toBe(true)
    expect(copySource.evidences[0].skill).toBe('fala')

    const fuzzy = submitDiscoveryProduction(gReject, def, "L'itinéraire mène directement à la passerelle de fer xyz", 'escrita')
    expect(fuzzy.ok).toBe(false)
    expect(fuzzy.rejectedAsCopy).toBe(false)
    expect(fuzzy.progress.wrongAttempts).toBe(3)
    expect(fuzzy.progress.firstTry).toBe(false)

    // Após erro, produção válida recupera a cena mas gera apenas exposição (demonstrado = 0)
    const recover = submitDiscoveryProduction(gReject, def, "L'itinéraire mène directement à la passerelle de fer.", 'escrita')
    expect(recover.ok).toBe(true)
    expect(recover.recovered).toBe(true)
    expect(gReject.state.profile.fr.escrita.demonstrado).toBe(0)
    expect(gReject.state.profile.fr.fala.demonstrado).toBe(0)
    expect(gReject.state.profile.fr.escrita.exposicao).toBeGreaterThan(1)
  })
})

describe('replay sem farm, idempotência de recompensas e persistência no save v3', () => {
  it('resetDiscoveryForNextVariant alterna variante sem farm de recompensa nem de proficiência no replay', () => {
    const def = makeGermanDiscovery()
    const city = TEST_WORLD.cities['stadt-nord']
    const g = newGame(city.content, city.map, 'B1', { now: 1000 }, TEST_RPG)

    // Conclui variante 1
    openDiscovery(g, def, { variantId: 'var-brunnen' })
    inspectDiscoverySource(g, def)
    // Reset bloqueado enquanto não concluída
    expect(resetDiscoveryForNextVariant(g, def).stage).toBe('fonte-aberta')
    expect(submitDiscoveryChoice(g, def, 'ziel-brunnen').rewardGranted).toBe(true)
    g.state.player = { ...def.targets.find(t => t.id === 'ziel-brunnen')!.at }
    expect(confirmDiscoveryArrival(g, def, 'ziel-brunnen').rewardGranted).toBe(true)
    expect(g.state.profile.de.leitura.demonstrado).toBe(1)
    const xpAfterFirst = g.state.hero.xp
    const itemsAfterFirst = { ...g.state.hero.items }

    // Troca para variante 2 (inédita): sem repagar recompensas RPG, mas pode demonstrar na nova variante
    const nextProg = resetDiscoveryForNextVariant(g, def)
    expect(nextProg.variantId).toBe('var-uhrturm')
    expect(nextProg.stage).toBe('nao-iniciada')
    expect(nextProg.rewarded).toEqual({ discover: true, arrival: true })
    expect(nextProg.completedVariants).toEqual(['var-brunnen'])

    openDiscovery(g, def)
    inspectDiscoverySource(g, def)
    const r2 = submitDiscoveryChoice(g, def, 'ziel-uhrturm')
    expect(r2.ok).toBe(true)
    expect(r2.rewardGranted).toBe(false)
    g.state.player = { ...def.targets.find(t => t.id === 'ziel-uhrturm')!.at }
    const a2 = confirmDiscoveryArrival(g, def, 'ziel-uhrturm')
    expect(a2.ok).toBe(true)
    expect(a2.rewardGranted).toBe(false)
    expect(g.state.hero.xp).toBe(xpAfterFirst)
    expect(g.state.hero.items).toEqual(itemsAfterFirst)
    expect(g.state.profile.de.leitura.demonstrado).toBe(2)

    // Replay de variante já concluída ('var-brunnen'): sem farm de RPG NEM de proficiência
    const replayProg = resetDiscoveryForNextVariant(g, def, 'var-brunnen')
    expect(replayProg.variantId).toBe('var-brunnen')
    openDiscovery(g, def)
    inspectDiscoverySource(g, def)
    const rReplay = submitDiscoveryChoice(g, def, 'ziel-brunnen')
    expect(rReplay.ok).toBe(true)
    expect(rReplay.rewardGranted).toBe(false)
    expect(rReplay.evidences[0].assists).toContain('escolha-guiada')
    expect(g.state.profile.de.leitura.demonstrado).toBe(2) // não subiu!

    // alreadyRewardedIfFlag impede pagamento duplicado mesmo em progresso novo
    const gFlag = newGame(city.content, city.map, 'B1', { now: 2000 }, TEST_RPG)
    gFlag.state.flags.push('nord-karte:legacy-discover', 'nord-karte:legacy-arrival')
    openDiscovery(gFlag, def, { variantId: 'var-brunnen' })
    inspectDiscoverySource(gFlag, def)
    expect(submitDiscoveryChoice(gFlag, def, 'ziel-brunnen').rewardGranted).toBe(false)
    gFlag.state.player = { ...def.targets.find(t => t.id === 'ziel-brunnen')!.at }
    expect(confirmDiscoveryArrival(gFlag, def, 'ziel-brunnen').rewardGranted).toBe(false)
    expect(gFlag.state.hero.xp).toBe(0)
  })

  it('save v3 preserva discoveries junto com orders, world e diary; migração v1→v3 e parcial é conservadora', () => {
    const def = makeGermanDiscovery()
    const city = TEST_WORLD.cities['stadt-nord']

    // 1) Migração v1 -> v3
    const legacyV1 = migrate(JSON.stringify({
      lex: { 'der Turm': { heard: 2, understood: 1, said: 0, last: 5 } },
    }))
    expect(legacyV1.v).toBe(SAVE_VERSION)
    expect(legacyV1.discoveries).toBeUndefined()

    // 2) Save v3 completo preservando orders, world, diary e discoveries sem interferência
    const g = newGame(city.content, city.map, 'B1', { now: 1000 }, TEST_RPG)
    openDiscovery(g, def, { variantId: 'var-uhrturm' })
    inspectDiscoverySource(g, def)
    submitDiscoveryChoice(g, def, 'ziel-uhrturm')

    // (#21) world/diary seguem o schema tipado do mundo não linear (CityProgress e DiaryStore).
    const existingWorld = { freiburg: { flags: ['devolvido'], completedStorylets: ['s1'], npcMemory: {} } }
    const existingDiary = { v: 1 as const, entries: [{ id: 'd1', city: 'freiburg', kind: 'fato' as const, title: 'nota', detail: 'nota', t: 900 }] }
    const existingOrders = {
      'ord-1': {
        orderId: 'ord-1',
        variantId: 'v1',
        stage: 'pista-lida' as const,
        inspectedOptions: [],
        clueConsultCount: 1,
        wrongAttempts: 0,
        mistakes: 0,
        firstTry: true,
        deliveredFirstTry: false,
        clueAssists: [],
        counterAssists: [],
        audioVerified: {},
        writtenSeen: { clue: true },
        rewarded: { clue: true },
        completedVariants: [],
        updatedAt: 900,
      },
    }

    const raw = saveV({
      visitas: 3,
      lenaAmiga: true,
      hero: g.state.hero,
      level: g.state.level,
      profile: g.state.profile,
      vocab: g.state.vocab,
      world: existingWorld,
      diary: existingDiary,
      orders: existingOrders,
      discoveries: g.state.discoveries,
    })

    const parsed = JSON.parse(raw) as { v: number }
    expect(parsed.v).toBe(3)

    const migrated = migrate(raw, { defaultLang: 'de', now: 2000 })
    expect(migrated.v).toBe(SAVE_VERSION)
    expect(migrated.orders?.['ord-1']?.stage).toBe('pista-lida')
    expect(migrated.world?.freiburg?.completedStorylets).toEqual(['s1'])
    expect(migrated.diary).toEqual(existingDiary)
    expect(migrated.discoveries?.['nord-karte']?.stage).toBe('destino-descoberto')
    expect(migrated.discoveries?.['nord-karte']?.chosenTargetId).toBe('ziel-uhrturm')
    expect(migrated.discoveries?.['nord-karte']?.rewarded.discover).toBe(true)

    const restored = restoreDiscoveries(migrated.discoveries, [def])
    expect(discoveryRewardFlags([def], restored, 'stadt-nord')).toContain('nord-karte:descoberto')

    const gReloaded = newGame(city.content, city.map, 'B1', {
      hero: migrated.hero,
      profile: migrated.profile,
      vocab: migrated.vocab,
      discoveries: restored,
      now: 2500,
    }, TEST_RPG)
    expect(getActiveDiscoveryVariant(def, getDiscoveryProgress(gReloaded, def)).id).toBe('var-uhrturm')
    gReloaded.state.player = { ...def.targets.find(t => t.id === 'ziel-uhrturm')!.at }
    const arr = confirmDiscoveryArrival(gReloaded, def, 'ziel-uhrturm')
    expect(arr.ok).toBe(true)
    expect(arr.stage).toBe('concluida')
    expect(arr.firstTry).toBe(true)

    // 3) Normalização conservadora de save parcial/corrompido
    const partialMid = normalizeDiscoveryProgress({
      discoveryId: 'nord-karte',
      variantId: 'var-brunnen',
      stage: 'fonte-aberta',
      audioVerified: 'nord-v1-b1',
      // sem assists, sem firstTry, sem writtenSeen
    })!
    expect(partialMid.firstTry).toBe(false)
    expect(partialMid.assists).toContain('escolha-guiada')
    expect(partialMid.writtenSeen).toBe(true)
    expect(partialMid.audioVerified).toBeUndefined()

    const partialCompleted = normalizeDiscoveryProgress({
      discoveryId: 'nord-karte',
      variantId: 'var-brunnen',
      stage: 'concluida',
      chosenTargetId: 'ziel-brunnen',
      // rewarded ausente!
    })!
    expect(partialCompleted.rewarded).toEqual({ discover: true, arrival: true })

    // Dica usada em save corrompido invalida escuta e adiciona 'seta'
    const corruptedHintAudio = normalizeDiscoveryProgress({
      discoveryId: 'nord-karte',
      variantId: 'var-brunnen',
      stage: 'fonte-aberta',
      hintUsed: true,
      firstTry: true,
      assists: [],
      writtenSeen: false,
      audioVerified: 'nord-v1-b1',
    })!
    expect(corruptedHintAudio.writtenSeen).toBe(true)
    expect(corruptedHintAudio.audioVerified).toBeUndefined()
    expect(corruptedHintAudio.assists).toContain('seta')

    // Save válido em modo somente-áudio preserva audioVerified e writtenSeen: false
    const validAudioSave = normalizeDiscoveryProgress({
      discoveryId: 'nord-karte',
      variantId: 'var-brunnen',
      stage: 'fonte-aberta',
      inspectedSource: false,
      inspectedTargets: [],
      hintUsed: false,
      wrongAttempts: 0,
      wrongArrivals: 0,
      firstTry: true,
      resolvedFirstTry: false,
      assists: [],
      writtenSeen: false,
      audioVerified: 'nord-v1-b1',
      rewarded: {},
      completedVariants: [],
      updatedAt: 1000,
    })!
    expect(validAudioSave.writtenSeen).toBe(false)
    expect(validAudioSave.audioVerified).toBe('nord-v1-b1')
    expect(validAudioSave.firstTry).toBe(true)

    // Rejeita chaves de prototype pollution
    const cleanMap = normalizeDiscoveriesMap(JSON.parse('{"__proto__":{"stage":"concluida"},"constructor":{"stage":"concluida"},"nord-karte":{"stage":"fonte-aberta","variantId":"var-brunnen"}}'))
    expect(Object.keys(cleanMap)).toEqual(['nord-karte'])

    // Variante removida do catálogo reabre conservadoramente sem demonstrar
    const restoredOrphan = restoreDiscoveries({
      'nord-karte': {
        discoveryId: 'nord-karte',
        variantId: 'variante-apagada',
        stage: 'fonte-aberta',
        firstTry: true,
        assists: [],
        writtenSeen: false,
      },
    }, [def])
    expect(restoredOrphan['nord-karte'].stage).toBe('nao-iniciada')
    expect(restoredOrphan['nord-karte'].firstTry).toBe(false)
    expect(restoredOrphan['nord-karte'].assists).toContain('escolha-guiada')
  })
})

describe('auditoria anti-clique-cego auditDiscoveriesFirstButton compatível com #49', () => {
  it('aprova descobertas contrastantes sem vazamento de gabarito; 1º botão erra e nunca demonstra', () => {
    const discoveries = [makeGermanDiscovery(), makeFrenchDiscovery()]
    const snapshots: VisaoDescoberta[] = []
    const violacoes: string[] = []

    const resultados = auditDiscoveriesFirstButton(discoveries, TEST_WORLD, LEVELS, {
      rpg: TEST_RPG,
      aoObservarVisao: (v) => {
        snapshots.push(v)
        violacoes.push(...auditarIsolamentoVisaoDescoberta(v))
      },
    })

    // 2 descobertas × 3 níveis × 2 variantes × 2 estratégias = 24 execuções
    expect(resultados).toHaveLength(24)
    expect(temRegressao(resultados)).toBe(false)
    expect(resultados.every(r => r.classificacao === 'ok')).toBe(true)

    // Todos os snapshots são congelados e livres de qualquer campo de gabarito
    expect(snapshots).toHaveLength(12)
    expect(violacoes).toEqual([])
    for (const snap of snapshots) {
      expect(Object.isFrozen(snap)).toBe(true)
      expect(Object.isFrozen(snap.alvos)).toBe(true)
      for (const prop of PROPRIEDADES_GABARITO_DESCOBERTA) {
        expect(prop in snap).toBe(false)
        for (const alvo of snap.alvos) expect(prop in alvo).toBe(false)
      }
    }

    // `primeiro-botao` nunca gera demonstrado > 0 e falha em pelo menos 1 variante por descoberta/nível
    const primeiros = resultados.filter(r => r.estrategia === 'primeiro-botao')
    expect(primeiros.every(r => r.evidencia.demonstradoTotal === 0)).toBe(true)
    for (const def of discoveries) {
      for (const lv of LEVELS) {
        const sub = primeiros.filter(r => r.grupoContrastante === `descoberta:${def.id}` && r.nivel === lv)
        expect(sub.some(r => r.erros > 0 && r.resultado === 'errou-sem-concluir')).toBe(true)
      }
    }

    // `segue-pista` resolve todas as variantes com 0 erros, persistência real e evidência demonstrada em A2/B1
    const pistas = resultados.filter(r => r.estrategia === 'segue-pista')
    expect(pistas.every(r => r.resultado === 'cumpriu-objetivo' && r.erros === 0 && r.persistiuNoSave)).toBe(true)
    expect(pistas.filter(r => r.nivel === 'A1').every(r => r.evidencia.demonstradoTotal === 0)).toBe(true)
    expect(pistas.filter(r => r.nivel !== 'A1').every(r => r.evidencia.demonstradoTotal === 1)).toBe(true)
  })

  it('teste positivo de mutação: quebrar contraste (todas aceitam índice 0) ou quebrar pista dispara regressao', () => {
    // Mutação 1: todas as variantes aceitam o alvo de índice 0 -> primeiro-botao passa em todas -> regressao!
    const mutZero = makeGermanDiscovery()
    for (const v of mutZero.variants) v.correctTargetId = mutZero.targets[0].id
    const resMutZero = auditDiscoveriesFirstButton([mutZero], TEST_WORLD, ['B1'], { rpg: TEST_RPG })
    expect(temRegressao(resMutZero)).toBe(true)
    expect(resMutZero.every(r => r.classificacao === 'regressao')).toBe(true)

    // Mutação 2: texto da fonte contradiz o gabarito -> segue-pista falha -> regressao!
    const mutBrokenClue = makeFrenchDiscovery()
    mutBrokenClue.variants[0].source.B1.lines = [
      { text: 'Va au kiosque vert octogonal entouré de tilleuls.', pt: 'Vá ao coreto verde.' },
    ]
    const resMutClue = auditDiscoveriesFirstButton([mutBrokenClue], TEST_WORLD, ['B1'], { rpg: TEST_RPG })
    expect(temRegressao(resMutClue)).toBe(true)
    expect(resMutClue.every(r => r.classificacao === 'regressao')).toBe(true)

    // Prova positiva do auditor de isolamento de visão
    const leaked = auditarIsolamentoVisaoDescoberta({
      correctTargetId: 'ziel-brunnen',
      alvos: [{ indice: 0, id: 'a', ok: true, producoes: ['x'] }],
    })
    expect(leaked).toEqual(expect.arrayContaining([
      'visaoDescoberta.correctTargetId',
      'visaoDescoberta.alvos[0].ok',
      'visaoDescoberta.alvos[0].producoes',
    ]))
  })
})
