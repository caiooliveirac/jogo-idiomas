// Missão "Os sabores da rua" (fio `aji` do caderno; issue #831). Gancho: depois de escolher o prato na barraca
// do Daiki (Lição 6), o herói compara opções para levar (どっちがいいですか / 〜のほうがいいです / 〜て行きます /
// 〜でもいいです, Lição 11 do A2), confere ingredientes e rótulo no konbini com o Kenji (卵を使っていますか /
// 原材料・卵・小麦, Lição 11 do A2) e fecha com o Yūki ao lado da casa de chá da Tanaka-san comentando a aparência,
// experimentando e elogiando o sabor (おいしそうですね / 〜てみます / 甘くておいしいです, Lição 12 do A2).
// Fato real: embalagens de alimentos no Japão trazem a lista de ingredientes (原材料) destacando alérgenos comuns
// como ovo (卵) e trigo (小麦). Paralela a `kara`, `matsuri`, `michi`, `shiki` e `omiyage`.
// Moradores com ficha de conversa livre ficam de nó único.
// Só dados (T-06). Flags `aji:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// A1: romaji Hepburn com mácron entre «» na glosa; A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Daiki (barraca de comida no largo sul): comparar opções para levar (どっちがいいですか / のほうがいいです / て行きます / でもいいです).
  const daiki_aji: DialogNode = {
    curriculo: [
      'ja.can.escolher-o-que-comprar',
      'ja.gram.dotchi-hou',
      'ja.gram.te-iku-kuru',
      'ja.gram.nan-demo-ii',
      'ja.lex.さかな',
      'ja.lex.だんご',
      'ja.lex.おちゃ',
    ],
    lines: [
      diz('daiki', {
        A1: ['いらっしゃいませ！また来ましたね。', '«Irasshaimase! Mata kimashita ne.» Bem-vindo! Voltou de novo.'],
        A2: ['いらっしゃいませ！また来てくれましたね。', 'Bem-vindo! Que bom que voltou.'],
        B1: ['いらっしゃいませ！また来てくれたんですね、うれしいです。', 'Bem-vindo! Que bom que voltou de novo.'],
      }),
      diz('daiki', {
        A1: ['今日は、魚と肉があります。', '«Kyō wa, sakana to niku ga arimasu.» Hoje tem peixe e carne.'],
        A2: ['今日は、魚と肉とだんごがありますよ。', 'Hoje tem peixe, carne e dango.'],
        B1: ['今日は、焼いた魚と肉、それからだんごとおちゃを用意しています。', 'Hoje preparamos peixe grelhado, carne, dango e chá.'],
      }),
      diz('daiki', {
        A1: ['お寺へ持って行きますか？', '«Otera e motte ikimasu ka?» Vai levar para o templo?'],
        A2: ['みんなのために、買って行きますか？', 'Vai comprar para levar para o pessoal?'],
        B1: ['お寺の近くのみんなのために、何か買って行きますか？', 'Vai comprar algo para levar para o pessoal perto do templo?'],
      }),
      diz('daiki', {
        A1: ['魚と肉、どっちがいいですか？', '«Sakana to niku, dotchi ga ii desu ka?» Peixe ou carne, qual você prefere?'],
        A2: ['魚と肉、どっちがいいですか？えらんでください。', 'Peixe ou carne, qual é melhor? Pode escolher.'],
        B1: ['魚と肉なら、どっちがいいですか？おちゃやだんごもいいですよ。', 'Entre peixe e carne, qual você acha melhor? Chá e dango também são ótimos.'],
      }),
      // eco cruzado do fio omiyage: escolha de lembrança na loja do Sato-san
      diz('daiki', {
        A1: ['さとうさんの店に行きましたね。', '«Satō-san no mise ni ikimashita ne.» Você foi à loja do Sato, né?'],
        A2: ['さとうさんの店で、お土産を選びましたね。', 'Você escolheu uma lembrança na loja do Sato, né?'],
        B1: ['さとうさんの店で、あおいさんのお土産を選んだと聞きましたよ。', 'Soube que você escolheu uma lembrança para a Aoi na loja do Sato.'],
      }, 'omiyage:sato'),
    ],
    choices: [
      { // errada: pede udon (cânone Lição 6: Daiki NÃO tem udon); Daiki reformula com のほうがいいです e 買って行きます
        de: por('うどんにします。', 'うどんを、ひとつください。', '今日は、うどんを買って行きます。'),
        pt: por('«Udon ni shimasu.» Vou de udon.', 'Um udon, por favor.', 'Hoje vou comprar udon para levar.'), ok: false,
        reply: [diz('daiki', {
          A1: ['うどんは、ありませんよ！', '«Udon wa, arimasen yo!» Udon não tem!'],
          A2: ['すみません、うちにうどんはありませんよ。', 'Desculpe, aqui nós não temos udon.'],
          B1: ['すみません、うちはうどんがないんです。魚か肉かだんごです。', 'Desculpe, aqui não temos udon. É peixe, carne ou dango.'],
        }), diz('daiki', {
          A1: ['「肉のほうがいいです」ですよ。', '«"Niku no hō ga ii desu" desu yo.» Diga “carne é melhor”.'],
          A2: ['「肉のほうがいいです」と言ってみましょう。', 'Experimente dizer: “Carne é melhor”.'],
          B1: ['「魚より、肉のほうがいいです。買って行きます」と言ってみてください。', 'Tente dizer: “Prefiro carne a peixe. Vou comprar e levar”.'],
        })],
      },
      { // curiosidade: どっちがいいですか + でもいいです na boca do jogador
        de: por('どっちがいいですか？おちゃでもいいですか？', '肉と魚、どっちがいいですか？おちゃでもいいですか？', 'だいきさんは、肉と魚、どっちがいいですか？おちゃでもいいですか？'),
        pt: por('«Dotchi ga ii desu ka? Ocha de mo ii desu ka?» Qual é melhor? Chá também serve?', 'Carne ou peixe, qual é melhor? Chá também serve?', 'Daiki, entre carne e peixe, qual você recomenda? Chá também serve?'), ok: true, info: true,
        reply: [diz('daiki', {
          A1: ['わたしは肉が好きです。', '«Watashi wa niku ga suki desu.» Eu gosto de carne.'],
          A2: ['わたしは肉が好きですが、魚もおいしいですよ。', 'Eu gosto de carne, mas o peixe também é gostoso.'],
          B1: ['わたしは肉が好きですが、お寺の近くへ持って行くなら魚もだんごも人気ですよ。', 'Eu gosto de carne, mas para levar até perto do templo o peixe e o dango fazem sucesso.'],
        }), diz('daiki', {
          A1: ['おちゃもいいですよ！', '«Ocha mo ii desu yo!» Chá também é ótimo!'],
          A2: ['あついおちゃもいいですよ。', 'Um chá quente também cai muito bem.'],
          B1: ['おちゃもいっしょに持って行くと、みんな喜びますよ。', 'Se levar chá junto, todo mundo vai adorar.'],
        })],
      },
      { // certa: のほうがいいです + 買って行きます na boca do jogador; grava aji:daiki e manda ao Kenji
        de: por('肉のほうがいいです。買って行きます。', '魚より、肉のほうがいいです。買って行きます。', '今日は魚より肉のほうがいいです。肉とだんごを買って行きます。'),
        pt: por('«Niku no hō ga ii desu. Katte ikimasu.» Carne é melhor. Vou comprar e levar.', 'Prefiro carne a peixe. Vou comprar e levar.', 'Hoje prefiro carne a peixe. Vou comprar carne e dango para levar.'), ok: true,
        producoes: [
          'にくのほうがいいです。かっていきます。',
          'さかなのほうがいいです。かっていきます。',
          'だんごのほうがいいです。もっていきます。',
          'どっちでもいいです。肉を買って行きます。',
        ],
        set: ['aji:daiki'], reward: { xp: 10, friend: 'Daiki', stat: { cultura: 1 } }, rewardOnce: 'aji:daiki:xp', effect: 'fechar',
        reply: [diz('daiki', {
          A1: ['はい！つぎはけんじさんです。', '«Hai! Tsugi wa Kenji-san desu.» Certo! O próximo é o Kenji.'],
          A2: ['はい！つぎはけんじさんの店へどうぞ。', 'Certo! Depois passe no konbini do Kenji.'],
          B1: ['はい、どうぞ！けんじさんの店で、だんごの材料も見てみてください。', 'Aqui está! Dê uma olhada nos ingredientes dos doces no konbini do Kenji também.'],
        })],
      },
    ],
  }

  // 2. Kenji (konbini): perguntar ingredientes e ler rótulo (卵を使っていますか / 原材料 / 卵 / 小麦).
  const kenji_aji: DialogNode = {
    curriculo: [
      'ja.can.perguntar-ingredientes',
      'ja.can.ler-rotulo-de-alimento',
      'ja.lex.原材料',
      'ja.lex.卵',
      'ja.lex.小麦',
      'ja.lex.だんご',
    ],
    lines: [
      diz('kenji', {
        A1: ['いらっしゃいませ！けんじです。', '«Irasshaimase! Kenji desu.» Bem-vindo! Sou o Kenji.'],
        A2: ['いらっしゃいませ！だいきさんから聞きましたよ。', 'Bem-vindo! O Daiki me contou.'],
        B1: ['いらっしゃいませ！だいきさんの店で、ごはんを買ったんですね。', 'Bem-vindo! Você comprou comida na barraca do Daiki, né?'],
      }),
      diz('kenji', {
        A1: ['このパン、見てください。', '«Kono pan, mite kudasai.» Olhe este pão, por favor.'],
        A2: ['このパンとだんご、どっちを持って行きますか？', 'Vai levar este pão ou o dango?'],
        B1: ['おやつに、このパンとだんごがあります。後ろの表示を見てください。', 'Para o lanche, temos este pão e dango. Olhe o rótulo atrás, por favor.'],
      }),
      diz('kenji', {
        A1: ['原材料は、卵と小麦です。', '«Genzairyō wa, tamago to komugi desu.» Os ingredientes são ovo e trigo.'],
        A2: ['パンの原材料には、卵と小麦が入っていますよ。', 'Nos ingredientes do pão há ovo e trigo.'],
        B1: ['このパンの原材料を見ると、卵と小麦を使っていますよ。', 'Olhando os ingredientes deste pão, ele usa ovo e trigo.'],
      }),
      diz('kenji', {
        A1: ['食べられない物は、ありますか？', '«Taberarenai mono wa, arimasu ka?» Há algo que você não pode comer?'],
        A2: ['友だちに、卵が食べられない人はいますか？', 'Entre seus amigos, há alguém que não pode comer ovo?'],
        B1: ['友だちの中に、卵や小麦が食べられない人はいませんか？聞いてくださいね。', 'Há alguém entre seus amigos que não pode comer ovo ou trigo? Pode perguntar.'],
      }),
      // eco cruzado do fio omiyage: conversa sobre presentes com o Sota na estação
      diz('kenji', {
        A1: ['そうたさんに、会いましたね。', '«Sōta-san ni, aimashita ne.» Você encontrou o Sota, né?'],
        A2: ['そうたさんにお土産をあげましたね。', 'Você deu uma lembrança para o Sota, né?'],
        B1: ['駅のそうたさんにお土産をあげたと聞きましたよ。喜んでいました。', 'Soube que você deu uma lembrança para o Sota na estação. Ele ficou bem feliz.'],
      }, 'omiyage:sota'),
    ],
    choices: [
      { // errada: pergunta se o pão é feito de peixe (rótulo diz 卵と小麦); Kenji reformula com 卵を使っていますか e 原材料
        de: por('これは、魚ですか？', 'このパンは、魚ですか？', '原材料は、魚と肉ですか？'),
        pt: por('«Kore wa, sakana desu ka?» Isto é peixe?', 'Este pão é de peixe?', 'Os ingredientes são peixe e carne?'), ok: false,
        reply: [diz('kenji', {
          A1: ['いいえ、魚じゃないです！', '«Iie, sakana ja nai desu!» Não, não é peixe!'],
          A2: ['ちがいますよ、パンです！原材料を見てください。', 'Não é, é pão! Olhe a lista de ingredientes.'],
          B1: ['はは、魚じゃないですよ！原材料のところに、卵と小麦と書いてあります。', 'Haha, não é peixe! Na lista de ingredientes está escrito ovo e trigo.'],
        }), diz('kenji', {
          A1: ['卵を使っていますか？', '«Tamago o tsukatte imasu ka?» Usa ovo?'],
          A2: ['「卵を使っていますか」と聞いてみてください。', 'Tente perguntar: “Isto usa ovo?”.'],
          B1: ['「これは卵を使っていますか」と店員に聞いてください。', 'Pergunte ao atendente: “Isto usa ovo?”.'],
        })],
      },
      { // curiosidade: 原材料 + 小麦 na boca do jogador
        de: por('だんごの原材料は？小麦も入っていますか？', 'すみません、だんごの原材料に小麦も入っていますか？', 'けんじさん、このだんごの原材料に、小麦も入っていますか？'),
        pt: por('«Dango no genzairyō wa? Komugi mo haitte imasu ka?» Quais os ingredientes do dango? Tem trigo também?', 'Com licença, nos ingredientes do dango tem trigo também?', 'Kenji, nos ingredientes deste dango também entra trigo?'), ok: true, info: true,
        reply: [diz('kenji', {
          A1: ['このだんごは、小麦なしです。', '«Kono dango wa, komugi nashi desu.» Este dango não leva trigo.'],
          A2: ['このだんごはお米で、小麦は入っていませんよ。', 'Este dango é feito de arroz e não contém trigo.'],
          B1: ['このだんごには小麦が入っていません。原材料を見てください。', 'Este dango não contém trigo. Confira a lista de ingredientes.'],
        })],
      },
      { // certa: 卵を使っていますか + 卵 + 小麦 / 原材料 na boca do jogador; grava aji:kenji e manda ao Yūki
        de: por('だんごは卵を使っていますか？だんごにします。', 'すみません、このだんごは卵を使っていますか？だんごにします。', 'けんじさん、このだんごは卵を使っていますか？原材料を見て、だんごにします。'),
        pt: por('«Dango wa tamago o tsukatte imasu ka? Dango ni shimasu.» O dango leva ovo? Vou levar dango.', 'Com licença, este dango leva ovo? Vou levar dango.', 'Kenji, este dango leva ovo? Olhando os ingredientes, vou levar dango.'), ok: true,
        producoes: [
          'たまごをつかっていますか？このだんごをください。',
          'げんざいりょうに、たまごははいっていますか？だんごにします。',
          'こむぎとたまごをつかっていますか？だんごをください。',
          'これは卵を使っていますか？だんごを買います。',
        ],
        set: ['aji:kenji'], reward: { xp: 10, friend: 'Kenji', stat: { leitura: 1 } }, rewardOnce: 'aji:kenji:xp', effect: 'fechar',
        reply: [diz('kenji', {
          A1: ['卵なし！ユウキさんへどうぞ。', '«Tamago nashi! Yūki-san e dōzo.» Sem ovo! Leve para o Yūki.'],
          A2: ['だんごは卵なしです。ユウキさんとどうぞ。', 'O dango não tem ovo. Coma com o Yūki.'],
          B1: ['このだんごは卵を使っていませんよ。ユウキさんと食べてみてください。', 'Este dango não usa ovo. Experimente comer com o Yūki.'],
        })],
      },
    ],
  }

  // 3. Yūki (neto da Tanaka-san, ao lado da casa de chá): comentar aparência, experimentar e comentar depois de provar
  //    (おいしそうですね / 辛そう / そうです / てみます / 甘くておいしいです).
  const yuki_aji: DialogNode = {
    curriculo: [
      'ja.can.comentar-aparencia-da-comida',
      'ja.can.comentar-comida-depois-de-provar',
      'ja.gram.sou-aparencia',
      'ja.gram.te-miru',
      'ja.lex.おいしい',
      'ja.lex.だんご',
      'ja.lex.おちゃ',
    ],
    lines: [
      diz('yuki', {
        A1: ['こんにちは！ユウキです。', '«Konnichiwa! Yūki desu.» Olá! Sou o Yūki.'],
        A2: ['こんにちは！だんごを買って来たんですね。', 'Olá! Você trouxe dango, né?'],
        B1: ['こんにちは！けんじさんの店で、だんごを買って来たんですね。', 'Olá! Você trouxe dango do konbini do Kenji, né?'],
      }),
      diz('yuki', {
        A1: ['わあ、おいしそう！', '«Wā, oishisō!» Uau, parece gostoso!'],
        A2: ['わあ、おいしそうなだんごですね！', 'Uau, que dango com cara de gostoso!'],
        B1: ['わあ、とてもおいしそうなだんごですね！見るだけでうれしいです。', 'Uau, que dango com aparência deliciosa! Só de olhar já fico feliz.'],
      }),
      diz('yuki', {
        A1: ['わたしも、食べてみます。', '«Watashi mo, tabete mimasu.» Eu também vou experimentar.'],
        A2: ['おちゃといっしょに、食べてみますね。', 'Vou experimentar junto com o chá.'],
        B1: ['たなかさんのおちゃといっしょに、ひとつ食べてみますね。大阪の友だちにも話します。', 'Vou experimentar um junto com o chá da Tanaka-san. Vou contar aos amigos em Osaka também.'],
      }),
      diz('yuki', {
        A1: ['どうですか？おいしいですか？', '«Dō desu ka? Oishii desu ka?» Como está? Está gostoso?'],
        A2: ['あなたも食べてみてください。味はどうですか？', 'Experimente você também. Como está o sabor?'],
        B1: ['あなたもぜひ食べてみてください。食べてみて、味はどうですか？', 'Experimente você também, por favor. Depois de provar, o que achou do sabor?'],
      }),
      // eco cruzado do fio omiyage: parabéns à Aoi
      diz('yuki', {
        A1: ['あおいさんも、元気でしたね。', '«Aoi-san mo, genki deshita ne.» A Aoi também estava bem, né?'],
        A2: ['あおいさんの誕生日、よかったですね。', 'Foi legal o aniversário da Aoi, né?'],
        B1: ['お寺の前で、あおいさんに誕生日おめでとうと言ったと聞きましたよ。すてきですね。', 'Soube que você deu parabéns de aniversário à Aoi em frente ao templo. Que legal!'],
      }, 'omiyage:aoi'),
    ],
    choices: [
      { // errada: "bebo dango" — erro semântico claro; Yūki reformula com おいしそう / 食べてみます / 甘くておいしいです
        de: por('だんごを飲みます。', 'このだんごを、おちゃみたいに飲みます。', 'おちゃを食べて、だんごを飲みます。'),
        pt: por('«Dango o nomimasu.» Eu bebo dango.', 'Eu bebo este dango como se fosse chá.', 'Eu como chá e bebo dango.'), ok: false,
        reply: [diz('yuki', {
          A1: ['えっ？だんごは食べますよ！', '«E? Dango wa tabemasu yo!» Hã? Dango se come!'],
          A2: ['はは、だんごは食べますよ！', 'Haha, dango a gente come!'],
          B1: ['はは、おちゃは飲んで、だんごは食べるんですよ！食べてみてください。', 'Haha, chá se bebe e dango se come! Experimente comer.'],
        }), diz('yuki', {
          A1: ['「甘くておいしいです」！', '«"Amakute oishii desu"!» Diga “é doce e gostoso”!'],
          A2: ['「甘くておいしいです」と言ってみましょう。', 'Experimente dizer: “É doce e gostoso”.'],
          B1: ['「食べてみます。甘くておいしいです」と感想を言ってみましょう。', 'Experimente comentar: “Vou provar. É doce e gostoso”.'],
        })],
      },
      { // curiosidade: 辛そう + 飲んでみます na boca do jogador
        de: por('これは辛そうですか？おちゃも飲んでみます。', 'このだんごは辛そうですか？おちゃも飲んでみますね。', 'ユウキさん、このだんごは辛そうですか？たなかさんのおちゃも飲んでみますね。'),
        pt: por('«Kore wa karasō desu ka? Ocha mo nonde mimasu.» Isto parece apimentado? Vou experimentar o chá também.', 'Este dango parece apimentado? Vou experimentar o chá também.', 'Yūki, este dango parece apimentado? Vou experimentar o chá da Tanaka-san também.'), ok: true, info: true,
        reply: [diz('yuki', {
          A1: ['いいえ、辛くないです。甘いです！', '«Iie, karakunai desu. Amai desu!» Não, não é apimentado. É doce!'],
          A2: ['辛くないですよ。とても甘くて、おちゃに合います。', 'Não é apimentado, não. É bem doce e combina com o chá.'],
          B1: ['全然辛くないですよ。やさしい甘さで、あついおちゃとよく合います。', 'Não é nada apimentado. Tem um doce suave que combina muito bem com chá quente.'],
        })],
      },
      { // certa: おいしそうですね + 食べてみます + 甘くておいしいです na boca do jogador; fecha o fio aji
        de: por('おいしそうですね！食べてみます。甘くておいしいです！', 'わあ、おいしそうですね！だんごを食べてみます。甘くておいしいです！', 'このだんご、とてもおいしそうですね！さっそく食べてみます。甘くておいしいです！'),
        pt: por('«Oishisō desu ne! Tabete mimasu. Amakute oishii desu!» Parece gostoso! Vou experimentar. É doce e gostoso!', 'Uau, parece gostoso! Vou experimentar o dango. É doce e gostoso!', 'Este dango parece muito gostoso! Vou experimentar já. É doce e gostoso!'), ok: true,
        producoes: [
          'おいしそうですね！たべてみます。あまくておいしいです！',
          'だんごをたべてみます。あまくておいしいです。',
          'だんご、おいしそうですね。たべてみたら、あまくておいしいです！',
          'わあ、おいしそうですね！甘くておいしいです！',
        ],
        set: ['aji:yuki'], reward: { xp: 20, friend: 'Yūki', stat: { cultura: 1 } }, rewardOnce: 'aji:yuki:xp', effect: 'fechar',
        reply: [diz('yuki', {
          A1: ['よかった！また食べましょう！', '«Yokatta! Mata tabemashō!» Que bom! Vamos comer de novo!'],
          A2: ['よかった！たなかさんにも話しましょう。', 'Que bom! Vamos contar para a Tanaka-san também.'],
          B1: ['よかった！父と母にも、今日のだんごを話します。また食べましょう！', 'Que bom! Vou contar para meus pais sobre o dango de hoje. Vamos comer de novo!'],
        })],
      },
    ],
  }

  return { daiki_aji, kenji_aji, yuki_aji }
}

export const AJI: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando o Daiki já fechou o primeiro pedido na barraca (daiki:l06). */
export const FIO_AJI: Fio = {
  id: 'aji', titulo: 'Os sabores da rua', abre: 'daiki:l06',
  etapas: [
    { feito: 'aji:daiki', objetivo: 'Escolha com o Daiki o que comprar para levar na barraca', onde: 'Daiki, na barraca de comida do largo sul' },
    { feito: 'aji:kenji', objetivo: 'Pergunte sobre ingredientes e confira o rótulo no konbini do Kenji', onde: 'Kenji, no konbini' },
    { feito: 'aji:yuki', objetivo: 'Prove o dango com o Yūki e comente a aparência e o sabor', onde: 'Yūki, ao lado da casa de chá da Tanaka-san' },
  ],
}
