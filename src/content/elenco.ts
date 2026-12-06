// Elenco: altura de cada personagem (em metros, contra a porta de 2,12 m), de onde vêm os clipes
// e que gestos cada um faz. Dados puros; o motor está em src/core/comportamento.ts.
// Clipes: biblioteca do Meshy (procedência em public/modelos/CREDITOS.md), transferidos para cada
// esqueleto por src/render/clipe.ts e conferidos em src/render/elenco.test.ts.
import type { Gesto, Perfil } from '../core/comportamento.ts'
import { escala } from './escala.ts'

export interface Papel {
  modelo: string
  /** altura em pé, do chão ao topo da cabeça */
  altura: number
  /** pacotes de animação extras (public/modelos/<nome>.glb) */
  clipes: string[]
  /** clipes por gesto abstrato; mais de um = variantes em rodízio */
  gestos: Partial<Record<Gesto, string[]>>
  perfil: Perfil
}

export const elenco = {
  heroi: {
    modelo: 'heroi_ele',
    altura: escala.adulto.altura,
    clipes: ['anim/heroi'],
    gestos: {
      ocioso: ['Idle_02', 'Idle_03'],
      olhar: ['Long_Breathe_and_Look_Around'],
      cocar: ['Confused_Scratch'],
      // o herói anda a 1,45 m/s: só o Quick_Walk (1,37 m/s natural) assenta o pé; os lentos ficam para quando ele desacelera
      andar: ['Quick_Walk', 'Casual_Walk', 'Thoughtful_Walk'],
      correr: ['Run_02'],
      acenar: ['Big_Wave_Hello'],
      concordar: ['Agree_Gesture'],
      ombros: ['Shrug'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
      comemorar: ['Victory_Cheer'],
      pegar: ['Collect_Object'],
    },
    perfil: {
      // parado muito tempo, o herói respira, olha em volta, coça a cabeça
      ocioso: [
        { gesto: 'ocioso', dur: [5, 9], peso: 5 },
        { gesto: 'olhar', dur: [4, 6], peso: 2 },
        { gesto: 'cocar', dur: [3, 4], peso: 1 },
      ],
      conversa: ['ouvir', 'concordar', 'falar', 'ouvir', 'ombros'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 0,
      intervaloCumprimento: 999,
    },
  },
  hug: {
    modelo: 'frau_hug',
    // senhora alemã de ~65 anos; antes 1,62 m (menor que a média)
    altura: 1.64,
    clipes: ['anim/hug'],
    gestos: {
      ocioso: ['Idle', 'Idle_5'],
      olhar: ['Long_Breathe_and_Look_Around'],
      cintura: ['Hand_on_Hip_Gesture'],
      andar: ['Walking_Woman', 'Walk'],
      correr: ['Run'],
      acenar: ['Wave_One_Hand', 'Wave'],
      concordar: ['Agree_Gesture'],
      negar: ['Finger_Wag_No'],
      falar: ['Stand_and_Chat', 'Talk_with_Right_Hand_Open', 'Talk_with_Left_Hand_on_Hip'],
      ouvir: ['Interact'],
      arrumar: ['Female_Stand_Pick_Fruit_Basket', 'Female_Crouch_Pick_Up_Place_Side'],
      cobrar: ['Checkout_Gesture'],
    },
    perfil: {
      ocioso: [
        { gesto: 'arrumar', dur: [4, 7], peso: 4, lugar: 'estante' },
        { gesto: 'olhar', dur: [3, 5], peso: 1, lugar: 'estante' },
        { gesto: 'cobrar', dur: [5, 7], peso: 2, lugar: 'balcao' },
        { gesto: 'ocioso', dur: [3, 6], peso: 3, lugar: 'balcao' },
        { gesto: 'cintura', dur: [2, 4], peso: 1, lugar: 'balcao' },
      ],
      conversa: ['falar', 'concordar', 'falar', 'ouvir', 'falar', 'negar'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 3.2,
      intervaloCumprimento: 30,
    },
  },
  lena: {
    modelo: 'lena',
    // tamanho de gente adulta (decisão do Caio, 06/12: "uns 1,65 m"); antes 1,18 e depois 1,30
    altura: 1.65,
    clipes: ['anim/lena'],
    gestos: {
      ocioso: ['Happy_Sway_Standing'],
      olhar: ['Look_Around_Dumbfounded'],
      brincar: ['Indoor_Play', 'Hop_with_Arms_Raised'],
      pular: ['Happy_jump_f'],
      andar: ['Skip_Forward'],
      saltitar: ['Skip_Forward'],
      correr: ['Run_02'],
      socorro: ['Wave_for_Help'],
      acenar: ['Big_Wave_Hello'],
      comemorar: ['Cheer_with_Both_Hands_Up'],
      birra: ['Angry_Stomp'],
      negar: ['Finger_Wag_No'],
      falar: ['Happy_Sway_Standing'],
    },
    perfil: {
      ocioso: [
        { gesto: 'ocioso', dur: [3, 6], peso: 4 },
        { gesto: 'brincar', dur: [3, 5], peso: 3 },
        { gesto: 'pular', dur: [2, 3], peso: 1 },
        { gesto: 'olhar', dur: [3, 4], peso: 1 },
      ],
      conversa: ['falar', 'comemorar', 'falar', 'negar'],
      cumprimento: ['acenar'],
      andar: ['saltitar'],
      raioNotar: 4,
      intervaloCumprimento: 25,
      // com 1,65 m, saltitar cobre até ~1,9 m/s e correr a partir de ~2,35: troca no meio
      correrAcima: 2.1,
    },
  },
} satisfies Record<string, Papel>

/** Clipes que ficam no ar por mais tempo (parado, andando, conversando) precisam olhar para a frente. */
export const gestosLongos: Gesto[] = ['ocioso', 'andar', 'falar', 'ouvir']
