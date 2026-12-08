import type { MapData } from '../core/map.ts'
// Testes unitários sem navegador para a UI de descobertas orientadas a dados (issue #96).
// Usa exclusivamente fixtures declarativas de `DiscoveryDef` — comprova por construção
// que painel, controlador, estação, minimapa e ponte de save são 100% genéricos.
import { describe, expect, it } from 'vitest'
import { DESAFIO_BARCO } from '../content/desafios.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { world } from '../content/world.ts'
import {
  activeDiscoveryDestination,
  confirmDiscoveryArrival,
  consultDiscoveryWord,
  inspectDiscoverySource,
  inspectDiscoveryTarget,
  nearbyDiscoveryArrival,
  nearbyDiscoveryPoint,
  openDiscovery,
  saveDiscoveryWord,
  submitDiscoveryChoice,
  validateDiscoveryDef,
  type DiscoveryArtwork,
  type DiscoveryDef,
} from '../core/descobertas.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { nearbyOrderPoint } from '../core/encomendas.ts'
import { newGame, step, walkTo } from '../core/game.ts'
import { dist, isBlocked } from '../core/map.ts'
import { getLangProfile } from '../core/pedagogia.ts'
import type { Vec } from '../core/types.ts'
import {
  createDiscoveryController,
  renderDiscoveriesListHtml,
  renderDiscoveryArtworkSvg,
  renderDiscoveryPanelHtml,
  type DiscoverySpeechRecognition,
} from './descobertas.ts'
import { createMinimap, desenharMapaGrande } from './minimapa.ts'
import { renderForecastCard } from './missao.ts'
import {
  captureMemory,
  loadSavedMemory,
  resetCityVisit,
  savedWords,
  serializeSavedMemory,
} from './pedagogia-bridge.ts'
import { hasPracticeFare, renderStationHtml } from './trem.ts'
import type { OpenVocabRequest } from './vocab.ts'

function makeArtwork(color: string, alt: string): DiscoveryArtwork {
  return {
    viewBox: '0 0 120 80',
    alt,
    background: '#f4ecd8',
    layers: [
      { kind: 'rect', attrs: { x: 6, y: 6, width: 108, height: 68, rx: 6, fill: '#fbf5ea', stroke: '#4a3b2c', 'stroke-width': 2 } },
      { kind: 'circle', attrs: { cx: 60, cy: 40, r: 16, fill: color } },
    ],
  }
}

function findWalkable(map: MapData, base: Vec): Vec {
  if (!isBlocked(map, base)) return { ...base }
  for (let r = 1; r <= 8; r++) {
    for (let i = 0; i < 8; i++) {
      const p = { x: Math.round(base.x + Math.cos(i * Math.PI / 4) * r), z: Math.round(base.z + Math.sin(i * Math.PI / 4) * r) }
      if (!isBlocked(map, p)) return p
    }
  }
  return { ...map.anchors.start }
}

function makeFixtureDiscoveryDe(): DiscoveryDef {
  const srcAt = findWalkable(freiburgMapa, { x: 2, z: 2 })
  const t1At = findWalkable(freiburgMapa, { x: 6, z: -2 })
  const t2At = findWalkable(freiburgMapa, { x: -6, z: 2 })
  const t3At = findWalkable(freiburgMapa, { x: 0, z: 8 })
  return {
    id: 'fixture-mapa-de',
    title: 'Historische Platzskizze',
    summary: 'Interpretar pistas em alemão num esboço histórico para encontrar um dos três marcos.',
    lang: 'de',
    challengeId: 'fixture-mapa-de-descoberta',
    pedagogy: {
      title: 'Esboço histórico da praça (alemão)',
      vocabAlvo: ['der Brunnen', 'die Uhr', 'die Brücke'],
    },
    sourcePoint: {
      cityId: 'freiburg',
      at: srcAt,
      label: 'Kartentisch am Platz',
      propKind: 'mapa',
      actionLabel: 'Examinar esboço antigo',
    },
    targets: [
      {
        id: 'alvo-fonte',
        title: 'Steinbrunnen',
        subtitle: 'Am Ostbogen',
        at: t1At,
        featureLabel: 'fonte de pedra com leão',
        artwork: makeArtwork('#3c8dad', 'Steinbrunnen mit Löwenkopf'),
        caption: { text: 'Alter Steinbrunnen mit klarem Wasser.', pt: 'Antiga fonte de pedra com água clara.' },
        description: {
          text: 'Ein runder Steinbrunnen mit bronzenem Löwenkopf und zwei Granitstufen.',
          pt: 'Uma fonte redonda de pedra com cabeça de leão de bronze e dois degraus de granito.',
        },
        inspect: {
          A1: { text: 'Hier steht der Steinbrunnen.', pt: 'Aqui fica a fonte de pedra.' },
          A2: { text: 'Der Steinbrunnen trägt einen Löwenkopf.', pt: 'A fonte de pedra traz uma cabeça de leão.' },
          B1: { text: 'Am Ostbogen sprudelt der alte Steinbrunnen über zwei Granitstufen.', pt: 'No arco leste jorra a antiga fonte de pedra sobre dois degraus de granito.' },
        },
        arrivalScene: {
          A1: { speaker: 'Placa', lines: [{ text: 'Willkommen am Steinbrunnen.', pt: 'Bem-vindo à fonte de pedra.' }] },
          A2: { speaker: 'Placa', lines: [{ text: 'Du stehst vor dem alten Steinbrunnen.', pt: 'Você está diante da antiga fonte de pedra.' }] },
          B1: { speaker: 'Placa', lines: [{ text: 'Die zwei Granitstufen bestätigen den Steinbrunnen am Ostbogen.', pt: 'Os dois degraus de granito confirmam a fonte de pedra no arco leste.' }] },
        },
        arrivalLabel: 'Confirmar chegada no Steinbrunnen',
      },
      {
        id: 'alvo-torre',
        title: 'Glockenturm',
        subtitle: 'Am Nordrand',
        at: t2At,
        featureLabel: 'torre do sino com mostrador azul',
        artwork: makeArtwork('#c79a3b', 'Glockenturm mit blauer Uhr'),
        caption: { text: 'Hoher Glockenturm mit großer Uhr.', pt: 'Torre alta do sino com relógio grande.' },
        description: {
          text: 'Ein schlanker Glockenturm mit blauem Zifferblatt und goldener Wetterfahne.',
          pt: 'Uma torre esguia com mostrador azul e cata-vento dourado.',
        },
        inspect: {
          A1: { text: 'Das ist der Glockenturm.', pt: 'Esta é a torre do sino.' },
          A2: { text: 'Der Glockenturm zeigt die Stunde an.', pt: 'A torre do sino marca a hora.' },
          B1: { text: 'Über den Dächern ragt der Glockenturm mit blauem Zifferblatt.', pt: 'Acima dos telhados ergue-se a torre do sino com mostrador azul.' },
        },
        arrivalScene: {
          A1: { speaker: 'Placa', lines: [{ text: 'Willkommen am Glockenturm.', pt: 'Bem-vindo à torre do sino.' }] },
          A2: { speaker: 'Placa', lines: [{ text: 'Hier schlägt der alte Glockenturm.', pt: 'Aqui toca a antiga torre do sino.' }] },
          B1: { speaker: 'Placa', lines: [{ text: 'Das blaue Zifferblatt bestätigt den Glockenturm.', pt: 'O mostrador azul confirma a torre do sino.' }] },
        },
      },
      {
        id: 'alvo-ponte',
        title: 'Holzbrücke',
        subtitle: 'Am Westkanal',
        at: t3At,
        featureLabel: 'ponte de madeira sobre o canal',
        artwork: makeArtwork('#8c5b3f', 'Holzbrücke über dem Kanal'),
        caption: { text: 'Schmale Holzbrücke über den Kanal.', pt: 'Ponte estreita de madeira sobre o canal.' },
        description: {
          text: 'Eine gewölbte Holzbrücke mit dunklem Geländer über dem Westkanal.',
          pt: 'Uma ponte arqueada de madeira com corrimão escuro sobre o canal oeste.',
        },
        inspect: {
          A1: { text: 'Dort liegt die Holzbrücke.', pt: 'Ali fica a ponte de madeira.' },
          A2: { text: 'Die Holzbrücke führt über den Kanal.', pt: 'A ponte de madeira passa sobre o canal.' },
          B1: { text: 'Mit dunklem Geländer überspannt die Holzbrücke den Westkanal.', pt: 'Com corrimão escuro a ponte de madeira atravessa o canal oeste.' },
        },
        arrivalScene: {
          A1: { speaker: 'Placa', lines: [{ text: 'Willkommen an der Holzbrücke.', pt: 'Bem-vindo à ponte de madeira.' }] },
          A2: { speaker: 'Placa', lines: [{ text: 'Unter dir knarrt die Holzbrücke.', pt: 'Sob você range a ponte de madeira.' }] },
          B1: { speaker: 'Placa', lines: [{ text: 'Das dunkle Geländer bestätigt die Holzbrücke.', pt: 'O corrimão escuro confirma a ponte de madeira.' }] },
        },
      },
    ],
    variants: [
      {
        id: 'var-fonte',
        correctTargetId: 'alvo-fonte',
        summary: 'Localizar a fonte de pedra pelo leão de bronze',
        source: {
          A1: {
            speaker: 'Archiv',
            heading: 'Skizze Nr. 1',
            lines: [{ text: 'Suche das Wasser am Steinbrunnen mit Löwenkopf.', pt: 'Procure a água na fonte de pedra com cabeça de leão.' }],
          },
          A2: {
            speaker: 'Archiv',
            heading: 'Notiz Nr. 1',
            lines: [{ text: 'Gehe nicht zum Glockenturm, sondern zum alten Steinbrunnen mit klarem Wasser.', pt: 'Não vá à torre do sino, mas sim à antiga fonte de pedra com água clara.' }],
          },
          B1: {
            speaker: 'Archiv',
            heading: 'Chronik Nr. 1',
            lines: [{ text: 'Folge dem Ostbogen bis zu den zwei Granitstufen mit dem bronzenen Löwenkopf.', pt: 'Siga o arco leste até os dois degraus de granito com a cabeça de leão de bronze.' }],
          },
        },
        hint: {
          A1: { text: 'Tipp: Dort fließt klares Wasser.', pt: 'Dica: Ali corre água clara.' },
          A2: { text: 'Hinweis: Achte auf den Löwenkopf am Ostbogen.', pt: 'Dica: Repare na cabeça de leão no arco leste.' },
          B1: { text: 'Spur: Zwei Granitstufen umgeben das Wasserbecken.', pt: 'Pista: Dois degraus de granito cercam a bacia.' },
        },
        wrongFeedback: {
          A1: { text: 'Nein, hier fließt kein Wasser.', pt: 'Não, aqui não corre água.' },
          A2: { text: 'Das passt noch nicht: die Notiz nennt klares Wasser.', pt: 'Ainda não combina: a nota menciona água clara.' },
          B1: { text: 'Prüfe die Chronik erneut: gesucht werden zwei Granitstufen.', pt: 'Confira a crônica: buscam-se dois degraus de granito.' },
        },
        wrongTargetFeedback: {
          'alvo-torre': {
            A1: { text: 'Das ist die Uhr am Turm, nicht das Wasser.', pt: 'Esse é o relógio na torre, não a água.' },
            A2: { text: 'Der Glockenturm steht im Norden, aber die Spur zeigt nach Osten.', pt: 'A torre fica ao norte, mas a pista aponta para leste.' },
            B1: { text: 'Am Glockenturm fehlen der bronzene Löwenkopf und die Granitstufen.', pt: 'Na torre faltam a cabeça de leão de bronze e os degraus de granito.' },
          },
        },
        rightFeedback: {
          A1: { text: 'Genau! Der Weg führt zum Steinbrunnen.', pt: 'Exato! O caminho leva à fonte de pedra.' },
          A2: { text: 'Richtig erkannt! Geh jetzt zum Steinbrunnen.', pt: 'Reconhecido certo! Vá agora à fonte de pedra.' },
          B1: { text: 'Stimmt genau: die Chronik verweist auf den Steinbrunnen am Ostbogen.', pt: 'Bate certinho: a crônica aponta para a fonte de pedra no arco leste.' },
        },
        arrivalConfirm: {
          A1: {
            speaker: 'Archiv',
            firstTry: [{ text: 'Super! Du hast den Steinbrunnen sofort gefunden.', pt: 'Ótimo! Você achou a fonte de pedra de primeira.' }],
            afterRecovery: [{ text: 'Gut gemacht! Nach dem zweiten Blick bist du am Steinbrunnen.', pt: 'Muito bem! Depois do segundo olhar você chegou à fonte de pedra.' }],
          },
          A2: {
            speaker: 'Archiv',
            firstTry: [{ text: 'Stark! Du hast die Notiz beim ersten Versuch gelöst.', pt: 'Mandou bem! Você resolveu a nota na primeira tentativa.' }],
            afterRecovery: [{ text: 'Sehr schön! Mit der Korrektur bist du richtig angekommen.', pt: 'Muito bom! Com a correção você chegou ao lugar certo.' }],
          },
          B1: {
            speaker: 'Archiv',
            firstTry: [{ text: 'Beeindruckend: ohne Umweg hast du den Ort aus der Chronik bestätigt.', pt: 'Impressionante: sem desvio você confirmou o local da crônica.' }],
            afterRecovery: [{ text: 'Nach dem zweiten Blick bestätigt der Löwenkopf dein Ziel.', pt: 'Após o segundo olhar a cabeça de leão confirma seu destino.' }],
          },
        },
        producoes: {
          A1: ['Ich gehe zum Steinbrunnen.'],
          A2: ['Mein Ziel ist der alte Steinbrunnen.'],
          B1: ['Die Chronik beschreibt den Brunnen am Ostbogen.'],
        },
      },
      {
        id: 'var-torre',
        correctTargetId: 'alvo-torre',
        summary: 'Localizar a torre do sino pelo mostrador azul',
        source: {
          A1: {
            speaker: 'Archiv',
            heading: 'Skizze Nr. 2',
            lines: [{ text: 'Suche die große Uhr am hohen Glockenturm.', pt: 'Procure o relógio grande na torre alta do sino.' }],
          },
          A2: {
            speaker: 'Archiv',
            heading: 'Notiz Nr. 2',
            lines: [{ text: 'Gehe nicht zum Steinbrunnen, sondern zum Glockenturm im Norden.', pt: 'Não vá à fonte de pedra, mas sim à torre do sino ao norte.' }],
          },
          B1: {
            speaker: 'Archiv',
            heading: 'Chronik Nr. 2',
            lines: [{ text: 'Richte deinen Blick nach Norden auf das blaue Zifferblatt unter der goldenen Wetterfahne.', pt: 'Volte o olhar ao norte para o mostrador azul sob o cata-vento dourado.' }],
          },
        },
        hint: {
          A1: { text: 'Tipp: Dort zeigt eine Uhr die Zeit.', pt: 'Dica: Ali um relógio mostra a hora.' },
          A2: { text: 'Hinweis: Schau nach Norden auf die große Uhr.', pt: 'Dica: Olhe para o norte para o relógio grande.' },
          B1: { text: 'Spur: Das blaue Zifferblatt glänzt hoch am Nordrand.', pt: 'Pista: O mostrador azul brilha alto na borda norte.' },
        },
        wrongFeedback: {
          A1: { text: 'Nein, hier gibt es keine Uhr.', pt: 'Não, aqui não há relógio.' },
          A2: { text: 'Das passt nicht: gesucht wird der hohe Turm im Norden.', pt: 'Não combina: busca-se a torre alta ao norte.' },
          B1: { text: 'Prüfe die Chronik: entscheidend ist das blaue Zifferblatt.', pt: 'Confira a crônica: o decisivo é o mostrador azul.' },
        },
        rightFeedback: {
          A1: { text: 'Genau! Der Glockenturm ist richtig.', pt: 'Exato! A torre do sino está certa.' },
          A2: { text: 'Richtig! Lauf jetzt hinüber zum Glockenturm.', pt: 'Certo! Vá agora até a torre do sino.' },
          B1: { text: 'Korrekt gedeutet: das blaue Zifferblatt gehört zum Glockenturm.', pt: 'Interpretado corretamente: o mostrador azul pertence à torre do sino.' },
        },
        arrivalConfirm: {
          A1: {
            speaker: 'Archiv',
            firstTry: [{ text: 'Toll! Du hast den Glockenturm sofort gefunden.', pt: 'Demais! Você achou a torre do sino de primeira.' }],
            afterRecovery: [{ text: 'Geschafft! Jetzt stehst du am Glockenturm.', pt: 'Conseguiu! Agora você está na torre do sino.' }],
          },
          A2: {
            speaker: 'Archiv',
            firstTry: [{ text: 'Klasse! Auf Anhieb den Glockenturm erkannt.', pt: 'Excelente! Reconheceu a torre do sino de cara.' }],
            afterRecovery: [{ text: 'Wunderbar! Nach der Korrektur passt der Glockenturm.', pt: 'Maravilha! Após a correção a torre do sino encaixa.' }],
          },
          B1: {
            speaker: 'Archiv',
            firstTry: [{ text: 'Vorbildlich: direkt bis unter die goldene Wetterfahne navigiert.', pt: 'Exemplar: navegou direto até sob o cata-vento dourado.' }],
            afterRecovery: [{ text: 'Endlich da: nach dem Umweg bestätigt die Glocke dein Ziel.', pt: 'Enfim chegou: após o desvio o sino confirma seu destino.' }],
          },
        },
        producoes: {
          A1: ['Ich gehe zum Glockenturm.'],
          A2: ['Mein Ziel ist der hohe Glockenturm.'],
          B1: ['Die Chronik führt mich direkt zum Glockenturm im Norden.'],
        },
      },
    ],
    lexicon: {
      de: [
        { de: 'der Steinbrunnen', pt: 'a fonte de pedra', re: 'Steinbrunnen' },
        { de: 'der Glockenturm', pt: 'a torre do sino', re: 'Glockenturm' },
        { de: 'die Granitstufen', pt: 'os degraus de granito', re: 'Granitstufen' },
      ],
    },
    actions: {
      inspectSourceLabel: 'Examinar esboço',
      inspectTargetPrompt: {
        A1: { text: 'Ort ansehen', pt: 'Ver lugar' },
        A2: { text: 'Detail prüfen', pt: 'Verificar detalhe' },
        B1: { text: 'Beschreibung lesen', pt: 'Ler descrição' },
      },
      hintLabel: 'Pedir dica',
      chooseLabel: 'Escolher destino',
      productionPlaceholder: 'Escreva o destino em alemão…',
      arrivalActionLabel: 'Confirmar chegada',
      retryHint: 'Releia o detalhe concreto na fonte e tente novamente.',
    },
    discoverReward: {
      reward: { xp: 15 },
      flags: ['fixture-de:descoberto'],
    },
    arrivalReward: {
      reward: { xp: 25 },
      flags: ['fixture-de:concluido'],
    },
    travelPrompts: [
      {
        fromCity: 'freiburg',
        toCity: 'strasbourg',
        when: 'after-complete',
        title: 'Pista do esboço em Strasbourg',
        summary: 'A anotação no verso do esboço menciona um encontro em francês em Strasbourg.',
        replayFareIfBroke: true,
      },
    ],
  }
}

// Dublê leve de painel HTML para exercitar callbacks reais do controlador sem navegador.
interface FakeButton {
  dataset: Record<string, string>
  textContent: string
  classList: { add: (c: string) => void; remove: (c: string) => void; classes: Set<string> }
  closest?: (sel: string) => { dataset: Record<string, string> } | null
  onclick?: () => void
}

interface FakeForm {
  input: { value: string }
  querySelector: (sel: string) => { value: string } | null
  onsubmit?: (e: { preventDefault: () => void }) => void
}

class FakePanel {
  innerHTML = ''
  hidden = true
  buttons: FakeButton[] = []
  form: FakeForm | null = null

  private parseAttrs(tag: string): Record<string, string> {
    return Object.fromEntries(
      [...tag.matchAll(/data-([\w-]+)="([^"]*)"/g)]
        .map(([, k, v]) => [k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()), v]),
    )
  }

  querySelector(selector: string) {
    if (selector === '[data-discovery-form="production"]') {
      if (!this.innerHTML.includes('data-discovery-form="production"')) {
        this.form = null
        return null
      }
      const input = { value: '' }
      const f: FakeForm = {
        input,
        querySelector: (s: string) => (s === 'input[name="t"]' ? input : null),
      }
      this.form = f
      return f
    }
    return null
  }

  querySelectorAll(selector: string) {
    if (selector === '.vocab-alvo') {
      const result: FakeButton[] = [...this.innerHTML.matchAll(/<button\b([^>]*)>([^<]*)<\/button>/g)]
        .filter(m => m[1].includes('vocab-alvo'))
        .map(m => {
          const classes = new Set<string>()
          return {
            dataset: this.parseAttrs(m[1]),
            textContent: m[2],
            classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c), classes },
            closest: () => ({ dataset: { vocabLang: 'de' } }),
          }
        })
      this.buttons = this.buttons.filter(b => !b.dataset.vocab)
      this.buttons.push(...result)
      return result
    }
    const match = /^\[(data-[\w-]+)="([^"]+)"\]$/.exec(selector)
    if (!match) return []
    const [, attr, val] = match
    const camel = attr.slice(5).replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
    const result: FakeButton[] = [...this.innerHTML.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)]
      .filter(m => m[1].includes(`${attr}="${val}"`))
      .map(m => {
        const classes = new Set<string>()
        return {
          dataset: this.parseAttrs(m[1]),
          textContent: m[2].replace(/<[^>]+>/g, '').trim(),
          classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c), classes },
        }
      })
    this.buttons = this.buttons.filter(b => b.dataset[camel] !== val)
    this.buttons.push(...result)
    return result
  }

  click(action: string, extra?: { target?: string; glossId?: string }) {
    const b = this.buttons.find(btn =>
      btn.dataset.discoveryAction === action
      && (!extra?.target || btn.dataset.target === extra.target)
      && (!extra?.glossId || btn.dataset.glossId === extra.glossId))
    expect(this.innerHTML).toContain(`data-discovery-action="${action}"`)
    expect(b?.onclick).toBeTypeOf('function')
    b!.onclick!()
  }

  clickList(action: string, discoveryId?: string) {
    const b = this.buttons.find(btn =>
      btn.dataset.discoveryListAction === action
      && (!discoveryId || btn.dataset.discovery === discoveryId))
    expect(this.innerHTML).toContain(`data-discovery-list-action="${action}"`)
    expect(b?.onclick).toBeTypeOf('function')
    b!.onclick!()
  }

  clickVocab(term: string) {
    const b = this.buttons.find(btn => btn.dataset.vocab === term)
    expect(b?.onclick).toBeTypeOf('function')
    b!.onclick!()
  }

  submitProduction(text: string) {
    expect(this.form?.onsubmit).toBeTypeOf('function')
    this.form!.input.value = text
    let prevented = false
    this.form!.onsubmit!({ preventDefault: () => { prevented = true } })
    expect(prevented).toBe(true)
  }
}

const fixtureDe = makeFixtureDiscoveryDe()
const cityNames = { freiburg: freiburg.name, strasbourg: strasbourg.name }

describe('UI de descobertas — renderizadores puros HTML/SVG sem navegador', () => {
  it('valida fixture declarativa contra o motor de descobertas', () => {
    const validation = validateDiscoveryDef(fixtureDe, { world, rpg })
    expect(validation.errors).toEqual([])
    expect(validation.ok).toBe(true)
  })

  it('renderDiscoveryArtworkSvg aplica whitelist estrita, cores sólidas sem URLs externas e escapa XSS', () => {
    const svg = renderDiscoveryArtworkSvg(fixtureDe.targets[0].artwork)
    expect(svg).toContain('<svg class="descoberta-svg"')
    expect(svg).toContain('role="img"')
    expect(svg).toContain('Steinbrunnen mit Löwenkopf')

    const malicious: DiscoveryArtwork = {
      viewBox: '0 0 100 100" onload="alert(1)',
      alt: '<script>alert(1)</script>',
      background: 'url(https://evil.invalid/bg.svg)',
      layers: [
        {
          kind: 'rect',
          attrs: {
            x: 0,
            y: 0,
            width: 10,
            height: 10,
            fill: 'url(https://evil.invalid/paint.svg#f)',
            stroke: '#333',
            onclick: 'boom()',
          },
        },
        { kind: 'script' as unknown as 'rect', attrs: { x: 1 } },
      ],
    }
    const safe = renderDiscoveryArtworkSvg(malicious)
    expect(safe).not.toContain('<script>')
    expect(safe).not.toContain('onload=')
    expect(safe).not.toContain('onclick=')
    expect(safe).not.toContain('url(')
    expect(safe).toContain('viewBox="0 0 180 120"')
    expect(safe).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(safe).toContain('stroke="#333"')
  })

  it('diferencia A1 (SVG + tradução aberta), A2 (legenda curta sob toque) e B1 (descrição textual sem desenho), preservando posições fixas [0..N-1] e alvo-toque', () => {
    // A1: desenho SVG + tradução aberta + palavras tocáveis
    const gA1 = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    openDiscovery(gA1, fixtureDe, { variantId: 'var-fonte' })
    const htmlA1 = renderDiscoveryPanelHtml({
      discovery: fixtureDe,
      progress: gA1.state.discoveries[fixtureDe.id],
      level: 'A1',
      gloss: 'sempre',
      mode: 'source',
      currentCityId: 'freiburg',
      cityLexicon: freiburg.lexicon,
      cityLang: 'de',
      cityNames,
    })
    expect(htmlA1).toContain('1. Interpretar fonte')
    expect(htmlA1).toContain('2. Ir ao destino')
    expect(htmlA1).toContain('3. Confirmação e evidências')
    expect(htmlA1.match(/<svg class="descoberta-svg"/g)).toHaveLength(3)
    expect(htmlA1).toContain('Antiga fonte de pedra com água clara.')
    expect(htmlA1).not.toContain('data-discovery-action="reveal-gloss"')
    expect(htmlA1).toContain('class="vocab-alvo alvo-toque"')

    // Posições fixas [0, 1, 2]
    const posMatches = [...htmlA1.matchAll(/data-target-pos="(\d+)" data-target-id="([^"]+)"/g)]
      .map(m => [m[1], m[2]])
    expect(posMatches).toEqual([
      ['0', 'alvo-fonte'],
      ['1', 'alvo-torre'],
      ['2', 'alvo-ponte'],
    ])

    // A2: sem SVG, com legenda curta e botão ver tradução
    const gA2 = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    openDiscovery(gA2, fixtureDe, { variantId: 'var-fonte' })
    inspectDiscoverySource(gA2, fixtureDe)
    const htmlA2 = renderDiscoveryPanelHtml({
      discovery: fixtureDe,
      progress: gA2.state.discoveries[fixtureDe.id],
      level: 'A2',
      gloss: 'toque',
      mode: 'source',
      currentCityId: 'freiburg',
      cityNames,
    })
    expect(htmlA2).not.toContain('<svg')
    expect(htmlA2).toContain('Alter')
    expect(htmlA2).toContain('data-discovery-action="reveal-gloss"')
    expect(htmlA2).not.toContain('Antiga fonte de pedra com água clara.')

    // B1 antes de inspecionar alvos: sem SVG e sem descrição/tradução
    const gB1 = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    openDiscovery(gB1, fixtureDe, { variantId: 'var-torre' })
    inspectDiscoverySource(gB1, fixtureDe)
    const htmlB1Before = renderDiscoveryPanelHtml({
      discovery: fixtureDe,
      progress: gB1.state.discoveries[fixtureDe.id],
      level: 'B1',
      gloss: 'ajuda',
      mode: 'source',
      currentCityId: 'freiburg',
      cityNames,
    })
    expect(htmlB1Before).not.toContain('<svg')
    expect(htmlB1Before).not.toContain('goldener Wetterfahne')
    expect(htmlB1Before).toContain('Sem desenho neste nível')

    // B1 após inspecionar alvo 1: exibe descrição textual sem SVG e sem tradução aberta
    inspectDiscoveryTarget(gB1, fixtureDe, 'alvo-torre')
    const htmlB1After = renderDiscoveryPanelHtml({
      discovery: fixtureDe,
      progress: gB1.state.discoveries[fixtureDe.id],
      level: 'B1',
      gloss: 'ajuda',
      mode: 'source',
      currentCityId: 'freiburg',
      cityNames,
    })
    expect(htmlB1After).not.toContain('<svg')
    expect(htmlB1After).toContain('goldener Wetterfahne')
    expect(htmlB1After).not.toContain('cata-vento dourado')
    expect(htmlB1After).toContain('data-discovery-action="reveal-gloss"')

    // Todos os botões interativos em todos os modos possuem classe alvo-toque
    for (const mode of ['source', 'need-source', 'discovered-wait-arrival', 'arrival', 'done'] as const) {
      const html = renderDiscoveryPanelHtml({
        discovery: fixtureDe,
        progress: {
          ...gB1.state.discoveries[fixtureDe.id],
          stage: mode === 'done' ? 'concluida' : mode === 'arrival' || mode === 'discovered-wait-arrival' ? 'destino-descoberto' : 'fonte-aberta',
          chosenTargetId: 'alvo-torre',
        },
        level: 'B1',
        gloss: 'ajuda',
        mode,
        currentCityId: 'freiburg',
        cityNames,
        speechSupported: true,
        arrivalTarget: fixtureDe.targets[1],
        gameForEvidence: gB1,
      })
      for (const [btn] of html.matchAll(/<button\b[^>]*>/g)) {
        expect(btn).toContain('alvo-toque')
      }
    }
  })

  it('escapa payloads XSS em textos declarativos, falantes, avisos e cidades', () => {
    const xss = '<img src=x onerror=alert(1)>'
    const badDef = structuredClone(fixtureDe)
    badDef.title = xss
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    openDiscovery(g, badDef)
    const html = renderDiscoveryPanelHtml({
      discovery: badDef,
      progress: g.state.discoveries[badDef.id],
      level: 'A1',
      gloss: 'sempre',
      mode: 'source',
      currentCityId: 'freiburg',
      cityNames: { freiburg: xss },
      feedbackNotice: xss,
      productionError: xss,
    })
    expect(html).not.toContain(xss)
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
  })

  it('renderDiscoveriesListHtml integra no cartão #missao e em modo standalone com alvo-toque', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    const sectionHtml = renderDiscoveriesListHtml({
      discoveries: [fixtureDe],
      progressMap: g.state.discoveries,
      currentCityId: 'freiburg',
      cityNames,
    })
    expect(sectionHtml).toContain('Historische Platzskizze')
    expect(sectionHtml).toContain('Disponível')
    expect(sectionHtml).toContain('Ir até Kartentisch am Platz')
    expect(sectionHtml).toContain('Abrir descoberta')
    for (const [btn] of sectionHtml.matchAll(/<button\b[^>]*>/g)) expect(btn).toContain('alvo-toque')

    const forecastHtml = renderForecastCard({
      challenge: DESAFIO_BARCO,
      level: 'A2',
      lexicon: freiburg.lexicon,
      reason: 'interesse',
      highlighted: false,
      discoveriesHtml: sectionHtml,
    })
    expect(forecastHtml).toContain('descobertas-secao')
    expect(forecastHtml).toContain('Historische Platzskizze')

    // Cidade sem descobertas não renderiza seção vazia em #missao
    expect(renderDiscoveriesListHtml({
      discoveries: [fixtureDe],
      progressMap: {},
      currentCityId: 'strasbourg',
      cityNames,
    })).toBe('')
  })
})

describe('UI de descobertas — controlador sem navegador, vocabulário, modalidades e chegada', () => {
  it('percorre fluxo completo com erro recuperável, caminhada até o destino, marco errado vs marco certo, evidências e nova variante', () => {
    const g = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    const panel = new FakePanel()
    let persists = 0
    let audioStops = 0
    let walkedTo: Vec | null = null

    const ctrl = createDiscoveryController({
      container: panel as unknown as HTMLElement,
      discoveries: [fixtureDe],
      getGame: () => g,
      cityNames,
      isMuted: () => true,
      availableAudioIds: () => new Set(),
      onPersist: () => { persists++ },
      onWalkTo: pt => {
        walkedTo = pt
        expect(isBlocked(g.map, pt)).toBe(false)
        walkTo(g, pt)
        let steps = 0
        for (; steps < 2400 && g.state.target && g.state.phase === 'explorar'; steps++) {
          step(g, 0.05)
          expect(isBlocked(g.map, g.state.player)).toBe(false)
        }
        expect(steps).toBeLessThan(2400)
        expect(g.state.phase).toBe('explorar')
        expect(g.state.target).toBeNull()
      },
      onWalkToStation: () => {},
      onOpenVocab: () => {},
      onOpen: () => { audioStops++ },
    })

    g.state.player = { ...fixtureDe.sourcePoint.at }
    ctrl.openDiscovery(fixtureDe)
    expect(ctrl.isOpen()).toBe(true)
    expect(audioStops).toBe(1)
    expect(persists).toBeGreaterThanOrEqual(1)
    expect(g.state.discoveries[fixtureDe.id].stage).toBe('fonte-aberta')
    expect(panel.innerHTML).toContain('data-discovery-action="inspect-source"')

    // Examina a fonte e inspeciona alvo
    panel.click('inspect-source')
    expect(g.state.discoveries[fixtureDe.id].inspectedSource).toBe(true)
    expect(panel.innerHTML).toContain('Ostbogen')

    // Escolhe errado -> erro recuperável sem travar
    panel.click('choose-target', { target: 'alvo-torre' })
    expect(g.state.discoveries[fixtureDe.id].stage).toBe('fonte-aberta')
    expect(g.state.discoveries[fixtureDe.id].wrongAttempts).toBe(1)
    expect(panel.innerHTML).toContain('Ainda não é este destino')
    expect(panel.innerHTML).toContain('Löwenkopf')

    // Corrige para o destino certo -> avança para destino-descoberto e oferece Ir até Steinbrunnen
    panel.click('choose-target', { target: 'alvo-fonte' })
    expect(g.state.discoveries[fixtureDe.id].stage).toBe('destino-descoberto')
    expect(panel.innerHTML).toContain('Ir até Steinbrunnen')
    expect(panel.innerHTML).toContain('data-discovery-action="goto-destination"')

    // Clica em "Ir até Steinbrunnen" -> aciona walkTo até o destino físico
    panel.click('goto-destination')
    expect(ctrl.isOpen()).toBe(false)
    expect(walkedTo).toEqual(fixtureDe.targets[0].at)
    expect(dist(g.state.player, fixtureDe.targets[0].at)).toBeLessThan(0.5)

    // Abre no marco errado -> erro recuperável sem concluir e botão para o destino certo
    g.state.player = { ...fixtureDe.targets[1].at }
    ctrl.openArrival(fixtureDe, fixtureDe.targets[1])
    expect(g.state.discoveries[fixtureDe.id].stage).toBe('destino-descoberto')
    expect(g.state.discoveries[fixtureDe.id].wrongArrivals).toBe(1)
    expect(panel.innerHTML).toContain('Marco diferente do destino descoberto')
    expect(panel.innerHTML).toContain('Ir até Steinbrunnen')

    // Abre no marco certo e confirma chegada -> conclui com evidências e botão Testar outra variante
    g.state.player = { ...fixtureDe.targets[0].at }
    ctrl.openArrival(fixtureDe, fixtureDe.targets[0])
    expect(panel.innerHTML).toContain('data-discovery-action="confirm-arrival"')
    panel.click('confirm-arrival', { target: 'alvo-fonte' })
    expect(g.state.discoveries[fixtureDe.id].stage).toBe('concluida')
    expect(panel.innerHTML).toContain('evidencia-card')
    expect(panel.innerHTML).toContain('🔄 Testar outra variante')

    const xpBeforeReplay = g.state.hero.xp
    // Troca para a próxima variante mantendo posições fixas [0, 1, 2]
    panel.click('next-variant')
    expect(g.state.discoveries[fixtureDe.id].variantId).toBe('var-torre')
    expect(g.state.discoveries[fixtureDe.id].stage).toBe('nao-iniciada')
    expect(panel.innerHTML).toContain('data-discovery-action="goto-source"')
    g.state.player = { ...fixtureDe.sourcePoint.at }
    ctrl.openDiscovery(fixtureDe)
    const positionsAfter = [...panel.innerHTML.matchAll(/data-target-pos="(\d+)" data-target-id="([^"]+)"/g)]
      .map(m => [m[1], m[2]])
    expect(positionsAfter).toEqual([
      ['0', 'alvo-fonte'],
      ['1', 'alvo-torre'],
      ['2', 'alvo-ponte'],
    ])
    // Recompensas da 2ª variante não duplicam XP
    panel.click('inspect-source')
    panel.click('choose-target', { target: 'alvo-torre' })
    g.state.player = { ...fixtureDe.targets[1].at }
    ctrl.openArrival(fixtureDe, fixtureDe.targets[1])
    panel.click('confirm-arrival', { target: 'alvo-torre' })
    expect(g.state.hero.xp).toBe(xpBeforeReplay)
  })

  it('ajuda graduada (glosa, dica, consulta no painel) zera demonstração em B1 e vocabulário salva sem duplicar', () => {
    // 1) Ver tradução (glosa)
    const gGloss = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    const pGloss = new FakePanel()
    const cGloss = createDiscoveryController({
      container: pGloss as unknown as HTMLElement,
      discoveries: [fixtureDe],
      getGame: () => gGloss,
      cityNames,
      isMuted: () => true,
      availableAudioIds: () => new Set(),
      onPersist: () => {},
      onWalkTo: () => {},
      onWalkToStation: () => {},
      onOpenVocab: () => {},
    })
    gGloss.state.player = { ...fixtureDe.sourcePoint.at }
    cGloss.openDiscovery(fixtureDe)
    pGloss.click('inspect-source')
    pGloss.click('reveal-gloss')
    pGloss.click('choose-target', { target: 'alvo-fonte' })
    expect(getLangProfile(gGloss.state.profile, 'de').leitura).toMatchObject({ demonstrado: 0, exposicao: 1 })

    // 2) Pedir dica
    const gHint = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    const pHint = new FakePanel()
    const cHint = createDiscoveryController({
      container: pHint as unknown as HTMLElement,
      discoveries: [fixtureDe],
      getGame: () => gHint,
      cityNames,
      isMuted: () => true,
      availableAudioIds: () => new Set(),
      onPersist: () => {},
      onWalkTo: () => {},
      onWalkToStation: () => {},
      onOpenVocab: () => {},
    })
    gHint.state.player = { ...fixtureDe.sourcePoint.at }
    cHint.openDiscovery(fixtureDe)
    pHint.click('inspect-source')
    pHint.click('request-hint')
    expect(pHint.innerHTML).toContain('Dica graduada')
    pHint.click('choose-target', { target: 'alvo-fonte' })
    expect(getLangProfile(gHint.state.profile, 'de').leitura).toMatchObject({ demonstrado: 0, exposicao: 1 })

    // 3) Consulta no painel de vocabulário + salvamento sem duplicatas
    const gVocab = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    const pVocab = new FakePanel()
    const openedReqs: Array<OpenVocabRequest & { discovery?: DiscoveryDef }> = []
    const cVocab = createDiscoveryController({
      container: pVocab as unknown as HTMLElement,
      discoveries: [fixtureDe],
      getGame: () => gVocab,
      cityNames,
      isMuted: () => true,
      availableAudioIds: () => new Set(),
      onPersist: () => {},
      onWalkTo: () => {},
      onWalkToStation: () => {},
      onOpenVocab: req => {
        openedReqs.push(req)
        consultDiscoveryWord(gVocab, req.discovery!, req.word, req.context, false, Boolean(req.retrospectivo))
      },
    })
    gVocab.state.player = { ...fixtureDe.sourcePoint.at }
    cVocab.openDiscovery(fixtureDe)
    pVocab.click('inspect-source')
    pVocab.clickVocab('die Granitstufen')
    expect(openedReqs).toHaveLength(1)
    expect(openedReqs[0].discovery?.id).toBe(fixtureDe.id)

    const firstSave = saveDiscoveryWord(gVocab, fixtureDe, openedReqs[0].word, openedReqs[0].context)
    const secondSave = saveDiscoveryWord(gVocab, fixtureDe, { de: 'GRANITSTUFEN', pt: 'os degraus de granito', re: 'Granitstufen' }, 'outro')
    expect(firstSave.duplicate).toBe(false)
    expect(secondSave.duplicate).toBe(true)
    expect(savedWords(gVocab.state.vocab, 'de')).toHaveLength(1)

    pVocab.click('choose-target', { target: 'alvo-fonte' })
    expect(getLangProfile(gVocab.state.profile, 'de').leitura.demonstrado).toBe(0)
    expect(getLangProfile(gVocab.state.profile, 'de').vocabulario.demonstrado).toBe(0)
  })

  it('produção própria separa rigorosamente escrita (teclado) de fala (microfone) e rejeita cópia literal', () => {
    // Escrita via formulário
    const gWrite = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    const pWrite = new FakePanel()
    const cWrite = createDiscoveryController({
      container: pWrite as unknown as HTMLElement,
      discoveries: [fixtureDe],
      getGame: () => gWrite,
      cityNames,
      isMuted: () => true,
      availableAudioIds: () => new Set(),
      onPersist: () => {},
      onWalkTo: () => {},
      onWalkToStation: () => {},
      onOpenVocab: () => {},
    })
    gWrite.state.player = { ...fixtureDe.sourcePoint.at }
    cWrite.openDiscovery(fixtureDe)
    pWrite.click('inspect-source')
    // Cópia literal da tela é rejeitada de forma recuperável
    pWrite.submitProduction('Steinbrunnen')
    expect(gWrite.state.discoveries[fixtureDe.id].stage).toBe('fonte-aberta')
    expect(pWrite.innerHTML).toContain('Evite copiar exatamente')
    expect(getLangProfile(gWrite.state.profile, 'de').escrita.demonstrado).toBe(0)

    // Nova sessão limpa para validar crédito pleno em escrita sem contaminar fala
    const gWriteClean = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    const pWriteClean = new FakePanel()
    const cWriteClean = createDiscoveryController({
      container: pWriteClean as unknown as HTMLElement,
      discoveries: [fixtureDe],
      getGame: () => gWriteClean,
      cityNames,
      isMuted: () => true,
      availableAudioIds: () => new Set(),
      onPersist: () => {},
      onWalkTo: () => {},
      onWalkToStation: () => {},
      onOpenVocab: () => {},
    })
    gWriteClean.state.player = { ...fixtureDe.sourcePoint.at }
    cWriteClean.openDiscovery(fixtureDe)
    pWriteClean.click('inspect-source')
    pWriteClean.submitProduction('Die Chronik beschreibt den Brunnen am Ostbogen.')
    expect(gWriteClean.state.discoveries[fixtureDe.id].stage).toBe('destino-descoberto')
    expect(gWriteClean.state.discoveries[fixtureDe.id].resolvedMode).toBe('escrita')
    expect(getLangProfile(gWriteClean.state.profile, 'de').escrita.demonstrado).toBe(1)
    expect(getLangProfile(gWriteClean.state.profile, 'de').fala.demonstrado).toBe(0)

    // Fala via botão de microfone 🎤 (SpeechRecognition injetado)
    const gSpeak = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    const pSpeak = new FakePanel()
    let lastRec: DiscoverySpeechRecognition | null = null
    const cSpeak = createDiscoveryController({
      container: pSpeak as unknown as HTMLElement,
      discoveries: [fixtureDe],
      getGame: () => gSpeak,
      cityNames,
      isMuted: () => true,
      availableAudioIds: () => new Set(),
      createSpeechRecognition: () => {
        const rec: DiscoverySpeechRecognition = {
          lang: '',
          interimResults: true,
          onresult: null,
          onend: null,
          start() {
            this.onresult?.({ results: [[{ transcript: 'Die Chronik beschreibt den Brunnen am Ostbogen.' }]] })
            this.onend?.()
          },
        }
        lastRec = rec
        return rec
      },
      onPersist: () => {},
      onWalkTo: () => {},
      onWalkToStation: () => {},
      onOpenVocab: () => {},
    })
    gSpeak.state.player = { ...fixtureDe.sourcePoint.at }
    cSpeak.openDiscovery(fixtureDe)
    expect(pSpeak.innerHTML).toContain('data-discovery-action="mic"')
    pSpeak.click('inspect-source')
    pSpeak.click('mic')
    expect(lastRec!.lang).toBe('de-DE')
    expect(gSpeak.state.discoveries[fixtureDe.id].stage).toBe('destino-descoberto')
    expect(gSpeak.state.discoveries[fixtureDe.id].resolvedMode).toBe('fala')
    expect(getLangProfile(gSpeak.state.profile, 'de').fala.demonstrado).toBe(1)
    expect(getLangProfile(gSpeak.state.profile, 'de').escrita.demonstrado).toBe(0)
  })

  it('abrir em A1 e fechar sem escolher persiste ajuda e impede lavar para B1', () => {
    const mem = loadSavedMemory(null, 1000, [fixtureDe])
    const gA1 = newGame(freiburg, freiburgMapa, 'A1', { discoveries: mem.discoveries, now: 1000 }, rpg)
    const panel = new FakePanel()
    const ctrl = createDiscoveryController({
      container: panel as unknown as HTMLElement,
      discoveries: [fixtureDe],
      getGame: () => gA1,
      cityNames,
      isMuted: () => true,
      availableAudioIds: () => new Set(),
      onPersist: () => captureMemory(mem, gA1),
      onWalkTo: () => {},
      onWalkToStation: () => {},
      onOpenVocab: () => {},
    })
    gA1.state.player = { ...fixtureDe.sourcePoint.at }
    ctrl.openDiscovery(fixtureDe)
    expect(panel.innerHTML).toContain('<svg class="descoberta-svg"')
    ctrl.close()

    const reloaded = loadSavedMemory(serializeSavedMemory(mem), 2000, [fixtureDe])
    const gB1 = newGame(freiburg, freiburgMapa, 'B1', { discoveries: reloaded.discoveries, now: 2000 }, rpg)
    inspectDiscoverySource(gB1, fixtureDe)
    submitDiscoveryChoice(gB1, fixtureDe, 'alvo-fonte')
    expect(getLangProfile(gB1.state.profile, 'de').leitura.demonstrado).toBe(0)
  })
})

describe('Integração com estação (#estacao), minimapa e persistência (pedagogia-bridge)', () => {
  it('renderStationHtml destaca pista narrativa de descoberta ativa; viagem é gratuita para todos (#597)', () => {
    const g = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    // Antes de concluir, sem pista na estação
    const beforeHtml = renderStationHtml(g, world, [], [fixtureDe])
    expect(beforeHtml).not.toContain('Pista do esboço em Strasbourg')

    // Conclui descoberta -> travelPrompt when: 'after-complete' aparece na estação
    openDiscovery(g, fixtureDe, { variantId: 'var-fonte' })
    inspectDiscoverySource(g, fixtureDe)
    submitDiscoveryChoice(g, fixtureDe, 'alvo-fonte')
    g.state.player = { ...fixtureDe.targets[0].at }
    confirmDiscoveryArrival(g, fixtureDe, 'alvo-fonte')
    g.state.hero.money = 0

    const afterHtml = renderStationHtml(g, world, [], [fixtureDe])
    expect(afterHtml).toContain('com-pista')
    expect(afterHtml).toContain('estacao-pista descoberta')
    expect(afterHtml).toContain('Pista do esboço em Strasbourg')
    expect(hasPracticeFare(g, [], 'strasbourg', [fixtureDe])).toBe(true) // legado: não afeta mais o preço
    expect(afterHtml).not.toContain('passagem de prática')
    expect(afterHtml).toContain('grátis · instantâneo')
  })

  it('round-trip loadSavedMemory / captureMemory e resetCityVisit preservam descobertas e flags irrepetíveis', () => {
    const mem = loadSavedMemory(null, 1000, [fixtureDe])
    const g = newGame(freiburg, freiburgMapa, 'B1', {
      profile: mem.profile,
      vocab: mem.vocab,
      discoveries: mem.discoveries,
      now: 1000,
    }, rpg)
    openDiscovery(g, fixtureDe, { variantId: 'var-fonte' })
    inspectDiscoverySource(g, fixtureDe)
    submitDiscoveryChoice(g, fixtureDe, 'alvo-fonte')
    g.state.player = { ...fixtureDe.targets[0].at }
    confirmDiscoveryArrival(g, fixtureDe, 'alvo-fonte')
    captureMemory(mem, g)

    const reloaded = loadSavedMemory(serializeSavedMemory(mem), 2000, [fixtureDe])
    expect(reloaded.discoveries?.[fixtureDe.id]).toMatchObject({
      stage: 'concluida',
      variantId: 'var-fonte',
      completedVariants: ['var-fonte'],
      rewarded: { discover: true, arrival: true },
    })

    // resetCityVisit mantém descobertas e flags de recompensa da cidade (sem duplicar recompensa)
    const reset = resetCityVisit(reloaded, 'freiburg', [fixtureDe])
    expect(reset.discoveries?.[fixtureDe.id]?.stage).toBe('concluida')
    expect(reset.progresso.freiburg?.flags).toContain('fixture-de:descoberto')
    expect(reset.progresso.freiburg?.flags).toContain('fixture-de:concluido')
  })

  it('minimapa desenha ponto de descoberta e só destaca destino ativo após descoberta (sem spoilers antes)', () => {
    const strokeStyles: string[] = []
    const fillStyles: string[] = []
    const fakeCtx = {
      set fillStyle(v: string) { fillStyles.push(v) },
      set strokeStyle(v: string) { strokeStyles.push(v) },
      lineWidth: 1,
      lineCap: '',
      lineJoin: '',
      font: '',
      textAlign: '',
      textBaseline: '',
      save: () => {},
      restore: () => {},
      clip: () => {},
      translate: () => {},
      rotate: () => {},
      clearRect: () => {},
      fillRect: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      closePath: () => {},
      fill: () => {},
      stroke: () => {},
      arc: () => {},
      fillText: () => {},
      strokeText: () => {},
    }
    const fakeCanvas = {
      width: 300,
      height: 300,
      getContext: () => fakeCtx,
      addEventListener: () => {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 120, height: 120 }),
    }
    const g = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    g.state.player = { ...fixtureDe.sourcePoint.at }
    const draw = createMinimap(
      fakeCanvas as unknown as HTMLCanvasElement,
      () => g,
      () => ({ x: 0, z: 1 }),
      [],
      game => {
        const d = activeDiscoveryDestination(fixtureDe, game.state.discoveries[fixtureDe.id])
        return {
          rumo: { x: 0, z: 1 },
          bicicleta: null,
          pontosDescoberta: [fixtureDe.sourcePoint.at],
          destinosDescoberta: d && d.cityId === game.city.id ? [d.target.at] : [],
        }
      },
    )

    // Antes de descobrir: desenha losango do ponto (#1f7a6e), NÃO desenha destaque dourado (#ffd447)
    draw(g)
    expect(fillStyles).toContain('#1f7a6e')
    expect(strokeStyles).not.toContain('#ffd447')

    // Após descobrir o destino: destaca no minimapa com anel dourado (#ffd447)
    fillStyles.length = 0
    strokeStyles.length = 0
    openDiscovery(g, fixtureDe, { variantId: 'var-fonte' })
    inspectDiscoverySource(g, fixtureDe)
    submitDiscoveryChoice(g, fixtureDe, 'alvo-fonte')
    draw(g)
    expect(fillStyles).toContain('#1f9d6c')
    expect(strokeStyles).toContain('#ffd447')

    // Mesmo fora do raio do minimapa, o destino ativo segue preso na borda; mapa grande exibe ambos
    g.state.player = { x: -37.5, z: 4.5 }
    fillStyles.length = 0
    strokeStyles.length = 0
    draw(g)
    expect(strokeStyles).toContain('#ffd447')

    fillStyles.length = 0
    strokeStyles.length = 0
    desenharMapaGrande(fakeCanvas as unknown as HTMLCanvasElement, g, { x: 0, z: 1 }, {
      rumo: { x: 0, z: 1 },
      bicicleta: null,
      pontosEncomenda: [],
      pontosDescoberta: [fixtureDe.sourcePoint.at],
      destinosDescoberta: [fixtureDe.targets[0].at],
    })
    expect(fillStyles).toContain('#1f7a6e')
    expect(fillStyles).toContain('#1f9d6c')
    expect(strokeStyles).toContain('#ffd447')
  })

  it('lista standalone não permite pular caminhada até o destino e suporta idioma francês sem hardcoding', () => {
    const g = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    openDiscovery(g, fixtureDe, { variantId: 'var-fonte' })
    inspectDiscoverySource(g, fixtureDe)
    submitDiscoveryChoice(g, fixtureDe, 'alvo-fonte')
    // Jogador longe do alvo
    g.state.player = { ...fixtureDe.sourcePoint.at }

    const panel = new FakePanel()
    const ctrl = createDiscoveryController({
      container: panel as unknown as HTMLElement,
      discoveries: [fixtureDe],
      getGame: () => g,
      cityNames,
      isMuted: () => true,
      availableAudioIds: () => new Set(),
      onPersist: () => {},
      onWalkTo: () => {},
      onWalkToStation: () => {},
      onOpenVocab: () => {},
    })
    ctrl.openList()
    expect(panel.innerHTML).toContain('Ir ao destino')
    panel.clickList('open', fixtureDe.id)
    // Longe do destino: abre tela de navegação ("Ir até Steinbrunnen"), nunca confirmação direta
    expect(panel.innerHTML).toContain('data-discovery-action="goto-destination"')
    expect(panel.innerHTML).not.toContain('data-discovery-action="confirm-arrival"')

    // Ao aproximar do destino, abrir da lista libera confirmação presencial
    g.state.player = { ...fixtureDe.targets[0].at }
    ctrl.openList()
    panel.clickList('open', fixtureDe.id)
    expect(panel.innerHTML).toContain('data-discovery-action="confirm-arrival"')

    // Fixture em francês (Strasbourg) comprova zero hardcoding de idioma/cidade
    const fixtureFr = structuredClone(fixtureDe)
    fixtureFr.id = 'fixture-fr'
    fixtureFr.lang = 'fr'
    fixtureFr.sourcePoint.cityId = 'strasbourg'
    fixtureFr.sourcePoint.at = findWalkable(strasbourgMapa, { x: 2, z: 2 })
    fixtureFr.targets[0].at = findWalkable(strasbourgMapa, { x: 6, z: -2 })
    fixtureFr.targets[1].at = findWalkable(strasbourgMapa, { x: -6, z: 2 })
    fixtureFr.targets[2].at = findWalkable(strasbourgMapa, { x: 0, z: 6 })
    const gFr = newGame(strasbourg, strasbourgMapa, 'A2', { now: 1000 }, rpg)
    openDiscovery(gFr, fixtureFr)
    const frHtml = renderDiscoveryPanelHtml({
      discovery: fixtureFr,
      progress: gFr.state.discoveries[fixtureFr.id],
      level: 'A2',
      gloss: 'toque',
      mode: 'source',
      currentCityId: 'strasbourg',
      cityNames,
    })
    expect(frHtml).toContain('1. Interpretar fonte (francês)')
    expect(frHtml).toContain('lang="fr"')

    // Proximidade e caminhada real em Strasbourg (sem bloqueio nem diálogo acidental)
    for (const dest of [fixtureFr.sourcePoint.at, ...fixtureFr.targets.map(t => t.at)]) {
      expect(isBlocked(gFr.map, dest)).toBe(false)
      walkTo(gFr, dest)
      let steps = 0
      for (; steps < 2400 && gFr.state.target && gFr.state.phase === 'explorar'; steps++) {
        step(gFr, 0.05)
        expect(isBlocked(gFr.map, gFr.state.player)).toBe(false)
      }
      expect(steps).toBeLessThan(2400)
      expect(gFr.state.phase).toBe('explorar')
      expect(gFr.state.target).toBeNull()
      expect(dist(gFr.state.player, dest)).toBeLessThan(0.2)
    }

    // Proximidade: ponto de descoberta e chegada são detectáveis sem colidir com encomendas existentes
    gFr.state.player = { ...fixtureFr.sourcePoint.at }
    expect(nearbyDiscoveryPoint(gFr, [fixtureFr])?.discovery.id).toBe('fixture-fr')
    expect(nearbyOrderPoint(gFr, ORDERS)).toBeNull()
    inspectDiscoverySource(gFr, fixtureFr)
    submitDiscoveryChoice(gFr, fixtureFr, 'alvo-fonte')
    gFr.state.player = { ...fixtureFr.targets[0].at }
    const arr = nearbyDiscoveryArrival(gFr, [fixtureFr])
    expect(arr?.target.id).toBe('alvo-fonte')
    expect(arr?.isExpectedDestination).toBe(true)
  })
})
