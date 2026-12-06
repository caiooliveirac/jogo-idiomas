// Atalhos de teclado e toque do herói, numa lista só (o HUD e a ajuda leem daqui; src/ui/acoes-heroi.ts aplica).
import { gestosHeroi } from './elenco.ts'

export interface Atalho { tecla: string; acao: string; toque?: string; quando?: 'a pé' | 'de bicicleta' }

export const atalhos: Atalho[] = [
  { tecla: 'W A S D / setas', acao: 'andar', toque: 'tocar no chão', quando: 'a pé' },
  { tecla: 'Shift', acao: 'correr', toque: '🏃', quando: 'a pé' },
  { tecla: 'Espaço', acao: 'pular (ou pegar/conversar quando há algo perto)', toque: '⤴', quando: 'a pé' },
  { tecla: 'R', acao: 'rolar', toque: '↻', quando: 'a pé' },
  ...gestosHeroi.map(g => ({ tecla: g.tecla, acao: g.rotulo.toLowerCase(), toque: '😊', quando: 'a pé' as const })),
  { tecla: 'T', acao: 'trocar o jeito de andar', toque: '😊', quando: 'a pé' },
  { tecla: 'F', acao: 'sentar no banco (andar levanta)', toque: '🪑', quando: 'a pé' },
  { tecla: 'B', acao: 'montar, descer ou ir até a bicicleta', toque: '🚲' },
  { tecla: 'W / S', acao: 'pedalar / frear', toque: 'tocar no chão', quando: 'de bicicleta' },
  { tecla: 'A / D', acao: 'virar o guidão', quando: 'de bicicleta' },
  { tecla: 'Espaço', acao: 'campainha', toque: '🔔', quando: 'de bicicleta' },
  { tecla: 'E', acao: 'pegar / interagir' },
  { tecla: 'Esc', acao: 'fechar painéis' },
]
