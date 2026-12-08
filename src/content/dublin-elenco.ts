// Elenco de Dublin (zona da cidade, missão #674/t3): corpo, altura, clipes e gestos dos 14 moradores.
// Só corpos do acervo já rigados e conferidos em outras cidades (zero .glb novo, zero gasto): cada entrada copia
// os clipes de um morador que já usa o mesmo modelo em `./elenco.ts` (indicado no comentário).
// A ligação com o `elenco` global fica para a integração (t5); aqui só os dados.
import type { Papel } from './elenco.ts'
import type { Gesto } from '../core/comportamento.ts'

const HOMEM = ['anim/heroi', 'anim/homem', 'anim/variacoes', 'anim/acoes']
const MULHER = ['anim/mulher']
const conversa: { cumprimento: Gesto[]; andar: Gesto[] } = { cumprimento: ['acenar'], andar: ['andar'] }

export const elencoDublin = {
  // Ciarán Byrne, funcionário da Irish Rail em Connolly Station: ereto, olha a plataforma, atende o rádio (base_m como o Lǎo Bái)
  ciaran: {
    modelo: 'base_m', jeito: 'ereto', altura: 1.76, clipes: HOMEM,
    gestos: {
      ocioso: ['Idle_02', 'Idle_3', 'Idle_7'], olhar: ['Short_Breathe_and_Look_Around'], telefone: ['Phone_Call_Gesture'],
      cintura: ['Hand_on_Hip_Gesture'], andar: ['Casual_Walk'], acenar: ['Big_Wave_Hello'], concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'], falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [{ gesto: 'olhar', dur: [3, 6], peso: 3 }, { gesto: 'ocioso', dur: [3, 6], peso: 2 }, { gesto: 'telefone', dur: [3, 5], peso: 1 }, { gesto: 'cintura', dur: [3, 5], peso: 1 }],
      conversa: ['falar', 'ouvir', 'concordar', 'falar'], ...conversa, raioNotar: 5, intervaloCumprimento: 30,
    },
  },
  // Aoife Doyle, dona do The Liffey Lantern (Temple Bar): serve chá, cobra, ri (keller como a Hoda)
  aoife: {
    modelo: 'keller', altura: 1.66, clipes: MULHER,
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'], olhar: ['Long_Breathe_and_Look_Around'], pegar: ['Female_Stand_Pick_Fruit_Basket'],
      cobrar: ['Checkout_Gesture'], andar: ['Walking_Woman'], acenar: ['Wave_One_Hand'], concordar: ['Agree_Gesture'],
      ouvir: ['Listening_Gesture'], falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [{ gesto: 'pegar', dur: [3, 5], peso: 3 }, { gesto: 'cobrar', dur: [2, 4], peso: 2 }, { gesto: 'ocioso', dur: [4, 7], peso: 2 }],
      conversa: ['ouvir', 'concordar', 'falar', 'ouvir'], ...conversa, raioNotar: 4, intervaloCumprimento: 30,
    },
  },
  // Niamh Gallagher, banca de pão em Moore Street: arruma, cobra, chama freguês (fig_senhora como a Zeinab)
  niamh: {
    modelo: 'fig_senhora', jeito: 'idoso', altura: 1.62, clipes: MULHER,
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'], olhar: ['Long_Breathe_and_Look_Around'], pegar: ['Female_Stand_Pick_Fruit_Basket'],
      cobrar: ['Checkout_Gesture'], andar: ['Walking_Woman'], acenar: ['Wave_One_Hand'], ouvir: ['Listening_Gesture'], falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [{ gesto: 'pegar', dur: [3, 5], peso: 3 }, { gesto: 'cobrar', dur: [2, 3], peso: 2 }, { gesto: 'olhar', dur: [3, 6], peso: 2 }],
      conversa: ['ouvir', 'falar', 'ouvir', 'cobrar'], ...conversa, raioNotar: 4, intervaloCumprimento: 25,
    },
  },
  // Pádraig Nolan, banca de legumes em Moore Street: fala alto, mão na cintura, embrulha (fig_trabalhador como o Lǎo Mǎ)
  padraig: {
    modelo: 'fig_trabalhador', jeito: 'ereto', altura: 1.78, clipes: HOMEM,
    gestos: {
      ocioso: ['Idle_02', 'Idle_3', 'Idle_7'], olhar: ['Short_Breathe_and_Look_Around'],
      cobrar: ['Checkout_Gesture'], cintura: ['Hand_on_Hip_Gesture'], andar: ['Casual_Walk'], acenar: ['Big_Wave_Hello'],
      concordar: ['Agree_Gesture'], ouvir: ['Listening_Gesture'], falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [{ gesto: 'olhar', dur: [2, 4], peso: 2 }, { gesto: 'cobrar', dur: [2, 3], peso: 3 }, { gesto: 'cintura', dur: [3, 5], peso: 1 }, { gesto: 'ocioso', dur: [3, 6], peso: 2 }],
      conversa: ['falar', 'ouvir', 'falar', 'concordar'], ...conversa, raioNotar: 5, intervaloCumprimento: 25,
    },
  },
  // Maeve O'Sullivan, estudante de história no Trinity: celular, anima-se, fala com as mãos (player_f como a Fāng Lì)
  maeve: {
    modelo: 'player_f', altura: 1.66, clipes: MULHER,
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'], olhar: ['Long_Breathe_and_Look_Around'], andar: ['Walking_Woman'], acenar: ['Wave_One_Hand'],
      concordar: ['Agree_Gesture'], falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'], ouvir: ['Listening_Gesture'], ombros: ['Shrug'],
    },
    perfil: {
      ocioso: [{ gesto: 'olhar', dur: [3, 5], peso: 2 }, { gesto: 'ocioso', dur: [3, 5], peso: 3 }, { gesto: 'ombros', dur: [2, 3], peso: 1 }],
      conversa: ['falar', 'ouvir', 'falar', 'concordar'], ...conversa, raioNotar: 4, intervaloCumprimento: 25,
    },
  },
  // Declan Kavanagh, músico de rua e de sessão (Temple Bar/Grafton): animado, joinha, bebe água (fig_estudante como o Ā Qiáng)
  declan: {
    modelo: 'fig_estudante', jeito: 'agitado', altura: 1.77, clipes: HOMEM,
    gestos: {
      ocioso: ['Idle_02', 'Idle_11'], olhar: ['Short_Breathe_and_Look_Around'], beber: ['Stand_and_Drink'], andar: ['Quick_Walk'],
      acenar: ['Big_Wave_Hello'], concordar: ['Agree_Gesture'], joinha: ['Half_Squat_with_Thumb_Up'], ouvir: ['Listening_Gesture'],
      falar: ['Talk_Passionately', 'Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [{ gesto: 'ocioso', dur: [2, 4], peso: 3 }, { gesto: 'olhar', dur: [3, 5], peso: 2 }, { gesto: 'beber', dur: [3, 4], peso: 1 }],
      conversa: ['falar', 'joinha', 'falar', 'ouvir'], ...conversa, raioNotar: 5, intervaloCumprimento: 20,
    },
  },
  // Orla Brennan, antiquária na George's Street Arcade: examina peças, mão na cintura, encolhe os ombros (fig_turista, corpo de mulher do acervo)
  orla: {
    modelo: 'fig_turista', altura: 1.68, clipes: MULHER,
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'], olhar: ['Long_Breathe_and_Look_Around'], pegar: ['Female_Stand_Pick_Fruit_Basket'],
      cobrar: ['Checkout_Gesture'], andar: ['Walking_Woman'], acenar: ['Wave_One_Hand'], ouvir: ['Listening_Gesture'],
      falar: ['Talk_with_Hands_Open'], ombros: ['Shrug'],
    },
    perfil: {
      ocioso: [{ gesto: 'pegar', dur: [3, 5], peso: 3 }, { gesto: 'olhar', dur: [3, 5], peso: 2 }, { gesto: 'ocioso', dur: [4, 7], peso: 2 }],
      conversa: ['ouvir', 'falar', 'ombros', 'falar'], ...conversa, raioNotar: 4, intervaloCumprimento: 35,
    },
  },
  // Séamus Kelly, livreiro e dono do tea room em Merrion Square: devagar, coça a cabeça, olha (base_old como o Lǎo Zhōu)
  seamus: {
    modelo: 'base_old', jeito: 'idoso', altura: 1.73, clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes'],
    gestos: {
      ocioso: ['Idle_6', 'Idle_9', 'Idle_15'], olhar: ['Long_Breathe_and_Look_Around', 'Short_Breathe_and_Look_Around'],
      cocar: ['Confused_Scratch'], cintura: ['Hand_on_Hip_Gesture'], andar: ['Casual_Walk'], acenar: ['Big_Wave_Hello'],
      concordar: ['Agree_Gesture'], ouvir: ['Listening_Gesture'], falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'],
    },
    perfil: {
      ocioso: [{ gesto: 'olhar', dur: [4, 7], peso: 3 }, { gesto: 'ocioso', dur: [6, 10], peso: 3 }, { gesto: 'cocar', dur: [2, 3], peso: 1 }],
      conversa: ['ouvir', 'falar', 'concordar', 'falar'], ...conversa, raioNotar: 3, intervaloCumprimento: 60,
    },
  },
  // Fiona Murphy, passeia com o cachorro em St Stephen's Green (ronda): olha em volta, acena (base_young como a Sū Jìng)
  fiona: {
    modelo: 'base_young', altura: 1.65, clipes: MULHER,
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'], telefone: ['Phone_Conversation'], olhar: ['Long_Breathe_and_Look_Around'], andar: ['Walking_Woman'],
      acenar: ['Wave_One_Hand'], concordar: ['Agree_Gesture'], ombros: ['Shrug'], falar: ['Talk_with_Hands_Open'], ouvir: ['Listening_Gesture'],
    },
    perfil: {
      ocioso: [{ gesto: 'olhar', dur: [3, 5], peso: 3 }, { gesto: 'ocioso', dur: [3, 5], peso: 2 }, { gesto: 'telefone', dur: [3, 5], peso: 1 }],
      conversa: ['falar', 'ouvir', 'falar', 'concordar'], ...conversa, raioNotar: 4, intervaloCumprimento: 25,
    },
  },
  // Rónán Walsh, guarda do parque perto do lago: calmo, mão na cintura, aponta com a conversa (meier, homem do acervo)
  ronan: {
    modelo: 'meier', jeito: 'ereto', altura: 1.79, clipes: ['anim/heroi', 'anim/homem', 'anim/variacoes'],
    gestos: {
      ocioso: ['Idle_02', 'Idle_3', 'Idle_7'], olhar: ['Long_Breathe_and_Look_Around'], cintura: ['Hand_on_Hip_Gesture'],
      andar: ['Casual_Walk'], acenar: ['Big_Wave_Hello'], concordar: ['Agree_Gesture'], ouvir: ['Listening_Gesture'], falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [{ gesto: 'olhar', dur: [4, 7], peso: 3 }, { gesto: 'cintura', dur: [3, 5], peso: 2 }, { gesto: 'ocioso', dur: [3, 6], peso: 2 }],
      conversa: ['ouvir', 'falar', 'concordar', 'falar'], ...conversa, raioNotar: 4, intervaloCumprimento: 40,
    },
  },
  // Siobhán Ryan, guia a pé na Ha'penny Bridge: aponta o rio, conversa, acena para grupos (sommer, mulher do acervo)
  siobhan: {
    modelo: 'sommer', altura: 1.67, clipes: MULHER,
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'], olhar: ['Long_Breathe_and_Look_Around'], andar: ['Walking_Woman'], acenar: ['Wave_One_Hand'],
      concordar: ['Agree_Gesture'], ouvir: ['Listening_Gesture'], falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'],
    },
    perfil: {
      ocioso: [{ gesto: 'olhar', dur: [3, 6], peso: 3 }, { gesto: 'acenar', dur: [2, 3], peso: 1 }, { gesto: 'ocioso', dur: [3, 6], peso: 2 }],
      conversa: ['falar', 'ouvir', 'falar', 'concordar'], ...conversa, raioNotar: 5, intervaloCumprimento: 25,
    },
  },
  // Eoin Duffy, dono da mala, trabalha num escritório em Merrion e estuda à noite no Trinity: apressado, celular (fig_estudante, mesmo corpo do Ā Qiáng)
  eoin: {
    modelo: 'fig_estudante', jeito: 'agitado', altura: 1.8, clipes: HOMEM,
    gestos: {
      ocioso: ['Idle_02', 'Idle_11'], telefone: ['Phone_Call_Gesture'], olhar: ['Short_Breathe_and_Look_Around'], cocar: ['Confused_Scratch'],
      andar: ['Quick_Walk'], acenar: ['Big_Wave_Hello'], concordar: ['Agree_Gesture'], ouvir: ['Listening_Gesture'], falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [{ gesto: 'telefone', dur: [3, 5], peso: 3 }, { gesto: 'cocar', dur: [2, 3], peso: 2 }, { gesto: 'olhar', dur: [3, 5], peso: 2 }],
      conversa: ['falar', 'ouvir', 'concordar', 'falar'], ...conversa, raioNotar: 4, intervaloCumprimento: 25,
    },
  },
  // Aisling Byrne, cantora e desenhista de rua em Grafton Street: acena, fala com as mãos (player_f no corpo, outra cor)
  aisling: {
    modelo: 'player_f', jeito: 'agitado', altura: 1.64, clipes: MULHER,
    gestos: {
      ocioso: ['Idle_6', 'Idle_02'], olhar: ['Long_Breathe_and_Look_Around'], andar: ['Walking_Woman'], acenar: ['Wave_One_Hand'],
      concordar: ['Agree_Gesture'], falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'], ouvir: ['Listening_Gesture'], ombros: ['Shrug'],
    },
    perfil: {
      ocioso: [{ gesto: 'acenar', dur: [2, 3], peso: 2 }, { gesto: 'ocioso', dur: [3, 5], peso: 3 }, { gesto: 'olhar', dur: [3, 5], peso: 2 }],
      conversa: ['falar', 'ouvir', 'falar', 'ombros'], ...conversa, raioNotar: 5, intervaloCumprimento: 20,
    },
  },
  // Colin Power, ciclista das quays (rotina de bicicleta) e funcionário da Irish Rail de folga (player_m como o Liú Shīfu)
  colin: {
    modelo: 'player_m', altura: 1.78, clipes: HOMEM,
    gestos: {
      ocioso: ['Idle_02', 'Idle_3'], olhar: ['Short_Breathe_and_Look_Around'], beber: ['Stand_and_Drink'], andar: ['Casual_Walk'],
      acenar: ['Big_Wave_Hello'], concordar: ['Agree_Gesture'], joinha: ['Half_Squat_with_Thumb_Up'], ouvir: ['Listening_Gesture'], falar: ['Talk_with_Hands_Open'],
    },
    perfil: {
      ocioso: [{ gesto: 'beber', dur: [3, 4], peso: 1 }, { gesto: 'olhar', dur: [3, 5], peso: 2 }, { gesto: 'ocioso', dur: [3, 5], peso: 3 }],
      conversa: ['falar', 'ouvir', 'joinha', 'falar'], ...conversa, raioNotar: 5, intervaloCumprimento: 25,
    },
  },
} satisfies Record<string, Papel>
