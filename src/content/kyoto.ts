// Kyoto (07/12, teste do pipeline do vault): 3ª cidade, japonês, greybox mínima.
// O Haruto (freiburg-haruto.ts) é o mestre daqui; quem chega com `pista:kyoto` (o Meishi) é reconhecido.
// Japonês sem espaço entre palavras: a régua e a resposta livre segmentam com Intl.Segmenter (core/segmentar.ts).
// A1 traz o romaji entre «» na glosa em português; A2/B1 não (romaji é ajuda que some, roteiro/japao).
import type { Capitulo, CityContent, Dialog, Level } from '../core/types.ts'
import { loadStoryletPack, type StoryletPackJson } from '../core/storylets.ts'
import { LICOES_KYOTO } from './kyoto-licoes/index.ts'
import { FIO_KARA, KARA } from './kyoto-kara.ts'
import { FIO_MATSURI, MATSURI } from './kyoto-matsuri.ts'
import { FIO_MICHI, MICHI } from './kyoto-michi.ts'
import { FIO_SHIKI, SHIKI } from './kyoto-shiki.ts'
import { AJI, FIO_AJI } from './kyoto-aji.ts'
import { FIO_OMIYAGE, OMIYAGE } from './kyoto-omiyage.ts'
import { FIO_SHIGOTO, SHIGOTO } from './kyoto-shigoto.ts'
import { FIO_GENKI, GENKI } from './kyoto-genki.ts'
import { DESAFIOS_KYOTO } from './kyoto-desafios.ts'
import kyotoPack from './kyoto-storylets.json' with { type: 'json' }

type T = Record<Level, string>
/** Mesmo nó nos três níveis: só o texto muda. */
const por = (a1: string, a2: string, b1: string): T => ({ A1: a1, A2: a2, B1: b1 })

function dialogo(n: Level): Dialog {
  const r = (t: T) => t[n]
  const pt = (romaji: string, sentido: string) => (n === 'A1' ? `«${romaji}» ${sentido}` : sentido)
  return {
    haruto_oi: {
      curriculo: ['ja.can.cumprimentar', 'ja.can.apresentar-se', 'ja.can.agradecer-e-desculpar', 'ja.gram.desu', 'ja.lex.ようこそ', 'ja.lex.めいし', 'ja.lex.大工'],
      lines: [
        { who: 'haruto', de: r(por('あ！ようこそ、京都へ！', 'あ、ようこそ京都へ！', 'おや、ようこそ京都へ！')), pt: pt('A! Yōkoso, Kyōto e!', 'Ah! Bem-vindo a Kyoto!') },
        { who: 'haruto', de: r(por('わたしのめいしですね！', 'わたしのめいしを持っていますね！', 'あ、わたしのめいしですね！')), pt: pt('Watashi no meishi desu ne!', 'É o meu cartão de visita!'), if: 'pista:kyoto' },
        { who: 'haruto', de: r(por('わたしは、はるとです。', 'わたしは大工のはるとです。', 'わたしはお寺の大工、はるとと申します。')), pt: pt('Watashi wa, Haruto desu.', 'Eu sou o Haruto, carpinteiro.'), if: '!pista:kyoto' },
      ],
      choices: [
        { de: 'Guten Tag!', pt: 'Bom dia! (em alemão)', ok: false, reply: [{ who: 'haruto', de: r(por('あ、ドイツ語！にほんごで、こんにちは！', 'ドイツ語ですね。ここではにほんごで、こんにちは！', 'ドイツ語ですね。でも京都では、にほんごで話します。')), pt: pt('A, doitsugo! Nihongo de, konnichiwa!', 'Ah, alemão! Em japonês: olá!') }] },
        { de: 'こんにちは！', pt: 'Olá!', ok: true, producoes: ['こんにちは、はるとさん。', 'はじめまして。'], set: ['haruto:oi'], next: 'haruto_oficina' },
        { de: 'ありがとうございます！', pt: 'Muito obrigado!', ok: true, producoes: ['ありがとう、はるとさん。'], set: ['haruto:oi', 'haruto:meishi'], if: 'pista:kyoto', next: 'haruto_oficina' },
      ],
    },
    haruto_oficina: {
      curriculo: ['ja.gram.koko-wa', 'ja.gram.arimasen', 'ja.gram.koko-soko-asoko', 'ja.can.perguntar-onde-objeto-esta', 'ja.lex.くぎ', 'ja.lex.木', 'ja.lex.こうぼう', 'ja.lex.お寺'],
      lines: [
        { who: 'haruto', de: r(por('ここは、わたしのこうぼうです。', 'ここがわたしのこうぼうです。', 'ここがわたしのこうぼうです。お寺の木は、ここで作ります。')), pt: pt('Koko wa, watashi no kōbō desu.', 'Aqui é a minha oficina.') },
        { who: 'haruto', de: r(por('くぎは、ありません。木だけです。', 'お寺には、くぎがありません。木だけです。', 'お寺には、くぎを使いません。木と木だけです。')), pt: pt('Kugi wa, arimasen. Ki dake desu.', 'Prego não tem. Só madeira.') },
      ],
      choices: [
        { de: 'くぎ、ください。', pt: 'Um prego, por favor.', ok: false, reply: [{ who: 'haruto', de: r(por('くぎ？ありません！木だけです。', 'くぎはありませんよ！木だけです。', 'くぎはいりません。木だけで、つよいです。')), pt: pt('Kugi? Arimasen! Ki dake desu.', 'Prego? Não tem! Só madeira.') }] },
        { de: 'すごいですね！', pt: 'Que incrível!', ok: true, producoes: ['すごい！', 'きれいですね。'], set: ['haruto:kyoto'], reward: { xp: 10, friend: 'Haruto', stat: { cultura: 1 } }, effect: 'fechar' },
        { de: 'お寺は、どこですか？', pt: 'Onde fica o templo?', ok: true, info: true, reply: [{ who: 'haruto', de: r(por('あそこです！', 'あそこ、門のむこうです。', '門のむこうです。メイさんがそうじをしています。')), pt: pt('Asoko desu!', 'Ali, depois do portão!') }] },
      ],
    },
    tanaka_oi: {
      curriculo: ['ja.can.aceitar-bebida', 'ja.gram.onegaishimasu-kudasai', 'ja.lex.いらっしゃいませ', 'ja.lex.おちゃ', 'ja.lex.だんご'],
      lines: [{ who: 'tanaka', de: r(por('いらっしゃいませ！おちゃ、いかがですか？', 'いらっしゃいませ！おちゃとだんご、いかがですか？', 'いらっしゃいませ。おちゃとだんごはいかがですか？')), pt: pt('Irasshaimase! Ocha, ikaga desu ka?', 'Bem-vindo! Aceita um chá (e dango)?') }],
      choices: [
        { de: 'Ein Brezel?', pt: 'Um pretzel?', ok: false, reply: [{ who: 'tanaka', de: r(por('えっ？おちゃ、いかがですか？', 'それはありません。おちゃ、いかがですか？', 'それはないんです。おちゃとだんごならあります。')), pt: pt('E? Ocha, ikaga desu ka?', 'Hã? Aceita um chá?') }] },
        { de: 'はい、おねがいします。', pt: 'Sim, por favor.', ok: true, producoes: ['おちゃをください。', 'だんごをください。'], next: 'tanaka_pago' },
      ],
    },
    tanaka_pago: {
      curriculo: ['ja.can.agradecer-e-desculpar'],
      lines: [{ who: 'tanaka', de: r(por('はい、どうぞ！', 'はい、おちゃとだんごです。どうぞ！', 'おまたせしました。おちゃとだんごです。どうぞ。')), pt: pt('Hai, dōzo!', 'Aqui está, por favor!') }],
      choices: [{ de: 'ありがとうございます！', pt: 'Muito obrigado!', ok: true, producoes: ['ありがとう！', 'いただきます。'], cost: 200, reward: { item: 'dango', xp: 10 }, effect: 'fim' }],
    },
    mei_oi: {
      curriculo: ['ja.can.apresentar-se', 'ja.can.perguntar-onde-alguem-esta', 'ja.gram.desu'],
      lines: [
        { who: 'mei', de: r(por('こんにちは。わたしはメイです。', 'こんにちは。わたしはメイです。はるとさんのでしです。', 'こんにちは。はるとさんのでしの、メイです。')), pt: pt('Konnichiwa. Watashi wa Mei desu.', 'Olá. Eu sou a Mei (aprendiz do Haruto).') },
        { who: 'mei', de: r(por('お寺を、そうじしています。', 'いま、お寺をそうじしています。', 'いまはお寺のそうじの時間なんです。')), pt: pt('Otera o, sōji shite imasu.', 'Estou limpando o templo.') },
      ],
      choices: [
        { de: 'がんばってください！', pt: 'Força! (bom trabalho)', ok: true, producoes: ['がんばって！'], set: ['mei:oi'], reward: { xp: 5, friend: 'Mei' }, effect: 'fechar' },
        { de: 'はるとさんは、どこですか？', pt: 'Onde está o Haruto?', ok: true, info: true, reply: [{ who: 'mei', de: r(por('こうぼうです。あそこ！', 'こうぼうにいます。あそこです。', 'こうぼうで木を見ています。')), pt: pt('Kōbō desu. Asoko!', 'Na oficina. Ali!') }] },
      ],
    },
  }
}

/** Nós das lições (kyoto-licoes/) num nível, na ordem do índice. */
const licoes = (n: Level): Dialog => Object.assign({}, ...LICOES_KYOTO.map(l => l.dialog[n]))

const bark = { wie_bitte: { who: 'tanaka' as const, de: 'すみません、もういちどおねがいします。', pt: 'Desculpe, de novo, por favor.' } }

/** Capítulos dos 8 fios (issues #520, #763, #831 e #888), somados aos moradores das lições sem alterar kyoto-licoes/.
 *  Os 6 moradores da conversa livre (haruto, tanaka, mei, fumiko, kazuo, kosei) ficam de nó único: os fios
 *  passam por Sakura, Yūki, Sota (kara), Sora, Daiki, Kenji (matsuri), Ren, Sato, Naoko (michi), Aoi, Yamada,
 *  Mika (shiki), Daiki, Kenji, Yūki (aji), Sato, Sota, Aoi (omiyage), Ren, Sora, Yamada (shigoto) e Sakura,
 *  Naoko, Mika (genki). Os capítulos dos fios anteriores ficam antes dos novos para preservar a prioridade dos
 *  testes existentes. Naoko (sem done) e Yamada/Mika (com outroDia) usam `antes: true` condicionado à etapa
 *  anterior para nunca travarem atrás do nó base nem do capítulo de outro dia. */
const CAPITULOS_FIOS: Record<string, Capitulo[]> = {
  sakura: [
    { node: 'sakura_kara', if: 'sakura:l02', done: 'kara:sakura' },
    { node: 'sakura_genki', if: 'sakura:l02', done: 'genki:sakura' },
  ],
  yuki: [
    { node: 'yuki_kara', if: 'kara:sakura', done: 'kara:yuki' },
    { node: 'yuki_aji', if: 'aji:kenji', done: 'aji:yuki' },
  ],
  sota: [
    { node: 'sota_kara', if: 'kara:yuki', done: 'kara:sota' },
    { node: 'sota_omiyage', if: 'omiyage:sato', done: 'omiyage:sota' },
  ],
  sora: [
    { node: 'sora_matsuri', if: 'sora:l12', done: 'matsuri:sora' },
    { node: 'sora_shigoto', if: 'shigoto:ren', done: 'shigoto:sora' },
  ],
  daiki: [
    { node: 'daiki_matsuri', if: 'matsuri:sora', done: 'matsuri:daiki' },
    { node: 'daiki_aji', if: 'daiki:l06', done: 'aji:daiki' },
  ],
  kenji: [
    { node: 'kenji_matsuri', if: 'matsuri:daiki', done: 'matsuri:kenji' },
    { node: 'kenji_aji', if: 'aji:daiki', done: 'aji:kenji' },
  ],
  ren: [
    { node: 'ren_michi', if: 'ren:kanna', done: 'michi:ren' },
    { node: 'ren_shigoto', if: 'ren:kanna', done: 'shigoto:ren' },
  ],
  sato: [
    { node: 'sato_michi', if: 'michi:ren', done: 'michi:sato' },
    { node: 'sato_omiyage', if: 'sato:loja', done: 'omiyage:sato' },
  ],
  naoko: [
    { node: 'naoko_michi', if: 'michi:sato', done: 'michi:naoko', antes: true },
    { node: 'naoko_genki', if: 'genki:sakura', done: 'genki:naoko', antes: true },
  ],
  aoi: [
    { node: 'aoi_shiki', if: 'aoi:l11', done: 'shiki:aoi' },
    { node: 'aoi_omiyage', if: 'omiyage:sota', done: 'omiyage:aoi' },
  ],
  yamada: [
    { node: 'yamada_shiki', if: ['yamada:c1', 'shiki:aoi'], done: 'shiki:yamada', antes: true },
    { node: 'yamada_shigoto', if: ['yamada:c1', 'shigoto:sora'], done: 'shigoto:yamada', antes: true },
  ],
  mika: [
    { node: 'mika_shiki', if: ['mika:c1', 'shiki:yamada'], done: 'shiki:mika', antes: true },
    { node: 'mika_genki', if: ['mika:c1', 'genki:naoko'], done: 'genki:mika', antes: true },
  ],
}

const base: CityContent = {
  id: 'kyoto',
  name: 'Kyoto · rua do templo',
  lang: 'ja',
  // Pacote de cidade (#620): metadados fiéis ao que já existe, sem conteúdo novo.
  pacote: {
    idioma: { nomeIdioma: 'japonês', escrita: 'kana-kanji', direcao: 'ltr', subtituloInicio: 'Uma manhã na rua do templo, em japonês.' },
    marcos: [
      { nome: 'Yasaka-no-tō · お寺', at: { x: 0, z: -14 } },
      { nome: '鳥居 · torii', at: { x: 0, z: -2 } },
      { nome: 'はるとの こうぼう · oficina do Haruto', at: { x: -18, z: 10 } },
      { nome: 'たなかの おちゃや · casa de chá', at: { x: 14, z: 12 } },
    ],
    conexoes: { ligacoes: ['freiburg'] },
    recursos: ['public/modelos/', 'public/voz/', 'public/texturas/chao_kyoto.jpg'],
  },
  intro: 'Kyoto! Agora a língua é japonês. O Haruto, o carpinteiro de templos que você conheceu em Freiburg, tem a oficina perto da estação; a casa de chá da Tanaka fica do outro lado da rua.',
  npcs: [
    { id: 'haruto', curriculo: ['ja.can.falar-do-trabalho', 'ja.can.falar-de-hobbies', 'ja.can.contar-viagem'], who: 'haruto', at: { x: -18, z: 4.5 }, node: 'haruto_oi', done: 'haruto:kyoto', color: '#3d4a5c', apron: '#c9b08a', modelo: 'fig_trabalhador' },
    { id: 'tanaka', curriculo: ['ja.can.pedir-comida', 'ja.can.perguntar-preco', 'ja.can.falar-de-gostos'], who: 'tanaka', at: { x: 14, z: 6 }, node: 'tanaka_oi', done: 'tanaka', color: '#6a3d4a', apron: '#efe6d6', work: true, modelo: 'fig_senhora' },
    { id: 'mei', curriculo: ['ja.can.perguntar-caminho', 'ja.can.falar-do-dia-de-folga', 'ja.can.ler-placas-da-estacao'], who: 'mei', at: { x: 3, z: 0.5 }, node: 'mei_oi', done: 'mei:oi', color: '#7a6a4a', modelo: 'fig_turista' },
    ...LICOES_KYOTO.flatMap(l => l.npcs ?? []).map(n => CAPITULOS_FIOS[n.id] ? { ...n, capitulos: [...(n.capitulos ?? []), ...CAPITULOS_FIOS[n.id]] } : n),
  ],
  speakers: { haruto: 'Haruto', tanaka: 'Tanaka-san', mei: 'Mei', ...Object.assign({}, ...LICOES_KYOTO.map(l => l.speakers ?? {})) },
  // 'kara:'/'matsuri:'/'michi:'/'shiki:'/'aji:'/'omiyage:'/'shigoto:'/'genki:' = flags dos 8 fios;
  // os demais prefixos guardam os gatilhos de abertura e o `done` de cada morador participante após resetCityVisit.
  memoria: ['genki:', 'shigoto:', 'omiyage:', 'aji:', 'shiki:', 'michi:', 'matsuri:', 'kara:', 'haruto:', 'mei:', 'sakura:', 'yuki:', 'sora:', 'daiki:', 'kenji:', 'ren:', 'sato:', 'aoi:', 'yamada:', 'mika:', 'kyoto:'],
  fios: [FIO_KARA, FIO_MATSURI, FIO_MICHI, FIO_SHIKI, FIO_AJI, FIO_OMIYAGE, FIO_SHIGOTO, FIO_GENKI],
  challenges: DESAFIOS_KYOTO,
  dialog: {
    A1: { ...dialogo('A1'), ...licoes('A1'), ...KARA.A1, ...MATSURI.A1, ...MICHI.A1, ...SHIKI.A1, ...AJI.A1, ...OMIYAGE.A1, ...SHIGOTO.A1, ...GENKI.A1 },
    A2: { ...dialogo('A2'), ...licoes('A2'), ...KARA.A2, ...MATSURI.A2, ...MICHI.A2, ...SHIKI.A2, ...AJI.A2, ...OMIYAGE.A2, ...SHIGOTO.A2, ...GENKI.A2 },
    B1: { ...dialogo('B1'), ...licoes('B1'), ...KARA.B1, ...MATSURI.B1, ...MICHI.B1, ...SHIKI.B1, ...AJI.B1, ...OMIYAGE.B1, ...SHIGOTO.B1, ...GENKI.B1 },
  },
  barks: { A1: bark, A2: bark, B1: bark },
  tuning: {
    A1: { marker: true, gloss: 'sempre' },
    A2: { marker: false, gloss: 'toque' },
    B1: { marker: false, gloss: 'ajuda' },
  },
  // Sem \b: em japonês não há fronteira de palavra para a regex.
  lexicon: [
    { de: 'こんにちは', pt: 'olá (konnichiwa)', re: 'こんにちは' },
    { de: 'ありがとう', pt: 'obrigado (arigatō)', re: 'ありがとう' },
    { de: 'ようこそ', pt: 'bem-vindo (yōkoso)', re: 'ようこそ' },
    { de: 'めいし', pt: 'cartão de visita (meishi)', re: 'めいし' },
    { de: 'お寺', pt: 'templo (otera)', re: 'お寺' },
    { de: 'くぎ', pt: 'prego (kugi)', re: 'くぎ' },
    { de: '木', pt: 'madeira, árvore (ki)', re: '木' },
    { de: 'こうぼう', pt: 'oficina (kōbō)', re: 'こうぼう' },
    { de: 'おちゃ', pt: 'chá (ocha)', re: 'おちゃ' },
    { de: 'だんご', pt: 'dango (bolinho de arroz)', re: 'だんご' },
    { de: 'おねがいします', pt: 'por favor (onegai shimasu)', re: 'おねがいします' },
    { de: 'どこ', pt: 'onde (doko)', re: 'どこ' },
    { de: 'あそこ', pt: 'ali (asoko)', re: 'あそこ' },
    { de: 'ドイツ語', pt: 'alemão, a língua (doitsugo)', re: 'ドイツ語' },
    { de: '大工', pt: 'carpinteiro (daiku)', re: '大工' },
    { de: 'いらっしゃいませ', pt: 'seja bem-vindo, na loja (irasshaimase)', re: 'いらっしゃい' },
    { de: 'けずる', pt: 'desbastar, aplainar (kezuru)', re: 'けず(?:る|り)' },
    { de: '晴れ', pt: 'tempo ensolarado (hare)', re: '晴れ' },
    { de: '季節', pt: 'estação do ano (kisetsu)', re: '季節' },
    { de: 'バス停', pt: 'ponto de ônibus (basutei)', re: 'バス停' },
    { de: '原材料', pt: 'ingredientes do rótulo (genzairyō)', re: '原材料' },
    { de: '卵', pt: 'ovo (tamago)', re: '卵' },
    { de: '小麦', pt: 'trigo (komugi)', re: '小麦' },
    { de: 'お土産', pt: 'lembrança, presente de viagem (omiyage)', re: 'お土産' },
    { de: '電気', pt: 'eletricidade, luz elétrica (denki)', re: '電気' },
    { de: '用事', pt: 'compromisso, afazer (yōji)', re: '用事' },
    { de: '熱', pt: 'febre (netsu)', re: '熱' },
    { de: '薬', pt: 'remédio (kusuri)', re: '薬' },
    { de: '食後', pt: 'após as refeições (shokugo)', re: '食後' },
    { de: '扇風機', pt: 'ventilador (senpūki)', re: '扇風機' },
    { de: '一日三回', pt: 'três vezes ao dia (ichinichi sankai)', re: '一日三回' },
    ...LICOES_KYOTO.flatMap(l => l.lexicon ?? []),
  ],
  helpers: { repeat: 'もういちど、おねがいします。', slow: 'ゆっくり、おねがいします。', bye: 'さようなら！', byePt: 'Tchau!' },
}

export const kyoto: CityContent = loadStoryletPack(base, kyotoPack as StoryletPackJson)
