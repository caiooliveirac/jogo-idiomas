// Interior da ahwa do ʿAmm Sayyid (Shari' al-Muizz, Cairo), missão #309.
// Café popular egípcio: balcão de chá, mesinhas baixas, narguilé e cardápio de parede em árabe.
// Greybox próprio (sem `modelo`): nenhuma peça pintada de Freiburg/Strasbourg/Kyoto emprestada; o motor visual
// troca depois. O portal fica no vestíbulo da caixa `CAIRO_NOMES.ahwa` (entry 'east', borda em x = -5).
// O NPC interno usa o mesmo id do morador da rua: dentro, o Sayyid abre a cena da ahwa como na calçada.
import type { InteriorDef } from '../core/interiores.ts'
import { escala } from './escala.ts'

const temaAhwa = {
  wallColor: '#e2c79c', floorColor: '#b98d5c', floorAccent: '#8f6a43', woodColor: '#6b4527',
  ceilingColor: '#d9bf92', trimColor: '#2f6b5e', floorStyle: 'ladrilho' as const,
  ambientHex: '#ffd29a', keyHex: '#ffe0b0', backdropHex: '#2a1a0e', cameraDistance: 2.75, cameraDistancePortrait: 3.1,
}

export const ahwaSayyidInterior: InteriorDef = {
  id: 'ahwa-sayyid',
  cityId: 'cairo',
  name: 'قهوة عم سيد · ahwa do ʿAmm Sayyid',
  subtitle: "شاي · قهوة — Shari' al-Muizz",
  width: 7.0,
  depth: 6.4,
  height: 3.2,
  theme: temaAhwa,
  portal: {
    // vestíbulo: de x = -5 (fachada) até x = -6,85; a porta (1,04 m) centrada em z = 4
    at: { x: -5.6, z: 4 }, facing: 'east', radius: 1.8,
    returnAt: { x: -3.8, z: 4 }, returnHeading: Math.PI / 2,
    label: 'Entrar na ahwa do ʿAmm Sayyid', plaque: 'قهوة عم سيد',
  },
  exit: { at: { x: 0, z: -3.0 }, facing: 'north', radius: 1.35, spawnAt: { x: 0, z: -1.7 }, spawnHeading: 0, label: "Sair para a Shari' al-Muizz" },
  fixtures: [
    {
      id: 'ahwa-balcao', label: 'Balcão do chá', kind: 'balcao', x: 2.3, z: 1.9, w: 2.4, d: 0.7, bottom: 0, top: escala.mobiliario.balcao, solid: true,
      sign: 'شاي', interactAt: { x: 2.0, z: 0.9 }, interactRadius: 1.4,
      interaction: {
        kind: 'inspect', id: 'ahwa-balcao', actionLabel: 'Olhar o balcão do chá',
        payload: {
          title: 'شاي', subtitle: 'Balcão do ʿAmm Sayyid',
          textDe: 'شاي ولا قهوة؟',
          textPt: '«Šāy walla ʾahwa?» Chá ou café?',
          notePt: 'Chaleira sempre no fogo e copinhos de vidro: o chá vem forte e doce. No Cairo ق soa como uma paradinha: قهوة = ʾahwa.',
          vocab: [{ de: 'شاي', pt: 'chá (šāy)', re: 'شاي' }, { de: 'قهوة', pt: 'café, a bebida e o lugar (ʾahwa)', re: 'قهوة' }],
        },
      },
    },
    {
      id: 'ahwa-cardapio', label: 'Cardápio de parede', kind: 'quadro', x: 3.375, z: -0.9, w: 0.25, d: 1.6, bottom: 0, top: 2.0, solid: true, modelo: 'interior/ahwa_quadro', stock: 'nenhum',
      sign: 'المشروبات', interactAt: { x: 2.6, z: -0.9 }, interactRadius: 1.4,
      interaction: {
        kind: 'inspect', id: 'ahwa-cardapio', actionLabel: 'Ler o cardápio',
        payload: {
          title: 'المشروبات', subtitle: 'Cardápio da ahwa',
          textDe: 'شاي · قهوة · ينسون · كركديه',
          textPt: '«šāy · ʾahwa · yansūn · karkadē» chá · café · anis · hibisco',
          notePt: 'Lê-se da direita para a esquerda: o شاي vem primeiro. O كركديه (hibisco) gelado é a bebida do verão.',
          vocab: [
            { de: 'شاي', pt: 'chá (šāy)', re: 'شاي' },
            { de: 'قهوة', pt: 'café (ʾahwa)', re: 'قهوة' },
            { de: 'كركديه', pt: 'hibisco (karkadē)', re: 'كركديه' },
          ],
        },
      },
    },
    {
      id: 'ahwa-mesa-tawla', label: 'Mesinha com tabuleiro de gamão', kind: 'mesa', x: -2.1, z: -0.6, w: 0.9, d: 0.9, bottom: 0, top: 0.55, solid: true, modelo: 'interior/ahwa_mesa',
      interactAt: { x: -1.0, z: -0.6 }, interactRadius: 1.3,
      interaction: {
        kind: 'inspect', id: 'ahwa-mesa-tawla', actionLabel: 'Olhar o tabuleiro',
        payload: {
          title: 'طاولة', subtitle: 'Gamão na mesinha baixa',
          textDe: 'طاولة وشاي',
          textPt: '«ṭawla w šāy» gamão e chá',
          notePt: 'Na ahwa se joga طاولة (gamão) e دومينو a tarde inteira, com um copo de chá do lado.',
          vocab: [{ de: 'طاولة', pt: 'gamão; também mesa (ṭawla)', re: 'طاولة' }],
        },
      },
    },
    { id: 'ahwa-mesa-2', label: 'Mesinha baixa', kind: 'mesa', x: -2.1, z: 1.7, w: 0.9, d: 0.9, bottom: 0, top: 0.55, solid: true, modelo: 'interior/ahwa_cadeiras' },
    
    { id: 'ahwa-shisha', label: 'Narguilé', kind: 'decor', x: -3.25, z: -2.95, w: 0.5, d: 0.5, bottom: 0, top: 0.9, solid: true },
  ],
  npcs: [
    {
      id: 'sayyid', who: 'sayyid', name: 'ʿAmm Sayyid', at: { x: 2.3, z: 2.75 }, facing: Math.PI, color: '#5a4a3a', apron: '#efe6d6', modelo: 'fig_trabalhador',
      interactRadius: 2.4,
      interaction: {
        kind: 'dialog', node: 'sayyid_ahwa', speakerId: 'sayyid', actionLabel: 'Falar com o ʿAmm Sayyid', doneFlag: 'sayyid:ahwa',
        fallbackInspect: {
          title: 'ʿAmm Sayyid', subtitle: 'Atrás do balcão do chá', speaker: 'ʿAmm Sayyid',
          textDe: 'أهلا يا باشا! اتفضل.',
          textPt: '«Ahlan ya bāša! Itfaḍḍal.» Olá, chefe! Fique à vontade.',
        },
      },
    },
  ],
}

export const cairoInteriors: InteriorDef[] = [ahwaSayyidInterior]
