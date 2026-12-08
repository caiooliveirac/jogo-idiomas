// Elenco: altura de cada personagem (em metros, contra a porta de 2,12 m), de onde vêm os clipes
// e que gestos cada um faz. Dados puros; o motor está em src/core/comportamento.ts.
// Clipes: biblioteca do Meshy (procedência em public/modelos/CREDITOS.md), transferidos para cada
// esqueleto por src/render/clipe.ts e conferidos em src/render/elenco.test.ts.
import type { Gesto, Perfil } from '../core/comportamento.ts'
import { escala } from './escala.ts'
import { elencoCairo } from './cairo-elenco.ts'
import { elencoFreiburg } from './freiburg-elenco.ts'
import { elencoKyoto } from './kyoto-elenco.ts'
import { elencoStrasbourg } from './strasbourg-elenco.ts'
import { elencoXian } from './xian-elenco.ts'
import { elencoDublin } from './dublin-elenco.ts'

export interface Papel {
  modelo: string
  /** altura em pé, do chão ao topo da cabeça */
  altura: number
  /** pacotes de animação extras (public/modelos/<nome>.glb) */
  clipes: string[]
  /** clipes por gesto abstrato; mais de um = variantes em rodízio */
  gestos: Partial<Record<Gesto, string[]>>
  perfil: Perfil
  /** postura, respiração e atenção do olhar (src/render/vivacidade.ts › jeitos) */
  jeito?: 'normal' | 'idoso' | 'ereto' | 'agitado' | 'crianca'
}

/**
 * Elenco ANTIGO, congelado em 07/12/2026 (zonas). Morador novo NÃO entra aqui: vai em
 * `src/content/<cidade>-elenco.ts`, que só a missão daquela cidade edita. Antes toda missão de
 * cidade acrescentava o seu morador no fim deste objeto e as cidades colidiam na mesma linha.
 * A ordem importa (`Object.values(elenco).find(...modelo)` pega o primeiro): base antes das cidades.
 */
export const ELENCO_BASE = {
  heroi: {
    modelo: 'heroi_ele',
    altura: escala.adulto.altura,
    clipes: ['anim/heroi', 'anim/acoes', 'anim/homem', 'anim/variacoes'],
    gestos: {
      // parado: 9 jeitos em rodízio (os que ficam em pé e olham para a frente; Idle 5, 8, 10, 13 e 14
      // e o antigo Idle_03 abrem as pernas ou baixam a cabeça e ficaram de fora: medida em elenco.test)
      ocioso: ['Idle_02', 'Idle_3', 'Idle_7', 'Idle_11', 'Idle_4', 'Idle_9', 'Idle_6', 'Idle_12', 'Idle_15'],
      olhar: ['Long_Breathe_and_Look_Around', 'Short_Breathe_and_Look_Around'],
      cocar: ['Confused_Scratch'],
      telefone: ['Phone_Call_Gesture'],
      beber: ['Stand_and_Drink'],
      cintura: ['Hand_on_Hip_Gesture'],
      cansado: ['Catching_Breath'],
      // andar padrão: o jeito escolhido em `estilosAndar` (o 1º é o padrão); aqui fica a reserva
      andar: ['walking_2'],
      correr: ['Run_02'],
      pular: ['Regular_Jump'],
      pularCorrendo: ['Run_and_Jump'],
      rolar: ['Roll_Dodge'],
      reverencia: ['Gentlemans_Bow'],
      dancar: ['Hip_Hop_Dance', 'Joyful_Dance_with_Hand_Sway'],
      joinha: ['Half_Squat_with_Thumb_Up'],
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
        { gesto: 'ocioso', dur: [4, 8], peso: 6 },
        { gesto: 'olhar', dur: [4, 6], peso: 2 },
        { gesto: 'cocar', dur: [3, 4], peso: 1 },
        { gesto: 'telefone', dur: [4, 6], peso: 1 },
        { gesto: 'beber', dur: [3, 5], peso: 1 },
        { gesto: 'cintura', dur: [3, 4], peso: 1 },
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
    jeito: 'idoso',
    // senhora alemã de ~65 anos; antes 1,62 m (menor que a média)
    altura: 1.64,
    clipes: ['anim/hug'],
    gestos: {
      ocioso: ['Idle'],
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
    // Lena Vogt, estudante, neta da Hug (T-17): adulta, ~1,65 m; sempre um pouco atrasada
    modelo: 'lena',
    altura: 1.65,
    clipes: ['anim/lena', 'anim/mulher'],
    gestos: {
      // Idle_5 abre as pernas e baixa a cabeça 6 cm: fica de fora do ocioso
      ocioso: ['Idle_6', 'Happy_Sway_Standing'],
      olhar: ['Long_Breathe_and_Look_Around'],
      telefone: ['Phone_Conversation'],
      andar: ['Walking_Woman', 'Quick_Walk'],
      apressado: ['Texting_Walk_inplace'],
      correr: ['Run_02'],
      socorro: ['Wave_for_Help'],
      acenar: ['Wave_One_Hand', 'Big_Wave_Hello'],
      comemorar: ['Cheer_with_Both_Hands_Up'],
      negar: ['Finger_Wag_No'],
      falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'],
      ombros: ['Shrug'],
    },
    perfil: {
      ocioso: [
        { gesto: 'ocioso', dur: [3, 6], peso: 4 },
        { gesto: 'telefone', dur: [4, 6], peso: 2 },
        { gesto: 'olhar', dur: [3, 4], peso: 1 },
      ],
      conversa: ['falar', 'ombros', 'falar', 'comemorar'],
      cumprimento: ['acenar'],
      andar: ['andar', 'apressado'],
      raioNotar: 4,
      intervaloCumprimento: 25,
      correrAcima: 2.1,
    },
  },
  mia: {
    // Mia Hoffmann, 8 anos, do barquinho no Bächle (T-17).
    modelo: 'mia_diorama',
    jeito: 'crianca',
    altura: 1.28,
    clipes: ['anim/lena', 'anim/crianca'],
    gestos: {
      ocioso: ['Happy_Sway_Standing'],
      olhar: ['Look_Around_Dumbfounded'],
      cocar: ['Confused_Scratch'],
      brincar: ['Indoor_Play', 'Hop_with_Arms_Raised'],
      pularCorda: ['Jump_Rope'],
      pular: ['Happy_jump_f'],
      andar: ['Skip_Forward'],
      saltitar: ['Skip_Forward'],
      correr: ['Run_02'],
      acenar: ['Big_Wave_Hello'],
      comemorar: ['Cheer_with_Both_Hands_Up'],
      falar: ['Happy_Sway_Standing'],
    },
    perfil: {
      // curiosa, falante, imaginativa: brinca, põe o barquinho na água, olha as estrelas
      ocioso: [
        { gesto: 'pularCorda', dur: [4, 6], peso: 3 },
        { gesto: 'brincar', dur: [3, 5], peso: 2 },
        { gesto: 'cocar', dur: [2, 3], peso: 1 },
      ],
      conversa: ['falar', 'comemorar', 'falar', 'pular'],
      cumprimento: ['acenar'],
      andar: ['saltitar'],
      raioNotar: 5,
      intervaloCumprimento: 20,
      // corpo diorama: cabeça grande, perna curta; saltitar cobre até ~1,3 m/s, correr a partir de ~1,7
      // (chutar e agachar saíram: o rosto girava 23° e 73° a mais que no original nesse esqueleto)
      correrAcima: 1.5,
    },
  },
  hoffmann: {
    // Jonas Hoffmann, pai da Mia (nome colide com o legado: ver roteiro).
    modelo: 'jonas_hoffmann',
    altura: 1.78,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes'],
    gestos: {
      ocioso: ['Idle_02', 'Idle_4', 'Idle_12'],
      olhar: ['Long_Breathe_and_Look_Around'],
      telefone: ['Phone_Call_Gesture'],
      cintura: ['Hand_on_Hip_Gesture'],
      andar: ['Quick_Walk', 'Casual_Walk'],
      correr: ['Run_02'],
      acenar: ['Big_Wave_Hello'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'],
      comemorar: ['Victory_Cheer'],
    },
    perfil: {
      // de olho na filha; atende o telefone, cruza a mão na cintura
      ocioso: [
        { gesto: 'ocioso', dur: [4, 7], peso: 4 },
        { gesto: 'olhar', dur: [3, 5], peso: 2 },
        { gesto: 'telefone', dur: [4, 6], peso: 1 },
        { gesto: 'cintura', dur: [2, 4], peso: 1 },
      ],
      conversa: ['ouvir', 'falar', 'concordar', 'falar'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 3.5,
      intervaloCumprimento: 40,
    },
  },
  yilmaz: {
    // Frau Yilmaz, banca de frutas do Münstermarkt: calorosa, prática, enérgica.
    modelo: 'yilmaz',
    altura: 1.66,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle', 'Idle_6'],
      arrumar: ['Female_Stand_Pick_Fruit_Basket', 'Female_Crouch_Pick_Fruit_Basket_Stand'],
      apregoar: ['Talk_Passionately'],
      cobrar: ['Checkout_Gesture'],
      andar: ['Walking_Woman'],
      acenar: ['Wave_One_Hand'],
      concordar: ['Agree_Gesture'],
      falar: ['Talk_with_Hands_Open', 'Talk_Passionately'],
      ouvir: ['Listening_Gesture'],
      ombros: ['Shrug'],
    },
    perfil: {
      ocioso: [
        { gesto: 'arrumar', dur: [4, 6], peso: 4 },
        { gesto: 'apregoar', dur: [3, 5], peso: 3 },
        { gesto: 'cobrar', dur: [4, 6], peso: 2 },
        { gesto: 'ocioso', dur: [2, 4], peso: 1 },
      ],
      conversa: ['falar', 'concordar', 'falar', 'ombros', 'ouvir'],
      cumprimento: ['acenar', 'apregoar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 25,
    },
  },
  meier: {
    // Herr Meier, queijos do Münstermarkt: tranquilo, irônico, leal.
    modelo: 'meier',
    jeito: 'idoso',
    altura: 1.76,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_9', 'Idle_15'],
      cintura: ['Hand_on_Hip_Gesture'],
      cobrar: ['Checkout_Gesture'],
      pegar: ['Collect_Object'],
      beber: ['Stand_and_Drink'],
      andar: ['Quick_Walk', 'Casual_Walk'],
      acenar: ['Big_Wave_Hello'],
      concordar: ['Agree_Gesture'],
      ombros: ['Shrug'],
      negar: ['Finger_Wag_No'],
      falar: ['Stand_and_Chat', 'Talk_with_Hands_Open'],
      ouvir: ['Listening_Gesture'],
    },
    perfil: {
      // calmo: pouco gesto, café na mão, cobra sem pressa
      ocioso: [
        { gesto: 'ocioso', dur: [5, 9], peso: 4 },
        { gesto: 'beber', dur: [4, 6], peso: 2 },
        { gesto: 'cobrar', dur: [4, 6], peso: 2 },
        { gesto: 'cintura', dur: [3, 5], peso: 1 },
      ],
      conversa: ['ouvir', 'falar', 'ombros', 'falar', 'negar'],
      cumprimento: ['concordar'],
      andar: ['andar'],
      raioNotar: 3,
      intervaloCumprimento: 45,
    },
  },
  joris: {
    // Joris Beck, oficial em andança (espelho do herói): passa pela praça carregando a trouxa.
    modelo: 'joris',
    jeito: 'ereto',
    altura: 1.78,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes'],
    gestos: {
      ocioso: ['Idle_02', 'Idle_3', 'Idle_11'],
      cansado: ['Catching_Breath'],
      sentarChao: ['Sit_Cross_Legged_on_Floor'],
      beber: ['Stand_and_Drink'],
      olhar: ['Long_Breathe_and_Look_Around'],
      andar: ['Confident_Strut', 'Quick_Walk'],
      carregar: ['Carry_Heavy_Object_Walk'],
      correr: ['Run_02'],
      acenar: ['Big_Wave_Hello'],
      concordar: ['Agree_Gesture'],
      falar: ['Talk_Passionately', 'Talk_with_Hands_Open'],
      ouvir: ['Listening_Gesture'],
      comemorar: ['Victory_Cheer'],
    },
    perfil: {
      // anda muito: chega cansado, bebe água, senta no chão, olha a cidade
      ocioso: [
        { gesto: 'cansado', dur: [3, 4], peso: 2 },
        { gesto: 'beber', dur: [3, 5], peso: 2 },
        { gesto: 'sentarChao', dur: [6, 9], peso: 1 },
        { gesto: 'olhar', dur: [3, 5], peso: 2 },
        { gesto: 'ocioso', dur: [3, 5], peso: 2 },
      ],
      conversa: ['falar', 'ouvir', 'falar', 'comemorar'],
      cumprimento: ['acenar'],
      andar: ['andar', 'carregar'],
      raioNotar: 4,
      intervaloCumprimento: 30,
    },
  },
  sommer: {
    // Frau Sommer, relojoeira (1ª mestre; oficina ainda não existe).
    modelo: 'sommer',
    jeito: 'ereto',
    altura: 1.62,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      inspecionar: ['Female_Bend_Over_Pick_Up_Inspect'],
      cocar: ['Confused_Scratch'],
      andar: ['Walking_Woman'],
      acenar: ['Wave_One_Hand'],
      concordar: ['Agree_Gesture'],
      falar: ['Talk_with_Hands_Open'],
      ouvir: ['Listening_Gesture'],
    },
    perfil: {
      // precisa, econômica nas palavras: quase só trabalha
      ocioso: [
        { gesto: 'inspecionar', dur: [5, 8], peso: 5 },
        { gesto: 'ocioso', dur: [3, 5], peso: 2 },
        { gesto: 'cocar', dur: [2, 3], peso: 1 },
      ],
      conversa: ['ouvir', 'concordar', 'falar', 'ouvir'],
      cumprimento: ['concordar'],
      andar: ['andar'],
      raioNotar: 2.5,
      intervaloCumprimento: 60,
    },
  },
  lenz: {
    // Dr. Lenz, arquivista (mistério do pão; arquivo ainda não existe).
    modelo: 'lenz',
    jeito: 'ereto',
    altura: 1.68,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      inspecionar: ['Female_Bend_Over_Pick_Up_Inspect'],
      cocar: ['Headache_Relief', 'Confused_Scratch'],
      olhar: ['Long_Breathe_and_Look_Around'],
      andar: ['Walking_Woman'],
      apressado: ['Quick_Walk'],
      acenar: ['Wave_One_Hand'],
      concordar: ['Agree_Gesture'],
      falar: ['Talk_with_Hands_Open'],
      ouvir: ['Listening_Gesture'],
      ombros: ['Shrug'],
    },
    perfil: {
      // concentrada, rigorosa com fontes
      ocioso: [
        { gesto: 'inspecionar', dur: [4, 7], peso: 4 },
        { gesto: 'cocar', dur: [2, 4], peso: 2 },
        { gesto: 'olhar', dur: [3, 4], peso: 1 },
      ],
      conversa: ['ouvir', 'falar', 'ombros', 'falar'],
      cumprimento: ['acenar'],
      andar: ['andar', 'apressado'],
      raioNotar: 3,
      intervaloCumprimento: 40,
    },
  },
  seidel: {
    // Martina Seidel, dona da Weinstube am Bächle (interior ainda não existe).
    modelo: 'seidel',
    altura: 1.70,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      cobrar: ['Checkout_Gesture'],
      beber: ['Stand_and_Drink'],
      brindar: ['Cheer_with_One_Hand_Up'],
      andar: ['Walking_Woman', 'Quick_Walk'],
      acenar: ['Wave_One_Hand'],
      concordar: ['Agree_Gesture'],
      falar: ['Stand_and_Chat', 'Talk_with_Hands_Open'],
      ouvir: ['Listening_Gesture'],
    },
    perfil: {
      // acolhedora, organizada, bom humor
      ocioso: [
        { gesto: 'cobrar', dur: [4, 6], peso: 3 },
        { gesto: 'ocioso', dur: [3, 5], peso: 2 },
        { gesto: 'beber', dur: [3, 5], peso: 1 },
        { gesto: 'brindar', dur: [2, 3], peso: 1 },
      ],
      conversa: ['falar', 'concordar', 'ouvir', 'falar'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 30,
    },
  },
  vogt: {
    // Opa Vogt, avô da Lena, freguês antigo da Weinstube: devagar, copo na mão, olha muito
    modelo: 'base_old',
    jeito: 'idoso',
    altura: 1.72,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_9', 'Idle_15'],
      olhar: ['Long_Breathe_and_Look_Around', 'Short_Breathe_and_Look_Around'],
      beber: ['Stand_and_Drink'],
      cocar: ['Confused_Scratch'],
      cintura: ['Hand_on_Hip_Gesture'],
      andar: ['Casual_Walk'],
      acenar: ['Big_Wave_Hello'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'],
      negar: ['Finger_Wag_No'],
    },
    perfil: {
      ocioso: [
        { gesto: 'beber', dur: [5, 8], peso: 3 },
        { gesto: 'ocioso', dur: [6, 10], peso: 3 },
        { gesto: 'olhar', dur: [4, 6], peso: 2 },
        { gesto: 'cocar', dur: [2, 3], peso: 1 },
      ],
      conversa: ['ouvir', 'falar', 'negar', 'falar', 'concordar'],
      cumprimento: ['concordar'],
      andar: ['andar'],
      raioNotar: 3,
      intervaloCumprimento: 60,
    },
  },
  // Kyoto (07/12): moradores reusam corpos do acervo já rigados e conferidos (figurantes do Tripo) com os
  // clipes do Meshy; sem modelo próprio até o Caio aprovar conceito. O Haruto é o mesmo corpo em Freiburg e em Kyoto.
  haruto: {
    // Haruto, carpinteiro de templos: calmo, mãos ocupadas, cumprimenta com a cabeça
    modelo: 'fig_trabalhador',
    jeito: 'ereto',
    altura: 1.7,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes', 'anim/acoes'],
    gestos: {
      ocioso: ['Idle_02', 'Idle_3', 'Idle_7'],
      olhar: ['Long_Breathe_and_Look_Around'],
      cintura: ['Hand_on_Hip_Gesture'],
      andar: ['Casual_Walk'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'cintura', dur: [3, 5], peso: 2 },
        { gesto: 'ocioso', dur: [5, 8], peso: 3 },
        { gesto: 'olhar', dur: [3, 5], peso: 1 },
      ],
      conversa: ['ouvir', 'falar', 'concordar', 'falar'],
      cumprimento: ['concordar'],
      andar: ['andar'],
      raioNotar: 3,
      intervaloCumprimento: 45,
    },
  },
  tanaka: {
    // Tanaka-san, dona da casa de chá: serve, cobra, conversa com as mãos
    modelo: 'fig_senhora',
    jeito: 'idoso',
    altura: 1.58,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      olhar: ['Long_Breathe_and_Look_Around'],
      pegar: ['Female_Stand_Pick_Fruit_Basket'],
      cobrar: ['Checkout_Gesture'],
      andar: ['Walking_Woman'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'pegar', dur: [3, 5], peso: 3 },
        { gesto: 'cobrar', dur: [2, 3], peso: 2 },
        { gesto: 'ocioso', dur: [4, 7], peso: 2 },
      ],
      conversa: ['falar', 'ouvir', 'falar', 'cobrar'],
      cumprimento: ['falar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 40,
    },
  },
  mei: {
    // Mei, aprendiz do Haruto: varre o templo (pegar/agachar), olha quem chega
    modelo: 'fig_turista',
    altura: 1.6,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      olhar: ['Long_Breathe_and_Look_Around'],
      pegar: ['Female_Stand_Pick_Fruit_Basket'],
      andar: ['Walking_Woman', 'Quick_Walk'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'pegar', dur: [3, 6], peso: 3 },
        { gesto: 'olhar', dur: [3, 5], peso: 2 },
        { gesto: 'ocioso', dur: [3, 5], peso: 1 },
      ],
      conversa: ['ouvir', 'falar', 'ouvir'],
      cumprimento: ['falar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 30,
    },
  },
  // Xi'an (07/12): reusam corpos e clipes já conferidos (sem .glb novo até o Caio aprovar conceito).
  laoma: {
    // Lǎo Mǎ, dono da loja de paomo: barulhento, generoso, mãos na cintura atrás do balcão, ri alto
    modelo: 'fig_trabalhador',
    jeito: 'idoso',
    altura: 1.7,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes', 'anim/acoes'],
    gestos: {
      ocioso: ['Idle_02', 'Idle_3', 'Idle_7'],
      olhar: ['Long_Breathe_and_Look_Around'],
      cintura: ['Hand_on_Hip_Gesture'],
      andar: ['Casual_Walk'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'cintura', dur: [3, 5], peso: 3 },
        { gesto: 'ocioso', dur: [4, 7], peso: 3 },
        { gesto: 'olhar', dur: [3, 5], peso: 1 },
      ],
      conversa: ['falar', 'concordar', 'falar', 'ouvir'],
      cumprimento: ['falar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 40,
    },
  },
  xiaoyun: {
    // Xiǎo Yún, neta do Lǎo Mǎ: faz a conta no celular, olha quem chega da estação
    modelo: 'fig_turista',
    altura: 1.6,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      olhar: ['Long_Breathe_and_Look_Around'],
      pegar: ['Female_Stand_Pick_Fruit_Basket'],
      andar: ['Walking_Woman', 'Quick_Walk'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'olhar', dur: [3, 5], peso: 3 },
        { gesto: 'ocioso', dur: [3, 6], peso: 2 },
        { gesto: 'pegar', dur: [3, 5], peso: 1 },
      ],
      conversa: ['ouvir', 'falar', 'ouvir'],
      cumprimento: ['falar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 30,
    },
  },
  // Xi'an (#349): mais três moradores com corpos do acervo já rigados, distintos entre si e do Lǎo Mǎ/Xiǎo Yún
  laobai: {
    // Lǎo Bái, barraca de 肉夹馍 e 凉皮, rival e amigo do Lǎo Mǎ: corta, embrulha, cobra pelo QR, fala alto
    modelo: 'base_m',
    jeito: 'ereto',
    altura: 1.76,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes', 'anim/acoes'],
    gestos: {
      ocioso: ['Idle_02', 'Idle_3', 'Idle_7'],
      olhar: ['Short_Breathe_and_Look_Around'],
      pegar: ['Collect_Object'],
      cobrar: ['Checkout_Gesture'],
      cintura: ['Hand_on_Hip_Gesture'],
      andar: ['Casual_Walk'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'pegar', dur: [2, 4], peso: 3 },
        { gesto: 'cobrar', dur: [2, 3], peso: 2 },
        { gesto: 'ocioso', dur: [3, 6], peso: 2 },
        { gesto: 'cintura', dur: [3, 5], peso: 1 },
      ],
      conversa: ['falar', 'ouvir', 'falar', 'concordar'],
      cumprimento: ['falar'],
      andar: ['andar'],
      raioNotar: 5,
      intervaloCumprimento: 25,
    },
  },
  yangayi: {
    // Yáng Āyí, irmã mais velha do Lǎo Bái, faz e vende 皮影 na viela 化觉巷: mãos ocupadas, mostra as figuras
    modelo: 'fig_senhora',
    jeito: 'idoso',
    altura: 1.58,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      olhar: ['Long_Breathe_and_Look_Around'],
      pegar: ['Female_Stand_Pick_Fruit_Basket'],
      cobrar: ['Checkout_Gesture'],
      andar: ['Walking_Woman'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'pegar', dur: [3, 5], peso: 3 },
        { gesto: 'ocioso', dur: [4, 7], peso: 2 },
        { gesto: 'olhar', dur: [3, 5], peso: 1 },
      ],
      conversa: ['falar', 'ouvir', 'falar'],
      cumprimento: ['falar'],
      andar: ['andar'],
      raioNotar: 3,
      intervaloCumprimento: 45,
    },
  },
  laozhou: {
    // Lǎo Zhōu, aposentado na praça da Torre do Tambor: sem celular, olha a torre, coça a cabeça, conversa devagar
    modelo: 'base_old',
    jeito: 'idoso',
    altura: 1.72,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_9', 'Idle_15'],
      olhar: ['Long_Breathe_and_Look_Around', 'Short_Breathe_and_Look_Around'],
      cocar: ['Confused_Scratch'],
      cintura: ['Hand_on_Hip_Gesture'],
      andar: ['Casual_Walk'],
      acenar: ['Big_Wave_Hello'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'],
    },
    perfil: {
      ocioso: [
        { gesto: 'olhar', dur: [4, 7], peso: 3 },
        { gesto: 'ocioso', dur: [6, 10], peso: 3 },
        { gesto: 'cintura', dur: [3, 5], peso: 1 },
        { gesto: 'cocar', dur: [2, 3], peso: 1 },
      ],
      conversa: ['ouvir', 'falar', 'concordar', 'falar'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 3,
      intervaloCumprimento: 60,
    },
  },
  // Xi'an (#384): mais três corpos do acervo já rigados, distintos entre si e dos cinco moradores anteriores
  hejie: {
    // Hé Jiě, farmacêutica do 大皮院: atrás do balcão, pega caixas na prateleira, cobra, explica com calma
    modelo: 'keller',
    altura: 1.62,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      olhar: ['Long_Breathe_and_Look_Around'],
      pegar: ['Female_Stand_Pick_Fruit_Basket'],
      cobrar: ['Checkout_Gesture'],
      andar: ['Walking_Woman'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'pegar', dur: [3, 5], peso: 3 },
        { gesto: 'cobrar', dur: [2, 4], peso: 2 },
        { gesto: 'ocioso', dur: [4, 7], peso: 2 },
      ],
      conversa: ['ouvir', 'concordar', 'falar', 'ouvir'],
      cumprimento: ['falar'],
      andar: ['andar'],
      raioNotar: 3.5,
      intervaloCumprimento: 40,
    },
  },
  liushifu: {
    // Liú Shīfu, taxista no 站前街: espera passageiro, atende o telefone, mão na cintura, acena para quem sai da estação
    modelo: 'player_m',
    altura: 1.74,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes', 'anim/acoes'],
    gestos: {
      ocioso: ['Idle_02', 'Idle_3', 'Idle_7'],
      telefone: ['Phone_Call_Gesture'],
      cintura: ['Hand_on_Hip_Gesture'],
      olhar: ['Short_Breathe_and_Look_Around'],
      andar: ['Casual_Walk'],
      acenar: ['Big_Wave_Hello'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'olhar', dur: [3, 5], peso: 3 },
        { gesto: 'cintura', dur: [3, 5], peso: 2 },
        { gesto: 'telefone', dur: [3, 5], peso: 2 },
        { gesto: 'ocioso', dur: [3, 6], peso: 2 },
      ],
      conversa: ['falar', 'ouvir', 'falar', 'concordar'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 5,
      intervaloCumprimento: 25,
    },
  },
  aqiang: {
    // Ā Qiáng, estudante do grupo de tambores da Torre: animado, comemora, fala com as mãos
    modelo: 'fig_estudante',
    jeito: 'agitado',
    altura: 1.76,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes', 'anim/acoes'],
    gestos: {
      ocioso: ['Idle_02', 'Idle_11'],
      olhar: ['Short_Breathe_and_Look_Around'],
      telefone: ['Phone_Call_Gesture'],
      beber: ['Stand_and_Drink'],
      andar: ['Quick_Walk'],
      acenar: ['Big_Wave_Hello'],
      concordar: ['Agree_Gesture'],
      joinha: ['Half_Squat_with_Thumb_Up'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_Passionately', 'Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'ocioso', dur: [2, 4], peso: 3 },
        { gesto: 'olhar', dur: [3, 5], peso: 2 },
        { gesto: 'telefone', dur: [3, 5], peso: 1 },
        { gesto: 'beber', dur: [3, 4], peso: 1 },
      ],
      conversa: ['falar', 'joinha', 'falar', 'ouvir'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 5,
      intervaloCumprimento: 20,
    },
  },
  fangli: {
    // Fāng Lì, consertadora de celular no 北广济街: mexe nas peças da banca, atende o telefone, explica com as mãos
    modelo: 'player_f',
    altura: 1.63,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      arrumar: ['Female_Stand_Pick_Fruit_Basket'],
      cobrar: ['Checkout_Gesture'],
      olhar: ['Long_Breathe_and_Look_Around'],
      andar: ['Walking_Woman'],
      acenar: ['Wave_One_Hand'],
      concordar: ['Agree_Gesture'],
      falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'],
      ouvir: ['Listening_Gesture'],
      ombros: ['Shrug'],
    },
    perfil: {
      ocioso: [
        { gesto: 'arrumar', dur: [4, 6], peso: 4 },
        { gesto: 'cobrar', dur: [3, 5], peso: 1 },
        { gesto: 'olhar', dur: [3, 5], peso: 1 },
        { gesto: 'ocioso', dur: [3, 5], peso: 2 },
      ],
      conversa: ['falar', 'ouvir', 'falar', 'ombros'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 25,
    },
  },
  sujing: {
    // Sū Jìng, entregadora de encomendas (快递) no 莲湖路: celular na mão, liga para quem não atende, apressada
    modelo: 'base_young',
    jeito: 'agitado',
    altura: 1.65,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      telefone: ['Phone_Conversation'],
      olhar: ['Long_Breathe_and_Look_Around'],
      andar: ['Walking_Woman', 'Texting_Walk_inplace'],
      apressado: ['Texting_Walk_inplace'],
      acenar: ['Wave_One_Hand'],
      concordar: ['Agree_Gesture'],
      ombros: ['Shrug'],
      falar: ['Talk_with_Hands_Open'],
      ouvir: ['Listening_Gesture'],
    },
    perfil: {
      ocioso: [
        { gesto: 'telefone', dur: [3, 5], peso: 4 },
        { gesto: 'olhar', dur: [3, 5], peso: 2 },
        { gesto: 'ocioso', dur: [3, 5], peso: 1 },
      ],
      conversa: ['falar', 'ouvir', 'falar', 'concordar'],
      cumprimento: ['acenar'],
      andar: ['andar', 'apressado'],
      raioNotar: 4,
      intervaloCumprimento: 25,
    },
  },
  // Cairo (07/12, missão #309): mesmos corpos do acervo e mesmos clipes já conferidos; sem modelo próprio até o Caio aprovar conceito.
  sayyid: {
    // ʿAmm Sayyid, dono da ahwa da Shari' al-Muizz: mãos na cintura, oferece chá, cobra devagar
    modelo: 'fig_trabalhador',
    jeito: 'ereto',
    altura: 1.7,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes', 'anim/acoes'],
    gestos: {
      ocioso: ['Idle_02', 'Idle_3', 'Idle_7'],
      olhar: ['Long_Breathe_and_Look_Around'],
      cintura: ['Hand_on_Hip_Gesture'],
      andar: ['Casual_Walk'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'cintura', dur: [3, 5], peso: 2 },
        { gesto: 'ocioso', dur: [5, 8], peso: 3 },
        { gesto: 'olhar', dur: [3, 5], peso: 1 },
      ],
      conversa: ['falar', 'ouvir', 'falar', 'concordar'],
      cumprimento: ['falar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 40,
    },
  },
  hasan: {
    // Ḥasan, filho do Sayyid, ajuda na ahwa: jovem, curioso, olha quem chega
    modelo: 'fig_estudante',
    altura: 1.74,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes', 'anim/acoes'],
    gestos: {
      ocioso: ['Idle_02', 'Idle_3', 'Idle_7'],
      olhar: ['Long_Breathe_and_Look_Around'],
      cintura: ['Hand_on_Hip_Gesture'],
      andar: ['Casual_Walk'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'ocioso', dur: [4, 7], peso: 2 },
        { gesto: 'olhar', dur: [3, 5], peso: 2 },
        { gesto: 'cintura', dur: [2, 4], peso: 1 },
      ],
      conversa: ['ouvir', 'falar', 'concordar', 'falar'],
      cumprimento: ['concordar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 30,
    },
  },
  // Cairo (#483): Salma, Nadia e Karim ganham corpo do acervo já rigado e conferido (zero .glb novo).
  // Modelos distintos entre si e de hasan (fig_estudante) / sayyid (fig_trabalhador); todos fora do pool da multidão
  // (base_young, player_f, player_m já viraram moradores), para a multidão não vestir rosto de morador.
  salma: {
    // Salma, vizinha que achou a bolsa do Sayyid no banco ao norte da ahwa: devagar, olha a rua, conversa com as mãos
    modelo: 'base_young',
    altura: 1.66,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      olhar: ['Long_Breathe_and_Look_Around'],
      andar: ['Walking_Woman'],
      acenar: ['Wave_One_Hand'],
      concordar: ['Agree_Gesture'],
      ombros: ['Shrug'],
      falar: ['Talk_with_Hands_Open'],
      ouvir: ['Listening_Gesture'],
    },
    perfil: {
      ocioso: [
        { gesto: 'olhar', dur: [3, 5], peso: 3 },
        { gesto: 'ocioso', dur: [4, 7], peso: 2 },
        { gesto: 'ombros', dur: [2, 3], peso: 1 },
      ],
      conversa: ['ouvir', 'falar', 'concordar', 'falar'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 30,
    },
  },
  nadia: {
    // Nadia, banca de frutas em frente ao Qalawun: arruma o cesto, cobra, oferece, fala animada
    modelo: 'player_f',
    altura: 1.63,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      cobrar: ['Checkout_Gesture'],
      arrumar: ['Female_Stand_Pick_Fruit_Basket'],
      beber: ['Stand_and_Drink'],
      olhar: ['Long_Breathe_and_Look_Around'],
      andar: ['Walking_Woman'],
      acenar: ['Wave_One_Hand'],
      concordar: ['Agree_Gesture'],
      falar: ['Talk_Passionately', 'Stand_and_Chat'],
      ouvir: ['Listening_Gesture'],
      ombros: ['Shrug'],
    },
    perfil: {
      ocioso: [
        { gesto: 'arrumar', dur: [4, 6], peso: 3 },
        { gesto: 'cobrar', dur: [2, 3], peso: 2 },
        { gesto: 'ocioso', dur: [3, 5], peso: 2 },
        { gesto: 'olhar', dur: [3, 4], peso: 1 },
      ],
      conversa: ['falar', 'concordar', 'falar', 'cobrar'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 25,
    },
  },
  karim: {
    // Karim, conserta celulares rumo ao Sabil-Kuttab: telefone na mão, pega a peça, cobra, fala com as mãos
    modelo: 'player_m',
    altura: 1.75,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes', 'anim/acoes'],
    gestos: {
      ocioso: ['Idle_02', 'Idle_11'],
      telefone: ['Phone_Call_Gesture'],
      pegar: ['Collect_Object'],
      olhar: ['Short_Breathe_and_Look_Around'],
      andar: ['Casual_Walk'],
      acenar: ['Big_Wave_Hello'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'telefone', dur: [3, 5], peso: 3 },
        { gesto: 'pegar', dur: [2, 4], peso: 2 },
        { gesto: 'ocioso', dur: [3, 6], peso: 2 },
        { gesto: 'olhar', dur: [3, 4], peso: 1 },
      ],
      conversa: ['falar', 'ouvir', 'falar', 'concordar'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 30,
    },
  },
  // Cairo (#544): Dr. Tarek, farmacêutico veterano na calçada leste da Shari' al-Muizz. Corpo base_old já rigado
  // e conferido (zero .glb novo), distinto dos outros 5 do Cairo (fig_estudante, fig_trabalhador, base_young,
  // player_f, player_m) e fora do pool da multidão. Idoso: devagar, mão na cintura, olha a rua, fala com calma.
  tarek: {
    modelo: 'base_old',
    jeito: 'idoso',
    altura: 1.72,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_9', 'Idle_15'],
      olhar: ['Long_Breathe_and_Look_Around', 'Short_Breathe_and_Look_Around'],
      cintura: ['Hand_on_Hip_Gesture'],
      cocar: ['Confused_Scratch'],
      andar: ['Casual_Walk'],
      acenar: ['Big_Wave_Hello'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'],
      negar: ['Finger_Wag_No'],
    },
    perfil: {
      ocioso: [
        { gesto: 'cintura', dur: [4, 7], peso: 3 },
        { gesto: 'ocioso', dur: [6, 10], peso: 3 },
        { gesto: 'olhar', dur: [4, 6], peso: 2 },
        { gesto: 'cocar', dur: [2, 3], peso: 1 },
      ],
      conversa: ['ouvir', 'falar', 'negar', 'falar', 'concordar'],
      cumprimento: ['concordar'],
      andar: ['andar'],
      raioNotar: 3,
      intervaloCumprimento: 60,
    },
  },
  nico: {
    // Nico, entregador de bicicleta: pressa, telefone, fôlego curto nas paradas
    modelo: 'player_m',
    jeito: 'agitado',
    altura: 1.78,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes', 'anim/acoes'],
    gestos: {
      ocioso: ['Idle_02', 'Idle_11'],
      telefone: ['Phone_Call_Gesture'],
      cansado: ['Catching_Breath'],
      pegar: ['Collect_Object'],
      olhar: ['Short_Breathe_and_Look_Around'],
      andar: ['Quick_Walk'],
      correr: ['Run_02'],
      acenar: ['Big_Wave_Hello'],
      concordar: ['Agree_Gesture'],
      joinha: ['Half_Squat_with_Thumb_Up'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_Passionately', 'Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'telefone', dur: [3, 5], peso: 3 },
        { gesto: 'pegar', dur: [2, 3], peso: 2 },
        { gesto: 'cansado', dur: [2, 4], peso: 2 },
        { gesto: 'ocioso', dur: [2, 4], peso: 1 },
      ],
      conversa: ['falar', 'joinha', 'falar', 'ouvir'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 5,
      intervaloCumprimento: 20,
    },
  },
  selin: {
    // Selin, do café: atende, serve, sonha com a própria bicicleta de café
    modelo: 'player_f',
    altura: 1.66,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      cobrar: ['Checkout_Gesture'],
      beber: ['Stand_and_Drink'],
      arrumar: ['Female_Stand_Pick_Fruit_Basket'],
      olhar: ['Long_Breathe_and_Look_Around'],
      andar: ['Walking_Woman'],
      acenar: ['Wave_One_Hand'],
      concordar: ['Agree_Gesture'],
      falar: ['Talk_Passionately', 'Stand_and_Chat'],
      ouvir: ['Listening_Gesture'],
      ombros: ['Shrug'],
    },
    perfil: {
      ocioso: [
        { gesto: 'cobrar', dur: [4, 6], peso: 3 },
        { gesto: 'arrumar', dur: [3, 5], peso: 3 },
        { gesto: 'beber', dur: [3, 4], peso: 1 },
        { gesto: 'ocioso', dur: [3, 5], peso: 2 },
      ],
      conversa: ['falar', 'concordar', 'falar', 'ombros'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 25,
    },
  },
  fumiko: {
    // Fumiko, vizinha de Kyoto (calçada oeste): cozinha na porta de casa, serve chá, mexe nas coisas, conversa animada
    modelo: 'player_f',
    altura: 1.62,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_02', 'Idle_6'],
      arrumar: ['Female_Stand_Pick_Fruit_Basket'],
      beber: ['Stand_and_Drink'],
      olhar: ['Long_Breathe_and_Look_Around'],
      andar: ['Walking_Woman'],
      acenar: ['Wave_One_Hand'],
      concordar: ['Agree_Gesture'],
      falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'],
      ouvir: ['Listening_Gesture'],
    },
    perfil: {
      ocioso: [
        { gesto: 'arrumar', dur: [4, 6], peso: 4 },
        { gesto: 'beber', dur: [3, 4], peso: 1 },
        { gesto: 'olhar', dur: [3, 5], peso: 1 },
        { gesto: 'ocioso', dur: [3, 5], peso: 2 },
      ],
      conversa: ['falar', 'ouvir', 'falar', 'concordar'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 30,
    },
  },
  kazuo: {
    // Kazuo-san, senhorio das machiya antigas (largo sul): idoso, mão na cintura, olha as casas, fala devagar
    modelo: 'base_old',
    jeito: 'idoso',
    altura: 1.7,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes'],
    gestos: {
      ocioso: ['Idle_9', 'Idle_15'],
      olhar: ['Long_Breathe_and_Look_Around', 'Short_Breathe_and_Look_Around'],
      cintura: ['Hand_on_Hip_Gesture'],
      cocar: ['Confused_Scratch'],
      andar: ['Casual_Walk'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
      negar: ['Finger_Wag_No'],
    },
    perfil: {
      ocioso: [
        { gesto: 'cintura', dur: [4, 7], peso: 3 },
        { gesto: 'olhar', dur: [4, 6], peso: 3 },
        { gesto: 'ocioso', dur: [6, 10], peso: 2 },
        { gesto: 'cocar', dur: [2, 3], peso: 1 },
      ],
      conversa: ['ouvir', 'falar', 'concordar', 'falar', 'negar'],
      cumprimento: ['concordar'],
      andar: ['andar'],
      raioNotar: 3,
      intervaloCumprimento: 60,
    },
  },
  daiki: {
    // Daiki, barraca de comida rápida no largo sul de Kyoto (lição 6): jovem, ligeiro, pega o prato, cobra, fala com as mãos.
    // Corpo fig_estudante (figurante do Tripo já conferido em corposFigurantes.homem), inédito entre os moradores de Kyoto.
    modelo: 'fig_estudante',
    jeito: 'ereto',
    altura: 1.72,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes', 'anim/acoes'],
    gestos: {
      ocioso: ['Idle_02', 'Idle_3', 'Idle_7'],
      olhar: ['Short_Breathe_and_Look_Around'],
      pegar: ['Collect_Object'],
      cobrar: ['Checkout_Gesture'],
      andar: ['Casual_Walk'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'pegar', dur: [2, 4], peso: 3 },
        { gesto: 'cobrar', dur: [2, 3], peso: 2 },
        { gesto: 'ocioso', dur: [3, 6], peso: 2 },
        { gesto: 'olhar', dur: [3, 4], peso: 1 },
      ],
      conversa: ['falar', 'ouvir', 'falar', 'concordar'],
      cumprimento: ['concordar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 25,
    },
  },
  ana: {
    // Ana, recém-chegada: devagar, celular na mão, olha os marcos, um pouco perdida
    modelo: 'base_young',
    altura: 1.66,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      telefone: ['Phone_Conversation'],
      olhar: ['Long_Breathe_and_Look_Around'],
      cocar: ['Confused_Scratch', 'Headache_Relief'],
      andar: ['Texting_Walk_inplace', 'Walking_Woman'],
      apressado: ['Texting_Walk_inplace'],
      acenar: ['Wave_One_Hand'],
      concordar: ['Agree_Gesture'],
      ombros: ['Shrug'],
      falar: ['Talk_with_Hands_Open'],
      ouvir: ['Listening_Gesture'],
    },
    perfil: {
      ocioso: [
        { gesto: 'olhar', dur: [3, 5], peso: 3 },
        { gesto: 'telefone', dur: [3, 5], peso: 3 },
        { gesto: 'cocar', dur: [2, 3], peso: 2 },
        { gesto: 'ocioso', dur: [3, 5], peso: 1 },
      ],
      conversa: ['ouvir', 'ombros', 'falar', 'concordar'],
      cumprimento: ['acenar'],
      andar: ['andar', 'apressado'],
      raioNotar: 3.5,
      intervaloCumprimento: 30,
    },
  },
  // Strasbourg (#453): Madame Roux e Henri ganham corpo do acervo já rigado e conferido (zero .glb novo), e o
  // Mathis, garçom da winstub da Rue du Vieux-Marché-aux-Poissons, chega com o 4º corpo distinto da cidade.
  roux: {
    // Madame Roux, padeira da praça: arruma o balcão (pega pães), cobra, respira entre um freguês e outro
    modelo: 'fig_senhora',
    jeito: 'idoso',
    altura: 1.62,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      olhar: ['Long_Breathe_and_Look_Around'],
      pegar: ['Female_Stand_Pick_Fruit_Basket'],
      cobrar: ['Checkout_Gesture'],
      andar: ['Walking_Woman'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'pegar', dur: [3, 5], peso: 3 },
        { gesto: 'cobrar', dur: [2, 3], peso: 2 },
        { gesto: 'ocioso', dur: [4, 7], peso: 2 },
        { gesto: 'olhar', dur: [3, 5], peso: 1 },
      ],
      conversa: ['falar', 'ouvir', 'falar', 'cobrar'],
      cumprimento: ['falar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 40,
    },
  },
  henri: {
    // Henri, bouquiniste perto da estação: devagar, olha a rua, coça a cabeça diante de um título, conversa com as mãos
    modelo: 'base_old',
    jeito: 'idoso',
    altura: 1.72,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_9', 'Idle_15'],
      olhar: ['Long_Breathe_and_Look_Around', 'Short_Breathe_and_Look_Around'],
      cocar: ['Confused_Scratch'],
      cintura: ['Hand_on_Hip_Gesture'],
      andar: ['Casual_Walk'],
      acenar: ['Big_Wave_Hello'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'],
    },
    perfil: {
      ocioso: [
        { gesto: 'ocioso', dur: [5, 9], peso: 3 },
        { gesto: 'olhar', dur: [4, 7], peso: 3 },
        { gesto: 'cocar', dur: [2, 3], peso: 1 },
        { gesto: 'cintura', dur: [3, 5], peso: 1 },
      ],
      conversa: ['ouvir', 'falar', 'concordar', 'falar'],
      cumprimento: ['concordar'],
      andar: ['andar'],
      raioNotar: 3,
      intervaloCumprimento: 50,
    },
  },
  mathis: {
    // Mathis, garçom da winstub: mãos na cintura olhando a rua, confere a lousa do prato do dia, acena para quem passa
    modelo: 'fig_trabalhador',
    jeito: 'normal',
    altura: 1.76,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes', 'anim/acoes'],
    gestos: {
      ocioso: ['Idle_02', 'Idle_3', 'Idle_7'],
      olhar: ['Long_Breathe_and_Look_Around'],
      cintura: ['Hand_on_Hip_Gesture'],
      andar: ['Casual_Walk'],
      acenar: ['Big_Wave_Hello'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'cintura', dur: [3, 5], peso: 2 },
        { gesto: 'ocioso', dur: [4, 7], peso: 3 },
        { gesto: 'olhar', dur: [3, 5], peso: 2 },
      ],
      conversa: ['falar', 'ouvir', 'falar', 'concordar'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 35,
    },
  },
  // Strasbourg (missão #202): Lucie e Bastien, moradores da praça, ganham corpo do acervo já rigado e
  // conferido (zero .glb novo): player_f (o mesmo corpo conferido de Selin/Fumiko) e base_m (corpo masculino
  // do acervo, clipes do Mathis/Henri). Corpos distintos dos de Roux, Henri, Joris e Mathis na cidade.
  lucie: {
    // Lucie, dona da winstub da praça: arruma a mesa, cobra o prato do dia, serve um suco, conversa animada
    modelo: 'player_f',
    altura: 1.62,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      arrumar: ['Female_Stand_Pick_Fruit_Basket'],
      cobrar: ['Checkout_Gesture'],
      beber: ['Stand_and_Drink'],
      olhar: ['Long_Breathe_and_Look_Around'],
      andar: ['Walking_Woman'],
      acenar: ['Wave_One_Hand'],
      concordar: ['Agree_Gesture'],
      falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'],
      ouvir: ['Listening_Gesture'],
    },
    perfil: {
      ocioso: [
        { gesto: 'arrumar', dur: [4, 6], peso: 3 },
        { gesto: 'cobrar', dur: [3, 5], peso: 2 },
        { gesto: 'beber', dur: [3, 4], peso: 1 },
        { gesto: 'ocioso', dur: [3, 5], peso: 2 },
      ],
      conversa: ['falar', 'ouvir', 'falar', 'cobrar'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 30,
    },
  },
  bastien: {
    // Bastien, vizinho e ex-professor diante da catedral: devagar, olha a rua, coça a cabeça lembrando, mão na cintura
    modelo: 'base_m',
    jeito: 'idoso',
    altura: 1.74,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes', 'anim/acoes'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_9', 'Idle_15'],
      olhar: ['Long_Breathe_and_Look_Around', 'Short_Breathe_and_Look_Around'],
      cocar: ['Confused_Scratch'],
      cintura: ['Hand_on_Hip_Gesture'],
      andar: ['Casual_Walk'],
      acenar: ['Big_Wave_Hello'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'],
    },
    perfil: {
      ocioso: [
        { gesto: 'ocioso', dur: [5, 9], peso: 3 },
        { gesto: 'olhar', dur: [4, 7], peso: 3 },
        { gesto: 'cocar', dur: [2, 3], peso: 1 },
        { gesto: 'cintura', dur: [3, 5], peso: 1 },
      ],
      conversa: ['ouvir', 'falar', 'concordar', 'falar'],
      cumprimento: ['concordar'],
      andar: ['andar'],
      raioNotar: 3,
      intervaloCumprimento: 45,
    },
  },
  // Strasbourg (#505): mais três moradores com corpos do acervo já rigados e conferidos (zero .glb novo), distintos
  // entre si e dos seis anteriores (fig_senhora, base_old, joris, fig_trabalhador, player_f, base_m). 2 mulheres + 1
  // homem equilibram o elenco da cidade. Mesmos clipes dos papéis que já usam esses corpos (hejie/keller,
  // ana/salma/base_young, daiki/fig_estudante); Colette passou de player_f (usado pela Lucie na main) para base_young.
  odile: {
    // Odile, farmacêutica da rua leste: atrás do balcão, pega caixas na prateleira, cobra, explica com calma
    modelo: 'keller',
    altura: 1.62,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      olhar: ['Long_Breathe_and_Look_Around'],
      pegar: ['Female_Stand_Pick_Fruit_Basket'],
      cobrar: ['Checkout_Gesture'],
      andar: ['Walking_Woman'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'pegar', dur: [3, 5], peso: 3 },
        { gesto: 'cobrar', dur: [2, 4], peso: 2 },
        { gesto: 'ocioso', dur: [4, 7], peso: 2 },
      ],
      conversa: ['ouvir', 'concordar', 'falar', 'ouvir'],
      cumprimento: ['falar'],
      andar: ['andar'],
      raioNotar: 3.5,
      intervaloCumprimento: 40,
    },
  },
  colette: {
    // Colette, feirante de frutas da rua do chevet, junto à catedral: arruma as maçãs na banca, cobra, olha quem passa, acena
    modelo: 'base_young',
    altura: 1.64,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      arrumar: ['Female_Stand_Pick_Fruit_Basket'],
      cobrar: ['Checkout_Gesture'],
      olhar: ['Long_Breathe_and_Look_Around'],
      andar: ['Walking_Woman'],
      acenar: ['Wave_One_Hand'],
      concordar: ['Agree_Gesture'],
      falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'],
      ouvir: ['Listening_Gesture'],
      ombros: ['Shrug'],
    },
    perfil: {
      ocioso: [
        { gesto: 'arrumar', dur: [4, 6], peso: 4 },
        { gesto: 'cobrar', dur: [3, 5], peso: 2 },
        { gesto: 'olhar', dur: [3, 5], peso: 1 },
        { gesto: 'ocioso', dur: [3, 5], peso: 2 },
      ],
      conversa: ['falar', 'ouvir', 'falar', 'ombros'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 25,
    },
  },
  etienne: {
    // Étienne, estudante à beira do Ill: celular na mão, olha quem chega da descida do cais, fala com as mãos
    modelo: 'fig_estudante',
    jeito: 'ereto',
    altura: 1.74,
    clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes', 'anim/acoes'],
    gestos: {
      ocioso: ['Idle_02', 'Idle_3', 'Idle_7'],
      olhar: ['Short_Breathe_and_Look_Around'],
      telefone: ['Phone_Call_Gesture'],
      pegar: ['Collect_Object'],
      andar: ['Casual_Walk'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [
        { gesto: 'ocioso', dur: [3, 6], peso: 3 },
        { gesto: 'olhar', dur: [3, 5], peso: 2 },
        { gesto: 'telefone', dur: [3, 5], peso: 1 },
      ],
      conversa: ['falar', 'ouvir', 'falar', 'concordar'],
      cumprimento: ['concordar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 30,
    },
  },
  // Strasbourg (#540): o 10º morador com corpo do acervo (meta final 10). fig_turista (mulher, ~1,62 m) equilibra
  // a cidade em 5 mulheres e 5 homens; corpo já rigado e conferido (mei/xiaoyun), zero .glb novo. Marguerite,
  // projecionista aposentada atrás da catedral: olha quem passa, segura a bolsa, fala com as mãos, acena.
  marguerite: {
    modelo: 'fig_turista',
    altura: 1.62,
    clipes: ['anim/mulher'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'],
      olhar: ['Long_Breathe_and_Look_Around'],
      pegar: ['Female_Stand_Pick_Fruit_Basket'],
      andar: ['Walking_Woman', 'Quick_Walk'],
      concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'],
      acenar: ['Wave_One_Hand'],
    },
    perfil: {
      ocioso: [
        { gesto: 'olhar', dur: [3, 6], peso: 3 },
        { gesto: 'ocioso', dur: [4, 7], peso: 2 },
        { gesto: 'pegar', dur: [3, 5], peso: 1 },
      ],
      conversa: ['ouvir', 'falar', 'ouvir', 'concordar'],
      cumprimento: ['acenar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 30,
    },
  },
} satisfies Record<string, Papel>

export const elenco = {
  ...ELENCO_BASE,
  ...elencoFreiburg,
  ...elencoStrasbourg,
  ...elencoKyoto,
  ...elencoXian,
  ...elencoDublin,
  ...elencoCairo,
} satisfies Record<string, Papel>

/**
 * Jeitos de andar do herói (tecla T ou botão de gestos). O 1º é o padrão. `ritmo` × 1,45 m/s é a velocidade
 * que o jogador anda nesse estilo, escolhida para o pé não patinar (o clipe toca entre 0,6× e 1,6×).
 * Medida de "rebolado" em scripts/andar.mjs: o Quick_Walk (antigo padrão) rola a bacia 8,6° e gira o tronco 18,6°;
 * o walking_2 fica em 6,8° e 7,8°.
 */
export const estilosAndar = [
  { nome: 'normal', clipe: 'walking_2', ritmo: 1 },
  { nome: 'tranquilo', clipe: 'Casual_Walk', ritmo: 0.62 },
  { nome: 'confiante', clipe: 'Confident_Strut', ritmo: 0.85 },
  { nome: 'apressado', clipe: 'Quick_Walk', ritmo: 1.1 },
  { nome: 'no celular', clipe: 'Walking_with_Phone', ritmo: 0.62 },
  { nome: 'pensativo', clipe: 'Thoughtful_Walk', ritmo: 0.48 },
  { nome: 'orgulhoso', clipe: 'Proud_Strut', ritmo: 0.6 },
] as const

/** Gestos do herói que o jogador dispara (teclas 1–6 ou botão), na ordem do menu. */
export const gestosHeroi = [
  { gesto: 'acenar', rotulo: 'Acenar', tecla: '1' },
  { gesto: 'joinha', rotulo: 'Joinha', tecla: '2' },
  { gesto: 'reverencia', rotulo: 'Reverência', tecla: '3' },
  { gesto: 'dancar', rotulo: 'Dançar', tecla: '4' },
  { gesto: 'comemorar', rotulo: 'Comemorar', tecla: '5' },
  { gesto: 'ombros', rotulo: 'Dar de ombros', tecla: '6' },
] as const

/** Clipes que ficam no ar por mais tempo (parado, andando, conversando) precisam olhar para a frente. */
export const gestosLongos: Gesto[] = ['ocioso', 'andar', 'falar', 'ouvir']

/**
 * Corpos da multidão (gente sem fala, src/core/multidao.ts): modelos leves do acervo, um ou mais por corpo,
 * com os pacotes e os clipes de cada gesto. Altura fixa por modelo (os clipes transferidos são
 * reaproveitados entre clones); a variação de tamanho vem de ±4% na escala.
 */
export const corposFigurantes = {
  // player_m, player_f, base_old e base_young viraram Nico, Selin, Vogt e Ana: a multidão não usa rosto de morador
  // + 4 corpos do Tripo (06/12): estudante, trabalhador, turista e a senhora da feira.
  // #592: clipes já medidos (scripts/referencia-clipes.json) que quase não apareciam: 8 ociosos em rodízio,
  // jeitos de andar distintos (pensativo, no celular, confiante, orgulhoso, estiloso) e gestos de lugar
  // (cintura, ombros, concordar, acenar, arrumar, inspecionar). `apressado` é o 2º jeito de andar
  // do perfil (perfilFigurante em render/animador.ts): o motor alterna a cada 6–14 s.
  // Catching_Breath (fig_trabalhador) e Finger_Wag_No (kid_boy) ficaram de fora: a transferência torcia
  // o rosto além do limite (docs/evidencias/issue-592/postura-figurantes.txt).
  homem: { modelos: ['base_m', 'fig_trabalhador', 'fig_estudante'], altura: 1.76, clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes', 'anim/acoes'],
    gestos: { ocioso: ['Idle_02', 'Idle_3', 'Idle_7', 'Idle_11', 'Idle_4', 'Idle_9', 'Idle_12', 'Idle_15'],
      andar: ['walking_2', 'Casual_Walk', 'Walking_with_Phone', 'Thoughtful_Walk'], apressado: ['Quick_Walk', 'Confident_Strut', 'Proud_Strut', 'Stylish_Walk'],
      olhar: ['Long_Breathe_and_Look_Around', 'Short_Breathe_and_Look_Around'],
      telefone: ['Phone_Call_Gesture'], beber: ['Stand_and_Drink'], pegar: ['Collect_Object'], cobrar: ['Checkout_Gesture'], ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'], cintura: ['Hand_on_Hip_Gesture'], ombros: ['Shrug'], concordar: ['Agree_Gesture'],
      acenar: ['Big_Wave_Hello'], correr: ['Run_02'] } },
  mulher: { modelos: ['keller', 'fig_turista'], altura: 1.63, clipes: ['anim/mulher'],
    gestos: { ocioso: ['Idle_6', 'Idle_02'], andar: ['Walking_Woman'], apressado: ['Quick_Walk', 'Texting_Walk_inplace'],
      olhar: ['Long_Breathe_and_Look_Around'], telefone: ['Phone_Conversation'],
      beber: ['Stand_and_Drink'], pegar: ['Female_Stand_Pick_Fruit_Basket'], arrumar: ['Female_Stand_Pick_Fruit_Basket', 'Female_Crouch_Pick_Fruit_Basket_Stand'],
      inspecionar: ['Female_Bend_Over_Pick_Up_Inspect'], cobrar: ['Checkout_Gesture'], ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'], ombros: ['Shrug'], concordar: ['Agree_Gesture'], acenar: ['Wave_One_Hand'],
      cocar: ['Confused_Scratch'] } },
  idoso: { modelos: ['fig_senhora', 'keller'], altura: 1.6, clipes: ['anim/mulher'],
    gestos: { ocioso: ['Idle_6', 'Idle_02'], andar: ['Walking_Woman'], apressado: ['Texting_Walk_inplace', 'Quick_Walk'],
      olhar: ['Long_Breathe_and_Look_Around'], pegar: ['Female_Stand_Pick_Fruit_Basket'], arrumar: ['Female_Stand_Pick_Fruit_Basket', 'Female_Crouch_Pick_Fruit_Basket_Stand'],
      inspecionar: ['Female_Bend_Over_Pick_Up_Inspect'], beber: ['Stand_and_Drink'], cobrar: ['Checkout_Gesture'], ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'], ombros: ['Shrug'], concordar: ['Agree_Gesture'], acenar: ['Wave_One_Hand'], cocar: ['Confused_Scratch'] } },
  crianca: { modelos: ['kid_boy'], altura: 1.3, clipes: ['anim/lena', 'anim/crianca'],
    gestos: { ocioso: ['Happy_Sway_Standing'], andar: ['Skip_Forward'], correr: ['Run_02'], brincar: ['Indoor_Play', 'Hop_with_Arms_Raised'], pularCorda: ['Jump_Rope'],
      chutar: ['Kick_a_Soccer_Ball'], agachar: ['Female_Crouch_Pick_Up_Place_Side'], olhar: ['Look_Around_Dumbfounded'],
      acenar: ['Big_Wave_Hello'], cocar: ['Confused_Scratch'] } },
} as const satisfies Record<string, { modelos: readonly string[]; altura: number; clipes: readonly string[]; gestos: Partial<Record<Gesto, readonly string[]>> }>
