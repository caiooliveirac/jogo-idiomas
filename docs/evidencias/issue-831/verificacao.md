# Evidência — Issue #831: Criar 2 novos fios do caderno em Kyoto (missões 4→6)

## Resumo dos 2 novos fios
- **`aji` — Os sabores da rua** (`src/content/kyoto-aji.ts`, teste `src/core/kyoto-aji.test.ts`):
  - Gatilho de abertura: `daiki:l06` (após fechar o primeiro pedido na barraca do Daiki).
  - Etapas: `daiki_aji` (Daiki) → `kenji_aji` (Kenji) → `yuki_aji` (Yūki).
  - Norte pedagógico (Irodori A2-1 Lições 11–12): `ja.can.escolher-o-que-comprar`, `ja.gram.dotchi-hou`, `ja.gram.te-iku-kuru`, `ja.gram.nan-demo-ii`, `ja.can.perguntar-ingredientes`, `ja.can.ler-rotulo-de-alimento`, `ja.can.comentar-aparencia-da-comida`, `ja.can.comentar-comida-depois-de-provar`, `ja.gram.sou-aparencia`, `ja.gram.te-miru`, mais glosas `ja.lex.原材料`, `ja.lex.卵`, `ja.lex.小麦`, `ja.lex.さかな`, `ja.lex.だんご`, `ja.lex.おちゃ`, `ja.lex.おいしい`.
  - Ecos cruzados (`Line.if`): reage a `omiyage:sato` (Daiki), `omiyage:sota` (Kenji) e `omiyage:aoi` (Yūki).
- **`omiyage` — A lembrança de Kyoto** (`src/content/kyoto-omiyage.ts`, teste `src/core/kyoto-omiyage.test.ts`):
  - Gatilho de abertura: `sato:loja` (após conhecer a loja de ferramentas do Sato-san).
  - Etapas: `sato_omiyage` (Sato-san) → `sota_omiyage` (Sota) → `aoi_omiyage` (Aoi).
  - Norte pedagógico (Irodori A2-1 Lições 17–18): `ja.gram.ageru`, `ja.gram.to-omoimasu`, `ja.gram.to-itte-imashita`, `ja.can.entregar-presente`, `ja.can.falar-dos-pertences`, `ja.gram.morau`, `ja.gram.kureru`, `ja.can.visitar-uma-casa`, `ja.can.parabenizar`, `ja.can.agradecer-por-tudo`, mais glosas `ja.lex.お土産`, `ja.lex.きれい`, `ja.lex.めいし`, `ja.lex.ありがとう`, `ja.lex.お寺`.
  - Ecos cruzados (`Line.if`): reage a `aji:daiki` (Sato-san), `aji:kenji` (Sota) e `aji:yuki` (Aoi).

## Itens 5–8 da skill `jogo-aprender`
- **5. Idioma decide a ação:** cada escolha muda o desfecho da cena (escolher carne/peixe para levar com o Daiki, conferir ovo/trigo no rótulo com o Kenji, provar e elogiar o dango com o Yūki, escolher o livro do 3º andar com o Sato-san, entregar lembrança e contar origem do cartão com o Sota, cumprimentar e parabenizar a Aoi), e toda resposta errada (`ok: false`) reformula na boca do morador sem travar.
- **6. Blocos prontos:** todas as cenas ensinam frases inteiras úteis no cotidiano japonês (`〜のほうがいいです`, `買って行きます`, `卵を使っていますか`, `おいしそうですね`, `食べてみます`, `甘くておいしいです`, `〜がいいと思います`, `これ、お土産です`, `〜にもらったんです`, `ごめんください / おじゃまします`, `おめでとうございます`, `いろいろお世話になりました`).
- **7. Canais separados:** alterna fala/decisão (`daiki_aji`, `sato_omiyage`), leitura de rótulo e pergunta ao atendente (`kenji_aji`), reação oral/social (`yuki_aji`, `sota_omiyage`, `aoi_omiyage`); nenhuma cena exige escuta sem mp3.
- **8. Volta em outro dia:** as palavras-alvo (`お土産`, `だんご`, `おちゃ`, `さかな`, `きれい`, `お寺`, `めいし`) e os eventos dos dois fios reaparecem em ecos cruzados nas bocas de outros moradores (`aji` ↔ `omiyage`) e persistem em nova visita via `memoria` (`aji:`, `omiyage:`).

## Rota para conferência jogando em Kyoto
1. **Abrir e completar `aji` (Os sabores da rua):**
   - Conclua a conversa inicial com o **Daiki** na barraca do largo sul (`daiki:l06`).
   - Fale novamente com o **Daiki** (`daiki_aji`): teste a errada (`うどんにします`), a curiosidade (`どっちがいいですか？`) e feche escolhendo a opção para levar (`肉のほうがいいです。買って行きます。`).
   - Vá ao konbini do **Kenji** (`kenji_aji`, já tendo fechado `kenji:konbini` ou após a etapa anterior): confira o rótulo (`原材料`, `卵`, `小麦`), teste a errada (`これは、魚ですか？`) e feche perguntando sobre ovo (`卵を使っていますか？だんごにします。`).
   - Vá ao **Yūki** ao lado da casa de chá da Tanaka-san (`yuki_aji`): teste a errada (`だんごを飲みます。`), a curiosidade (`辛そうですか？`) e feche comentando aparência e sabor (`おいしそうですね！食べてみます。甘くておいしいです！`).
2. **Abrir e completar `omiyage` (A lembrança de Kyoto):**
   - Conclua a conversa inicial na loja do **Sato-san** (`sato:loja`).
   - Fale novamente com o **Sato-san** (`sato_omiyage`): teste dar um jogo (`ゲームをあげます。` — ele lembra que a Aoi não gosta de jogos), pergunte o que a Mei disse e escolha o livro de Kyoto (`本がいいと思います。あおいさんにあげます。`).
   - Vá ao **Sota** perto da estação (`sota_omiyage`): teste a pergunta de trem fora de contexto, pergunte sobre presentes (`もらいますか / くれますか`) e entregue a lembrança contando do cartão do Haruto (`これ、お土産です！はるとさんにもらったんです。`).
   - Vá à **Aoi** perto do banco do templo (`aoi_omiyage`, após concluir `shiki:aoi` se `shiki` também estiver ativo): teste despedir-se cedo, cumprimente (`ごめんください！おじゃまします。`) e feche dando parabéns e agradecendo por tudo (`おめでとうございます！いろいろお世話になりました。`).
3. **Intercalação e ecos cruzados:** intercale etapas de `aji` e `omiyage` em qualquer ordem para ver os moradores comentando o outro fio; confira no caderno que os 6 fios (`kara`, `matsuri`, `michi`, `shiki`, `aji`, `omiyage`) convivem sem conflito e que os 6 moradores da conversa livre (`haruto`, `tanaka`, `mei`, `fumiko`, `kazuo`, `kosei`) continuam sem capítulos.

## Resultados de verificação
- `npm run metas -- kyoto --eixo missoes --minimo 6`: código 0 (`6 / 6 ✓ bateu, pare aqui`).
- `npm run metas -- kyoto`: missões `6 / 8` (`kara, matsuri, michi, shiki, aji, omiyage`); demais eixos inalterados (`18` moradores, `6` conversa livre, `1` interior, `3` ruas, `15125 m²`, `3/3` céu/luz/chão).
- `npm run lexico -- <nó>` nos 6 nós (`daiki_aji`, `kenji_aji`, `yuki_aji`, `sato_omiyage`, `sota_omiyage`, `aoi_omiyage`): `Nada a corrigir` em todos os 6; `npm run lexico -- --checar`: `Nós novos: dentro da régua` (Kyoto A1 99.9%, A2 99.9%, B1 100%).
- `npm run curriculo -- --checar`: `matriz do currículo em dia` (`irodori-a2-1`: 81 itens em `ouve e diz`; `conferirNorte(kyoto, CURRICULOS.ja) === []`).
- `npm run zonas -- --base origin/main --zona cidade:kyoto`: código 0 (todos os arquivos alterados em `cidade:kyoto` + evidência em `livre`).
- `npm run check`: `tsc -p .` limpo, Vitest `274/274` arquivos (`4438 passed | 1 expected fail | 1 skipped`), `peso`, `curriculo --checar`, `lista-alvo`, `validar-entrega` e `escala` verdes.
- `npm run build`: cliente (`built in 1.31s`) e servidor (`built in 413ms`) verdes.
