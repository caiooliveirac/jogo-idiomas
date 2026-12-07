// Missão "A dedicatória chega a Roux" (vault roteiro/inicio.md, ordem 2; conversas/2026-12-06-roteiro-retencao-freiburg.md).
// O bis do Théo (theo:dedicatoria:*) só era lembrado por ele. Agora quem não estava na cena reage:
//   Roux recebe a dedicatória → decide escrever um bilhete ou fazer surpresa → o Théo reage → a Roux
//   pergunta como foi e carimba (Wanderbuch). Outro destinatário (Lena, viajantes) tem a sua própria conversa.
// Só dados (T-06). Régua de aquisição: a Roux passa a dizer palavras que só o Théo dizia (dédicace, bis,
// valse, musique, calme, joyeuse) e o jogador passa a dizer "dédicace", "bis" e "mot".
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>
const VALSA = 'theo:bis-tocou-valsa'
// par complementar (flag + !flag): o validador de conteúdo exige saída alcançável em qualquer save
const ALEGRE = '!theo:bis-tocou-valsa'

const mot = { city: 'strasbourg', npc: 'Madame Roux', story: 'Bilhete da Madame Roux para o Théo, em resposta à dedicatória do bis à beira do Ill.' }
const tampon = { city: 'strasbourg', npc: 'Madame Roux', story: 'Carimbo da boulangerie Roux: você levou a dedicatória do Théo e trouxe a resposta.' }

function cenas(n: Level): Dialog {
  const fala = (who: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const fr = (t: Txt) => t[n][0]
  const pt = (t: Txt) => t[n][1]
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const roux_dedicace: DialogNode = {
    curriculo: ['fr.can.dedicar'],
    lines: [fala('roux', {
      A1: ['Bonjour ! Vous aimez mes croissants ?', 'Bom dia! Gosta dos meus croissants?'],
      A2: ['Bonjour ! Vous revenez pour mes croissants, non ?', 'Bom dia! Voltou pelos meus croissants, não é?'],
      B1: ['Tiens, bonjour ! Je vous reconnais : vous êtes passé l’autre jour pour un croissant.', 'Ora, bom dia! Estou reconhecendo: você passou outro dia por um croissant.'],
    })],
    choices: [
      {
        de: fr({ A1: ['Un croissant, s’il vous plaît.', ''], A2: ['Un croissant, s’il vous plaît.', ''], B1: ['Je voudrais juste un croissant.', ''] }),
        pt: por('Um croissant, por favor.', 'Um croissant, por favor.', 'Queria só um croissant.'), ok: false,
        reply: [fala('roux', {
          A1: ['Tout de suite ! Et cette carte, là ?', 'Já já! E esse cartão aí?'],
          A2: ['Tout de suite ! Mais cette carte, c’est quoi ?', 'Já já! Mas o que é esse cartão?'],
          B1: ['Tout de suite ! Mais cette carte dans votre main, c’est une dédicace ?', 'Já já! Mas me diga, esse cartão na sua mão é uma dedicatória?'],
        })],
      },
      {
        de: 'Vous connaissez Théo ?', pt: 'A senhora conhece o Théo?', ok: true, info: true,
        reply: [fala('roux', {
          A1: ['Oui ! Il joue de l’accordéon au quai.', 'Sim! Ele toca acordeão no cais.'],
          A2: ['Bien sûr ! Il joue de l’accordéon au quai, juste derrière.', 'Claro! Ele toca acordeão no cais, logo ali atrás.'],
          B1: ['Bien sûr ! Il joue de l’accordéon au quai depuis des années, et j’écoute sa musique d’ici.', 'Claro! Ele toca acordeão no cais há anos, e eu ouço a música dele daqui.'],
        })],
      },
      { de: 'Pour vous, madame !', pt: 'Para a senhora!', ok: true, next: 'roux_dedicace_air' },
      {
        de: fr({ A1: ['J’ai une dédicace pour vous.', ''], A2: ['J’ai une dédicace de Théo pour vous.', ''], B1: ['Théo m’a donné une dédicace pour vous.', ''] }),
        pt: por('Tenho uma dedicatória para a senhora.', 'Tenho uma dedicatória do Théo para a senhora.', 'O Théo me deu uma dedicatória para a senhora.'), ok: true,
        producoes: ['Une dédicace pour vous.', 'C’est une dédicace de Théo.', 'Pour vous, de Théo.', 'Théo a écrit une dédicace pour vous.'],
        next: 'roux_dedicace_air',
      },
    ],
  }

  const errouMusica = (certa: 'valse' | 'danse') => [fala('roux', certa === 'valse' ? {
    A1: ['Joyeuse ? La carte dit : « Valse ».', 'Alegre? O cartão diz: « Valse ».'],
    A2: ['Joyeuse ? Regardez la carte : il a écrit « Valse ».', 'Alegre? Olhe o cartão: ele escreveu « Valse ».'],
    B1: ['Joyeuse ? Regardez bien la carte : Théo a écrit « Valse du Quai de l’Ill ».', 'Alegre? Olhe bem o cartão: o Théo escreveu « Valse du Quai de l’Ill ».'],
  } : {
    A1: ['Calme ? La carte dit : « Danse ».', 'Calma? O cartão diz: « Danse ».'],
    A2: ['Calme ? Regardez la carte : il a écrit « Danse ».', 'Calma? Olhe o cartão: ele escreveu « Danse ».'],
    B1: ['Calme ? Regardez bien la carte : Théo a écrit « Danse des Ponts Couverts ».', 'Calma? Olhe bem o cartão: o Théo escreveu « Danse des Ponts Couverts ».'],
  })]
  const valse: Txt = { A1: ['Une valse calme.', 'Uma valsa calma.'], A2: ['C’était une valse calme.', 'Era uma valsa calma.'], B1: ['Il a joué une valse calme, au bord de l’Ill.', 'Ele tocou uma valsa calma, à beira do Ill.'] }
  const joyeuse: Txt = { A1: ['Une musique joyeuse.', 'Uma música alegre.'], A2: ['C’était une musique joyeuse.', 'Era uma música alegre.'], B1: ['Il a joué une musique joyeuse, au bord de l’Ill.', 'Ele tocou uma música alegre, à beira do Ill.'] }

  const roux_dedicace_air: DialogNode = {
    curriculo: ['fr.can.musica'],
    motifs: [{ id: 'valsa', label: '« Valse du Quai de l’Ill »', if: VALSA }, { id: 'alegre', label: '« Danse des Ponts Couverts »', if: ALEGRE }],
    lines: [
      fala('roux', {
        A1: ['Une dédicace de Théo ? Pour moi ?', 'Uma dedicatória do Théo? Para mim?'],
        A2: ['Une dédicace de Théo, pour moi ? Quelle surprise !', 'Uma dedicatória do Théo, para mim? Que surpresa!'],
        B1: ['Une dédicace de Théo, pour moi ? Ça alors, personne ne m’a jamais dédié un bis !', 'Uma dedicatória do Théo, para mim? Essa não, ninguém nunca me dedicou um bis!'],
      }),
      fala('roux', {
        A1: ['C’était quelle musique ?', 'Qual era a música?'],
        A2: ['Et le bis, c’était quelle musique ?', 'E o bis, qual era a música?'],
        B1: ['Alors, pour ce bis, il a joué quelle musique ?', 'E então, nesse bis, que música ele tocou?'],
      }),
    ],
    choices: [
      { de: fr(joyeuse), pt: pt(joyeuse), ok: false, if: VALSA, reply: errouMusica('valse') },
      { de: fr(valse), pt: pt(valse), ok: false, if: ALEGRE, reply: errouMusica('danse') },
      {
        de: 'Vous aimez la musique ?', pt: 'A senhora gosta de música?', ok: true, info: true,
        reply: [fala('roux', {
          A1: ['Beaucoup ! J’écoute Théo chaque soir.', 'Muito! Ouço o Théo todas as noites.'],
          A2: ['Beaucoup ! J’ouvre la fenêtre et j’écoute Théo chaque soir.', 'Muito! Abro a janela e ouço o Théo todas as noites.'],
          B1: ['Beaucoup ! Le soir, j’ouvre la fenêtre de la boulangerie et j’écoute Théo quand je ferme.', 'Muito! À noite abro a janela da padaria e ouço o Théo quando fecho.'],
        })],
      },
      { de: fr(valse), pt: pt(valse), ok: true, if: VALSA, producoes: ['La valse calme.', 'Une valse.', 'La valse du quai.', 'C’était la valse.'], next: 'roux_dedicace_mot' },
      { de: fr(joyeuse), pt: pt(joyeuse), ok: true, if: ALEGRE, producoes: ['La musique joyeuse.', 'Une danse joyeuse.', 'C’était la musique joyeuse.'], next: 'roux_dedicace_mot' },
    ],
  }

  const roux_dedicace_mot: DialogNode = {
    curriculo: ['fr.can.levar-mensagem', 'fr.can.surpresa'],
    lines: [
      fala('roux', {
        A1: ['J’adore cette valse !', 'Adoro essa valsa!'],
        A2: ['J’adore cette valse, elle est si calme !', 'Adoro essa valsa, é tão calma!'],
        B1: ['J’adore cette valse : quand il la joue, toute la place devient calme.', 'Adoro essa valsa: quando ele toca, a praça inteira fica calma.'],
      }, VALSA),
      fala('roux', {
        A1: ['J’adore cette musique joyeuse !', 'Adoro essa música alegre!'],
        A2: ['J’adore cette musique, elle est si joyeuse !', 'Adoro essa música, é tão alegre!'],
        B1: ['J’adore cette musique joyeuse : quand il la joue, les clients dansent devant ma porte.', 'Adoro essa música alegre: quando ele toca, os fregueses dançam na minha porta.'],
      }, ALEGRE),
      fala('roux', {
        A1: ['J’écris un mot pour Théo ?', 'Escrevo um bilhete para o Théo?'],
        A2: ['Je voudrais dire merci. J’écris un mot pour Théo ?', 'Queria agradecer. Escrevo um bilhete para o Théo?'],
        B1: ['Je voudrais lui dire merci. Si j’écris un petit mot, vous pouvez le porter à Théo ?', 'Queria agradecer a ele. Se eu escrever um bilhetinho, você leva para o Théo?'],
      }),
    ],
    choices: [
      {
        de: 'Où est la gare ?', pt: 'Onde fica a estação?', ok: false,
        reply: [fala('roux', {
          A1: ['La gare ? Non ! Un mot, pour Théo.', 'A estação? Não! Um bilhete, para o Théo.'],
          A2: ['La gare ? Pas encore ! D’abord, un mot pour Théo.', 'A estação? Ainda não! Primeiro, um bilhete para o Théo.'],
          B1: ['La gare ? Vous ne partez pas encore ! D’abord, une question : vous pouvez porter mon mot à Théo ?', 'A estação? Você ainda não vai embora! Primeiro, uma pergunta: pode levar meu bilhete para o Théo?'],
        })],
      },
      {
        de: fr({ A1: ['Oui, je porte le mot.', ''], A2: ['Oui, je porte le mot à Théo.', ''], B1: ['Avec plaisir, je lui porte votre mot.', ''] }),
        pt: por('Sim, eu levo o bilhete.', 'Sim, levo o bilhete para o Théo.', 'Com prazer, levo o seu bilhete para ele.'), ok: true,
        producoes: ['Oui, je le porte.', 'Oui, avec plaisir.', 'Je porte le mot à Théo.', 'Oui, écrivez un mot.'],
        set: ['theo:roux:mot'], effect: 'fechar', reward: { xp: 15, friend: 'Madame Roux', item: 'mot-roux', provenance: mot }, rewardOnce: 'theo:roux:mot:xp',
        reply: [fala('roux', {
          A1: ['Merci ! Voilà le mot. À bientôt !', 'Obrigada! Aqui está o bilhete. Até logo!'],
          A2: ['Merci ! Voilà mon mot pour Théo. Revenez me voir !', 'Obrigada! Aqui está meu bilhete para o Théo. Volte para me ver!'],
          B1: ['Merci beaucoup ! Voilà mon mot. Revenez me dire ce que Théo a répondu !', 'Muito obrigada! Aqui está meu bilhete. Volte para me contar o que o Théo respondeu!'],
        })],
      },
      {
        de: fr({ A1: ['Non, faites-lui une surprise !', ''], A2: ['Non, faites-lui une surprise ce soir !', ''], B1: ['Et si vous lui faisiez une surprise, ce soir, au quai ?', ''] }),
        pt: por('Não, faça uma surpresa para ele!', 'Não, faça uma surpresa para ele hoje à noite!', 'E se a senhora fizesse uma surpresa para ele, hoje à noite, no cais?'), ok: true,
        producoes: ['On lui fait une surprise ?', 'Une surprise pour Théo !', 'Faites-lui une surprise.', 'Allez au quai, c’est une surprise.'],
        set: ['theo:roux:surprise'], effect: 'fechar', reward: { xp: 15, friend: 'Madame Roux' }, rewardOnce: 'theo:roux:surprise:xp',
        reply: [fala('roux', {
          A1: ['Bonne idée ! Ce soir, je vais au quai.', 'Boa ideia! Hoje à noite vou ao cais.'],
          A2: ['Bonne idée ! Ce soir, je ferme et je vais au quai.', 'Boa ideia! Hoje à noite eu fecho e vou ao cais.'],
          B1: ['Quelle bonne idée ! Ce soir, je ferme la boulangerie plus tôt et je vais l’écouter au quai.', 'Que boa ideia! Hoje à noite fecho a padaria mais cedo e vou ouvi-lo no cais.'],
        })],
      },
    ],
  }

  const theo_mot: DialogNode = {
    curriculo: ['fr.can.levar-mensagem'],
    lines: [fala('theo', {
      A1: ['Salut ! Tu as un mot pour moi ?', 'Oi! Você tem um bilhete para mim?'],
      A2: ['Salut ! C’est quoi, ce papier ? Un mot pour moi ?', 'Oi! O que é esse papel? Um bilhete para mim?'],
      B1: ['Salut ! Tu tiens un papier à la main : ne me dis pas que c’est un mot pour moi ?', 'Oi! Você está com um papel na mão: não me diga que é um bilhete para mim?'],
    })],
    choices: [
      {
        de: 'Un croissant pour toi !', pt: 'Um croissant para você!', ok: false,
        reply: [fala('theo', {
          A1: ['Un croissant ? Merci ! Mais ce mot ?', 'Um croissant? Obrigado! Mas e esse bilhete?'],
          A2: ['Un croissant ? Merci ! Mais ce mot, il est de qui ?', 'Um croissant? Obrigado! Mas esse bilhete é de quem?'],
          B1: ['Un croissant ? Je ne dis jamais non ! Mais ce mot que tu tiens, il est de qui ?', 'Um croissant? Nunca digo não! Mas esse bilhete na sua mão é de quem?'],
        })],
      },
      {
        de: fr({ A1: ['Oui, un mot de Madame Roux.', ''], A2: ['Oui, c’est un mot de Madame Roux.', ''], B1: ['Oui, Madame Roux a écrit ce mot pour toi.', ''] }),
        pt: por('Sim, um bilhete da Madame Roux.', 'Sim, é um bilhete da Madame Roux.', 'Sim, a Madame Roux escreveu este bilhete para você.'), ok: true,
        producoes: ['Un mot de Madame Roux.', 'C’est de Madame Roux.', 'Madame Roux a écrit un mot.', 'C’est un mot pour toi.'],
        next: 'theo_mot_lu',
      },
    ],
  }

  const theo_mot_lu: DialogNode = {
    curriculo: ['fr.can.agradecer', 'fr.can.anunciar-bis'],
    lines: [
      fala('theo', {
        A1: ['« Merci pour la valse, Théo ! »', '« Obrigada pela valsa, Théo! »'],
        A2: ['Elle écrit : « Merci pour la valse, Théo ! »', 'Ela escreve: « Obrigada pela valsa, Théo! »'],
        B1: ['Écoute ce qu’elle écrit : « Merci pour la valse, Théo, je l’écoute tous les soirs. »', 'Escute o que ela escreve: « Obrigada pela valsa, Théo, eu a ouço todas as noites. »'],
      }, VALSA),
      fala('theo', {
        A1: ['« Merci pour la musique, Théo ! »', '« Obrigada pela música, Théo! »'],
        A2: ['Elle écrit : « Merci pour la musique joyeuse, Théo ! »', 'Ela escreve: « Obrigada pela música alegre, Théo! »'],
        B1: ['Écoute ce qu’elle écrit : « Merci pour la musique joyeuse, Théo, mes clients dansent. »', 'Escute o que ela escreve: « Obrigada pela música alegre, Théo, meus fregueses dançam. »'],
      }, ALEGRE),
      fala('theo', {
        A1: ['Demain, je joue un bis pour elle !', 'Amanhã toco um bis para ela!'],
        A2: ['Elle aime ma musique ! Demain, je joue un bis pour elle.', 'Ela gosta da minha música! Amanhã toco um bis para ela.'],
        B1: ['Elle aime vraiment ma musique ! Demain soir, je joue un bis devant sa boulangerie.', 'Ela gosta mesmo da minha música! Amanhã à noite toco um bis na frente da padaria dela.'],
      }),
    ],
    choices: [
      {
        de: 'Je ne veux pas de musique.', pt: 'Não quero música.', ok: false,
        reply: [fala('theo', {
          A1: ['Pas pour toi : le bis est pour elle !', 'Não é para você: o bis é para ela!'],
          A2: ['Ce n’est pas pour toi : le bis est pour Madame Roux !', 'Não é para você: o bis é para a Madame Roux!'],
          B1: ['Ne t’inquiète pas, ce n’est pas pour toi : ce bis-là est pour Madame Roux !', 'Fique tranquilo, não é para você: esse bis é para a Madame Roux!'],
        })],
      },
      {
        de: fr({ A1: ['Bravo ! Un bis pour Madame Roux !', ''], A2: ['Bravo ! Elle va aimer ce bis.', ''], B1: ['Bravo ! Je vais lui dire que tu joues un bis pour elle.', ''] }),
        pt: por('Bravo! Um bis para a Madame Roux!', 'Bravo! Ela vai gostar desse bis.', 'Bravo! Vou contar a ela que você toca um bis para ela.'), ok: true,
        producoes: ['Un bis pour Madame Roux !', 'Bravo, Théo !', 'Elle va aimer le bis.', 'Je lui dis : un bis demain.'],
        set: ['theo:roux:mot-lu', 'theo:roux:conte'], effect: 'fechar', reward: { xp: 15, friend: 'Théo' }, rewardOnce: 'theo:roux:mot-lu:xp',
      },
    ],
  }

  const theo_surprise: DialogNode = {
    curriculo: ['fr.can.surpresa', 'fr.can.contar-passado'],
    lines: [
      fala('theo', {
        A1: ['Madame Roux est venue au quai !', 'A Madame Roux veio ao cais!'],
        A2: ['Tu sais quoi ? Madame Roux est venue au quai, le soir !', 'Sabe o quê? A Madame Roux veio ao cais, à noite!'],
        B1: ['Tu ne vas pas me croire : Madame Roux a fermé sa boulangerie et elle est venue au quai !', 'Você não vai acreditar: a Madame Roux fechou a padaria e veio ao cais!'],
      }),
      fala('theo', {
        A1: ['Elle a dansé ! C’était toi, la surprise ?', 'Ela dançou! Foi você, a surpresa?'],
        A2: ['Elle a même dansé ! C’était ton idée, cette surprise ?', 'Ela até dançou! Foi ideia sua, essa surpresa?'],
        B1: ['Elle a dansé pendant tout le bis ! Dis la vérité : cette surprise, c’était ton idée ?', 'Ela dançou o bis inteiro! Diga a verdade: essa surpresa foi ideia sua?'],
      }),
    ],
    choices: [
      {
        de: 'Je ne connais pas Madame Roux.', pt: 'Não conheço a Madame Roux.', ok: false,
        reply: [fala('theo', {
          A1: ['Mais si ! La dame des croissants !', 'Conhece sim! A senhora dos croissants!'],
          A2: ['Mais si ! La dame des croissants, sur la place !', 'Conhece sim! A senhora dos croissants, na praça!'],
          B1: ['Mais si, tu la connais ! C’est la dame des croissants, et la dédicace était pour elle.', 'Conhece sim! É a senhora dos croissants, e a dedicatória era para ela.'],
        })],
      },
      {
        de: fr({ A1: ['Oui ! Une surprise pour toi.', ''], A2: ['Oui ! C’était une surprise pour toi.', ''], B1: ['Oui, elle voulait te faire une surprise après la dédicace.', ''] }),
        pt: por('Sim! Uma surpresa para você.', 'Sim! Era uma surpresa para você.', 'Sim, ela queria te fazer uma surpresa depois da dedicatória.'), ok: true,
        producoes: ['Oui, c’était une surprise.', 'C’était une surprise !', 'Une surprise de Madame Roux.', 'Oui, c’était mon idée.'],
        set: ['theo:roux:surprise-vue', 'theo:roux:conte'], effect: 'fechar', reward: { xp: 15, friend: 'Théo' }, rewardOnce: 'theo:roux:surprise-vue:xp',
        reply: [fala('theo', {
          A1: ['Merci ! Demain, un bis pour vous deux !', 'Obrigado! Amanhã, um bis para vocês dois!'],
          A2: ['Merci, mon ami ! Demain, je joue un bis pour vous deux.', 'Obrigado, meu amigo! Amanhã toco um bis para vocês dois.'],
          B1: ['Merci, c’était la plus belle surprise de l’année ! Demain, je joue un bis pour vous deux.', 'Obrigado, foi a surpresa mais bonita do ano! Amanhã toco um bis para vocês dois.'],
        })],
      },
    ],
  }

  const roux_apres: DialogNode = {
    curriculo: ['fr.can.anunciar-bis', 'fr.can.contar-passado'],
    lines: [
      fala('roux', {
        A1: ['Alors ? Théo a lu mon mot ?', 'E aí? O Théo leu meu bilhete?'],
        A2: ['Alors, vous avez vu Théo ? Il a lu mon mot ?', 'E aí, você viu o Théo? Ele leu meu bilhete?'],
        B1: ['Alors, vous avez vu Théo ? Il a dit quoi, quand il a lu mon mot ?', 'E aí, você viu o Théo? O que ele disse quando leu meu bilhete?'],
      }, 'theo:roux:mot-lu'),
      fala('roux', {
        A1: ['Alors ? Théo a aimé la surprise ?', 'E aí? O Théo gostou da surpresa?'],
        A2: ['J’ai dansé au quai ! Théo a aimé la surprise ?', 'Dancei no cais! O Théo gostou da surpresa?'],
        B1: ['J’ai dansé au quai comme à vingt ans ! Et Théo, il a aimé la surprise ?', 'Dancei no cais como aos vinte anos! E o Théo, gostou da surpresa?'],
      }, 'theo:roux:surprise-vue'),
    ],
    choices: [
      {
        de: 'Je ne sais pas.', pt: 'Não sei.', ok: false,
        reply: [fala('roux', {
          A1: ['Mais si ! Vous avez vu Théo, non ?', 'Sabe sim! Você viu o Théo, não viu?'],
          A2: ['Mais si ! Vous avez parlé avec Théo au quai, non ?', 'Sabe sim! Você falou com o Théo no cais, não falou?'],
          B1: ['Mais si, vous le savez ! Vous avez parlé avec Théo au quai, il vous a bien dit quelque chose ?', 'Sabe sim! Você falou com o Théo no cais, ele deve ter dito alguma coisa?'],
        })],
      },
      {
        de: fr({ A1: ['Oui ! Demain, un bis pour vous.', ''], A2: ['Oui ! Demain, il joue un bis pour vous.', ''], B1: ['Oui, et demain soir il joue un bis devant votre boulangerie.', ''] }),
        pt: por('Sim! Amanhã, um bis para a senhora.', 'Sim! Amanhã ele toca um bis para a senhora.', 'Sim, e amanhã à noite ele toca um bis na frente da sua padaria.'), ok: true,
        producoes: ['Il joue un bis pour vous.', 'Oui, un bis pour vous !', 'Demain, un bis pour vous.', 'Il a aimé. Il joue pour vous demain.'],
        effect: 'fechar', reward: { xp: 20, friend: 'Madame Roux', item: 'wanderbuch-tampon-roux', provenance: tampon }, rewardOnce: 'theo:roux:tampon',
        reply: [fala('roux', {
          A1: ['Un bis pour moi ! Voilà un tampon, cadeau !', 'Um bis para mim! Tome um carimbo, de presente!'],
          A2: ['Un bis pour moi ! Voilà le tampon de la boulangerie, cadeau !', 'Um bis para mim! Tome o carimbo da padaria, de presente!'],
          B1: ['Un bis pour moi ! Donnez votre cahier : voilà le tampon de la boulangerie Roux, vous l’avez mérité.', 'Um bis para mim! Dê aqui seu caderno: o carimbo da padaria Roux, você mereceu.'],
        })],
      },
    ],
  }

  const lena: Txt = { A1: ['Pour Lena, à Fribourg.', 'Para a Lena, em Freiburg.'], A2: ['C’est pour Lena, une amie à Fribourg.', 'É para a Lena, uma amiga em Freiburg.'], B1: ['La dédicace est pour Lena, une amie qui habite à Fribourg.', 'A dedicatória é para a Lena, uma amiga que mora em Freiburg.'] }
  const viajantes: Txt = { A1: ['Pour les voyageurs de l’Ill.', 'Para os viajantes do Ill.'], A2: ['C’est pour les voyageurs de l’Ill.', 'É para os viajantes do Ill.'], B1: ['La dédicace est pour tous les voyageurs qui passent par l’Ill.', 'A dedicatória é para todos os viajantes que passam pelo Ill.'] }

  const roux_bis_autre: DialogNode = {
    curriculo: ['fr.can.dedicar'],
    lines: [
      fala('roux', {
        A1: ['Bonjour ! J’ai entendu le bis de Théo.', 'Bom dia! Ouvi o bis do Théo.'],
        A2: ['Bonjour ! Hier, j’ai entendu le bis de Théo par la fenêtre.', 'Bom dia! Ontem ouvi o bis do Théo pela janela.'],
        B1: ['Bonjour ! J’ai entendu le bis de Théo par la fenêtre, et on m’a dit qu’il était pour vous.', 'Bom dia! Ouvi o bis do Théo pela janela, e me disseram que era para você.'],
      }),
      fala('roux', {
        A1: ['La dédicace, c’est pour qui ?', 'A dedicatória é para quem?'],
        A2: ['Et la dédicace sur la carte, c’est pour qui ?', 'E a dedicatória no cartão é para quem?'],
        B1: ['Une question : la dédicace qu’il a écrite sur la carte, elle est pour qui ?', 'Uma pergunta: a dedicatória que ele escreveu no cartão é para quem?'],
      }),
    ],
    choices: [
      {
        de: 'Pour vous, madame !', pt: 'Para a senhora!', ok: false,
        reply: [fala('roux', {
          A1: ['Pour moi ? Non... Regardez la carte !', 'Para mim? Não... Olhe o cartão!'],
          A2: ['Pour moi ? Non, regardez la carte : ce n’est pas mon nom.', 'Para mim? Não, olhe o cartão: não é o meu nome.'],
          B1: ['Pour moi ? Vous êtes gentil, mais regardez la carte : ce n’est pas mon nom qui est écrit.', 'Para mim? Gentileza sua, mas olhe o cartão: não é o meu nome que está escrito.'],
        })],
      },
      {
        de: fr(lena), pt: pt(lena), ok: true, if: 'theo:dedicatoria:lena',
        producoes: ['C’est pour Lena.', 'Pour une amie à Fribourg.', 'Pour Lena.', 'La dédicace est pour Lena.'],
        effect: 'fechar', reward: { xp: 10, friend: 'Madame Roux' }, rewardOnce: 'theo:roux:curieuse:xp',
        reply: [fala('roux', {
          A1: ['Fribourg ! La carte va prendre le train !', 'Freiburg! O cartão vai pegar o trem!'],
          A2: ['À Fribourg ! Alors la carte va prendre le train avec vous.', 'Em Freiburg! Então o cartão vai pegar o trem com você.'],
          B1: ['À Fribourg ! Alors cette carte va prendre le train avec vous. Dites bonjour à Lena de ma part !', 'Em Freiburg! Então esse cartão vai pegar o trem com você. Mande um oi à Lena por mim!'],
        })],
      },
      {
        de: fr(viajantes), pt: pt(viajantes), ok: true, if: '!theo:dedicatoria:lena',
        producoes: ['C’est pour les voyageurs.', 'Pour tous les voyageurs.', 'Pour les voyageurs.', 'La dédicace est pour les voyageurs.'],
        effect: 'fechar', reward: { xp: 10, friend: 'Madame Roux' }, rewardOnce: 'theo:roux:curieuse:xp',
        reply: [fala('roux', {
          A1: ['Les voyageurs ! Alors, c’est pour vous aussi.', 'Os viajantes! Então é para você também.'],
          A2: ['Pour les voyageurs ! Alors, la dédicace est pour vous aussi.', 'Para os viajantes! Então a dedicatória é para você também.'],
          B1: ['Pour les voyageurs ! Alors elle est aussi pour vous : gardez bien cette carte dans votre cahier.', 'Para os viajantes! Então é para você também: guarde bem esse cartão no seu caderno.'],
        })],
      },
    ],
  }

  return { roux_dedicace, roux_dedicace_air, roux_dedicace_mot, theo_mot, theo_mot_lu, theo_surprise, roux_apres, roux_bis_autre }
}

export const DEDICACE: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** O que o Théo comenta depois, no estojo (linhas extras do nó antigo `theo_pos_bis`): alguém mais ficou sabendo. */
export const ECOS_THEO: Record<Level, Line[]> = {
  A1: [
    { who: 'theo', de: 'Madame Roux m’a parlé de ta carte !', pt: 'A Madame Roux me falou do seu cartão!', if: 'theo:roux:curieuse' },
    { who: 'theo', de: 'Madame Roux a un tampon pour toi !', pt: 'A Madame Roux tem um carimbo para você!', if: ['theo:dedicatoria:roux', 'theo:roux:recu', '!theo:roux:apres'] },
    { who: 'theo', de: 'Ce soir, un bis pour Madame Roux !', pt: 'Hoje à noite, um bis para a Madame Roux!', if: 'theo:roux:apres' },
  ],
  A2: [
    { who: 'theo', de: 'Madame Roux m’a parlé de ta carte et de ta dédicace !', pt: 'A Madame Roux me falou do seu cartão e da sua dedicatória!', if: 'theo:roux:curieuse' },
    { who: 'theo', de: 'Passe chez Madame Roux : elle a un tampon pour toi !', pt: 'Passe na Madame Roux: ela tem um carimbo para você!', if: ['theo:dedicatoria:roux', 'theo:roux:recu', '!theo:roux:apres'] },
    { who: 'theo', de: 'Ce soir, je joue encore un bis pour Madame Roux !', pt: 'Hoje à noite toco mais um bis para a Madame Roux!', if: 'theo:roux:apres' },
  ],
  B1: [
    { who: 'theo', de: 'Madame Roux m’a parlé de ta carte : elle voulait savoir pour qui était la dédicace !', pt: 'A Madame Roux me falou do seu cartão: queria saber para quem era a dedicatória!', if: 'theo:roux:curieuse' },
    { who: 'theo', de: 'Passe chez Madame Roux quand tu peux : elle garde un tampon pour ton cahier !', pt: 'Passe na Madame Roux quando puder: ela guarda um carimbo para o seu caderno!', if: ['theo:dedicatoria:roux', 'theo:roux:recu', '!theo:roux:apres'] },
    { who: 'theo', de: 'Depuis ta dédicace, je joue un bis pour Madame Roux presque tous les soirs !', pt: 'Desde a sua dedicatória, toco um bis para a Madame Roux quase todas as noites!', if: 'theo:roux:apres' },
  ],
}
