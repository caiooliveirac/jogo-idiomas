// Cidade sintética mínima para provar a portabilidade da UI (issue #622, missão #613).
// Nenhum campo de Freiburg: sem lostItem, sem Lena, sem barco/regata, sem desafios de correnteza.
// Importada só por testes; não entra no bundle do jogo.
import type { MapData } from '../core/map.ts'
import { CHALLENGE_SCHEMA, type ChallengeDef } from '../core/pedagogia.ts'
import type { Barks, CityContent, Dialog, LevelTuning } from '../core/types.ts'

const dialog: Dialog = {
  zia_oi: {
    lines: [{ who: 'zia', de: '¡Hola!', pt: 'Oi!' }],
    choices: [{ de: '¡Hola!', pt: 'Oi!', ok: true }],
  },
}
const barks: Barks = { wie_bitte: { who: 'zia', de: '¿Cómo?', pt: 'Como?' } }
const tuning: LevelTuning = { boatSpeed: 1, headStart: 0, boatVisible: Infinity, marker: false, lenaWait: 0, gloss: 'sempre' }

export const desafioSintetico: ChallengeDef = {
  id: 'vila-sintetica-cumprimento', v: CHALLENGE_SCHEMA, lang: 'es',
  titulo: 'Cumprimento na praça', modalidade: 'escolha-dialogo', skill: 'fala',
  mecanismo: 'Cumprimentar a moradora e responder ao olá.',
  contexto: { quest: 'vila-sintetica-cumprimento', no: 'zia_oi', npc: 'zia', fimFlags: ['zia:feito'], cena: 'Zia espera um cumprimento na praça de teste.' },
  porNivel: {
    A1: { suporte: 'Tradução visível.', complexidade: 'Uma palavra.' },
    A2: { suporte: 'Tradução ao tocar.', complexidade: 'Cumprimento e resposta.' },
    B1: { suporte: 'Tradução sob pedido.', complexidade: 'Cumprimento espontâneo.' },
  },
  evidencia: { demonstrado: 'Produção própria do cumprimento.', exposicao: 'Escolha guiada.' },
  assistPermitida: ['nenhuma', 'glosa'],
  interesse: { id: 'interesse:cotidiano', titulo: 'Cotidiano', detalhe: 'Cumprimentar quem mora na praça.' },
}

export const cidadeSintetica: CityContent = {
  id: 'vila-sintetica',
  name: 'Vila Sintética · Praça de Teste',
  lang: 'es',
  speakers: { zia: 'Zia' },
  npcs: [
    { id: 'zia', who: 'zia', at: { x: 2, z: 3 }, node: 'zia_oi', done: 'zia:feito', color: '#3a6ab0',
      role: 'Moradora de teste', summary: 'Cumprimenta em espanhol quem chega à praça.' },
  ],
  intro: 'Uma praça mínima de teste, sem nenhum campo de Freiburg.',
  dialog: { A1: dialog, A2: dialog, B1: dialog },
  barks: { A1: barks, A2: barks, B1: barks },
  tuning: { A1: tuning, A2: tuning, B1: tuning },
  lexicon: [{ de: 'hola', pt: 'oi', re: 'hola' }],
  helpers: { repeat: 'Otra vez, por favor.', slow: 'Más despacio, por favor.' },
  challenges: [desafioSintetico],
  memoria: ['zia:'],
}

export const mapaSintetico: MapData = {
  bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
  ground: '#c9b791',
  boxes: [],
  props: [],
  labels: [],
  water: [],
  branchOk: [],
  branchWrong: [],
  // Âncoras ainda exigidas pelo tipo atual do núcleo (t1/#619 relaxa); a cidade não usa nenhuma.
  anchors: { start: { x: 0, z: 0 }, hug: { x: 0, z: 0 }, lena: { x: 0, z: 0 }, lenaWait: { x: 0, z: 0 }, decoys: [], clumps: [] },
}
