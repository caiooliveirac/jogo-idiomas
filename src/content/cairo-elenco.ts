// Elenco do Cairo (zona da cidade, 07/12/2026): corpo, altura, clipes e gestos dos moradores NOVOS da cidade.
// Só missão do Cairo edita este arquivo. Os moradores antigos continuam em `./elenco.ts` (ELENCO_BASE, congelado).
// Formato de cada entrada: `Papel` (ver `./elenco.ts`); exemplo pronto para copiar: qualquer morador do ELENCO_BASE em `./elenco.ts`.
import type { Papel } from './elenco.ts'

export const elencoCairo = {
  // Cairo (#561): a 7ª moradora com corpo do acervo (meta final 10). fig_senhora (idosa, ~1,62 m), corpo já rigado
  // e conferido (roux/yangayi), zero .glb novo. A Sitt Zeinab fica na calçada oeste em frente ao Sabil-Kuttab:
  // olha a rua, arruma a banca, cobra, respira entre um passante e outro. Mesmos clipes da Madame Roux.
  zeinab: {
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
        { gesto: 'olhar', dur: [3, 6], peso: 3 },
        { gesto: 'ocioso', dur: [4, 7], peso: 2 },
        { gesto: 'pegar', dur: [3, 5], peso: 2 },
        { gesto: 'cobrar', dur: [2, 3], peso: 1 },
      ],
      conversa: ['ouvir', 'falar', 'ouvir', 'cobrar'],
      cumprimento: ['falar'],
      andar: ['andar'],
      raioNotar: 4,
      intervaloCumprimento: 40,
    },
  },
  // Cairo (#561): a 8ª moradora com corpo do acervo. keller (mulher, ~1,62 m), corpo já rigado e conferido
  // (hejie/odile), zero .glb novo. A Hoda da barraca de kushari na calçada leste em frente à ahwa: arruma os pratos,
  // cobra, olha quem passa, concorda com a cabeça. Mesmos clipes da Odile. Equilibra o Cairo em 4 mulheres e 4 homens.
  hoda: {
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
} satisfies Record<string, Papel>
