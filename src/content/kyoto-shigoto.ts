// Missão "Imprevisto no trabalho" (fio `shigoto` do caderno; issue #888). Gancho: depois de pegar as plainas
// na loja de ferramentas do Ren (Lição 10), o herói avisa sobre um equipamento parado e pergunta como usar
// (〜が動かないんですが / 使い方を教えてもらえませんか / 〜ると / 電気・音・机・動く・使う・終わる,
// Lição 13 do A2), pede licença rápida ao Sora no templo enquanto o preparo está quase terminando
// (終わりそうです / 〜てもいいですか, Lições 13–14 do A2) e pede ao Yamada-san para sair mais cedo por um
// compromisso (用事 / それで / 〜なければなりません / 〜てもいいでしょうか, Lição 14 do A2).
// Paralela a `kara`, `matsuri`, `michi`, `shiki`, `aji`, `omiyage` e `genki`.
// Moradores com ficha de conversa livre ficam de nó único.
// Só dados (T-06). Flags `shigoto:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// A1: romaji Hepburn com mácron entre «» na glosa; A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Ren (loja de ferramentas): avisar problema no equipamento e perguntar como usar
  //    (〜が動かないんですが / 使い方を教えてもらえませんか / んですが / 〜ると / 電気・音・机・動く・使う).
  const ren_shigoto: DialogNode = {
    curriculo: [
      'ja.can.avisar-problema-no-trabalho',
      'ja.can.perguntar-como-usar-maquina',
      'ja.gram.n-desu-ga',
      'ja.gram.to-condicional',
      'ja.esc.kanji-a2-l13',
      'ja.lex.電気',
      'ja.lex.扇風機',
      'ja.lex.つくえ',
      'ja.lex.くぎ',
    ],
    lines: [
      diz('ren', {
        A1: ['いらっしゃい！また来ましたね。', '«Irasshai! Mata kimashita ne.» Bem-vindo! Voltou de novo.'],
        A2: ['いらっしゃい！また来てくれましたね。', 'Bem-vindo! Que bom que voltou.'],
        B1: ['いらっしゃい！はるとさんのかんなを借りたあと、また来てくれたんですね。', 'Bem-vindo! Que bom que voltou depois de pegar emprestadas as plainas do Haruto.'],
      }),
      diz('ren', {
        A1: ['今日は、机の扇風機を使います。', '«Kyō wa, tsukue no senpūki o tsukaimasu.» Hoje vamos usar o ventilador da mesa.'],
        A2: ['今日は、机の古い扇風機を使う予定です。', 'Hoje pretendemos usar o ventilador antigo da mesa.'],
        B1: ['今日は、お寺の祭りのために机の古い扇風機を使う予定なんです。', 'Hoje pretendemos usar o ventilador antigo da mesa para o festival do templo.'],
      }),
      diz('ren', {
        A1: ['あれ？扇風機は動きますか？', '«Are? Senpūki wa ugokimasu ka?» Ué? O ventilador funciona?'],
        A2: ['あれ？さっき電気をつけたのに、調子が悪いですか？', 'Ué? Liguei a energia há pouco; está funcionando mal?'],
        B1: ['あれ？さっき電気をつけたんですが、何か変な音がしていませんか？', 'Ué? Liguei a energia agora há pouco, mas não está fazendo um barulho estranho?'],
      }),
      diz('ren', {
        A1: ['どうしましたか？教えてください。', '«Dō shimashita ka? Oshiete kudasai.» O que houve? Me conte, por favor.'],
        A2: ['どうしましたか？何か問題があれば、教えてください。', 'O que aconteceu? Se houver algum problema, me diga, por favor.'],
        B1: ['どうしましたか？うまく動かないところがあれば、遠慮なく教えてくださいね。', 'O que aconteceu? Se algo não estiver funcionando bem, pode me avisar sem cerimônia.'],
      }),
      // eco cruzado do fio genki: passagem pelo café da Sakura
      diz('ren', {
        A1: ['さくらさんの店に行きましたね。', '«Sakura-san no mise ni ikimashita ne.» Você foi à loja da Sakura, né?'],
        A2: ['さくらさんの店で少し休んだと聞きましたよ。', 'Soube que você descansou um pouco no café da Sakura.'],
        B1: ['お寺の前のさくらさんの店で、少し休んだと聞きましたよ。体は大丈夫ですか？', 'Soube que você descansou um pouco no café da Sakura em frente ao templo. Está se sentindo bem?'],
      }, 'genki:sakura'),
    ],
    choices: [
      { // errada: pede pregos (cânone Lição 10: não resolve o problema elétrico); Ren reformula com が動かないんですが
        de: por('くぎをください。', 'くぎをふたつ、ください。', 'くぎでなおしますから、くぎをください。'),
        pt: por('«Kugi o kudasai.» Pregos, por favor.', 'Dois pregos, por favor.', 'Vou consertar com pregos, então me dê pregos, por favor.'), ok: false,
        // Contrastes de intenção: não confundir semelhança textual com resposta correta.
        producoes: ['扇風機が動くんですが。電気をつけると、音がしません。', 'せんぷうきがうごくんですが。でんきをつけると、おとがしません。'],
        reply: [diz('ren', {
          A1: ['電気を見てください。', '«Denki o mite kudasai.» Veja a parte elétrica, por favor.'],
          A2: ['もういちど、扇風機を見てください。', 'Olhe mais uma vez o ventilador, por favor.'],
          B1: ['扇風機のどこに問題があるか、もういちど見てください。', 'Veja mais uma vez onde está o problema no ventilador.'],
        }), diz('ren', {
          A1: ['「扇風機が動かないんですが」ですよ。', '«"Senpūki ga ugokanai n desu ga" desu yo.» Diga “o ventilador não está funcionando”.'],
          A2: ['「これが動かないんですが」と言ってください。', 'Diga: “Isto não está funcionando”.'],
          B1: ['「扇風機が動かないんですが、使い方を教えてもらえませんか」と聞いてください。', 'Pergunte: “O ventilador não funciona; pode me ensinar como usar?”.'],
        })],
      },
      { // curiosidade: 使い方を教えてもらえませんか + 使う na boca do jogador
        de: por('使い方を教えてもらえませんか？', 'すみません、この扇風機の使い方を教えてもらえませんか？', 'れんさん、この扇風機の正しい使い方を教えてもらえませんか？'),
        pt: por('«Tsukaikata o oshiete moraemasen ka?» Pode me ensinar como usar?', 'Com licença, pode me ensinar como usar este ventilador?', 'Ren, você pode me ensinar o jeito certo de usar este ventilador?'), ok: true, info: true,
        reply: [diz('ren', {
          A1: ['はい！ここを押すと、動きますよ。', '«Hai! Koko o osu to, ugokimasu yo.» Sim! Quando aperta aqui, funciona.'],
          A2: ['いいですよ。このボタンを押すと、扇風機が動きます。', 'Claro. Quando você aperta este botão, o ventilador funciona.'],
          B1: ['もちろんです。横のボタンを押すと、扇風機が動いて、小さい音がしますよ。', 'Com certeza. Quando você aperta o botão lateral, o ventilador funciona e faz um ruído baixo.'],
        })],
      },
      { // certa: が動かないんですが + んですが + V-ると + 電気・音・動く na boca do jogador; grava shigoto:ren e manda ao Sora
        de: por('扇風機が動かないんですが。電気をつけると、音がします。', 'すみません、机の扇風機が動かないんですが。電気をつけると、変な音がします。', 'れんさん、机の扇風機が動かないんですが。電気をつけると、変な音がして止まります。'),
        pt: por('«Senpūki ga ugokanai n desu ga. Denki o tsukeru to, oto ga shimasu.» O ventilador não funciona. Quando ligo a energia, faz barulho.', 'Com licença, o ventilador da mesa não funciona. Quando ligo a energia, faz um barulho estranho.', 'Ren, o ventilador da mesa não está funcionando. Quando ligo a energia, faz um barulho estranho e para.'), ok: true,
        producoes: [
          'すみません、せんぷうきがうごかないんですが。',
          'でんきをつけると、おとがします。うごかないんですが。',
          'つくえのせんぷうきがうごかないんですが、みてくれますか？',
          '扇風機が動かないんですが、見てもらえますか？',
        ],
        set: ['shigoto:ren'], reward: { xp: 10, friend: 'Ren', stat: { fala: 1 } }, rewardOnce: 'shigoto:ren:xp', effect: 'fechar',
        reply: [diz('ren', {
          A1: ['直りましたよ！そらさんへどうぞ。', '«Naorimashita yo! Sora-san e dōzo.» Consertei! Leve ao Sora.'],
          A2: ['すぐ直せました！そらさんへ持って行ってください。', 'Deu para consertar na hora! Leve até o Sora, por favor.'],
          B1: ['ありがとう、すぐ直せました！お寺のそらさんが待っているので、持って行ってください。', 'Obrigado, consegui consertar logo! O Sora está esperando no templo, leve lá por favor.'],
        })],
      },
    ],
  }

  // 2. Sora (a leste do torii): previsão de término (V-そうです) e pedir licença rápida (〜てもいいですか).
  const sora_shigoto: DialogNode = {
    curriculo: [
      'ja.gram.sou-previsao',
      'ja.can.pedir-licenca-rapida',
      'ja.gram.te-mo-ii',
      'ja.esc.kanji-a2-l14',
      'ja.lex.用事',
      'ja.lex.お寺',
    ],
    lines: [
      diz('sora', {
        A1: ['こんにちは！扇風機、ありがとう！', '«Konnichiwa! Senpūki, arigatō!» Olá! Obrigado pelo ventilador!'],
        A2: ['こんにちは！れんさんの店から持って来てくれたんですね。', 'Olá! Você trouxe da loja do Ren, né?'],
        B1: ['こんにちは！れんさんの店から直した扇風機を持って来てくれたんですね、助かります！', 'Olá! Você trouxe o ventilador consertado da loja do Ren, salvou a gente!'],
      }),
      diz('sora', {
        A1: ['お寺の仕事、あと少しです。', '«Otera no shigoto, ato sukoshi desu.» O trabalho do templo já está quase no fim.'],
        A2: ['お寺の机の準備は、すぐ終わりそうですよ。', 'O preparo da mesa do templo parece que vai terminar logo.'],
        B1: ['涼しくなりましたね。お寺の机の準備も、もうすぐ終わりそうですよ。', 'Ficou mais fresco. O preparo da mesa do templo também parece que vai terminar logo.'],
      }),
      diz('sora', {
        A1: ['あ、時間、大丈夫ですか？', '«A, jikan, daijōbu desu ka?» Ah, você está tranquilo com o horário?'],
        A2: ['あ、このあと何か用事がありますか？', 'Ah, você tem algum compromisso depois daqui?'],
        B1: ['ところで、このあと何か用事や予定がありますか？急いでいますか？', 'Aliás, você tem algum compromisso ou plano depois daqui? Está com pressa?'],
      }),
      // eco cruzado do fio genki: conversa sobre remédio com a Naoko
      diz('sora', {
        A1: ['なおこさんに会いましたね。', '«Naoko-san ni aimashita ne.» Você encontrou a Naoko, né?'],
        A2: ['さっき、なおこさんと薬の話をしていたんですね。', 'Há pouco você estava conversando sobre remédio com a Naoko, né?'],
        B1: ['なおこさんと薬の話をしていたと聞きましたよ。無理しないでくださいね。', 'Soube que você estava conversando sobre remédio com a Naoko. Não se esforce demais, viu?'],
      }, 'genki:naoko'),
    ],
    choices: [
      { // errada: vai embora sem pedir licença; Sora reformula com てもいいですか
        de: por('もう帰ります。', 'いま、すぐ帰ります。', 'まだ終わっていませんが、いま帰ります。'),
        pt: por('«Mō kaerimasu.» Já vou embora.', 'Vou embora agora mesmo.', 'Ainda não terminou, mas vou embora agora.'), ok: false,
        // Contrastes de intenção: não confundir semelhança textual com resposta correta.
        producoes: ['もうすぐ終わりそうですね。少し出ます。', 'もうすぐおわりそうですね。すこしでます。'],
        reply: [diz('sora', {
          A1: ['ちょっと待ってください！', '«Chotto matte kudasai!» Espere um pouco, por favor!'],
          A2: ['えっ、ちょっと待ってください！ちゃんと聞いてくださいね。', 'Ei, espere um pouco! Pergunte antes, por favor.'],
          B1: ['えっ、ちょっと待ってください！抜けるときは、ちゃんと聞いてくださいね。', 'Ei, espere um pouco! Quando precisar sair, pergunte antes, por favor.'],
        }), diz('sora', {
          A1: ['「少し出てもいいですか」ですよ。', '«"Sukoshi dete mo ii desu ka" desu yo.» Diga “posso sair um instante?”.'],
          A2: ['「少し出てもいいですか」と聞いてみてください。', 'Tente perguntar: “Posso sair um instante?”.'],
          B1: ['「用事があるので、少し出てもいいですか」と聞いてみてください。', 'Tente perguntar: “Tenho um compromisso, posso sair um instante?”.'],
        })],
      },
      { // curiosidade: V-そうです (終わりそうです) + 終わる + 机 na boca do jogador
        de: por('机の準備は、終わりそうですか？', 'お寺の机の準備は、もうすぐ終わりそうですか？', 'そらさん、この机の準備は、あと少しで終わりそうですか？'),
        pt: por('«Tsukue no junbi wa, owarisō desu ka?» O preparo da mesa parece que vai terminar?', 'O preparo da mesa do templo parece que vai terminar logo?', 'Sora, o preparo desta mesa parece que vai terminar daqui a pouquinho?'), ok: true, info: true,
        reply: [diz('sora', {
          A1: ['はい！すぐ終わりそうです。', '«Hai! Sugu owarisō desu.» Sim! Parece que vai terminar já.'],
          A2: ['はい、あと5分で終わりそうですよ。', 'Sim, parece que vai terminar em 5 minutos.'],
          B1: ['はい、あと5分くらいで全部終わりそうですよ。', 'Sim, parece que tudo vai terminar em uns 5 minutos.'],
        })],
      },
      { // certa: てもいいですか + 用事 + 終わる/そうです na boca do jogador; grava shigoto:sora e manda ao Yamada-san
        de: por('もうすぐ終わりそうですね。少し出てもいいですか？', '仕事は終わりそうですね。ちょっと用事があります。少し出てもいいですか？', 'そらさん、準備はもうすぐ終わりそうですね。実は用事があって、少し出てもいいですか？'),
        pt: por('«Mō sugu owarisō desu ne. Sukoshi dete mo ii desu ka?» Parece que vai terminar logo. Posso sair um instante?', 'Parece que o trabalho vai terminar. Tenho um pequeno compromisso. Posso sair um instante?', 'Sora, parece que o preparo vai terminar logo. Na verdade tenho um compromisso; posso sair um instante?'), ok: true,
        producoes: [
          'すみません、すこしでてもいいですか？',
          'ちょっとようじがあります。すこしでてもいいですか？',
          'すこしそとへでてもいいですか？すぐもどります。',
          '少し席をはずしてもいいですか？用事があります。',
        ],
        set: ['shigoto:sora'], reward: { xp: 10, friend: 'Sora', stat: { fala: 1 } }, rewardOnce: 'shigoto:sora:xp', effect: 'fechar',
        reply: [diz('sora', {
          A1: ['いいですよ！やまださんへどうぞ。', '«Ii desu yo! Yamada-san e dōzo.» Pode, sim! Vá falar com o Yamada-san.'],
          A2: ['もちろんです！お寺のやまださんにも伝えてくださいね。', 'Claro! Avise o Yamada-san no templo também, por favor.'],
          B1: ['もちろんです！あとは僕がやっておくので、お寺のやまださんにも伝えておいてくださいね。', 'Claro! Eu cuido do resto, então avise o Yamada-san no templo também, por favor.'],
        })],
      },
    ],
  }

  // 3. Yamada-san (no templo): pedir para sair mais cedo (用事 / それで / 〜なければなりません / 〜てもいいでしょうか).
  //    Atenção (kyoto-licoes-17-18.test.ts): nó começa com `yamada_`, então erro reformula com forma do currículo (>1 char),
  //    pt abre com « só no A1, e lines crescem em tamanho A1 < A2 < B1 e diferem entre níveis.
  const yamada_shigoto: DialogNode = {
    curriculo: [
      'ja.can.pedir-para-sair-mais-cedo',
      'ja.gram.nakereba-naranai',
      'ja.gram.sorede',
      'ja.esc.kanji-a2-l14',
      'ja.lex.用事',
      'ja.lex.お寺',
    ],
    lines: [
      diz('yamada', {
        A1: ['こんにちは。おつかれさまです。', '«Konnichiwa. Otsukaresama desu.» Olá. Bom trabalho.'],
        A2: ['こんにちは。そらさんから聞きましたよ。おつかれさまです。', 'Olá. O Sora me contou. Bom trabalho.'],
        B1: ['こんにちは。そらさんから、扇風機を運んでくれたと聞きましたよ。本当におつかれさまです。', 'Olá. O Sora me contou que você trouxe o ventilador. Muito obrigado pelo trabalho.'],
      }),
      diz('yamada', {
        A1: ['お寺の仕事、ありがとう。', '«Otera no shigoto, arigatō.» Obrigado pelo trabalho no templo.'],
        A2: ['お寺の準備を手伝ってくれて、ありがとうございます。', 'Muito obrigado por ajudar no preparo do templo.'],
        B1: ['お寺の準備を手伝ってくれて、本当にありがとうございます。とても助かりましたよ。', 'Muito obrigado mesmo por ajudar no preparo do templo. Ajudou demais.'],
      }),
      diz('yamada', {
        A1: ['何か用事がありますか？', '«Nanika yōji ga arimasu ka?» Você tem algum compromisso?'],
        A2: ['今日は、何か用事がありますか？', 'Você tem algum compromisso hoje?'],
        B1: ['そらさんから少し聞いたんですが、今日はこのあと何か用事があるんですか？', 'Ouvi um pouco do Sora; você tem algum compromisso depois daqui hoje?'],
      }),
      // eco cruzado do fio genki: conversa sobre hábitos de saúde com a Mika
      diz('yamada', {
        A1: ['みかさんと話しましたね。', '«Mika-san to hanashimashita ne.» Você conversou com a Mika, né?'],
        A2: ['友だちのみかさんと、健康の話をしたんですね。', 'Você conversou sobre saúde com a minha amiga Mika, né?'],
        B1: ['友だちのみかさんから聞きましたよ。毎日歩く話をして、楽しそうでしたね。', 'Minha amiga Mika me contou. Vocês conversaram sobre caminhar todo dia e pareceu bem legal.'],
      }, 'genki:mika'),
    ],
    choices: [
      { // errada: avisa que vai embora sem pedir permissão; Yamada-san reformula com 用事 / 早く帰ってもいいでしょうか / なければなりません
        de: por('じゃあ、帰ります。', 'すみません、もう帰ります。', '用事があるので、いま帰りますね。'),
        pt: por('«Jā, kaerimasu.» Então vou embora.', 'Desculpe, já estou indo.', 'Tenho um compromisso, então vou embora agora.'), ok: false,
        // Contrastes de intenção: não confundir semelhança textual com resposta correta.
        producoes: ['用事があります。それで、早く帰ります。', 'ようじがあります。それで、はやくかえります。'],
        reply: [diz('yamada', {
          A1: ['ちょっと待ってください。用事ですか？', '«Chotto matte kudasai. Yōji desu ka?» Espere um pouco. É um compromisso?'],
          A2: ['おや、用事ですね。早く帰りますか？', 'Ora, é um compromisso, né? Vai voltar mais cedo?'],
          B1: ['おや、大事な用事があるんですね。早く帰らなければなりませんか？', 'Ora, você tem um compromisso importante, né? Precisa voltar mais cedo?'],
        }), diz('yamada', {
          A1: ['早く帰ってもいいでしょうか？', '«Hayaku kaette mo ii deshō ka?» Posso sair mais cedo?'],
          A2: ['「早く帰ってもいいでしょうか」と聞いてくださいね。', 'Pergunte: “Posso sair mais cedo?”.'],
          B1: ['お寺の仕事では、「それで、早く帰ってもいいでしょうか」と丁寧に聞くとよいですよ。', 'No trabalho do templo, é bom perguntar com educação: “Por isso, posso sair mais cedo?”.'],
        })],
      },
      { // curiosidade: 伝える + なければなりません na boca do jogador
        de: por('れんさんにも伝えなければなりませんか？', 'はるとさんにも、理由を伝えなければなりませんか？', 'やまださん、はるとさんやれんさんにも、理由を伝えなければなりませんか？'),
        pt: por('«Ren-san ni mo tsutaenakereba narimasen ka?» Preciso avisar o Ren também?', 'Preciso explicar o motivo ao Haruto também?', 'Yamada-san, preciso explicar o motivo ao Haruto e ao Ren também?'), ok: true, info: true,
        reply: [diz('yamada', {
          A1: ['いいえ、わたしが伝えますよ。', '«Iie, watashi ga tsutaemasu yo.» Não, eu aviso.'],
          A2: ['いいえ、大丈夫です。わたしから伝えておきますよ。', 'Não precisa, fique tranquilo. Eu mesmo aviso por você.'],
          B1: ['いいえ、心配しないでください。はるとさんにもれんさんにも、わたしから伝えておきますよ。', 'Não se preocupe. Eu mesmo aviso o Haruto e o Ren por você.'],
        })],
      },
      { // certa: 用事 + それで + 早く + 帰る + なければなりません + てもいいでしょうか na boca do jogador; fecha o fio shigoto
        de: por('用事があります。それで、早く帰らなければなりません。帰ってもいいでしょうか？', 'すみません、用事があります。それで、早く帰らなければなりません。早く帰ってもいいでしょうか？', 'やまださん、実は今日大事な用事があります。それで、早く帰らなければなりません。今日は早く帰ってもいいでしょうか？'),
        pt: por('«Yōji ga arimasu. Sorede, hayaku kaeranakereba narimasen. Kaette mo ii deshō ka?» Tenho um compromisso. Por isso, preciso voltar cedo. Posso sair?', 'Desculpe, tenho um compromisso. Por isso, preciso voltar cedo. Posso sair mais cedo?', 'Yamada-san, na verdade tenho um compromisso importante hoje. Por isso, preciso voltar cedo. Posso sair mais cedo hoje?'), ok: true,
        producoes: [
          'ようじがあります。それで、はやくかえってもいいでしょうか？',
          'はやくかえらなければなりません。かえってもいいでしょうか？',
          'すみません、きょうははやくかえってもいいでしょうか？',
          '用事があって、それで早く帰ってもいいでしょうか？',
        ],
        set: ['shigoto:yamada'], reward: { xp: 20, friend: 'Yamada-san', stat: { cultura: 1 } }, rewardOnce: 'shigoto:yamada:xp', effect: 'fechar',
        reply: [diz('yamada', {
          A1: ['いいですよ！気をつけて！', '«Ii desu yo! Ki o tsukete!» Claro! Vá com cuidado!'],
          A2: ['もちろんいいですよ。気をつけて帰ってくださいね。', 'Claro que pode. Volte com cuidado.'],
          B1: ['もちろんいいですよ。よく手伝ってくれましたね。また今度ゆっくり来てください。', 'Claro que pode. Você ajudou muito. Volte com calma outro dia.'],
        })],
      },
    ],
  }

  return { ren_shigoto, sora_shigoto, yamada_shigoto }
}

export const SHIGOTO: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando o Ren já fechou a entrega das plainas (ren:kanna). */
export const FIO_SHIGOTO: Fio = {
  id: 'shigoto', titulo: 'Imprevisto no trabalho', abre: 'ren:kanna',
  etapas: [
    { feito: 'shigoto:ren', objetivo: 'Avise o Ren sobre o ventilador parado e pergunte como usar', onde: 'Ren, na loja de ferramentas' },
    { feito: 'shigoto:sora', objetivo: 'Peça licença rápida ao Sora para sair um instante', onde: 'Sora, a leste do torii' },
    { feito: 'shigoto:yamada', objetivo: 'Peça ao Yamada-san para sair mais cedo por causa de um compromisso', onde: 'Yamada-san, no templo' },
  ],
}
