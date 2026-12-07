// Interior da loja de paomo do Lǎo Mǎ (老马泡馍馆), na Beiyuanmen. Peças pintadas do motor visual (mesa, banco, caldeirão);
// nada de Freiburg. Tema: tijolo cinza, madeira escura laqueada, lanternas vermelhas, piso de pedra.
// O NPC interno usa o mesmo id do morador da rua (`laoma`): o motor abre o capítulo ativo aqui dentro.
import type { InteriorDef } from '../core/interiores.ts'
import { escala } from './escala.ts'
import { LOJA_PAOMO_PORTA } from './xian-porta.ts'

const temaPaomo = {
  wallColor: '#d9d2c3', floorColor: '#8c8a84', floorAccent: '#76746e', woodColor: '#4a2a1e',
  ceilingColor: '#5a2c22', trimColor: '#a8322a', floorStyle: 'ladrilho' as const,
  ambientHex: '#ffd2a0', keyHex: '#ffe0b8', backdropHex: '#1d120d', cameraDistance: 2.75, cameraDistancePortrait: 3.1,
}

export const paomoLaomaInterior: InteriorDef = {
  id: 'paomo-laoma',
  cityId: 'xian',
  name: '老马泡馍馆',
  subtitle: 'Loja de Paomo do Lǎo Mǎ · 羊肉泡馍',
  width: 7.0,
  depth: 6.6,
  height: 3.1,
  theme: temaPaomo,
  portal: {
    at: LOJA_PAOMO_PORTA.dentro, facing: 'west', radius: 1.8,
    returnAt: LOJA_PAOMO_PORTA.fora, returnHeading: -Math.PI / 2,
    label: 'Entrar no 老马泡馍馆', plaque: '老马泡馍馆',
  },
  exit: { at: { x: 0, z: -3.2 }, facing: 'north', radius: 1.35, spawnAt: { x: 0, z: -1.9 }, spawnHeading: 0, label: 'Sair para a Beiyuanmen' },
  fixtures: [
    { id: 'paomo-balcao', label: 'Balcão do Lǎo Mǎ', kind: 'balcao', x: 1.95, z: 1.6, w: 3.1, d: 0.7, bottom: 0, top: escala.mobiliario.balcao, solid: true, color: '#4a2a1e', stock: 'nenhum' },
    {
      id: 'paomo-caldeirao', label: 'Caldeirão de caldo de carneiro', kind: 'forno', x: -1.6, z: 2.75, w: 1.1, d: 1.0, bottom: 0, top: 1.05, solid: true,
      color: '#3a3a3a', stock: 'nenhum', modelo: 'interior/paomo_caldeirao', interactAt: { x: -1.6, z: 1.55 }, interactRadius: 1.4,
      interaction: {
        kind: 'inspect', id: 'paomo-caldeirao', actionLabel: 'Olhar o caldeirão',
        payload: {
          title: '羊肉汤', subtitle: 'O caldo de carneiro ferve desde as cinco da manhã',
          textDe: '羊肉汤，很香！ (yángròu tāng, hěn xiāng!)',
          textPt: 'Caldo de carneiro, muito cheiroso!',
          notePt: 'O caldo vai por cima do pão já partido. Quem quer caldo à parte diz 单走 (dānzǒu).',
          vocab: [{ de: '羊肉', pt: 'carne de carneiro (yángròu)', re: '羊肉' }, { de: '汤', pt: 'caldo, sopa (tāng)', re: '汤' }],
          variants: [{ if: 'laoma:paomo', textDe: '老马：你的泡馍好吃吗？ (Lǎo Mǎ: nǐ de pàomó hǎochī ma?)', textPt: 'Lǎo Mǎ: o seu paomo estava gostoso?' }],
        },
      },
    },
    {
      id: 'paomo-cardapio', label: 'Quadro do cardápio', kind: 'quadro', x: 3.3, z: -1.2, w: 0.3, d: 1.6, bottom: 0.9, top: 2.3, solid: false,
      color: '#7a1f1a', stock: 'nenhum', sign: '菜单', interactAt: { x: 2.3, z: -1.2 }, interactRadius: 1.4,
      interaction: {
        kind: 'inspect', id: 'paomo-cardapio', actionLabel: 'Ler o cardápio',
        payload: {
          title: '菜单', subtitle: 'Cardápio na parede, em hanzi vermelho',
          textDe: '羊肉泡馍 20块 · 牛肉泡馍 20块 · 糖蒜 2块 · 茶 免费 (yángròu pàomó · niúròu pàomó · tángsuàn · chá miǎnfèi)',
          textPt: 'Paomo de carneiro 20 yuan · paomo de boi 20 yuan · alho doce em conserva 2 yuan · chá de graça',
          notePt: '块 (kuài) é como se fala "yuan" na rua. Tudo se paga escaneando o QR code do balcão.',
          vocab: [{ de: '羊肉泡馍', pt: 'paomo de carneiro (yángròu pàomó)', re: '羊肉泡馍' }, { de: '块', pt: 'yuan, na fala do dia a dia (kuài)', re: '块' }],
          variants: [{ if: 'xiaoyun:beiyuanmen', textPt: 'Paomo de carneiro 20 yuan… a Xiǎo Yún tinha razão: é o primeiro da lista.', notePt: 'A Xiǎo Yún disse que o 羊肉泡馍 do avô é o melhor da Beiyuanmen.' }],
        },
      },
    },
    {
      id: 'paomo-mesa', label: 'Mesa de partir o pão (掰馍)', kind: 'mesa', x: -1.8, z: -0.6, w: 1.6, d: 1.0, bottom: 0, top: 0.76, solid: true,
      color: '#5b3a22', stock: 'nenhum', modelo: 'interior/paomo_mesa', interactAt: { x: -0.4, z: -0.6 }, interactRadius: 1.4,
      interaction: {
        kind: 'inspect', id: 'paomo-mesa', actionLabel: 'Olhar a mesa',
        payload: {
          title: '掰馍', subtitle: 'Uma tigela com o pão partido em pedacinhos',
          textDe: '慢慢掰，越小越好。 (mànmàn bāi, yuè xiǎo yuè hǎo.)',
          textPt: 'Parta devagar: quanto menor, melhor.',
          notePt: 'Em Xi\'an o freguês mesmo parte o pão 馍 com os dedos antes de o Lǎo Mǎ pôr o caldo. É conversa de mesa: ninguém tem pressa.',
          vocab: [{ de: '掰', pt: 'partir com os dedos (bāi)', re: '掰' }, { de: '馍', pt: 'pão chato de trigo (mó)', re: '馍' }],
          variants: [{ if: 'laoma:paomo', textPt: 'A sua tigela está aqui: pão partido bem miudinho, do jeito que o Lǎo Mǎ gosta.' }],
        },
      },
    },
    { id: 'paomo-banco', label: 'Banco comprido', kind: 'decor', x: -1.8, z: -1.275, w: 1.6, d: 0.35, bottom: 0, top: 0.46, solid: true, color: '#4a2a1e', modelo: 'interior/paomo_banco' },
  ],
  npcs: [
    {
      id: 'laoma', who: 'laoma', name: 'Lǎo Mǎ (老马)', at: { x: 1.95, z: 2.6 }, facing: Math.PI, color: '#5c3c2d', apron: '#e6dcc8', modelo: 'fig_trabalhador',
      interactRadius: 2.6,
      interaction: {
        kind: 'dialog', node: 'laoma_paomo', speakerId: 'laoma', actionLabel: 'Falar com o Lǎo Mǎ', doneFlag: 'laoma:paomo',
        fallbackInspect: {
          title: 'Lǎo Mǎ', subtitle: 'Atrás do balcão, mexendo o caldo', speaker: 'Lǎo Mǎ',
          textDe: '慢慢吃！明天再来！ (Mànmàn chī! Míngtiān zài lái!)',
          textPt: 'Come com calma! Volta amanhã!',
        },
      },
    },
  ],
}

export const xianInteriors: InteriorDef[] = [paomoLaomaInterior]
