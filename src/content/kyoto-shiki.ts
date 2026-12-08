// Missão "As estações do templo" (fio `shiki` do caderno; issue #763). Gancho: depois da conversa sobre hobbies
// com a Aoi perto do banco do templo (Lição 11), o herói conta o que gosta de fazer e o que sabe fazer
// (趣味は〜することです / 〜のが好きです / ができます, Lição 2 do A2), conversa com o Yamada-san sobre a estação
// preferida no jardim do templo e a previsão do tempo (いちばん / になります / 晴れ・雨・でしょう, Lições 3 e 4
// do A2) e fecha com a Mika trocando experiências e vontades de viagem (もう行きましたか / 〜たことがありますか /
// 〜てみたい, Lições 8 e 10 do A2). Fato real: os jardins de templos em Kyoto mudam de cara a cada estação
// (cerejeiras na primavera, folhas vermelhas no outono) e combinam bem com uma ida a fontes termais (温泉).
// Paralela a `kara`, `matsuri` e `michi`. Moradores com ficha de conversa livre ficam de nó único.
// Só dados (T-06). Flags `shiki:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// A1: romaji Hepburn com mácron entre «» na glosa; A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Aoi (banco perto do templo): hobbies com verbo (V-ることです / V-るのが好きです / N ができます).
  const aoi_shiki: DialogNode = {
    curriculo: ['ja.can.falar-do-hobby-com-verbo', 'ja.gram.koto-desu', 'ja.gram.no-ga-suki', 'ja.gram.ga-dekimasu', 'ja.lex.お寺'],
    lines: [
      diz('aoi', {
        A1: ['こんにちは！また会いましたね。', '«Konnichiwa! Mata aimashita ne.» Olá! Nos encontramos de novo.'],
        A2: ['こんにちは！お寺の前で、また会いましたね。', 'Olá! Nos encontramos de novo na frente do templo.'],
        B1: ['こんにちは！お寺の前で、またお会いしましたね。', 'Olá! Nos encontramos de novo na frente do templo.'],
      }),
      diz('aoi', {
        A1: ['わたしの趣味は、本を読むことです。', '«Watashi no shumi wa, hon o yomu koto desu.» Meu hobby é ler livros.'],
        A2: ['わたしの趣味は、京都の本を読むことです。', 'Meu hobby é ler livros sobre Kyoto.'],
        B1: ['わたしの趣味は、古い京都の本を静かに読むことです。', 'Meu hobby é ler livros sobre a antiga Kyoto com calma.'],
      }),
      diz('aoi', {
        A1: ['お寺を見るのが好きです。', '«Otera o miru no ga suki desu.» Eu gosto de ver o templo.'],
        A2: ['休みの日に、お寺の庭を見るのが好きです。', 'Nos dias de folga, gosto de observar o jardim do templo.'],
        B1: ['休みの日に、お寺の庭を歩きながら見るのが好きなんです。', 'Nos dias de folga, eu gosto de caminhar observando o jardim do templo.'],
      }),
      diz('aoi', {
        A1: ['あなたは、何が好きですか？', '«Anata wa, nani ga suki desu ka?» De que você gosta?'],
        A2: ['あなたは、何をするのが好きですか？', 'O que você gosta de fazer?'],
        B1: ['あなたの趣味は何ですか？お寺のあたりで、何をするのが好きですか？', 'Qual é o seu hobby? O que você gosta de fazer por aqui perto do templo?'],
      }),
      // eco cruzado do fio michi: livros no 3º andar da loja do Sato-san
      diz('aoi', {
        A1: ['さとうさんの店に、本がありますね。', '«Satō-san no mise ni, hon ga arimasu ne.» Na loja do Sato tem livros, né?'],
        A2: ['さとうさんの店、3階に本がありますね。', 'Na loja do Sato tem livros no 3º andar, né?'],
        B1: ['さとうさんの店に行きましたね。3階の本を、こんど見に行きたいです。', 'Você foi à loja do Sato, né? Quero ir ver os livros do 3º andar da próxima vez.'],
      }, 'michi:sato'),
    ],
    choices: [
      { // errada: responde sobre beber chá ontem em vez de dizer o hobby; Aoi reformula com ことです / のが好きです
        de: por('きのう、おちゃを飲みました。', 'きのう、たなかさんの店でおちゃを飲みました。', 'きのう、たなかさんの店でだんごとおちゃを飲みました。'),
        pt: por('«Kinō, ocha o nomimashita.» Ontem eu tomei chá.', 'Ontem eu tomei chá na loja da Tanaka.', 'Ontem eu comi dango e tomei chá na loja da Tanaka.'), ok: false,
        reply: [diz('aoi', {
          A1: ['おちゃ！でも、いまは趣味の話です。', '«Ocha! Demo, ima wa shumi no hanashi desu.» Chá! Mas agora estamos falando de hobbies.'],
          A2: ['おちゃはおいしいですね。でも、趣味の話ですよ。', 'Chá é gostoso, né? Mas estamos falando de hobbies.'],
          B1: ['たなかさんのおちゃはおいしいですよね。でも、いまは趣味の話をしていますよ。', 'O chá da Tanaka é uma delícia, né? Mas agora estamos falando de hobbies.'],
        }), diz('aoi', {
          A1: ['趣味は、本を読むことです。', '«Shumi wa, hon o yomu koto desu.» Meu hobby é ler livros.'],
          A2: ['「趣味は本を読むことです」と言いますよ。', 'A gente diz: “Meu hobby é ler livros”.'],
          B1: ['「趣味は写真を撮ることです」「お寺を見るのが好きです」のように言ってみてください。', 'Tente dizer algo como: “Meu hobby é tirar fotos” ou “Gosto de ver o templo”.'],
        }), diz('aoi', {
          A1: ['見るのが好きです、ですね。', '«Miru no ga suki desu, desu ne.» É “gosto de ver”, né?'],
          A2: ['「お寺を見るのが好きです」もいいですよ。', '“Gosto de ver o templo” também fica ótimo.'],
          B1: ['できることも、ぜひ教えてください。', 'Conte também o que você sabe fazer, por favor.'],
        })],
      },
      { // curiosidade: ができます + のが好きです na boca do jogador
        de: por('あおいさんは、音楽ができますか？本を読むのが好きですか？', 'あおいさんは、音楽ができますか？毎日、本を読むのが好きですか？', 'あおいさんは、何か音楽ができますか？お寺で本を読むのが好きですか？'),
        pt: por('«Aoi-san wa, ongaku ga dekimasu ka? Hon o yomu no ga suki desu ka?» Aoi, você sabe música? Você gosta de ler livros?', 'Aoi, você sabe música? Gosta de ler livros todo dia?', 'Aoi, você toca ou faz alguma música? Gosta de ler livros no templo?'), ok: true, info: true,
        reply: [diz('aoi', {
          A1: ['はい、音楽が少しできます。', '«Hai, ongaku ga sukoshi dekimasu.» Sim, sei um pouco de música.'],
          A2: ['少しだけできます。本を読むのが好きです。', 'Sei só um pouquinho. Gosto de ler livros.'],
          B1: ['少しだけできますよ。でも、やっぱりお寺の前で本を読むのが好きですね。', 'Sei só um pouquinho. Mas, no fim das contas, gosto mesmo é de ler em frente ao templo.'],
        }), diz('aoi', {
          A1: ['本を読むのが好きです。', '«Hon o yomu no ga suki desu.» Eu gosto de ler livros.'],
          A2: ['静かな時間が好きなんです。', 'Eu gosto do tempo silencioso.'],
          B1: ['お寺の前は、静かでいいですよ。', 'A frente do templo é silenciosa e agradável.'],
        })],
      },
      { // certa: 趣味は〜することです + ことです + のが好きです + ができます na boca do jogador; grava shiki:aoi e manda ao Yamada
        de: por('趣味は写真を撮ることです。お寺を見るのが好きです。日本語ができます。', 'わたしの趣味は写真を撮ることです。お寺を見るのが好きです。日本語が少しできます。', 'わたしの趣味は京都の写真を撮ることです。お寺を見るのが好きで、日本語も少しできます。'),
        pt: por('«Shumi wa shashin o toru koto desu. Otera o miru no ga suki desu. Nihongo ga dekimasu.» Meu hobby é tirar fotos. Gosto de ver o templo. Sei japonês.', 'Meu hobby é tirar fotos. Gosto de ver o templo. Sei um pouco de japonês.', 'Meu hobby é tirar fotos de Kyoto. Gosto de ver o templo e também sei um pouco de japonês.'), ok: true,
        producoes: por(
          ['趣味は写真を撮ることです。', 'お寺を見るのが好きです。', '日本語ができます。', 'しゅみはしゃしんをとることです。', 'おてらをみるのがすきです。'],
          ['趣味は写真を撮ることです。', 'お寺を見るのが好きです。', '日本語が少しできます。', 'しゅみはしゃしんをとることです。', 'おてらをみるのがすきです。'],
          ['趣味は写真を撮ることです。', 'お寺を見るのが好きです。', '日本語も少しできます。', 'しゅみはしゃしんをとることです。', 'おてらをみるのがすきです。'],
        ),
        set: ['shiki:aoi'], reward: { xp: 10, friend: 'Aoi', stat: { cultura: 1 } }, rewardOnce: 'shiki:aoi:xp', effect: 'fechar',
        reply: [diz('aoi', {
          A1: ['すごい！つぎは、やまださんです。', '«Sugoi! Tsugi wa, Yamada-san desu.» Incrível! O próximo é o Yamada-san.'],
          A2: ['いいですね！つぎは、やまださんに聞いてください。', 'Que legal! A seguir, pergunte ao Yamada-san.'],
          B1: ['すてきですね！お寺がいちばんきれいな季節を、やまださんに聞いてみてください。', 'Que legal! Pergunte ao Yamada-san em que estação o templo fica mais bonito.'],
        })],
      },
    ],
  }

  // 2. Yamada-san (zelador do templo; capítulo antes: true condicionado a ['yamada:c1', 'shiki:aoi']):
  //    estação preferida (いちばん / から / になります) e previsão do tempo (晴れ / 雨 / でしょう).
  //    Atenção a kyoto-licoes-17-18.test.ts: errada reformula com forma de curriculo; « só no A1; A1 < A2 < B1 em lines.
  const yamada_shiki: DialogNode = {
    curriculo: ['ja.can.dizer-estacao-preferida', 'ja.gram.ichiban', 'ja.gram.ni-naru', 'ja.can.entender-previsao-do-tempo', 'ja.gram.deshou', 'ja.lex.にぎやか'],
    lines: [
      diz('yamada', {
        A1: ['こんにちは！あおいさんから聞きました。', '«Konnichiwa! Aoi-san kara kikimashita.» Olá! A Aoi me contou.'],
        A2: ['こんにちは！あおいさんから、写真のことを聞きましたよ。', 'Olá! A Aoi me contou sobre as suas fotos.'],
        B1: ['こんにちは！あおいさんから、お寺の写真を見るのが好きだと聞きましたよ。', 'Olá! A Aoi me contou que você gosta de ver fotos do templo.'],
      }),
      diz('yamada', {
        A1: ['京都は、春と秋がきれいです。', '«Kyōto wa, haru to aki ga kirei desu.» Em Kyoto, a primavera e o outono são bonitos.'],
        A2: ['京都のお寺は、春になると花がとてもきれいになります。', 'No templo de Kyoto, quando chega a primavera, as flores ficam muito bonitas.'],
        B1: ['京都のお寺は、春になると花が咲いて、とてもきれいになりますし、にぎやかになります。', 'No templo de Kyoto, quando chega a primavera, as flores abrem e tudo fica muito bonito e animado.'],
      }),
      diz('yamada', {
        A1: ['あしたは、雨じゃないでしょう。', '«Ashita wa, ame ja nai deshō.» Amanhã não deve chover.'],
        A2: ['あしたは雨じゃなくて、いい天気でしょう。', 'Amanhã não deve chover, o tempo deve ficar bom.'],
        B1: ['さっき見たテレビでは、あしたは雨じゃなくて、朝からいい晴れでしょう。', 'Pelo que vi há pouco na TV, amanhã não deve chover, deve fazer um belo sol desde cedo.'],
      }),
      diz('yamada', {
        A1: ['春と秋、どちらがいちばん好きですか？', '«Haru to aki, dochira ga ichiban suki desu ka?» Primavera ou outono, de qual você mais gosta?'],
        A2: ['春、夏、秋、冬の中で、どの季節がいちばん好きですか？', 'Entre primavera, verão, outono e inverno, de qual estação você mais gosta?'],
        B1: ['お寺を見るなら、あなたはどの季節がいちばん好きですか？理由も教えてください。', 'Para visitar o templo, de qual estação você mais gosta? Conte também o motivo, por favor.'],
      }),
      // eco cruzado do fio michi: o papel da plaina com o Ren
      diz('yamada', {
        A1: ['れんさんと話しましたね。', '«Ren-san to hanashimashita ne.» Você conversou com o Ren, né?'],
        A2: ['れんさんと、かんなの話をしましたね。', 'Você conversou com o Ren sobre a plaina, né?'],
        B1: ['れんさんと古い紙の話をしましたね。お寺の木にも、いいかんなが大事ですよ。', 'Você conversou com o Ren sobre o papel antigo, né? Uma boa plaina é essencial para a madeira do templo também.'],
      }, 'michi:ren'),
    ],
    choices: [
      { // errada: diz que vai nevar amanhã; Yamada reformula com でしょう e いちばん (satisfaz kyoto-licoes-17-18.test.ts)
        de: por('あしたは、雪です。', 'あしたは、朝から雪が降りますよ。', '天気はわかりませんが、あしたはきっと雪です。'),
        pt: por('«Ashita wa, yuki desu.» Amanhã vai nevar.', 'Amanhã vai nevar desde cedo.', 'Não sei o tempo, mas amanhã com certeza vai nevar.'), ok: false,
        reply: [diz('yamada', {
          A1: ['雪？いいえ、雨じゃないでしょう。', '«Yuki? Iie, ame ja nai deshō.» Neve? Não, não deve chover.'],
          A2: ['雪じゃありませんよ。あしたはいい天気でしょう。', 'Não vai nevar. Amanhã o tempo deve ficar bom.'],
          B1: ['いいえ、雪は降りませんよ。あしたは晴れでしょう。', 'Não, não vai nevar. Amanhã deve fazer sol.'],
        }), diz('yamada', {
          A1: ['どの時がいちばん好きですか？', '«Dono toki ga ichiban suki desu ka?» De que época você mais gosta?'],
          A2: ['「春がいちばん好きです」と教えてくれますか？', 'Pode me dizer “Gosto mais da primavera”?'],
          B1: ['「春がいちばん好きです。きれいになりますから」のように教えてください。', 'Me conte algo como “Gosto mais da primavera, porque fica bonito”.'],
        })],
      },
      { // curiosidade: 晴れ / 雨 / でしょう / になります / にぎやか na boca do jogador
        de: por('あしたは、晴れでしょう？雨じゃないですね。にぎやかになりますか？', 'あしたは雨じゃなくて、晴れでしょう？お寺はにぎやかになりますか？', 'やまださん、あしたは雨じゃなくて晴れでしょう？お寺の庭もにぎやかになりますか？'),
        pt: por('«Ashita wa, hare deshō? Ame ja nai desu ne. Nigiyaka ni narimasu ka?» Amanhã deve fazer sol, né? Não vai chover. Vai ficar animado?', 'Amanhã não vai chover, deve fazer sol, né? O templo vai ficar animado?', 'Yamada-san, amanhã não deve chover, deve fazer sol, né? O jardim do templo também vai ficar animado?'), ok: true, info: true,
        reply: [diz('yamada', {
          A1: ['はい、雨じゃないでしょう。', '«Hai, ame ja nai deshō.» Sim, não deve chover.'],
          A2: ['ええ、いい天気でしょう。お寺もにぎやかになりますよ。', 'Sim, o tempo deve ficar bom. O templo também fica animado.'],
          B1: ['ええ、雨は降らずに晴れでしょう。晴れの日は人が多くて、にぎやかになりますよ。', 'Sim, não deve chover e vai fazer sol. Em dias de sol vem muita gente e fica bem animado.'],
        }), diz('yamada', {
          A1: ['お寺は、にぎやかになりますよ。', '«Otera wa, nigiyaka ni narimasu yo.» O templo fica animado.'],
          A2: ['みんな、花を見に来ますよ。', 'Todo mundo vem ver as flores.'],
          B1: ['カメラを持って来る人も、たくさんいますよ。', 'Também vem muita gente trazendo câmera.'],
        })],
      },
      { // certa: いちばん + になります + から na boca do jogador; grava shiki:yamada e manda à Mika
        de: por('春がいちばん好きです。きれいになりますから。', 'わたしは春がいちばん好きです。お寺がきれいになりますから。', 'わたしは春がいちばん好きです。花が咲いて、お寺がとてもきれいになりますから。'),
        pt: por('«Haru ga ichiban suki desu. Kirei ni narimasu kara.» Eu gosto mais da primavera. Porque fica bonito.', 'Eu gosto mais da primavera. Porque o templo fica bonito.', 'Eu gosto mais da primavera. Porque as flores abrem e o templo fica muito bonito.'), ok: true,
        producoes: por(
          ['春がいちばん好きです。', 'きれいになりますから。', '秋がいちばん好きです。', 'はるがいちばんすきです。', 'はるがいちばんすきです。きれいになりますから。'],
          ['春がいちばん好きです。', 'きれいになりますから。', '秋がいちばん好きです。', 'はるがいちばんすきです。', 'はるがいちばんすきです。きれいになりますから。'],
          ['春がいちばん好きです。', 'きれいになりますから。', '秋がいちばん好きです。', 'はるがいちばんすきです。', 'はるがいちばんすきです。きれいになりますから。'],
        ),
        set: ['shiki:yamada'], reward: { xp: 10, friend: 'Yamada', stat: { cultura: 1 } }, rewardOnce: 'shiki:yamada:xp', effect: 'fechar',
        reply: [diz('yamada', {
          A1: ['いいですね！つぎは、みかさんです。', '«Ii desu ne! Tsugi wa, Mika-san desu.» Que bom! A próxima é a Mika.'],
          A2: ['いいですね！つぎは、みかさんと話してください。', 'Que bom! A seguir, converse com a Mika.'],
          B1: ['いいですね！旅行や温泉が好きなみかさんにも、ぜひ話してみてください。', 'Que bom! Conte isso para a Mika também, que adora viagens e fontes termais.'],
        })],
      },
    ],
  }

  // 3. Mika (amiga do Yamada-san; capítulo antes: true condicionado a ['mika:c1', 'shiki:yamada']):
  //    convidar por experiência (もう行きましたか / 〜たことがありますか) e querer experimentar (〜てみたい).
  //    Atenção a kyoto-licoes-17-18.test.ts: errada reformula com forma de curriculo; « só no A1; A1 < A2 < B1 em lines.
  const mika_shiki: DialogNode = {
    curriculo: ['ja.can.convidar-por-experiencia', 'ja.gram.ta-koto-ga-aru', 'ja.gram.te-mitai', 'ja.lex.おちゃ'],
    lines: [
      diz('mika', {
        A1: ['こんにちは！やまださんから聞きました。', '«Konnichiwa! Yamada-san kara kikimashita.» Olá! O Yamada-san me contou.'],
        A2: ['こんにちは！やまださんから、季節のことを聞きましたよ。', 'Olá! O Yamada-san me contou sobre as estações.'],
        B1: ['こんにちは！やまださんから、春は京都がいちばん好きだと聞きましたよ。', 'Olá! O Yamada-san me contou que na primavera você gosta mais de Kyoto.'],
      }),
      diz('mika', {
        A1: ['お寺の庭に、もう行きましたか？', '«Otera no niwa ni, mō ikimashita ka?» Você já foi ao jardim do templo?'],
        A2: ['春、お寺の庭にもう行きましたか？きれいですよ。', 'Na primavera, você já foi ao jardim do templo? É bonito.'],
        B1: ['春は、お寺の庭にもう行きましたか？写真を撮ったことがありますか？', 'Na primavera, você já foi ao jardim do templo? Já tirou fotos lá?'],
      }),
      diz('mika', {
        A1: ['温泉に入ったことがあります。', '«Onsen ni haitta koto ga arimasu.» Eu já entrei em uma fonte termal.'],
        A2: ['京都の近くの温泉に入ったことがあります。', 'Eu já entrei em uma fonte termal perto de Kyoto.'],
        B1: ['京都の近くの温泉に入ったことがあります。あとでおちゃも飲みましたよ。', 'Eu já entrei em uma fonte termal perto de Kyoto. Depois tomei chá também.'],
      }),
      diz('mika', {
        A1: ['こんど、何をしてみたいですか？', '«Kondo, nani o shite mitai desu ka?» O que você quer experimentar da próxima vez?'],
        A2: ['あなたは、日本でどんなことをしてみたいですか？', 'Que tipo de coisa você quer experimentar no Japão?'],
        B1: ['あなたは、京都や日本で、こんどどんなことをしてみたいですか？いっしょに話しましょう。', 'E você, que tipo de coisa quer experimentar em Kyoto ou no Japão? Vamos conversar.'],
      }),
      // eco cruzado do fio michi: telefonema da Naoko
      diz('mika', {
        A1: ['なおこさんと話しましたね。', '«Naoko-san to hanashimashita ne.» Você falou com a Naoko, né?'],
        A2: ['なおこさんから聞きました。電話できましたね。', 'A Naoko me contou. Você conseguiu ligar, né?'],
        B1: ['なおこさんから聞きましたよ。電話で上手にATMの道を聞いたんですね。', 'A Naoko me contou. Você pediu o caminho do caixa eletrônico muito bem por telefone, né?'],
      }, 'michi:naoko'),
    ],
    choices: [
      { // errada: "comi uma fonte termal ontem" — erro semântico claro; Mika reformula com たことがあります e てみたい (satisfaz kyoto-licoes-17-18.test.ts)
        de: por('きのう、温泉を食べました。', 'きのう、京都の温泉を食べましたよ。', 'きのう、お寺の前で温泉を食べました。'),
        pt: por('«Kinō, onsen o tabemashita.» Ontem eu comi uma fonte termal.', 'Ontem eu comi uma fonte termal de Kyoto.', 'Ontem eu comi uma fonte termal na frente do templo.'), ok: false,
        reply: [diz('mika', {
          A1: ['えっ？温泉は食べませんよ！', '«E? Onsen wa tabemasen yo!» Hã? Fonte termal não se come!'],
          A2: ['えっ？温泉は食べ物じゃありませんよ！入ります。', 'Hã? Fonte termal não é comida! A gente entra nela.'],
          B1: ['はは、温泉は食べ物じゃありませんよ！ゆっくり入るものです。', 'Haha, fonte termal não é comida! É um lugar onde a gente entra para relaxar.'],
        }), diz('mika', {
          A1: ['温泉に入ったことがあります。', '«Onsen ni haitta koto ga arimasu.» Já entrei em uma fonte termal.'],
          A2: ['「温泉に入ったことがあります」と言いますよ。', 'A gente diz: “Já entrei em uma fonte termal”.'],
          B1: ['「お寺を見たことがあります。こんど温泉に入ってみたいです」のように言ってみてください。', 'Tente dizer: “Já vi o templo. Da próxima vez quero experimentar entrar numa fonte termal”.'],
        }), diz('mika', {
          A1: ['入ってみたいです、ですね。', '«Haitte mitai desu, desu ne.» E “quero experimentar entrar”, né?'],
          A2: ['「入ってみたいです」も言ってみましょう。', 'Experimente dizer também “quero experimentar entrar”.'],
          B1: ['やってみたいことも、ぜひ教えてください。', 'Conte também o que você quer experimentar, por favor.'],
        })],
      },
      { // curiosidade: もう行きましたか + たことがあります + おちゃ na boca do jogador
        de: por('みかさんは、もう行きましたか？そこでおちゃを飲んだことがありますか？', 'みかさんは、その温泉にもう行きましたか？おちゃも飲んだことがありますか？', 'みかさんは、春のお寺にもう行きましたか？庭でおちゃを飲んだことがありますか？'),
        pt: por('«Mika-san wa, mō ikimashita ka? Soko de ocha o nonda koto ga arimasu ka?» Mika, você já foi? Já tomou chá lá?', 'Mika, você já foi a essa fonte termal? Já tomou chá lá também?', 'Mika, você já foi ao templo na primavera? Já tomou chá no jardim?'), ok: true, info: true,
        reply: [diz('mika', {
          A1: ['はい、もう行きました。', '«Hai, mō ikimashita.» Sim, já fui.'],
          A2: ['はい、もう行きましたよ。とてもよかったです。', 'Sim, já fui. Foi muito bom.'],
          B1: ['ええ、もう何度か行きましたよ。花を見ながら飲んだおちゃが忘れられません。', 'Sim, já fui várias vezes. Não esqueço o chá que tomei olhando as flores.'],
        }), diz('mika', {
          A1: ['飲んだことがあります。', '«Nonda koto ga arimasu.» Já tomei lá.'],
          A2: ['温泉のあとのおちゃは最高でした。', 'O chá depois da fonte termal foi ótimo.'],
          B1: ['あなたも、こんどぜひ飲んでみてください。', 'Da próxima vez, experimente tomar você também.'],
        })],
      },
      { // certa: たことがあります + てみたい na boca do jogador; fecha o fio shiki
        de: por('お寺を見たことがあります。こんど、温泉に入ってみたいです。', '京都のお寺を見たことがあります。こんど、温泉に入ってみたいです。', 'お寺の庭は見たことがあります。こんどは、温泉に入って、おちゃも飲んでみたいです。'),
        pt: por('«Otera o mita koto ga arimasu. Kondo, onsen ni haitte mitai desu.» Já vi o templo. Da próxima vez, quero experimentar entrar numa fonte termal.', 'Já vi o templo de Kyoto. Da próxima vez, quero experimentar entrar numa fonte termal.', 'Já vi o jardim do templo. Da próxima vez, quero experimentar entrar numa fonte termal e tomar chá também.'), ok: true,
        producoes: por(
          ['お寺を見たことがあります。', '温泉に入ってみたいです。', 'お寺に行ったことがあります。', 'おてらをみたことがあります。', 'おんせんにはいってみたいです。'],
          ['お寺を見たことがあります。', '温泉に入ってみたいです。', 'お寺に行ったことがあります。', 'おてらをみたことがあります。', 'おんせんにはいってみたいです。'],
          ['お寺を見たことがあります。', '温泉に入ってみたいです。', 'お寺の庭を見たことがあります。', 'おてらをみたことがあります。', 'おんせんにはいってみたいです。'],
        ),
        set: ['shiki:mika'], reward: { xp: 20, friend: 'Mika', stat: { cultura: 1 } }, rewardOnce: 'shiki:mika:xp', effect: 'fechar',
        reply: [diz('mika', {
          A1: ['いいですね！こんど、いっしょに行きましょう！', '«Ii desu ne! Kondo, issho ni ikimashō!» Que legal! Vamos juntos da próxima vez!'],
          A2: ['いいですね！こんど、いっしょに温泉に行きましょう！', 'Que legal! Vamos juntos à fonte termal da próxima vez!'],
          B1: ['すてきですね！春は京都のあと、いっしょに温泉とおちゃを楽しみましょう！', 'Maravilha! Na primavera, depois de Kyoto, vamos curtir juntos a fonte termal e o chá!'],
        })],
      },
    ],
  }

  return { aoi_shiki, yamada_shiki, mika_shiki }
}

export const SHIKI: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando a Aoi já conversou sobre hobbies (aoi:l11). */
export const FIO_SHIKI: Fio = {
  id: 'shiki', titulo: 'As estações do templo', abre: 'aoi:l11',
  etapas: [
    { feito: 'shiki:aoi', objetivo: 'Conte à Aoi qual é o seu hobby e o que você gosta de fazer', onde: 'Aoi, perto do banco do templo' },
    { feito: 'shiki:yamada', objetivo: 'Diga ao Yamada-san de qual estação você mais gosta no templo', onde: 'Yamada-san, zelador do templo' },
    { feito: 'shiki:mika', objetivo: 'Conte à Mika o que você já visitou e o que quer experimentar', onde: 'Mika, amiga do Yamada-san' },
  ],
}
