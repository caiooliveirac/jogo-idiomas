// Missão "A lembrança de Kyoto" (fio `omiyage` do caderno; issue #831). Gancho: depois de conhecer os andares
// da loja do Sato-san (Lição 15), o herói escolhe um livro de Kyoto para dar de presente à Aoi ouvindo o que a Mei
// disse e dando opinião (〜と言っていました / 〜と思います / あげます, Lição 18 do A2), conversa com o Sota na estação
// entregando uma lembrança e contando de quem recebeu o cartão de visitas (これ、お土産です / 〜にもらったんです /
// もらいます / くれます, Lição 17 do A2) e fecha encontrando a Aoi perto do banco do templo com cumprimento de visita,
// parabéns e agradecimento (ごめんください / おじゃまします / おめでとうございます / いろいろお世話になりました,
// Lições 17 e 18 do A2). Fato real: no Japão, trazer um omiyage (お土産) e agradecer com いろいろお世話になりました
// são gestos cotidianos de cuidado entre colegas e vizinhos. Paralela a `kara`, `matsuri`, `michi`, `shiki` e `aji`.
// Moradores com ficha de conversa livre ficam de nó único.
// Só dados (T-06). Flags `omiyage:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// A1: romaji Hepburn com mácron entre «» na glosa; A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Sato-san (loja de ferramentas/departamentos): escolher presente, citar o que ouviu e opinar
  //    (と言っていました / と思います / あげます).
  const sato_omiyage: DialogNode = {
    curriculo: [
      'ja.gram.ageru',
      'ja.gram.to-omoimasu',
      'ja.gram.to-itte-imashita',
      'ja.lex.お土産',
      'ja.lex.きれい',
    ],
    lines: [
      diz('sato', {
        A1: ['いらっしゃいませ！さとうです。', '«Irasshaimase! Satō desu.» Bem-vindo! Sou o Sato.'],
        A2: ['いらっしゃいませ！今日はお土産ですか？', 'Bem-vindo! Hoje está procurando uma lembrança?'],
        B1: ['いらっしゃいませ！今日はだれかへのお土産を探していますか？', 'Bem-vindo! Hoje está procurando um presente para alguém?'],
      }),
      diz('sato', {
        A1: ['今日は、あおいさんの誕生日です。', '«Kyō wa, Aoi-san no tanjōbi desu.» Hoje é o aniversário da Aoi.'],
        A2: ['今日は、あおいさんの誕生日なんですよ。', 'Hoje é o aniversário da Aoi, sabia?'],
        B1: ['今日はお寺の前のあおいさんの誕生日なので、みんなでお祝いします。', 'Hoje é o aniversário da Aoi lá do templo, então vamos comemorar.'],
      }),
      diz('sato', {
        A1: ['本が好きだと言っていました。', '«Hon ga suki da to itte imashita.» Ela disse que gosta de livros.'],
        A2: ['メイさんは、本が好きだと言っていましたよ。', 'A Mei disse que ela gosta de livros.'],
        B1: ['あおいさんは3階の京都の本が好きだと、メイさんが言っていましたよ。', 'A Mei disse que a Aoi gosta dos livros de Kyoto do 3º andar.'],
      }),
      diz('sato', {
        A1: ['お土産、何をあげますか？', '«Omiyage, nani o agemasu ka?» De lembrança, o que você vai dar?'],
        A2: ['何をあげますか？何がいいと思いますか？', 'O que você vai dar? O que acha bom?'],
        B1: ['あおいさんに何をあげますか？3階の本がいいと思いますか？', 'O que você vai dar para a Aoi? Acha que um livro do 3º andar é uma boa?'],
      }),
      // eco cruzado do fio aji: escolha na barraca do Daiki
      diz('sato', {
        A1: ['だいきさんに会いましたね。', '«Daiki-san ni aimashita ne.» Você encontrou o Daiki, né?'],
        A2: ['だいきさんの店で、食べ物を選びましたね。', 'Você escolheu comida na barraca do Daiki, né?'],
        B1: ['だいきさんの店で、食べ物を選んだんですね。おいしそうです。', 'Você escolheu comida na barraca do Daiki, né? Parece ótimo.'],
      }, 'aji:daiki'),
    ],
    choices: [
      { // errada: dar jogo para a Aoi (cânone Lição 11: Aoi não gosta muito de jogos); Sato reformula com と思います e あげます
        de: por('ゲームをあげます。', 'あおいさんに、ゲームをあげます。', 'ゲームがいいと思います。ゲームをあげます。'),
        pt: por('«Gēmu o agemasu.» Vou dar um jogo.', 'Vou dar um jogo para a Aoi.', 'Acho que um jogo é bom. Vou dar um jogo.'), ok: false,
        reply: [diz('sato', {
          A1: ['ゲームはあまり好きじゃないですよ！', '«Gēmu wa amari suki ja nai desu yo!» Ela não gosta muito de jogos!'],
          A2: ['あおいさんは、ゲームはあまり好きじゃないですよ。', 'A Aoi não gosta muito de jogos, lembra?'],
          B1: ['あおいさんはゲームはあまり好きじゃないと、メイさんが言っていましたよ。', 'A Mei disse que a Aoi não gosta muito de jogos.'],
        }), diz('sato', {
          A1: ['「本がいいと思います」ですよ。', '«"Hon ga ii to omoimasu" desu yo.» Diga “acho que um livro é bom”.'],
          A2: ['「京都の本がいいと思います」と言ってみましょう。', 'Experimente dizer: “Acho que um livro de Kyoto é bom”.'],
          B1: ['「3階の本がいいと思います。あおいさんにあげます」と言ってみてください。', 'Tente dizer: “Acho que o livro do 3º andar é bom. Vou dar para a Aoi”.'],
        })],
      },
      { // curiosidade: と言っていました + きれい na boca do jogador
        de: por('メイさんは、何と言っていましたか？きれいな本ですか？', 'メイさんは、ほかに何と言っていましたか？きれいな本ですか？', 'さとうさん、メイさんはあおいさんについて何と言っていましたか？きれいな本ですか？'),
        pt: por('«Mei-san wa, nan to itte imashita ka? Kirei na hon desu ka?» O que a Mei disse? É um livro bonito?', 'O que mais a Mei disse? É um livro bonito?', 'Sato-san, o que a Mei disse sobre a Aoi? É um livro bonito?'), ok: true, info: true,
        reply: [diz('sato', {
          A1: ['きれいな京都の本です。', '«Kirei na Kyōto no hon desu.» É um livro bonito de Kyoto.'],
          A2: ['きれいな京都の本が好きだと言っていましたよ。', 'Ela disse que gosta de livros bonitos de Kyoto.'],
          B1: ['お寺のきれいな写真がある京都の本が好きだと言っていました。3階にあります。', 'Ela disse que gosta de livros de Kyoto com fotos bonitas de templos. Ficam no 3º andar.'],
        }), diz('sato', {
          A1: ['好きだと言っていました。', '«Suki da to itte imashita.» Ela disse que gosta.'],
          A2: ['3階にありますよ。', 'Fica no 3º andar.'],
          B1: ['あおいさんにもきっと合いますよ。', 'Com certeza combina com a Aoi também.'],
        })],
      },
      { // certa: と思います + あげます na boca do jogador; grava omiyage:sato e manda ao Sota
        de: por('本がいいと思います。あおいさんにあげます。', '京都の本がいいと思います。あおいさんにあげます。', '3階のきれいな本がいいと思います。あおいさんにお土産としてあげます。'),
        pt: por('«Hon ga ii to omoimasu. Aoi-san ni agemasu.» Acho que um livro é bom. Vou dar para a Aoi.', 'Acho que um livro de Kyoto é bom. Vou dar para a Aoi.', 'Acho que o livro bonito do 3º andar é bom. Vou dar de presente para a Aoi.'), ok: true,
        producoes: [
          'ほんがいいとおもいます。あおいさんにあげます。',
          'きょうとのほんがいいとおもいます。',
          'きれいなほんをあげます。',
          'あおいさんには京都の本がいいと思います。プレゼントします。',
        ],
        set: ['omiyage:sato'], reward: { xp: 10, friend: 'Sato', stat: { cultura: 1 } }, rewardOnce: 'omiyage:sato:xp', effect: 'fechar',
        reply: [diz('sato', {
          A1: ['いいですね！つぎはそうたさんです。', '«Ii desu ne! Tsugi wa Sōta-san desu.» Que bom! O próximo é o Sota.'],
          A2: ['いいですね！駅のそうたさんへどうぞ。', 'Que ótimo! Passe no Sota lá na estação também.'],
          B1: ['すてきなお土産ですね！駅のそうたさんにも、ぜひ挨拶して行ってください。', 'Que bela lembrança! Passe também para cumprimentar o Sota lá na estação.'],
        })],
      },
    ],
  }

  // 2. Sota (estação): entregar presente e contar a história de um objeto recebido
  //    (これ、お土産です / 〜にもらったんです / もらいます / くれます).
  const sota_omiyage: DialogNode = {
    curriculo: [
      'ja.can.entregar-presente',
      'ja.can.falar-dos-pertences',
      'ja.gram.morau',
      'ja.gram.kureru',
      'ja.lex.お土産',
      'ja.lex.めいし',
      'ja.lex.ありがとう',
    ],
    lines: [
      diz('sota', {
        A1: ['こんにちは！また会いましたね。', '«Konnichiwa! Mata aimashita ne.» Olá! Nos encontramos de novo.'],
        A2: ['こんにちは！さとうさんの店から来ましたね。', 'Olá! Você veio da loja do Sato, né?'],
        B1: ['こんにちは！さとうさんの店で、あおいさんのお土産を選んだんですね。', 'Olá! Você escolheu uma lembrança para a Aoi na loja do Sato, né?'],
      }),
      diz('sota', {
        A1: ['はるとさんがくれました。', '«Haruto-san ga kuremashita.» O Haruto me deu isto.'],
        A2: ['この木のしおり、はるとさんがくれたんです。', 'Este marcador de madeira, o Haruto que me deu.'],
        B1: ['このきれいな木のしおりは、はるとさんがこうぼうで作ってくれたんです。', 'Este belo marcador de madeira o Haruto fez e me deu lá na oficina.'],
      }),
      diz('sota', {
        A1: ['あなたのめいしも、すてきですね。', '«Anata no meishi mo, suteki desu ne.» Seu cartão de visita também é legal, né?'],
        A2: ['あなたが持っているめいし、だれにもらったんですか？', 'Esse cartão de visita que você tem, de quem você recebeu?'],
        B1: ['あなたが大事に持っているそのめいしは、だれにもらったんですか？', 'Esse cartão de visita que você guarda com cuidado, de quem você recebeu?'],
      }, 'haruto:meishi'),
      diz('sota', {
        A1: ['れんしゅうしましょう！', '«Renshū shimashō!» Vamos praticar!'],
        A2: ['めいしの話をれんしゅうしましょう。', 'Vamos praticar falar sobre cartões de visita.'],
        B1: ['もらった物について話すれんしゅうをしましょう。', 'Vamos praticar falar de algo que recebemos.'],
      }, '!haruto:meishi'),
      diz('sota', {
        A1: ['はるとさんのめいしです。', '«Haruto-san no meishi desu.» Este é o cartão do Haruto.'],
        A2: ['はるとさんからめいしをもらったとします。', 'Imagine que recebeu um cartão do Haruto.'],
        B1: ['はるとさんからめいしをもらったと考えて、れんしゅうしましょう。', 'Vamos praticar imaginando que você recebeu um cartão do Haruto.'],
      }, '!haruto:meishi'),
      diz('sota', {
        A1: ['お土産も、ありますか？', '«Omiyage mo, arimasu ka?» Tem uma lembrança também?'],
        A2: ['あ、わたしのぶんのお土産もあるんですか？', 'Ah, tem uma lembrancinha para mim também?'],
        B1: ['あ、もしかして、わたしのぶんのお土産も買って来てくれたんですか？', 'Ah, por acaso você também trouxe uma lembrancinha para mim?'],
      }),
      // eco cruzado do fio aji: rótulo no konbini do Kenji
      diz('sota', {
        A1: ['けんじさんに会いましたね。', '«Kenji-san ni aimashita ne.» Você encontrou o Kenji, né?'],
        A2: ['けんじさんの店で、だんごを選びましたね。', 'Você escolheu dango no konbini do Kenji, né?'],
        B1: ['けんじさんの店で、原材料を見てだんごを選んだんですね。', 'Você conferiu os ingredientes no konbini do Kenji para escolher o dango, né?'],
      }, 'aji:kenji'),
    ],
    choices: [
      { // errada: pergunta de trem da Lição 13 fora de contexto; Sota reformula com これ、お土産です e にもらったんです
        de: por('この電車は嵐山に行きますか？', 'すみません、この電車は嵐山に行きますか？', '二番線の電車は、嵐山に行きますか？'),
        pt: por('«Kono densha wa Arashiyama ni ikimasu ka?» Este trem vai a Arashiyama?', 'Com licença, este trem vai a Arashiyama?', 'O trem da plataforma 2 vai para Arashiyama?'), ok: false,
        reply: [diz('sota', {
          A1: ['はは、いまは電車じゃないですよ！', '«Haha, ima wa densha ja nai desu yo!» Haha, agora não estamos falando de trem!'],
          A2: ['はは、今日はお土産の話ですよ！', 'Haha, hoje estamos falando de lembranças!'],
          B1: ['はは、電車の質問はもうばっちりですよ！今日はお土産やめいしの話です。', 'Haha, você já domina as perguntas de trem! Hoje o assunto é lembrança e cartão.'],
        }), diz('sota', {
          A1: ['「これ、お土産です」ですよ。', '«"Kore, omiyage desu" desu yo.» Diga “isto é uma lembrança”.'],
          A2: ['「これ、お土産です」と言ってみましょう。', 'Experimente dizer: “Isto é uma lembrança”.'],
          B1: ['「これ、お土産です。はるとさんにもらったんです」と言ってみてください。', 'Tente dizer: “Isto é uma lembrança. Recebi do Haruto”.'],
        })],
      },
      { // curiosidade: もらいます + くれます na boca do jogador
        de: por('お土産をもらいますか？はるとさんはわたしにもくれますか？', 'そうたさんも、友だちにお土産をもらいますか？はるとさんはわたしにもくれますか？', 'そうたさんも、よく友だちにお土産をもらいますか？はるとさんはわたしにも何かくれますか？'),
        pt: por('«Omiyage o moraimasu ka? Haruto-san wa watashi ni mo kuremasu ka?» Você recebe lembranças? O Haruto dá para mim também?', 'Sota, você também recebe lembranças de amigos? O Haruto dá para mim também?', 'Sota, você costuma receber lembranças dos amigos? O Haruto também costuma dar algo para mim?'), ok: true, info: true,
        reply: [diz('sota', {
          A1: ['はい。聞いてください。', '«Hai. Kiite kudasai.» Sim, recebo. Experimente perguntar ao Haruto.'],
          A2: ['はい、友だちにもらいます。聞いてみてください。', 'Sim, recebo dos amigos. Experimente perguntar ao Haruto.'],
          B1: ['ええ、友だちにお土産をもらいます。はるとさんにも聞いてみてください。', 'Sim, recebo lembranças dos amigos. Experimente perguntar ao Haruto também.'],
        })],
      },
      { // certa: これ、お土産です + にもらったんです na boca do jogador; grava omiyage:sota e manda à Aoi
        de: por('これ、お土産です！めいしははるとさんにもらったんです。', 'そうたさん、これ、お土産です！めいしははるとさんにもらったんです。', 'いつもありがとう。これ、お土産です！このめいしは、はるとさんにもらったんです。'),
        pt: por('«Kore, omiyage desu! Meishi wa Haruto-san ni moratta n desu.» Isto é uma lembrança! Recebi o cartão do Haruto.', 'Sota, isto é uma lembrança! Recebi o cartão de visitas do Haruto.', 'Obrigado por tudo. Isto é uma lembrança! Este cartão de visitas eu recebi do Haruto.'), ok: true,
        producoes: [
          'これ、おみやげです！めいしははるとさんにもらったんです。',
          'はるとさんからめいしをもらいました。これ、おみやげです！',
          'これ、おみやげです。どうぞ！',
          'そうたさん、これ、お土産です。ありがとう！',
        ],
        set: ['omiyage:sota'], reward: { xp: 10, friend: 'Sota', stat: { cultura: 1 } }, rewardOnce: 'omiyage:sota:xp', effect: 'fechar',
        reply: [diz('sota', {
          A1: ['ありがとう！つぎはあおいさんです。', '«Arigatō! Tsugi wa Aoi-san desu.» Obrigado! A próxima é a Aoi.'],
          A2: ['ありがとう！あおいさんがお寺の前で待っていますよ。', 'Obrigado! A Aoi está esperando na frente do templo.'],
          B1: ['ありがとうございます！お寺の前で、あおいさんが待っていますよ。ぜひ会って来てください。', 'Muito obrigado! A Aoi está esperando em frente ao templo. Vá encontrá-la!'],
        })],
      },
    ],
  }

  // 3. Aoi (banco perto do templo): visita, parabéns e agradecimento por tudo
  //    (ごめんください / おじゃまします / おめでとうございます / いろいろお世話になりました).
  const aoi_omiyage: DialogNode = {
    curriculo: [
      'ja.can.visitar-uma-casa',
      'ja.can.parabenizar',
      'ja.can.agradecer-por-tudo',
      'ja.lex.お土産',
      'ja.lex.お寺',
      'ja.lex.きれい',
    ],
    lines: [
      diz('aoi', {
        A1: ['あ、こんにちは！どうぞ！', '«A, konnichiwa! Dōzo!» Ah, olá! Pode entrar/sentar!'],
        A2: ['あ、こんにちは！さとうさんとそうたさんから聞きましたよ。', 'Ah, olá! O Sato e o Sota me contaram.'],
        B1: ['あ、こんにちは！お寺の庭で待っていましたよ。どうぞこちらへ。', 'Ah, olá! Estava esperando no jardim do templo. Por favor, venha cá.'],
      }),
      diz('aoi', {
        A1: ['今日は、わたしの誕生日です。', '«Kyō wa, watashi no tanjōbi desu.» Hoje é o meu aniversário.'],
        A2: ['今日はわたしの誕生日で、お寺でゆっくりしています。', 'Hoje é meu aniversário e estou descansando no templo.'],
        B1: ['今日はわたしの誕生日なので、お寺の前の静かな庭で本を読んでいました。', 'Como hoje é meu aniversário, eu estava lendo no jardim silencioso em frente ao templo.'],
      }),
      diz('aoi', {
        A1: ['きれいな本！お土産ですか？', '«Kirei na hon! Omiyage desu ka?» Um livro bonito! É uma lembrança?'],
        A2: ['あ、そのきれいなふくろ、お土産ですか？', 'Ah, essa sacola bonita é uma lembrança?'],
        B1: ['あ、そのきれいなふくろは、わたしへのお土産ですか？うれしいです。', 'Ah, essa sacola bonita é um presente para mim? Que alegria!'],
      }),
      diz('aoi', {
        A1: ['家でのあいさつをれんしゅうしましょう！', '«Ie de no aisatsu o renshū shimashō!» Vamos praticar também o cumprimento de visita a uma casa!'],
        A2: ['ここで家に来たときのあいさつも、れんしゅうしましょう。', 'Vamos praticar aqui também o cumprimento ao visitar uma casa.'],
        B1: ['家に来たときのあいさつと、お祝いやお礼のあいさつを、ここでれんしゅうしましょう。', 'Vamos praticar aqui o cumprimento de visita, parabéns e agradecimentos.'],
      }),
      // eco cruzado do fio aji: degustação de dango com o Yūki
      diz('aoi', {
        A1: ['ユウキさんと会いましたね。', '«Yūki-san to aimashita ne.» Você encontrou o Yūki, né?'],
        A2: ['ユウキさんとだんごを食べましたね。', 'Você comeu dango com o Yūki, né?'],
        B1: ['ユウキさんとたなかさんの店のそばで、だんごを食べたと聞きましたよ。', 'Soube que você comeu dango com o Yūki perto da loja da Tanaka-san.'],
      }, 'aji:yuki'),
    ],
    choices: [
      { // errada: vai embora antes de cumprimentar/parabenizar; Aoi reformula com ごめんください e おめでとうございます
        de: por('さようなら！また来週。', 'すみません、さようなら。また来週。', 'もう帰ります。さようなら、また来週。'),
        pt: por('«Sayōnara! Mata raishū.» Tchau! Até semana que vem.', 'Desculpe, tchau. Até semana que vem.', 'Já vou voltar. Tchau, até semana que vem.'), ok: false,
        reply: [diz('aoi', {
          A1: ['えっ、もう帰りますか？', '«E, mō kaerimasu ka?» Ué, já vai embora?'],
          A2: ['あれ、せっかく来たのに、もう帰りますか？', 'Ué, você acabou de chegar e já vai embora?'],
          B1: ['あら、せっかくお祝いしに来てくれたのに、まだ話していませんよ。', 'Ora, você veio justamente comemorar e ainda nem conversamos!'],
        }), diz('aoi', {
          A1: ['「おめでとうございます」！', '«"Omedetō gozaimasu"!» Diga “parabéns”!'],
          A2: ['「おめでとうございます」と言ってみましょう。', 'Experimente dizer: “Parabéns!”.'],
          B1: ['「おめでとうございます。いろいろお世話になりました」と言ってみましょう。', 'Experimente dizer: “Parabéns! Muito obrigado por tudo”.'],
        })],
      },
      { // curiosidade: ごめんください + おじゃまします na boca do jogador
        de: por('ごめんください！おじゃまします。お寺はきれいですね。', 'ごめんください！おじゃまします。今日もお寺はきれいですね。', 'ごめんください、おじゃまします！誕生日にお寺で本を読むのはすてきですね。'),
        pt: por('«Gomen kudasai! Ojama shimasu. Otera wa kirei desu ne.» Com licença! Posso entrar? O templo é bonito, né?', 'Com licença! Posso entrar? Hoje o templo também está bonito, né?', 'Com licença, posso entrar? Ler no templo no seu aniversário é maravilhoso, né?'), ok: true, info: true,
        reply: [diz('aoi', {
          A1: ['いらっしゃい！きれいですよ。', '«Irasshai! Kirei desu yo.» Seja bem-vindo! É bonito mesmo.'],
          A2: ['いらっしゃい！静かで、本を読むのにいい場所ですよ。', 'Seja bem-vindo! É tranquilo e um ótimo lugar para ler.'],
          B1: ['いらっしゃい！お寺の前は静かで、誕生日をゆっくり過ごすのにぴったりなんですよ。', 'Seja bem-vindo! A frente do templo é silenciosa e perfeita para passar o aniversário com calma.'],
        })],
      },
      { // certa: おじゃまします + おめでとうございます + いろいろお世話になりました na boca do jogador; fecha o fio omiyage
        de: por('おじゃまします！おめでとうございます！いろいろお世話になりました。', 'ごめんください、おじゃまします！誕生日おめでとうございます！いろいろお世話になりました。', 'おじゃまします！あおいさん、誕生日おめでとうございます！京都では、いろいろお世話になりました。'),
        pt: por('«Ojama shimasu! Omedetō gozaimasu! Iroiro osewa ni narimashita.» Com licença! Parabéns! Muito obrigado por tudo.', 'Com licença! Feliz aniversário! Muito obrigado por tudo.', 'Com licença! Aoi, feliz aniversário! Muito obrigado por toda a ajuda em Kyoto.'), ok: true,
        producoes: [
          'おじゃまします！おめでとうございます！いろいろおせわになりました。',
          'ごめんください！たんじょうびおめでとうございます！',
          'いろいろおせわになりました。おめでとうございます！',
          'あおいさん、おめでとうございます！いろいろお世話になりました。',
        ],
        set: ['omiyage:aoi'], reward: { xp: 20, friend: 'Aoi', stat: { cultura: 1 } }, rewardOnce: 'omiyage:aoi:xp', effect: 'fechar',
        reply: [diz('aoi', {
          A1: ['わあ、ありがとう！うれしいです！', '«Wā, arigatō! Ureshii desu!» Uau, obrigada! Estou muito feliz!'],
          A2: ['わあ、京都の本ですね！ありがとう、とてもうれしいです！', 'Uau, é um livro de Kyoto! Obrigada, estou muito feliz!'],
          B1: ['わあ、京都のきれいな本ですね！本当にありがとうございます。お寺の前で大切に読みますね。', 'Uau, que livro lindo de Kyoto! Muito obrigada mesmo. Vou lê-lo com carinho aqui em frente ao templo.'],
        })],
      },
    ],
  }

  return { sato_omiyage, sota_omiyage, aoi_omiyage }
}

export const OMIYAGE: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando o Sato-san já apresentou a loja de ferramentas (sato:loja). */
export const FIO_OMIYAGE: Fio = {
  id: 'omiyage', titulo: 'A lembrança de Kyoto', abre: 'sato:loja',
  etapas: [
    { feito: 'omiyage:sato', objetivo: 'Escolha com o Sato-san um presente de Kyoto para a Aoi', onde: 'Sato-san, na loja de ferramentas' },
    { feito: 'omiyage:sota', objetivo: 'Entregue uma lembrança ao Sota e conte de quem recebeu o cartão', onde: 'Sota, perto da estação' },
    { feito: 'omiyage:aoi', objetivo: 'Cumprimente a Aoi, dê parabéns pelo aniversário e agradeça por tudo', onde: 'Aoi, perto do banco do templo' },
  ],
}
