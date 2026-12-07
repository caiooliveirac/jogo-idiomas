// O Japão entra na trama (pedido do Caio, 07/12): Haruto, carpinteiro de templos de Kyoto, chega a Freiburg
// para ver o barquinho do Opa Vogt e a oficina da Sommer. Ele também aprende alemão ("Bitte langsamer!").
// Três conversas, uma por dia; a última deixa o cartão dele e o convite para Kyoto (`pista:kyoto`).
// A cidade de Kyoto ainda não existe: depende de mapa, visual e do japonês no motor (vault roteiro/japao.md).
// Só dados (T-06). Vocabulário (roteiro/vocabulario.md): reusa der Schreiner, langsamer, das Werkzeug;
// pede reparieren e das Werkzeug em `producoes`; estreia der Nagel e der Tempel (3 aparições por nível; fala `rev:nagel` na Sommer).
import type { Dialog, Level } from '../core/types.ts'

const p = (n: Level, a1: string, a2: string, b1: string) => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)
const cartao = { city: 'freiburg', npc: 'Haruto', story: 'Cartão de visita do Haruto, carpinteiro de templos de Kyoto: "Venha me visitar."' }

const capitulo = (n: Level): Dialog => ({
  haruto_oi: {
    curriculo: ['de.can.apresentar-se', 'de.can.falar-de-paises-e-linguas', 'de.can.falar-de-trabalho-e-profissao', 'de.can.telefonar-e-confirmar-detalhes'],
    lines: [
      { who: 'haruto', de: p(n, 'Konnichiwa! Also: guten Tag!', 'Konnichiwa! Also: guten Tag!', 'Konnichiwa! Entschuldigung: guten Tag!'), pt: 'Konnichiwa! Ou melhor: bom dia!' },
      { who: 'haruto', de: p(n, 'Ich bin Haruto. Aus Kyoto, Japan.', 'Ich bin Haruto, aus Kyoto in Japan.', 'Ich heiße Haruto und komme aus Kyoto, in Japan.'), pt: 'Sou o Haruto, de Kyoto, no Japão.' },
      { who: 'haruto', de: p(n, 'Ich bin Schreiner. Ich suche Herrn Vogt.', 'Ich bin Schreiner und suche Herrn Vogt.', 'Ich bin Schreiner und suche einen Herrn Vogt, der Boote aus Holz baut.'), pt: 'Sou marceneiro e procuro o Herr Vogt.' },
    ],
    choices: [
      { de: p(n, 'Herr Vogt macht Käse.', 'Herr Vogt verkauft Käse.', 'Herr Vogt verkauft Käse auf dem Markt.'), pt: 'O Herr Vogt vende queijo.', ok: false,
        reply: [{ who: 'haruto', de: p(n, 'Käse? Nein! Er ist Schreiner!', 'Käse? Nein, er ist doch Schreiner!', 'Käse? Das kann nicht sein, er ist doch Schreiner!'), pt: 'Queijo? Não, ele é marceneiro!' }] },
      { de: p(n, 'Was bauen Sie in Kyoto?', 'Was bauen Sie in Kyoto?', 'Was bauen Sie eigentlich in Kyoto?'), pt: 'O que o senhor constrói em Kyoto?', ok: true, info: true,
        reply: [{ who: 'haruto', de: p(n, 'Tempel! Ohne Nagel, nur Holz.', 'Tempel! Ohne einen Nagel, nur mit Holz.', 'Tempel, ganz ohne Nagel, nur mit Holz.'), pt: 'Templos! Sem nenhum prego, só madeira.' }] },
      { de: p(n, 'Herr Vogt ist in der Weinstube.', 'Herr Vogt sitzt oft in der Weinstube.', 'Herr Vogt sitzt am Abend oft in der Weinstube am Bächle.'), pt: 'O Herr Vogt costuma ficar na Weinstube.', if: 'vogt:conheceu', ok: true,
        producoes: ['Herr Vogt ist in der Weinstube.', 'Gehen Sie in die Weinstube.'], set: ['haruto:vogt'], effect: 'fechar', reward: { xp: 10, friend: 'Haruto' }, rewardOnce: 'haruto:vogt:xp',
        reply: [{ who: 'haruto', de: p(n, 'Danke! Bitte langsamer, mein Deutsch ist klein.', 'Danke! Bitte langsamer, mein Deutsch ist noch klein.', 'Danke! Und bitte langsamer, mein Deutsch ist noch sehr klein.'), pt: 'Obrigado! E mais devagar, por favor: meu alemão ainda é pequeno.' }] },
      { de: p(n, 'Fragen Sie in der Weinstube.', 'Fragen Sie in der Weinstube, dort kennt man alle.', 'Fragen Sie in der Weinstube am Bächle, dort kennt man alle.'), pt: 'Pergunte na Weinstube, lá todo mundo se conhece.', ok: true,
        producoes: ['In der Weinstube kennt man ihn.', 'Fragen Sie Martina in der Weinstube.'], set: ['haruto:vogt'], effect: 'fechar', reward: { xp: 10, friend: 'Haruto' }, rewardOnce: 'haruto:vogt:xp',
        reply: [{ who: 'haruto', de: p(n, 'Danke! Bitte langsamer, mein Deutsch ist klein.', 'Danke! Bitte langsamer, mein Deutsch ist noch klein.', 'Danke! Und bitte langsamer, mein Deutsch ist noch sehr klein.'), pt: 'Obrigado! E mais devagar, por favor: meu alemão ainda é pequeno.' }] },
    ],
  },
  haruto_c2: {
    curriculo: ['de.can.falar-de-oficina-e-conserto', 'de.gram.artigo-indefinido-e-negacao', 'de.gram.verbos-modais-basicos', 'de.gram.pronome-man'],
    lines: [
      { who: 'haruto', de: p(n, 'Herr Vogt hat mir das Schiffle gezeigt!', 'Herr Vogt hat mir sein Schiffle gezeigt!', 'Herr Vogt hat mir gestern sein altes Schiffle gezeigt!'), pt: 'O Herr Vogt me mostrou o Schiffle dele!' },
      { who: 'haruto', de: p(n, 'Kein Nagel! Wie mein Tempel in Kyoto!', 'Kein einziger Nagel, wie bei meinem Tempel in Kyoto!', 'Kein einziger Nagel, genau wie bei meinem Tempel in Kyoto!'), pt: 'Nenhum prego, igual ao meu templo em Kyoto!' },
      { who: 'haruto', de: p(n, 'Wer hat hier eine Werkstatt?', 'Wer hat hier eine Werkstatt mit gutem Werkzeug?', 'Wissen Sie, wer hier eine Werkstatt mit gutem Werkzeug hat?'), pt: 'Quem aqui tem uma oficina com boas ferramentas?' },
    ],
    choices: [
      { de: p(n, 'Herr Meier hat Werkzeug.', 'Herr Meier hat gutes Werkzeug.', 'Herr Meier hat bestimmt gutes Werkzeug.'), pt: 'O Herr Meier tem ferramenta.', ok: false,
        reply: [{ who: 'haruto', de: p(n, 'Meier? Der hat Käse!', 'Herr Meier? Der hat doch Käse!', 'Herr Meier? Der verkauft doch Käse, kein Werkzeug!'), pt: 'O Meier? Ele vende queijo!' }] },
      { de: p(n, 'Sagt man in Japan auch danke?', 'Wie sagt man danke auf Japanisch?', 'Wie sagt man eigentlich danke auf Japanisch?'), pt: 'Como se diz obrigado em japonês?', ok: true, info: true,
        reply: [{ who: 'haruto', de: p(n, 'Arigatō! Das heißt danke.', 'Arigatō! Das heißt danke.', 'Arigatō, das heißt danke. Versuchen Sie mal!'), pt: 'Arigatō! Quer dizer obrigado.' }] },
      { de: p(n, 'Frau Sommer! Sie kann alles reparieren.', 'Frau Sommer! Sie kann alles reparieren.', 'Frau Sommer, hinter dem Münster. Sie kann alles reparieren.'), pt: 'A Frau Sommer! Ela conserta tudo.', ok: true,
        producoes: ['Frau Sommer hat eine Werkstatt.', 'Frau Sommer hat gutes Werkzeug.', 'Frau Sommer kann alles reparieren.'], set: ['haruto:sommer'], effect: 'fechar', reward: { xp: 10 }, rewardOnce: 'haruto:sommer:xp',
        reply: [{ who: 'haruto', de: p(n, 'Danke! Ich gehe zu ihr.', 'Danke! Dann gehe ich zu ihr.', 'Danke! Dann gehe ich gleich zu ihr.'), pt: 'Obrigado! Vou até ela.' }] },
    ],
  },
  haruto_c3: {
    curriculo: ['de.can.contar-o-que-fez-no-passado', 'de.gram.perfekt-regulares-e-ieren', 'de.can.falar-de-viagem-e-destinos', 'de.can.despedir-se'],
    lines: [
      { who: 'haruto', de: p(n, 'Frau Sommer und ich: zusammen gearbeitet!', 'Frau Sommer und ich haben zusammen gearbeitet!', 'Frau Sommer und ich haben zwei Tage zusammen gearbeitet!'), pt: 'A Frau Sommer e eu trabalhamos juntos!' },
      { who: 'haruto', de: p(n, 'Eine Kiste ohne Nagel!', 'Wir haben eine Kiste ohne Nagel gebaut.', 'Wir haben eine kleine Kiste gebaut, ganz ohne Nagel.'), pt: 'Fizemos uma caixinha sem prego.' },
      { who: 'haruto', de: p(n, 'Morgen fliege ich nach Kyoto.', 'Morgen fliege ich zurück nach Kyoto.', 'Morgen fliege ich zurück nach Kyoto, leider.'), pt: 'Amanhã volto para Kyoto.' },
    ],
    choices: [
      { de: p(n, 'Kyoto ist in China?', 'Liegt Kyoto in China?', 'Kyoto liegt doch in China, oder?'), pt: 'Kyoto fica na China?', ok: false,
        reply: [{ who: 'haruto', de: p(n, 'Nein! In Japan!', 'Nein, in Japan!', 'Nein, nein, Kyoto liegt in Japan!'), pt: 'Não, no Japão!' }] },
      { de: p(n, 'Ist Kyoto weit?', 'Wie weit ist Kyoto?', 'Wie weit ist es eigentlich bis Kyoto?'), pt: 'Kyoto é longe?', ok: true, info: true,
        reply: [{ who: 'haruto', de: p(n, 'Sehr weit! Ein ganzer Tag.', 'Sehr weit, ein ganzer Tag mit dem Flugzeug.', 'Sehr weit, fast ein ganzer Tag mit dem Flugzeug.'), pt: 'Muito longe: quase um dia inteiro de avião.' }] },
      { de: p(n, 'Arigatō, Haruto! Gute Reise!', 'Arigatō, Haruto! Gute Reise!', 'Arigatō, Haruto, und gute Reise!'), pt: 'Arigatō, Haruto! Boa viagem!', ok: true,
        producoes: ['Gute Reise, Haruto!', 'Danke, Haruto, gute Reise!'], set: ['haruto:abschied', 'pista:kyoto'], effect: 'fechar',
        reward: { item: 'karte-haruto', provenance: cartao, friend: 'Haruto', xp: 15 }, rewardOnce: 'haruto:karte',
        reply: [
          { who: 'haruto', de: p(n, 'Hier, meine Karte. Kommen Sie zum Tempel in Kyoto!', 'Hier ist meine Karte. Besuchen Sie meinen Tempel in Kyoto!', 'Hier ist meine Karte. Besuchen Sie meinen Tempel in Kyoto, dort gibt es viele Meister!'), pt: 'Aqui está meu cartão. Venha visitar meu templo em Kyoto!' },
        ] },
    ],
  },
})

const rank = (c: { ok: boolean; info?: boolean }) => (!c.ok ? 0 : c.info ? 1 : 2)
const ordenar = (d: Dialog): Dialog => Object.fromEntries(Object.entries(d).map(([id, x]) => [id, { ...x, choices: [...x.choices].sort((a, b) => rank(a) - rank(b)) }]))

export const HARUTO: Record<Level, Dialog> = { A1: ordenar(capitulo('A1')), A2: ordenar(capitulo('A2')), B1: ordenar(capitulo('B1')) }
