// Integração do feedback corretivo (src/core/feedback-corretivo.ts) no diálogo (src/core/game.ts › sayFree)
// e repasse de Evidence.confiancaFala (src/core/pedagogia.ts). Cidade alemã mínima, sem conteúdo de cidade real.
import { describe, expect, it } from 'vitest'
import type { MapData } from './map.ts'
import { diagnosticarRespostaLivre } from './feedback-corretivo.ts'
import { choose, newGame, openDialogNode, sayFree, visibleChoices, type Game } from './game.ts'
import type { Barks, CityContent, Dialog, LevelTuning } from './types.ts'

const dialog: Dialog = {
  bea_theke: {
    lines: [{ who: 'bea', de: 'Was darf es sein?', pt: 'O que vai ser?' }],
    choices: [
      { de: 'Einen Kaffee, bitte.', pt: 'Um café, por favor.', ok: true, next: 'bea_kaffee' },
      { de: 'Ich nehme den Waldhonig.', pt: 'Eu levo o mel da floresta.', ok: true, producoes: ['Den Waldhonig, bitte.'], next: 'bea_honig' },
      { de: 'Wo ist der Bahnhof?', pt: 'Onde fica a estação?', ok: false, reply: [{ who: 'bea', de: 'Das ist hier eine Bäckerei.', pt: 'Aqui é uma padaria.' }] },
    ],
  },
  bea_kaffee: {
    lines: [{ who: 'bea', de: 'Mit Milch?', pt: 'Com leite?' }],
    choices: [{ de: 'Ja, gern.', pt: 'Sim, por favor.', ok: true }],
  },
  bea_honig: {
    lines: [{ who: 'bea', de: 'Gute Wahl.', pt: 'Boa escolha.' }],
    choices: [{ de: 'Danke schön.', pt: 'Muito obrigado.', ok: true }],
  },
}
const barks: Barks = { wie_bitte: { who: 'bea', de: 'Wie bitte?', pt: 'Como?' } }
const tuning: LevelTuning = { marker: false, gloss: 'toque' }

const cidade: CityContent = {
  id: 'vila-feedback',
  name: 'Vila de Teste · Bäckerei',
  lang: 'de',
  speakers: { bea: 'Bea' },
  npcs: [{ id: 'bea', who: 'bea', at: { x: 2, z: 3 }, node: 'bea_theke', done: 'bea:feito', color: '#3a6ab0', role: 'Padeira de teste', summary: 'Atende no balcão.' }],
  intro: 'Uma padaria mínima de teste.',
  dialog: { A1: dialog, A2: dialog, B1: dialog },
  barks: { A1: barks, A2: barks, B1: barks },
  tuning: { A1: tuning, A2: tuning, B1: tuning },
  lexicon: [{ de: 'Kaffee', pt: 'café', re: 'kaffee' }],
  helpers: { repeat: 'Noch einmal, bitte.', slow: 'Langsamer, bitte.' },
  challenges: [],
  memoria: ['bea:'],
}
const mapa: MapData = {
  bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 }, ground: '#c9b791', boxes: [], props: [], labels: [], anchors: { start: { x: 0, z: 0 } },
}

function balcao(): Game {
  const g = newGame(cidade, mapa, 'A1', { now: 1000 })
  expect(openDialogNode(g, 'bea_theke', 'bea')).toBe(true)
  return g
}

const ultima = (g: Game) => g.state.evidence[g.state.evidence.length - 1]!
const visiveis = (g: Game) => visibleChoices(g).map(c => c.de)

describe('sayFree › feedback corretivo da resposta não reconhecida', () => {
  it('1ª tentativa: diz o tipo de desvio sem entregar a forma; a evidência registra o desvio e não dá crédito', () => {
    const g = balcao()
    expect(sayFree(g, 'Einen Kafee, bitte.')).toBeNull()
    expect(g.state.node).toBe('bea_theke')
    expect(g.state.shown.map(l => l.de)).toEqual(['Wie bitte?'])
    expect(g.state.feedbackLivre).toEqual({ tipo: 'ortografia-ou-acento', prompt: 'Quase: confira a grafia — uma letra difere.' })
    expect(g.state.feedbackLivre!.prompt.toLowerCase()).not.toContain('kaffee')
    const ev = ultima(g)
    expect(ev).toMatchObject({ ok: false, producaoPropria: false, modalidade: 'escrita-curta' })
    expect(ev.detalhe).toBe('Resposta não reconhecida: "Einen Kafee, bitte." (desvio: ortografia-ou-acento)')
    expect(g.state.profile.de.escrita.demonstrado).toBe(0)
  })

  it('2ª tentativa: recast vem de uma resposta visível; a variante autoral escondida nunca vaza', () => {
    const g = balcao()
    sayFree(g, 'Einen Kafee, bitte.')
    sayFree(g, 'Einen Kafee, bitte.')
    const fb = g.state.feedbackLivre!
    expect(fb.tipo).toBe('ortografia-ou-acento')
    expect(fb.reformulacao).toBe('Einen Kaffee, bitte.')
    expect(visiveis(g)).toContain(fb.reformulacao)
    expect(fb.entendeu).toBeUndefined()

    // Perto só da variante autoral escondida: o motor puro a revelaria no recast se ela entrasse na lista;
    // sayFree compara só com o que está na tela, então não há recast nem pista.
    expect(diagnosticarRespostaLivre('Den Waldhonik, bite.', ['Den Waldhonig, bitte.'], 'de', { tentativa: 2 }).reformulacao)
      .toBe('Den Waldhonig, bitte.')
    const h = balcao()
    expect(sayFree(h, 'Den Waldhonik, bite.')).toBeNull()
    expect(sayFree(h, 'Den Waldhonik, bite.')).toBeNull()
    expect(h.state.nodeMistakes).toBe(2)
    expect(h.state.feedbackLivre).toBeNull()
  })

  it('desvio sem diagnóstico seguro (frase fora da cena) fica só no "Wie bitte?"', () => {
    const g = balcao()
    expect(sayFree(g, 'Ich möchte Brot.')).toBeNull()
    expect(g.state.feedbackLivre).toBeNull()
    expect(ultima(g).detalhe).toBe('Resposta não reconhecida: "Ich möchte Brot."')
  })

  it('clicar numa resposta ou passar de nó apaga o feedback', () => {
    const g = balcao()
    sayFree(g, 'Einen Kafee, bitte.')
    expect(g.state.feedbackLivre).not.toBeNull()
    choose(g, visibleChoices(g).find(c => !c.ok)!)
    expect(g.state.node).toBe('bea_theke')
    expect(g.state.feedbackLivre).toBeNull()
    sayFree(g, 'Einen Kafee, bitte.')
    expect(g.state.feedbackLivre).not.toBeNull()
    choose(g, visibleChoices(g).find(c => c.next === 'bea_kaffee')!)
    expect(g.state.node).toBe('bea_kaffee')
    expect(g.state.feedbackLivre).toBeNull()
  })
})

describe('sayFree › recast quando o jogo entendeu uma forma desviante', () => {
  it.each([
    ['Ich nehme der Waldhonig.', 'artigo-ou-genero', 'Ich nehme den Waldhonig.', 'bea_honig'],
    ['Ich nehme Waldhonig.', 'artigo-ou-genero', 'Ich nehme den Waldhonig.', 'bea_honig'],
    ['Ich den Waldhonig nehme.', 'ordem-ou-estrutura', 'Ich nehme den Waldhonig.', 'bea_honig'],
    ['Einen Käffee, bitte.', 'ortografia-ou-acento', 'Einen Kaffee, bitte.', 'bea_kaffee'],
  ])('%s → segue para %s com recast, sem crédito de produção', (texto, tipo, modelo, no) => {
    const g = balcao()
    expect(sayFree(g, texto)?.de).toBe(modelo)
    expect(g.state.node).toBe(no)
    expect(g.state.feedbackLivre).toMatchObject({ tipo, reformulacao: modelo, entendeu: true })
    expect(g.state.feedbackLivre!.prompt.startsWith('Entendi. ')).toBe(true)
    expect(ultima(g)).toMatchObject({ producaoPropria: false })
    expect(ultima(g).assists).toContain('escolha-guiada')
    expect(g.state.profile.de.escrita.demonstrado).toBe(0)
  })

  it('o artigo trocado é dito como artigo e o trema a mais como sobra', () => {
    const artigo = balcao()
    sayFree(artigo, 'Ich nehme der Waldhonig.')
    expect(artigo.state.feedbackLivre!.prompt).toBe('Entendi. Quase lá: confira o artigo antes de Waldhonig.')
    const trema = balcao()
    sayFree(trema, 'Einen Käffee, bitte.')
    expect(trema.state.feedbackLivre!.prompt).toBe('Entendi. Sobrou um acento/trema em uma das palavras.')
  })

  it('forma exata ou variante autoral não gera recast; a autoral segue com crédito pleno', () => {
    const exata = balcao()
    sayFree(exata, 'Einen Kaffee, bitte.')
    expect(exata.state.node).toBe('bea_kaffee')
    expect(exata.state.feedbackLivre).toBeNull()

    const autoral = balcao()
    sayFree(autoral, 'Den Waldhonig, bitte.')
    expect(autoral.state.node).toBe('bea_honig')
    expect(autoral.state.feedbackLivre).toBeNull()
    expect(ultima(autoral)).toMatchObject({ producaoPropria: true, firstTry: true })
    expect(autoral.state.profile.de.escrita.demonstrado).toBe(1)
  })
})

describe('sayFree › confiancaFala da voz chega à Evidence', () => {
  it('fala reconhecida leva a confiança saneada em [0, 1]', () => {
    const g = balcao()
    sayFree(g, 'Den Waldhonig, bitte.', 'fala', { confiancaFala: 1.7 })
    expect(ultima(g)).toMatchObject({ skill: 'fala', modalidade: 'fala-livre', producaoPropria: true, confiancaFala: 1 })
  })

  it('fala não reconhecida também leva a confiança; valor inválido é omitido', () => {
    const g = balcao()
    sayFree(g, 'Einen Kafee, bitte.', 'fala', { confiancaFala: 0.42 })
    expect(ultima(g)).toMatchObject({ skill: 'fala', ok: false, confiancaFala: 0.42 })
    sayFree(g, 'Ich möchte Brot.', 'fala', { confiancaFala: Number.NaN })
    expect('confiancaFala' in ultima(g)).toBe(false)
  })

  it('escrita nunca recebe confiança de voz, nem a ponte em português perde o metadado da fala', () => {
    const g = balcao()
    sayFree(g, 'Einen Kaffee, bitte.', 'escrita', { confiancaFala: 0.9 })
    expect('confiancaFala' in ultima(g)).toBe(false)
    const p = balcao()
    sayFree(p, 'eu quero um café, por favor', 'fala', { confiancaFala: 0.3 })
    expect(p.state.pontePt).toBe(true)
    expect(ultima(p)).toMatchObject({ producaoPropria: false, confiancaFala: 0.3 })
  })
})
