# Roteiro A1 → A2 → B1 · "Ano de estrada: de Freiburg a Strasbourg"

> Fonte dos dados: `src/content/data/roteiro-a1-b1.json` (esquema e validador em `src/core/roteiro.ts`).
> Este documento explica o roteiro e reúne as decisões para o Caio. Se divergir do JSON, vale o JSON: o `npm run check` o confere contra o mundo e o currículo.

## A ideia em uma frase

Um ano de Wanderbuch na fronteira do Reno. Cada mestre empresta uma frase ao caderno do herói, e cada carimbo prova uma frase que ele disse **sem ajuda**. O nível só sugere quanto apoio dar; nenhuma porta se fecha.

- **Freiburg (A1 → A2):** aprender a pedir, a perguntar e depois a contar.
- **Strasbourg (B1):** do outro lado da ponte, o alemão passa a ser o que liga as pessoas. É a vez de mediar, narrar o ano e aconselhar um amigo.

## Regras que o validador impõe (`validarRoteiro`, roda no `npm run check`)

| Regra | O que reprova | Código |
|---|---|---|
| Nenhuma trava de nível | `bloqueadoPorNivel` diferente de `false`, chaves como `nivelMinimo`/`exigeNivel`, quest com `bloqueadaPorNivel: true` | `trava-cefr` |
| Escuta exige áudio de verdade | modalidade de escuta sem `.mp3` presente em `public/voz/` | `escuta-sem-mp3` |
| Escuta tem resposta observável | `escuta-identificar` sem `resposta` (pergunta, ≥ 3 opções distintas, a certa entre elas) ou contada como exposição. Ouvir sem responder não identifica nada | `escuta-sem-resposta` |
| Digitar não é falar | skill `fala` declarada sobre `escrita-curta`, ou `fala` fora de `fala-livre` | `digitar-nao-e-fala` |
| Ajuda não é domínio | `contaComo: demonstrado` numa escolha de diálogo (tocar numa opção é exposição) | `ajuda-como-dominio` |
| Recompensa só por evidência | carimbo, item ou XP entregue por qualquer via (`set`, `consequences.setFlags`, `reward`, `consequences.reward`, `collect`, `done` de capítulo) sem `if` numa flag de evidência pura; nó da semana sem `rewardOnly`; virada que nasce por clique, `consequences` ou capítulo; desafio da virada com glosa liberada ou sem `exigeProducao` | `recompensa-sem-evidencia` / `ajuda-como-dominio` |
| Repetição espaçada | a partir da semana 2, nenhuma palavra que volta; palavra que "volta" sem ter sido apresentada antes; reencontro sem flag `rev:` ou sem intenção | `repeticao` |
| Variedade | semana com uma habilidade só | `modalidade-unica` |
| Régua do léxico | nó de semana jogável com achado da régua do `npm run lexico` (fala longa, rara sem glosa, novas demais, sem reencontro, sem fala própria) medido em modo estrito, ou isento dela por `antigos`/`excecoes` em `scripts/dados/regua-base.json` | `regua` |
| Referências reais | morador, cidade, nó, item, fio, quest ou item do currículo inexistente; cidade de outro idioma sem `ponte`; semana B1 sem `lacunaCurriculo` enquanto o currículo de alemão não tiver B1 | `referencia` / `esquema` |

Semanas `jogavel` passam por uma checagem extra (`validarJogavel`):
- etapas iguais às do fio;
- nós do ritual e do reencontro presentes em A1, A2 e B1;
- virada `semGlosa` nos três níveis;
- carimbo concedido só em escolha condicionada à flag demonstrada.
- **Flag pura:** só nasce por `setIfDemonstrated`. Se outra fonte também a dá, ela deixa de servir de porta: `set` sem o filtro, `consequences.setFlags` (o motor não filtra ali) ou `done`/`doneFlag`/`setFlags` fora do diálogo.
- **Todos os nós da semana são `rewardOnly`:** convite, empréstimos, virada, carimbo, ritual, reencontros e o fecho de `next`. Sem isso, o motor dá +3 XP por escolha limpa, ou seja, XP por clique guiado.
- **Os mesmos nós passam na régua do léxico sem isenção (#1112):** o `npm run lexico` só mede nós fora de `antigos` e pula exceções, então um nó do arco posto ali sairia da régua em silêncio. O `validar-entrega` (no `npm run check`) injeta a régua (`reguaDoRoteiro`, em `src/core/lexico.ts`) e reprova o achado ou a isenção. O jogo não carrega o léxico: a régua chega pelo contexto do validador.

## Mapa por nível e por semana

**Legenda das modalidades:**
- ▶ escuta com mp3 real, conta como exposição;
- ✎ escrita curta: frase própria, conta como demonstrado;
- 🗣 fala livre: microfone, conta como demonstrado;
- 👁 leitura (placa ou identificar): exposição;
- ☐ escolha de diálogo: exposição, nunca domínio.

### Arco 1 · A1 · "Primeiras marcas" (Freiburg)

| Sem. | Título | Blocos e estruturas | Modalidades | Moradores · cenários | Ritual | Reencontro (`rev:`) | Marca / virada |
|---|---|---|---|---|---|---|---|
| **S01** ✅ jogável | Palavras emprestadas | *leihen, höflich, das Brötchen, die Brezel, die Bäckerei, die Werkstatt* · **Wie heißt das?** · **Können Sie mir helfen?** (Sie × du) · *Wissen Sie, wo …?* (reconhecer) | ☐ convite · ☐ empréstimo · ✎ virada · ☐ ritual | Opa, Frau Hug, Frau Sommer, Seidel · oficina do Opa, Bäckerei, oficina Sommer, Weinstube | *Ein Schild, ein Wort* (2 min, Opa) | `rev:brezel`: Seidel (à noite, outra intenção) e Opa (no ritual) | 🏷 Stempel · Werkstatt Schreiner / ⤴ `opa_probe` sem glosa |
| S02 | Markt und Zahlen | *das Obst, das Gemüse, frisch, kosten, der Euro* · *Was kostet …? Ich möchte …* · números até 20 | ▶ `yilmaz-7qsvv6` · 🗣 · ☐ | Yılmaz, Frau Hug, Meier · Münstermarkt | *Preço do dia* | `rev:preis` (Yılmaz) · voltam *das Brötchen, höflich* | 🏷 Münstermarkt |
| S03 | Wege am Bächle | *der Bahnhof, die Apotheke, hinter, neben, links, rechts* · *Wo ist …? hinter dem / neben der* | ▶ `passant-1c78hmr` · 👁 placa · 🗣 | passante, Hoffmann, Mia · Bächle, Martinstor | *Um caminho por dia* | `rev:nebenan` (Hoffmann) · voltam *die Bäckerei, leihen* | — |
| S04 | Werkstatt-Woche | *arbeiten, die Uhr, anfangen, aufhören, der Meister* · verbo separável no fim | 👁 placa · ✎ · 🗣 | Frau Sommer, Opa, Lukas · oficinas | *Ein Schild, ein Wort* | `rev:nagel` (Sommer) · voltam *die Werkstatt, frisch, neben* | 🏷 Werkstatt Sommer / ⤴ `sommer_alltag` |

### Arco 2 · A2 · "Rio acima" (Freiburg)

| Sem. | Título | Blocos e estruturas | Modalidades | Moradores · cenários | Ritual | Reencontro | Marca / virada |
|---|---|---|---|---|---|---|---|
| S05 | Was ist passiert? | *gestern, passiert, der Fluss, nass, das Wasser* · Perfekt com *haben/sein* | ▶ `passant-19j0422` · 🗣 · ✎ | passante, Seidel, Nico · Dreisam, Weinstube | *Diário de bordo* | `rev:wind` (Nico) · voltam *der Bahnhof, die Werkstatt* | 🏷 Weinstube Seidel |
| S06 | Weil und deshalb | *weil, deshalb, trotzdem, die Meinung, lieber* · verbo no fim com *weil* | 👁 · ✎ · 🗣 | Lenz, Vogt, Frau Sommer · Rathausplatz | *Por quê? em uma frase* | `rev:nagel` (Lenz, outra intenção) · voltam *höflich, frisch* | — |
| S07 | Fragen für andere | *die Fahrkarte, der Zug, umsteigen, die Grenze, die Brücke* · pergunta indireta (*ob, wann*) · mediação para o Haruto | 👁 placa · 🗣 · ✎ | Haruto, Hoffmann, Joris · Hauptbahnhof | *Pergunta de outro* | `rev:zug` (Joris) · voltam *der Bahnhof, leihen* | — |
| S08 | Abschied von Freiburg | *der Abschied, versprechen, zurückkommen, das Handwerk* · *Ich habe gelernt, dass …* | ▶ `yilmaz-za7y3t` · ✎ · 🗣 | Opa, Joris, Frau Hug, Yılmaz | *Ein Schild, ein Wort* (de despedida) | `rev:brezel` (Frau Hug, na despedida) · voltam *die Werkstatt, die Brücke, trotzdem* | 🏷 Abschied / ⤴ `opa_gelernt` |

### Arco 3 · B1 · "Além do Reno" (Strasbourg, ponte em alemão)

Strasbourg fala francês. O alemão continua vivo na boca do Joris (Wandergeselle) e dos vizinhos da fronteira, e cada semana declara a sua `ponte`. O currículo de alemão ainda **não tem itens B1**. Essas semanas reaproveitam itens A2 em tarefas de B1 (mediar, narrar, aconselhar) e o dizem com honestidade em `lacunaCurriculo`.

| Sem. | Título | Estruturas | Modalidades | Moradores | Ritual | Reencontro | Marca / virada |
|---|---|---|---|---|---|---|---|
| S09 | Über die Brücke | *Als ich … ankam, … · Früher …, heute …* | 🗣 · 👁 placa · ✎ | Joris, Bastien | *Palavra de fronteira* | `rev:zug` (Bastien) · voltam *die Brücke, der Zug, die Grenze* | — |
| S10 | Was man hier sagt | relativa *Das ist ein Wort, das …* · discurso indireto | 👁 · 🗣 · ✎ | Marguerite, Joris, Roux | *Uma palavra explicada* | `rev:geschichte` (Marguerite) · voltam *höflich, die Meinung* | — |
| S11 | Ein Rat unter Freunden | *Du solltest … / An deiner Stelle würde ich …* | 🗣 · ✎ · 👁 | Théo, Lucie, Joris | *Conselho do dia* | `rev:wahrheit` (Lucie) · voltam *trotzdem, weil, versprechen* | — |
| S12 | Das Wanderbuch erzählt | *Zuerst …, dann …, am Ende … · Der Mensch, der mir … geliehen hat* | 🗣 · ✎ · 👁 | Henri, Joris, Marguerite | *Um carimbo, uma frase* | `rev:brezel` (Joris; a primeira palavra volta no fim) · voltam *leihen, die Werkstatt, das Brötchen* | 🏷 Gravura · Atelier Henri / ⤴ `henri_wanderbuch` |

**Repetição espaçada.** Ela acontece por reencontro, não por lista. As palavras de S01 (*Brezel, leihen, Werkstatt, Brötchen, höflich*) voltam em S02, S03, S04, S06, S07, S08 e S12, cada vez com outro morador e outra intenção. A revisão espaçada do jogo (`vocab.ts`) segue funcionando: a sugestão do roteiro prioriza "N palavras voltam hoje" quando há palavras vencidas.

**Escuta honesta.** Só 4 semanas têm ▶, porque só existem 6 mp3 reais e cada ▶ aponta para um deles. Escuta sem áudio gravado reprova no `check`.

## Primeiro arco jogável (S01 · "Palavras emprestadas")

1. **Convite.** Ao terminar o MVP (Opa feito e Wanderbuch na mão), o Opa vê o caderno: *"Ein Stempel ist schön. Ein Wort ist besser."* Ele manda o herói pedir uma frase emprestada a três mestres.
2. **Empréstimos.** São capítulos `antes`, que só abrem depois do capítulo original de cada morador, sem tocar em nada do MVP:
   - Frau Hug empresta *Wie heißt das?*;
   - Frau Sommer, *Können Sie mir helfen?* (com Sie × du);
   - Seidel, *Wissen Sie, wo …?*. É à noite, com outra intenção, e a *Brezel* volta (`rev:brezel`).
3. **Virada sem glosa** (`opa_probe`). O Opa vira visitante e o herói tem que devolver a frase, sem tradução na tela:
   - A1: *Wie heißt das?*
   - A2: *Wissen Sie, wo die Bäckerei ist?*
   - B1: mediar a pergunta de um visitante, *Wissen Sie, wie das heißt und wo man es kaufen kann?*

   A flag `wb:fr:zurueck` só nasce por `setIfDemonstrated`, isto é, com a frase do jogador na primeira tentativa do dia.
   - **Se errar:** o Opa reformula, a cena continua e nada se fecha. Dá para sair e voltar outro dia.
   - **Se só tocar na lacuna:** marca a tentativa (`wb:fr:probe`), mas não dá carimbo.
4. **Carimbo.** *Stempel · Werkstatt Schreiner* é o item novo `wanderbuch-stempel-opa`, concedido só com `if: ['wb:fr:zurueck']`.
   - **XP medido no motor** (teste `XP: o caminho guiado…`), em A1, A2 e B1:
     - caminho guiado (clicar nas frases e na lacuna): **0 XP**;
     - caminho autônomo (digitar a pergunta sem glosa): **+20 XP**, só do carimbo.
5. **Ritual de 2 minutos** (*Ein Schild, ein Wort*). Esta é a razão para voltar amanhã: o Opa mostra uma placa de madeira da Altstadt e pede o nome. A *Brezel* reaparece.

O fio do Caderno chama-se `palavras-emprestadas`. A quest `freiburg-roteiro-arco1` tem 4 desafios `v:1`, cada um com sua modalidade honesta, `nivelSugerido: A1` e `bloqueadaPorNivel: false`. Os testes de ponta a ponta (`src/core/roteiro.test.ts`) jogam o arco em A1, A2 e B1 com `newGame`.

## Adaptação sem trava

A aba **Meu progresso → Percurso** mostra:
- o roteiro, com a semana atual, os passos, os carimbos e as viradas;
- uma **sugestão** de apoio;
- botões "onde praticar", que levam o herói ao morador.

O layout é compacto para caber numa tela de 390×844:
- cabeçalho (*Wanderbuch*, semanas jogáveis, carimbos, viradas);
- cartão da semana atual;
- as 4 semanas do arco atual, cada uma numa linha que abre com toque;
- os outros dois arcos recolhidos numa linha cada;
- **Lições do currículo (livres)**, recolhidas numa linha que mostra quantas estão firmes e a próxima.

Nada disso tranca: tudo abre com um toque.

**Em Strasbourg o Wanderbuch continua.** O Percurso de uma cidade usa `roteiroDaCidade`, ou seja, o roteiro que passa por ela, e não o do idioma da cidade. As flags de cada semana vêm da cidade dela (`flagsPorCidadeDoRoteiro`, lidas do progresso salvo). Assim, o carimbo do Opa aparece em Strasbourg e as flags de uma cidade não contam pela outra.

**Nível de apoio sugerido** (`nivelPorEvidencia`). Conta **só o demonstrado**: a exposição nunca sobe nível.
- **A2:** demonstrado ≥ 4, ou ≥ 2 com uma virada feita.
- **B1:** demonstrado ≥ 8, com ≥ 3 de produção (fala + escrita) e uma virada.

A sugestão **nunca troca** o nível escolhido. Ela diz "o apoio A2 cabe; você joga em A1 e troca só se quiser".

**Foco da sugestão**, em ordem:
1. virada tentada ou prestes a acontecer;
2. a habilidade mais vista e menos dita (exposição − 2 × demonstrado > 0,5);
3. palavras que voltam hoje;
4. o ritual, quando a semana foi feita ou a próxima ainda está em preparação;
5. o convite da semana, começando por quem a abre.

## Decisões para o Caio (prontas para `01-pendentes.md`)

1. **Ordem das semanas 2–4: mercado antes de caminhos?**
   - Opções:
     - (a) manter mercado → caminhos → oficina;
     - (b) caminhos primeiro, porque orientar-se é a dor do primeiro dia.
   - Impacto: muda qual mp3 o jogador ouve primeiro e qual carimbo vem logo depois do Opa.
   - **Recomendação: (a)**. O preço reusa a padaria da Frau Hug e o `rev:preis` já existe.
2. **B1 em Strasbourg com alemão como ponte, ou B1 ainda em Freiburg?**
   - Opções:
     - (a) Strasbourg, com o Joris como fio alemão;
     - (b) ficar em Freiburg até o currículo B1 existir.
   - Impacto: (a) dá a viagem e a fronteira, mas exige falas em alemão de moradores franceses; (b) é mais simples e menos memorável.
   - **Recomendação: (a)**, com as semanas marcadas `lacunaCurriculo` até termos itens B1 (pede Netzwerk neu B1 no currículo).
3. **O carimbo deve exigir produção na primeira tentativa do dia?**
   - Opções:
     - (a) sim, como hoje (`firstTry` por dia);
     - (b) aceitar a segunda tentativa na mesma visita.
   - Impacto: (a) é mais honesto, mas pode frustrar quem erra uma vez; (b) carimba mais rápido, porém mistura reformulação com domínio.
   - **Recomendação: (a)**. O jogador volta amanhã e o ritual dá motivo para isso.
4. **Áudio das semanas 2–12.**
   - Opções:
     - (a) gravar só as falas-âncora de escuta (cerca de 8 clipes, custo único no ElevenLabs);
     - (b) manter a escuta só nas 4 semanas com mp3.
   - Impacto: sem (a), A2 e B1 quase não treinam escuta de verdade.
   - Hoje, as semanas S02, S03, S05 e S08 já têm uma pergunta depois do áudio, respondida sem o texto na tela (por exemplo, *o que há de especial hoje na banca?*).
   - **Recomendação: (a)**, quando as falas das semanas forem escritas e aprovadas.
5. **A sugestão de nível deve aparecer também fora do Caderno**, por exemplo como um toast após a virada?
   - Opções: (a) só no Percurso; (b) toast discreto.
   - **Recomendação: (a) por enquanto.** Primeiro ver no playtest se alguém sente falta.
6. **XP no arco: só o carimbo, ou também uma migalha por frase dita sozinho?**
   - Opções:
     - (a) só o carimbo (+20), como hoje; clique guiado rende 0;
     - (b) +3 por empréstimo dito sem glosa, além do carimbo.
   - Impacto: (a) é o mais honesto, mas a barra de XP fica parada nos três empréstimos; (b) dá ritmo, mas exige mais uma porta de evidência por nó.
   - **Recomendação: (a)**. A etapa do fio e o diálogo já dão o retorno; ver no playtest se a barra parada incomoda.
7. **Lições do currículo no Percurso: recolhidas ou abertas?**
   - Opções:
     - (a) recolhidas numa linha com a próxima lição, como hoje;
     - (b) abertas abaixo do roteiro.
   - Impacto: (a) deixa a aba em cerca de 1,2 tela (estimativa em `src/ui/trilha.test.ts`); (b) volta a cerca de 5 telas de rolagem.
   - **Recomendação: (a)**.

## Bloco curto para espelhar no vault

```
Roteiro A1→B1 (#1071): 12 semanas, Freiburg (A1–A2) → Strasbourg (B1, alemão como ponte).
Dados: src/content/data/roteiro-a1-b1.json · motor: src/core/roteiro.ts · validado no npm run check.
Jogável: S01 "Palavras emprestadas" (Opa → Hug/Sommer/Seidel → virada sem glosa opa_probe → carimbo → ritual).
Regras: sem trava CEFR · escuta só com mp3 e com resposta · digitar ≠ fala · ajuda ≠ domínio · carimbo/item/XP só por evidência (rewardOnly; consequences e done não valem).
UI: Meu progresso → Percurso (semana atual, arco atual, lições recolhidas; segue em Strasbourg). Doc: docs/roteiro-aprendizado.md.
```

## Seção pronta para colar no vault (`codigo/roteiro.md`)

```markdown
# Roteiro A1→B1 (ano de estrada)

- **O quê:** 3 arcos × 4 semanas. A1 "Primeiras marcas" e A2 "Rio acima" em Freiburg; B1 "Além do Reno" em Strasbourg, com o alemão como ponte.
- **Onde:** `src/content/data/roteiro-a1-b1.json` (dados), `src/core/roteiro.ts` (validador, avaliação, sugestão), `src/ui/trilha.ts` (`renderRoteiroHtml`), `scripts/validar-entrega.mjs` (gate).
- **Contrato:** nada tranca por nível. Escuta só com mp3 real e pergunta depois do áudio. Escrever não conta como fala. Escolha de diálogo é exposição. Carimbo, item e virada só por `setIfDemonstrated`; nós da semana `rewardOnly`.
- **Semana nova jogável:** trocar `estado` para `jogavel` e preencher `fio`, `etapas` e `quest`. O `npm run check` exige ritual e reencontro nos 3 níveis e virada sem glosa.
- **Pendências:** decisões 1–7 em `docs/roteiro-aprendizado.md`; currículo B1 de alemão; áudio das semanas 2–12.
```
