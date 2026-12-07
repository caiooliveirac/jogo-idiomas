// Capítulo 7 do enredo de Freiburg: pequenos laços que trazem de volta (vault roteiro/enredo-freiburg.md).
// - Cartão de carimbos da Frau Hug cheio (começa com 2 de 10; cada manhã no balcão carimba): Nusszopf por conta.
// - Presente lembrado: a Sommer disse que sem café não trabalha; a Mia disse que ama maçã. Levar a coisa certa,
//   outro dia, rende reconhecimento (o presente não compra amizade; prova que o herói ouviu).
// Só dados (T-06). Palavras que voltam: Kaffee, Apfel, Stempel, Karte, Nusszopf.
import type { Dialog, Level } from '../core/types.ts'

const p = (n: Level, a1: string, a2: string, b1: string) => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

const capitulo = (n: Level): Dialog => ({
  hug_karte: {
    curriculo: ['de.can.conversar-a-mesa', 'de.can.falar-de-tempo-e-planos', 'de.gram.adjetivo-com-sein', 'de.gram.pronomes-acusativo-e-fuer'],
    lines: [
      { who: 'hug', de: p(n, 'Die Karte ist voll!', 'Ihre Stempelkarte ist voll!', 'Schauen Sie: Ihre Stempelkarte ist voll, zehn Stempel!'), pt: 'Seu cartão de carimbos está cheio!' },
      { who: 'hug', de: p(n, 'Ein Nusszopf für Sie. Von mir!', 'Dafür gibt es einen Nusszopf, von mir!', 'Dafür bekommen Sie einen Nusszopf, natürlich von mir.'), pt: 'Por isso, uma trança de nozes de graça!' },
    ],
    choices: [
      { de: p(n, 'Was kostet das?', 'Was kostet der Nusszopf?', 'Was muss ich dafür bezahlen?'), pt: 'Quanto custa?', ok: false,
        reply: [{ who: 'hug', de: p(n, 'Nichts! Er ist von mir!', 'Nichts! Er ist von mir.', 'Gar nichts, der ist von mir!'), pt: 'Nada! É de graça.' }] },
      { de: p(n, 'Danke schön!', 'Vielen Dank, Frau Hug!', 'Vielen Dank, das ist sehr nett!'), pt: 'Muito obrigado!', ok: true, producoes: ['Danke!', 'Das ist nett, danke.'],
        set: ['hug:karte-voll'], effect: 'fechar', reward: { item: 'nusszopf', friend: 'Frau Hug' }, rewardOnce: 'hug:karte-voll:item',
        reply: [{ who: 'hug', de: p(n, 'Gern! Hier, eine neue Karte.', 'Gern! Und hier ist eine neue Karte.', 'Sehr gern! Und hier ist gleich eine neue Karte.'), pt: 'De nada! E aqui um cartão novo.' }] },
    ],
  },
  sommer_kaffee: {
    curriculo: ['de.can.falar-de-saude-e-conselhos', 'de.can.perguntar-como-esta', 'de.gram.pronomes-acusativo-e-fuer', 'de.gram.pronomes-pessoais-dativo'],
    lines: [
      { who: 'sommer', de: p(n, 'Ach, heute geht es mir nicht gut.', 'Ach, heute geht es mir nicht so gut.', 'Ach, heute geht es mir nicht so gut, die Uhren lassen mich nicht schlafen.'), pt: 'Ah, hoje não estou muito bem.' },
    ],
    choices: [
      { de: p(n, 'Schlafen Sie hier!', 'Schlafen Sie doch hier!', 'Legen Sie sich doch hier hin!'), pt: 'Durma aqui!', ok: false,
        reply: [{ who: 'sommer', de: p(n, 'Hier? Nein! Ich arbeite.', 'Hier? Nein, ich muss arbeiten!', 'Hier in der Werkstatt? Nein, ich muss doch arbeiten!'), pt: 'Aqui? Não, preciso trabalhar!' }] },
      { de: p(n, 'Ich habe Kaffee für Sie.', 'Ich habe einen Kaffee für Sie.', 'Ich habe Ihnen einen Kaffee mitgebracht.'), pt: 'Trouxe um café para a senhora.', if: 'tem:kaffee', entrega: 'kaffee', ok: true,
        producoes: ['Hier ist ein Kaffee für Sie.', 'Ein Kaffee für Sie!'], set: ['sommer:kaffee'], effect: 'fechar', reward: { friend: 'Frau Sommer', xp: 10 }, rewardOnce: 'sommer:kaffee:xp',
        reply: [{ who: 'sommer', de: p(n, 'Kaffee! Sie wissen das noch!', 'Kaffee! Sie wissen das noch!', 'Ein Kaffee! Sie wissen noch, dass ich ohne Kaffee nicht arbeiten kann.'), pt: 'Café! Você lembrou que sem café eu não trabalho!' }] },
      { de: 'Gute Besserung!', pt: 'Melhoras!', ok: true, producoes: ['Ruhen Sie sich aus.'], effect: 'fechar', reply: [{ who: 'sommer', de: p(n, 'Danke. Bis morgen!', 'Danke. Bis morgen!', 'Danke, das ist lieb. Bis morgen!'), pt: 'Obrigada. Até amanhã!' }] },
    ],
  },
  mia_apfel: {
    curriculo: ['de.can.falar-de-preferencias-alimentares', 'de.gram.moegen-e-moechten', 'de.gram.pronomes-acusativo-e-fuer', 'de.gram.pronomes-indefinidos'],
    lines: [
      { who: 'mia', de: p(n, 'Ich möchte etwas essen!', 'Ich möchte so gern etwas essen!', 'Ich möchte etwas essen, aber Papa ist noch am Stand.'), pt: 'Quero comer alguma coisa!' },
    ],
    choices: [
      { de: p(n, 'Ich habe Käse.', 'Möchtest du Käse?', 'Möchtest du ein Stück Käse?'), pt: 'Quer queijo?', ok: false,
        reply: [{ who: 'mia', de: p(n, 'Käse? Nein, danke!', 'Käse? Nein, den mag ich nicht!', 'Käse? Nein danke, den mag ich gar nicht!'), pt: 'Queijo? Eca!' }] },
      { de: p(n, 'Hier, ein Apfel für dich.', 'Ich habe einen Apfel für dich.', 'Ich habe dir einen Apfel von Frau Yilmaz mitgebracht.'), pt: 'Trouxe uma maçã para você.', if: 'tem:apfel', entrega: 'apfel', ok: true,
        producoes: ['Ein Apfel für dich!', 'Möchtest du einen Apfel?'], set: ['mia:apfel'], effect: 'fechar', reward: { friend: 'Mia', xp: 10 }, rewardOnce: 'mia:apfel:xp',
        reply: [{ who: 'mia', de: p(n, 'Ein Apfel! Du weißt das noch!', 'Ein Apfel! Du weißt das noch!', 'Ein Apfel! Du weißt noch, dass ich Äpfel liebe!'), pt: 'Uma maçã! Você lembrou que eu amo maçã!' }] },
      { de: p(n, 'Papa kommt gleich.', 'Dein Papa kommt bestimmt gleich.', 'Dein Papa kommt sicher gleich zurück.'), pt: 'Seu pai já vem.', ok: true, producoes: ['Bis gleich, Mia.'], effect: 'fechar',
        reply: [{ who: 'mia', de: 'Hoffentlich!', pt: 'Tomara!' }] },
    ],
  },
})

const rank = (c: { ok: boolean; info?: boolean }) => (!c.ok ? 0 : c.info ? 1 : 2)
const ordenar = (d: Dialog): Dialog => Object.fromEntries(Object.entries(d).map(([id, x]) => [id, { ...x, choices: [...x.choices].sort((a, b) => rank(a) - rank(b)) }]))

export const CAPITULO7: Record<Level, Dialog> = { A1: ordenar(capitulo('A1')), A2: ordenar(capitulo('A2')), B1: ordenar(capitulo('B1')) }
