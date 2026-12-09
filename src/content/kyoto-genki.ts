// Missão "Cuidar da saúde" (fio `genki` do caderno; issue #888). Gancho: depois da conversa inicial no café
// da Sakura (Lição 2), o herói explica sintomas leves (熱があります / 頭が痛いです / 〜んです / 〜ないでください,
// Lição 15 do A2), lê a bula e entende como tomar o remédio com a Naoko na Ninenzaka (食後 / 一日三回 /
// 〜前に / 〜たあと, Lição 15 do A2) e troca conselhos e hábitos de saúde com a Mika perto do templo
// (〜といいですよ / 〜すぎます / 〜たり、〜たり / 〜ようにしています / 体・歩く・起きる, Lição 16 do A2).
// Paralela a `kara`, `matsuri`, `michi`, `shiki`, `aji`, `omiyage` e `shigoto`.
// Moradores com ficha de conversa livre ficam de nó único.
// Só dados (T-06). Flags `genki:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// A1: romaji Hepburn com mácron entre «» na glosa; A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Sakura (café em frente ao templo): explicar sintomas leves e pedir para não se preocupar
  //    (熱があります / 頭が痛いです / 〜んです / 〜ないでください / 熱・薬・病院・痛い).
  const sakura_genki: DialogNode = {
    curriculo: [
      'ja.can.explicar-sintomas',
      'ja.gram.n-desu-explicar',
      'ja.gram.naide-kudasai',
      'ja.esc.kanji-a2-l15',
      'ja.lex.熱',
      'ja.lex.薬',
      'ja.lex.おちゃ',
    ],
    lines: [
      diz('sakura', {
        A1: ['こんにちは！さくらです。', '«Konnichiwa! Sakura desu.» Olá! Sou a Sakura.'],
        A2: ['こんにちは！お寺の前のカフェへ、ようこそ。', 'Olá! Bem-vindo ao café em frente ao templo.'],
        B1: ['こんにちは！お寺の前のカフェへ、ようこそ。ゆっくりしていってくださいね。', 'Olá! Bem-vindo ao café em frente ao templo. Fique à vontade e descanse.'],
      }),
      diz('sakura', {
        A1: ['あれ？大丈夫ですか？', '«Are? Daijōbu desu ka?» Ué? Você está bem?'],
        A2: ['あれ？顔が少し赤いですよ。大丈夫ですか？', 'Ué? Seu rosto está um pouco vermelho. Você está bem?'],
        B1: ['あれ？なんだか顔が少し赤くて、疲れているように見えますよ。大丈夫ですか？', 'Ué? Seu rosto parece um pouco vermelho e você parece cansado. Está tudo bem?'],
      }),
      diz('sakura', {
        A1: ['どうしましたか？ゆっくりどうぞ。', '«Dō shimashita ka? Yukkuri dōzo.» O que houve? Pode falar devagar.'],
        A2: ['どうしましたか？熱がありますか？ゆっくり話してくださいね。', 'O que houve? Está com febre? Pode falar devagar, viu?'],
        B1: ['どうしましたか？熱や痛みがありますか？あついおちゃもあるので、ゆっくり話してくださいね。', 'O que houve? Está com febre ou dor? Tenho chá quentinho também, então pode falar com calma.'],
      }),
      // eco cruzado do fio shigoto: passagem pela loja de ferramentas do Ren
      diz('sakura', {
        A1: ['れんさんの店に行きましたね。', '«Ren-san no mise ni ikimashita ne.» Você foi à loja do Ren, né?'],
        A2: ['れんさんの店で、扇風機を直してもらったんですね。', 'Você pediu para o Ren consertar o ventilador na loja dele, né?'],
        B1: ['れんさんの店で、扇風機を直してもらったと聞きましたよ。がんばりましたね。', 'Soube que você pediu para o Ren consertar o ventilador na loja dele. Você se esforçou bastante, né?'],
      }, 'shigoto:ren'),
    ],
    choices: [
      { // errada: pede três cafés fortes sem explicar o mal-estar; Sakura reformula com 頭が痛いです / 熱があります / んです
        de: por('コーヒーをみっつください。', '元気です！あついコーヒーをみっつください。', 'ぜんぜん元気です！強いコーヒーをみっつ飲みます。'),
        pt: por('«Kōhī o mittsu kudasai.» Três cafés, por favor.', 'Estou ótimo! Três cafés quentes, por favor.', 'Estou super bem! Vou tomar três cafés fortes.'), ok: false,
        // Contrastes de intenção: não confundir semelhança textual com resposta correta.
        producoes: ['頭が痛くないです。熱もないんです。', 'あたまがいたくないです。ねつもないんです。'],
        reply: [diz('sakura', {
          A1: ['えっ？大丈夫ですか？', '«E? Daijōbu desu ka?» Hã? Você está bem?'],
          A2: ['えっ？無理はだめですよ！', 'Hã? Não pode forçar assim!'],
          B1: ['えっ、顔が赤いですよ。無理をしないでくださいね！', 'Hã, seu rosto está vermelho. Não force a barra, por favor!'],
        }), diz('sakura', {
          A1: ['頭が痛いです。熱があるんです。', '«Atama ga itai desu. Netsu ga aru n desu.» Estou com dor de cabeça. Estou com febre.'],
          A2: ['「頭が痛いです。熱があるんです」と言ってくださいね。', 'Diga: “Estou com dor de cabeça. Estou com febre”.'],
          B1: ['具合が悪いときは、「頭が痛いです。少し熱があるんです」と正直に教えてくださいね。', 'Quando estiver mal, diga com sinceridade: “Estou com dor de cabeça. Estou com um pouco de febre”.'],
        })],
      },
      { // curiosidade: ないでください + 病院 + 薬 na boca do jogador
        de: por('心配しないでください。病院は近いですか？', 'さくらさん、心配しないでください。近くに病院や薬の店はありますか？', 'さくらさん、そんなに心配しないでください。この近くに病院や薬を買える店はありますか？'),
        pt: por('«Shinpai shinaide kudasai. Byōin wa chikai desu ka?» Não se preocupe. O hospital é perto?', 'Sakura, não se preocupe. Tem hospital ou farmácia por perto?', 'Sakura, não se preocupe tanto. Tem hospital ou loja onde comprar remédio por aqui perto?'), ok: true, info: true,
        reply: [diz('sakura', {
          A1: ['はい、薬の店は近いですよ。', '«Hai, kusuri no mise wa chikai desu yo.» Sim, a loja de remédios é perto.'],
          A2: ['ええ、駅の近くに病院も薬の店もありますよ。', 'Sim, perto da estação tem hospital e farmácia também.'],
          B1: ['ええ、駅の近くに病院も薬局もあります。なおこさんは字を読むのが得意ですよ。', 'Sim, perto da estação tem hospital e farmácia. A Naoko sabe ler bem.'],
        })],
      },
      { // certa: 頭が痛いです + 熱があります + んです + 熱・痛い na boca do jogador; grava genki:sakura e manda à Naoko
        de: por('頭が痛いです。少し熱があるんです。', 'すみません、朝から頭が痛いです。少し熱があります。薬がいるんです。', 'すみません、朝から頭が痛いです。少し熱がありますし、のども痛いんです。'),
        pt: por('«Atama ga itai desu. Sukoshi netsu ga aru n desu.» Minha cabeça dói. Estou com um pouco de febre.', 'Desculpe, minha cabeça dói desde cedo. Estou com um pouco de febre. Preciso de remédio.', 'Desculpe, estou com dor de cabeça desde manhã. Estou com um pouco de febre e a garganta também dói.'), ok: true,
        producoes: [
          'あたまがいたいです。すこしねつがあるんです。',
          'ねつがあります。あたまがいたいんです。',
          'すこしねつがあります。くすりがいるんです。',
          '少し熱があります。おちゃをもらえますか？',
        ],
        set: ['genki:sakura'], reward: { xp: 10, friend: 'Sakura', stat: { fala: 1 } }, rewardOnce: 'genki:sakura:xp', effect: 'fechar',
        reply: [diz('sakura', {
          A1: ['大変ですね！なおこさんへどうぞ。', '«Taihen desu ne! Naoko-san e dōzo.» Que chato! Vá falar com a Naoko.'],
          A2: ['大変ですね。なおこさんに薬を見てもらってください。', 'Puxa, que chato. Peça à Naoko para ver o remédio com você.'],
          B1: ['それは大変ですね。なおこさんと薬のはこの字を読んでみてください。', 'Puxa, que chato. Tente ler a caixa do remédio com a Naoko.'],
        })],
      },
    ],
  }

  // 2. Naoko (alameda da Ninenzaka): ler bula do remédio e entender antes/depois (食後 / 一日三回 / 〜前に / 〜たあと).
  const naoko_genki: DialogNode = {
    curriculo: [
      'ja.can.ler-bula',
      'ja.gram.mae-ni-ta-ato',
      'ja.gram.naide-kudasai',
      'ja.esc.kanji-a2-l15',
      'ja.lex.食後',
      'ja.lex.一日三回',
      'ja.lex.薬',
    ],
    lines: [
      diz('naoko', {
        A1: ['こんにちは！さくらさんから聞きました。', '«Konnichiwa! Sakura-san kara kikimashita.» Olá! A Sakura me contou.'],
        A2: ['こんにちは！さくらさんから聞いて、待っていましたよ。', 'Olá! A Sakura me contou e eu estava esperando por você.'],
        B1: ['こんにちは！さくらさんから、少し熱があると聞いて心配していたんですよ。', 'Olá! Fiquei preocupada quando a Sakura contou que você estava com um pouco de febre.'],
      }),
      diz('naoko', {
        A1: ['薬のはこを見てください。', '«Kusuri no hako o mite kudasai.» Olhe a caixa do remédio, por favor.'],
        A2: ['この薬のはこに、飲み方が書いてありますよ。', 'Nesta caixa de remédio está escrito como tomar.'],
        B1: ['この薬のはこの後ろに、とても大事な飲み方が書いてありますよ。いっしょに読みましょう。', 'Atrás desta caixa de remédio está escrito como tomar, é bem importante. Vamos ler juntos.'],
      }),
      diz('naoko', {
        A1: ['「食後 · 一日三回」です。', '«"Shokugo · ichinichi sankai" desu.» Diz “após as refeições · três vezes ao dia”.'],
        A2: ['「食後 · 一日三回」です。ご飯を食べたあとですよ。', 'Diz “após as refeições · três vezes ao dia”. É depois de comer.'],
        B1: ['「食後 · 一日三回」とありますね。朝・昼・晩のご飯を食べたあとで、水で飲んでください。', 'Diz “após as refeições · três vezes ao dia”. Tome com água depois do café, almoço e jantar.'],
      }),
      diz('naoko', {
        A1: ['いつ薬を飲みますか？', '«Itsu kusuri o nomimasu ka?» Quando você toma o remédio?'],
        A2: ['寝る前にコーヒーは飲まないでください。いつですか？', 'Antes de dormir não tome café. Quando se toma?'],
        B1: ['それから、寝る前にコーヒーは飲まないでくださいね。さて、この薬はいつ、何回飲みますか？', 'Além disso, não tome café antes de dormir, viu? Então, quando e quantas vezes se toma este remédio?'],
      }),
      // eco cruzado do fio shigoto: trabalho no templo com o Sora
      diz('naoko', {
        A1: ['そらさんに会いましたね。', '«Sora-san ni aimashita ne.» Você encontrou o Sora, né?'],
        A2: ['さっき、そらさんのお寺の準備を手伝っていたんですね。', 'Há pouco você estava ajudando o Sora no preparo do templo, né?'],
        B1: ['お寺でそらさんを手伝っていたと聞きましたよ。今日は休んでくださいね。', 'Soube que você estava ajudando o Sora no templo. Hoje descanse bem, viu?'],
      }, 'shigoto:sora'),
    ],
    choices: [
      { // errada: lê errado a bula (antes de comer, uma vez ao dia); Naoko reformula com 食後 / 一日三回 / 食べたあと
        de: por('食べる前に、一日一回飲みます。', 'ご飯を食べる前に、一日一回だけ飲みます。', '朝、ご飯を食べる前に、一日一回だけ薬を飲みます。'),
        pt: por('«Taberu mae ni, ichinichi ikkai nomimasu.» Tomo antes de comer, uma vez por dia.', 'Tomo só uma vez por dia, antes de comer.', 'De manhã, antes de comer, tomo o remédio só uma vez por dia.'), ok: false,
        // Contrastes de intenção: não confundir semelhança textual com resposta correta.
        producoes: [
          'しょくぜんにいちにちさんかいのみます。', '食前に一日三回飲みます。',
          // Mesma leitura, mas frequência errada: o número é parte da intenção.
          ...['一', '二', '四', '五', '六', '七', '八', '九', '十', '1', '2', '4', '5', '6', '7', '8', '9', '10'].flatMap(k => [
            `食後ですね。食べたあと、一日${k}回飲みます。`,
            `わかりました。食後ですね。ご飯を食べたあと、一日${k}回、薬を飲みます。`,
            `なるほど、食後ですね。ご飯を食べたあとで、一日${k}回、水で薬を飲みます。`,
          ]),
          ...['いっかい', 'にかい', 'よんかい', 'ごかい', 'ろっかい', 'ななかい', 'はっかい', 'きゅうかい', 'じゅっかい'].map(k => `しょくごですね。たべたあと、いちにち${k}のみます。`),
        ],
        reply: [diz('naoko', {
          A1: ['ちがいますよ！食後です！', '«Chigaimasu yo! Shokugo desu!» Não é isso! É após as refeições!'],
          A2: ['いいえ、はこを見てください。「食後」ですよ！', 'Não, olhe a caixa. É “após as refeições”!'],
          B1: ['いいえ、はこをもういちど見てください。「食後 · 一日三回」とありますよ。', 'Não, olhe a caixa mais uma vez. Está escrito “após as refeições · três vezes ao dia”.'],
        }), diz('naoko', {
          A1: ['食べたあと、一日三回ですよ。', '«Tabeta ato, ichinichi sankai desu yo.» Depois de comer, três vezes ao dia.'],
          A2: ['ご飯を食べたあとで、一日三回飲んでくださいね。', 'Tome três vezes ao dia, depois das refeições, viu?'],
          B1: ['ご飯を食べたあとで、一日三回です。間違えないでくださいね。', 'É depois das refeições, três vezes ao dia. Não confunda, por favor.'],
        })],
      },
      { // curiosidade: 前に + ないでください + 寝る na boca do jogador
        de: por('コーヒーは飲まないでください、ですね？', '寝る前にコーヒーは飲まないでください、ですね？', 'なおこさん、寝る前にコーヒーは飲まないでください、ということですね？'),
        pt: por('«Kōhī wa nomanaide kudasai, desu ne?» Não devo tomar café, certo?', 'Antes de dormir, não devo tomar café, né?', 'Naoko, então quer dizer que antes de dormir não devo tomar café, certo?'), ok: true, info: true,
        reply: [diz('naoko', {
          A1: ['はい！水で飲んでください。', '«Hai! Mizu de nonde kudasai.» Sim! Tome com água.'],
          A2: ['はい、そうです。水で飲んで、早く寝てくださいね。', 'Isso mesmo. Tome com água e durma cedo, viu?'],
          B1: ['はい、そのとおりです。薬は水で飲んで、夜はコーヒーをやめて早く寝るといいですよ。', 'Isso mesmo. Tome o remédio com água, evite café à noite e durma cedo.'],
        })],
      },
      { // certa: 食後 + 一日三回 + たあと + 薬 na boca do jogador; grava genki:naoko e manda à Mika
        de: por('食後ですね。食べたあと、一日三回飲みます。', 'わかりました。食後ですね。ご飯を食べたあと、一日三回、薬を飲みます。', 'なるほど、食後ですね。ご飯を食べたあとで、一日三回、水で薬を飲みます。'),
        pt: por('«Shokugo desu ne. Tabeta ato, ichinichi sankai nomimasu.» É após as refeições. Depois de comer, tomo três vezes ao dia.', 'Entendi. É após as refeições. Depois de comer, tomo o remédio três vezes ao dia.', 'Entendi, é após as refeições. Depois de comer, vou tomar o remédio com água três vezes ao dia.'), ok: true,
        producoes: [
          'しょくごですね。たべたあと、いちにちさんかいのみます。',
          'ごはんをたべたあとで、くすりをさんかいのみます。',
          'いちにちさんかい、しょくごにみずでのみます。',
          '食後に一日三回、薬を飲みます。',
        ],
        set: ['genki:naoko'], reward: { xp: 10, friend: 'Naoko', stat: { leitura: 1 } }, rewardOnce: 'genki:naoko:xp', effect: 'fechar',
        reply: [diz('naoko', {
          A1: ['はい！みかさんにも会ってください。', '«Hai! Mika-san ni mo atte kudasai.» Certo! Fale com a Mika também.'],
          A2: ['そのとおりです。お寺のみかさんとも話してみてください。', 'Isso mesmo. Converse com a Mika perto do templo também.'],
          B1: ['ばっちりです！お寺のみかさんもよく歩くので、あとで話してみてください。', 'Perfeito! A Mika, no templo, também caminha bastante; converse com ela depois.'],
        })],
      },
    ],
  }

  // 3. Mika (perto do templo): dar conselho e falar de hábitos de saúde
  //    (〜といいですよ / 〜すぎます / 〜たり、〜たり / 〜ようにしています / 体・歩く・起きる・頭).
  //    Atenção (kyoto-licoes-17-18.test.ts): nó começa com `mika_`, então erro reformula com forma do currículo (>1 char),
  //    pt abre com « só no A1, e lines crescem em tamanho A1 < A2 < B1 e diferem entre níveis.
  const mika_genki: DialogNode = {
    curriculo: [
      'ja.can.dar-conselho-de-saude',
      'ja.can.falar-de-habitos-de-saude',
      'ja.gram.to-ii',
      'ja.gram.sugiru',
      'ja.gram.tari-tari',
      'ja.gram.you-ni-shite-iru',
      'ja.esc.kanji-a2-l16',
      'ja.lex.おちゃ',
    ],
    lines: [
      diz('mika', {
        A1: ['こんにちは！体は大丈夫？', '«Konnichiwa! Karada wa daijōbu?» Olá! Como está o corpo?'],
        A2: ['こんにちは！なおこさんから聞きましたよ。体は大丈夫ですか？', 'Olá! A Naoko me contou. Você está melhor?'],
        B1: ['こんにちは！なおこさんから薬の話を聞きましたよ。そのあと、体の具合は大丈夫ですか？', 'Olá! A Naoko me contou sobre o remédio. Depois disso, você está se sentindo melhor?'],
      }),
      diz('mika', {
        A1: ['わたしも、よく歩きすぎます。', '«Watashi mo, yoku arukisugimasu.» Eu também costumo andar demais.'],
        A2: ['わたしも旅行のとき、つい歩きすぎて疲れるんです。', 'Quando viajo, eu também acabo andando demais e me canso.'],
        B1: ['わたしも京都や温泉へ旅行すると、楽しくてつい歩きすぎてしまうんです。', 'Quando viajo por Kyoto ou para fontes termais, me empolgo e acabo andando demais.'],
      }),
      diz('mika', {
        A1: ['毎日、歩くようにしています。', '«Mainichi, aruku yō ni shite imasu.» Procuro caminhar todo dia.'],
        A2: ['早く起きたり、お寺の近くを歩いたりしています。', 'Eu acordo cedo e caminho perto do templo, entre outras coisas.'],
        B1: ['普段から早く起きたり、お寺の周りを歩いたりして、体に気をつけるようにしています。', 'No dia a dia costumo acordar cedo, caminhar em volta do templo e procurar cuidar do corpo.'],
      }),
      diz('mika', {
        A1: ['あなたは、何をしていますか？', '«Anata wa, nani o shite imasu ka?» E você, o que faz?'],
        A2: ['あなたは、元気でいるために何をしていますか？', 'O que você faz para manter a saúde?'],
        B1: ['あなたは、旅行や毎日の生活で元気でいるために、どんなことをしていますか？', 'O que você procura fazer nas viagens e no dia a dia para se manter saudável?'],
      }),
      // eco cruzado do fio shigoto: Yamada-san contou que saiu mais cedo
      diz('mika', {
        A1: ['やまださんから聞きましたよ。', '«Yamada-san kara kikimashita yo.» O Yamada-san me contou.'],
        A2: ['やまださんが、今日は早く帰ったと言っていましたよ。', 'O Yamada-san disse que você voltou mais cedo hoje.'],
        B1: ['やまださんから、用事で早く帰ったと聞きましたよ。休めてよかったです。', 'O Yamada-san me contou que você saiu mais cedo por um compromisso. Que bom que deu para descansar.'],
      }, 'shigoto:yamada'),
    ],
    choices: [
      { // errada: exagera e não dorme; Mika reformula com 体 / といいですよ / ようにしています
        de: por('夜まで働きすぎます。', '毎日、寝ないで歩きすぎます。', '休まないで、夜遅くまで毎日働きすぎます。'),
        pt: por('«Yoru made hatarakisugimasu.» Trabalho demais até a noite.', 'Todo dia ando demais sem dormir.', 'Sem descansar, trabalho demais até tarde da noite todo dia.'), ok: false,
        // Contrastes de intenção: não confundir semelhança textual com resposta correta.
        producoes: ['歩いたり、休んだりしません。毎日歩かないようにしています。', 'あるいたり、やすんだりしません。まいにちあるかないようにしています。'],
        reply: [diz('mika', {
          A1: ['えっ？それは体に悪いですよ！', '«E? Sore wa karada ni warui desu yo!» Hã? Isso faz mal para o corpo!'],
          A2: ['えっ、それは体に悪いですよ！休みましょう。', 'Nossa, isso faz mal para o corpo! Vamos descansar.'],
          B1: ['えっ、それは体に悪いですよ！無理をしないで、ちゃんと休まないとだめです。', 'Nossa, isso faz mal para o corpo! Não exagere, precisa descansar direito.'],
        }), diz('mika', {
          A1: ['早く寝るといいですよ！', '«Hayaku neru to ii desu yo!» É bom dormir cedo!'],
          A2: ['早く寝るといいですよ。毎日歩くようにしています。', 'É bom dormir cedo. Eu procuro caminhar todo dia.'],
          B1: ['「早く寝るといいですよ」「毎日歩くようにしています」と健康の話をしましょう。', 'Vamos falar de saúde usando “é bom dormir cedo” e “procuro caminhar todo dia”.'],
        })],
      },
      { // curiosidade: すぎます + といいですよ + 歩く na boca do jogador
        de: por('歩きすぎますか？休むといいですよ！', 'みかさんも、旅行で歩きすぎますか？温泉で休むといいですよ！', 'みかさんも、旅行のときは歩きすぎますか？おちゃを飲んで休むといいですよ！'),
        pt: por('«Arukisugimasu ka? Yasumu to ii desu yo!» Você anda demais? É bom descansar!', 'Mika, você também anda demais nas viagens? É bom descansar na fonte termal!', 'Mika, você também anda demais quando viaja? É bom tomar um chá e descansar!'), ok: true, info: true,
        reply: [diz('mika', {
          A1: ['はは、ありがとう！休みますね。', '«Haha, arigatō! Yasumimasu ne.» Haha, obrigada! Vou descansar.'],
          A2: ['はは、ありがとう！本当に、今度温泉でゆっくり休みますね。', 'Haha, obrigada! Sério, da próxima vez vou descansar bem na fonte termal.'],
          B1: ['はは、ありがとう！いいアドバイスですね。今度の休みは、温泉とおちゃでゆっくりします。', 'Haha, obrigada! Ótimo conselho. Na próxima folga vou relaxar com fonte termal e chá.'],
        })],
      },
      { // certa: たり + ようにしています + 体/歩く/起きる na boca do jogador; fecha o fio genki
        de: por('歩いたり、休んだりします。毎日歩くようにしています。', '体のために、歩いたり早く起きたりします。水を飲むようにしています。', '体のために、お寺の近くを歩いたり早く起きたりします。毎日水を飲むようにしています。'),
        pt: por('«Aruitari, yasundari shimasu. Mainichi aruku yō ni shite imasu.» Eu caminho e descanso. Procuro caminhar todo dia.', 'Pelo bem do corpo, caminho e acordo cedo, entre outras coisas. Procuro beber água.', 'Pela saúde do corpo, caminho perto do templo e acordo cedo. Procuro beber água todo dia.'), ok: true,
        producoes: [
          'あるいたり、はやくおきたりします。みずをのむようにしています。',
          'まいにち、あるくようにしています。おちゃものみます。',
          'あるいたり、やすんだりします。からだのために、みずをのむようにしています。',
          '早く起きたり、歩いたりして、水を飲むようにしています。',
        ],
        set: ['genki:mika'], reward: { xp: 20, friend: 'Mika', stat: { cultura: 1 } }, rewardOnce: 'genki:mika:xp', effect: 'fechar',
        reply: [diz('mika', {
          A1: ['いいですね！元気でいましょう！', '«Ii desu ne! Genki de imashō!» Que bom! Vamos ficar bem!'],
          A2: ['すごくいいですね！いっしょに元気でいましょうね。', 'Muito bom! Vamos cuidar da saúde juntos.'],
          B1: ['すてきな習慣ですね！やまださんにも話しますね。また元気でお寺を歩きましょう！', 'Que ótimo hábito! Vou contar para o Yamada-san também. Vamos caminhar pelo templo com saúde de novo!'],
        })],
      },
    ],
  }

  return { sakura_genki, naoko_genki, mika_genki }
}

export const GENKI: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando a Sakura já fechou a conversa inicial no café (sakura:l02). */
export const FIO_GENKI: Fio = {
  id: 'genki', titulo: 'Cuidar da saúde', abre: 'sakura:l02',
  etapas: [
    { feito: 'genki:sakura', objetivo: 'Explique à Sakura os sintomas leves que você está sentindo', onde: 'Sakura, no café em frente ao templo' },
    { feito: 'genki:naoko', objetivo: 'Leia a bula e entenda com a Naoko como tomar o remédio', onde: 'Naoko, na alameda da Ninenzaka' },
    { feito: 'genki:mika', objetivo: 'Troque conselhos e hábitos de saúde com a Mika', onde: 'Mika, perto do templo' },
  ],
}
