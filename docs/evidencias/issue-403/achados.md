# Revisão adversarial #403 (t2 da missão #389) — achados

Alvo: diff da t1 (#398 / PR #401), 10º morador de Kyoto **Daiki** (Lição 6 Irodori A1).
Método: auditoria por código + sonda empírica do `sayFree` (sem navegador, sem imagem).

## Corrigidos (com teste de regressão dedicado)

### D1 — `sayFree`: falas certas caíam no erro com reply contraditório (gravidade alta)
Causa raiz: `matchChoice` (`src/core/game.ts`) filtra partículas は/を/に/で (`PARTICULAS_JA`) e
pontuação; o erro `choices[0]` fica com os mesmos tokens que a escolha certa → empate resolvido
pelo primeiro índice (o erro). O `sayFree` só escapa do fuzzy por igualdade exata (`answerKey`)
com `producoes`; variantes naturais ausentes de `producoes` caíam no fuzzy.

- `daiki_menu`: `魚にします、おねがいします。` / `さかなにします、おねがいします` / `にくにします、おねがいします`
  → caíam em `魚をします。` e o Daiki "corrigia" 「を」→「に」 para quem **já usou に certo**.
- `daiki_tennai`: `店内で。` e `店内で、ふたつ。` → caíam em `いち、店内で。` e o reply dizia
  「ひとつ」ですね para quem disse **ふたつ** ou só o lugar (contradição de quantidade/lugar).
- `daiki_sara`: `おさらください` / `おはしをください` / `おちゃ、ください` / `おちゃください` /
  `おさらとおちゃをください` / `おさらとおちゃ、ください` / `おはしください` → caíam em `おさらがください。`;
  o reply falava de **prato** para quem pediu chá/hashi e "corrigia" が para quem usou を certo.

Correção: enriquecer `producoes` da escolha certa nos 3 nós (conteúdo, **sem tocar no motor compartilhado**,
seguindo o padrão da revisão #362). `daiki_tennai` ganhou a matriz completa lugar×quantidade×pedido
(kanji e hiragana) + lugar-só + quantidade-só. Regressão: `kyoto-licao-06.test.ts`, describe
"roteamento do sayFree" — toda string de `producoes` avança o nó certo nos 3 níveis; os 3 erros
intencionais continuam caindo no erro; info continua info; as 27 variantes antes falhas agora avançam;
o reply do erro não aparece para fala certa.

### D2 — `sayFree`: falas naturais não reconhecidas (NULL → "wie bitte" + nodeMistakes++) (gravidade média)
14 variantes em `daiki_tennai` (ex.: `てんないで、ひとつ。`, `店内で、みっつください。`,
`もちかえりで、ひとつください`, `ふたつください`, `みっつください`, `持ち帰りで、みっつ。`) e
`おはし、おねがいします` em `daiki_sara` não casavam. Mesma correção de D1 (entraram em `producoes`).

### D3 — matriz do currículo desatualizada após a correção (gravidade baixa, mecânico)
As novas `producoes` mudam a cobertura (`pedida`/`dita`) de `ja.can.pedir-comida` e `ja.lex.おねがいします`.
`npm run curriculo` regenerou `docs/curriculo/matriz.md` (diff de 2 linhas, só L6; `jogadorDiz` segue "ouve e diz").

## Auditados e confirmados LIMPOS (sem defeito)

- **Escopo**: `git diff --stat origin/main...HEAD` = exatamente os 8 arquivos da t1. `kyoto.ts`,
  `kyoto-mapa.ts`, `curriculo/ja.ts`, lições 02/04/05/07/15/16 e `docs/vault-patch.md` intocados.
  Os 9 moradores antigos inalterados. `medir(kyotoMapa, kyoto).npcs === 10` (teste `toBe(10)` + metas 10/10).
- **Japonês/romaji**: gramática, partículas (を/に/は/が/で), kanji (魚・肉・好き・店内・持ち帰り) corretos.
  Romaji `«…»` do A1 confere linha a linha com o `de` (18 falas/respostas verificadas); A2/B1 sem `«»`.
- **Reply neutro**: as escolhas certas não nomeiam prato/quantidade/lugar/item (teste existente + novo).
- **Currículo**: `conferirNorte(kyoto, CURRICULOS.ja) === []`; `jogadorDiz === true` para
  `pedir-em-lanchonete`, `escolher-prato`, `ni-shimasu` (e demais itens com forma); `curriculo --checar` 0.
- **Régua**: `npm run lexico` 0 ("Nós novos: dentro da régua"). A exceção `daiki_tennai · rara-sem-glosa`
  mascara **exatamente** `店内, 持ち帰り` nos 3 níveis (formas oficiais de `ja.can.pedir-em-lanchonete`);
  justificada — o lexicon exigiria item `ja.lex.*` em `ja.ts`, que não pode ser tocado.
- **Consequências**: grava `daiki:l06`; lê `fumiko:l05`, `kenji:konbini`, `haruto:oi` (linhas `if:` somem sem a flag).
  `effect: 'fechar'` (nunca `fim`); `rewardOnce: 'daiki:l06:premio'` (prêmio não repete — testado).
- **Elenco 3D**: papel `daiki` = `fig_estudante` (adulto, 1,72 m, `ereto`), inédito entre os 9 antigos;
  `elenco.test.ts` 33/33 (altura ±3%, cabeça ≥95,5% em ocioso, clipes transferidos com rosto/pernas/pé no chão).
  Nenhum `.glb` novo, nenhuma API paga.
- **Posicionamento**: `at (4,10)` em chão caminhável (`isBlocked === false`), >4 m dos 9 moradores, de
  `anchors.start`, do `chayaInterior.portal.at` e das 8 coordenadas pendentes — conferidas **independentemente**
  contra `origin/mission/254..258`: kosei(-7,-2.5), ren(20,4), aoi(-6.5,-5.5), sora(11.5,-4.5), sota(-21,-3.5),
  naoko(18,-4), sato258(6,-3.5), yuki258(-6,-3.5). Todas batem com o mapa do teste.

## Observações / riscos (não corrigidos — fora do escopo desta parte)

- **O1 — silhueta `fig_estudante` colide com `ren` da branch pendente `mission/254`** (lição 10). Hoje é
  inédita em Kyoto (aceite só proíbe repetir os 9 antigos; a cidade já duplica `fig_trabalhador` e `fig_turista`).
  Quando a #254 entrar, dois moradores compartilharão o corpo. Não é defeito desta entrega; fica o alerta
  para o lote da lição 10 escolher outro corpo ou aceitar a duplicata (como já ocorre na cidade).
- **O2 — ninguém reage a `daiki:l06`** (`consequencias` mostra só o escritor). Gancho para próximo lote
  (Tanaka/Fumiko). Mexer nisso agora tocaria arquivos de outros moradores → viola "sem mexer no que já existe".
- **O3 — exceção da régua é por nó inteiro**: uma palavra rara acrescentada depois em `daiki_tennai` passaria
  sem aviso. Limitação inerente ao mecanismo (`Excecao = cidade/no/regra`); hoje mascara só as 2 formas oficiais.
- **O4 — sem conversa livre** (`src/content/conversa/kyoto.ts`) para o Daiki: eixo `kyoto-conversa-6`, outra missão.
- **O5 — ficha/handoff no vault**: este container não tem acesso ao GitHub nem ao vault. Texto no RESUMO/PR.
- **O6 — motor `matchChoice`**: o empate que favorece `choices[0]` (erro) é propriedade global compartilhada
  por todas as cidades. A correção foi no conteúdo (padrão #362), não no motor, para não regressar outras cidades.
