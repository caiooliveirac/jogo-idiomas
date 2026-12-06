// Falas que o jogador ouve ao passar perto de um morador, sem abrir conversa (dados puros).
// Texto idêntico ao dos mp3 já pagos do jogo antigo (acervo/legado-idiomas, mesma voz):
// mudar uma vírgula muda o clipId e a fala fica sem voz.
import type { AmbientLine } from '../core/types.ts'

export const aoPassarFreiburg: AmbientLine[] = [
  // Frau Yilmaz apregoando na banca (voz otF9rqKzRHFgfwf6serQ, acervo voz/de/yilmaz-hallo.mp3 e yilmaz-tschuess.mp3)
  { npc: 'yilmaz', who: 'yilmaz', de: 'Frisches Obst, frisches Gemüse! Was darf’s denn sein? Heute gibt es Erdbeeren aus der Pfalz.', pt: 'Fruta fresca, verdura fresca! O que vai ser? Hoje tem morango do Palatinado.' },
  { npc: 'yilmaz', who: 'yilmaz', de: 'Schönen Tag noch! Und bis Samstag!', pt: 'Tenha um bom dia! E até sábado!' },
  // Passante conversando (voz Alexander Stein, a mesma do passante; acervo voz/de/01-wohnung, 02-strasse, 03-krankenhaus)
  { npc: 'passant', who: 'passant', de: 'Ich wohne in einer kleinen Wohnung in der Nähe vom Bahnhof.', pt: 'Moro num apartamento pequeno perto da estação.' },
  { npc: 'passant', who: 'passant', de: 'Die Straße ist nass, und der Fluss führt viel mehr Wasser als gestern.', pt: 'A rua está molhada, e o rio está com bem mais água do que ontem.' },
  { npc: 'passant', who: 'passant', de: 'Das Krankenhaus liegt hinter dem Bahnhof, neben der alten Apotheke.', pt: 'O hospital fica atrás da estação, ao lado da farmácia antiga.' },
]
