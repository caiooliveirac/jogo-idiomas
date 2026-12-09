// Currículo de japonês (Kyoto). Sequência: Irodori Starter (A1) e Elementary 1 (A2), Japan Foundation.
// Cruzamento: JLPT N5. O JLPT não publica listas de vocabulário/gramática desde 2010: toda associação
// a seção do exame é leitura nossa (`interpretacao: true`). Fontes conferidas na web em 07/12/2026.
// Títulos em português são nossos; exemplos em japonês são frases comuns, não texto das fontes.
import type { CurriculoIdioma, RefExame } from '../../core/curriculo.ts'
import type { Skill } from '../../core/pedagogia.ts'
import { item, montar, type Licao } from './_montar.ts'

const N5 = (secao: string, nota?: string): RefExame => ({ exame: 'JLPT', nivel: 'N5', secao, interpretacao: true, ...(nota ? { nota } : {}) })
const VOC = '言語知識（文字・語彙）', GRA = '言語知識（文法）・読解', LER = '言語知識（文法）・読解 › 読解', OUV = '聴解'
const exameCanN5 = (h: Skill[]): RefExame[] | undefined => {
  const r: RefExame[] = []
  if (h.includes('escuta')) r.push(N5(OUV))
  if (h.includes('leitura')) r.push(N5(LER))
  if (!r.length) return [N5('—', 'o JLPT não avalia fala nem escrita: conta para a viagem, não para a prova')]
  return r
}

// Irodori Starter (A1): 18 lições; can-dos numerados dentro da lição como no sumário oficial.
const starter: Licao[] = [
  { secao: 'Lesson 1', can: [
    ['cumprimentar', 'fe', 'Cumprimentar quem encontra (manhã, tarde, noite)', ['こんにちは', 'おはようございます', 'こんばんは'], ['konnichiwa', 'ohayō gozaimasu', 'konbanwa'], true],
    ['despedir-se', 'fe', 'Despedir-se ao sair de um lugar', ['さようなら', 'お先に失礼します', 'じゃあね'], ['sayōnara', 'osaki ni shitsurei shimasu', 'jā ne'], true],
    ['agradecer-e-desculpar', 'fe', 'Agradecer e pedir desculpas', ['ありがとうございます', 'ありがとう', 'すみません', 'ごめんなさい'], ['arigatō gozaimasu', 'arigatō', 'sumimasen', 'gomen nasai'], true],
    ['entender-figurinhas', 'l', 'Entender figurinhas de mensagem com cumprimento ou agradecimento', ['おはよう', 'ありがとう', 'おつかれさま'], ['ohayō', 'arigatō', 'otsukaresama']],
  ], esc: { slug: 'hiragana', titulo: 'Ler e escrever hiragana', formas: ['あいうえお', 'かきくけこ', 'さしすせそ'], romanizacao: ['a i u e o', 'ka ki ku ke ko', 'sa shi su se so'] } },
  { secao: 'Lesson 2', can: [
    ['pedir-para-repetir', 'fe', 'Pedir para repetir quando não entendeu', ['もういちど、おねがいします', 'ゆっくり、おねがいします', 'すみません、わかりません'], ['mō ichido, onegai shimasu', 'yukkuri, onegai shimasu', 'sumimasen, wakarimasen'], true],
    ['dizer-que-linguas-fala', 'fe', 'Dizer se fala japonês e perguntar que línguas o outro fala', ['日本語、できますか', 'すこしできます', 'ポルトガル語'], ['nihongo, dekimasu ka', 'sukoshi dekimasu', 'porutogarugo']],
    ['perguntar-como-se-diz', 'fe', 'Perguntar como se diz algo em japonês', ['日本語で何と言いますか'], ['nihongo de nan to iimasu ka'], true],
  ], esc: { slug: 'katakana', titulo: 'Ler e escrever katakana (palavras estrangeiras, nomes)', formas: ['アイウエオ', 'カキクケコ', 'コーヒー', 'ブラジル'], romanizacao: ['a i u e o', 'ka ki ku ke ko', 'kōhī', 'burajiru'] } },
  { secao: 'Lesson 3', can: [
    ['apresentar-se', 'f', 'Apresentar-se com nome e país ou cidade de origem', ['はじめまして', 'わたしは〜です', 'よろしくおねがいします'], ['hajimemashite', 'watashi wa ~ desu', 'yoroshiku onegai shimasu'], true],
    ['escrever-nome-em-cracha', 'w', 'Escrever nome e país num crachá'],
    ['perguntar-origem', 'fe', 'Perguntar e responder nome e origem ao conhecer alguém', ['ご出身は', 'どちらからですか', 'ブラジルから来ました'], ['goshusshin wa', 'dochira kara desu ka', 'burajiru kara kimashita'], true],
    ['preencher-formulario', 'w', 'Preencher formulário com nome, nacionalidade e data de nascimento', undefined, undefined, true],
  ], gram: [
    ['desu', 'N です / N1 は N2 です: dizer o que algo ou alguém é', ['です', 'は'], ['desu', 'wa']],
    ['kara-kimashita', '[lugar] から来ました: dizer de onde veio', ['から来ました'], ['kara kimashita']],
    ['n-wa-pergunta', 'N は？: perguntar só com o tema', ['は？'], ['wa?']],
    ['ka-pergunta', 'Frase + か: pergunta de sim ou não', ['ですか'], ['desu ka']],
    ['mo', 'N も: "também"', ['も'], ['mo']],
    ['ja-nai-desu', 'N じゃないです: negar com substantivo', ['じゃないです', 'じゃありません'], ['ja nai desu', 'ja arimasen']],
  ], esc: { slug: 'kanji-a1-l03', titulo: 'Kanji: nome, país, eu', formas: ['名前', '国', '私'], romanizacao: ['namae', 'kuni', 'watashi'] } },
  { secao: 'Lesson 4', can: [
    ['entender-apresentacao-da-familia', 'e', 'Ouvir uma família sendo apresentada e saber quem é quem'],
    ['dizer-onde-mora-e-idade', 'fe', 'Perguntar e dizer onde mora e quantos anos tem', ['〜に住んでいます', '何歳ですか', '〜歳です'], ['~ ni sunde imasu', 'nansai desu ka', '~ sai desu']],
    ['perguntar-sobre-foto', 'fe', 'Perguntar e responder sobre uma foto ("quem é?")', ['だれですか', 'これは何ですか'], ['dare desu ka', 'kore wa nan desu ka']],
    ['ler-post-de-amigo', 'l', 'Ler post curto de amigo em rede social, com ajuda da foto'],
  ], gram: [
    ['to-e', 'N1 と N2: "e" entre substantivos', ['と'], ['to']],
    ['interrogativos', 'Palavra interrogativa + ですか (何、だれ、どこ、何歳)', ['何', 'だれ', 'どこ', 'いつ'], ['nan/nani', 'dare', 'doko', 'itsu']],
    ['ni-sunde-imasu', '[lugar] に住んでいます: onde mora', ['に住んでいます'], ['ni sunde imasu']],
    ['no-posse', 'N1 の N2: posse e relação', ['の'], ['no']],
  ], esc: { slug: 'kanji-a1-l04', titulo: 'Kanji: pai, mãe, filho, Japão', formas: ['父', '母', '子ども', '日本'], romanizacao: ['chichi', 'haha', 'kodomo', 'nihon'] } },
  { secao: 'Lesson 5', can: [
    ['falar-de-gostos', 'fe', 'Dizer de que comidas gosta e não gosta', ['〜が好きです', '〜は好きじゃないです'], ['~ ga suki desu', '~ wa suki ja nai desu'], true],
    ['gostos-comida-japonesa', 'fe', 'Perguntar e responder sobre comida japonesa de que gosta ou não, recusando com educação', ['ちょっと…', 'わさびはちょっと'], ['chotto…', 'wasabi wa chotto'], true],
    ['aceitar-bebida', 'fe', 'Responder quando oferecem bebida, dizendo o que quer', ['いかがですか', 'のみますか', 'いただきます'], ['ikaga desu ka', 'nomimasu ka', 'itadakimasu'], true],
    ['falar-do-cafe-da-manha', 'fe', 'Perguntar e dizer o que come no café da manhã', ['朝ご飯', 'あまり食べません'], ['asagohan', 'amari tabemasen']],
    ['postar-foto-de-comida', 'w', 'Escrever legenda simples para foto de comida'],
  ], gram: [
    ['ga-suki', 'N が好きです / N は好きじゃないです: gostar e não gostar', ['が好きです', '好きじゃないです'], ['ga suki desu', 'suki ja nai desu']],
    ['wa-chotto', 'N はちょっと…: recusar sem dizer "não"', ['はちょっと'], ['wa chotto']],
    ['masu', 'V-ます e forma de dicionário em perguntas', ['ます', 'ますか'], ['masu', 'masu ka']],
    ['wo-objeto', 'N を V-ます: objeto direto', ['を'], ['o']],
    ['masen', 'V-ません / V-ないです: negação do verbo', ['ません', 'ないです'], ['masen', 'nai desu']],
    ['frequencia-basica', 'いつも / よく / あまり〜ません: frequência', ['いつも', 'よく', 'あまり'], ['itsumo', 'yoku', 'amari']],
  ], esc: { slug: 'kanji-a1-l05', titulo: 'Kanji: água, comer, beber', formas: ['水', '食べます', '飲みます'], romanizacao: ['mizu', 'tabemasu', 'nomimasu'] } },
  { secao: 'Lesson 6', can: [
    ['ler-cardapio-fast-food', 'l', 'Ler cardápio de lanchonete e ver o que tem', undefined, undefined, true],
    ['pedir-em-lanchonete', 'fe', 'Fazer pedido em lanchonete (comer aqui ou levar)', ['店内で', '持ち帰りで'], ['tennai de', 'mochikaeri de'], true],
    ['escolher-prato', 'fe', 'Dizer o que vai comer quando come com outras pessoas', ['〜にします'], ['~ ni shimasu']],
    ['pedir-comida', 'fe', 'Pedir comida em restaurante e pedir prato ou copo', ['〜をください', '〜、おねがいします', 'おさら、ください', '〜、お願いします'], ['~ o kudasai', '~, onegai shimasu', 'osara, kudasai'], true],
    ['ler-letreiros-de-restaurante', 'l', 'Ler letreiros e entender que tipo de restaurante é', undefined, undefined, true],
  ], gram: [
    ['onegaishimasu-kudasai', 'N、おねがいします / N、ください: pedir', ['おねがいします', 'ください', 'お願いします'], ['onegai shimasu', 'kudasai']],
    ['ni-shimasu', 'N にします: escolher', ['にします'], ['ni shimasu']],
    ['contar-no-pedido', 'N、[número] ください: pedir quantidade (ひとつ、ふたつ…)', ['ひとつ', 'ふたつ', 'みっつ'], ['hitotsu', 'futatsu', 'mittsu']],
    ['arimasu-ka', 'N（は）ありますか: perguntar se tem', ['ありますか'], ['arimasu ka']],
  ], esc: { slug: 'kanji-a1-l06', titulo: 'Kanji: peixe, carne, gostar', formas: ['魚', '肉', '好き'], romanizacao: ['sakana', 'niku', 'suki'] } },
  { secao: 'Lesson 7', can: [
    ['entender-tour-pela-casa', 'e', 'Entender explicação simples ao conhecer uma casa'],
    ['perguntar-o-que-a-casa-tem', 'fe', 'Perguntar se a casa ou quarto tem o que precisa', ['〜はありますか'], ['~ wa arimasu ka'], true],
    ['descrever-casa', 'fe', 'Dizer onde mora e como é a casa', ['ちょっとせまいです', 'ひろいです'], ['chotto semai desu', 'hiroi desu']],
    ['falar-tipo-de-moradia', 'fe', 'Perguntar e responder em que tipo de moradia vive', ['アパート', 'マンション'], ['apāto', 'manshon']],
    ['ler-botoes-de-aparelhos', 'l', 'Ler botões de aparelhos (controle do ar-condicionado, máquina de lavar)', undefined, undefined, true],
  ], gram: [
    ['koko-wa', 'ここは [lugar] です: apresentar um cômodo ou lugar', ['ここは'], ['koko wa']],
    ['ni-ga-arimasu', '[lugar] に N があります: existência de coisas', ['にあります', 'があります'], ['ni arimasu', 'ga arimasu']],
    ['arimasen', '（N は）ありません / ないです: não ter', ['ありません'], ['arimasen']],
    ['adjetivos-na-i', 'Adjetivos ナ e イ com です', ['きれいです', 'たかいです'], ['kirei desu', 'takai desu']],
    ['adjetivos-negativo', 'ナA じゃないです / イA くないです: negação do adjetivo', ['くないです'], ['kunai desu']],
  ], esc: { slug: 'kanji-a1-l07', titulo: 'Kanji: casa, novo, amplo, velho', formas: ['家', '新しい', '広い', '古い'], romanizacao: ['ie', 'atarashii', 'hiroi', 'furui'] } },
  { secao: 'Lesson 8', can: [
    ['entender-salas-do-trabalho', 'e', 'Entender explicação de que sala é qual ao conhecer um local'],
    ['perguntar-onde-alguem-esta', 'fe', 'Perguntar e dizer onde alguém está', ['〜さんはどこですか', '〜にいます'], ['~ san wa doko desu ka', '~ ni imasu']],
    ['perguntar-onde-objeto-esta', 'fe', 'Perguntar e dizer onde um objeto está', ['そこにあります', 'あそこです'], ['soko ni arimasu', 'asoko desu']],
    ['ler-placa-de-sala', 'l', 'Ler placa na porta e saber que sala é', undefined, undefined, true],
  ], gram: [
    ['de-lugar-de-acao', '[lugar] で V-ます: onde a ação acontece', ['で'], ['de']],
    ['ni-imasu', '[pessoa] は [lugar] にいます: onde alguém está', ['にいます'], ['ni imasu']],
    ['imasen', '（pessoa は）いません / いないです', ['いません'], ['imasen']],
    ['koko-soko-asoko', 'ここ / そこ / あそこ: aqui, aí, ali', ['ここ', 'そこ', 'あそこ'], ['koko', 'soko', 'asoko']],
    ['no-posicao', 'N の [posição] にあります: em cima, embaixo, dentro', ['の上', 'の下', 'の中'], ['no ue', 'no shita', 'no naka']],
  ], esc: { slug: 'kanji-a1-l08', titulo: 'Kanji: em cima, embaixo, dentro', formas: ['上', '下', '中'], romanizacao: ['ue', 'shita', 'naka'] } },
  { secao: 'Lesson 9', can: [
    ['falar-horario-de-dormir-e-acordar', 'fe', 'Perguntar e dizer a que horas acorda e dorme', ['何時に起きますか', '〜時に寝ます'], ['nanji ni okimasu ka', '~ ji ni nemasu']],
    ['entender-agenda-do-dia', 'e', 'Entender explicação simples da rotina de um dia'],
    ['ler-quadro-de-agenda', 'l', 'Ler um quadro de horários e entender a agenda dos outros'],
    ['combinar-dia', 'fe', 'Combinar um dia dizendo quando está livre', ['日曜日がいいです'], ['nichiyōbi ga ii desu'], true],
  ], gram: [
    ['ni-tempo', '[hora] に V-ます / [hora] ごろ: quando', ['に', 'ごろ'], ['ni', 'goro']],
    ['kara-made-tempo', '[hora] から [hora] まで: de… até', ['から', 'まで'], ['kara', 'made']],
    ['ga-ii-desu', '[data] がいいです: preferência de data', ['がいいです'], ['ga ii desu']],
  ], esc: { slug: 'kanji-a1-l09', titulo: 'Kanji dos dias da semana', formas: ['月', '火', '水', '木', '金', '土', '日', '曜日'], romanizacao: ['getsu', 'ka', 'sui', 'moku', 'kin', 'do', 'nichi', 'yōbi'] } },
  { secao: 'Lesson 10', can: [
    ['entender-instrucoes-curtas', 'e', 'Entender instruções curtas e saber o que fazer'],
    ['confirmar-instrucao', 'fe', 'Confirmar e pedir para repetir o essencial de uma instrução', ['〜ですね', 'いくつですか'], ['~ desu ne', 'ikutsu desu ka']],
    ['ler-bilhete', 'l', 'Ler bilhete escrito à mão com instruções'],
    ['pedir-emprestado', 'fe', 'Pedir algo emprestado', ['かしてください', 'かりてもいいですか'], ['kashite kudasai', 'karite mo ii desu ka'], true],
    ['conferir-lista', 'l', 'Conferir uma lista de itens'],
  ], gram: [
    ['te-kudasai', 'V-てください / V-て / V-てくれる？: pedir ação', ['てください'], ['te kudasai']],
    ['desu-ne-confirmar', 'N ですね: confirmar', ['ですね'], ['desu ne']],
    ['pedir-emprestado', 'N、かしてください / かりてもいいですか / いいですか', ['かして', 'かりても'], ['kashite', 'karite mo']],
  ], esc: { slug: 'kanji-a1-l10', titulo: 'Kanji: manhã, meio-dia, noite, horas, minutos, meia', formas: ['朝', '昼', '夜', '時', '分', '半', '枚'], romanizacao: ['asa', 'hiru', 'yoru', 'ji', 'fun', 'han', 'mai'] } },
  { secao: 'Lesson 11', can: [
    ['falar-de-hobbies', 'fe', 'Responder quando perguntam seu hobby', ['趣味は何ですか', '趣味は〜です'], ['shumi wa nan desu ka', 'shumi wa ~ desu']],
    ['conversar-sobre-preferidos', 'fe', 'Perguntar e responder sobre hobbies e coisas preferidas', ['どんな〜が好きですか', '大好きです'], ['donna ~ ga suki desu ka', 'daisuki desu']],
    ['falar-do-dia-de-folga', 'fe', 'Contar o que faz nos dias de folga', ['休みの日', 'うちでゆっくりします'], ['yasumi no hi', 'uchi de yukkuri shimasu']],
    ['ler-perfil', 'l', 'Ler perfil simples de rede social e ver do que a pessoa gosta'],
  ], gram: [
    ['wa-nan-desu-ka', 'N は何ですか: perguntar o que é', ['は何ですか'], ['wa nan desu ka']],
    ['donna', 'どんな N: que tipo de', ['どんな'], ['donna']],
    ['amari-grau', 'あまり + adjetivo negativo: "não muito"', ['あまり'], ['amari']],
    ['frequencia-ampliada', 'いつも / たいてい / よく / ときどき; あまり / ぜんぜん + negativo', ['たいてい', 'ときどき', 'ぜんぜん'], ['taitei', 'tokidoki', 'zenzen']],
    ['to-de-companhia', '[pessoa] と [lugar] で V-ます: com quem e onde', ['と', 'で'], ['to', 'de']],
  ], esc: { slug: 'kanji-a1-l11', titulo: 'Kanji: ler, ouvir, ver, livro, amigo, o quê', formas: ['読みます', '聞きます', '見ます', '本', '友だち', '何'], romanizacao: ['yomimasu', 'kikimasu', 'mimasu', 'hon', 'tomodachi', 'nani'] } },
  { secao: 'Lesson 12', can: [
    ['ler-aviso-de-evento', 'l', 'Ler aviso de evento e achar data, hora e lugar', undefined, undefined, true],
    ['perguntar-se-vai-ao-evento', 'fe', 'Perguntar e responder se vai a um evento', ['〜に行きますか'], ['~ ni ikimasu ka']],
    ['convidar-e-combinar', 'fe', 'Convidar, aceitar e dizer quando pode', ['いっしょに行きませんか', '行きましょう'], ['issho ni ikimasen ka', 'ikimashō']],
    ['responder-convite-por-mensagem', 'w', 'Responder por mensagem a um convite'],
  ], gram: [
    ['ga-arimasu-evento', '[data] に [lugar] で [evento] があります', ['があります'], ['ga arimasu']],
    ['ni-ikimasu', 'N に行きます: ir a', ['に行きます'], ['ni ikimasu']],
    ['masen-ka', 'V-ませんか: convidar', ['ませんか'], ['masen ka']],
    ['mashou', 'V-ましょう: vamos', ['ましょう'], ['mashō']],
    ['ni-ikimasu-finalidade', 'V(ます)に行きます: ir para fazer', ['に行きます'], ['ni ikimasu']],
  ], esc: { slug: 'kanji-a1-l12', titulo: 'Kanji de datas: ano, mês, dia, hoje, esta semana, da próxima vez', formas: ['年', '月', '日', '今日', '今週', '今度'], romanizacao: ['nen', 'gatsu', 'nichi', 'kyō', 'konshū', 'kondo'] } },
  { secao: 'Lesson 13', can: [
    ['perguntar-se-o-trem-vai', 'fe', 'Perguntar se o trem ou ônibus vai para onde quer e entender a resposta', ['この電車は〜に行きますか', '何番線ですか'], ['kono densha wa ~ ni ikimasu ka', 'nanbansen desu ka'], true],
    ['entender-anuncio-da-estacao', 'e', 'Ouvir o nome da estação no anúncio do trem e perguntar se não entendeu', ['ここは〜ですか'], ['koko wa ~ desu ka'], true],
    ['dizer-como-vai-e-quanto-demora', 'fe', 'Dizer como vai ao trabalho e quanto tempo leva', ['〜で来ます', '一時間ぐらいかかります'], ['~ de kimasu', 'ichijikan gurai kakarimasu']],
    ['perguntar-caminho', 'fe', 'Perguntar como chegar a um lugar e entender a resposta', ['〜まで、どうやって行きますか', 'どこですか'], ['~ made, dōyatte ikimasu ka', 'doko desu ka'], true],
    ['ler-placas-da-estacao', 'l', 'Ler placas comuns de estação', ['出口', '改札', '乗り換え'], ['deguchi', 'kaisatsu', 'norikae'], true],
  ], gram: [
    ['kono-ikimasu-ka', 'この [veículo] は [lugar] に行きますか', ['に行きますか'], ['ni ikimasu ka']],
    ['koko-wa-desu-ka', 'ここは [lugar] ですか: confirmar onde está', ['ここは'], ['koko wa']],
    ['de-meio-de-transporte', '[veículo] で来ます: meio de transporte', ['で来ます', 'で行きます'], ['de kimasu', 'de ikimasu']],
    ['kakarimasu', '[tempo] かかります: quanto demora', ['かかります'], ['kakarimasu']],
    ['noru-oriru', '[lugar] で [veículo] に乗ります / を降ります', ['に乗ります', 'を降ります'], ['ni norimasu', 'o orimasu']],
    ['kara-made-lugar', '[lugar] から [lugar] まで: de… até (espaço)', ['から', 'まで'], ['kara', 'made']],
  ], esc: { slug: 'kanji-a1-l13', titulo: 'Kanji: pontos cardeais, empresa, vir, ir, embarcar', formas: ['東', '西', '南', '北', '会社', '来ます', '行きます', '乗ります'], romanizacao: ['higashi', 'nishi', 'minami', 'kita', 'kaisha', 'kimasu', 'ikimasu', 'norimasu'] } },
  { secao: 'Lesson 14', can: [
    ['perguntar-onde-fica-o-banheiro', 'fe', 'Perguntar onde fica o banheiro, o caixa eletrônico etc.', ['トイレはどこですか', 'ATMはありますか'], ['toire wa doko desu ka', 'ētīemu wa arimasu ka'], true],
    ['dizer-onde-esta-ao-telefone', 'fe', 'Dizer ao telefone onde você está', ['いま、〜の前にいます'], ['ima, ~ no mae ni imasu'], true],
    ['comentar-a-cidade', 'fe', 'Dar impressões quando alguém mostra a cidade', ['大きいビルですね', 'にぎやかですね'], ['ōkii biru desu ne', 'nigiyaka desu ne']],
    ['ler-horario-de-funcionamento', 'l', 'Ler placa de loja e saber quando abre ou fecha', ['営業中', '準備中', '定休日'], ['eigyōchū', 'junbichū', 'teikyūbi'], true],
  ], gram: [
    ['ni-arimasu-ka-lugar', '[lugar] に N（は）ありますか', ['にありますか'], ['ni arimasu ka']],
    ['no-mae-ni-imasu', 'N の [posição] にいます: onde estou', ['の前にいます'], ['no mae ni imasu']],
    ['adjetivo-mais-substantivo', 'ナA な N ですね / イA い N ですね: comentar', ['な', 'ですね'], ['na', 'desu ne']],
  ], esc: { slug: 'kanji-a1-l14', titulo: 'Kanji: grande, pequeno, alto, baixo, frente, atrás, lado', formas: ['大きい', '小さい', '高い', '低い', '前', '後ろ', '横'], romanizacao: ['ōkii', 'chiisai', 'takai', 'hikui', 'mae', 'ushiro', 'yoko'] } },
  { secao: 'Lesson 15', can: [
    ['perguntar-onde-comprar', 'fe', 'Perguntar onde comprar algo e entender a resposta', ['どこで買えますか'], ['doko de kaemasu ka'], true],
    ['ler-guia-de-andares', 'l', 'Ler o guia de andares de uma loja', undefined, undefined, true],
    ['perguntar-andar-do-produto', 'fe', 'Perguntar a um funcionário em que andar fica um produto', ['〜は何階ですか'], ['~ wa nankai desu ka'], true],
    ['comentar-produtos', 'fe', 'Comentar produtos com um amigo durante as compras', ['かっこいいですね', 'かわいい！'], ['kakkoii desu ne', 'kawaii!']],
    ['ler-placas-de-loja', 'l', 'Ler placas comuns de loja e shopping', ['入口', '出口', '押す', '引く'], ['iriguchi', 'deguchi', 'osu', 'hiku'], true],
  ], gram: [
    ['ga-hoshii', 'N がほしいんですが: dizer que precisa de algo', ['がほしいんですが'], ['ga hoshii n desu ga']],
    ['adjetivo-desu-ne', 'ナA ですね / イA いですね: comentário', ['ですね'], ['desu ne']],
    ['exclamacao-adjetivo', 'Adjetivo sozinho como exclamação (たかい！)', ['！'], ['!']],
  ], esc: { slug: 'kanji-a1-l15', titulo: 'Kanji de loja: entrada, saída, andar, empurrar, puxar, barato', formas: ['入口', '出口', '階', '押す', '引く', '安い'], romanizacao: ['iriguchi', 'deguchi', 'kai', 'osu', 'hiku', 'yasui'] } },
  { secao: 'Lesson 16', can: [
    ['entender-preco', 'e', 'Ouvir e entender o preço de um produto', ['〜円です'], ['~ en desu'], true],
    ['perguntar-preco', 'fe', 'Perguntar o preço e entender a resposta', ['いくらですか', 'これ、いくらですか'], ['ikura desu ka', 'kore, ikura desu ka'], true],
    ['pedir-quantidade', 'fe', 'Dizer quanto ou quantos quer ao comprar', ['〜グラムください', 'ひとつずつ'], ['~ guramu kudasai', 'hitotsu zutsu'], true],
    ['responder-no-caixa', 'fe', 'Responder às perguntas do caixa da loja de conveniência (sacola, hashi, esquentar)', ['ふくろはいりますか', 'はい、おねがいします', 'だいじょうぶです'], ['fukuro wa irimasu ka', 'hai, onegai shimasu', 'daijōbu desu'], true],
    ['ler-desconto', 'l', 'Ler placa de desconto e entender o preço', ['割引', '半額'], ['waribiki', 'hangaku'], true],
  ], gram: [
    ['kore-ikura', 'これ / それ / あれ（は）いくらですか', ['これ', 'それ', 'あれ', 'いくら'], ['kore', 'sore', 'are', 'ikura']],
    ['kono-sono-ano', 'この / その / あの + N', ['この', 'その', 'あの'], ['kono', 'sono', 'ano']],
    ['zutsu', '[quantidade] ずつ: cada', ['ずつ'], ['zutsu']],
  ], esc: { slug: 'kanji-a1-l16', titulo: 'Kanji dos números de um a dez', formas: ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'], romanizacao: ['ichi', 'ni', 'san', 'yon', 'go', 'roku', 'nana', 'hachi', 'kyū', 'jū'] } },
  { secao: 'Lesson 17', can: [
    ['dizer-o-que-fez', 'fe', 'Dizer o que fez no dia de folga', ['週末は何をしましたか', '〜に行きました'], ['shūmatsu wa nani o shimashita ka', '~ ni ikimashita']],
    ['contar-impressoes', 'fe', 'Contar o que fez e o que achou', ['楽しかったです', 'おいしかったです'], ['tanoshikatta desu', 'oishikatta desu']],
    ['ler-post-de-passeio', 'l', 'Ler post curto sobre um passeio, com ajuda da foto'],
    ['ler-tabela-de-precos', 'l', 'Ler a tabela de preços de um lugar público e saber quanto pagar', ['大人', '子ども', '料金'], ['otona', 'kodomo', 'ryōkin'], true],
    ['mandar-mensagem-depois-do-passeio', 'w', 'Mandar mensagem com impressões depois de sair junto'],
  ], gram: [
    ['mashita', 'V-ました / V-ませんでした: passado', ['ました', 'ませんでした'], ['mashita', 'masen deshita']],
    ['nanimo-dokonimo', '何も / どこにも + negativo: nada, lugar nenhum', ['何も', 'どこにも'], ['nanimo', 'dokonimo']],
    ['adjetivo-passado', 'ナA でした / イA かったです', ['かったです', 'でした'], ['katta desu', 'deshita']],
    ['deshita', 'N でした: passado do substantivo', ['でした'], ['deshita']],
    ['passado-negativo', 'じゃなかったです / くなかったです', ['じゃなかったです', 'くなかったです'], ['ja nakatta desu', 'kunakatta desu']],
  ], esc: { slug: 'kanji-a1-l17', titulo: 'Kanji: cem, mil, dez mil, iene, folga, filme, japonês, estudar, comprar', formas: ['百', '千', '万', '円', '休み', '映画', '日本語', '勉強します', '買います'], romanizacao: ['hyaku', 'sen', 'man', 'en', 'yasumi', 'eiga', 'nihongo', 'benkyō shimasu', 'kaimasu'] } },
  { secao: 'Lesson 18', can: [
    ['falar-de-planos', 'fe', 'Perguntar e dizer o que quer fazer nas folgas', ['〜たいです', '予定は'], ['~ tai desu', 'yotei wa']],
    ['dizer-o-que-quer-fazer-no-japao', 'fe', 'Dizer o que quer fazer no Japão', ['日本で何がしたいですか'], ['nihon de nani ga shitai desu ka'], true],
    ['escrever-post-de-passeio', 'w', 'Escrever post curto sobre o que fez na folga'],
    ['contar-viagem', 'fe', 'Contar uma viagem e o que achou', ['はじめて〜ました', 'それから', 'でも'], ['hajimete ~ mashita', 'sorekara', 'demo'], true],
  ], gram: [
    ['tai-desu', 'V-たいです: querer fazer', ['たいです'], ['tai desu']],
    ['dokoka', 'どこか V-ます: algum lugar', ['どこか'], ['dokoka']],
    ['ato-conector', 'S1。あと、S2。: e mais', ['あと'], ['ato']],
    ['e-ikimasu', '[lugar] へ行きます: direção', ['へ行きます'], ['e ikimasu']],
    ['sorekara', 'S1。それから、S2。: depois', ['それから'], ['sorekara']],
    ['soreni-demo', 'それに / でも: além disso, mas', ['それに', 'でも'], ['soreni', 'demo']],
  ], esc: { slug: 'kanji-a1-l18', titulo: 'Kanji de viagem: fonte termal, plano, semana que vem, encontrar, entrar, viajar', formas: ['温泉', '予定', '来週', '会います', '入ります', '旅行します'], romanizacao: ['onsen', 'yotei', 'raishū', 'aimasu', 'hairimasu', 'ryokō shimasu'] } },
]

// Irodori Elementary 1 (A2): can-dos numerados de 01 a 69 no volume inteiro, como no sumário oficial.
const elementar1: Licao[] = [
  { secao: 'Lesson 1', can: [
    ['reencontrar-alguem', 'fe', 'Cumprimentar quem não vê há muito tempo', ['お久しぶりです'], ['ohisashiburi desu']],
    ['contar-como-tem-passado', 'fe', 'Contar como tem passado e há quanto tempo está no país', ['日本に来て〜になります'], ['nihon ni kite ~ ni narimasu']],
    ['falar-do-trabalho', 'fe', 'Falar do seu trabalho', ['〜で働いています'], ['~ de hataraite imasu']],
  ], gram: [
    ['estilo-polido-e-simples', 'Estilo polido (です/ます) e simples (だ/る) e quando usar cada um'],
    ['duracao-ni-narimasu', '[duração] になります: há quanto tempo', ['になります'], ['ni narimasu']],
    ['te-imasu-estado', 'V-ています ①: situação atual (trabalho, moradia)', ['ています'], ['te imasu']],
  ], esc: { slug: 'kanji-a2-l01', titulo: 'Kanji: estudante, escola, vida, trabalho, trabalhar', formas: ['学生', '学校', '生活', '仕事', '働く', '忙しい'], romanizacao: ['gakusei', 'gakkō', 'seikatsu', 'shigoto', 'hataraku', 'isogashii'] } },
  { secao: 'Lesson 2', can: [
    ['falar-do-hobby-com-verbo', 'fe', 'Falar de hobbies e do que gosta de fazer', ['趣味は〜することです', '〜のが好きです'], ['shumi wa ~ suru koto desu', '~ no ga suki desu']],
    ['perguntar-sobre-folga', 'fe', 'Perguntar e responder o que faz nos dias de folga'],
    ['ler-apresentacao-de-equipe', 'l', 'Ler apresentações curtas de pessoas de uma equipe'],
    ['escrever-autoapresentacao', 'w', 'Escrever sobre hobbies e folgas para se apresentar'],
  ], gram: [
    ['koto-desu', 'V-ることです: o hobby é fazer', ['ことです'], ['koto desu']],
    ['no-ga-suki', 'V-るのが好きです: gostar de fazer', ['のが好きです'], ['no ga suki desu']],
    ['te-forma-sequencia', 'V1-て、V2: encadear ações', ['て、'], ['te,']],
    ['ga-dekimasu', 'N ができます: saber fazer', ['ができます'], ['ga dekimasu']],
  ], esc: { slug: 'kanji-a2-l02', titulo: 'Kanji: pessoa, cachorro, família, fim de tarde, inglês, música, aprender, falar, sair', formas: ['人', '犬', '家族', '夕方', '英語', '音楽', '習う', '話す', '出かける'] } },
  { secao: 'Lesson 3', can: [
    ['entender-video-sobre-estacoes', 'e', 'Entender vídeo curto sobre as estações no Japão'],
    ['descrever-estacoes-do-seu-pais', 'fe', 'Descrever as estações do seu país'],
    ['dizer-estacao-preferida', 'fe', 'Dizer a estação de que mais gosta e por quê', ['〜から', 'いちばん'], ['~ kara', 'ichiban']],
  ], gram: [
    ['ni-naru', 'N に / ナA に / イA く なります: tornar-se', ['になります', 'くなります'], ['ni narimasu', 'ku narimasu']],
    ['ichiban', 'いちばん: o mais', ['いちばん'], ['ichiban']],
    ['kara-motivo', 'S1 から、S2: porque', ['から'], ['kara']],
    ['ya-toka', 'N1 や N2 / N1 とか: exemplos', ['や', 'とか'], ['ya', 'toka']],
  ], esc: { slug: 'kanji-a2-l03', titulo: 'Kanji das estações e do clima', formas: ['季節', '春', '夏', '秋', '冬', '花', '暑い', '寒い'] } },
  { secao: 'Lesson 4', can: [
    ['comentar-o-tempo', 'fe', 'Cumprimentar comentando o tempo', ['暑いですね', '寒いですね'], ['atsui desu ne', 'samui desu ne'], true],
    ['entender-previsao-do-tempo', 'e', 'Entender a previsão do tempo', ['晴れ', '雨', 'でしょう'], ['hare', 'ame', 'deshō'], true],
    ['ler-aviso-de-tufao', 'l', 'Ler posts simples sobre o tempo (tufão, chuva forte)', undefined, undefined, true],
  ], gram: [
    ['ne-simpatia', 'S ね: buscar concordância', ['ね'], ['ne']],
    ['deshou', '〜でしょう: provavelmente', ['でしょう'], ['deshō']],
  ], esc: { slug: 'kanji-a2-l04', titulo: 'Kanji do tempo: tempo, sol, chuva, neve, vento, ontem, amanhã', formas: ['天気', '晴れ', '雨', '雪', '風', '今', '昨日', '明日', '毎日'] } },
  { secao: 'Lesson 5', can: [
    ['dar-impressoes-da-cidade', 'fe', 'Dizer como é a cidade onde mora'],
    ['perguntar-lugares-recomendados', 'fe', 'Perguntar por lugares recomendados', ['おすすめは'], ['osusume wa'], true],
    ['ler-mapa-da-cidade', 'l', 'Tirar informação de um mapa do bairro', undefined, undefined, true],
  ], gram: [
    ['te-de-ligar-adjetivos', 'N で / ナA で / イA くて: ligar características', ['くて', 'で'], ['kute', 'de']],
    ['kedo', '〜けど: mas', ['けど'], ['kedo']],
    ['koto-ga-dekimasu', 'V-ることができます: poder fazer', ['ことができます'], ['koto ga dekimasu']],
  ], esc: { slug: 'kanji-a2-l05', titulo: 'Kanji: cidade, loja, refeitório, conveniente, silencioso, famoso, longe', formas: ['町', '店', '食堂', '便利', '不便', '静か', '有名', '多い', '少ない', '遠い'] } },
  { secao: 'Lesson 6', can: [
    ['pedir-direcoes-a-pe', 'fe', 'Pedir e entender direções a pé', ['バス停はどこですか', 'まっすぐ行って'], ['basutei wa doko desu ka', 'massugu itte'], true],
    ['pedir-direcoes-por-telefone', 'fe', 'Pedir direções por telefone', ['〜に行きたいんですが'], ['~ ni ikitai n desu ga'], true],
    ['dar-direcoes', 'f', 'Explicar o caminho com pontos de referência'],
  ], gram: [
    ['ikitai-n-desu-ga', 'N に行きたいんですが…: pedir ajuda com educação', ['たいんですが'], ['tai n desu ga']],
    ['te-direcoes', 'V-て、〜: encadear passos do caminho', ['て'], ['te']],
    ['ja-nakute', 'N1 じゃなくて、N2: não é… é…', ['じゃなくて'], ['ja nakute']],
  ], esc: { slug: 'kanji-a2-l06', titulo: 'Kanji do caminho: rua, parque, banco, templo, santuário, direita, esquerda', formas: ['道', '公園', '銀行', 'お寺', '神社', '右', '左', '近く', '車'], romanizacao: ['michi', 'kōen', 'ginkō', 'otera', 'jinja', 'migi', 'hidari', 'chikaku', 'kuruma'] } },
  { secao: 'Lesson 7', can: [
    ['perguntar-hora-e-lugar-do-encontro', 'fe', 'Perguntar e entender hora e lugar de um encontro'],
    ['marcar-encontro', 'fe', 'Combinar hora e lugar', ['〜はどうですか', '〜でもいいですか'], ['~ wa dō desu ka', '~ demo ii desu ka']],
    ['ler-aviso-de-atraso', 'l', 'Ler mensagem de que alguém vai se atrasar', ['遅れます', '止まりました'], ['okuremasu', 'tomarimashita'], true],
    ['escrever-aviso-de-atraso', 'w', 'Escrever mensagem avisando atraso', undefined, undefined, true],
  ], gram: [
    ['wa-dou-desu-ka', 'N はどうですか: sugerir', ['はどうですか'], ['wa dō desu ka']],
    ['demo-ii-desu-ka', 'N でもいいですか: pode ser…?', ['でもいいですか'], ['demo ii desu ka']],
    ['te-causa', 'N で / V-て: causa', ['で', 'て'], ['de', 'te']],
  ], esc: { slug: 'kanji-a2-l07', titulo: 'Kanji do encontro: hora, lugar, estação, portão, trem, esperar, chegar', formas: ['時間', '場所', '駅', '受付', '門', '電車', '待つ', '止まる', '着く', '急ぐ'] } },
  { secao: 'Lesson 8', can: [
    ['convidar-por-experiencia', 'fe', 'Convidar perguntando se a pessoa já foi', ['もう行きましたか', '〜たことがありますか'], ['mō ikimashita ka', '~ ta koto ga arimasu ka']],
    ['decidir-o-que-fazer-depois', 'fe', 'Combinar o que fazer em seguida'],
    ['contar-impressoes-de-evento', 'fe', 'Contar o que achou de um passeio'],
  ], gram: [
    ['ta-koto-ga-aru', 'V-たことがあります: experiência', ['たことがあります'], ['ta koto ga arimasu']],
    ['mae-ato', 'N の前に / N のあと（で）: antes, depois', ['の前に', 'のあとで'], ['no mae ni', 'no ato de']],
  ], esc: { slug: 'kanji-a2-l08', titulo: 'Kanji: dinheiro, refeição, museu, zoológico, jogo, divertido, difícil', formas: ['お金', '食事', '博物館', '動物園', '試合', '楽しい', '難しい', '登る'] } },
  { secao: 'Lesson 9', can: [
    ['falar-de-como-aprendeu-japones', 'fe', 'Contar onde e como aprendeu japonês'],
    ['comentar-o-proprio-japones', 'fe', 'Dizer em que é bom ou fraco no japonês', ['会話は得意です', '漢字は苦手です'], ['kaiwa wa tokui desu', 'kanji wa nigate desu']],
    ['pedir-ajuda-com-japones', 'fe', 'Pedir ajuda com o japonês', ['〜てもらえませんか', 'これはどう読みますか'], ['~ te moraemasen ka', 'kore wa dō yomimasu ka'], true],
    ['ler-dicas-de-estudo', 'l', 'Entender dicas de estudo num fórum'],
  ], gram: [
    ['de-meio', 'N で: meio, instrumento', ['で'], ['de']],
    ['tokui-nigate', 'N は N が 得意 / 苦手 です', ['得意', '苦手'], ['tokui', 'nigate']],
    ['te-moraemasen-ka', 'V-てもらえませんか: pedir favor', ['てもらえませんか'], ['te moraemasen ka']],
    ['kata', 'V-方: modo de fazer', ['方'], ['kata']],
  ], esc: { slug: 'kanji-a2-l09', titulo: 'Kanji do estudo: escola, faculdade, treino, kanji, grátis, dizer, escrever, ensinar', formas: ['高校', '大学', '練習', '漢字', '無料', '言う', '書く', '貸す', '教える', '説明する'] } },
  { secao: 'Lesson 10', can: [
    ['achar-aula-no-centro-comunitario', 'l', 'Achar informações de aulas num centro comunitário'],
    ['perguntar-sobre-uma-aula', 'fe', 'Perguntar sobre uma aula num órgão público', ['〜てみたいんですが'], ['~ te mitai n desu ga']],
    ['falar-das-aulas-de-japones', 'fe', 'Perguntar e responder sobre aulas de japonês'],
    ['falar-de-objetivos-de-estudo', 'fe', 'Contar a experiência de estudo e os objetivos'],
  ], gram: [
    ['te-mitai', 'V-てみたいんですが: querer experimentar', ['てみたい'], ['te mitai']],
    ['kai-frequencia', '[período]（に）〜回: quantas vezes', ['回'], ['kai']],
    ['mashou-ka', 'V-ましょうか: oferecer', ['ましょうか'], ['mashō ka']],
    ['toki', 'N の / ナA な / イA い とき: quando', ['とき'], ['toki']],
  ], esc: { slug: 'kanji-a2-l10', titulo: 'Kanji: manhã, tarde, livro didático, sala, professor, tudo, participar', formas: ['午前', '午後', '教科書', '教室', '先生', '全部', '回', '参加する', '用意する'] } },
  { secao: 'Lesson 11', can: [
    ['combinar-quem-leva-o-que', 'fe', 'Combinar quem leva o quê para uma festa'],
    ['escolher-o-que-comprar', 'fe', 'Escolher entre opções de compra', ['どっちがいいですか', '〜のほうがいいです'], ['dotchi ga ii desu ka', '~ no hō ga ii desu']],
    ['perguntar-ingredientes', 'fe', 'Perguntar ao funcionário sobre ingredientes e validade', ['卵を使っていますか'], ['tamago o tsukatte imasu ka'], true],
    ['ler-rotulo-de-alimento', 'l', 'Ler rótulo para achar o que não pode comer', ['卵', '小麦', '原材料'], ['tamago', 'komugi', 'genzairyō'], true],
  ], gram: [
    ['te-iku-kuru', 'V-て行きます / 来ます: levar, trazer', ['て行きます', 'て来ます'], ['te ikimasu', 'te kimasu']],
    ['dotchi-hou', 'どっちがいいですか / N のほうがいいです: comparar', ['どっち', 'のほう'], ['dotchi', 'no hō']],
    ['nan-demo-ii', 'Interrogativo + でもいいです: qualquer um', ['でもいいです'], ['demo ii desu']],
  ], esc: { slug: 'kanji-a2-l11', titulo: 'Kanji de comida: bebida, chá, saquê, ingredientes, legumes, carne bovina e suína, prato', formas: ['飲み物', 'お茶', 'お酒', '材料', '野菜', '牛肉', '豚肉', '皿', '売る'], romanizacao: ['nomimono', 'ocha', 'osake', 'zairyō', 'yasai', 'gyūniku', 'butaniku', 'sara', 'uru'] } },
  { secao: 'Lesson 12', can: [
    ['comentar-aparencia-da-comida', 'fe', 'Comentar a aparência de uma comida', ['おいしそうですね', '辛そう'], ['oishisō desu ne', 'karasō']],
    ['comentar-comida-depois-de-provar', 'fe', 'Comentar a comida depois de provar', ['甘くておいしいです'], ['amakute oishii desu']],
    ['perguntar-sabor-e-ingredientes', 'fe', 'Perguntar e responder sobre sabor e ingredientes'],
    ['ler-modo-de-preparo', 'l', 'Entender instruções de preparo de comida instantânea', undefined, undefined, true],
  ], gram: [
    ['sou-aparencia', 'ナA / イA そうです: parece', ['そうです', 'そうな'], ['sō desu', 'sō na']],
    ['te-miru', 'V-てみます: experimentar', ['てみます'], ['te mimasu']],
    ['transitivo-intransitivo', 'Verbos intransitivos e transitivos (開く / 開ける)'],
  ], esc: { slug: 'kanji-a2-l12', titulo: 'Kanji: ovo, comida, água quente, preparo, sabor, doce, apimentado', formas: ['卵', '料理', 'お湯', '調理方法', '味', '甘い', '辛い'] } },
  { secao: 'Lesson 13', can: [
    ['avisar-problema-no-trabalho', 'fe', 'Avisar o chefe de um problema', ['〜が動かないんですが'], ['~ ga ugokanai n desu ga']],
    ['dizer-quanto-falta', 'fe', 'Responder quanto falta para terminar uma tarefa'],
    ['perguntar-como-usar-maquina', 'fe', 'Perguntar como usar uma máquina', ['使い方を教えてもらえませんか'], ['tsukaikata o oshiete moraemasen ka']],
    ['entender-instrucoes-de-tarefa', 'e', 'Entender instruções de uma tarefa'],
    ['ler-email-de-aviso', 'l', 'Ler e-mail simples de aviso no trabalho'],
  ], gram: [
    ['n-desu-ga', '〜んですが…: introduzir um problema ou pedido', ['んですが'], ['n desu ga']],
    ['sou-previsao', 'V-そうです: parece que vai', ['そうです'], ['sō desu']],
    ['to-condicional', 'V-ると、〜: sempre que, quando', ['と'], ['to']],
  ], esc: { slug: 'kanji-a2-l13', titulo: 'Kanji do escritório: número, eletricidade, som, mesa, mexer, usar, terminar', formas: ['数字', '電気', '音', '机', '都合', '悪い', '動く', '使う', '終わる'] } },
  { secao: 'Lesson 14', can: [
    ['avisar-atraso-ou-falta', 'fe', 'Telefonar avisando atraso ou falta'],
    ['pedir-licenca-rapida', 'fe', 'Pedir licença para sair um instante', ['〜てもいいですか'], ['~ te mo ii desu ka']],
    ['pedir-para-sair-mais-cedo', 'fe', 'Pedir com antecedência para sair mais cedo', ['〜てもいいでしょうか'], ['~ te mo ii deshō ka']],
    ['preencher-pedido-de-folga', 'l', 'Entender como preencher um pedido de folga'],
  ], gram: [
    ['te-mo-ii', 'V-てもいいですか / でしょうか: pedir permissão', ['てもいいですか'], ['te mo ii desu ka']],
    ['nakereba-naranai', 'V-なければなりません: ter de', ['なければなりません'], ['nakereba narimasen']],
    ['sorede', 'S1。それで、S2。: por isso', ['それで'], ['sorede']],
  ], esc: { slug: 'kanji-a2-l14', titulo: 'Kanji: compromisso, nome completo, motivo, contato, cedo, voltar, avisar', formas: ['用事', '氏名', '理由', '連絡先', '早く', '取る', '帰る', '伝える'] } },
  { secao: 'Lesson 15', can: [
    ['explicar-sintomas', 'fe', 'Explicar sintomas no hospital', ['熱があります', '頭が痛いです'], ['netsu ga arimasu', 'atama ga itai desu'], true],
    ['entender-o-medico', 'e', 'Entender o que o médico diz', undefined, undefined, true],
    ['preencher-ficha-medica', 'lw', 'Preencher a ficha do hospital', undefined, undefined, true],
    ['entender-remedio', 'e', 'Entender explicação sobre o remédio', undefined, undefined, true],
    ['ler-bula', 'l', 'Ler instruções e dose do remédio', ['食後', '一日三回'], ['shokugo', 'ichinichi sankai'], true],
  ], gram: [
    ['n-desu-explicar', '〜んです ②: explicar a situação', ['んです'], ['n desu']],
    ['naide-kudasai', 'V-ないでください: pedir para não fazer', ['ないでください'], ['naide kudasai']],
    ['oracao-relativa', 'Verbo (forma simples) + N: oração que qualifica', [], []],
    ['mae-ni-ta-ato', 'V-る前に / V-たあと: antes, depois de fazer', ['前に', 'たあと'], ['mae ni', 'ta ato']],
  ], esc: { slug: 'kanji-a2-l15', titulo: 'Kanji de saúde: febre, remédio, doença, hospital, médico, dor, dormir', formas: ['熱', '薬', '病気', '病院', '医者', '住所', '痛い', '眠い', '寝る'] } },
  { secao: 'Lesson 16', can: [
    ['dar-conselho-de-saude', 'fe', 'Dar ou entender conselho quando alguém está mal', ['〜といいですよ'], ['~ to ii desu yo']],
    ['falar-de-habitos-de-saude', 'fe', 'Falar de hábitos de saúde', ['〜ようにしています'], ['~ yō ni shite imasu']],
    ['entender-noticia-de-doenca', 'e', 'Entender notícia sobre uma doença'],
    ['ler-cartaz-de-prevencao', 'l', 'Entender cartaz de prevenção no hospital'],
  ], gram: [
    ['to-ii', 'V-るといいです（よ）: conselho', ['といいです'], ['to ii desu']],
    ['sugiru', 'V-すぎます: demais', ['すぎます'], ['sugimasu']],
    ['tari-tari', 'V1-たり、V2-たり: entre outras coisas', ['たり'], ['tari']],
    ['you-ni-shite-iru', 'V-るようにしています: procurar fazer', ['ようにしています'], ['yō ni shite imasu']],
  ], esc: { slug: 'kanji-a2-l16', titulo: 'Kanji do corpo: corpo, rosto, olho, orelha, boca, cabeça, pé, mão', formas: ['体', '顔', '目', '耳', '口', '頭', '足', '手', '起きる', '歩く', '走る'] } },
  { secao: 'Lesson 17', can: [
    ['visitar-uma-casa', 'fe', 'Cumprimentar ao visitar a casa de alguém', ['ごめんください', 'おじゃまします'], ['gomen kudasai', 'ojama shimasu']],
    ['entregar-presente', 'fe', 'Explicar um presente que está dando', ['これ、お土産です'], ['kore, omiyage desu']],
    ['falar-dos-pertences', 'fe', 'Contar a história de um objeto seu', ['〜にもらったんです'], ['~ ni moratta n desu']],
    ['escrever-agradecimento', 'w', 'Escrever e-mail de agradecimento'],
  ], gram: [
    ['oracao-relativa-2', 'Forma simples + N ②: descrever objetos e pessoas', [], []],
    ['morau', '[pessoa] に [coisa] をもらいます: receber', ['もらいます'], ['moraimasu']],
    ['kureru', '[pessoa] が [coisa] をくれます: dar (a mim)', ['くれます'], ['kuremasu']],
  ], esc: { slug: 'kanji-a2-l17', titulo: 'Kanji da família', formas: ['お父さん', 'お母さん', '兄', '姉', '弟', '妹', '夫', '妻', '両親'] } },
  { secao: 'Lesson 18', can: [
    ['parabenizar', 'fe', 'Dar parabéns (aniversário, casamento)', ['おめでとうございます'], ['omedetō gozaimasu']],
    ['escolher-presente', 'fe', 'Combinar que presente dar'],
    ['agradecer-por-tudo', 'fe', 'Agradecer a alguém por tudo e comentar o presente', ['いろいろお世話になりました'], ['iroiro osewa ni narimashita']],
    ['ler-post-de-aniversario', 'l', 'Ler post de aniversário de um amigo'],
    ['escrever-cartao', 'w', 'Escrever cartão de parabéns ou despedida'],
  ], gram: [
    ['sou-desu-ouvi-dizer', 'Forma simples + そうです: ouvi dizer que', ['そうです'], ['sō desu']],
    ['ageru', '[pessoa] に [coisa] をあげます: dar', ['あげます'], ['agemasu']],
    ['to-itte-imashita', 'Forma simples + と言っていました: disse que', ['と言っていました'], ['to itte imashita']],
    ['to-omoimasu', 'Forma simples + と思います: acho que', ['と思います'], ['to omoimasu']],
  ], esc: { slug: 'kanji-a2-l18', titulo: 'Kanji de celebração: parabéns, aniversário, casamento, relógio, feliz, nascer, pensar', formas: ['お祝い', '誕生日', '結婚', '時計', '幸せ', '生まれる', '思う', '選ぶ'] } },
]

/** Palavras do jogo em Kyoto (lexicon) amarradas ao currículo; as sem lição de fonte ficam com `jogo-kyoto`.
 *  O 6º campo (opcional) acrescenta formas e romanizações extras: kanji + hiragana do mesmo objeto da conversa livre. */
const lexKyoto: [string, string, string, number, { fonte: string; secao: string }, { formas?: string[]; romanizacao?: string[] }?][] = [
  ['こんにちは', 'konnichiwa', 'olá', 1, { fonte: 'irodori-a1', secao: 'Lesson 1 · Can-do 1' }],
  ['ありがとう', 'arigatō', 'obrigado', 2, { fonte: 'irodori-a1', secao: 'Lesson 1 · Can-do 3' }],
  ['おねがいします', 'onegai shimasu', 'por favor', 3, { fonte: 'irodori-a1', secao: 'Lesson 6 · gramática 1' }],
  ['どこ', 'doko', 'onde', 4, { fonte: 'irodori-a1', secao: 'Lesson 4 · gramática 2' }],
  ['あそこ', 'asoko', 'ali', 5, { fonte: 'irodori-a1', secao: 'Lesson 8 · gramática 4' }],
  ['木', 'ki', 'madeira, árvore', 6, { fonte: 'irodori-a1', secao: 'Lesson 9 · escrita' }],
  ['お寺', 'otera', 'templo', 7, { fonte: 'irodori-a2-1', secao: 'Lesson 6 · escrita' }],
  ['おちゃ', 'ocha', 'chá', 8, { fonte: 'irodori-a2-1', secao: 'Lesson 11 · escrita' }],
  ['ようこそ', 'yōkoso', 'bem-vindo', 9, { fonte: 'jogo-kyoto', secao: 'haruto_oi' }],
  ['いらっしゃいませ', 'irasshaimase', 'seja bem-vindo (na loja)', 10, { fonte: 'jogo-kyoto', secao: 'tanaka_oi' }],
  ['めいし', 'meishi', 'cartão de visita', 11, { fonte: 'jogo-kyoto', secao: 'haruto_oi' }],
  ['くぎ', 'kugi', 'prego', 12, { fonte: 'jogo-kyoto', secao: 'haruto_oficina' }],
  ['こうぼう', 'kōbō', 'oficina', 13, { fonte: 'jogo-kyoto', secao: 'haruto_oficina' }],
  ['だんご', 'dango', 'bolinho de arroz', 14, { fonte: 'jogo-kyoto', secao: 'tanaka_oi' }, { formas: ['団子'] }],
  ['大工', 'daiku', 'carpinteiro', 15, { fonte: 'jogo-kyoto', secao: 'haruto_oi' }],
  ['ドイツ語', 'doitsugo', 'alemão (língua)', 16, { fonte: 'jogo-kyoto', secao: 'haruto_oi' }],
  // Conversa livre (07/12): objetos e reações das fichas de Kyoto (src/content/conversa/kyoto.ts).
  ['これ', 'kore', 'isto', 17, { fonte: 'irodori-a1', secao: 'Lesson 16 · gramática 1' }],
  ['かんな', 'kanna', 'plaina', 18, { fonte: 'jogo-kyoto', secao: 'conversa livre · objetos do Haruto' }],
  ['ひのき', 'hinoki', 'cipreste japonês', 19, { fonte: 'jogo-kyoto', secao: 'conversa livre · objetos do Haruto' }],
  ['すごい', 'sugoi', 'incrível', 20, { fonte: 'jogo-kyoto', secao: 'conversa livre · reações' }],
  ['きれい', 'kirei', 'bonito, limpo', 21, { fonte: 'jogo-kyoto', secao: 'conversa livre · reações' }],
  ['おいしい', 'oishii', 'gostoso', 22, { fonte: 'jogo-kyoto', secao: 'conversa livre · casa de chá da Tanaka' }],
  // Lições 9 e 10 (kyoto-licoes/): o segmentador corta 何時/時に/時半, 曜日 e 二枚/三枚 como palavras raras; glosar é o remédio da régua.
  ['曜日', 'yōbi', 'dia da semana', 23, { fonte: 'irodori-a1', secao: 'Lesson 9 · escrita' }],
  ['時', 'ji', 'hora, horas', 24, { fonte: 'irodori-a1', secao: 'Lesson 10 · escrita' }],
  ['枚', 'mai', 'contador de coisas finas (folhas)', 25, { fonte: 'irodori-a1', secao: 'Lesson 10 · escrita' }],
  // #476: objetos das 3 fichas novas da conversa livre (Fumiko, Kazuo-san, Kōsei). Kanji comum ganha a forma kana.
  // #492 (revisão): e kana ganha o kanji que as lições usam (魚 na fala da Fumiko, 朝ごはん na do Kōsei, ご飯, 机, 町家).
  ['さかな', 'sakana', 'peixe', 26, { fonte: 'jogo-kyoto', secao: 'conversa livre · objetos da Fumiko' }, { formas: ['魚'] }],
  ['ごはん', 'gohan', 'arroz', 27, { fonte: 'jogo-kyoto', secao: 'conversa livre · objetos da Fumiko' }, { formas: ['ご飯'] }],
  ['わさび', 'wasabi', 'wasabi', 28, { fonte: 'jogo-kyoto', secao: 'conversa livre · objetos da Fumiko' }],
  ['朝ご飯', 'asagohan', 'café da manhã', 29, { fonte: 'jogo-kyoto', secao: 'conversa livre · objetos da Fumiko e do Kōsei' }, { formas: ['あさごはん', '朝ごはん'] }],
  ['まちや', 'machiya', 'casa antiga de madeira', 30, { fonte: 'jogo-kyoto', secao: 'conversa livre · objetos do Kazuo-san' }, { formas: ['町家'] }],
  ['部屋', 'heya', 'quarto', 31, { fonte: 'jogo-kyoto', secao: 'conversa livre · objetos do Kazuo-san' }, { formas: ['へや'] }],
  ['つくえ', 'tsukue', 'escrivaninha', 32, { fonte: 'jogo-kyoto', secao: 'conversa livre · objetos do Kazuo-san' }, { formas: ['机'] }],
  ['トイレ', 'toire', 'banheiro', 33, { fonte: 'jogo-kyoto', secao: 'conversa livre · objetos do Kazuo-san' }],
  ['掲示板', 'keijiban', 'quadro de avisos', 34, { fonte: 'jogo-kyoto', secao: 'conversa livre · objetos do Kōsei' }, { formas: ['けいじばん'] }],
  ['そうじ', 'sōji', 'limpeza', 35, { fonte: 'jogo-kyoto', secao: 'conversa livre · objetos do Kōsei' }, { formas: ['掃除'], romanizacao: ['souji'] }],
  ['予定', 'yotei', 'plano, programação', 36, { fonte: 'jogo-kyoto', secao: 'conversa livre · objetos do Kōsei' }, { formas: ['よてい'] }],
  ['番線', 'bansen', 'plataforma', 131, { fonte: 'jogo-kyoto', secao: 'lição 13 · vocabulário' }],
  ['出口', 'deguchi', 'saída', 132, { fonte: 'jogo-kyoto', secao: 'lição 13 · vocabulário' }],
  ['改札', 'kaisatsu', 'catraca', 133, { fonte: 'jogo-kyoto', secao: 'lição 13 · vocabulário' }],
  ['乗り換え', 'norikae', 'baldeação', 134, { fonte: 'jogo-kyoto', secao: 'lição 13 · vocabulário' }],
  ['もしもし', 'moshi moshi', 'alô', 146, { fonte: 'jogo-kyoto', secao: 'lição 14 · vocabulário' }],
  ['ATM', 'ētīemu', 'caixa eletrônico', 141, { fonte: 'jogo-kyoto', secao: 'lição 14 · vocabulário' }],
  ['にぎやか', 'nigiyaka', 'animado', 142, { fonte: 'jogo-kyoto', secao: 'lição 14 · vocabulário' }],
  ['営業中', 'eigyōchū', 'aberto', 143, { fonte: 'jogo-kyoto', secao: 'lição 14 · vocabulário' }],
  ['準備中', 'junbichū', 'em preparação', 144, { fonte: 'jogo-kyoto', secao: 'lição 14 · vocabulário' }],
  ['定休日', 'teikyūbi', 'folga regular', 145, { fonte: 'jogo-kyoto', secao: 'lição 14 · vocabulário' }],
  // #779: glosas para palavras dos fios michi e shiki.
  ['けずる', 'kezuru', 'desbastar, aplainar', 147, { fonte: 'jogo-kyoto', secao: 'ren_michi' }, { formas: ['けずります', '削る', '削ります'] }],
  ['バス停', 'basutei', 'ponto de ônibus', 148, { fonte: 'jogo-kyoto', secao: 'sato_michi' }, { formas: ['バスてい', 'ばすてい'] }],
  ['晴れ', 'hare', 'tempo ensolarado', 149, { fonte: 'jogo-kyoto', secao: 'yamada_shiki' }, { formas: ['はれ'] }],
  ['季節', 'kisetsu', 'estação do ano', 150, { fonte: 'jogo-kyoto', secao: 'yamada_shiki' }, { formas: ['きせつ'] }],
  // #831: glosas para palavras dos fios aji e omiyage.
  ['原材料', 'genzairyō', 'ingredientes do rótulo', 151, { fonte: 'irodori-a2-1', secao: 'Lesson 11 · Can-do 4' }, { formas: ['げんざいりょう'] }],
  ['卵', 'tamago', 'ovo', 152, { fonte: 'irodori-a2-1', secao: 'Lesson 11 · Can-do 3' }, { formas: ['たまご'] }],
  ['小麦', 'komugi', 'trigo', 153, { fonte: 'irodori-a2-1', secao: 'Lesson 11 · Can-do 4' }, { formas: ['こむぎ'] }],
  ['お土産', 'omiyage', 'lembrança, presente de viagem', 154, { fonte: 'irodori-a2-1', secao: 'Lesson 17 · Can-do 2' }, { formas: ['おみやげ'] }],
  // #888: glosas para palavras dos fios shigoto e genki.
  ['電気', 'denki', 'eletricidade, luz elétrica', 155, { fonte: 'irodori-a2-1', secao: 'Lesson 13 · escrita' }, { formas: ['でんき'] }],
  ['用事', 'yōji', 'compromisso, afazer', 156, { fonte: 'irodori-a2-1', secao: 'Lesson 14 · escrita' }, { formas: ['ようじ'] }],
  ['熱', 'netsu', 'febre', 157, { fonte: 'irodori-a2-1', secao: 'Lesson 15 · escrita' }, { formas: ['ねつ'] }],
  ['薬', 'kusuri', 'remédio', 158, { fonte: 'irodori-a2-1', secao: 'Lesson 15 · escrita' }, { formas: ['くすり'] }],
  ['食後', 'shokugo', 'após as refeições', 159, { fonte: 'irodori-a2-1', secao: 'Lesson 15 · Can-do 5' }, { formas: ['しょくご'] }],
  ['扇風機', 'senpūki', 'ventilador', 161, { fonte: 'jogo-kyoto', secao: 'ren_shigoto' }, { formas: ['せんぷうき'] }],
  ['一日三回', 'ichinichi sankai', 'três vezes ao dia', 160, { fonte: 'irodori-a2-1', secao: 'Lesson 15 · Can-do 5' }, { formas: ['いちにちさんかい'] }],
]

export const curriculoJa: CurriculoIdioma = {
  lang: 'ja',
  versao: 'ja-2026.12.5',
  cidade: 'kyoto',
  fontes: [
    { id: 'irodori-a1', obra: 'いろどり 生活の日本語 入門（A1） · Irodori: Japanese for Life in Japan, Starter (A1)', edicao: '第1版, 30/11/2020', editora: 'The Japan Foundation (Japanese-Language Institute, Urawa)', ano: 2020, url: 'https://www.irodori.jpf.go.jp/en/starter/pdf.html', papel: 'sequência principal A1: can-dos, gramática e kanji por lição (18 lições)' },
    { id: 'irodori-a2-1', obra: 'いろどり 生活の日本語 初級1（A2） · Irodori: Japanese for Life in Japan, Elementary 1 (A2)', edicao: '第1版, 31/03/2020', editora: 'The Japan Foundation (Japanese-Language Institute, Urawa)', ano: 2020, url: 'https://www.irodori-online.jpf.go.jp/a2-1/references/contents-list/Y_contents_en.pdf', papel: 'sequência A2: can-dos 01–69, gramática e kanji por lição (18 lições)' },
    { id: 'jlpt-n5', obra: '日本語能力試験 N5 · 認定の目安 (resumo oficial do nível)', edicao: 'níveis N1–N5 vigentes desde 2010; site jlpt.jp em manutenção em 07/12/2026, texto conferido em AATJ, Guide to the JLPT (2011)', editora: 'The Japan Foundation / JEES', url: 'https://www.aatj.org/resources/jlpt/GuideToJLPT.pdf', papel: 'exame: o que o N5 exige em leitura e escuta; não há lista oficial de itens' },
    { id: 'jlpt-2026-2', obra: '2026年第2回 日本語能力試験 実施案内 (N5: 文字・語彙 20分, 文法・読解 40分, 聴解 30分)', edicao: 'dezembro de 2026', editora: 'JEES', ano: 2026, url: 'https://info.jees-jlpt.jp/info/2026-2jisshiannnai.html', papel: 'exame: seções e tempos da prova N5' },
    { id: 'jogo-kyoto', obra: 'Conteúdo original do jogo (src/content/kyoto.ts)', edicao: 'main de 07/12/2026', editora: 'jogo-idiomas', ano: 2026, papel: 'palavras da cidade que nenhuma fonte acima introduz' },
  ],
  itens: [
    ...montar({ lang: 'ja', fonte: 'irodori-a1', nivel: 'A1', base: 0, rotuloCan: i => `Can-do ${i}`, exameCan: exameCanN5, exameGram: [N5(GRA)], exameEsc: [N5(VOC)] }, starter),
    ...montar({ lang: 'ja', fonte: 'irodori-a2-1', nivel: 'A2', base: 2000, rotuloCan: (_i, n) => `Can-do ${String(n).padStart(2, '0')}` }, elementar1),
    item('ja', 'hab', 'escuta-sem-legenda', { titulo: 'Entender conversa curta e lenta sem legenda nem romaji (anúncio, balcão, previsão do tempo)', nivel: 'A1', ordem: 5000, habilidades: ['escuta'], fontes: [{ fonte: 'jlpt-n5', secao: '認定の目安 · 聞く' }, { fonte: 'jlpt-2026-2', secao: 'N5 聴解 (30分)' }], exames: [N5(OUV)], viagem: true, foraDoChat: true }),
    item('ja', 'hab', 'ler-placas-reais', { titulo: 'Ler placas, cardápios e avisos reais em kana e kanji básico', nivel: 'A1', ordem: 5001, habilidades: ['leitura'], fontes: [{ fonte: 'jlpt-n5', secao: '認定の目安 · 読む' }, { fonte: 'irodori-a1', secao: 'Lesson 13 · Can-do 5' }], exames: [N5(LER)], viagem: true, foraDoChat: true }),
    item('ja', 'hab', 'digitar-em-kana', { titulo: 'Digitar japonês no celular (teclado kana ou romaji → kanji)', nivel: 'A1', ordem: 5002, habilidades: ['escrita'], fontes: [{ fonte: 'irodori-a1', secao: 'Lesson 5 · Can-do 5' }], viagem: true, foraDoChat: true }),
    item('ja', 'hab', 'prova-cronometrada', { titulo: 'Fazer as três seções do N5 no tempo da prova (20 + 40 + 30 min)', nivel: 'A1', ordem: 5003, habilidades: ['leitura', 'escuta', 'vocabulario', 'gramatica'], fontes: [{ fonte: 'jlpt-2026-2', secao: 'N5 試験科目と時間' }], exames: [{ exame: 'JLPT', nivel: 'N5', secao: 'prova inteira', interpretacao: false }], foraDoChat: true }),
    ...lexKyoto.map(([forma, rom, pt, n, ref, extra]) => item('ja', 'lex', forma, { titulo: pt, nivel: 'A1', ordem: 6000 + n, habilidades: ['vocabulario'], fontes: [ref], formas: [forma, ...(extra?.formas ?? [])], romanizacao: [rom, ...(extra?.romanizacao ?? [])], pt })),
  ],
}
