// Capítulo 5 do enredo (vault roteiro/enredo-freiburg.md): a carta do Joris leva a Strasbourg.
// Henri, bouquiniste perto do balcão das encomendas, é o primeiro mestre do outro lado do Reno;
// no sábado o Joris, que também aprende francês, mostra o telhado em que trabalha (espelho do herói).
// Só dados (T-06), em francês. Palavras que voltam (régua): bonjour, merci, Joris, la lettre, la cathédrale.
import type { Dialog, Level } from '../core/types.ts'

const henri = { city: 'strasbourg', npc: 'Henri', story: 'Carimbo do bouquiniste Henri: a carta do Joris chegou do outro lado do Reno.' }

const A1: Dialog = {
  joris_str: {
    curriculo: ['fr.can.opiniao', 'fr.can.falar-do-trabalho'],
    lines: [
      { who: 'joris', de: 'Ah, te voilà! Oui, oui!', pt: 'Ah, aí está você! Sim, sim!' },
      { who: 'joris', de: 'Je parle un peu français.', pt: 'Falo um pouco de francês.' },
      { who: 'joris', de: 'Regarde! Mon travail est sur ce toit.', pt: 'Olha! Meu trabalho está naquele telhado.' },
      { who: 'joris', if: 'rev:cahier', de: 'Tu as ton cahier?', pt: 'Você está com seu caderno?' },
    ],
    choices: [
      { de: 'Tu es à Fribourg?', pt: 'Você está em Freiburg?', ok: false, reply: [{ who: 'joris', de: 'Non! Je suis à Strasbourg, maintenant!', pt: 'Não! Agora estou em Estrasburgo!' }] },
      { de: 'C’est très beau, Joris!', pt: 'Está muito bonito, Joris!', ok: true, producoes: ['Bravo, Joris!', 'C’est beau!'], set: ['joris:strasbourg', 'pista:colmar'], effect: 'fechar',
        reward: { xp: 15, friend: 'Joris' }, rewardOnce: 'joris:strasbourg:xp',
        reply: [{ who: 'joris', de: 'Merci! Après, je vais à Colmar.', pt: 'Obrigado! Depois, vou para Colmar.' }] },
    ],
  },
  henri_oi: {
    curriculo: ['fr.can.cumprimentar', 'fr.can.levar-mensagem'],
    lines: [
      { who: 'henri', de: 'Bonjour! Je suis Henri. Je vends des livres.', pt: 'Bom dia! Sou o Henri. Vendo livros.' },
      { who: 'henri', de: 'Tu viens de Fribourg? Joris parle de toi!', pt: 'Você vem de Freiburg? O Joris fala de você!', if: 'pista:strassburg' },
    ],
    choices: [
      { de: 'Un croissant, s’il vous plaît.', pt: 'Um croissant, por favor.', ok: false, reply: [{ who: 'henri', de: 'Un croissant? Chez Madame Roux! Ici, des livres.', pt: 'Um croissant? Na Madame Roux! Aqui, livros.' }] },
      { de: 'Vous vendez quoi?', pt: 'O senhor vende o quê?', ok: true, info: true, reply: [{ who: 'henri', de: 'Des vieux livres et des cartes.', pt: 'Livros velhos e mapas.' }] },
      { de: 'J’ai une lettre de Joris.', pt: 'Tenho uma carta do Joris.', if: 'pista:strassburg', ok: true, producoes: ['Voilà une lettre de Joris.', 'C’est pour vous, de Joris.'],
        set: ['henri:lettre', 'pista:henri'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-henri', provenance: henri, friend: 'Henri', xp: 20 }, rewardOnce: 'henri:stempel',
        reply: [
          { who: 'henri', de: 'Merci! Bienvenue à Strasbourg!', pt: 'Obrigado! Bem-vindo a Estrasburgo!' },
          { who: 'henri', de: 'Voilà un tampon pour ton cahier.', pt: 'Aqui, um carimbo para o seu caderno.' },
        ] },
      { de: 'Au revoir!', pt: 'Até logo!', ok: true, producoes: ['Merci, au revoir!'], effect: 'fechar', reply: [{ who: 'henri', de: 'Au revoir! À bientôt!', pt: 'Até logo! Até breve!' }] },
    ],
  },
  henri_c2: {
    curriculo: ['fr.can.marcar-encontro', 'fr.can.localizar'],
    lines: [
      { who: 'henri', if: 'elo:fr:bronze', de: 'Ton français est bien!', pt: 'Seu francês está bom!' },
      { who: 'henri', if: 'rev:lettre', de: 'Merci pour la lettre!', pt: 'Obrigado pela carta!' },
      { who: 'henri', de: 'Ah, te voilà! Joris a un message.', pt: 'Ah, aí está você! O Joris tem um recado.' },
      { who: 'henri', de: 'Il travaille sur un toit, près de la cathédrale.', pt: 'Ele trabalha num telhado, perto da catedral.' },
    ],
    choices: [
      { de: 'Joris est à Fribourg?', pt: 'O Joris está em Freiburg?', ok: false, reply: [{ who: 'henri', de: 'Non, il est ici, à Strasbourg!', pt: 'Não, ele está aqui, em Estrasburgo!' }] },
      { de: 'Quand est-ce que je vois Joris?', pt: 'Quando eu vejo o Joris?', ok: true, producoes: ['Où est Joris?', 'Je veux voir Joris.'], set: ['henri:rdv'], effect: 'fechar',
        reward: { xp: 10 }, rewardOnce: 'henri:rdv:xp',
        reply: [{ who: 'henri', de: 'Samedi, devant la cathédrale.', pt: 'No sábado, em frente à catedral.' }, { who: 'henri', de: 'Il veut te montrer quelque chose.', pt: 'Ele quer te mostrar uma coisa.' }] },
    ],
  },
}

const A2: Dialog = {
  joris_str: {
    curriculo: ['fr.can.opiniao', 'fr.can.falar-do-trabalho'],
    lines: [
      { who: 'joris', de: 'Ah, te voilà! Oui! Moi aussi, j’apprends le français.', pt: 'Ah, aí está você! Sim! Eu também estou aprendendo francês.' },
      { who: 'joris', de: 'Regarde ce toit, à côté de la cathédrale: c’est mon travail!', pt: 'Olha aquele telhado, ao lado da catedral: é o meu trabalho!' },
      { who: 'joris', if: 'rev:cahier', de: 'Tu as ton cahier de voyage? Je veux voir!', pt: 'Está com seu caderno de viagem? Me mostra!' },
    ],
    choices: [
      { de: 'Tu es encore à Fribourg?', pt: 'Você ainda está em Freiburg?', ok: false, reply: [{ who: 'joris', de: 'Non, non! Maintenant, je suis à Strasbourg.', pt: 'Não, não! Agora estou em Estrasburgo.' }] },
      { de: 'C’est très beau, Joris!', pt: 'Está muito bonito, Joris!', ok: true, producoes: ['Bravo, Joris!', 'Ton toit est très beau.'], set: ['joris:strasbourg', 'pista:colmar'], effect: 'fechar',
        reward: { xp: 15, friend: 'Joris' }, rewardOnce: 'joris:strasbourg:xp',
        reply: [{ who: 'joris', de: 'Merci! La semaine prochaine, je vais à Colmar.', pt: 'Obrigado! Semana que vem vou para Colmar.' }] },
    ],
  },
  henri_oi: {
    curriculo: ['fr.can.cumprimentar', 'fr.can.levar-mensagem'],
    lines: [
      { who: 'henri', de: 'Bonjour! Je suis Henri, je vends des livres anciens.', pt: 'Bom dia! Sou o Henri, vendo livros antigos.' },
      { who: 'henri', de: 'Tu viens de Fribourg? Joris m’a beaucoup parlé de toi!', pt: 'Você vem de Freiburg? O Joris me falou muito de você!', if: 'pista:strassburg' },
    ],
    choices: [
      { de: 'Je voudrais un croissant, s’il vous plaît.', pt: 'Eu queria um croissant, por favor.', ok: false, reply: [{ who: 'henri', de: 'Un croissant? Il faut aller chez Madame Roux! Ici, il y a des livres.', pt: 'Um croissant? Tem que ir à Madame Roux! Aqui tem livros.' }] },
      { de: 'Qu’est-ce que vous vendez?', pt: 'O que o senhor vende?', ok: true, info: true, reply: [{ who: 'henri', de: 'Des vieux livres, des cartes et des gravures.', pt: 'Livros velhos, mapas e gravuras.' }] },
      { de: 'J’ai une lettre de Joris pour vous.', pt: 'Tenho uma carta do Joris para o senhor.', if: 'pista:strassburg', ok: true, producoes: ['Voilà une lettre de Joris.', 'Joris m’a donné une lettre pour vous.'],
        set: ['henri:lettre', 'pista:henri'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-henri', provenance: henri, friend: 'Henri', xp: 20 }, rewardOnce: 'henri:stempel',
        reply: [
          { who: 'henri', de: 'Merci beaucoup! Bienvenue à Strasbourg!', pt: 'Muito obrigado! Bem-vindo a Estrasburgo!' },
          { who: 'henri', de: 'Voilà un tampon pour ton cahier de voyage.', pt: 'Aqui, um carimbo para o seu caderno de viagem.' },
        ] },
      { de: 'Merci, au revoir!', pt: 'Obrigado, até logo!', ok: true, producoes: ['Au revoir!'], effect: 'fechar', reply: [{ who: 'henri', de: 'Au revoir! À bientôt!', pt: 'Até logo! Até breve!' }] },
    ],
  },
  henri_c2: {
    curriculo: ['fr.can.marcar-encontro', 'fr.can.localizar'],
    lines: [
      { who: 'henri', if: 'elo:fr:bronze', de: 'Ton français est de mieux en mieux!', pt: 'Seu francês está cada vez melhor!' },
      { who: 'henri', if: 'rev:lettre', de: 'Merci encore pour la lettre de Joris!', pt: 'Obrigado de novo pela carta do Joris!' },
      { who: 'henri', de: 'Ah, te voilà! Joris a laissé un message pour toi.', pt: 'Ah, aí está você! O Joris deixou um recado para você.' },
      { who: 'henri', de: 'Il travaille sur un toit, près de la cathédrale.', pt: 'Ele trabalha num telhado, perto da catedral.' },
    ],
    choices: [
      { de: 'Joris est resté à Fribourg?', pt: 'O Joris ficou em Freiburg?', ok: false, reply: [{ who: 'henri', de: 'Non, il est ici, à Strasbourg, depuis lundi!', pt: 'Não, ele está aqui, em Estrasburgo, desde segunda!' }] },
      { de: 'Quand est-ce que je peux voir Joris?', pt: 'Quando posso ver o Joris?', ok: true, producoes: ['Où est Joris?', 'Je voudrais voir Joris.'], set: ['henri:rdv'], effect: 'fechar',
        reward: { xp: 10 }, rewardOnce: 'henri:rdv:xp',
        reply: [{ who: 'henri', de: 'Samedi matin, devant la cathédrale.', pt: 'No sábado de manhã, em frente à catedral.' }, { who: 'henri', de: 'Il veut te montrer quelque chose.', pt: 'Ele quer te mostrar uma coisa.' }] },
    ],
  },
}

const B1: Dialog = {
  joris_str: {
    curriculo: ['fr.can.opiniao', 'fr.can.falar-do-trabalho'],
    lines: [
      { who: 'joris', de: 'Ah, te voilà! Oui! Tu vois, moi aussi, j’apprends le français, mot par mot.', pt: 'Ah, aí está você! Sim! Viu, eu também estou aprendendo francês, palavra por palavra.' },
      { who: 'joris', de: 'Regarde le toit de cette vieille maison, juste à côté de la cathédrale: c’est mon travail de la semaine!', pt: 'Olha o telhado daquela casa antiga, bem ao lado da catedral: é o meu trabalho da semana!' },
      { who: 'joris', if: 'rev:cahier', de: 'Tu as toujours ton cahier de voyage? Je veux voir ton tampon!', pt: 'Ainda está com seu caderno de viagem? Me mostra os carimbos!' },
    ],
    choices: [
      { de: 'Je croyais que tu travaillais encore à Fribourg.', pt: 'Eu achava que você ainda trabalhava em Freiburg.', ok: false, reply: [{ who: 'joris', de: 'Non, non! Sur la route, on ne reste jamais longtemps. Maintenant, c’est Strasbourg.', pt: 'Não, não! Na estrada nunca se fica muito tempo. Agora é Estrasburgo.' }] },
      { de: 'C’est vraiment beau, Joris! Bravo!', pt: 'Está bonito de verdade, Joris! Parabéns!', ok: true, producoes: ['Bravo, Joris!', 'Ton toit est magnifique.'], set: ['joris:strasbourg', 'pista:colmar'], effect: 'fechar',
        reward: { xp: 15, friend: 'Joris' }, rewardOnce: 'joris:strasbourg:xp',
        reply: [{ who: 'joris', de: 'Merci! La semaine prochaine, je pars pour Colmar. Tu veux venir?', pt: 'Obrigado! Semana que vem parto para Colmar. Quer vir?' }] },
    ],
  },
  henri_oi: {
    curriculo: ['fr.can.cumprimentar', 'fr.can.levar-mensagem'],
    lines: [
      { who: 'henri', de: 'Bonjour! Je suis Henri. Je vends des livres anciens au bord de l’Ill.', pt: 'Bom dia! Sou o Henri, alfarrabista. Vendo livros antigos à beira do Ill.' },
      { who: 'henri', de: 'Tu viens de Fribourg, n’est-ce pas? Joris m’a beaucoup parlé de toi dans sa lettre.', pt: 'Você vem de Freiburg, não é? O Joris me falou muito de você na carta.', if: 'pista:strassburg' },
    ],
    choices: [
      { de: 'Je voudrais un croissant et un café, s’il vous plaît.', pt: 'Eu queria um croissant e um café, por favor.', ok: false, reply: [{ who: 'henri', de: 'Pour un croissant, il faut aller chez Madame Roux. Ici, on ne vend que des livres.', pt: 'Para um croissant, tem que ir à Madame Roux. Aqui só vendemos livros.' }] },
      { de: 'Qu’est-ce que vous vendez exactement?', pt: 'O que o senhor vende exatamente?', ok: true, info: true, reply: [{ who: 'henri', de: 'Des vieux livres, des cartes anciennes et quelques gravures de la cathédrale.', pt: 'Livros velhos, mapas antigos e algumas gravuras da catedral.' }] },
      { de: 'Joris m’a donné une lettre pour vous.', pt: 'O Joris me deu uma carta para o senhor.', if: 'pista:strassburg', ok: true, producoes: ['Voilà une lettre de Joris.', 'J’ai une lettre de Joris pour vous.'],
        set: ['henri:lettre', 'pista:henri'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-henri', provenance: henri, friend: 'Henri', xp: 20 }, rewardOnce: 'henri:stempel',
        reply: [
          { who: 'henri', de: 'Merci beaucoup! Bienvenue à Strasbourg, de l’autre côté du Rhin!', pt: 'Muito obrigado! Bem-vindo a Estrasburgo, do outro lado do Reno!' },
          { who: 'henri', de: 'Voilà ton cahier de voyage, avec mon tampon.', pt: 'Aqui está seu caderno de viagem, com o meu carimbo.' },
        ] },
      { de: 'Merci pour les informations, au revoir!', pt: 'Obrigado pelas informações, até logo!', ok: true, producoes: ['Au revoir!'], effect: 'fechar', reply: [{ who: 'henri', de: 'Au revoir, et à bientôt, j’espère!', pt: 'Até logo, e até breve, espero!' }] },
    ],
  },
  henri_c2: {
    curriculo: ['fr.can.marcar-encontro', 'fr.can.localizar'],
    lines: [
      { who: 'henri', if: 'elo:fr:bronze', de: 'Ton français est de mieux en mieux, bravo!', pt: 'Seu francês está cada vez melhor, parabéns!' },
      { who: 'henri', if: 'rev:lettre', de: 'Merci encore pour la lettre de Joris, elle m’a fait très plaisir.', pt: 'Obrigado de novo pela carta do Joris, gostei muito.' },
      { who: 'henri', de: 'Ah, te voilà! Joris est passé ce matin et il a laissé un message pour toi.', pt: 'Ah, aí está você! O Joris passou hoje cedo e deixou um recado para você.' },
      { who: 'henri', de: 'Il travaille sur le toit d’une vieille maison, juste à côté de la cathédrale.', pt: 'Ele trabalha no telhado de uma casa antiga, bem ao lado da catedral.' },
    ],
    choices: [
      { de: 'Je croyais que Joris était resté à Fribourg.', pt: 'Eu achava que o Joris tinha ficado em Freiburg.', ok: false, reply: [{ who: 'henri', de: 'Non, il est arrivé à Strasbourg lundi, avec son grand chapeau noir.', pt: 'Não, ele chegou a Estrasburgo na segunda, com o chapéu preto enorme.' }] },
      { de: 'Quand est-ce que je pourrais le voir?', pt: 'Quando eu poderia vê-lo?', ok: true, producoes: ['Où est-ce que je peux trouver Joris?', 'Je voudrais voir Joris.'], set: ['henri:rdv'], effect: 'fechar',
        reward: { xp: 10 }, rewardOnce: 'henri:rdv:xp',
        reply: [{ who: 'henri', de: 'Samedi matin, devant la cathédrale.', pt: 'No sábado de manhã, em frente à catedral.' }, { who: 'henri', de: 'Il veut te montrer quelque chose, en haut, sur le toit.', pt: 'Ele quer te mostrar uma coisa lá em cima, no telhado.' }] },
    ],
  },
}

const rank = (c: { ok: boolean; info?: boolean }) => (!c.ok ? 0 : c.info ? 1 : 2)
const ordenar = (d: Dialog): Dialog => Object.fromEntries(Object.entries(d).map(([id, n]) => [id, { ...n, choices: [...n.choices].sort((a, b) => rank(a) - rank(b)) }]))

export const HENRI: Record<Level, Dialog> = { A1: ordenar(A1), A2: ordenar(A2), B1: ordenar(B1) }
