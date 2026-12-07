# Matriz do currículo × jogo

Gerado por `npm run curriculo` a partir de `src/content/curriculo/` e do texto das cidades. Não editar à mão.
Cobertura mede o **texto do jogo** (falas, respostas, produções aceitas, lexicon), não o jogador (T-15).
A cobertura por forma escrita é indício, não prova: confirma que a expressão aparece, não que a cena ensine o objetivo inteiro. `≈` = casou só por partícula ou kanji solto.
`*` = associação ao exame feita por nós (o exame não lista o item). "sem forma" = item que o texto não mede (escrever à mão, ler placa real, escuta sem legenda): vai para a preparação fora do chat.

## ja · versão ja-2026.12.2 · cidade: kyoto

| Fonte | Itens | Ouve e diz | Só ouve | Falta | Sem forma |
|---|---:|---:|---:|---:|---:|
| `irodori-a1` | 178 | 58 | 35 | 59 | 26 |
| `irodori-a2-1` | 148 | 12 | 20 | 77 | 39 |
| `jlpt-n5` | 2 | 0 | 0 | 0 | 2 |
| `jlpt-2026-2` | 2 | 0 | 0 | 0 | 2 |
| `jogo-kyoto` | 13 | 5 | 7 | 1 | 0 |

<details><summary>Fontes (obra, edição)</summary>

- `irodori-a1`: いろどり 生活の日本語 入門（A1） · Irodori: Japanese for Life in Japan, Starter (A1). 第1版, 30/11/2020. The Japan Foundation (Japanese-Language Institute, Urawa). <https://www.irodori.jpf.go.jp/en/starter/pdf.html> Papel: sequência principal A1: can-dos, gramática e kanji por lição (18 lições).
- `irodori-a2-1`: いろどり 生活の日本語 初級1（A2） · Irodori: Japanese for Life in Japan, Elementary 1 (A2). 第1版, 31/03/2020. The Japan Foundation (Japanese-Language Institute, Urawa). <https://www.irodori-online.jpf.go.jp/a2-1/references/contents-list/Y_contents_en.pdf> Papel: sequência A2: can-dos 01–69, gramática e kanji por lição (18 lições).
- `jlpt-n5`: 日本語能力試験 N5 · 認定の目安 (resumo oficial do nível). níveis N1–N5 vigentes desde 2010; site jlpt.jp em manutenção em 07/12/2026, texto conferido em AATJ, Guide to the JLPT (2011). The Japan Foundation / JEES. <https://www.aatj.org/resources/jlpt/GuideToJLPT.pdf> Papel: exame: o que o N5 exige em leitura e escuta; não há lista oficial de itens.
- `jlpt-2026-2`: 2026年第2回 日本語能力試験 実施案内 (N5: 文字・語彙 20分, 文法・読解 40分, 聴解 30分). dezembro de 2026. JEES. <https://info.jees-jlpt.jp/info/2026-2jisshiannnai.html> Papel: exame: seções e tempos da prova N5.
- `jogo-kyoto`: Conteúdo original do jogo (src/content/kyoto.ts). main de 07/12/2026. jogo-idiomas. Papel: palavras da cidade que nenhuma fonte acima introduz.

</details>

**Trilha** (lição da fonte → cenas que declaram segui-la):

| Lição | Nível | Itens | No jogo | Cenas e moradores |
|---|---|---:|---:|---|
| `ja.licao.irodori-a1-01` irodori-a1 · Lesson 1 | A1 | 7 | 6 | kyoto/haruto_oi, kyoto/tanaka_pago |
| `ja.licao.irodori-a1-02` irodori-a1 · Lesson 2 | A1 | 4 | 1 | — |
| `ja.licao.irodori-a1-03` irodori-a1 · Lesson 3 | A1 | 11 | 6 | kyoto/haruto_oi, kyoto/mei_oi |
| `ja.licao.irodori-a1-04` irodori-a1 · Lesson 4 | A1 | 10 | 8 | kyoto/yuki_foto, kyoto/yuki_post, kyoto/morador:yuki, kyoto/yuki_idade |
| `ja.licao.irodori-a1-05` irodori-a1 · Lesson 5 | A1 | 13 | 6 | kyoto/morador:tanaka, kyoto/tanaka_oi |
| `ja.licao.irodori-a1-06` irodori-a1 · Lesson 6 | A1 | 11 | 7 | kyoto/morador:tanaka, kyoto/tanaka_oi |
| `ja.licao.irodori-a1-07` irodori-a1 · Lesson 7 | A1 | 11 | 4 | kyoto/haruto_oficina |
| `ja.licao.irodori-a1-08` irodori-a1 · Lesson 8 | A1 | 11 | 8 | kyoto/mei_oi, kyoto/haruto_oficina |
| `ja.licao.irodori-a1-09` irodori-a1 · Lesson 9 | A1 | 9 | 2 | kyoto/haruto_oficina |
| `ja.licao.irodori-a1-10` irodori-a1 · Lesson 10 | A1 | 9 | 4 | — |
| `ja.licao.irodori-a1-11` irodori-a1 · Lesson 11 | A1 | 10 | 4 | kyoto/morador:haruto, kyoto/morador:mei |
| `ja.licao.irodori-a1-12` irodori-a1 · Lesson 12 | A1 | 10 | 4 | — |
| `ja.licao.irodori-a1-13` irodori-a1 · Lesson 13 | A1 | 12 | 5 | kyoto/morador:mei |
| `ja.licao.irodori-a1-14` irodori-a1 · Lesson 14 | A1 | 8 | 2 | — |
| `ja.licao.irodori-a1-15` irodori-a1 · Lesson 15 | A1 | 9 | 7 | kyoto/sato_loja, kyoto/morador:sato, kyoto/sato_andares, kyoto/sato_kaimono, kyoto/sato_placas |
| `ja.licao.irodori-a1-16` irodori-a1 · Lesson 16 | A1 | 10 | 10 | kyoto/kenji_preco, kyoto/kenji_caixa, kyoto/morador:kenji, kyoto/kenji_konbini, kyoto/morador:tanaka, kyoto/kenji_kazu, kyoto/kenji_atatame, kyoto/kenji_hashi |
| `ja.licao.irodori-a1-17` irodori-a1 · Lesson 17 | A1 | 11 | 7 | — |
| `ja.licao.irodori-a1-18` irodori-a1 · Lesson 18 | A1 | 11 | 2 | kyoto/morador:haruto |
| `ja.licao.irodori-a2-1-01` irodori-a2-1 · Lesson 1 | A2 | 7 | 2 | kyoto/morador:haruto |
| `ja.licao.irodori-a2-1-02` irodori-a2-1 · Lesson 2 | A2 | 9 | 2 | — |
| `ja.licao.irodori-a2-1-03` irodori-a2-1 · Lesson 3 | A2 | 8 | 2 | — |
| `ja.licao.irodori-a2-1-04` irodori-a2-1 · Lesson 4 | A2 | 6 | 4 | — |
| `ja.licao.irodori-a2-1-05` irodori-a2-1 · Lesson 5 | A2 | 7 | 1 | — |
| `ja.licao.irodori-a2-1-06` irodori-a2-1 · Lesson 6 | A2 | 8 | 3 | kyoto/haruto_oficina |
| `ja.licao.irodori-a2-1-07` irodori-a2-1 · Lesson 7 | A2 | 8 | 4 | — |
| `ja.licao.irodori-a2-1-08` irodori-a2-1 · Lesson 8 | A2 | 6 | 2 | — |
| `ja.licao.irodori-a2-1-09` irodori-a2-1 · Lesson 9 | A2 | 9 | 2 | — |
| `ja.licao.irodori-a2-1-10` irodori-a2-1 · Lesson 10 | A2 | 9 | 1 | — |
| `ja.licao.irodori-a2-1-11` irodori-a2-1 · Lesson 11 | A2 | 9 | 1 | kyoto/tanaka_oi |
| `ja.licao.irodori-a2-1-12` irodori-a2-1 · Lesson 12 | A2 | 8 | 1 | — |
| `ja.licao.irodori-a2-1-13` irodori-a2-1 · Lesson 13 | A2 | 9 | 3 | — |
| `ja.licao.irodori-a2-1-14` irodori-a2-1 · Lesson 14 | A2 | 8 | 0 | — |
| `ja.licao.irodori-a2-1-15` irodori-a2-1 · Lesson 15 | A2 | 10 | 2 | — |
| `ja.licao.irodori-a2-1-16` irodori-a2-1 · Lesson 16 | A2 | 9 | 0 | — |
| `ja.licao.irodori-a2-1-17` irodori-a2-1 · Lesson 17 | A2 | 8 | 0 | — |
| `ja.licao.irodori-a2-1-18` irodori-a2-1 · Lesson 18 | A2 | 10 | 2 | — |
| `ja.licao.jlpt-n5-00` jlpt-n5 · 認定の目安 · 聞く | A1 | 2 | 0 | — |
| `ja.licao.jlpt-2026-2-05` jlpt-2026-2 · N5 試験科目と時間 | A1 | 1 | 0 | — |
| `ja.licao.jogo-kyoto-00` jogo-kyoto · haruto_oi | A1 | 13 | 12 | kyoto/haruto_oi, kyoto/tanaka_oi, kyoto/haruto_oficina |

| Id | Nível | Fonte · seção | Exame | No jogo | Cenas que seguem | Estado |
|---|---|---|---|---|---|---|
| `ja.can.cumprimentar` Cumprimentar quem encontra (manhã, tarde, noite) | A1 | irodori-a1 · Lesson 1 · Can-do 1 | JLPT N5 聴解* | kyoto/haruto_oi, kyoto/lexicon, kyoto/mei_oi +1 | kyoto/haruto_oi | ouve e diz |
| `ja.can.despedir-se` Despedir-se ao sair de um lugar | A1 | irodori-a1 · Lesson 1 · Can-do 2 | JLPT N5 聴解* | kyoto/ajuda | — | ouve e diz |
| `ja.can.agradecer-e-desculpar` Agradecer e pedir desculpas | A1 | irodori-a1 · Lesson 1 · Can-do 3 | JLPT N5 聴解* | kyoto/haruto_oi, kyoto/kenji_hashi, kyoto/lexicon +4 | kyoto/haruto_oi, kyoto/tanaka_pago | ouve e diz |
| `ja.can.entender-figurinhas` Entender figurinhas de mensagem com cumprimento ou agradecimento | A1 | irodori-a1 · Lesson 1 · Can-do 4 | JLPT N5 言語知識（文法）・読解 › 読解* | kyoto/haruto_oi, kyoto/kenji_hashi, kyoto/lexicon +4 | — | ouve e diz |
| `ja.esc.hiragana` Ler e escrever hiragana | A1 | irodori-a1 · Lesson 1 · escrita | JLPT N5 言語知識（文字・語彙）* | — | — | falta |
| `ja.can.pedir-para-repetir` Pedir para repetir quando não entendeu | A1 | irodori-a1 · Lesson 2 · Can-do 1 | JLPT N5 聴解* | kyoto/ajuda | — | ouve e diz |
| `ja.can.dizer-que-linguas-fala` Dizer se fala japonês e perguntar que línguas o outro fala | A1 | irodori-a1 · Lesson 2 · Can-do 2 | JLPT N5 聴解* | — | — | falta |
| `ja.can.perguntar-como-se-diz` Perguntar como se diz algo em japonês | A1 | irodori-a1 · Lesson 2 · Can-do 3 | JLPT N5 聴解* | — | — | falta |
| `ja.esc.katakana` Ler e escrever katakana (palavras estrangeiras, nomes) | A1 | irodori-a1 · Lesson 2 · escrita | JLPT N5 言語知識（文字・語彙）* | — | — | falta |
| `ja.can.apresentar-se` Apresentar-se com nome e país ou cidade de origem | A1 | irodori-a1 · Lesson 3 · Can-do 1 | — | kyoto/haruto_oi, kyoto/kenji_konbini, kyoto/mei_oi +1 | kyoto/haruto_oi, kyoto/mei_oi | ouve e diz |
| `ja.can.escrever-nome-em-cracha` Escrever nome e país num crachá | A1 | irodori-a1 · Lesson 3 · Can-do 2 | — | — | — | sem forma |
| `ja.can.perguntar-origem` Perguntar e responder nome e origem ao conhecer alguém | A1 | irodori-a1 · Lesson 3 · Can-do 3 | JLPT N5 聴解* | — | — | falta |
| `ja.can.preencher-formulario` Preencher formulário com nome, nacionalidade e data de nascimento | A1 | irodori-a1 · Lesson 3 · Can-do 4 | — | — | — | sem forma |
| `ja.gram.desu` N です / N1 は N2 です: dizer o que algo ou alguém é | A1 | irodori-a1 · Lesson 3 · gramática 1 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/kenji_atatame +15 | kyoto/haruto_oi, kyoto/mei_oi | ouve e diz |
| `ja.gram.kara-kimashita` [lugar] から来ました: dizer de onde veio | A1 | irodori-a1 · Lesson 3 · gramática 2 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.n-wa-pergunta` N は？: perguntar só com o tema | A1 | irodori-a1 · Lesson 3 · gramática 3 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/kenji_atatame +16 ≈ | — | ouve e diz |
| `ja.gram.ka-pergunta` Frase + か: pergunta de sim ou não | A1 | irodori-a1 · Lesson 3 · gramática 4 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina, kyoto/kenji_kazu, kyoto/kenji_konbini +9 | — | ouve e diz |
| `ja.gram.mo` N も: "também" | A1 | irodori-a1 · Lesson 3 · gramática 5 | JLPT N5 言語知識（文法）・読解* | kyoto/ajuda, kyoto/haruto_oi, kyoto/kenji_kazu +4 ≈ | — | ouve e diz |
| `ja.gram.ja-nai-desu` N じゃないです: negar com substantivo | A1 | irodori-a1 · Lesson 3 · gramática 6 | JLPT N5 言語知識（文法）・読解* | kyoto/kenji_kazu, kyoto/yuki_foto | — | só ouve |
| `ja.esc.kanji-a1-l03` Kanji: nome, país, eu | A1 | irodori-a1 · Lesson 3 · escrita | JLPT N5 言語知識（文字・語彙）* | — | — | falta |
| `ja.can.entender-apresentacao-da-familia` Ouvir uma família sendo apresentada e saber quem é quem | A1 | irodori-a1 · Lesson 4 · Can-do 1 | JLPT N5 聴解* | — | kyoto/yuki_foto, kyoto/yuki_post, kyoto/morador:yuki | sem forma |
| `ja.can.dizer-onde-mora-e-idade` Perguntar e dizer onde mora e quantos anos tem | A1 | irodori-a1 · Lesson 4 · Can-do 2 | JLPT N5 聴解* | kyoto/yuki_idade, kyoto/yuki_post | kyoto/yuki_idade, kyoto/morador:yuki | ouve e diz |
| `ja.can.perguntar-sobre-foto` Perguntar e responder sobre uma foto ("quem é?") | A1 | irodori-a1 · Lesson 4 · Can-do 3 | JLPT N5 聴解* | kyoto/yuki_foto | kyoto/yuki_foto, kyoto/morador:yuki | ouve e diz |
| `ja.can.ler-post-de-amigo` Ler post curto de amigo em rede social, com ajuda da foto | A1 | irodori-a1 · Lesson 4 · Can-do 4 | JLPT N5 言語知識（文法）・読解 › 読解* | — | kyoto/yuki_post, kyoto/morador:yuki | sem forma |
| `ja.gram.to-e` N1 と N2: "e" entre substantivos | A1 | irodori-a1 · Lesson 4 · gramática 1 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/kenji_atatame +14 ≈ | kyoto/yuki_foto | ouve e diz |
| `ja.gram.interrogativos` Palavra interrogativa + ですか (何、だれ、どこ、何歳) | A1 | irodori-a1 · Lesson 4 · gramática 2 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina, kyoto/lexicon, kyoto/mei_oi +6 | kyoto/yuki_idade | ouve e diz |
| `ja.gram.ni-sunde-imasu` [lugar] に住んでいます: onde mora | A1 | irodori-a1 · Lesson 4 · gramática 3 | JLPT N5 言語知識（文法）・読解* | kyoto/yuki_idade, kyoto/yuki_post | kyoto/yuki_idade, kyoto/yuki_post | ouve e diz |
| `ja.gram.no-posse` N1 の N2: posse e relação | A1 | irodori-a1 · Lesson 4 · gramática 4 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/kenji_kazu +10 ≈ | kyoto/yuki_foto, kyoto/yuki_idade, kyoto/yuki_post | ouve e diz |
| `ja.esc.kanji-a1-l04` Kanji: pai, mãe, filho, Japão | A1 | irodori-a1 · Lesson 4 · escrita | JLPT N5 言語知識（文字・語彙）* | kyoto/kenji_caixa, kyoto/kenji_konbini, kyoto/sato_loja +3 | kyoto/yuki_foto, kyoto/yuki_post | ouve e diz |
| `ja.can.falar-de-gostos` Dizer de que comidas gosta e não gosta | A1 | irodori-a1 · Lesson 5 · Can-do 1 | JLPT N5 聴解* | — | kyoto/morador:tanaka | falta |
| `ja.can.gostos-comida-japonesa` Perguntar e responder sobre comida japonesa de que gosta ou não, recusando com educação | A1 | irodori-a1 · Lesson 5 · Can-do 2 | JLPT N5 聴解* | kyoto/yuki_post | — | só ouve |
| `ja.can.aceitar-bebida` Responder quando oferecem bebida, dizendo o que quer | A1 | irodori-a1 · Lesson 5 · Can-do 3 | JLPT N5 聴解* | kyoto/sato_kaimono, kyoto/tanaka_oi, kyoto/tanaka_pago | kyoto/tanaka_oi | ouve e diz |
| `ja.can.falar-do-cafe-da-manha` Perguntar e dizer o que come no café da manhã | A1 | irodori-a1 · Lesson 5 · Can-do 4 | JLPT N5 聴解* | — | — | falta |
| `ja.can.postar-foto-de-comida` Escrever legenda simples para foto de comida | A1 | irodori-a1 · Lesson 5 · Can-do 5 | — | — | — | sem forma |
| `ja.gram.ga-suki` N が好きです / N は好きじゃないです: gostar e não gostar | A1 | irodori-a1 · Lesson 5 · gramática 1 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.wa-chotto` N はちょっと…: recusar sem dizer "não" | A1 | irodori-a1 · Lesson 5 · gramática 2 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.masu` V-ます e forma de dicionário em perguntas | A1 | irodori-a1 · Lesson 5 · gramática 3 | JLPT N5 言語知識（文法）・読解* | kyoto/ajuda, kyoto/haruto_oficina, kyoto/haruto_oi +16 | — | ouve e diz |
| `ja.gram.wo-objeto` N を V-ます: objeto direto | A1 | irodori-a1 · Lesson 5 · gramática 4 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/kenji_hashi +10 ≈ | — | ouve e diz |
| `ja.gram.masen` V-ません / V-ないです: negação do verbo | A1 | irodori-a1 · Lesson 5 · gramática 5 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina, kyoto/kenji_kazu, kyoto/tanaka_oi +1 | — | só ouve |
| `ja.gram.frequencia-basica` いつも / よく / あまり〜ません: frequência | A1 | irodori-a1 · Lesson 5 · gramática 6 | JLPT N5 言語知識（文法）・読解* | kyoto/yuki_idade, kyoto/yuki_post | — | só ouve |
| `ja.esc.kanji-a1-l05` Kanji: água, comer, beber | A1 | irodori-a1 · Lesson 5 · escrita | JLPT N5 言語知識（文字・語彙）* | — | — | falta |
| `ja.can.ler-cardapio-fast-food` Ler cardápio de lanchonete e ver o que tem | A1 | irodori-a1 · Lesson 6 · Can-do 1 | JLPT N5 言語知識（文法）・読解 › 読解* | — | — | sem forma |
| `ja.can.pedir-em-lanchonete` Fazer pedido em lanchonete (comer aqui ou levar) | A1 | irodori-a1 · Lesson 6 · Can-do 2 | JLPT N5 聴解* | — | — | falta |
| `ja.can.escolher-prato` Dizer o que vai comer quando come com outras pessoas | A1 | irodori-a1 · Lesson 6 · Can-do 3 | JLPT N5 聴解* | kyoto/kenji_kazu | — | só ouve |
| `ja.can.pedir-comida` Pedir comida em restaurante e pedir prato ou copo | A1 | irodori-a1 · Lesson 6 · Can-do 4 | JLPT N5 聴解* | kyoto/ajuda, kyoto/kenji_atatame, kyoto/kenji_caixa +6 | kyoto/morador:tanaka | ouve e diz |
| `ja.can.ler-letreiros-de-restaurante` Ler letreiros e entender que tipo de restaurante é | A1 | irodori-a1 · Lesson 6 · Can-do 5 | JLPT N5 言語知識（文法）・読解 › 読解* | — | — | sem forma |
| `ja.gram.onegaishimasu-kudasai` N、おねがいします / N、ください: pedir | A1 | irodori-a1 · Lesson 6 · gramática 1 | JLPT N5 言語知識（文法）・読解* | kyoto/ajuda, kyoto/haruto_oficina, kyoto/kenji_atatame +11 | kyoto/tanaka_oi | ouve e diz |
| `ja.gram.ni-shimasu` N にします: escolher | A1 | irodori-a1 · Lesson 6 · gramática 2 | JLPT N5 言語知識（文法）・読解* | kyoto/kenji_kazu | — | só ouve |
| `ja.gram.contar-no-pedido` N、[número] ください: pedir quantidade (ひとつ、ふたつ…) | A1 | irodori-a1 · Lesson 6 · gramática 3 | JLPT N5 言語知識（文法）・読解* | kyoto/kenji_kazu, kyoto/kenji_preco | — | ouve e diz |
| `ja.gram.arimasu-ka` N（は）ありますか: perguntar se tem | A1 | irodori-a1 · Lesson 6 · gramática 4 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.esc.kanji-a1-l06` Kanji: peixe, carne, gostar | A1 | irodori-a1 · Lesson 6 · escrita | JLPT N5 言語知識（文字・語彙）* | kyoto/yuki_foto | — | só ouve |
| `ja.can.entender-tour-pela-casa` Entender explicação simples ao conhecer uma casa | A1 | irodori-a1 · Lesson 7 · Can-do 1 | JLPT N5 聴解* | — | — | sem forma |
| `ja.can.perguntar-o-que-a-casa-tem` Perguntar se a casa ou quarto tem o que precisa | A1 | irodori-a1 · Lesson 7 · Can-do 2 | JLPT N5 聴解* | — | — | falta |
| `ja.can.descrever-casa` Dizer onde mora e como é a casa | A1 | irodori-a1 · Lesson 7 · Can-do 3 | JLPT N5 聴解* | — | — | falta |
| `ja.can.falar-tipo-de-moradia` Perguntar e responder em que tipo de moradia vive | A1 | irodori-a1 · Lesson 7 · Can-do 4 | JLPT N5 聴解* | — | — | falta |
| `ja.can.ler-botoes-de-aparelhos` Ler botões de aparelhos (controle do ar-condicionado, máquina de lavar) | A1 | irodori-a1 · Lesson 7 · Can-do 5 | JLPT N5 言語知識（文法）・読解 › 読解* | — | — | sem forma |
| `ja.gram.koko-wa` ここは [lugar] です: apresentar um cômodo ou lugar | A1 | irodori-a1 · Lesson 7 · gramática 1 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina | kyoto/haruto_oficina | só ouve |
| `ja.gram.ni-ga-arimasu` [lugar] に N があります: existência de coisas | A1 | irodori-a1 · Lesson 7 · gramática 2 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.arimasen` （N は）ありません / ないです: não ter | A1 | irodori-a1 · Lesson 7 · gramática 3 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina, kyoto/kenji_kazu, kyoto/tanaka_oi | kyoto/haruto_oficina | só ouve |
| `ja.gram.adjetivos-na-i` Adjetivos ナ e イ com です | A1 | irodori-a1 · Lesson 7 · gramática 4 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina | — | ouve e diz |
| `ja.gram.adjetivos-negativo` ナA じゃないです / イA くないです: negação do adjetivo | A1 | irodori-a1 · Lesson 7 · gramática 5 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.esc.kanji-a1-l07` Kanji: casa, novo, amplo, velho | A1 | irodori-a1 · Lesson 7 · escrita | JLPT N5 言語知識（文字・語彙）* | kyoto/yuki_post | — | só ouve |
| `ja.can.entender-salas-do-trabalho` Entender explicação de que sala é qual ao conhecer um local | A1 | irodori-a1 · Lesson 8 · Can-do 1 | JLPT N5 聴解* | — | — | sem forma |
| `ja.can.perguntar-onde-alguem-esta` Perguntar e dizer onde alguém está | A1 | irodori-a1 · Lesson 8 · Can-do 2 | JLPT N5 聴解* | kyoto/mei_oi | kyoto/mei_oi | ouve e diz |
| `ja.can.perguntar-onde-objeto-esta` Perguntar e dizer onde um objeto está | A1 | irodori-a1 · Lesson 8 · Can-do 3 | JLPT N5 聴解* | kyoto/haruto_oficina, kyoto/mei_oi, kyoto/sato_placas | kyoto/haruto_oficina | só ouve |
| `ja.can.ler-placa-de-sala` Ler placa na porta e saber que sala é | A1 | irodori-a1 · Lesson 8 · Can-do 4 | JLPT N5 言語知識（文法）・読解 › 読解* | — | — | sem forma |
| `ja.gram.de-lugar-de-acao` [lugar] で V-ます: onde a ação acontece | A1 | irodori-a1 · Lesson 8 · gramática 1 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/kenji_atatame +15 ≈ | — | ouve e diz |
| `ja.gram.ni-imasu` [pessoa] は [lugar] にいます: onde alguém está | A1 | irodori-a1 · Lesson 8 · gramática 2 | JLPT N5 言語知識（文法）・読解* | kyoto/mei_oi | — | só ouve |
| `ja.gram.imasen` （pessoa は）いません / いないです | A1 | irodori-a1 · Lesson 8 · gramática 3 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina | — | só ouve |
| `ja.gram.koko-soko-asoko` ここ / そこ / あそこ: aqui, aí, ali | A1 | irodori-a1 · Lesson 8 · gramática 4 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/lexicon +4 | kyoto/haruto_oficina | só ouve |
| `ja.gram.no-posicao` N の [posição] にあります: em cima, embaixo, dentro | A1 | irodori-a1 · Lesson 8 · gramática 5 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.esc.kanji-a1-l08` Kanji: em cima, embaixo, dentro | A1 | irodori-a1 · Lesson 8 · escrita | JLPT N5 言語知識（文字・語彙）* | kyoto/yuki_foto ≈ | — | só ouve |
| `ja.can.falar-horario-de-dormir-e-acordar` Perguntar e dizer a que horas acorda e dorme | A1 | irodori-a1 · Lesson 9 · Can-do 1 | JLPT N5 聴解* | — | — | falta |
| `ja.can.entender-agenda-do-dia` Entender explicação simples da rotina de um dia | A1 | irodori-a1 · Lesson 9 · Can-do 2 | JLPT N5 聴解* | — | — | sem forma |
| `ja.can.ler-quadro-de-agenda` Ler um quadro de horários e entender a agenda dos outros | A1 | irodori-a1 · Lesson 9 · Can-do 3 | JLPT N5 言語知識（文法）・読解 › 読解* | — | — | sem forma |
| `ja.can.combinar-dia` Combinar um dia dizendo quando está livre | A1 | irodori-a1 · Lesson 9 · Can-do 4 | JLPT N5 聴解* | — | — | falta |
| `ja.gram.ni-tempo` [hora] に V-ます / [hora] ごろ: quando | A1 | irodori-a1 · Lesson 9 · gramática 1 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.kara-made-tempo` [hora] から [hora] まで: de… até | A1 | irodori-a1 · Lesson 9 · gramática 2 | JLPT N5 言語知識（文法）・読解* | kyoto/sato_loja, kyoto/yuki_idade | — | só ouve |
| `ja.gram.ga-ii-desu` [data] がいいです: preferência de data | A1 | irodori-a1 · Lesson 9 · gramática 3 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.esc.kanji-a1-l09` Kanji dos dias da semana | A1 | irodori-a1 · Lesson 9 · escrita | JLPT N5 言語知識（文字・語彙）* | — | — | falta |
| `ja.can.entender-instrucoes-curtas` Entender instruções curtas e saber o que fazer | A1 | irodori-a1 · Lesson 10 · Can-do 1 | JLPT N5 聴解* | — | — | sem forma |
| `ja.can.confirmar-instrucao` Confirmar e pedir para repetir o essencial de uma instrução | A1 | irodori-a1 · Lesson 10 · Can-do 2 | JLPT N5 聴解* | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/kenji_kazu +8 | — | ouve e diz |
| `ja.can.ler-bilhete` Ler bilhete escrito à mão com instruções | A1 | irodori-a1 · Lesson 10 · Can-do 3 | JLPT N5 言語知識（文法）・読解 › 読解* | — | — | sem forma |
| `ja.can.pedir-emprestado` Pedir algo emprestado | A1 | irodori-a1 · Lesson 10 · Can-do 4 | JLPT N5 聴解* | — | — | falta |
| `ja.can.conferir-lista` Conferir uma lista de itens | A1 | irodori-a1 · Lesson 10 · Can-do 5 | JLPT N5 言語知識（文法）・読解 › 読解* | — | — | sem forma |
| `ja.gram.te-kudasai` V-てください / V-て / V-てくれる？: pedir ação | A1 | irodori-a1 · Lesson 10 · gramática 1 | JLPT N5 言語知識（文法）・読解* | kyoto/kenji_atatame, kyoto/mei_oi, kyoto/sato_placas +3 | — | ouve e diz |
| `ja.gram.desu-ne-confirmar` N ですね: confirmar | A1 | irodori-a1 · Lesson 10 · gramática 2 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/kenji_kazu +8 | — | ouve e diz |
| `ja.gram.pedir-emprestado` N、かしてください / かりてもいいですか / いいですか | A1 | irodori-a1 · Lesson 10 · gramática 3 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.esc.kanji-a1-l10` Kanji: manhã, meio-dia, noite, horas, minutos, meia | A1 | irodori-a1 · Lesson 10 · escrita | JLPT N5 言語知識（文字・語彙）* | kyoto/kenji_preco, kyoto/mei_oi ≈ | — | ouve e diz |
| `ja.can.falar-de-hobbies` Responder quando perguntam seu hobby | A1 | irodori-a1 · Lesson 11 · Can-do 1 | JLPT N5 聴解* | — | kyoto/morador:haruto | falta |
| `ja.can.conversar-sobre-preferidos` Perguntar e responder sobre hobbies e coisas preferidas | A1 | irodori-a1 · Lesson 11 · Can-do 2 | JLPT N5 聴解* | — | — | falta |
| `ja.can.falar-do-dia-de-folga` Contar o que faz nos dias de folga | A1 | irodori-a1 · Lesson 11 · Can-do 3 | JLPT N5 聴解* | kyoto/yuki_foto, kyoto/yuki_idade | kyoto/morador:mei | só ouve |
| `ja.can.ler-perfil` Ler perfil simples de rede social e ver do que a pessoa gosta | A1 | irodori-a1 · Lesson 11 · Can-do 4 | JLPT N5 言語知識（文法）・読解 › 読解* | — | — | sem forma |
| `ja.gram.wa-nan-desu-ka` N は何ですか: perguntar o que é | A1 | irodori-a1 · Lesson 11 · gramática 1 | JLPT N5 言語知識（文法）・読解* | kyoto/yuki_foto | — | ouve e diz |
| `ja.gram.donna` どんな N: que tipo de | A1 | irodori-a1 · Lesson 11 · gramática 2 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.amari-grau` あまり + adjetivo negativo: "não muito" | A1 | irodori-a1 · Lesson 11 · gramática 3 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.frequencia-ampliada` いつも / たいてい / よく / ときどき; あまり / ぜんぜん + negativo | A1 | irodori-a1 · Lesson 11 · gramática 4 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.to-de-companhia` [pessoa] と [lugar] で V-ます: com quem e onde | A1 | irodori-a1 · Lesson 11 · gramática 5 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/kenji_atatame +16 ≈ | — | ouve e diz |
| `ja.esc.kanji-a1-l11` Kanji: ler, ouvir, ver, livro, amigo, o quê | A1 | irodori-a1 · Lesson 11 · escrita | JLPT N5 言語知識（文字・語彙）* | kyoto/yuki_post | — | ouve e diz |
| `ja.can.ler-aviso-de-evento` Ler aviso de evento e achar data, hora e lugar | A1 | irodori-a1 · Lesson 12 · Can-do 1 | JLPT N5 言語知識（文法）・読解 › 読解* | — | — | sem forma |
| `ja.can.perguntar-se-vai-ao-evento` Perguntar e responder se vai a um evento | A1 | irodori-a1 · Lesson 12 · Can-do 2 | JLPT N5 聴解* | — | — | falta |
| `ja.can.convidar-e-combinar` Convidar, aceitar e dizer quando pode | A1 | irodori-a1 · Lesson 12 · Can-do 3 | JLPT N5 聴解* | — | — | falta |
| `ja.can.responder-convite-por-mensagem` Responder por mensagem a um convite | A1 | irodori-a1 · Lesson 12 · Can-do 4 | — | — | — | sem forma |
| `ja.gram.ga-arimasu-evento` [data] に [lugar] で [evento] があります | A1 | irodori-a1 · Lesson 12 · gramática 1 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.ni-ikimasu` N に行きます: ir a | A1 | irodori-a1 · Lesson 12 · gramática 2 | JLPT N5 言語知識（文法）・読解* | kyoto/yuki_idade | — | só ouve |
| `ja.gram.masen-ka` V-ませんか: convidar | A1 | irodori-a1 · Lesson 12 · gramática 3 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.mashou` V-ましょう: vamos | A1 | irodori-a1 · Lesson 12 · gramática 4 | JLPT N5 言語知識（文法）・読解* | kyoto/kenji_caixa, kyoto/kenji_konbini, kyoto/sato_loja | — | só ouve |
| `ja.gram.ni-ikimasu-finalidade` V(ます)に行きます: ir para fazer | A1 | irodori-a1 · Lesson 12 · gramática 5 | JLPT N5 言語知識（文法）・読解* | kyoto/yuki_idade | — | só ouve |
| `ja.esc.kanji-a1-l12` Kanji de datas: ano, mês, dia, hoje, esta semana, da próxima vez | A1 | irodori-a1 · Lesson 12 · escrita | JLPT N5 言語知識（文字・語彙）* | kyoto/kenji_preco, kyoto/yuki_foto | — | só ouve |
| `ja.can.perguntar-se-o-trem-vai` Perguntar se o trem ou ônibus vai para onde quer e entender a resposta | A1 | irodori-a1 · Lesson 13 · Can-do 1 | JLPT N5 聴解* | — | — | falta |
| `ja.can.entender-anuncio-da-estacao` Ouvir o nome da estação no anúncio do trem e perguntar se não entendeu | A1 | irodori-a1 · Lesson 13 · Can-do 2 | JLPT N5 聴解* | kyoto/haruto_oficina, kyoto/kenji_kazu, kyoto/kenji_konbini +9 | — | ouve e diz |
| `ja.can.dizer-como-vai-e-quanto-demora` Dizer como vai ao trabalho e quanto tempo leva | A1 | irodori-a1 · Lesson 13 · Can-do 3 | JLPT N5 聴解* | — | — | falta |
| `ja.can.perguntar-caminho` Perguntar como chegar a um lugar e entender a resposta | A1 | irodori-a1 · Lesson 13 · Can-do 4 | JLPT N5 聴解* | kyoto/haruto_oficina, kyoto/mei_oi, kyoto/sato_andares +1 | kyoto/morador:mei | ouve e diz |
| `ja.can.ler-placas-da-estacao` Ler placas comuns de estação | A1 | irodori-a1 · Lesson 13 · Can-do 5 | JLPT N5 言語知識（文法）・読解 › 読解* | — | kyoto/morador:mei | falta |
| `ja.gram.kono-ikimasu-ka` この [veículo] は [lugar] に行きますか | A1 | irodori-a1 · Lesson 13 · gramática 1 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.koko-wa-desu-ka` ここは [lugar] ですか: confirmar onde está | A1 | irodori-a1 · Lesson 13 · gramática 2 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina | — | só ouve |
| `ja.gram.de-meio-de-transporte` [veículo] で来ます: meio de transporte | A1 | irodori-a1 · Lesson 13 · gramática 3 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.kakarimasu` [tempo] かかります: quanto demora | A1 | irodori-a1 · Lesson 13 · gramática 4 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.noru-oriru` [lugar] で [veículo] に乗ります / を降ります | A1 | irodori-a1 · Lesson 13 · gramática 5 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.kara-made-lugar` [lugar] から [lugar] まで: de… até (espaço) | A1 | irodori-a1 · Lesson 13 · gramática 6 | JLPT N5 言語知識（文法）・読解* | kyoto/sato_loja, kyoto/yuki_idade | — | só ouve |
| `ja.esc.kanji-a1-l13` Kanji: pontos cardeais, empresa, vir, ir, embarcar | A1 | irodori-a1 · Lesson 13 · escrita | JLPT N5 言語知識（文字・語彙）* | kyoto/yuki_idade | — | só ouve |
| `ja.can.perguntar-onde-fica-o-banheiro` Perguntar onde fica o banheiro, o caixa eletrônico etc. | A1 | irodori-a1 · Lesson 14 · Can-do 1 | JLPT N5 聴解* | — | — | falta |
| `ja.can.dizer-onde-esta-ao-telefone` Dizer ao telefone onde você está | A1 | irodori-a1 · Lesson 14 · Can-do 2 | JLPT N5 聴解* | — | — | falta |
| `ja.can.comentar-a-cidade` Dar impressões quando alguém mostra a cidade | A1 | irodori-a1 · Lesson 14 · Can-do 3 | JLPT N5 聴解* | — | — | falta |
| `ja.can.ler-horario-de-funcionamento` Ler placa de loja e saber quando abre ou fecha | A1 | irodori-a1 · Lesson 14 · Can-do 4 | JLPT N5 言語知識（文法）・読解 › 読解* | — | — | falta |
| `ja.gram.ni-arimasu-ka-lugar` [lugar] に N（は）ありますか | A1 | irodori-a1 · Lesson 14 · gramática 1 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.no-mae-ni-imasu` N の [posição] にいます: onde estou | A1 | irodori-a1 · Lesson 14 · gramática 2 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.adjetivo-mais-substantivo` ナA な N ですね / イA い N ですね: comentar | A1 | irodori-a1 · Lesson 14 · gramática 3 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/kenji_kazu +8 | — | ouve e diz |
| `ja.esc.kanji-a1-l14` Kanji: grande, pequeno, alto, baixo, frente, atrás, lado | A1 | irodori-a1 · Lesson 14 · escrita | JLPT N5 言語知識（文字・語彙）* | kyoto/yuki_foto, kyoto/yuki_idade | — | só ouve |
| `ja.can.perguntar-onde-comprar` Perguntar onde comprar algo e entender a resposta | A1 | irodori-a1 · Lesson 15 · Can-do 1 | JLPT N5 聴解* | kyoto/sato_loja | kyoto/sato_loja, kyoto/morador:sato | ouve e diz |
| `ja.can.ler-guia-de-andares` Ler o guia de andares de uma loja | A1 | irodori-a1 · Lesson 15 · Can-do 2 | JLPT N5 言語知識（文法）・読解 › 読解* | — | kyoto/sato_andares, kyoto/morador:sato | sem forma |
| `ja.can.perguntar-andar-do-produto` Perguntar a um funcionário em que andar fica um produto | A1 | irodori-a1 · Lesson 15 · Can-do 3 | JLPT N5 聴解* | kyoto/sato_andares | kyoto/sato_andares, kyoto/morador:sato | ouve e diz |
| `ja.can.comentar-produtos` Comentar produtos com um amigo durante as compras | A1 | irodori-a1 · Lesson 15 · Can-do 4 | JLPT N5 聴解* | kyoto/sato_kaimono | kyoto/sato_kaimono, kyoto/morador:sato | ouve e diz |
| `ja.can.ler-placas-de-loja` Ler placas comuns de loja e shopping | A1 | irodori-a1 · Lesson 15 · Can-do 5 | JLPT N5 言語知識（文法）・読解 › 読解* | kyoto/sato_placas ≈ | kyoto/sato_placas, kyoto/morador:sato | ouve e diz |
| `ja.gram.ga-hoshii` N がほしいんですが: dizer que precisa de algo | A1 | irodori-a1 · Lesson 15 · gramática 1 | JLPT N5 言語知識（文法）・読解* | kyoto/sato_loja | kyoto/sato_loja, kyoto/morador:sato | ouve e diz |
| `ja.gram.adjetivo-desu-ne` ナA ですね / イA いですね: comentário | A1 | irodori-a1 · Lesson 15 · gramática 2 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/kenji_kazu +8 | kyoto/sato_kaimono, kyoto/morador:sato | ouve e diz |
| `ja.gram.exclamacao-adjetivo` Adjetivo sozinho como exclamação (たかい！) | A1 | irodori-a1 · Lesson 15 · gramática 3 | JLPT N5 言語知識（文法）・読解* | — | kyoto/sato_kaimono, kyoto/morador:sato | sem forma |
| `ja.esc.kanji-a1-l15` Kanji de loja: entrada, saída, andar, empurrar, puxar, barato | A1 | irodori-a1 · Lesson 15 · escrita | JLPT N5 言語知識（文字・語彙）* | kyoto/kenji_preco, kyoto/sato_kaimono, kyoto/sato_placas | kyoto/sato_kaimono, kyoto/sato_placas, kyoto/morador:sato | ouve e diz |
| `ja.can.entender-preco` Ouvir e entender o preço de um produto | A1 | irodori-a1 · Lesson 16 · Can-do 1 | JLPT N5 聴解* | kyoto/kenji_caixa, kyoto/kenji_konbini, kyoto/kenji_preco | kyoto/kenji_preco, kyoto/kenji_caixa, kyoto/morador:kenji | ouve e diz |
| `ja.can.perguntar-preco` Perguntar o preço e entender a resposta | A1 | irodori-a1 · Lesson 16 · Can-do 2 | JLPT N5 聴解* | kyoto/kenji_konbini | kyoto/kenji_konbini, kyoto/morador:tanaka, kyoto/morador:kenji | ouve e diz |
| `ja.can.pedir-quantidade` Dizer quanto ou quantos quer ao comprar | A1 | irodori-a1 · Lesson 16 · Can-do 3 | JLPT N5 聴解* | kyoto/kenji_kazu | kyoto/kenji_kazu, kyoto/morador:kenji | ouve e diz |
| `ja.can.responder-no-caixa` Responder às perguntas do caixa da loja de conveniência (sacola, hashi, esquentar) | A1 | irodori-a1 · Lesson 16 · Can-do 4 | JLPT N5 聴解* | kyoto/kenji_atatame, kyoto/kenji_caixa, kyoto/kenji_hashi +1 | kyoto/kenji_caixa, kyoto/kenji_atatame, kyoto/kenji_hashi, kyoto/morador:kenji | ouve e diz |
| `ja.can.ler-desconto` Ler placa de desconto e entender o preço | A1 | irodori-a1 · Lesson 16 · Can-do 5 | JLPT N5 言語知識（文法）・読解 › 読解* | kyoto/kenji_preco ≈ | kyoto/kenji_preco, kyoto/morador:kenji | ouve e diz |
| `ja.gram.kore-ikura` これ / それ / あれ（は）いくらですか | A1 | irodori-a1 · Lesson 16 · gramática 1 | JLPT N5 言語知識（文法）・読解* | kyoto/kenji_konbini, kyoto/tanaka_oi, kyoto/yuki_foto | kyoto/kenji_konbini, kyoto/morador:kenji | ouve e diz |
| `ja.gram.kono-sono-ano` この / その / あの + N | A1 | irodori-a1 · Lesson 16 · gramática 2 | JLPT N5 言語知識（文法）・読解* | kyoto/kenji_kazu, kyoto/kenji_konbini, kyoto/kenji_preco +4 | kyoto/kenji_konbini, kyoto/morador:kenji | ouve e diz |
| `ja.gram.zutsu` [quantidade] ずつ: cada | A1 | irodori-a1 · Lesson 16 · gramática 3 | JLPT N5 言語知識（文法）・読解* | kyoto/kenji_kazu | kyoto/kenji_kazu, kyoto/morador:kenji | ouve e diz |
| `ja.esc.kanji-a1-l16` Kanji dos números de um a dez | A1 | irodori-a1 · Lesson 16 · escrita | JLPT N5 言語知識（文字・語彙）* | kyoto/kenji_preco, kyoto/yuki_post ≈ | kyoto/kenji_preco, kyoto/morador:kenji | ouve e diz |
| `ja.can.dizer-o-que-fez` Dizer o que fez no dia de folga | A1 | irodori-a1 · Lesson 17 · Can-do 1 | JLPT N5 聴解* | kyoto/kenji_konbini | — | só ouve |
| `ja.can.contar-impressoes` Contar o que fez e o que achou | A1 | irodori-a1 · Lesson 17 · Can-do 2 | JLPT N5 聴解* | kyoto/yuki_foto | — | só ouve |
| `ja.can.ler-post-de-passeio` Ler post curto sobre um passeio, com ajuda da foto | A1 | irodori-a1 · Lesson 17 · Can-do 3 | JLPT N5 言語知識（文法）・読解 › 読解* | — | — | sem forma |
| `ja.can.ler-tabela-de-precos` Ler a tabela de preços de um lugar público e saber quanto pagar | A1 | irodori-a1 · Lesson 17 · Can-do 4 | JLPT N5 言語知識（文法）・読解 › 読解* | kyoto/yuki_foto, kyoto/yuki_idade, kyoto/yuki_post | — | ouve e diz |
| `ja.can.mandar-mensagem-depois-do-passeio` Mandar mensagem com impressões depois de sair junto | A1 | irodori-a1 · Lesson 17 · Can-do 5 | — | — | — | sem forma |
| `ja.gram.mashita` V-ました / V-ませんでした: passado | A1 | irodori-a1 · Lesson 17 · gramática 1 | JLPT N5 言語知識（文法）・読解* | kyoto/kenji_atatame, kyoto/kenji_caixa, kyoto/kenji_hashi +6 | — | só ouve |
| `ja.gram.nanimo-dokonimo` 何も / どこにも + negativo: nada, lugar nenhum | A1 | irodori-a1 · Lesson 17 · gramática 2 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.adjetivo-passado` ナA でした / イA かったです | A1 | irodori-a1 · Lesson 17 · gramática 3 | JLPT N5 言語知識（文法）・読解* | kyoto/yuki_foto, kyoto/yuki_idade, kyoto/yuki_post | — | só ouve |
| `ja.gram.deshita` N でした: passado do substantivo | A1 | irodori-a1 · Lesson 17 · gramática 4 | JLPT N5 言語知識（文法）・読解* | kyoto/yuki_idade, kyoto/yuki_post | — | só ouve |
| `ja.gram.passado-negativo` じゃなかったです / くなかったです | A1 | irodori-a1 · Lesson 17 · gramática 5 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.esc.kanji-a1-l17` Kanji: cem, mil, dez mil, iene, folga, filme, japonês, estudar, comprar | A1 | irodori-a1 · Lesson 17 · escrita | JLPT N5 言語知識（文字・語彙）* | kyoto/kenji_caixa, kyoto/kenji_konbini, kyoto/sato_loja +2 | — | só ouve |
| `ja.can.falar-de-planos` Perguntar e dizer o que quer fazer nas folgas | A1 | irodori-a1 · Lesson 18 · Can-do 1 | JLPT N5 聴解* | — | — | falta |
| `ja.can.dizer-o-que-quer-fazer-no-japao` Dizer o que quer fazer no Japão | A1 | irodori-a1 · Lesson 18 · Can-do 2 | JLPT N5 聴解* | — | — | falta |
| `ja.can.escrever-post-de-passeio` Escrever post curto sobre o que fez na folga | A1 | irodori-a1 · Lesson 18 · Can-do 3 | — | — | — | sem forma |
| `ja.can.contar-viagem` Contar uma viagem e o que achou | A1 | irodori-a1 · Lesson 18 · Can-do 4 | JLPT N5 聴解* | kyoto/kenji_atatame, kyoto/kenji_caixa, kyoto/kenji_hashi +6 | kyoto/morador:haruto | só ouve |
| `ja.gram.tai-desu` V-たいです: querer fazer | A1 | irodori-a1 · Lesson 18 · gramática 1 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.dokoka` どこか V-ます: algum lugar | A1 | irodori-a1 · Lesson 18 · gramática 2 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.ato-conector` S1。あと、S2。: e mais | A1 | irodori-a1 · Lesson 18 · gramática 3 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.e-ikimasu` [lugar] へ行きます: direção | A1 | irodori-a1 · Lesson 18 · gramática 4 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.sorekara` S1。それから、S2。: depois | A1 | irodori-a1 · Lesson 18 · gramática 5 | JLPT N5 言語知識（文法）・読解* | — | — | falta |
| `ja.gram.soreni-demo` それに / でも: além disso, mas | A1 | irodori-a1 · Lesson 18 · gramática 6 | JLPT N5 言語知識（文法）・読解* | kyoto/haruto_oi, kyoto/kenji_preco, kyoto/yuki_idade +1 | — | só ouve |
| `ja.esc.kanji-a1-l18` Kanji de viagem: fonte termal, plano, semana que vem, encontrar, entrar, viajar | A1 | irodori-a1 · Lesson 18 · escrita | JLPT N5 言語知識（文字・語彙）* | — | — | falta |
| `ja.can.reencontrar-alguem` Cumprimentar quem não vê há muito tempo | A2 | irodori-a2-1 · Lesson 1 · Can-do 01 | — | — | — | falta |
| `ja.can.contar-como-tem-passado` Contar como tem passado e há quanto tempo está no país | A2 | irodori-a2-1 · Lesson 1 · Can-do 02 | — | — | — | falta |
| `ja.can.falar-do-trabalho` Falar do seu trabalho | A2 | irodori-a2-1 · Lesson 1 · Can-do 03 | — | — | kyoto/morador:haruto | falta |
| `ja.gram.estilo-polido-e-simples` Estilo polido (です/ます) e simples (だ/る) e quando usar cada um | A2 | irodori-a2-1 · Lesson 1 · gramática 1 | — | — | — | sem forma |
| `ja.gram.duracao-ni-narimasu` [duração] になります: há quanto tempo | A2 | irodori-a2-1 · Lesson 1 · gramática 2 | — | — | — | falta |
| `ja.gram.te-imasu-estado` V-ています ①: situação atual (trabalho, moradia) | A2 | irodori-a2-1 · Lesson 1 · gramática 3 | — | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/mei_oi +1 | — | só ouve |
| `ja.esc.kanji-a2-l01` Kanji: estudante, escola, vida, trabalho, trabalhar | A2 | irodori-a2-1 · Lesson 1 · escrita | — | kyoto/yuki_idade | — | só ouve |
| `ja.can.falar-do-hobby-com-verbo` Falar de hobbies e do que gosta de fazer | A2 | irodori-a2-1 · Lesson 2 · Can-do 04 | — | — | — | falta |
| `ja.can.perguntar-sobre-folga` Perguntar e responder o que faz nos dias de folga | A2 | irodori-a2-1 · Lesson 2 · Can-do 05 | — | — | — | sem forma |
| `ja.can.ler-apresentacao-de-equipe` Ler apresentações curtas de pessoas de uma equipe | A2 | irodori-a2-1 · Lesson 2 · Can-do 06 | — | — | — | sem forma |
| `ja.can.escrever-autoapresentacao` Escrever sobre hobbies e folgas para se apresentar | A2 | irodori-a2-1 · Lesson 2 · Can-do 07 | — | — | — | sem forma |
| `ja.gram.koto-desu` V-ることです: o hobby é fazer | A2 | irodori-a2-1 · Lesson 2 · gramática 1 | — | — | — | falta |
| `ja.gram.no-ga-suki` V-るのが好きです: gostar de fazer | A2 | irodori-a2-1 · Lesson 2 · gramática 2 | — | — | — | falta |
| `ja.gram.te-forma-sequencia` V1-て、V2: encadear ações | A2 | irodori-a2-1 · Lesson 2 · gramática 3 | — | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/kenji_atatame +8 ≈ | — | ouve e diz |
| `ja.gram.ga-dekimasu` N ができます: saber fazer | A2 | irodori-a2-1 · Lesson 2 · gramática 4 | — | — | — | falta |
| `ja.esc.kanji-a2-l02` Kanji: pessoa, cachorro, família, fim de tarde, inglês, música, aprender, falar, sair | A2 | irodori-a2-1 · Lesson 2 · escrita | — | kyoto/yuki_foto, kyoto/yuki_post | — | ouve e diz |
| `ja.can.entender-video-sobre-estacoes` Entender vídeo curto sobre as estações no Japão | A2 | irodori-a2-1 · Lesson 3 · Can-do 08 | — | — | — | sem forma |
| `ja.can.descrever-estacoes-do-seu-pais` Descrever as estações do seu país | A2 | irodori-a2-1 · Lesson 3 · Can-do 09 | — | — | — | sem forma |
| `ja.can.dizer-estacao-preferida` Dizer a estação de que mais gosta e por quê | A2 | irodori-a2-1 · Lesson 3 · Can-do 10 | — | — | — | falta |
| `ja.gram.ni-naru` N に / ナA に / イA く なります: tornar-se | A2 | irodori-a2-1 · Lesson 3 · gramática 1 | — | — | — | falta |
| `ja.gram.ichiban` いちばん: o mais | A2 | irodori-a2-1 · Lesson 3 · gramática 2 | — | — | — | falta |
| `ja.gram.kara-motivo` S1 から、S2: porque | A2 | irodori-a2-1 · Lesson 3 · gramática 3 | — | kyoto/sato_loja, kyoto/yuki_idade | — | só ouve |
| `ja.gram.ya-toka` N1 や N2 / N1 とか: exemplos | A2 | irodori-a2-1 · Lesson 3 · gramática 4 | — | kyoto/sato_andares | — | só ouve |
| `ja.esc.kanji-a2-l03` Kanji das estações e do clima | A2 | irodori-a2-1 · Lesson 3 · escrita | — | — | — | falta |
| `ja.can.comentar-o-tempo` Cumprimentar comentando o tempo | A2 | irodori-a2-1 · Lesson 4 · Can-do 11 | — | — | — | falta |
| `ja.can.entender-previsao-do-tempo` Entender a previsão do tempo | A2 | irodori-a2-1 · Lesson 4 · Can-do 12 | — | kyoto/sato_kaimono | — | só ouve |
| `ja.can.ler-aviso-de-tufao` Ler posts simples sobre o tempo (tufão, chuva forte) | A2 | irodori-a2-1 · Lesson 4 · Can-do 13 | — | — | — | sem forma |
| `ja.gram.ne-simpatia` S ね: buscar concordância | A2 | irodori-a2-1 · Lesson 4 · gramática 1 | — | kyoto/ajuda, kyoto/haruto_oficina, kyoto/haruto_oi +14 ≈ | — | ouve e diz |
| `ja.gram.deshou` 〜でしょう: provavelmente | A2 | irodori-a2-1 · Lesson 4 · gramática 2 | — | kyoto/sato_kaimono | — | só ouve |
| `ja.esc.kanji-a2-l04` Kanji do tempo: tempo, sol, chuva, neve, vento, ontem, amanhã | A2 | irodori-a2-1 · Lesson 4 · escrita | — | kyoto/yuki_post | — | só ouve |
| `ja.can.dar-impressoes-da-cidade` Dizer como é a cidade onde mora | A2 | irodori-a2-1 · Lesson 5 · Can-do 14 | — | — | — | sem forma |
| `ja.can.perguntar-lugares-recomendados` Perguntar por lugares recomendados | A2 | irodori-a2-1 · Lesson 5 · Can-do 15 | — | — | — | falta |
| `ja.can.ler-mapa-da-cidade` Tirar informação de um mapa do bairro | A2 | irodori-a2-1 · Lesson 5 · Can-do 16 | — | — | — | sem forma |
| `ja.gram.te-de-ligar-adjetivos` N で / ナA で / イA くて: ligar características | A2 | irodori-a2-1 · Lesson 5 · gramática 1 | — | kyoto/yuki_idade | — | só ouve |
| `ja.gram.kedo` 〜けど: mas | A2 | irodori-a2-1 · Lesson 5 · gramática 2 | — | — | — | falta |
| `ja.gram.koto-ga-dekimasu` V-ることができます: poder fazer | A2 | irodori-a2-1 · Lesson 5 · gramática 3 | — | — | — | falta |
| `ja.esc.kanji-a2-l05` Kanji: cidade, loja, refeitório, conveniente, silencioso, famoso, longe | A2 | irodori-a2-1 · Lesson 5 · escrita | — | — | — | falta |
| `ja.can.pedir-direcoes-a-pe` Pedir e entender direções a pé | A2 | irodori-a2-1 · Lesson 6 · Can-do 17 | — | — | — | falta |
| `ja.can.pedir-direcoes-por-telefone` Pedir direções por telefone | A2 | irodori-a2-1 · Lesson 6 · Can-do 18 | — | — | — | falta |
| `ja.can.dar-direcoes` Explicar o caminho com pontos de referência | A2 | irodori-a2-1 · Lesson 6 · Can-do 19 | — | — | — | sem forma |
| `ja.gram.ikitai-n-desu-ga` N に行きたいんですが…: pedir ajuda com educação | A2 | irodori-a2-1 · Lesson 6 · gramática 1 | — | — | — | falta |
| `ja.gram.te-direcoes` V-て、〜: encadear passos do caminho | A2 | irodori-a2-1 · Lesson 6 · gramática 2 | — | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/kenji_atatame +8 ≈ | — | ouve e diz |
| `ja.gram.ja-nakute` N1 じゃなくて、N2: não é… é… | A2 | irodori-a2-1 · Lesson 6 · gramática 3 | — | — | — | falta |
| `ja.esc.kanji-a2-l06` Kanji do caminho: rua, parque, banco, templo, santuário, direita, esquerda | A2 | irodori-a2-1 · Lesson 6 · escrita | — | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/lexicon +3 | — | ouve e diz |
| `ja.can.perguntar-hora-e-lugar-do-encontro` Perguntar e entender hora e lugar de um encontro | A2 | irodori-a2-1 · Lesson 7 · Can-do 20 | — | — | — | sem forma |
| `ja.can.marcar-encontro` Combinar hora e lugar | A2 | irodori-a2-1 · Lesson 7 · Can-do 21 | — | kyoto/sato_kaimono | — | só ouve |
| `ja.can.ler-aviso-de-atraso` Ler mensagem de que alguém vai se atrasar | A2 | irodori-a2-1 · Lesson 7 · Can-do 22 | — | — | — | falta |
| `ja.can.escrever-aviso-de-atraso` Escrever mensagem avisando atraso | A2 | irodori-a2-1 · Lesson 7 · Can-do 23 | — | — | — | sem forma |
| `ja.gram.wa-dou-desu-ka` N はどうですか: sugerir | A2 | irodori-a2-1 · Lesson 7 · gramática 1 | — | kyoto/sato_kaimono | — | só ouve |
| `ja.gram.demo-ii-desu-ka` N でもいいですか: pode ser…? | A2 | irodori-a2-1 · Lesson 7 · gramática 2 | — | — | — | falta |
| `ja.gram.te-causa` N で / V-て: causa | A2 | irodori-a2-1 · Lesson 7 · gramática 3 | — | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/kenji_atatame +15 ≈ | — | ouve e diz |
| `ja.esc.kanji-a2-l07` Kanji do encontro: hora, lugar, estação, portão, trem, esperar, chegar | A2 | irodori-a2-1 · Lesson 7 · escrita | — | kyoto/mei_oi | — | só ouve |
| `ja.can.convidar-por-experiencia` Convidar perguntando se a pessoa já foi | A2 | irodori-a2-1 · Lesson 8 · Can-do 24 | — | — | — | falta |
| `ja.can.decidir-o-que-fazer-depois` Combinar o que fazer em seguida | A2 | irodori-a2-1 · Lesson 8 · Can-do 25 | — | — | — | sem forma |
| `ja.can.contar-impressoes-de-evento` Contar o que achou de um passeio | A2 | irodori-a2-1 · Lesson 8 · Can-do 26 | — | — | — | sem forma |
| `ja.gram.ta-koto-ga-aru` V-たことがあります: experiência | A2 | irodori-a2-1 · Lesson 8 · gramática 1 | — | — | — | falta |
| `ja.gram.mae-ato` N の前に / N のあと（で）: antes, depois | A2 | irodori-a2-1 · Lesson 8 · gramática 2 | — | kyoto/yuki_idade | — | só ouve |
| `ja.esc.kanji-a2-l08` Kanji: dinheiro, refeição, museu, zoológico, jogo, divertido, difícil | A2 | irodori-a2-1 · Lesson 8 · escrita | — | kyoto/yuki_idade | — | só ouve |
| `ja.can.falar-de-como-aprendeu-japones` Contar onde e como aprendeu japonês | A2 | irodori-a2-1 · Lesson 9 · Can-do 27 | — | — | — | sem forma |
| `ja.can.comentar-o-proprio-japones` Dizer em que é bom ou fraco no japonês | A2 | irodori-a2-1 · Lesson 9 · Can-do 28 | — | — | — | falta |
| `ja.can.pedir-ajuda-com-japones` Pedir ajuda com o japonês | A2 | irodori-a2-1 · Lesson 9 · Can-do 29 | — | — | — | falta |
| `ja.can.ler-dicas-de-estudo` Entender dicas de estudo num fórum | A2 | irodori-a2-1 · Lesson 9 · Can-do 30 | — | — | — | sem forma |
| `ja.gram.de-meio` N で: meio, instrumento | A2 | irodori-a2-1 · Lesson 9 · gramática 1 | — | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/kenji_atatame +15 ≈ | — | ouve e diz |
| `ja.gram.tokui-nigate` N は N が 得意 / 苦手 です | A2 | irodori-a2-1 · Lesson 9 · gramática 2 | — | — | — | falta |
| `ja.gram.te-moraemasen-ka` V-てもらえませんか: pedir favor | A2 | irodori-a2-1 · Lesson 9 · gramática 3 | — | — | — | falta |
| `ja.gram.kata` V-方: modo de fazer | A2 | irodori-a2-1 · Lesson 9 · gramática 4 | — | — | — | falta |
| `ja.esc.kanji-a2-l09` Kanji do estudo: escola, faculdade, treino, kanji, grátis, dizer, escrever, ensinar | A2 | irodori-a2-1 · Lesson 9 · escrita | — | kyoto/yuki_idade | — | só ouve |
| `ja.can.achar-aula-no-centro-comunitario` Achar informações de aulas num centro comunitário | A2 | irodori-a2-1 · Lesson 10 · Can-do 31 | — | — | — | sem forma |
| `ja.can.perguntar-sobre-uma-aula` Perguntar sobre uma aula num órgão público | A2 | irodori-a2-1 · Lesson 10 · Can-do 32 | — | — | — | falta |
| `ja.can.falar-das-aulas-de-japones` Perguntar e responder sobre aulas de japonês | A2 | irodori-a2-1 · Lesson 10 · Can-do 33 | — | — | — | sem forma |
| `ja.can.falar-de-objetivos-de-estudo` Contar a experiência de estudo e os objetivos | A2 | irodori-a2-1 · Lesson 10 · Can-do 34 | — | — | — | sem forma |
| `ja.gram.te-mitai` V-てみたいんですが: querer experimentar | A2 | irodori-a2-1 · Lesson 10 · gramática 1 | — | — | — | falta |
| `ja.gram.kai-frequencia` [período]（に）〜回: quantas vezes | A2 | irodori-a2-1 · Lesson 10 · gramática 2 | — | — | — | falta |
| `ja.gram.mashou-ka` V-ましょうか: oferecer | A2 | irodori-a2-1 · Lesson 10 · gramática 3 | — | — | — | falta |
| `ja.gram.toki` N の / ナA な / イA い とき: quando | A2 | irodori-a2-1 · Lesson 10 · gramática 4 | — | kyoto/yuki_idade | — | só ouve |
| `ja.esc.kanji-a2-l10` Kanji: manhã, tarde, livro didático, sala, professor, tudo, participar | A2 | irodori-a2-1 · Lesson 10 · escrita | — | — | — | falta |
| `ja.can.combinar-quem-leva-o-que` Combinar quem leva o quê para uma festa | A2 | irodori-a2-1 · Lesson 11 · Can-do 35 | — | — | — | sem forma |
| `ja.can.escolher-o-que-comprar` Escolher entre opções de compra | A2 | irodori-a2-1 · Lesson 11 · Can-do 36 | — | — | — | falta |
| `ja.can.perguntar-ingredientes` Perguntar ao funcionário sobre ingredientes e validade | A2 | irodori-a2-1 · Lesson 11 · Can-do 37 | — | — | — | falta |
| `ja.can.ler-rotulo-de-alimento` Ler rótulo para achar o que não pode comer | A2 | irodori-a2-1 · Lesson 11 · Can-do 38 | — | — | — | falta |
| `ja.gram.te-iku-kuru` V-て行きます / 来ます: levar, trazer | A2 | irodori-a2-1 · Lesson 11 · gramática 1 | — | — | — | falta |
| `ja.gram.dotchi-hou` どっちがいいですか / N のほうがいいです: comparar | A2 | irodori-a2-1 · Lesson 11 · gramática 2 | — | — | — | falta |
| `ja.gram.nan-demo-ii` Interrogativo + でもいいです: qualquer um | A2 | irodori-a2-1 · Lesson 11 · gramática 3 | — | — | — | falta |
| `ja.esc.kanji-a2-l11` Kanji de comida: bebida, chá, saquê, ingredientes, legumes, carne bovina e suína, prato | A2 | irodori-a2-1 · Lesson 11 · escrita | — | — | — | falta |
| `ja.can.comentar-aparencia-da-comida` Comentar a aparência de uma comida | A2 | irodori-a2-1 · Lesson 12 · Can-do 39 | — | — | — | falta |
| `ja.can.comentar-comida-depois-de-provar` Comentar a comida depois de provar | A2 | irodori-a2-1 · Lesson 12 · Can-do 40 | — | — | — | falta |
| `ja.can.perguntar-sabor-e-ingredientes` Perguntar e responder sobre sabor e ingredientes | A2 | irodori-a2-1 · Lesson 12 · Can-do 41 | — | — | — | sem forma |
| `ja.can.ler-modo-de-preparo` Entender instruções de preparo de comida instantânea | A2 | irodori-a2-1 · Lesson 12 · Can-do 42 | — | — | — | sem forma |
| `ja.gram.sou-aparencia` ナA / イA そうです: parece | A2 | irodori-a2-1 · Lesson 12 · gramática 1 | — | kyoto/yuki_post | — | só ouve |
| `ja.gram.te-miru` V-てみます: experimentar | A2 | irodori-a2-1 · Lesson 12 · gramática 2 | — | — | — | falta |
| `ja.gram.transitivo-intransitivo` Verbos intransitivos e transitivos (開く / 開ける) | A2 | irodori-a2-1 · Lesson 12 · gramática 3 | — | — | — | sem forma |
| `ja.esc.kanji-a2-l12` Kanji: ovo, comida, água quente, preparo, sabor, doce, apimentado | A2 | irodori-a2-1 · Lesson 12 · escrita | — | — | — | falta |
| `ja.can.avisar-problema-no-trabalho` Avisar o chefe de um problema | A2 | irodori-a2-1 · Lesson 13 · Can-do 43 | — | — | — | falta |
| `ja.can.dizer-quanto-falta` Responder quanto falta para terminar uma tarefa | A2 | irodori-a2-1 · Lesson 13 · Can-do 44 | — | — | — | sem forma |
| `ja.can.perguntar-como-usar-maquina` Perguntar como usar uma máquina | A2 | irodori-a2-1 · Lesson 13 · Can-do 45 | — | — | — | falta |
| `ja.can.entender-instrucoes-de-tarefa` Entender instruções de uma tarefa | A2 | irodori-a2-1 · Lesson 13 · Can-do 46 | — | — | — | sem forma |
| `ja.can.ler-email-de-aviso` Ler e-mail simples de aviso no trabalho | A2 | irodori-a2-1 · Lesson 13 · Can-do 47 | — | — | — | sem forma |
| `ja.gram.n-desu-ga` 〜んですが…: introduzir um problema ou pedido | A2 | irodori-a2-1 · Lesson 13 · gramática 1 | — | kyoto/sato_loja | — | ouve e diz |
| `ja.gram.sou-previsao` V-そうです: parece que vai | A2 | irodori-a2-1 · Lesson 13 · gramática 2 | — | kyoto/yuki_post | — | só ouve |
| `ja.gram.to-condicional` V-ると、〜: sempre que, quando | A2 | irodori-a2-1 · Lesson 13 · gramática 3 | — | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/kenji_atatame +14 ≈ | — | ouve e diz |
| `ja.esc.kanji-a2-l13` Kanji do escritório: número, eletricidade, som, mesa, mexer, usar, terminar | A2 | irodori-a2-1 · Lesson 13 · escrita | — | — | — | falta |
| `ja.can.avisar-atraso-ou-falta` Telefonar avisando atraso ou falta | A2 | irodori-a2-1 · Lesson 14 · Can-do 48 | — | — | — | sem forma |
| `ja.can.pedir-licenca-rapida` Pedir licença para sair um instante | A2 | irodori-a2-1 · Lesson 14 · Can-do 49 | — | — | — | falta |
| `ja.can.pedir-para-sair-mais-cedo` Pedir com antecedência para sair mais cedo | A2 | irodori-a2-1 · Lesson 14 · Can-do 50 | — | — | — | falta |
| `ja.can.preencher-pedido-de-folga` Entender como preencher um pedido de folga | A2 | irodori-a2-1 · Lesson 14 · Can-do 51 | — | — | — | sem forma |
| `ja.gram.te-mo-ii` V-てもいいですか / でしょうか: pedir permissão | A2 | irodori-a2-1 · Lesson 14 · gramática 1 | — | — | — | falta |
| `ja.gram.nakereba-naranai` V-なければなりません: ter de | A2 | irodori-a2-1 · Lesson 14 · gramática 2 | — | — | — | falta |
| `ja.gram.sorede` S1。それで、S2。: por isso | A2 | irodori-a2-1 · Lesson 14 · gramática 3 | — | — | — | falta |
| `ja.esc.kanji-a2-l14` Kanji: compromisso, nome completo, motivo, contato, cedo, voltar, avisar | A2 | irodori-a2-1 · Lesson 14 · escrita | — | — | — | falta |
| `ja.can.explicar-sintomas` Explicar sintomas no hospital | A2 | irodori-a2-1 · Lesson 15 · Can-do 52 | — | — | — | falta |
| `ja.can.entender-o-medico` Entender o que o médico diz | A2 | irodori-a2-1 · Lesson 15 · Can-do 53 | — | — | — | sem forma |
| `ja.can.preencher-ficha-medica` Preencher a ficha do hospital | A2 | irodori-a2-1 · Lesson 15 · Can-do 54 | — | — | — | sem forma |
| `ja.can.entender-remedio` Entender explicação sobre o remédio | A2 | irodori-a2-1 · Lesson 15 · Can-do 55 | — | — | — | sem forma |
| `ja.can.ler-bula` Ler instruções e dose do remédio | A2 | irodori-a2-1 · Lesson 15 · Can-do 56 | — | — | — | falta |
| `ja.gram.n-desu-explicar` 〜んです ②: explicar a situação | A2 | irodori-a2-1 · Lesson 15 · gramática 1 | — | kyoto/mei_oi, kyoto/sato_kaimono, kyoto/sato_loja +3 | — | ouve e diz |
| `ja.gram.naide-kudasai` V-ないでください: pedir para não fazer | A2 | irodori-a2-1 · Lesson 15 · gramática 2 | — | — | — | falta |
| `ja.gram.oracao-relativa` Verbo (forma simples) + N: oração que qualifica | A2 | irodori-a2-1 · Lesson 15 · gramática 3 | — | — | — | sem forma |
| `ja.gram.mae-ni-ta-ato` V-る前に / V-たあと: antes, depois de fazer | A2 | irodori-a2-1 · Lesson 15 · gramática 4 | — | kyoto/yuki_idade | — | só ouve |
| `ja.esc.kanji-a2-l15` Kanji de saúde: febre, remédio, doença, hospital, médico, dor, dormir | A2 | irodori-a2-1 · Lesson 15 · escrita | — | — | — | falta |
| `ja.can.dar-conselho-de-saude` Dar ou entender conselho quando alguém está mal | A2 | irodori-a2-1 · Lesson 16 · Can-do 57 | — | — | — | falta |
| `ja.can.falar-de-habitos-de-saude` Falar de hábitos de saúde | A2 | irodori-a2-1 · Lesson 16 · Can-do 58 | — | — | — | falta |
| `ja.can.entender-noticia-de-doenca` Entender notícia sobre uma doença | A2 | irodori-a2-1 · Lesson 16 · Can-do 59 | — | — | — | sem forma |
| `ja.can.ler-cartaz-de-prevencao` Entender cartaz de prevenção no hospital | A2 | irodori-a2-1 · Lesson 16 · Can-do 60 | — | — | — | sem forma |
| `ja.gram.to-ii` V-るといいです（よ）: conselho | A2 | irodori-a2-1 · Lesson 16 · gramática 1 | — | — | — | falta |
| `ja.gram.sugiru` V-すぎます: demais | A2 | irodori-a2-1 · Lesson 16 · gramática 2 | — | — | — | falta |
| `ja.gram.tari-tari` V1-たり、V2-たり: entre outras coisas | A2 | irodori-a2-1 · Lesson 16 · gramática 3 | — | — | — | falta |
| `ja.gram.you-ni-shite-iru` V-るようにしています: procurar fazer | A2 | irodori-a2-1 · Lesson 16 · gramática 4 | — | — | — | falta |
| `ja.esc.kanji-a2-l16` Kanji do corpo: corpo, rosto, olho, orelha, boca, cabeça, pé, mão | A2 | irodori-a2-1 · Lesson 16 · escrita | — | — | — | falta |
| `ja.can.visitar-uma-casa` Cumprimentar ao visitar a casa de alguém | A2 | irodori-a2-1 · Lesson 17 · Can-do 61 | — | — | — | falta |
| `ja.can.entregar-presente` Explicar um presente que está dando | A2 | irodori-a2-1 · Lesson 17 · Can-do 62 | — | — | — | falta |
| `ja.can.falar-dos-pertences` Contar a história de um objeto seu | A2 | irodori-a2-1 · Lesson 17 · Can-do 63 | — | — | — | falta |
| `ja.can.escrever-agradecimento` Escrever e-mail de agradecimento | A2 | irodori-a2-1 · Lesson 17 · Can-do 64 | — | — | — | sem forma |
| `ja.gram.oracao-relativa-2` Forma simples + N ②: descrever objetos e pessoas | A2 | irodori-a2-1 · Lesson 17 · gramática 1 | — | — | — | sem forma |
| `ja.gram.morau` [pessoa] に [coisa] をもらいます: receber | A2 | irodori-a2-1 · Lesson 17 · gramática 2 | — | — | — | falta |
| `ja.gram.kureru` [pessoa] が [coisa] をくれます: dar (a mim) | A2 | irodori-a2-1 · Lesson 17 · gramática 3 | — | — | — | falta |
| `ja.esc.kanji-a2-l17` Kanji da família | A2 | irodori-a2-1 · Lesson 17 · escrita | — | — | — | falta |
| `ja.can.parabenizar` Dar parabéns (aniversário, casamento) | A2 | irodori-a2-1 · Lesson 18 · Can-do 65 | — | — | — | falta |
| `ja.can.escolher-presente` Combinar que presente dar | A2 | irodori-a2-1 · Lesson 18 · Can-do 66 | — | — | — | sem forma |
| `ja.can.agradecer-por-tudo` Agradecer a alguém por tudo e comentar o presente | A2 | irodori-a2-1 · Lesson 18 · Can-do 67 | — | — | — | falta |
| `ja.can.ler-post-de-aniversario` Ler post de aniversário de um amigo | A2 | irodori-a2-1 · Lesson 18 · Can-do 68 | — | — | — | sem forma |
| `ja.can.escrever-cartao` Escrever cartão de parabéns ou despedida | A2 | irodori-a2-1 · Lesson 18 · Can-do 69 | — | — | — | sem forma |
| `ja.gram.sou-desu-ouvi-dizer` Forma simples + そうです: ouvi dizer que | A2 | irodori-a2-1 · Lesson 18 · gramática 1 | — | kyoto/yuki_post | — | só ouve |
| `ja.gram.ageru` [pessoa] に [coisa] をあげます: dar | A2 | irodori-a2-1 · Lesson 18 · gramática 2 | — | — | — | falta |
| `ja.gram.to-itte-imashita` Forma simples + と言っていました: disse que | A2 | irodori-a2-1 · Lesson 18 · gramática 3 | — | — | — | falta |
| `ja.gram.to-omoimasu` Forma simples + と思います: acho que | A2 | irodori-a2-1 · Lesson 18 · gramática 4 | — | kyoto/yuki_foto | — | só ouve |
| `ja.esc.kanji-a2-l18` Kanji de celebração: parabéns, aniversário, casamento, relógio, feliz, nascer, pensar | A2 | irodori-a2-1 · Lesson 18 · escrita | — | — | — | falta |
| `ja.hab.escuta-sem-legenda` Entender conversa curta e lenta sem legenda nem romaji (anúncio, balcão, previsão do tempo) | A1 | jlpt-n5 · 認定の目安 · 聞く<br>jlpt-2026-2 · N5 聴解 (30分) | JLPT N5 聴解* | — | — | sem forma · fora do chat |
| `ja.hab.ler-placas-reais` Ler placas, cardápios e avisos reais em kana e kanji básico | A1 | jlpt-n5 · 認定の目安 · 読む<br>irodori-a1 · Lesson 13 · Can-do 5 | JLPT N5 言語知識（文法）・読解 › 読解* | — | — | sem forma · fora do chat |
| `ja.hab.digitar-em-kana` Digitar japonês no celular (teclado kana ou romaji → kanji) | A1 | irodori-a1 · Lesson 5 · Can-do 5 | — | — | — | sem forma · fora do chat |
| `ja.hab.prova-cronometrada` Fazer as três seções do N5 no tempo da prova (20 + 40 + 30 min) | A1 | jlpt-2026-2 · N5 試験科目と時間 | JLPT N5 prova inteira | — | — | sem forma · fora do chat |
| `ja.lex.こんにちは` olá | A1 | irodori-a1 · Lesson 1 · Can-do 1 | — | kyoto/haruto_oi, kyoto/lexicon, kyoto/mei_oi +1 | — | ouve e diz |
| `ja.lex.ありがとう` obrigado | A1 | irodori-a1 · Lesson 1 · Can-do 3 | — | kyoto/haruto_oi, kyoto/kenji_hashi, kyoto/lexicon +4 | — | ouve e diz |
| `ja.lex.おねがいします` por favor | A1 | irodori-a1 · Lesson 6 · gramática 1 | — | kyoto/ajuda, kyoto/kenji_atatame, kyoto/kenji_caixa +6 | — | ouve e diz |
| `ja.lex.どこ` onde | A1 | irodori-a1 · Lesson 4 · gramática 2 | — | kyoto/haruto_oficina, kyoto/lexicon, kyoto/mei_oi +5 | — | ouve e diz |
| `ja.lex.あそこ` ali | A1 | irodori-a1 · Lesson 8 · gramática 4 | — | kyoto/haruto_oficina, kyoto/lexicon, kyoto/mei_oi +1 | — | só ouve |
| `ja.lex.木` madeira, árvore | A1 | irodori-a1 · Lesson 9 · escrita | — | kyoto/haruto_oficina, kyoto/lexicon, kyoto/mei_oi ≈ | kyoto/haruto_oficina | só ouve |
| `ja.lex.お寺` templo | A1 | irodori-a2-1 · Lesson 6 · escrita | — | kyoto/haruto_oficina, kyoto/haruto_oi, kyoto/lexicon +3 | kyoto/haruto_oficina | ouve e diz |
| `ja.lex.おちゃ` chá | A1 | irodori-a2-1 · Lesson 11 · escrita | — | kyoto/kenji_kazu, kyoto/lexicon, kyoto/tanaka_oi +4 | kyoto/tanaka_oi | ouve e diz |
| `ja.lex.ようこそ` bem-vindo | A1 | jogo-kyoto · haruto_oi | — | kyoto/haruto_oi, kyoto/kenji_konbini, kyoto/lexicon +1 | kyoto/haruto_oi | só ouve |
| `ja.lex.いらっしゃいませ` seja bem-vindo (na loja) | A1 | jogo-kyoto · tanaka_oi | — | kyoto/kenji_konbini, kyoto/lexicon, kyoto/sato_loja +1 | kyoto/tanaka_oi | só ouve |
| `ja.lex.めいし` cartão de visita | A1 | jogo-kyoto · haruto_oi | — | kyoto/haruto_oi, kyoto/lexicon | kyoto/haruto_oi | só ouve |
| `ja.lex.くぎ` prego | A1 | jogo-kyoto · haruto_oficina | — | kyoto/haruto_oficina, kyoto/lexicon | kyoto/haruto_oficina | ouve e diz |
| `ja.lex.こうぼう` oficina | A1 | jogo-kyoto · haruto_oficina | — | kyoto/haruto_oficina, kyoto/lexicon, kyoto/mei_oi | kyoto/haruto_oficina | só ouve |
| `ja.lex.だんご` bolinho de arroz | A1 | jogo-kyoto · tanaka_oi | — | kyoto/kenji_kazu, kyoto/kenji_preco, kyoto/lexicon +4 | kyoto/tanaka_oi | ouve e diz |
| `ja.lex.大工` carpinteiro | A1 | jogo-kyoto · haruto_oi | — | kyoto/haruto_oi, kyoto/lexicon | kyoto/haruto_oi | só ouve |
| `ja.lex.ドイツ語` alemão (língua) | A1 | jogo-kyoto · haruto_oi | — | kyoto/haruto_oi, kyoto/lexicon | — | só ouve |
| `ja.lex.これ` isto | A1 | irodori-a1 · Lesson 16 · gramática 1 | — | kyoto/kenji_konbini, kyoto/yuki_foto | kyoto/kenji_konbini, kyoto/morador:kenji | ouve e diz |
| `ja.lex.かんな` plaina | A1 | jogo-kyoto · conversa livre · objetos do Haruto | — | kyoto/sato_andares | — | só ouve |
| `ja.lex.ひのき` cipreste japonês | A1 | jogo-kyoto · conversa livre · objetos do Haruto | — | — | — | falta |
| `ja.lex.すごい` incrível | A1 | jogo-kyoto · conversa livre · reações | — | kyoto/haruto_oficina, kyoto/yuki_post | — | ouve e diz |
| `ja.lex.きれい` bonito, limpo | A1 | jogo-kyoto · conversa livre · reações | — | kyoto/haruto_oficina | — | ouve e diz |
| `ja.lex.おいしい` gostoso | A1 | jogo-kyoto · conversa livre · casa de chá da Tanaka | — | kyoto/sato_kaimono, kyoto/yuki_post | — | ouve e diz |

## zh · versão zh-2026.12.1 · cidade: xian

| Fonte | Itens | Ouve e diz | Só ouve | Falta | Sem forma |
|---|---:|---:|---:|---:|---:|
| `gf0025-2021` | 8 | 0 | 0 | 3 | 5 |
| `hsk30-2025` | 3 | 0 | 0 | 0 | 3 |
| `tiyan-shenghuo` | 53 | 20 | 8 | 22 | 3 |
| `jogo-xian` | 2 | 2 | 0 | 0 | 0 |

<details><summary>Fontes (obra, edição)</summary>

- `gf0025-2021`: 国际中文教育中文水平等级标准 (Chinese Proficiency Grading Standards for International Chinese Language Education). GF0025-2021, em vigor desde 01/07/2021. 教育部 / 国家语言文字工作委员会. <https://www.bjnews.com.cn/detail/161717372515395.html> Papel: programa oficial: 三等九级; nível 1 = 269 sílabas, 300 hanzi, 500 palavras, 48 pontos de gramática, 100 hanzi de escrita à mão.
- `hsk30-2025`: HSK 3.0 考试大纲 (syllabus do novo HSK). lançado em 15/11/2025, em vigor em 18/11/2025; HSK1 = 300 palavras. 中外语言交流合作中心 (CLEC) / 汉考国际. <https://en.wikipedia.org/wiki/Hanyu_Shuiping_Kaoshi> Papel: exame: HSK1 = 听力 (20 itens, ~12 min) + 阅读 (20 itens, 20 min); prova-piloto em 31/01/2026.
- `tiyan-shenghuo`: 体验汉语·生活篇 (Experiencing Chinese: Living in China). ISBN 978-7-04-049526-3; unidade de pronúncia + 12 lições, 40–50 h (ano da edição não confirmado na web). 高等教育出版社 (Higher Education Press). <https://www.chinasprout.com/shop/BLO041> Papel: vida cotidiana na China: sequência de situações (compras, comida, transporte, saúde, serviços).
- `jogo-xian`: Conteúdo original do jogo para Xi'an. planejado (cidade ainda não existe). jogo-idiomas. Papel: situações locais que as fontes não cobrem.

</details>

**Trilha** (lição da fonte → cenas que declaram segui-la):

| Lição | Nível | Itens | No jogo | Cenas e moradores |
|---|---|---:|---:|---|
| `zh.licao.tiyan-shenghuo-00` tiyan-shenghuo · Unidade de pronúncia | A1 | 3 | 2 | — |
| `zh.licao.tiyan-shenghuo-01` tiyan-shenghuo · Lição 1 (Hello) | A1 | 6 | 6 | xian/xiaoyun_beiyuanmen, xian/morador:xiaoyun, xian/xiaoyun_caminho, xian/laoma_pago, xian/morador:laoma |
| `zh.licao.tiyan-shenghuo-02` tiyan-shenghuo · Lição 2 (What time is it now) | A1 | 4 | 0 | — |
| `zh.licao.tiyan-shenghuo-03` tiyan-shenghuo · Lição 3 (How much does the sweater cost) | A1 | 6 | 3 | — |
| `zh.licao.tiyan-shenghuo-04` tiyan-shenghuo · Lição 4 (I'd like a fried diced chicken with peanuts) | A1 | 5 | 3 | xian/laoma_paomo, xian/morador:laoma, xian/laoma_pago |
| `zh.licao.tiyan-shenghuo-05` tiyan-shenghuo · Lição 5 (What do you do) | A1 | 5 | 3 | xian/morador:xiaoyun, xian/laoma_paomo |
| `zh.licao.tiyan-shenghuo-06` tiyan-shenghuo · Lição 6 (Is Jenny in) | A1 | 4 | 2 | — |
| `zh.licao.tiyan-shenghuo-07` tiyan-shenghuo · Lição 7 (Go straight ahead) | A1 | 5 | 4 | xian/xiaoyun_caminho, xian/morador:xiaoyun |
| `zh.licao.tiyan-shenghuo-08` tiyan-shenghuo · Lição 8 (Where is your new house) | A1 | 3 | 1 | — |
| `zh.licao.tiyan-shenghuo-09` tiyan-shenghuo · Lição 9 (What's the matter with you) | A1 | 4 | 1 | — |
| `zh.licao.tiyan-shenghuo-10` tiyan-shenghuo · Lição 10 (Can you repair a computer) | A1 | 3 | 1 | — |
| `zh.licao.tiyan-shenghuo-11` tiyan-shenghuo · Lição 11 (It's too cold) | A1 | 3 | 2 | — |
| `zh.licao.tiyan-shenghuo-12` tiyan-shenghuo · Lição 12 (Please clean the table) | A1 | 2 | 0 | — |
| `zh.licao.gf0025-2021-00` gf0025-2021 · 一级 · 话题任务 (个人信息、日常起居、饮食、交通、兴趣爱好) | A1 | 3 | 0 | — |
| `zh.licao.gf0025-2021-300` gf0025-2021 · 一级 · 汉字 (300) | A1 | 2 | 0 | — |
| `zh.licao.gf0025-2021-100` gf0025-2021 · 一级 · 手写汉字 (100) | A1 | 1 | 0 | — |
| `zh.licao.hsk30-2025-01-300` hsk30-2025 · HSK1 词汇 (300) | A1 | 1 | 0 | — |
| `zh.licao.hsk30-2025-02-200-500` hsk30-2025 · HSK2 词汇 (+200, total 500) | A2 | 1 | 0 | — |
| `zh.licao.jogo-xian-00` jogo-xian · mercado do bairro muçulmano (planejado) | A1 | 2 | 2 | xian/laoma_paomo, xian/morador:laoma, xian/laoma_pago |
| `zh.licao.hsk30-2025-01` hsk30-2025 · HSK1 · 听力 | A1 | 1 | 0 | — |

| Id | Nível | Fonte · seção | Exame | No jogo | Cenas que seguem | Estado |
|---|---|---|---|---|---|---|
| `zh.pron.pinyin` Ler pinyin: iniciais, finais e a sílaba | A1 | tiyan-shenghuo · Unidade de pronúncia<br>gf0025-2021 · 一级 · 音节 (269) | HSK HSK 1 (3.0) 听力* | — | — | sem forma |
| `zh.pron.quatro-tons` Ouvir e dizer os quatro tons e o tom neutro | A1 | tiyan-shenghuo · Unidade de pronúncia | HSK HSK 1 (3.0) 听力* | xian/laoma_pago, xian/laoma_paomo, xian/xiaoyun_beiyuanmen +1 ≈ | — | ouve e diz |
| `zh.pron.mudanca-de-tom` Mudanças de tom em 不 e 一 e entre dois terceiros tons | A1 | tiyan-shenghuo · Unidade de pronúncia (leitura nossa: a unidade cobre a pronúncia básica; o detalhe de sandhi é nosso) | — | xian/laoma_pago, xian/laoma_paomo, xian/xiaoyun_beiyuanmen | — | ouve e diz |
| `zh.can.cumprimentar` Cumprimentar e responder a um cumprimento | A1 | tiyan-shenghuo · Lição 1 (Hello) · objetivo 1 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | xian/xiaoyun_beiyuanmen | xian/xiaoyun_beiyuanmen, xian/morador:xiaoyun | só ouve |
| `zh.can.apresentar-se` Dizer o nome e de onde vem, e perguntar o do outro | A1 | tiyan-shenghuo · Lição 1 (Hello) · objetivo 2 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | xian/xiaoyun_beiyuanmen | xian/xiaoyun_beiyuanmen, xian/morador:xiaoyun | ouve e diz |
| `zh.can.agradecer-e-desculpar` Agradecer, pedir desculpas e responder | A1 | tiyan-shenghuo · Lição 1 (Hello) · objetivo 3 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | xian/laoma_pago, xian/lexicon, xian/xiaoyun_caminho | xian/xiaoyun_caminho, xian/laoma_pago, xian/morador:laoma | ouve e diz |
| `zh.gram.shi` 是: "ser" entre substantivos | A1 | tiyan-shenghuo · Lição 1 (Hello) · gramática 1 | HSK HSK 1 (3.0) 阅读* | xian/laoma_paomo, xian/xiaoyun_beiyuanmen, xian/xiaoyun_caminho ≈ | xian/xiaoyun_beiyuanmen | ouve e diz |
| `zh.gram.ma-pergunta` 吗: pergunta de sim ou não | A1 | tiyan-shenghuo · Lição 1 (Hello) · gramática 2 | HSK HSK 1 (3.0) 阅读* | xian/laoma_pago, xian/laoma_paomo, xian/xiaoyun_beiyuanmen +1 ≈ | xian/xiaoyun_beiyuanmen | ouve e diz |
| `zh.gram.jiao-nome` 叫 + nome: chamar-se | A1 | tiyan-shenghuo · Lição 1 (Hello) · gramática 3 | HSK HSK 1 (3.0) 阅读* | xian/xiaoyun_beiyuanmen ≈ | xian/xiaoyun_beiyuanmen | ouve e diz |
| `zh.can.dizer-as-horas` Perguntar e dizer as horas | A1 | tiyan-shenghuo · Lição 2 (What time is it now) · objetivo 1 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.can.dizer-datas` Dizer dia da semana e data | A1 | tiyan-shenghuo · Lição 2 (What time is it now) · objetivo 2 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.gram.ji-quantos` 几 + classificador: quantos (até ~10), hora | A1 | tiyan-shenghuo · Lição 2 (What time is it now) · gramática 1 | HSK HSK 1 (3.0) 阅读* | — | — | falta |
| `zh.gram.tempo-antes-do-verbo` Tempo vem antes do verbo (我八点上课) | A1 | tiyan-shenghuo · Lição 2 (What time is it now) · gramática 2 | HSK HSK 1 (3.0) 阅读* | — | — | sem forma |
| `zh.can.perguntar-preco` Perguntar o preço e entender a resposta | A1 | tiyan-shenghuo · Lição 3 (How much does the sweater cost) · objetivo 1 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.can.pechinchar` Achar caro e pedir desconto | A1 | tiyan-shenghuo · Lição 3 (How much does the sweater cost) · objetivo 2 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | xian/laoma_pago | — | ouve e diz |
| `zh.gram.duoshao` 多少: quanto (quantidade, preço) | A1 | tiyan-shenghuo · Lição 3 (How much does the sweater cost) · gramática 1 | HSK HSK 1 (3.0) 阅读* | — | — | falta |
| `zh.gram.classificadores-basicos` Número + classificador + substantivo (一个、一件、一杯) | A1 | tiyan-shenghuo · Lição 3 (How much does the sweater cost) · gramática 2 | HSK HSK 1 (3.0) 阅读* | xian/laoma_pago, xian/laoma_paomo, xian/xiaoyun_caminho ≈ | — | ouve e diz |
| `zh.gram.zhe-na` 这 / 那 (这个、那个): este, aquele | A1 | tiyan-shenghuo · Lição 3 (How much does the sweater cost) · gramática 3 | HSK HSK 1 (3.0) 阅读* | xian/laoma_paomo, xian/xiaoyun_beiyuanmen ≈ | — | só ouve |
| `zh.can.pedir-comida` Pedir comida num restaurante | A1 | tiyan-shenghuo · Lição 4 (I'd like a fried diced chicken with peanuts) · objetivo 1 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | xian/laoma_paomo | xian/laoma_paomo, xian/morador:laoma | ouve e diz |
| `zh.can.dizer-restricao-alimentar` Dizer o que não come ou pedir sem pimenta | A1 | tiyan-shenghuo · Lição 4 (I'd like a fried diced chicken with peanuts) · objetivo 2 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.can.pedir-a-conta` Pedir a conta ou para levar | A1 | tiyan-shenghuo · Lição 4 (I'd like a fried diced chicken with peanuts) · objetivo 3 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.gram.yao-querer` 要 / 想要: querer, pedir | A1 | tiyan-shenghuo · Lição 4 (I'd like a fried diced chicken with peanuts) · gramática 1 | HSK HSK 1 (3.0) 阅读* | xian/laoma_paomo, xian/xiaoyun_caminho ≈ | xian/laoma_paomo | ouve e diz |
| `zh.gram.bu-negacao` 不: negação do presente e do hábito | A1 | tiyan-shenghuo · Lição 4 (I'd like a fried diced chicken with peanuts) · gramática 2 | HSK HSK 1 (3.0) 阅读* | xian/laoma_pago, xian/lexicon, xian/xiaoyun_beiyuanmen +1 ≈ | xian/laoma_pago | ouve e diz |
| `zh.can.falar-do-trabalho` Perguntar e dizer a profissão | A1 | tiyan-shenghuo · Lição 5 (What do you do) · objetivo 1 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.can.falar-da-familia` Falar da família | A1 | tiyan-shenghuo · Lição 5 (What do you do) · objetivo 2 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | — | xian/morador:xiaoyun | falta |
| `zh.gram.shenme` 什么: o quê, que tipo | A1 | tiyan-shenghuo · Lição 5 (What do you do) · gramática 1 | HSK HSK 1 (3.0) 阅读* | xian/laoma_paomo, xian/xiaoyun_beiyuanmen | — | ouve e diz |
| `zh.gram.de-posse` 的: posse e modificador (我的、中国的) | A1 | tiyan-shenghuo · Lição 5 (What do you do) · gramática 2 | HSK HSK 1 (3.0) 阅读* | xian/laoma_paomo, xian/xiaoyun_beiyuanmen, xian/xiaoyun_caminho ≈ | — | só ouve |
| `zh.gram.you-ter` 有 / 没有: ter, não ter, haver | A1 | tiyan-shenghuo · Lição 5 (What do you do) · gramática 3 | HSK HSK 1 (3.0) 阅读* | xian/laoma_paomo | xian/laoma_paomo | só ouve |
| `zh.can.telefonar` Telefonar e perguntar por alguém | A1 | tiyan-shenghuo · Lição 6 (Is Jenny in) · objetivo 1 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.can.deixar-recado` Deixar recado ou pedir para ligar de volta | A1 | tiyan-shenghuo · Lição 6 (Is Jenny in) · objetivo 2 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.gram.zai-estar` 在: estar (em um lugar) | A1 | tiyan-shenghuo · Lição 6 (Is Jenny in) · gramática 1 | HSK HSK 1 (3.0) 阅读* | xian/laoma_paomo, xian/xiaoyun_beiyuanmen, xian/xiaoyun_caminho ≈ | — | ouve e diz |
| `zh.gram.qing` 请 + verbo: pedido educado | A1 | tiyan-shenghuo · Lição 6 (Is Jenny in) · gramática 2 | HSK HSK 1 (3.0) 阅读* | xian/ajuda, xian/xiaoyun_caminho ≈ | — | ouve e diz |
| `zh.can.perguntar-caminho` Perguntar o caminho e entender a resposta | A1 | tiyan-shenghuo · Lição 7 (Go straight ahead) · objetivo 1 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | xian/xiaoyun_caminho | xian/xiaoyun_caminho, xian/morador:xiaoyun | ouve e diz |
| `zh.can.pegar-taxi-ou-metro` Dizer o destino ao taxista ou achar a linha do metrô | A1 | tiyan-shenghuo · Lição 7 (Go straight ahead) · objetivo 2 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.gram.nar-onde` 哪儿 / 在哪儿: onde | A1 | tiyan-shenghuo · Lição 7 (Go straight ahead) · gramática 1 | HSK HSK 1 (3.0) 阅读* | xian/lexicon, xian/xiaoyun_beiyuanmen, xian/xiaoyun_caminho | xian/xiaoyun_caminho | ouve e diz |
| `zh.gram.wang-direcao` 往 + direção + verbo (往前走) | A1 | tiyan-shenghuo · Lição 7 (Go straight ahead) · gramática 2 | HSK HSK 1 (3.0) 阅读* | xian/laoma_pago, xian/lexicon, xian/xiaoyun_caminho ≈ | xian/xiaoyun_caminho | só ouve |
| `zh.gram.zenme` 怎么 + verbo: como (fazer) | A1 | tiyan-shenghuo · Lição 7 (Go straight ahead) · gramática 3 | HSK HSK 1 (3.0) 阅读* | xian/xiaoyun_caminho | — | ouve e diz |
| `zh.can.descrever-onde-mora` Dizer onde mora e como é a casa | A1 | tiyan-shenghuo · Lição 8 (Where is your new house) · objetivo 1 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.can.localizar-coisas` Dizer onde fica algo em relação a outra coisa | A1 | tiyan-shenghuo · Lição 8 (Where is your new house) · objetivo 2 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | xian/laoma_paomo, xian/xiaoyun_beiyuanmen ≈ | — | só ouve |
| `zh.gram.localizadores` Localizadores: 上、下、里、旁边、对面 | A1 | tiyan-shenghuo · Lição 8 (Where is your new house) · gramática 1 | HSK HSK 1 (3.0) 阅读* | — | — | falta |
| `zh.can.explicar-sintomas` Dizer o que sente ao médico ou na farmácia | A1 | tiyan-shenghuo · Lição 9 (What's the matter with you) · objetivo 1 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.can.comprar-remedio` Pedir remédio e entender como tomar | A1 | tiyan-shenghuo · Lição 9 (What's the matter with you) · objetivo 2 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.gram.zenme-le` 怎么了: o que houve | A1 | tiyan-shenghuo · Lição 9 (What's the matter with you) · gramática 1 | HSK HSK 1 (3.0) 阅读* | — | — | falta |
| `zh.gram.le-mudanca` 了: algo aconteceu ou mudou | A1 | tiyan-shenghuo · Lição 9 (What's the matter with you) · gramática 2 | HSK HSK 1 (3.0) 阅读* | xian/laoma_pago, xian/laoma_paomo, xian/xiaoyun_caminho ≈ | — | ouve e diz |
| `zh.can.pedir-conserto` Pedir conserto e perguntar se alguém sabe fazer | A1 | tiyan-shenghuo · Lição 10 (Can you repair a computer) · objetivo 1 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.can.dizer-o-que-sabe-fazer` Dizer o que sabe ou consegue fazer | A1 | tiyan-shenghuo · Lição 10 (Can you repair a computer) · objetivo 2 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.gram.hui-neng` 会 / 能: saber fazer, poder | A1 | tiyan-shenghuo · Lição 10 (Can you repair a computer) · gramática 1 | HSK HSK 1 (3.0) 阅读* | xian/xiaoyun_caminho ≈ | — | só ouve |
| `zh.can.falar-do-tempo` Comentar o tempo e a temperatura | A1 | tiyan-shenghuo · Lição 11 (It's too cold) · objetivo 1 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.gram.tai-le` 太…了: demais | A1 | tiyan-shenghuo · Lição 11 (It's too cold) · gramática 1 | HSK HSK 1 (3.0) 阅读* | xian/laoma_pago, xian/laoma_paomo, xian/xiaoyun_caminho ≈ | — | ouve e diz |
| `zh.gram.hen-adjetivo` 很 + adjetivo como predicado (今天很冷) | A1 | tiyan-shenghuo · Lição 11 (It's too cold) · gramática 2 | HSK HSK 1 (3.0) 阅读* | xian/laoma_pago, xian/laoma_paomo, xian/xiaoyun_caminho ≈ | — | só ouve |
| `zh.can.pedir-servico` Pedir um serviço (limpar a mesa, trocar a toalha) com educação | A1 | tiyan-shenghuo · Lição 12 (Please clean the table) · objetivo 1 (desdobrado por nós a partir do título da lição) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.gram.bang` 帮 + pessoa + verbo: ajudar a fazer | A1 | tiyan-shenghuo · Lição 12 (Please clean the table) · gramática 1 | HSK HSK 1 (3.0) 阅读* | — | — | falta |
| `zh.can.falar-de-gostos` Dizer do que gosta (comida, atividade) e perguntar ao outro | A1 | gf0025-2021 · 一级 · 话题任务 (个人信息、日常起居、饮食、交通、兴趣爱好) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.can.contar-a-rotina` Contar a rotina do dia (acordar, comer, trabalhar) | A1 | gf0025-2021 · 一级 · 话题任务 (个人信息、日常起居、饮食、交通、兴趣爱好) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.can.falar-de-hobbies` Falar de hobbies e do fim de semana | A1 | gf0025-2021 · 一级 · 话题任务 (个人信息、日常起居、饮食、交通、兴趣爱好) | HSK HSK 1 (3.0) 听力* | — | — | falta |
| `zh.esc.hanzi-nivel-1` Reconhecer os 300 hanzi do nível 1 | A1 | gf0025-2021 · 一级 · 汉字 (300) | HSK HSK 1 (3.0) 阅读 | — | — | sem forma |
| `zh.esc.hanzi-escrita-100` Escrever à mão os 100 hanzi do nível 1 | A1 | gf0025-2021 · 一级 · 手写汉字 (100) | — | — | — | sem forma · fora do chat |
| `zh.voc.nivel-1` As 300 palavras do HSK 1 (3.0, 2025) | A1 | hsk30-2025 · HSK1 词汇 (300)<br>gf0025-2021 · 一级 · 词汇 (500, versão 2021) | HSK HSK 1 (3.0) 听力 + 阅读 | — | — | sem forma |
| `zh.voc.nivel-2` As 200 palavras novas do HSK 2 (3.0, 2025) | A2 | hsk30-2025 · HSK2 词汇 (+200, total 500) | — | — | — | sem forma |
| `zh.can.comer-comida-de-xian` Pedir comida típica de Xi'an (肉夹馍、凉皮、面) num quiosque de rua | A1 | jogo-xian · mercado do bairro muçulmano (planejado) | — | xian/laoma_paomo | xian/laoma_paomo, xian/morador:laoma | ouve e diz |
| `zh.can.pagar-com-celular` Pagar com o celular pelo QR code (扫码) e responder ao caixa | A1 | jogo-xian · loja e quiosque (planejado) | — | xian/laoma_pago | xian/laoma_pago, xian/morador:laoma | ouve e diz |
| `zh.hab.escuta-sem-legenda` Entender fala curta sem pinyin nem legenda (balcão, metrô, preço) | A1 | hsk30-2025 · HSK1 · 听力 | HSK HSK 1 (3.0) 听力 | — | — | sem forma · fora do chat |
| `zh.hab.digitar-pinyin` Digitar chinês no celular por pinyin e escolher o hanzi certo | A1 | gf0025-2021 · 一级 · 汉字 (300) (leitura nossa: reconhecer o hanzi é o que permite escolher no teclado) | — | — | — | sem forma · fora do chat |
| `zh.hab.apps-do-dia-a-dia` Usar os apps do dia a dia (pagamento por QR, mapa, delivery) lendo o essencial em chinês | A2 | tiyan-shenghuo · Lição 3 (How much does the sweater cost) (leitura nossa: a lição trata de compras; o pagamento por QR é atualização nossa) | — | — | — | sem forma · fora do chat |

## arz · versão arz-2026.12.1 · cidade: nenhuma ainda (planejada: cairo)

| Fonte | Itens | Ouve e diz | Só ouve | Falta | Sem forma |
|---|---:|---:|---:|---:|---:|
| `kallimni-bishweesh` | 35 | 0 | 0 | 34 | 1 |
| `actfl-2024` | 3 | 0 | 0 | 0 | 3 |
| `jogo-cairo` | 1 | 0 | 0 | 1 | 0 |

<details><summary>Fontes (obra, edição)</summary>

- `kallimni-bishweesh`: Kallimni 'Arabi Bishweesh: A Beginners' Course in Spoken Egyptian Arabic 1 (Samia Louis). ISBN 978-977-416-220-6, fev. 2011 (página da editora). The American University in Cairo Press. <https://aucpress.com/9789774162206/kallimni-arabi-bishweesh/> Papel: progressão do egípcio falado: 10 módulos × 2 tópicos; série segue para Kallimni ʿArabi e níveis acima.
- `actfl-2024`: ACTFL Proficiency Guidelines 2024 · Speaking. 4ª edição, 2024 (pp. 15–18: Novice e Intermediate). ACTFL, Inc.. <https://www.isbe.net/Documents/ACTFL-Proficiency-Guidelines-2024.pdf> Papel: referência explícita de proficiência oral (base do OPI).
- `jogo-cairo`: Conteúdo original do jogo para o Cairo. planejado (cidade ainda não existe). jogo-idiomas. Papel: situações locais que as fontes não cobrem.

</details>

**Trilha** (lição da fonte → cenas que declaram segui-la):

| Lição | Nível | Itens | No jogo | Cenas e moradores |
|---|---|---:|---:|---|
| `arz.licao.kallimni-bishweesh-01-01` kallimni-bishweesh · Módulo 1 · tópico 1 | A1 | 3 | 0 | — |
| `arz.licao.kallimni-bishweesh-01-02` kallimni-bishweesh · Módulo 1 · tópico 2 | A1 | 3 | 0 | — |
| `arz.licao.kallimni-bishweesh-02-01` kallimni-bishweesh · Módulo 2 · tópico 1 | A1 | 2 | 0 | — |
| `arz.licao.kallimni-bishweesh-02-02` kallimni-bishweesh · Módulo 2 · tópico 2 | A1 | 2 | 0 | — |
| `arz.licao.kallimni-bishweesh-03-01` kallimni-bishweesh · Módulo 3 · tópico 1 | A1 | 1 | 0 | — |
| `arz.licao.kallimni-bishweesh-03-02` kallimni-bishweesh · Módulo 3 · tópico 2 | A1 | 2 | 0 | — |
| `arz.licao.kallimni-bishweesh-04-01` kallimni-bishweesh · Módulo 4 · tópico 1 | A1 | 1 | 0 | — |
| `arz.licao.kallimni-bishweesh-04-02` kallimni-bishweesh · Módulo 4 · tópico 2 | A1 | 2 | 0 | — |
| `arz.licao.kallimni-bishweesh-05-01` kallimni-bishweesh · Módulo 5 · tópico 1 | A1 | 3 | 0 | — |
| `arz.licao.kallimni-bishweesh-05-02` kallimni-bishweesh · Módulo 5 · tópico 2 | A1 | 1 | 0 | — |
| `arz.licao.kallimni-bishweesh-06-01` kallimni-bishweesh · Módulo 6 · tópico 1 | A1 | 2 | 0 | — |
| `arz.licao.kallimni-bishweesh-06-02` kallimni-bishweesh · Módulo 6 · tópico 2 | A1 | 2 | 0 | — |
| `arz.licao.kallimni-bishweesh-07-01` kallimni-bishweesh · Módulo 7 · tópico 1 | A1 | 2 | 0 | — |
| `arz.licao.kallimni-bishweesh-07-02` kallimni-bishweesh · Módulo 7 · tópico 2 | A1 | 2 | 0 | — |
| `arz.licao.kallimni-bishweesh-08-01` kallimni-bishweesh · Módulo 8 · tópico 1 | A1 | 1 | 0 | — |
| `arz.licao.kallimni-bishweesh-08-02` kallimni-bishweesh · Módulo 8 · tópico 2 | A1 | 1 | 0 | — |
| `arz.licao.kallimni-bishweesh-09-01` kallimni-bishweesh · Módulo 9 · tópico 1 | A1 | 1 | 0 | — |
| `arz.licao.kallimni-bishweesh-09-02` kallimni-bishweesh · Módulo 9 · tópico 2 | A1 | 1 | 0 | — |
| `arz.licao.kallimni-bishweesh-10-01` kallimni-bishweesh · Módulo 10 · tópico 1 | A1 | 2 | 0 | — |
| `arz.licao.kallimni-bishweesh-10-02` kallimni-bishweesh · Módulo 10 · tópico 2 | A1 | 1 | 0 | — |
| `arz.licao.actfl-2024-17` actfl-2024 · Speaking · Intermediate Low (p. 17) | A2 | 1 | 0 | — |
| `arz.licao.jogo-cairo-00` jogo-cairo · mercado (planejado) | A2 | 1 | 0 | — |
| `arz.licao.actfl-2024-00` actfl-2024 · Listening · Novice/Intermediate | A1 | 2 | 0 | — |

| Id | Nível | Fonte · seção | Exame | No jogo | Cenas que seguem | Estado |
|---|---|---|---|---|---|---|
| `arz.pron.sons-faringais` Ouvir e dizer ʿayn (ع) e ḥāʾ (ح) | A1 | kallimni-bishweesh · Módulo 1 · tópico 1 (leitura nossa: os sons aparecem desde o primeiro cumprimento) | — | — | — | falta |
| `arz.pron.g-e-hamza-do-cairo` Pronúncia do Cairo: ج = g e ق = hamza (ʾ) | A1 | kallimni-bishweesh · Módulo 1 · tópico 1 (leitura nossa) | — | — | — | falta |
| `arz.can.cumprimentar` Cumprimentar, responder e pedir desculpas | A1 | kallimni-bishweesh · Módulo 1 · tópico 1 · objetivo do tópico | ACTFL Novice Mid Speaking* | — | — | falta |
| `arz.can.apresentar-se` Dizer o nome e a nacionalidade | A1 | kallimni-bishweesh · Módulo 1 · tópico 2 · objetivo do tópico | ACTFL Novice Mid Speaking* | — | — | falta |
| `arz.gram.nisba` Nacionalidade com -i / -iyya (برازيلي / برازيلية) | A1 | kallimni-bishweesh · Módulo 1 · tópico 2 · gramática 1 | — | — | — | falta |
| `arz.gram.pronomes` Pronomes pessoais (أنا، إنت، إنتي، هو، هي) | A1 | kallimni-bishweesh · Módulo 1 · tópico 2 · gramática 2 | — | — | — | falta |
| `arz.can.nomear-objetos` Perguntar e dizer o que é um objeto | A1 | kallimni-bishweesh · Módulo 2 · tópico 1 · objetivo do tópico | ACTFL Novice Mid Speaking* | — | — | falta |
| `arz.gram.da-di` Demonstrativos depois do nome (الكتاب ده، الشنطة دي) | A1 | kallimni-bishweesh · Módulo 2 · tópico 1 · gramática 1 | — | — | — | falta |
| `arz.can.falar-de-pertences` Perguntar de quem é algo e falar dos seus objetos | A1 | kallimni-bishweesh · Módulo 2 · tópico 2 · objetivo do tópico | ACTFL Novice Mid Speaking* | — | — | falta |
| `arz.gram.bitaa` Posse com بتاع / بتاعة (e sufixos -i, -ak) | A1 | kallimni-bishweesh · Módulo 2 · tópico 2 · gramática 1 | — | — | — | falta |
| `arz.can.dar-numeros` Dar e entender números de telefone, passaporte, quarto | A1 | kallimni-bishweesh · Módulo 3 · tópico 1 · objetivo do tópico | ACTFL Novice Mid Speaking* | — | — | falta |
| `arz.can.marcar-horario` Perguntar as horas e marcar compromisso | A1 | kallimni-bishweesh · Módulo 3 · tópico 2 · objetivo do tópico | ACTFL Novice Mid Speaking* | — | — | falta |
| `arz.gram.kam` كام: quanto, quantos (preço, hora) | A1 | kallimni-bishweesh · Módulo 3 · tópico 2 · gramática 1 | — | — | — | falta |
| `arz.can.perguntar-preco` Perguntar o preço e falar de dinheiro | A1 | kallimni-bishweesh · Módulo 4 · tópico 1 · objetivo do tópico | ACTFL Novice Mid Speaking* | — | — | falta |
| `arz.can.fazer-compras-no-mercado` Comprar no supermercado (quantidade, embalagem) | A1 | kallimni-bishweesh · Módulo 4 · tópico 2 · objetivo do tópico | ACTFL Novice Mid Speaking* | — | — | falta |
| `arz.gram.aayiz` عايز / عايزة + nome ou verbo: querer | A1 | kallimni-bishweesh · Módulo 4 · tópico 2 · gramática 1 | — | — | — | falta |
| `arz.can.perguntar-onde-fica` Perguntar onde fica uma coisa | A1 | kallimni-bishweesh · Módulo 5 · tópico 1 · objetivo do tópico | ACTFL Novice Mid Speaking* | — | — | falta |
| `arz.gram.fen` فين: onde (no fim da frase) | A1 | kallimni-bishweesh · Módulo 5 · tópico 1 · gramática 1 | — | — | — | falta |
| `arz.gram.preposicoes-de-lugar` Preposições de lugar (جنب، قدام، ورا، فوق، تحت) | A1 | kallimni-bishweesh · Módulo 5 · tópico 1 · gramática 2 | — | — | — | falta |
| `arz.can.localizar-na-casa` Dizer onde estão as coisas em casa ou no escritório | A1 | kallimni-bishweesh · Módulo 5 · tópico 2 · objetivo do tópico | ACTFL Novice Mid Speaking* | — | — | falta |
| `arz.can.perguntar-caminho` Perguntar e entender direções | A1 | kallimni-bishweesh · Módulo 6 · tópico 1 · objetivo do tópico | ACTFL Novice High Speaking* | — | — | falta |
| `arz.gram.imperativo` Imperativo para direções (امشي، خش، لف) | A1 | kallimni-bishweesh · Módulo 6 · tópico 1 · gramática 1 | — | — | — | falta |
| `arz.can.perguntar-por-servicos` Perguntar por lugares e serviços (banco, farmácia, correio) | A1 | kallimni-bishweesh · Módulo 6 · tópico 2 · objetivo do tópico | ACTFL Novice High Speaking* | — | — | falta |
| `arz.gram.fih` فيه / مفيش: há, não há | A1 | kallimni-bishweesh · Módulo 6 · tópico 2 · gramática 1 | — | — | — | falta |
| `arz.can.falar-de-habitos` Falar de hábitos e rotina | A1 | kallimni-bishweesh · Módulo 7 · tópico 1 · objetivo do tópico | ACTFL Novice High Speaking* | — | — | falta |
| `arz.gram.bi-presente` بـ + presente: hábito e ação em curso | A1 | kallimni-bishweesh · Módulo 7 · tópico 1 · gramática 1 | — | — | — | falta |
| `arz.can.contar-o-dia` Contar o programa do dia | A1 | kallimni-bishweesh · Módulo 7 · tópico 2 · objetivo do tópico | ACTFL Novice High Speaking* | — | — | sem forma |
| `arz.gram.negacao-ma-sh` Negação ما…ش do verbo (مابشربش) | A1 | kallimni-bishweesh · Módulo 7 · tópico 2 · gramática 1 | — | — | — | falta |
| `arz.can.falar-do-trabalho` Perguntar e dizer a profissão | A1 | kallimni-bishweesh · Módulo 8 · tópico 1 · objetivo do tópico | ACTFL Novice High Speaking* | — | — | falta |
| `arz.can.visitar-e-convidar` Fazer e receber visitas e convites | A1 | kallimni-bishweesh · Módulo 8 · tópico 2 · objetivo do tópico | ACTFL Novice High Speaking* | — | — | falta |
| `arz.can.oferecer-e-aceitar` Oferecer, convidar, aceitar desculpas e sugerir presente | A1 | kallimni-bishweesh · Módulo 9 · tópico 1 · objetivo do tópico | ACTFL Novice High Speaking* | — | — | falta |
| `arz.can.falar-de-gostos` Dar presentes e dizer do que gosta ou não | A1 | kallimni-bishweesh · Módulo 9 · tópico 2 · objetivo do tópico | ACTFL Novice High Speaking* | — | — | falta |
| `arz.can.pedir-servico` Pedir serviço: táxi, reserva de trem | A1 | kallimni-bishweesh · Módulo 10 · tópico 1 · objetivo do tópico | ACTFL Novice High Speaking* | — | — | falta |
| `arz.gram.futuro-ha` حـ + presente: futuro (حروح) | A1 | kallimni-bishweesh · Módulo 10 · tópico 1 · gramática 1 | — | — | — | falta |
| `arz.can.pedir-comida` Pedir comida no restaurante | A1 | kallimni-bishweesh · Módulo 10 · tópico 2 · objetivo do tópico | ACTFL Novice High Speaking* | — | — | falta |
| `arz.can.conversa-simples-sobre-si` Sustentar conversa curta sobre si, família e necessidades do dia, criando frases próprias | A2 | actfl-2024 · Speaking · Intermediate Low (p. 17) | ACTFL Intermediate Low Speaking | — | — | sem forma |
| `arz.can.negociar-no-khan` Pechinchar com bom humor no Khan el-Khalili | A2 | jogo-cairo · mercado (planejado) | ACTFL Intermediate Low Speaking* | — | — | falta |
| `arz.hab.escuta-sem-legenda` Entender fala egípcia natural sem legenda nem transliteração (táxi, balcão, vizinho) | A1 | actfl-2024 · Listening · Novice/Intermediate | — | — | — | sem forma · fora do chat |
| `arz.hab.entrevista-oral` Fazer uma entrevista oral cronometrada no formato OPI (aquecimento, sondagem, fechamento) | A2 | actfl-2024 · Speaking | ACTFL Novice High → Intermediate Low OPI | — | — | sem forma · fora do chat |

## ar · versão ar-2026.12.1 · cidade: nenhuma ainda (planejada: cairo)

| Fonte | Itens | Ouve e diz | Só ouve | Falta | Sem forma |
|---|---:|---:|---:|---:|---:|
| `alif-baa-3` | 11 | 0 | 0 | 9 | 2 |
| `al-kitaab-1-3` | 19 | 0 | 0 | 0 | 19 |

<details><summary>Fontes (obra, edição)</summary>

- `alif-baa-3`: Alif Baa: Introduction to Arabic Letters and Sounds (Brustad, Al-Batal, Al-Tonsi). 3ª ed., 2010; reimpressão com site ISBN 978-1-64712-185-3. Georgetown University Press. <https://press.georgetown.edu/files/materials/9781647121853_AB3e-TOC.pdf> Papel: escrita árabe por unidade, com egípcio, levantino e fuṣḥā lado a lado.
- `al-kitaab-1-3`: Al-Kitaab fii Ta'allum al-'Arabiyya, Part One (Brustad, Al-Batal, Al-Tonsi). 3ª ed. com site, ago. 2021, ISBN 978-1-64712-187-7. Georgetown University Press. <https://press.georgetown.edu/Book/Al-Kitaab-Part-One-with-Website> Papel: percurso para o árabe padrão: 13 lições com a história em fuṣḥā e em egípcio.
- `actfl-2024`: ACTFL Proficiency Guidelines 2024 · Speaking. 4ª edição, 2024. ACTFL, Inc.. <https://www.isbe.net/Documents/ACTFL-Proficiency-Guidelines-2024.pdf> Papel: referência oral.

</details>

**Trilha** (lição da fonte → cenas que declaram segui-la):

| Lição | Nível | Itens | No jogo | Cenas e moradores |
|---|---|---:|---:|---|
| `ar.licao.alif-baa-3-01` alif-baa-3 · Unidade 1 | A1 | 1 | 0 | — |
| `ar.licao.alif-baa-3-02` alif-baa-3 · Unidade 2 | A1 | 1 | 0 | — |
| `ar.licao.alif-baa-3-03` alif-baa-3 · Unidade 3 | A1 | 1 | 0 | — |
| `ar.licao.alif-baa-3-04` alif-baa-3 · Unidade 4 | A1 | 1 | 0 | — |
| `ar.licao.alif-baa-3-05` alif-baa-3 · Unidade 5 | A1 | 1 | 0 | — |
| `ar.licao.alif-baa-3-06` alif-baa-3 · Unidade 6 | A1 | 1 | 0 | — |
| `ar.licao.alif-baa-3-07` alif-baa-3 · Unidade 7 | A1 | 1 | 0 | — |
| `ar.licao.alif-baa-3-08` alif-baa-3 · Unidade 8 | A1 | 1 | 0 | — |
| `ar.licao.alif-baa-3-09` alif-baa-3 · Unidade 9 | A1 | 1 | 0 | — |
| `ar.licao.alif-baa-3-10` alif-baa-3 · Unidade 10 | A1 | 1 | 0 | — |
| `ar.licao.al-kitaab-1-3-01` al-kitaab-1-3 · Lição 1 · tema (gramática: gênero, nisba, interrogativos, artigo definido) | A1 | 2 | 0 | — |
| `ar.licao.al-kitaab-1-3-02` al-kitaab-1-3 · Lição 2 · tema (gramática: pronomes, conjugação no plural, plurais) | A1 | 1 | 0 | — |
| `ar.licao.al-kitaab-1-3-03` al-kitaab-1-3 · Lição 3 · tema (gramática: iḍāfa, pronomes possessivos, plurais femininos) | A1 | 2 | 0 | — |
| `ar.licao.al-kitaab-1-3-04` al-kitaab-1-3 · Lição 4 · tema (gramática: presente e negação, pronomes objeto, frase nominal e verbal) | A1 | 2 | 0 | — |
| `ar.licao.al-kitaab-1-3-05-11-100` al-kitaab-1-3 · Lição 5 · tema (gramática: definido/indefinido, هذا/هذه, números 11–100) | A1 | 1 | 0 | — |
| `ar.licao.al-kitaab-1-3-06` al-kitaab-1-3 · Lição 6 · tema (gramática: dual, maṣdar, لماذا) | A1 | 1 | 0 | — |
| `ar.licao.al-kitaab-1-3-07` al-kitaab-1-3 · Lição 7 · tema (gramática: superlativo, predicado anteposto) | A1 | 1 | 0 | — |
| `ar.licao.al-kitaab-1-3-08` al-kitaab-1-3 · Lição 8 · tema (gramática: passado e negação, raiz e padrão, usar dicionário) | A2 | 3 | 0 | — |
| `ar.licao.al-kitaab-1-3-09` al-kitaab-1-3 · Lição 9 · tema (gramática: presente com بـ (falado), ordinais) | A2 | 1 | 0 | — |
| `ar.licao.al-kitaab-1-3-10` al-kitaab-1-3 · Lição 10 · tema (gramática: إذا/لو, comparativo, subjuntivo) | A2 | 1 | 0 | — |
| `ar.licao.al-kitaab-1-3-11` al-kitaab-1-3 · Lição 11 · tema (gramática: قال/يقول falado, oração adjetiva) | A2 | 1 | 0 | — |
| `ar.licao.al-kitaab-1-3-12` al-kitaab-1-3 · Lição 12 · tema (gramática: futuro e negação, acusativo) | A2 | 2 | 0 | — |
| `ar.licao.al-kitaab-1-3-13` al-kitaab-1-3 · Lição 13 · tema (gramática: أنّ/إنّ, negação com لم) | A2 | 1 | 0 | — |
| `ar.licao.alif-baa-3-02-10` alif-baa-3 · Unidades 2–10 | A1 | 1 | 0 | — |

| Id | Nível | Fonte · seção | Exame | No jogo | Cenas que seguem | Estado |
|---|---|---|---|---|---|---|
| `ar.esc.alfabeto-visao-geral` Como funciona a escrita árabe (direita para a esquerda, letras ligadas, falado × formal) | A1 | alif-baa-3 · Unidade 1 | — | — | — | sem forma |
| `ar.esc.alif-baa-u02` Ler e escrever: alif, bāʾ, tāʾ, thāʾ, vogais longas e curtas | A1 | alif-baa-3 · Unidade 2 | — | — | — | falta |
| `ar.esc.alif-baa-u03` Ler e escrever: jīm (g no Cairo), ḥāʾ, khāʾ, sukūn | A1 | alif-baa-3 · Unidade 3 | — | — | — | falta |
| `ar.esc.alif-baa-u04` Ler e escrever: hamza, dāl, dhāl, rāʾ, zāy e algarismos | A1 | alif-baa-3 · Unidade 4 | — | — | — | falta |
| `ar.esc.alif-baa-u05` Ler e escrever: shadda, sīn, shīn, ṣād, ḍād | A1 | alif-baa-3 · Unidade 5 | — | — | — | falta |
| `ar.esc.alif-baa-u06` Ler e escrever: tāʾ marbūṭa, ṭāʾ, ẓāʾ, ʿayn, ghayn | A1 | alif-baa-3 · Unidade 6 | — | — | — | falta |
| `ar.esc.alif-baa-u07` Ler e escrever: fāʾ, qāf, kāf, lām, lām-alif | A1 | alif-baa-3 · Unidade 7 | — | — | — | falta |
| `ar.esc.alif-baa-u08` Ler e escrever: mīm, nūn, hāʾ e formas da hamza | A1 | alif-baa-3 · Unidade 8 | — | — | — | falta |
| `ar.esc.alif-baa-u09` Ler e escrever: artigo definido e hamzat al-waṣl | A1 | alif-baa-3 · Unidade 9 | — | — | — | falta |
| `ar.esc.alif-baa-u10` Ler e escrever: alif maqṣūra e alif curto | A1 | alif-baa-3 · Unidade 10 | — | — | — | falta |
| `ar.can.dizer-onde-mora` Dizer onde mora e de onde é (fuṣḥā, reconhecendo o egípcio) | A1 | al-kitaab-1-3 · Lição 1 · tema (gramática: gênero, nisba, interrogativos, artigo definido) | ACTFL Novice High Speaking* | — | — | sem forma |
| `ar.gram.genero-e-nisba` Gênero do substantivo e adjetivo de origem (nisba) | A1 | al-kitaab-1-3 · Lição 1 · gramática | — | — | — | sem forma |
| `ar.can.falar-de-si-e-da-casa` Falar de si e das tarefas de casa (fuṣḥā, reconhecendo o egípcio) | A1 | al-kitaab-1-3 · Lição 2 · tema (gramática: pronomes, conjugação no plural, plurais) | ACTFL Novice High Speaking* | — | — | sem forma |
| `ar.can.descrever-a-familia` Descrever a família (fuṣḥā, reconhecendo o egípcio) | A1 | al-kitaab-1-3 · Lição 3 · tema (gramática: iḍāfa, pronomes possessivos, plurais femininos) | ACTFL Novice High Speaking* | — | — | sem forma |
| `ar.gram.idafa` Iḍāfa e pronomes possessivos | A1 | al-kitaab-1-3 · Lição 3 · gramática | — | — | — | sem forma |
| `ar.can.falar-da-rotina-de-estudo` Falar do que faz e estuda (fuṣḥā, reconhecendo o egípcio) | A1 | al-kitaab-1-3 · Lição 4 · tema (gramática: presente e negação, pronomes objeto, frase nominal e verbal) | ACTFL Novice High Speaking* | — | — | sem forma |
| `ar.gram.presente-e-negacao` Presente do verbo e negação com لا | A1 | al-kitaab-1-3 · Lição 4 · gramática | — | — | — | sem forma |
| `ar.can.falar-do-clima` Falar do clima e da cidade (fuṣḥā, reconhecendo o egípcio) | A1 | al-kitaab-1-3 · Lição 5 · tema (gramática: definido/indefinido, هذا/هذه, números 11–100) | ACTFL Novice High Speaking* | — | — | sem forma |
| `ar.can.falar-de-hobbies` Falar de passatempos e trabalho (fuṣḥā, reconhecendo o egípcio) | A1 | al-kitaab-1-3 · Lição 6 · tema (gramática: dual, maṣdar, لماذا) | ACTFL Novice High Speaking* | — | — | sem forma |
| `ar.can.falar-de-perdas-e-lembrancas` Falar de alguém que se foi e de lembranças (fuṣḥā, reconhecendo o egípcio) | A1 | al-kitaab-1-3 · Lição 7 · tema (gramática: superlativo, predicado anteposto) | ACTFL Intermediate Low Speaking* | — | — | sem forma |
| `ar.can.contar-o-passado` Contar o que aconteceu (fuṣḥā, reconhecendo o egípcio) | A2 | al-kitaab-1-3 · Lição 8 · tema (gramática: passado e negação, raiz e padrão, usar dicionário) | ACTFL Intermediate Low Speaking* | — | — | sem forma |
| `ar.gram.raiz-e-padrao` Raiz e padrão; achar a palavra no dicionário | A2 | al-kitaab-1-3 · Lição 8 · gramática | — | — | — | sem forma |
| `ar.gram.passado-e-negacao` Passado e negação com ما / لم | A2 | al-kitaab-1-3 · Lição 8 · gramática<br>al-kitaab-1-3 · Lição 13 · gramática | — | — | — | sem forma |
| `ar.can.contar-a-rotina-diaria` Contar a rotina diária (fuṣḥā, reconhecendo o egípcio) | A2 | al-kitaab-1-3 · Lição 9 · tema (gramática: presente com بـ (falado), ordinais) | ACTFL Intermediate Low Speaking* | — | — | sem forma |
| `ar.can.descrever-a-casa-da-familia` Descrever a casa da família (fuṣḥā, reconhecendo o egípcio) | A2 | al-kitaab-1-3 · Lição 10 · tema (gramática: إذا/لو, comparativo, subjuntivo) | ACTFL Intermediate Low Speaking* | — | — | sem forma |
| `ar.can.falar-de-amizades` Falar de amizades e sentimentos (fuṣḥā, reconhecendo o egípcio) | A2 | al-kitaab-1-3 · Lição 11 · tema (gramática: قال/يقول falado, oração adjetiva) | ACTFL Intermediate Low Speaking* | — | — | sem forma |
| `ar.can.falar-de-decisoes` Falar de uma decisão difícil e do futuro (fuṣḥā, reconhecendo o egípcio) | A2 | al-kitaab-1-3 · Lição 12 · tema (gramática: futuro e negação, acusativo) | ACTFL Intermediate Low Speaking* | — | — | sem forma |
| `ar.gram.futuro` Futuro com سـ / سوف e negação | A2 | al-kitaab-1-3 · Lição 12 · gramática | — | — | — | sem forma |
| `ar.can.explicar-escolhas` Explicar por que decidiu algo (fuṣḥā, reconhecendo o egípcio) | A2 | al-kitaab-1-3 · Lição 13 · tema (gramática: أنّ/إنّ, negação com لم) | ACTFL Intermediate Low Speaking* | — | — | sem forma |
| `ar.hab.ler-placas-do-cairo` Ler placas, cardápios e nomes de estação do metrô do Cairo em árabe | A1 | alif-baa-3 · Unidades 2–10 | — | — | — | sem forma · fora do chat |

## fr · versão fr-2026.12.1 · cidade: strasbourg

| Fonte | Itens | Ouve e diz | Só ouve | Falta | Sem forma |
|---|---:|---:|---:|---:|---:|
| `francais-pour-tous` | 48 | 23 | 8 | 14 | 3 |
| `referentiel-a1` | 26 | 14 | 6 | 6 | 0 |
| `inventaire-cecr` | 26 | 14 | 6 | 6 | 0 |
| `delf-a1` | 7 | 0 | 0 | 0 | 7 |
| `jogo-strasbourg` | 7 | 7 | 0 | 0 | 0 |

<details><summary>Fontes (obra, edição)</summary>

- `francais-pour-tous`: Le français pour tous / French for everyone (A1–A2). Livro de aluno, ISBN 9782090395044, 2024 (catálogo bibliográfico); número de edição e sumário impresso não confirmados; sequência pelo índice público de recursos. CLE International. <https://le-francais-pour-tous.cle-international.com/9782090395044/assets/list> Papel: sequência temática das 10 unidades.
- `referentiel-a1`: Niveau A1 pour le français (Beacco e Porquier). 2007, ISBN impresso 978-2-278-05642-5 (o dígito verificador não confere; ISBN-10 2-278-05642-5), conforme a página de créditos do sumário público e a bibliografia do Conselho da Europa; só o sumário (cap. 3 Fonctions, cap. 6 Notions spécifiques) foi consultado, não o conteúdo. Didier. <https://www.coe.int/fr/web/common-european-framework-reference-languages/reference-level-descriptions-rlds-developed-so-far> Papel: referência de nível A1, não lista de exame.
- `inventaire-cecr`: Inventaire linguistique des contenus clés des niveaux du CECRL. PDF oficial, ano e número de edição não confirmados. Disponibilizado por France Éducation international. <https://www.france-education-international.fr/document/cecrl> Papel: conferência de funções e temas A1 (annexe E, p. 56; compras, p. 22).
- `delf-a1`: Manuel du candidat DELF A1. Versão de julho de 2026 (Sèvres; versões tout public, scolaire e junior), a que o link entrega em 07/12/2026; §2.4.1, p. 6. France Éducation international. <https://france-education-international.fr/document/manuel-candidat-delf-a1> Papel: quatro provas oficiais (3 coletivas + produção oral individual).
- `jogo-strasbourg`: Strasbourg · cenas do jogo. fr-2026.12.1. jogo-idiomas. Papel: objetivos locais e leitura de mensagens.

</details>

**Trilha** (lição da fonte → cenas que declaram segui-la):

| Lição | Nível | Itens | No jogo | Cenas e moradores |
|---|---|---:|---:|---|
| `fr.licao.francais-pour-tous-01` francais-pour-tous · Unité 1 | A1 | 9 | 6 | strasbourg/roux_oi, strasbourg/henri_oi, strasbourg/morador:roux, strasbourg/morador:henri, strasbourg/theo_estreia, strasbourg/henri_metier, strasbourg/joris_str, strasbourg/morador:joris, strasbourg/henri_prova |
| `fr.licao.francais-pour-tous-02` francais-pour-tous · Unité 2 | A1 | 5 | 2 | strasbourg/henri_c2 |
| `fr.licao.francais-pour-tous-03` francais-pour-tous · Unité 3 | A1 | 6 | 5 | strasbourg/henri_c2, strasbourg/morador:joris |
| `fr.licao.francais-pour-tous-04` francais-pour-tous · Unité 4 | A1 | 4 | 3 | strasbourg/roux_oi, strasbourg/morador:roux, strasbourg/roux_pago, strasbourg/henri_prova |
| `fr.licao.francais-pour-tous-05` francais-pour-tous · Unité 5 | A1 | 5 | 4 | strasbourg/theo_estreia, strasbourg/morador:roux, strasbourg/henri_prova |
| `fr.licao.francais-pour-tous-06` francais-pour-tous · Unité 6 | A2 | 4 | 2 | — |
| `fr.licao.francais-pour-tous-07` francais-pour-tous · Unité 7 | A2 | 2 | 2 | strasbourg/henri_metier |
| `fr.licao.francais-pour-tous-08` francais-pour-tous · Unité 8 | A2 | 4 | 1 | — |
| `fr.licao.francais-pour-tous-09` francais-pour-tous · Unité 9 | A2 | 4 | 2 | strasbourg/theo_estreia, strasbourg/roux_dedicace_air, strasbourg/joris_str, strasbourg/morador:joris |
| `fr.licao.francais-pour-tous-10` francais-pour-tous · Unité 10 | A2 | 5 | 4 | strasbourg/morador:joris, strasbourg/theo_surprise, strasbourg/roux_apres |
| `fr.licao.jogo-strasbourg-01` jogo-strasbourg · Percurso local 1 · dedicatória | A1 | 3 | 3 | strasbourg/theo_bis_tocar, strasbourg/theo_pos_bis, strasbourg/roux_dedicace, strasbourg/roux_bis_autre, strasbourg/roux_dedicace_mot, strasbourg/theo_mot, strasbourg/henri_oi, strasbourg/morador:henri, strasbourg/theo_estreia_som, strasbourg/theo_mot_lu |
| `fr.licao.jogo-strasbourg-02` jogo-strasbourg · Percurso local 2 · bis | A2 | 3 | 3 | strasbourg/theo_bis_retorno, strasbourg/roux_dedicace_mot, strasbourg/theo_surprise, strasbourg/theo_mot_lu, strasbourg/roux_apres |
| `fr.licao.jogo-strasbourg-03` jogo-strasbourg · Percurso local 3 · banca | A1 | 1 | 1 | strasbourg/henri_essai, strasbourg/morador:henri |
| `fr.licao.delf-a1-02-04-01` delf-a1 · 2.4.1 · Compréhension de l’oral | A1 | 7 | 0 | — |

| Id | Nível | Fonte · seção | Exame | No jogo | Cenas que seguem | Estado |
|---|---|---|---|---|---|---|
| `fr.can.cumprimentar` Cumprimentar e despedir-se | A1 | francais-pour-tous · Unité 1 · objetivo 1 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | strasbourg/ajuda, strasbourg/henri_oi, strasbourg/lexicon +8 | strasbourg/roux_oi, strasbourg/henri_oi, strasbourg/morador:roux, strasbourg/morador:henri | ouve e diz |
| `fr.can.apresentar-se` Dizer nome e origem | A1 | francais-pour-tous · Unité 1 · objetivo 2 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | strasbourg/henri_oi, strasbourg/roux_oi, strasbourg/theo_estreia | strasbourg/theo_estreia | só ouve |
| `fr.can.falar-do-trabalho` Dizer a profissão e o que faz | A1 | francais-pour-tous · Unité 1 · objetivo 3 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | strasbourg/henri_metier, strasbourg/henri_oi, strasbourg/joris_str +2 | strasbourg/henri_metier, strasbourg/joris_str, strasbourg/morador:henri, strasbourg/morador:joris | ouve e diz |
| `fr.can.nacionalidade` Dizer a nacionalidade e língua | A1 | francais-pour-tous · Unité 1 · objetivo 4 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | strasbourg/joris_str | — | só ouve |
| `fr.gram.etre` Être no presente para identificar-se | A1 | francais-pour-tous · Unité 1 · gramática 1<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Production orale* | strasbourg/henri_metier, strasbourg/henri_oi, strasbourg/joris_str +1 | — | ouve e diz |
| `fr.gram.venir-de` Origem com venir de | A1 | francais-pour-tous · Unité 1 · gramática 2<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Production orale* | strasbourg/henri_prova, strasbourg/roux_oi | strasbourg/henri_prova | ouve e diz |
| `fr.pron.nasais` Distinguir vogais nasais e orais (on, an, in) | A1 | francais-pour-tous · Unité 1 (prática nossa sobre cumprimentos; o índice de recursos não lista fonética nesta unidade) | — | — | — | sem forma · fora do chat |
| `fr.pron.liaison` Praticar liaison em vous avez e les amis | A1 | francais-pour-tous · Unité 1 (prática nossa; o índice de recursos não lista fonética nesta unidade) | — | — | — | sem forma · fora do chat |
| `fr.pron.u-ou` Distinguir /y/ e /u/ em tu e tout | A1 | francais-pour-tous · Unité 1 (prática nossa; o índice de recursos não lista fonética nesta unidade) | — | — | — | sem forma · fora do chat |
| `fr.can.rotina` Falar dos hábitos diários | A1 | francais-pour-tous · Unité 2 · objetivo 1 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | strasbourg/roux_dedicace_air | — | só ouve |
| `fr.can.lazer` Falar de atividades de lazer | A1 | francais-pour-tous · Unité 2 · objetivo 2 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | — | — | falta |
| `fr.can.marcar-encontro` Combinar dia e horário | A1 | francais-pour-tous · Unité 2 · objetivo 3 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | strasbourg/henri_c2, strasbourg/roux_oi | strasbourg/henri_c2 | ouve e diz |
| `fr.can.horas` Perguntar as horas | A1 | francais-pour-tous · Unité 2 · objetivo 4 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | — | — | falta |
| `fr.gram.presente-reflexivo` Presente de verbos pronominais | A1 | francais-pour-tous · Unité 2 · gramática 1<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Production orale* | — | — | falta |
| `fr.can.descrever` Descrever pessoas e objetos | A1 | francais-pour-tous · Unité 3 · objetivo 1 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | strasbourg/henri_c2, strasbourg/henri_essai, strasbourg/joris_str +1 | — | ouve e diz |
| `fr.can.localizar` Localizar pessoas ou objetos | A1 | francais-pour-tous · Unité 3 · objetivo 2 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | strasbourg/henri_c2, strasbourg/roux_dedicace_mot, strasbourg/roux_oi +4 | strasbourg/henri_c2, strasbourg/morador:joris | ouve e diz |
| `fr.can.moradia` Descrever a moradia | A1 | francais-pour-tous · Unité 3 · objetivo 3 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | — | — | falta |
| `fr.can.posse` Dizer a quem pertence algo | A1 | francais-pour-tous · Unité 3 · objetivo 4 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | strasbourg/henri_essai, strasbourg/henri_oi, strasbourg/joris_str +1 | — | só ouve |
| `fr.gram.il-y-a` Existência com il y a | A1 | francais-pour-tous · Unité 3 · gramática 1<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Production orale* | strasbourg/henri_oi | — | só ouve |
| `fr.gram.adjetivos` Acordo do adjetivo com o substantivo | A1 | francais-pour-tous · Unité 3 · gramática 2<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Production orale* | strasbourg/henri_c2, strasbourg/henri_essai, strasbourg/roux_dedicace_air +3 | — | ouve e diz |
| `fr.can.pedir-comida` Comprar alimentos com cortesia | A1 | francais-pour-tous · Unité 4 · objetivo 1 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | strasbourg/ajuda, strasbourg/henri_oi, strasbourg/lexicon +3 | strasbourg/roux_oi, strasbourg/morador:roux | ouve e diz |
| `fr.can.preco` Perguntar e entender o preço | A1 | francais-pour-tous · Unité 4 · objetivo 2 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | strasbourg/roux_pago | strasbourg/roux_pago, strasbourg/morador:roux | só ouve |
| `fr.can.comprar-alimentos` Nomear alimentos e bebidas | A1 | francais-pour-tous · Unité 4 · objetivo 3 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | strasbourg/henri_oi, strasbourg/henri_prova, strasbourg/theo_bis_tocar +2 | strasbourg/henri_prova | ouve e diz |
| `fr.gram.quantidade` Quantidade com de e unidades | A1 | francais-pour-tous · Unité 4 · gramática 1<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Production orale* | — | — | falta |
| `fr.can.escolher-prato` Escolher um prato e pedir o cardápio | A1 | francais-pour-tous · Unité 5 · objetivo 1 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | — | — | falta |
| `fr.can.preferencias` Expressar gostos e preferências | A1 | francais-pour-tous · Unité 5 · objetivo 2 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | strasbourg/henri_metier, strasbourg/roux_apres, strasbourg/roux_dedicace +5 | strasbourg/theo_estreia, strasbourg/morador:roux | ouve e diz |
| `fr.can.perguntar` Pedir esclarecimento com perguntas simples | A1 | francais-pour-tous · Unité 5 · objetivo 3 (nosso)<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Compréhension de l’oral*; DELF A1 Production orale* | strasbourg/henri_oi, strasbourg/henri_prova, strasbourg/roux_dedicace +2 | strasbourg/henri_prova | ouve e diz |
| `fr.gram.interrogacao` Pergunta com est-ce que | A1 | francais-pour-tous · Unité 5 · gramática 1<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Production orale* | strasbourg/henri_c2, strasbourg/henri_oi, strasbourg/henri_prova +2 | — | ouve e diz |
| `fr.gram.querer` Fazer pedidos com vouloir | A1 | francais-pour-tous · Unité 5 · gramática 2<br>referentiel-a1 · Niveau A1 (referência de nível; só o sumário foi consultado)<br>inventaire-cecr · Annexe E · A1 (p. 56) (cruzamento por nível, adaptação nossa) | DELF A1 Production orale* | strasbourg/henri_c2, strasbourg/henri_metier, strasbourg/henri_oi +9 | — | ouve e diz |
| `fr.can.saude` Descrever sintomas | A2 | francais-pour-tous · Unité 6 · objetivo 1 (nosso) | — | — | — | falta |
| `fr.can.orientacao-medica` Entender orientações de consulta | A2 | francais-pour-tous · Unité 6 · objetivo 2 (nosso) | — | — | — | falta |
| `fr.gram.imperativo` Entender instruções no imperativo | A2 | francais-pour-tous · Unité 6 · gramática 1 | — | strasbourg/henri_essai, strasbourg/theo_bis_retorno | — | ouve e diz |
| `fr.gram.comparacao` Comparar com plus ou moins | A2 | francais-pour-tous · Unité 6 · gramática 2 | — | strasbourg/henri_c2 | — | só ouve |
| `fr.can.procurar-trabalho` Pedir oportunidade de trabalho ou aprendizagem | A2 | francais-pour-tous · Unité 7 · objetivo 1 (nosso) | — | strasbourg/henri_metier | strasbourg/henri_metier | ouve e diz |
| `fr.can.ambiente-trabalho` Falar dos espaços e objetos do trabalho | A2 | francais-pour-tous · Unité 7 · objetivo 2 (nosso) | — | strasbourg/henri_essai | — | só ouve |
| `fr.can.familia` Falar da família | A2 | francais-pour-tous · Unité 8 · objetivo 1 (nosso) | — | — | — | falta |
| `fr.can.relacoes` Falar de relações e amizades | A2 | francais-pour-tous · Unité 8 · objetivo 2 (nosso) | — | strasbourg/henri_metier, strasbourg/roux_bis_autre, strasbourg/theo_bis_tocar +2 | — | ouve e diz |
| `fr.can.aparencia` Descrever a aparência | A2 | francais-pour-tous · Unité 8 · objetivo 3 (nosso) | — | — | — | falta |
| `fr.can.animais` Falar de animais domésticos | A2 | francais-pour-tous · Unité 8 · objetivo 4 (nosso) | — | — | — | falta |
| `fr.can.musica` Identificar e escolher música | A2 | francais-pour-tous · Unité 9 · objetivo 1 (nosso) | — | strasbourg/henri_essai, strasbourg/roux_dedicace_air, strasbourg/theo_bis_retorno +2 | strasbourg/theo_estreia, strasbourg/roux_dedicace_air | ouve e diz |
| `fr.can.opiniao` Dar uma opinião sobre uma obra | A2 | francais-pour-tous · Unité 9 · objetivo 2 (nosso) | — | strasbourg/joris_str, strasbourg/theo_estreia_som | strasbourg/joris_str, strasbourg/morador:joris | ouve e diz |
| `fr.can.justificar-opiniao` Justificar uma opinião cultural | A2 | francais-pour-tous · Unité 9 · objetivo 3 (nosso) | — | — | — | falta |
| `fr.can.cinema-artes` Falar de cinema e arte | A2 | francais-pour-tous · Unité 9 · objetivo 4 (nosso) | — | — | — | falta |
| `fr.can.transporte` Dizer como se desloca | A2 | francais-pour-tous · Unité 10 · objetivo 1 (nosso) | — | strasbourg/roux_pago | — | ouve e diz |
| `fr.can.viagem` Preparar uma viagem | A2 | francais-pour-tous · Unité 10 · objetivo 2 (nosso) | — | strasbourg/joris_str, strasbourg/theo_estreia | strasbourg/morador:joris | ouve e diz |
| `fr.can.tempo` Comentar o tempo atmosférico | A2 | francais-pour-tous · Unité 10 · objetivo 3 (nosso) | — | — | — | falta |
| `fr.can.contar-passado` Contar um acontecimento anterior | A2 | francais-pour-tous · Unité 10 · objetivo 4 (nosso) | — | strasbourg/roux_apres, strasbourg/roux_dedicace_air, strasbourg/theo_surprise | strasbourg/theo_surprise, strasbourg/roux_apres | ouve e diz |
| `fr.gram.imparfait` Descrever circunstâncias no imparfait | A2 | francais-pour-tous · Unité 10 · gramática 1 | — | strasbourg/roux_dedicace_air | — | ouve e diz |
| `fr.can.dedicar` Indicar o destinatário de uma dedicatória | A1 | jogo-strasbourg · Percurso local 1 · dedicatória | DELF A1 Production orale* | strasbourg/roux_bis_autre, strasbourg/roux_dedicace, strasbourg/theo_bis_tocar +2 | strasbourg/theo_bis_tocar, strasbourg/theo_pos_bis, strasbourg/roux_dedicace, strasbourg/roux_bis_autre | ouve e diz |
| `fr.can.levar-mensagem` Entregar carta ou bilhete a alguém | A1 | jogo-strasbourg · Percurso local 1 · dedicatória | DELF A1 Production orale* | strasbourg/henri_oi, strasbourg/roux_dedicace_mot, strasbourg/theo_mot | strasbourg/roux_dedicace_mot, strasbourg/theo_mot, strasbourg/henri_oi, strasbourg/morador:henri | ouve e diz |
| `fr.can.agradecer` Agradecer e elogiar uma ação | A1 | jogo-strasbourg · Percurso local 1 · dedicatória | DELF A1 Production orale* | strasbourg/henri_oi, strasbourg/roux_dedicace_mot, strasbourg/theo_estreia_som +2 | strasbourg/theo_estreia_som, strasbourg/theo_mot_lu | ouve e diz |
| `fr.can.surpresa` Propor ou comentar uma surpresa | A2 | jogo-strasbourg · Percurso local 2 · bis | — | strasbourg/roux_dedicace_mot, strasbourg/theo_bis_retorno, strasbourg/theo_surprise | strasbourg/theo_bis_retorno, strasbourg/roux_dedicace_mot, strasbourg/theo_surprise | ouve e diz |
| `fr.can.repetir-musica` Pedir repetição ou mudança de música | A2 | jogo-strasbourg · Percurso local 2 · bis | — | strasbourg/theo_bis_retorno | strasbourg/theo_bis_retorno | ouve e diz |
| `fr.can.anunciar-bis` Anunciar uma apresentação futura e seu destinatário | A1 | jogo-strasbourg · Percurso local 2 · bis | — | strasbourg/roux_apres, strasbourg/theo_mot_lu, strasbourg/theo_surprise | strasbourg/theo_mot_lu, strasbourg/roux_apres | ouve e diz |
| `fr.can.classificar-livro` Ler o título e indicar a estante adequada | A1 | jogo-strasbourg · Percurso local 3 · banca | DELF A1 Compréhension des écrits* | strasbourg/henri_essai, strasbourg/theo_bis_retorno | strasbourg/henri_essai, strasbourg/morador:henri | ouve e diz |
| `fr.hab.escuta-sem-legenda` Compreender anúncio e diálogo reais sem legenda | A1 | delf-a1 · 2.4.1 · Compréhension de l’oral | DELF A1 Compréhension de l’oral* | — | — | sem forma · fora do chat |
| `fr.hab.ler-placas` Ler placas e avisos reais na cidade | A1 | delf-a1 · 2.4.1 · Compréhension des écrits | DELF A1 Compréhension des écrits* | — | — | sem forma · fora do chat |
| `fr.hab.delf-oral` Treinar compreensão oral no formato DELF A1 | A1 | delf-a1 · 2.4.1 · Compréhension de l’oral | DELF A1 Compréhension de l’oral | — | — | sem forma · fora do chat |
| `fr.hab.delf-leitura` Treinar compreensão escrita no formato DELF A1 | A1 | delf-a1 · 2.4.1 · Compréhension des écrits | DELF A1 Compréhension des écrits | — | — | sem forma · fora do chat |
| `fr.hab.delf-escrita` Treinar formulário e mensagem no formato DELF A1 | A1 | delf-a1 · 2.4.1 · Production écrite | DELF A1 Production écrite | — | — | sem forma · fora do chat |
| `fr.hab.delf-fala` Treinar entrevista e interação oral no formato DELF A1 | A1 | delf-a1 · 2.4.1 · Production orale | DELF A1 Production orale | — | — | sem forma · fora do chat |
| `fr.hab.simulado-delf` Realizar simulado DELF A1 cronometrado nas quatro modalidades | A1 | delf-a1 · 2.4.1 | DELF A1 Compréhension de l’oral*; DELF A1 Compréhension des écrits*; DELF A1 Production écrite*; DELF A1 Production orale* | — | — | sem forma · fora do chat |

