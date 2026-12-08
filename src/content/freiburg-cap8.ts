// Capítulo 8 do enredo de Freiburg: a feira de cada dia (vault roteiro/enredo-freiburg.md).
// Durante o Münstermarkt (flag `feira`, seg–sáb 7h–14h do relógio do mundo), cada feirante tem um ritual diário:
// - Frau Yilmaz: a fruta do dia (maçã ou pera, conforme o dia da semana);
// - Herr Meier: a previsão do tempo dele (sol ou chuva) e um pedaço de Bergkäse;
// - Herr Hoffmann: a Brezel pequena das crianças, que ficou famosa depois do boato.
// E o Opa Vogt ganha o presente lembrado: ele disse que ama o Bergkäse da feira.
// Só dados (T-06). Palavras que voltam: Äpfel, Birnen, Käse, Brezel, nebenan, Wetter, Sonne, Regen.
import type { Dialog, FlagCond, Level } from '../core/types.ts'

const p = (n: Level, a1: string, a2: string, b1: string) => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)
const DIA_MACA: FlagCond = ['!dia:ter', '!dia:qui', '!dia:sab']
const DIA_PERA: FlagCond[] = ['dia:ter', 'dia:qui', 'dia:sab']
const DIA_SOL: FlagCond = ['!dia:ter', '!dia:sex']
const DIA_CHUVA: FlagCond[] = ['dia:ter', 'dia:sex']

const capitulo = (n: Level): Dialog => ({
  yilmaz_dia: {
    curriculo: ['de.can.fazer-compras-de-alimentos', 'de.can.contar-ate-vinte', 'de.can.falar-de-preferencias-alimentares', 'de.gram.moegen-e-moechten'],
    lines: [
      { who: 'yilmaz', de: p(n, 'Guten Morgen!', 'Guten Morgen! Schön, Sie zu sehen.', 'Guten Morgen! Schön, dass Sie wieder auf dem Markt sind.'), pt: 'Bom dia! Que bom te ver na feira.' },
      { who: 'yilmaz', if: DIA_MACA, de: p(n, 'Heute sind die Äpfel super!', 'Heute sind die Äpfel besonders gut!', 'Heute sind die Äpfel besonders gut, ganz frisch aus der Region.'), pt: 'Hoje as maçãs estão especialmente boas!' },
      ...DIA_PERA.map(d => ({ who: 'yilmaz', if: d, de: p(n, 'Heute sind die Birnen super!', 'Heute sind die Birnen besonders süß!', 'Heute sind die Birnen besonders süß, probieren Sie mal!'), pt: 'Hoje as peras estão especialmente doces!' })),
    ],
    choices: [
      { de: p(n, 'Käse, bitte.', 'Ein Stück Käse, bitte.', 'Ich hätte gern ein Stück Käse.'), pt: 'Um pedaço de queijo, por favor.', ok: false,
        reply: [{ who: 'yilmaz', de: p(n, 'Käse? Nein, bei Herrn Meier!', 'Käse hat Herr Meier an seinem Stand!', 'Käse? Den hat doch Herr Meier an seinem Stand!'), pt: 'Queijo? Isso é com o Herr Meier na barraca dele!' }] },
      { de: p(n, 'Zwei Äpfel, bitte.', 'Ich nehme zwei Äpfel.', 'Ich hätte gern zwei Äpfel.'), pt: 'Duas maçãs, por favor.', if: DIA_MACA, ok: true, cost: 120,
        producoes: ['Zwei Äpfel, bitte.', 'Ich möchte zwei Äpfel.', 'Zwei Äpfel vom Markt, bitte.', 'Zwei Äpfel, eins zwanzig.'], effect: 'fechar', reward: { item: 'apfel' },
        reply: [{ who: 'yilmaz', de: p(n, 'Bitte schön! Bis morgen!', 'Bitte schön! Bis morgen auf dem Markt!', 'Bitte schön! Bis morgen auf dem Markt!'), pt: 'Aqui está! Até amanhã na feira!' }] },
      ...DIA_PERA.map(d => ({ de: p(n, 'Zwei Birnen, bitte.', 'Ich nehme zwei Birnen.', 'Ich hätte gern zwei Birnen.'), pt: 'Duas peras, por favor.', if: d, ok: true, cost: 140,
        producoes: ['Zwei Birnen, bitte.', 'Ich möchte zwei Birnen.', 'Zwei Birnen vom Markt, bitte.'], effect: 'fechar' as const, reward: { item: 'birne' },
        reply: [{ who: 'yilmaz', de: p(n, 'Bitte schön! Bis morgen!', 'Bitte schön! Bis morgen auf dem Markt!', 'Bitte schön! Bis morgen auf dem Markt!'), pt: 'Aqui está! Até amanhã na feira!' }] })),
      { de: 'Heute ohne Hilfe!', pt: 'Hoje sem ajuda!', if: '!rev:nebenan', ok: true, next: 'yilmaz_ohne', producoes: ['Ohne Hilfe, bitte.', 'Heute ohne Hilfe, bitte.'] },
      { de: p(n, 'Heute nicht, danke.', 'Heute nicht, danke.', 'Heute leider nicht, danke.'), pt: 'Hoje não, obrigado.', ok: true, producoes: ['Nein, danke.'], effect: 'fechar',
        reply: [{ who: 'yilmaz', de: 'Kein Problem. Bis morgen!', pt: 'Sem problema. Até amanhã!' }] },
    ],
  },
  yilmaz_ohne: {
    curriculo: ['de.can.perguntar-e-dar-caminho', 'de.can.localizar-com-dativo', 'de.can.falar-de-aprendizagem-e-duvidas'],
    semGlosa: true,
    lines: [
      { who: 'yilmaz', de: p(n, 'Gut, ohne Hilfe!', 'Sehr gut, heute ohne Hilfe!', 'Sehr gut, heute machen wir es ohne Hilfe!'), pt: 'Muito bem, hoje sem ajuda!' },
      { who: 'yilmaz', de: p(n, 'Ich habe Äpfel. Wo hat Herr Meier Käse?', 'Bei mir gibt es Äpfel und Birnen. Wo hat Herr Meier seinen Käse?', 'Bei mir gibt es Äpfel und Birnen. Wo genau steht Herr Meier mit dem Käse?'), pt: 'Comigo tem maçãs e peras. Onde fica o Herr Meier com o queijo?' },
    ],
    choices: [
      { de: 'Am Bahnhof.', pt: 'Na estação.', ok: false,
        reply: [{ who: 'yilmaz', de: p(n, 'Am Bahnhof? Nein! Ganz nah bei mir!', 'Am Bahnhof? Nein, nein! Direkt hier bei mir!', 'Am Bahnhof doch nicht! Er steht ganz nah, direkt bei meinem Stand.'), pt: 'Na estação? Não! Bem pertinho de mim!' }] },
      { de: 'Gleich …!', pt: 'Logo …!', ok: true,
        producoes: ['Gleich nebenan!', 'Nebenan!', 'Herr Meier ist nebenan.', 'Er ist nebenan.', 'Direkt nebenan.', 'Käse hat Herr Meier nebenan.'],
        set: ['yilmaz:ohne'], effect: 'fechar',
        reply: [{ who: 'yilmaz', de: p(n, 'Richtig, gleich nebenan! Bis morgen!', 'Richtig, gleich nebenan! Sehr gut, bis morgen!', 'Genau, gleich nebenan! Sehr gut, bis morgen auf dem Markt!'), pt: 'Isso, logo ao lado! Até amanhã!' }] },
      { de: 'Ich weiß es nicht mehr.', pt: 'Não lembro mais.', ok: true, effect: 'fechar',
        reply: [{ who: 'yilmaz', de: p(n, 'Kein Problem: gleich nebenan! Bis morgen!', 'Kein Problem: Herr Meier ist nebenan. Bis morgen!', 'Kein Problem: Herr Meier steht gleich nebenan. Bis morgen!'), pt: 'Sem problema: logo ao lado! Até amanhã!' }] },
    ],
  },
  meier_dia: {
    curriculo: ['de.can.falar-do-tempo-e-clima', 'de.can.dar-opiniao-simples', 'de.can.fazer-compras-de-alimentos', 'de.can.falar-de-preferencias-alimentares'],
    lines: [
      { who: 'meier', de: p(n, 'Grüße! Das Wetter heute?', 'Na, was sagt das Wetter heute?', 'Na, wissen Sie schon, was das Wetter heute macht?'), pt: 'E aí, o que o tempo vai fazer hoje?' },
      { who: 'meier', if: DIA_SOL, de: p(n, 'Ich sage: Sonne!', 'Ich sage: heute kommt die Sonne!', 'Ich sage: Heute kommt die Sonne, egal was das Radio sagt!'), pt: 'Eu digo: hoje vem o sol!' },
      ...DIA_CHUVA.map(d => ({ who: 'meier', if: d, de: p(n, 'Ich sage: Regen!', 'Ich sage: heute kommt Regen!', 'Ich sage: Heute kommt Regen, bleiben Sie lieber drinnen!'), pt: 'Eu digo: hoje vem chuva!' })),
      { who: 'meier', if: 'stammtisch:dabei', de: p(n, 'Bis Donnerstag!', 'Wir sehen uns am Donnerstag!', 'Und am Donnerstag sehen wir uns am Stammtisch!'), pt: 'A gente se vê na quinta!' },
    ],
    choices: [
      { de: p(n, 'Äpfel, bitte.', 'Zwei Äpfel, bitte.', 'Haben Sie auch Äpfel?'), pt: 'Maçãs, por favor.', ok: false,
        reply: [{ who: 'meier', de: p(n, 'Die hat Frau Yilmaz!', 'Äpfel hat Frau Yilmaz, nebenan!', 'Äpfel? Die hat Frau Yilmaz, gleich nebenan.'), pt: 'Maçãs são com a Frau Yilmaz, ao lado!' }] },
      { de: p(n, 'Ein Stück Bergkäse, bitte.', 'Ein Stück Bergkäse, bitte.', 'Ich hätte gern ein Stück Bergkäse.'), pt: 'Um pedaço de queijo da montanha, por favor.', ok: true, cost: 300,
        producoes: ['Bergkäse, bitte.', 'Ich möchte Bergkäse.', 'Ein Stück Bergkäse vom Markt, bitte.'], effect: 'fechar', reward: { item: 'bergkaese' },
        reply: [{ who: 'meier', de: p(n, 'Bitte schön! Sehr gut!', 'Bitte schön! Der ist heute besonders gut.', 'Bitte schön! Der ist heute besonders kräftig.'), pt: 'Aqui está! Hoje está especialmente bom.' }] },
      { de: 'Heute ohne Hilfe!', pt: 'Hoje sem ajuda!', if: '!rev:schneien', ok: true, next: 'meier_ohne', producoes: ['Ohne Hilfe, bitte.', 'Heute ohne Hilfe, bitte.'] },
      { de: p(n, 'Nur probieren, danke.', 'Ich probiere nur, danke.', 'Ich möchte nur probieren, danke.'), pt: 'Só provar, obrigado.', ok: true, producoes: ['Nur probieren.'], effect: 'fechar',
        reply: [{ who: 'meier', de: p(n, 'Gern! Bis morgen!', 'Gern! Bis morgen!', 'Aber gern! Bis morgen!'), pt: 'Claro! Até amanhã!' }] },
    ],
  },
  meier_ohne: {
    curriculo: ['de.can.falar-do-tempo-e-clima', 'de.can.meses-e-estacoes', 'de.gram.verbo-werden', 'de.can.falar-de-aprendizagem-e-duvidas'],
    semGlosa: true,
    lines: [
      { who: 'meier', de: p(n, 'Gut, ohne Hilfe!', 'Sehr gut, heute ohne Hilfe!', 'Sehr gut, heute ohne Hilfe!'), pt: 'Muito bem, hoje sem ajuda!' },
      { who: 'meier', de: p(n, 'Im Winter ist es kalt. Was passiert draußen?', 'Im Winter ist es kalt am Schauinsland. Was macht das Wetter dann?', 'Im Winter ist es auf dem Schauinsland sehr kalt und alles wird weiß. Was passiert dann?'), pt: 'No inverno faz muito frio no Schauinsland. O que acontece então?' },
    ],
    choices: [
      { de: 'Es ist sehr warm.', pt: 'Está muito quente.', ok: false,
        reply: [{ who: 'meier', de: p(n, 'Warm? Nein! Im Winter ist es kalt!', 'Warm im Winter? Nein! Es ist ganz kalt und weiß!', 'Warm im Winter? Nein, nein! Da ist es sehr kalt und alles wird weiß!'), pt: 'Quente no inverno? Não! Faz muito frio!' }] },
      { de: 'Es …!', pt: 'Está …!', ok: true,
        producoes: ['Es schneit!', 'Es schneit.', 'Im Winter schneit es.', 'Heute schneit es.', 'Es hat geschneit.', 'Es hat geschneit!'],
        set: ['meier:ohne'], effect: 'fechar',
        reply: [{ who: 'meier', de: p(n, 'Richtig, es schneit! Bis morgen!', 'Richtig, es schneit! Sehr gut, bis morgen!', 'Genau, es schneit! Am Schauinsland hat es gestern schon geschneit. Bis morgen!'), pt: 'Isso, está nevando! Até amanhã!' }] },
      { de: 'Ich weiß es nicht mehr.', pt: 'Não lembro mais.', ok: true, effect: 'fechar',
        reply: [{ who: 'meier', de: p(n, 'Kein Problem: es schneit! Bis morgen!', 'Kein Problem: im Winter schneit es! Bis morgen!', 'Kein Problem: im Winter schneit es dort oft! Bis morgen!'), pt: 'Sem problema: no inverno neva! Até amanhã!' }] },
    ],
  },
  hoffmann_dia: {
    curriculo: ['de.can.fazer-compras-de-alimentos', 'de.can.comprar-e-escolher-itens', 'de.can.falar-da-familia', 'de.gram.adjetivo-apos-artigo-definido'],
    lines: [
      { who: 'hoffmann', de: p(n, 'Hallo! Eine kleine Brezel?', 'Hallo! Eine kleine Brezel für einen Euro?', 'Hallo! Wie wäre es mit einer kleinen Brezel für einen Euro?'), pt: 'Oi! Um pretzel pequeno por um euro?' },
      { who: 'hoffmann', if: 'pao:aufgeklaert', de: p(n, 'Die kleine Brezel ist jetzt berühmt!', 'Seit der Geschichte will jeder die kleine Brezel!', 'Seit der Geschichte mit dem Gerücht will jeder meine kleine Brezel!'), pt: 'Desde a história do boato, todo mundo quer o pretzel pequeno!' },
      { who: 'hoffmann', if: 'periodo:manha', de: p(n, 'Mia ist in der Schule.', 'Mia ist jetzt in der Schule.', 'Mia ist jetzt in der Schule, um eins hole ich sie ab.'), pt: 'A Mia está na escola agora.' },
    ],
    choices: [
      { de: p(n, 'Eine große Brezel, bitte.', 'Eine große Brezel, bitte.', 'Haben Sie auch große Brezeln?'), pt: 'Um pretzel grande, por favor.', ok: false,
        reply: [{ who: 'hoffmann', de: p(n, 'Groß? Bei Frau Hug!', 'Große Brezeln hat Frau Hug!', 'Große Brezeln macht Frau Hug, ich mache nur die kleinen.'), pt: 'Os grandes são da Frau Hug!' }] },
      { de: p(n, 'Ja, eine kleine, bitte.', 'Ja, eine kleine Brezel, bitte.', 'Gern, eine kleine Brezel, bitte.'), pt: 'Sim, um pequeno, por favor.', ok: true, cost: 100,
        producoes: ['Eine kleine Brezel, bitte.'], effect: 'fechar', reward: { item: 'brezel' },
        reply: [{ who: 'hoffmann', de: p(n, 'Bitte! Bis morgen!', 'Bitte schön! Bis morgen!', 'Bitte schön, ganz frisch! Bis morgen!'), pt: 'Aqui está! Até amanhã!' }] },
      { de: 'Heute ohne Hilfe!', pt: 'Hoje sem ajuda!', if: '!rev:doktor', ok: true, next: 'hoffmann_ohne', producoes: ['Ohne Hilfe, bitte.', 'Heute ohne Hilfe, bitte.'] },
      { de: p(n, 'Nein, danke.', 'Heute nicht, danke.', 'Heute nicht, aber danke!'), pt: 'Hoje não, obrigado.', ok: true, producoes: ['Nein, danke.'], effect: 'fechar',
        reply: [{ who: 'hoffmann', de: 'Okay! Bis morgen!', pt: 'Tá! Até amanhã!' }] },
    ],
  },
  hoffmann_ohne: {
    curriculo: ['de.gram.perguntas-w', 'de.can.localizar-com-dativo', 'de.can.falar-de-aprendizagem-e-duvidas'],
    semGlosa: true,
    lines: [
      { who: 'hoffmann', de: p(n, 'Gut, ohne Hilfe!', 'Sehr gut, heute ohne Hilfe!', 'Sehr gut, heute ohne Hilfe!'), pt: 'Muito bem, hoje sem ajuda!' },
      { who: 'hoffmann', de: p(n, 'Wer hat die Brezel am Münster gemessen?', 'Wer hat die Brezel von Frau Hug am Münster gemessen?', 'Sie wissen ja noch: Wer hat damals die Brezel am Münster gemessen?'), pt: 'Quem mediu o pretzel da Frau Hug no Münster?' },
    ],
    choices: [
      { de: 'Die kleine Mia.', pt: 'A pequena Mia.', ok: false,
        reply: [{ who: 'hoffmann', de: p(n, 'Mia? Nein! Ein Mann vom Archiv!', 'Mia? Nein! Der Mann aus dem Archiv!', 'Mia doch nicht! Ich meine den Mann aus dem Archiv, beim Münster.'), pt: 'A Mia? Não! O homem do arquivo!' }] },
      { de: 'Der …!', pt: 'O …!', ok: true,
        producoes: ['Der Doktor!', 'Der Doktor.', 'Der Doktor hat sie gemessen.', 'Der Doktor hat gemessen.', 'Doktor Lenz.', 'Der Doktor aus dem Archiv.'],
        set: ['hoffmann:ohne'], effect: 'fechar',
        reply: [{ who: 'hoffmann', de: p(n, 'Richtig, der Doktor! Bis morgen!', 'Richtig, der Doktor! Und jetzt mögen alle meine Brezel!', 'Genau, der Doktor! Und seitdem wollen alle meine kleine Brezel. Bis morgen!'), pt: 'Isso, o doutor! Até amanhã!' }] },
      { de: 'Ich weiß es nicht mehr.', pt: 'Não lembro mais.', ok: true, effect: 'fechar',
        reply: [{ who: 'hoffmann', de: p(n, 'Kein Problem: der Doktor! Bis morgen!', 'Kein Problem: es war der Doktor! Bis morgen!', 'Kein Problem: es war der Doktor aus dem Archiv! Bis morgen!'), pt: 'Sem problema: foi o doutor! Até amanhã!' }] },
    ],
  },
  vogt_kaese: {
    curriculo: ['de.can.perguntar-como-esta', 'de.gram.pronomes-pessoais-dativo', 'de.gram.pronomes-acusativo-e-fuer', 'de.gram.dativo-com-mit-e-lugar'],
    lines: [
      { who: 'vogt', de: p(n, 'Guten Tag! Wie geht es Ihnen?', 'Guten Tag! Wie geht es Ihnen heute?', 'Guten Tag! Schön, Sie zu sehen. Wie geht es Ihnen?'), pt: 'Boa tarde! Como vai?' },
    ],
    choices: [
      { de: p(n, 'Ich habe Brot für Sie.', 'Ich habe ein Brot für Sie.', 'Ich habe Ihnen ein Brot mitgebracht.'), pt: 'Trouxe um pão para o senhor.', ok: false,
        reply: [{ who: 'vogt', de: p(n, 'Brot? Ich habe Brot!', 'Brot habe ich zu Hause, danke!', 'Brot? Danke, aber das habe ich zu Hause.'), pt: 'Pão eu tenho em casa, obrigado!' }] },
      { de: p(n, 'Ich habe Bergkäse für Sie.', 'Ich habe Bergkäse für Sie.', 'Ich habe Ihnen Bergkäse vom Markt mitgebracht.'), pt: 'Trouxe queijo da montanha para o senhor.', if: 'tem:bergkaese', entrega: 'bergkaese', ok: true,
        producoes: ['Bergkäse für Sie!', 'Hier ist Bergkäse für Sie.', 'Hier ist Bergkäse vom Markt für Sie.'], set: ['vogt:kaese'], effect: 'fechar', reward: { friend: 'Herr Vogt', xp: 10 }, rewardOnce: 'vogt:kaese:xp',
        reply: [{ who: 'vogt', de: p(n, 'Bergkäse! Sie wissen das noch!', 'Bergkäse! Sie wissen das noch!', 'Bergkäse vom Markt! Sie wissen noch, dass ich den so liebe.'), pt: 'Queijo da montanha! Você lembrou que eu adoro!' }] },
      { de: p(n, 'Gut, danke!', 'Gut, danke! Bis bald!', 'Sehr gut, danke! Bis bald!'), pt: 'Bem, obrigado! Até logo!', ok: true, producoes: ['Gut, danke.'], effect: 'fechar',
        reply: [{ who: 'vogt', de: 'Bis bald!', pt: 'Até logo!' }] },
    ],
  },
})

const rank = (c: { ok: boolean; info?: boolean }) => (!c.ok ? 0 : c.info ? 1 : 2)
const ordenar = (d: Dialog): Dialog => Object.fromEntries(Object.entries(d).map(([id, x]) => [id, { ...x, choices: [...x.choices].sort((a, b) => rank(a) - rank(b)) }]))

export const CAPITULO8: Record<Level, Dialog> = { A1: ordenar(capitulo('A1')), A2: ordenar(capitulo('A2')), B1: ordenar(capitulo('B1')) }
