# Dados da régua de autoria

`freq-de.txt`, `freq-fr.txt`: forma → posto do lema por frequência (até o lema 6000). Derivados dos pacotes do
legado `idiomas` (`src/data/lang/packs/<lang>.json`, 03/12/2026), que vêm de **wordfreq 3.1.1** (Robyn Speer,
dados CC BY-SA 4.0) e **Universal Dependencies** (German-GSD, French-GSD, CC BY-SA 4.0) para os lemas.
Usados só por `npm run lexico` e pelos testes; não entram no pacote do jogo. Outro idioma: mesmo recorte do pacote do legado.

`regua-base.json`: nós anteriores à régua (só relatório) e exceções com motivo. `regua/<idioma>.json`: nomes próprios, referência e semFrequencia de cada idioma (zonas, 07/12/2026). Leitura dos dois juntos: `regua.mjs`.

`lemas-de.txt`, `lemas-fr.txt`: os 3000 lemas mais comuns em ordem, com a classe (N V A D F P X), dos mesmos pacotes.
A lista alemã grafa ß como ss (`heissen`, `gross`); a busca de posto aceita as duas grafias.

`regua/<idioma>.json › referencia`: ordem de grandeza por nível, só para comparar com o que o jogo já mostra.
Alemão: listas de palavras do Goethe-Institut (A1 cerca de 650 entradas, metade delas ativa; A2 cerca de 1300 unidades).
Francês: Milton e Alexiou (2009), teste X-Lex sobre os 5000 lemas mais comuns (A1 1160, A2 1650, B1 2422).
São medidas diferentes e nenhuma é meta do jogo nem certificado.

`src/content/nivelamento.ts` (no pacote do jogo): 24 palavras por faixa de 1000 lemas (até 5000) e palavras inventadas,
sorteadas uma vez dos mesmos pacotes e revisadas à mão. A tela do teste mostra o crédito do wordfreq (CC BY-SA 4.0).

`freq-ja.txt`, `lemas-ja.txt` (07/12, Kyoto): mesmo recorte do pacote `ja.json` do legado (wordfreq 3.1.1 + UD Japanese-GSD, CC BY-SA 4.0),
gerados por `node scripts/freq-do-legado.mjs <pack.json>` (o script reproduz de/fr byte a byte). Japonês é contado por
`Intl.Segmenter` (`src/core/segmentar.ts`), não por espaço. Referência ja: JLPT, listas não oficiais.

`arz` (árabe egípcio falado): não há pacote arz no legado idiomas. O wordfreq oferece ar (árabe padrão),
não uma lista representativa do dialeto egípcio. A exceção em `regua/<idioma>.json › semFrequencia`
suspende apenas a raridade sem glosa; comprimento, palavras novas, reencontros e produção própria continuam cobrados.
`freq-zh.txt`, `lemas-zh.txt` (07/12, Xi'an): mesmo recorte do pacote `zh.json` do legado (wordfreq 3.1.1 + UD Chinese-GSD, CC BY-SA 4.0),
gerados por `node scripts/freq-do-legado.mjs <pack.json>`. Mandarim é contado por `Intl.Segmenter('zh', ...)`
(`src/core/segmentar.ts`), não por espaço. Referência zh: HSK 3.0 (2025, CLEC — HSK 1 = 300 palavras, HSK 2 = 500).
Procedência conferida (revisão #297 em `mission/261`, trazida pela #318): `zh.json` do legado (sha256 `2554a5a6…c22d16`)
→ `node scripts/freq-do-legado.mjs zh.json` → 6053 formas e 3000 lemas, idênticos byte a byte aos commitados.
Como `Intl.Segmenter('zh')` junta pares comuns (`我在`, `都可以`) que a lista separa, a régua aceita composto de 2–4 hanzi
quando cada pedaço está entre os 800 mais comuns (`compostoComumZh` em `src/core/lexico.ts`).
