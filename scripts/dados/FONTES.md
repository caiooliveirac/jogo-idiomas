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

`freq-arz.txt` (07/12, Cairo; escolha do Caio: "lista mista + núcleo egípcio"): 20 000 formas mais comuns da lista de
**árabe dialetal** do CAMeL Lab (*CAMeL Arabic Frequency Lists*, release v1.0, `DA_freq_lists.tsv.zip`, sha256 `7684ad36…ff7e0e5`,
**CC BY-SA 4.0**; citar Inoue et al. 2021, *The Interplay of Variant, Size, and Task Type in Arabic Pre-trained Language Models*,
WANLP). Gerada por `node scripts/freq-camel.mjs DA_freq_lists.tsv`: só formas em escrita árabe, posto refeito depois do filtro.
Limites: são dialetos **misturados** (5,8 bi de palavras, puxa para o Golfo), a lista vem normalizada (sem tashkil; أ إ آ → ا,
ى → ي, ة → ه) e conta **formas**, não lemas. A busca (`postoDe`) normaliza igual e tira clíticos comuns (و ف ب ل ك ح ال …، ـك ـي ـش …)
antes de comparar. Mesmo assim `إزيك` fica fora das 20 mil e `كويس`/`تمام` passam de 2900; por isso:
`regua/arz.json › nucleoDoCurriculo` faz as formas que o currículo do Cairo ensina contarem como comuns, e
`raridadeInformativa` deixa a regra `rara-sem-glosa` só no relatório (cobertura e raras), sem bloquear, até a calibragem.
Comprimento, palavras novas, reencontros e produção própria continuam cobrados. Antes de 07/12 o arz não tinha lista (wordfreq só tem ar padrão).
`freq-zh.txt`, `lemas-zh.txt` (07/12, Xi'an): mesmo recorte do pacote `zh.json` do legado (wordfreq 3.1.1 + UD Chinese-GSD, CC BY-SA 4.0),
gerados por `node scripts/freq-do-legado.mjs <pack.json>`. Mandarim é contado por `Intl.Segmenter('zh', ...)`
(`src/core/segmentar.ts`), não por espaço. Referência zh: HSK 3.0 (2025, CLEC — HSK 1 = 300 palavras, HSK 2 = 500).
Procedência conferida (revisão #297 em `mission/261`, trazida pela #318): `zh.json` do legado (sha256 `2554a5a6…c22d16`)
→ `node scripts/freq-do-legado.mjs zh.json` → 6053 formas e 3000 lemas, idênticos byte a byte aos commitados.
Como `Intl.Segmenter('zh')` junta pares comuns (`我在`, `都可以`) que a lista separa, a régua aceita composto de 2–4 hanzi
quando cada pedaço está entre os 800 mais comuns (`compostoComumZh` em `src/core/lexico.ts`).

`freq-en.txt`, `lemas-en.txt` (07/12, Dublin, #680): gerados reprodutivelmente por `node scripts/freq-en-das-listas.mjs`
a partir das listas-alvo versionadas `src/content/lista-alvo/en-a1.json` e `src/content/lista-alvo/en-a2.json`
(que carregam postos reais do **wordfreq 3.1.1**, CC BY-SA 4.0, e formas de **Universal Dependencies English-EWT**,
CC BY-SA 4.0), complementados no próprio script com uma tabela auditável de palavras funcionais (`the`, `of`, `a/an`,
`they`, `will`, `would`, `could`…), fragmentos de contração segmentados por `palavras()` (`don`, `isn`, `re`, `ve`, `ll`…)
e vocabulário cotidiano A1–B1 / variantes ortográficas UK/IE ausentes do esqueleto bilíngue original.
`regua/en.json`: nomes próprios de Dublin (marcos, rios, bairros, transporte DART/Luas e personagens) e ordens de
grandeza de referência A1/A2/B1 (listas-alvo A1/A2 do jogo + EVP / Oxford 3000, só referência, nunca certificado).
