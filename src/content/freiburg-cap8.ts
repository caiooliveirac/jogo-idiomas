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
    lines: [
      { who: 'yilmaz', de: p(n, 'Guten Morgen!', 'Guten Morgen! Schön, Sie zu sehen.', 'Guten Morgen! Schön, dass Sie wieder auf dem Markt sind.'), pt: 'Bom dia! Que bom te ver na feira.' },
      { who: 'yilmaz', if: DIA_MACA, de: p(n, 'Heute sind die Äpfel super!', 'Heute sind die Äpfel besonders gut!', 'Heute sind die Äpfel besonders gut, ganz frisch aus der Region.'), pt: 'Hoje as maçãs estão especialmente boas!' },
      ...DIA_PERA.map(d => ({ who: 'yilmaz', if: d, de: p(n, 'Heute sind die Birnen super!', 'Heute sind die Birnen besonders süß!', 'Heute sind die Birnen besonders süß, probieren Sie mal!'), pt: 'Hoje as peras estão especialmente doces!' })),
    ],
    choices: [
      { de: p(n, 'Käse, bitte.', 'Ein Stück Käse, bitte.', 'Ich hätte gern ein Stück Käse.'), pt: 'Um pedaço de queijo, por favor.', ok: false,
        reply: [{ who: 'yilmaz', de: p(n, 'Käse? Herr Meier, nebenan!', 'Käse hat Herr Meier, nebenan!', 'Käse? Den hat doch Herr Meier, gleich nebenan!'), pt: 'Queijo é com o Herr Meier, ao lado!' }] },
      { de: p(n, 'Zwei Äpfel, bitte.', 'Ich nehme zwei Äpfel.', 'Ich hätte gern zwei Äpfel.'), pt: 'Duas maçãs, por favor.', if: DIA_MACA, ok: true, cost: 120,
        producoes: ['Zwei Äpfel, bitte.', 'Ich möchte zwei Äpfel.'], effect: 'fechar', reward: { item: 'apfel' },
        reply: [{ who: 'yilmaz', de: p(n, 'Bitte schön! Bis morgen!', 'Bitte schön! Bis morgen auf dem Markt!', 'Bitte schön! Bis morgen auf dem Markt!'), pt: 'Aqui está! Até amanhã na feira!' }] },
      ...DIA_PERA.map(d => ({ de: p(n, 'Zwei Birnen, bitte.', 'Ich nehme zwei Birnen.', 'Ich hätte gern zwei Birnen.'), pt: 'Duas peras, por favor.', if: d, ok: true, cost: 140,
        producoes: ['Zwei Birnen, bitte.', 'Ich möchte zwei Birnen.'], effect: 'fechar' as const, reward: { item: 'birne' },
        reply: [{ who: 'yilmaz', de: p(n, 'Bitte schön! Bis morgen!', 'Bitte schön! Bis morgen auf dem Markt!', 'Bitte schön! Bis morgen auf dem Markt!'), pt: 'Aqui está! Até amanhã na feira!' }] })),
      { de: p(n, 'Heute nicht, danke.', 'Heute nicht, danke.', 'Heute leider nicht, danke.'), pt: 'Hoje não, obrigado.', ok: true, producoes: ['Nein, danke.'], effect: 'fechar',
        reply: [{ who: 'yilmaz', de: 'Kein Problem. Bis morgen!', pt: 'Sem problema. Até amanhã!' }] },
    ],
  },
  meier_dia: {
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
        producoes: ['Bergkäse, bitte.', 'Ich möchte Bergkäse.'], effect: 'fechar', reward: { item: 'bergkaese' },
        reply: [{ who: 'meier', de: p(n, 'Bitte schön! Sehr gut!', 'Bitte schön! Der ist heute besonders gut.', 'Bitte schön! Der ist heute besonders kräftig.'), pt: 'Aqui está! Hoje está especialmente bom.' }] },
      { de: p(n, 'Nur probieren, danke.', 'Ich probiere nur, danke.', 'Ich möchte nur probieren, danke.'), pt: 'Só provar, obrigado.', ok: true, producoes: ['Nur probieren.'], effect: 'fechar',
        reply: [{ who: 'meier', de: p(n, 'Gern! Bis morgen!', 'Gern! Bis morgen!', 'Aber gern! Bis morgen!'), pt: 'Claro! Até amanhã!' }] },
    ],
  },
  hoffmann_dia: {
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
      { de: p(n, 'Nein, danke.', 'Heute nicht, danke.', 'Heute nicht, aber danke!'), pt: 'Hoje não, obrigado.', ok: true, producoes: ['Nein, danke.'], effect: 'fechar',
        reply: [{ who: 'hoffmann', de: 'Okay! Bis morgen!', pt: 'Tá! Até amanhã!' }] },
    ],
  },
  vogt_kaese: {
    lines: [
      { who: 'vogt', de: p(n, 'Guten Tag! Wie geht es Ihnen?', 'Guten Tag! Wie geht es Ihnen heute?', 'Guten Tag! Schön, Sie zu sehen. Wie geht es Ihnen?'), pt: 'Boa tarde! Como vai?' },
    ],
    choices: [
      { de: p(n, 'Ich habe Brot für Sie.', 'Ich habe ein Brot für Sie.', 'Ich habe Ihnen ein Brot mitgebracht.'), pt: 'Trouxe um pão para o senhor.', ok: false,
        reply: [{ who: 'vogt', de: p(n, 'Brot? Ich habe Brot!', 'Brot habe ich zu Hause, danke!', 'Brot? Danke, aber das habe ich zu Hause.'), pt: 'Pão eu tenho em casa, obrigado!' }] },
      { de: p(n, 'Ich habe Bergkäse für Sie.', 'Ich habe Bergkäse für Sie.', 'Ich habe Ihnen Bergkäse vom Markt mitgebracht.'), pt: 'Trouxe queijo da montanha para o senhor.', if: 'tem:bergkaese', entrega: 'bergkaese', ok: true,
        producoes: ['Bergkäse für Sie!', 'Hier ist Bergkäse für Sie.'], set: ['vogt:kaese'], effect: 'fechar', reward: { friend: 'Herr Vogt', xp: 10 }, rewardOnce: 'vogt:kaese:xp',
        reply: [{ who: 'vogt', de: p(n, 'Bergkäse! Sie wissen das noch!', 'Bergkäse! Sie wissen das noch!', 'Bergkäse vom Markt! Sie wissen noch, dass ich den so liebe.'), pt: 'Queijo da montanha! Você lembrou que eu adoro!' }] },
      { de: p(n, 'Gut, danke!', 'Gut, danke! Bis bald!', 'Sehr gut, danke! Bis bald!'), pt: 'Bem, obrigado! Até logo!', ok: true, producoes: ['Gut, danke.'], effect: 'fechar',
        reply: [{ who: 'vogt', de: 'Bis bald!', pt: 'Até logo!' }] },
    ],
  },
})

const rank = (c: { ok: boolean; info?: boolean }) => (!c.ok ? 0 : c.info ? 1 : 2)
const ordenar = (d: Dialog): Dialog => Object.fromEntries(Object.entries(d).map(([id, x]) => [id, { ...x, choices: [...x.choices].sort((a, b) => rank(a) - rank(b)) }]))

export const CAPITULO8: Record<Level, Dialog> = { A1: ordenar(capitulo('A1')), A2: ordenar(capitulo('A2')), B1: ordenar(capitulo('B1')) }
