# Verificação — Issue #886 / #888 (Kyoto: missões 6 → 8)

## Resumo da entrega
- Adicionados os 2 últimos fios paralelos do caderno em **Kyoto · rua do templo** (batendo a meta final `8 / 8`), cobrindo as 4 últimas lições do **Irodori A2-1 (Lições 13–16)** com os 6 moradores de fio único (`ren`, `sora`, `yamada`, `sakura`, `naoko`, `mika`), equilibrando os 12 moradores sem conversa livre em 2 fios cada:
  - **`shigoto`** (*Imprevisto no trabalho*, `src/content/kyoto-shigoto.ts`, gatilho `ren:kanna`): `ren_shigoto` (Ren) → `sora_shigoto` (Sora) → `yamada_shigoto` (Yamada-san, `antes: true`). Cobre todos os 12 itens com forma de `irodori-a2-1-13` e `irodori-a2-1-14`, com ecos cruzados para `genki:*`.
  - **`genki`** (*Cuidar da saúde*, `src/content/kyoto-genki.ts`, gatilho `sakura:l02`): `sakura_genki` (Sakura) → `naoko_genki` (Naoko, `antes: true`) → `mika_genki` (Mika, `antes: true`). Cobre todos os 13 itens com forma de `irodori-a2-1-15` e `irodori-a2-1-16`, com ecos cruzados para `shigoto:*`.
- Glosas sincronizadas em `src/content/kyoto.ts` (`lexicon`) e `src/content/curriculo/ja.ts` (`lexKyoto`): `電気`, `用事`, `熱`, `薬`, `食後`, `一日三回`.
- Artefatos da zona regenerados: `public/voz/manifest/kyoto.json` e `docs/curriculo/matriz-ja.md`.
- Os 6 fios anteriores (`kara`, `matsuri`, `michi`, `shiki`, `aji`, `omiyage`), `kyoto-licoes/*`, `kyoto-mapa.ts` e os 6 moradores de conversa livre permanecem intactos.

## Comandos verificados
- `npm run metas -- kyoto --eixo missoes --minimo 8` → saída `0`: `Kyoto · rua do templo · missões (fios do caderno): 8 / 8 ✓ bateu, pare aqui`
- `npm run metas -- kyoto` → `7/13 metas batidas`, `missões (fios do caderno): 8 / 8` (`kara, matsuri, michi, shiki, aji, omiyage, shigoto, genki`), sem regressão nos demais eixos (`npcs: 18`, `conversa: 6`, `ruas: 3`, `area: 15125`, `ambiente: 3`, `interiores: 1`)
- `npm run lexico -- <nó>` → `Nada a corrigir` nos 6 nós (`ren_shigoto`, `sora_shigoto`, `yamada_shigoto`, `sakura_genki`, `naoko_genki`, `mika_genki`)
- `npm run lexico -- --checar` → `Nós novos: dentro da régua.` (`kyoto`: A1 99.9%, A2 99.9%, B1 100%)
- `npm run curriculo -- --checar` → `matriz do currículo em dia` (`conferirNorte(kyoto, CURRICULOS.ja) === []`)
- `npm run curriculo -- ja --licoes` (Lições A2-1 13–16):
  - `ja.licao.irodori-a2-1-13`: `kyoto/ren_shigoto, kyoto/sora_shigoto` (10 itens · no jogo 7)
  - `ja.licao.irodori-a2-1-14`: `kyoto/sora_shigoto, kyoto/yamada_shigoto` (9 itens · no jogo 7)
  - `ja.licao.irodori-a2-1-15`: `kyoto/sakura_genki, kyoto/naoko_genki` (14 itens · no jogo 10)
  - `ja.licao.irodori-a2-1-16`: `kyoto/mika_genki` (9 itens · no jogo 7)
- `npx vitest run src/core/kyoto-shigoto.test.ts src/core/kyoto-genki.test.ts` → `2 passed (2)`, `54 passed (54)`
- `npm run check && npm run build` → saída `0`: `287 passed (287)` arquivos de teste, `4906 passed | 1 expected fail | 1 skipped (4908)`, `tsc -p .`, `peso`, `curriculo --checar`, `lista-alvo`, `validar-entrega`, `escala` e build cliente + servidor verdes
- `npm run zonas -- --base origin/main --zona cidade:kyoto` → saída `0` (todos os arquivos dentro de `cidade:kyoto` e `livre`)

## Critérios pedagógicos (`jogo-aprender`, itens 5–8)
5. **Idioma decide a ação:** escolhas erradas (pedir pregos para problema elétrico, sair sem pedir permissão, pedir 3 cafés com febre, tomar remédio antes de comer 1×/dia, exagerar sem descanso) nunca travam e provocam reformulação natural na boca do morador com a forma-alvo.
6. **Blocos prontos:** frases inteiras reutilizáveis em japonês (`〜が動かないんですが`, `使い方を教えてもらえませんか`, `少し出てもいいですか`, `早く帰ってもいいでしょうか`, `頭が痛いです。少し熱があるんです`, `食後 · 一日三回`, `〜といいですよ`, `〜ようにしています`), com variantes em kana puro aceitas via `sayFree`.
7. **Canais separados:** produção e leitura alternadas entre as etapas (aviso de problema / pedido oral em `ren_shigoto`, `sora_shigoto`, `yamada_shigoto`, `sakura_genki`, `mika_genki`; leitura da bula `食後 · 一日三回` em `naoko_genki`), mantendo A1 com romaji Hepburn com mácron entre `«»` e A2/B1 sem `«»`.
8. **Volta em outro dia:** os dois fios usam ecos cruzados entre si (`genki:*` ecoa em `shigoto`, `shigoto:*` ecoa em `genki`), `yamada` e `mika` preservam seus capítulos `outroDia` (`yamada_volta`, `mika_volta`) quando os fios novos não estão ativos, e as novas entradas de `lexicon` entram na revisão da cidade.

## Rota curta para avaliação no preview (Caio)
Preview: `https://idiomas.mnrs.com.br/jogo-preview/` (conforme o nome do preview publicado pelo orquestrador).
1. **Fio `shigoto` (*Imprevisto no trabalho*):** após concluir a entrega das plainas com o Ren (`ren:kanna`) e o primeiro fio dele (`michi:ren`), fale com o **Ren** na loja de ferramentas → leve a luminária ao **Sora** a leste do torii (teste errar saindo sem pedir licença e depois peça licença) → siga até o **Yamada-san** no templo e peça para sair mais cedo (confira a naturalidade das falas em A1/A2/B1 e a curiosidade).
2. **Fio `genki` (*Cuidar da saúde*):** após concluir o café inicial com a Sakura (`sakura:l02`) e o primeiro fio dela (`kara:sakura`), volte à **Sakura** em frente ao templo → siga para a **Naoko** na alameda da Ninenzaka para ler a bula (`食後 · 一日三回`) → feche com a **Mika** perto do templo trocando conselhos e hábitos.
3. **Ecos cruzados:** intercale etapas dos dois fios (ex.: `sakura_genki` antes de `ren_shigoto`, `shigoto:yamada` antes de `mika_genki`) para conferir as falas condicionais entre os moradores e o registro dos 8 fios no caderno.
