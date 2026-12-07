// SEMENTE provisória (07/12) só para o piloto da conversa livre andar enquanto o currículo completo de japonês
// (thread "Construir currículo versionado por idioma", `src/content/curriculo/ja.ts`) não entra.
// Mesmo formato e mesmos ids; quando o currículo oficial chegar, `kyoto.ts` passa a ler de lá e esta semente sai.
// Exemplos e glosas são nossos; as fontes dizem só ONDE o objetivo aparece.
import type { Fonte, ItemCurriculo } from '../../core/curriculo.ts'

export const FONTES_SEMENTE_JA: Fonte[] = [
  { id: 'irodori-a1', obra: 'いろどり 生活の日本語 / Irodori: Japanese for Life in Japan — Starter (A1)', edicao: '1ª ed. (versão web)', editora: 'The Japan Foundation', ano: 2020, url: 'https://www.irodori.jpf.go.jp/', papel: 'sequência principal A1' },
  { id: 'irodori-a2-1', obra: 'Irodori: Japanese for Life in Japan — Elementary 1 (A2)', edicao: '1ª ed. (versão web)', editora: 'The Japan Foundation', ano: 2020, url: 'https://www.irodori.jpf.go.jp/', papel: 'sequência principal A2' },
  { id: 'jlpt-n5', obra: 'JLPT — N5 (níveis e Can-do autoavaliação)', edicao: '2024', editora: 'The Japan Foundation / JEES', ano: 2024, url: 'https://www.jlpt.jp/e/about/levelsummary.html', papel: 'exame' },
]

type I = Omit<ItemCurriculo, 'fontes' | 'habilidades'> & { fontes?: ItemCurriculo['fontes']; habilidades?: ItemCurriculo['habilidades'] }
const st = (secao: string) => [{ fonte: 'irodori-a1', secao }]
const e1 = (secao: string) => [{ fonte: 'irodori-a2-1', secao }]
const n5 = (secao: string) => [{ exame: 'JLPT' as const, nivel: 'N5', secao, interpretacao: true }]
const item = (i: I): ItemCurriculo => ({ habilidades: ['fala', 'escuta'], fontes: [], ...i })

export const ITENS_SEMENTE_JA: ItemCurriculo[] = [
  // Objetivos comunicativos (can)
  item({ id: 'ja.can.cumprimentar', tipo: 'can', titulo: 'Cumprimentar, agradecer e se despedir', nivel: 'A1', ordem: 10, fontes: st('Lesson 1 · Can-do'), exames: n5('聴解 (interpretação nossa)'), viagem: true }),
  item({ id: 'ja.can.pedir-repeticao', tipo: 'can', titulo: 'Dizer que não entendeu, pedir repetição e perguntar como se diz', nivel: 'A1', ordem: 20, fontes: st('Lesson 2 · Can-do'), viagem: true }),
  item({ id: 'ja.can.apresentar-se', tipo: 'can', titulo: 'Apresentar-se (nome, de onde vem)', nivel: 'A1', ordem: 30, fontes: st('Lesson 3 · Can-do'), exames: n5('会話 (interpretação nossa)'), viagem: true }),
  item({ id: 'ja.can.perguntar-o-que-e', tipo: 'can', titulo: 'Perguntar o que é uma coisa e reagir', nivel: 'A1', ordem: 35, fontes: st('Lesson 2 · Can-do/ Lesson 7 · Can-do') }),
  item({ id: 'ja.can.falar-de-gostos', tipo: 'can', titulo: 'Dizer do que gosta (comida, coisas)', nivel: 'A1', ordem: 50, fontes: st('Lesson 5 · Can-do'), viagem: true }),
  item({ id: 'ja.can.pedir-comida', tipo: 'can', titulo: 'Pedir comida e bebida numa loja', nivel: 'A1', ordem: 60, fontes: st('Lesson 6 · Can-do'), exames: n5('聴解 (interpretação nossa)'), viagem: true }),
  item({ id: 'ja.can.perguntar-caminho', tipo: 'can', titulo: 'Perguntar onde fica algo ou alguém', nivel: 'A1', ordem: 80, fontes: st('Lesson 8 · Can-do/ Lesson 13 · Can-do'), viagem: true }),
  item({ id: 'ja.can.falar-do-trabalho', tipo: 'can', titulo: 'Contar o que faz e como está o trabalho', nivel: 'A2', ordem: 210, fontes: e1('Lesson 1 · Can-do') }),
  item({ id: 'ja.can.falar-do-tempo', tipo: 'can', titulo: 'Comentar o tempo e as estações', nivel: 'A2', ordem: 230, fontes: e1('Lesson 3 · Can-do'), viagem: true }),
  item({ id: 'ja.can.convidar', tipo: 'can', titulo: 'Convidar alguém e perguntar se já fez algo', nivel: 'A2', ordem: 280, fontes: e1('Lesson 8 · Can-do') }),
  // Expressões e palavras (lex)
  item({ id: 'ja.lex.こんにちは', tipo: 'lex', titulo: 'olá', nivel: 'A1', ordem: 11, formas: ['こんにちは', 'こんにちわ'], romanizacao: ['konnichiwa'], pt: 'olá (de dia)', serve: ['ja.can.cumprimentar'], fontes: st('Lesson 1 · Can-do') }),
  item({ id: 'ja.lex.ありがとうございます', tipo: 'lex', titulo: 'muito obrigado', nivel: 'A1', ordem: 12, formas: ['ありがとう'], romanizacao: ['arigatou', 'arigato'], pt: 'obrigado', serve: ['ja.can.cumprimentar'], fontes: st('Lesson 1 · Can-do') }),
  item({ id: 'ja.lex.すみません', tipo: 'lex', titulo: 'com licença / desculpe', nivel: 'A1', ordem: 13, formas: ['すみません'], romanizacao: ['sumimasen'], pt: 'com licença; desculpe', serve: ['ja.can.cumprimentar', 'ja.can.pedir-repeticao'], fontes: st('Lesson 1 · Can-do') }),
  item({ id: 'ja.lex.さようなら', tipo: 'lex', titulo: 'tchau', nivel: 'A1', ordem: 14, formas: ['さようなら', 'またね', 'じゃあね', 'また'], romanizacao: ['sayounara', 'sayonara', 'matane', 'jaane'], pt: 'tchau; até mais', serve: ['ja.can.cumprimentar'], fontes: st('Lesson 1 · Can-do') }),
  item({ id: 'ja.lex.わかりません', tipo: 'lex', titulo: 'não entendi', nivel: 'A1', ordem: 21, formas: ['わかりません', 'わからない'], romanizacao: ['wakarimasen', 'wakaranai'], pt: 'não entendo', serve: ['ja.can.pedir-repeticao'], fontes: st('Lesson 2 · Can-do') }),
  item({ id: 'ja.lex.もう一度', tipo: 'lex', titulo: 'mais uma vez', nivel: 'A1', ordem: 22, formas: ['もう一度', 'もういちど'], romanizacao: ['mou ichido', 'mo ichido'], pt: 'mais uma vez', serve: ['ja.can.pedir-repeticao'], fontes: st('Lesson 2 · Can-do') }),
  item({ id: 'ja.gram.nihongo-de', tipo: 'gram', titulo: '〜は日本語で何ですか (como se diz em japonês)', nivel: 'A1', ordem: 23, formas: ['日本語で', 'にほんごで'], romanizacao: ['nihongo de'], pt: 'em japonês', serve: ['ja.can.pedir-repeticao'], fontes: st('Lesson 2 · Can-do') }),
  item({ id: 'ja.lex.はじめまして', tipo: 'lex', titulo: 'muito prazer (primeiro encontro)', nivel: 'A1', ordem: 31, formas: ['はじめまして'], romanizacao: ['hajimemashite'], pt: 'muito prazer', serve: ['ja.can.apresentar-se'], fontes: st('Lesson 3 · Can-do') }),
  item({ id: 'ja.gram.watashi-wa', tipo: 'gram', titulo: 'わたしは〜です (eu sou …)', nivel: 'A1', ordem: 32, formas: ['わたしは', '私は'], romanizacao: ['watashi wa'], pt: 'eu (sou) …', serve: ['ja.can.apresentar-se'], fontes: st('Lesson 3 · Can-do'), exames: n5('文法 は (interpretação nossa)') }),
  item({ id: 'ja.lex.よろしくおねがいします', tipo: 'lex', titulo: 'conto com você', nivel: 'A1', ordem: 33, formas: ['よろしく'], romanizacao: ['yoroshiku'], pt: 'prazer; conto com você', serve: ['ja.can.apresentar-se'], fontes: st('Lesson 3 · Can-do') }),
  item({ id: 'ja.gram.desu', tipo: 'gram', titulo: '〜です (é …)', nivel: 'A1', ordem: 34, formas: ['です'], romanizacao: ['desu'], pt: 'é; sou', serve: ['ja.can.apresentar-se', 'ja.can.perguntar-o-que-e'], fontes: st('Lesson 3 · Can-do'), exames: n5('文法 (interpretação nossa)') }),
  item({ id: 'ja.lex.これ', tipo: 'lex', titulo: 'isto', nivel: 'A1', ordem: 36, formas: ['これ'], romanizacao: ['kore'], pt: 'isto', serve: ['ja.can.perguntar-o-que-e'], fontes: st('Lesson 2 · Can-do') }),
  item({ id: 'ja.gram.nan-desu-ka', tipo: 'gram', titulo: '何ですか (o que é?)', nivel: 'A1', ordem: 37, formas: ['何ですか', 'なんですか', 'なに'], romanizacao: ['nan desu ka', 'nandesuka', 'nani'], pt: 'o que é?', serve: ['ja.can.perguntar-o-que-e'], fontes: st('Lesson 2 · Can-do'), exames: n5('文法 疑問詞 (interpretação nossa)') }),
  item({ id: 'ja.lex.すごい', tipo: 'lex', titulo: 'incrível', nivel: 'A1', ordem: 38, formas: ['すごい'], romanizacao: ['sugoi'], pt: 'incrível', serve: ['ja.can.perguntar-o-que-e'], fontes: st('Lesson 14 · Can-do') }),
  item({ id: 'ja.lex.きれい', tipo: 'lex', titulo: 'bonito, limpo', nivel: 'A1', ordem: 39, formas: ['きれい', '綺麗'], romanizacao: ['kirei'], pt: 'bonito; limpo', serve: ['ja.can.perguntar-o-que-e'], fontes: st('Lesson 14 · Can-do') }),
  item({ id: 'ja.lex.木', tipo: 'lex', titulo: 'madeira, árvore', nivel: 'A1', ordem: 40, formas: ['木'], romanizacao: [], pt: 'madeira; árvore', fontes: st('vocabulário de apoio (nosso, oficina do Haruto)') }),
  item({ id: 'ja.lex.かんな', tipo: 'lex', titulo: 'plaina', nivel: 'A1', ordem: 41, formas: ['かんな', 'カンナ', '鉋'], romanizacao: ['kanna'], pt: 'plaina', fontes: st('vocabulário de apoio (nosso, oficina do Haruto)') }),
  item({ id: 'ja.gram.ga-suki', tipo: 'gram', titulo: '〜が好きです (gosto de …)', nivel: 'A1', ordem: 51, formas: ['が好き', 'がすき', '好きです', 'すきです'], romanizacao: ['ga suki', 'suki desu'], pt: 'gosto de …', serve: ['ja.can.falar-de-gostos'], fontes: st('Lesson 5 · Can-do'), exames: n5('文法 (interpretação nossa)') }),
  item({ id: 'ja.lex.おいしい', tipo: 'lex', titulo: 'gostoso', nivel: 'A1', ordem: 52, formas: ['おいしい', '美味しい'], romanizacao: ['oishii'], pt: 'gostoso', serve: ['ja.can.falar-de-gostos'], fontes: st('Lesson 5 · Can-do') }),
  item({ id: 'ja.lex.お茶', tipo: 'lex', titulo: 'chá', nivel: 'A1', ordem: 53, formas: ['お茶', 'おちゃ'], romanizacao: ['ocha'], pt: 'chá', serve: ['ja.can.pedir-comida'], fontes: st('Lesson 5 · Can-do') }),
  item({ id: 'ja.lex.だんご', tipo: 'lex', titulo: 'dango', nivel: 'A1', ordem: 54, formas: ['だんご', '団子'], romanizacao: ['dango'], pt: 'dango (bolinho de arroz no espeto)', serve: ['ja.can.pedir-comida'], fontes: st('vocabulário de apoio (nosso, casa de chá)') }),
  item({ id: 'ja.gram.wo-kudasai', tipo: 'gram', titulo: '〜をください (me dá …, por favor)', nivel: 'A1', ordem: 61, formas: ['ください', '下さい'], romanizacao: ['kudasai'], pt: '… por favor (pedindo)', serve: ['ja.can.pedir-comida'], fontes: st('Lesson 6 · Can-do'), exames: n5('文法 (interpretação nossa)') }),
  item({ id: 'ja.lex.おねがいします', tipo: 'lex', titulo: 'por favor', nivel: 'A1', ordem: 62, formas: ['おねがいします', 'お願いします'], romanizacao: ['onegai shimasu', 'onegaishimasu'], pt: 'por favor', serve: ['ja.can.pedir-comida'], fontes: st('Lesson 6 · Can-do') }),
  item({ id: 'ja.lex.どこ', tipo: 'lex', titulo: 'onde', nivel: 'A1', ordem: 81, formas: ['どこ'], romanizacao: ['doko'], pt: 'onde', serve: ['ja.can.perguntar-caminho'], fontes: st('Lesson 8 · Can-do'), viagem: true }),
  // A2 (Elementary 1)
  item({ id: 'ja.gram.te-imasu', tipo: 'gram', titulo: '〜ています (estar fazendo; trabalhar em)', nivel: 'A2', ordem: 211, formas: ['ています', 'ている', 'てます'], romanizacao: ['te imasu', 'teimasu'], pt: 'estar …ndo', serve: ['ja.can.falar-do-trabalho'], fontes: e1('Lesson 1 · Can-do') }),
  item({ id: 'ja.gram.mashita', tipo: 'gram', titulo: '〜ました (passado)', nivel: 'A2', ordem: 231, formas: ['ました', 'でした'], romanizacao: ['mashita', 'deshita'], pt: '(passado)', serve: ['ja.can.falar-do-tempo'], fontes: e1('Lesson 4 · Can-do'), exames: n5('文法 (interpretação nossa)') }),
  item({ id: 'ja.gram.kara', tipo: 'gram', titulo: '〜から (porque …)', nivel: 'A2', ordem: 232, formas: ['から'], romanizacao: ['kara'], pt: 'porque', serve: ['ja.can.falar-do-tempo'], fontes: e1('Lesson 3 · Can-do') }),
  item({ id: 'ja.gram.ta-koto-ga-aru', tipo: 'gram', titulo: '〜たことがあります (já fiz …)', nivel: 'A2', ordem: 281, formas: ['たことが', 'だことが'], romanizacao: ['ta koto ga'], pt: 'já ter feito …', serve: ['ja.can.convidar'], fontes: e1('Lesson 8 · Can-do') }),
  item({ id: 'ja.gram.masen-ka', tipo: 'gram', titulo: '〜ませんか (vamos …?)', nivel: 'A2', ordem: 282, formas: ['ませんか'], romanizacao: ['masen ka', 'masenka'], pt: 'que tal …? / vamos …?', serve: ['ja.can.convidar'], fontes: e1('Lesson 8 · Can-do') }),
  // Fora do chat
  item({ id: 'ja.hab.escuta-sem-legenda', tipo: 'hab', titulo: 'Entender fala natural sem ver o texto', nivel: 'A1', ordem: 900, habilidades: ['escuta'], fontes: st('聞く (todas as lições)'), exames: [{ exame: 'JLPT', nivel: 'N5', secao: '聴解', interpretacao: false }], foraDoChat: true }),
  item({ id: 'ja.esc.hiragana', tipo: 'esc', titulo: 'Ler e escrever hiragana', nivel: 'A1', ordem: 901, habilidades: ['leitura', 'escrita'], fontes: st('かなの導入'), exames: [{ exame: 'JLPT', nivel: 'N5', secao: '文字・語彙', interpretacao: false }], foraDoChat: true }),
]
