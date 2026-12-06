// Capítulo 9 do enredo de Freiburg: a tarde, a noite e o domingo (vault roteiro/enredo-freiburg.md).
// - Toda noite (menos quinta, que é Stammtisch) a Martina serve na Weinstube e conta o que ouviu de cada um.
// - Domingo, no Stadtarchiv, o Dr. Lenz fala do Schlossberg e de quando Freiburg começou (1120, fato real).
// - À tarde, a Frau Sommer tem um conserto pago na oficina (o ofício de restauradora, um pouco por dia).
// Só dados (T-06). Palavras que voltam: Saft, Werkstatt, Uhr, Stammtisch, Rennen, Kaffee, Münster.
import type { Dialog, Level } from '../core/types.ts'

const p = (n: Level, a1: string, a2: string, b1: string) => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

const capitulo = (n: Level): Dialog => ({
  seidel_abend: {
    lines: [
      { who: 'seidel', de: p(n, 'Guten Abend!', 'Guten Abend! Schön, dass Sie da sind.', 'Guten Abend! Schön, dass Sie wieder hier sind.'), pt: 'Boa noite! Que bom que você veio.' },
      { who: 'seidel', if: 'dia:seg', de: p(n, 'Herr Vogt war heute in der Werkstatt.', 'Herr Vogt war heute wieder in der Werkstatt.', 'Herr Vogt war heute wieder bei Frau Sommer in der Werkstatt.'), pt: 'O Herr Vogt esteve hoje de novo na oficina.' },
      { who: 'seidel', if: 'dia:ter', de: p(n, 'Nico hat viel Kaffee verkauft!', 'Nico hat heute viel Kaffee verkauft!', 'Nico hat heute so viel Kaffee verkauft wie noch nie.'), pt: 'O Nico vendeu muito café hoje!' },
      { who: 'seidel', if: 'dia:qua', de: p(n, 'Morgen ist Stammtisch!', 'Morgen ist wieder Stammtisch!', 'Morgen ist wieder Stammtisch, kommen Sie doch!'), pt: 'Amanhã tem Stammtisch de novo!' },
      { who: 'seidel', if: 'dia:sex', de: p(n, 'Morgen ist das Rennen!', 'Morgen ist das Rennen am Bächle!', 'Morgen ist das Rennen am Bächle, die Kinder sind ganz aufgeregt.'), pt: 'Amanhã é a corrida no Bächle!' },
      { who: 'seidel', if: 'dia:sab', de: p(n, 'Heute war das Rennen!', 'Heute war das Rennen. Die Kinder waren so laut!', 'Heute war das Rennen, und die Kinder waren so laut wie nie.'), pt: 'Hoje foi a corrida. As crianças fizeram um barulhão!' },
      { who: 'seidel', if: 'dia:dom', de: p(n, 'Sonntag. Alles ist ruhig.', 'Sonntag. Heute ist alles ruhig.', 'Sonntag. Heute ist die ganze Altstadt ruhig.'), pt: 'Domingo. Hoje está tudo calmo.' },
    ],
    choices: [
      { de: p(n, 'Ein Brot, bitte.', 'Ein Brot, bitte.', 'Könnte ich ein Brot haben?'), pt: 'Um pão, por favor.', ok: false,
        reply: [{ who: 'seidel', de: p(n, 'Brot? Frau Hug!', 'Brot hat Frau Hug, am Morgen!', 'Brot gibt es morgen früh bei Frau Hug.'), pt: 'Pão é com a Frau Hug, de manhã!' }] },
      { de: p(n, 'Einen Saft, bitte.', 'Einen Saft, bitte.', 'Ich hätte gern einen Saft.'), pt: 'Um suco, por favor.', ok: true, cost: 200, producoes: ['Ich hätte gern einen Saft.', 'Saft, bitte.'], effect: 'fechar',
        reply: [{ who: 'seidel', de: p(n, 'Bitte! Prost!', 'Bitte schön! Prost!', 'Bitte schön, und Prost!'), pt: 'Aqui está! Saúde!' }] },
      { de: p(n, 'Nur Hallo sagen.', 'Ich wollte nur Hallo sagen.', 'Ich wollte nur kurz Hallo sagen.'), pt: 'Só vim dar oi.', ok: true, producoes: ['Nur Hallo!'], effect: 'fechar',
        reply: [{ who: 'seidel', de: p(n, 'Schön! Bis morgen!', 'Wie schön! Bis morgen!', 'Wie schön! Dann bis morgen.'), pt: 'Que bom! Até amanhã!' }] },
    ],
  },
  lenz_sonntag: {
    lines: [
      { who: 'lenz', de: p(n, 'Sonntag! Ich gehe auf den Schlossberg.', 'Am Sonntag gehe ich auf den Schlossberg.', 'Am Sonntag gehe ich immer auf den Schlossberg.'), pt: 'Aos domingos eu subo o Schlossberg.' },
      { who: 'lenz', de: p(n, 'Dort sieht man die ganze Stadt.', 'Von dort sieht man die ganze Stadt.', 'Von dort oben sieht man die ganze Stadt und das Münster.'), pt: 'De lá se vê a cidade inteira.' },
      { who: 'lenz', de: p(n, 'Seit wann gibt es Freiburg?', 'Wissen Sie, seit wann es Freiburg gibt?', 'Eine Frage: Seit wann gibt es Freiburg eigentlich?'), pt: 'Desde quando existe Freiburg?' },
    ],
    choices: [
      { de: p(n, 'Seit 1990.', 'Seit 1990?', 'Vielleicht seit 1990?'), pt: 'Desde 1990.', ok: false,
        reply: [{ who: 'lenz', de: p(n, 'Nein! Viel älter!', 'Nein, viel älter! Das Münster ist sehr alt.', 'Viel älter! Allein das Münster ist schon über 700 Jahre alt.'), pt: 'Não, muito mais antiga! Só o Münster tem mais de 700 anos.' }] },
      { de: p(n, 'Seit 1120.', 'Seit 1120.', 'Seit 1120, glaube ich.'), pt: 'Desde 1120.', ok: true, producoes: ['1120!', 'Seit dem Jahr 1120.'], set: ['lenz:1120'], effect: 'fechar',
        reward: { xp: 10, friend: 'Dr. Lenz' }, rewardOnce: 'lenz:1120:xp',
        reply: [{ who: 'lenz', de: p(n, 'Richtig! 1120. Sehr gut!', 'Richtig, 1120! Das ist sicher.', 'Richtig, 1120. Das ist sicher, alles andere ist Legende.'), pt: 'Certo, 1120! Isso é comprovado.' }] },
      { de: p(n, 'Viel Spaß am Berg!', 'Viel Spaß auf dem Schlossberg!', 'Viel Spaß auf dem Schlossberg, Herr Doktor!'), pt: 'Divirta-se no Schlossberg!', ok: true, producoes: ['Schönen Sonntag!'], effect: 'fechar',
        reply: [{ who: 'lenz', de: p(n, 'Danke! Bis nächsten Sonntag!', 'Danke! Bis nächsten Sonntag!', 'Danke! Bis nächsten Sonntag, dann frage ich wieder.'), pt: 'Obrigado! Até o próximo domingo!' }] },
    ],
  },
  sommer_auftrag: {
    lines: [
      { who: 'sommer', de: p(n, 'Ich habe eine Uhr. Sie ist kaputt.', 'Heute habe ich eine kaputte Uhr. Helfen Sie mir?', 'Heute ist eine alte Uhr gekommen, sie steht still. Helfen Sie mir?'), pt: 'Hoje chegou um relógio parado. Me ajuda?' },
      { who: 'sommer', de: p(n, 'Was machen wir zuerst?', 'Was machen wir zuerst?', 'Was ist der erste Schritt?'), pt: 'O que fazemos primeiro?' },
    ],
    choices: [
      { de: p(n, 'Wir werfen sie weg!', 'Wir werfen sie weg!', 'Die werfen wir weg, oder?'), pt: 'Jogamos fora!', ok: false,
        reply: [{ who: 'sommer', de: p(n, 'Nein! Erst öffnen!', 'Nein! Erst öffnen, dann schauen.', 'Bloß nicht! Erst öffnen, dann genau schauen.'), pt: 'Não! Primeiro abrir, depois olhar.' }] },
      { de: p(n, 'Erst öffnen, dann schauen.', 'Erst öffnen, dann schauen.', 'Erst öffnen, dann genau schauen.'), pt: 'Primeiro abrir, depois olhar.', ok: true, producoes: ['Zuerst öffnen.', 'Wir öffnen sie zuerst.'],
        effect: 'fechar', reward: { money: 300 },
        reply: [{ who: 'sommer', de: p(n, 'Gut! Sie läuft wieder. Drei Euro für Sie.', 'Sehr gut, sie läuft wieder! Hier sind drei Euro.', 'Sehr gut, sie läuft wieder. Hier, drei Euro für Ihre Hilfe.'), pt: 'Muito bem, voltou a funcionar! Aqui, três euros.' }] },
      { de: p(n, 'Heute nicht.', 'Heute habe ich keine Zeit.', 'Heute geht es leider nicht.'), pt: 'Hoje não dá.', ok: true, producoes: ['Heute nicht, danke.'], effect: 'fechar',
        reply: [{ who: 'sommer', de: 'Kein Problem. Morgen wieder!', pt: 'Sem problema. Amanhã de novo!' }] },
    ],
  },
})

const rank = (c: { ok: boolean; info?: boolean }) => (!c.ok ? 0 : c.info ? 1 : 2)
const ordenar = (d: Dialog): Dialog => Object.fromEntries(Object.entries(d).map(([id, x]) => [id, { ...x, choices: [...x.choices].sort((a, b) => rank(a) - rank(b)) }]))

export const CAPITULO9: Record<Level, Dialog> = { A1: ordenar(capitulo('A1')), A2: ordenar(capitulo('A2')), B1: ordenar(capitulo('B1')) }
