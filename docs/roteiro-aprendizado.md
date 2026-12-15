# Roteiro de Aprendizado A1 → A2 → B1 — Proposta C: “Três papéis, uma palavra”

Torneio da issue #1068 (esta é a Proposta C, issue #1073). Documento completo do roteiro;
o resumo no fim é o bloco pronto para colar no vault. Contratos aplicados:
[`docs/constituicao.md`](constituicao.md), [`docs/pedagogia.md`](pedagogia.md) (Princípio #3),
[`docs/contratos/narrativa-estado.md`](contratos/narrativa-estado.md) e
[`docs/contratos/agenda-recompensas.md`](contratos/agenda-recompensas.md). Não toca
`docs/pedagogia.md` nem `docs/vault-patch.md` (teto de `npm run peso`).

## 1. A ideia em uma frase

**A repetição espaçada vira inversão de papel.** Cada conjunto de palavras e estruturas
percorre três papéis sociais ao longo das semanas: o jogador primeiro **pede e entende**
como *Hóspede*, depois **faz junto** como *Colega* e por fim **ensina a quem acaba de
chegar** como *Anfitrião*. A mesma palavra volta em outra boca, com outra intenção
(`rev:` de `src/core/rev.ts`), e só rende carimbo no **Wanderbuch** — o caderno de
viagem histórico dos aprendizes em ano de estrada — quando sai do jogador sem ajuda.

Por que isso e não uma lista de capítulos? Porque o teste criativo do projeto —
*“uma pessoa fluente ainda teria vontade de jogar?”* — pede uma fantasia de papel, não
um sumário. Ensinar é a recuperação ativa mais forte que existe (explicar obriga a
recuperar, escolher palavras e reformular), e é também a virada narrativa mais
satisfatória de um RPG de cidade: o estrangeiro de ontem é o rosto conhecido de hoje.
O currículo (Netzwerk neu/Goethe, `src/content/curriculo/de.ts`) continua sendo o norte
invisível de cada cena (`curriculo: [ids]`); o Wanderbuch é a camada que o jogador vê.

Três consequências de desenho:

1. **O carimbo é social, não escolar.** Quem carimba é um morador (a Hanna abre o
   Wanderbuch; o Jonas “carimba” ao aprender com você). O progresso aparece como
   pertencimento à praça, não como nota — e continua valendo a regra de ouro:
   recompensa só por evidência (`demonstrado` sem ajuda; ajuda/clique = `exposicao`).
2. **A dificuldade é o papel, não um cadeado.** CEFR ajusta suporte e complexidade das
   falas (mesmos nós em A1/A2/B1) e o motor sugere um nível de suporte a partir da
   evidência real — sem nunca trancar semana, arco ou cidade (`bloqueadaPorNivel: false`
   é validado por máquina, não por promessa).
3. **A fronteira do Reno é pedagógica.** Freiburg (alemão) e Estrasburgo (francês) não
   são dois cursos colados: a carta do Joris, o trem e a mediação entre amigos das duas
   margens fazem o jogador *reusar em francês os papéis que aprendeu em alemão* —
   transferência entre línguas como mecânica, coerente com a premissa do ano de estrada.

## 2. Arquitetura pedagógica

- **Unidade = semana jogável** (calendário da cidade, `src/core/relogio.ts`), com um
  **ritual curto** repetível (a volta da manhã, o turno na oficina…), 2–3 **etapas**
  com modalidade honesta declarada e, nas semanas de fechamento de papel, uma
  **virada**: cena `semGlosa: true` de produção autônoma em que errar só faz o morador
  reformular — nunca trava, nunca pune.
- **Intercalação de modalidades** por desenho: leitura de pista → escolha guiada →
  cloze → produção (fala/escrita distinguidas sempre; digitação nunca credita fala).
- **Escuta honesta:** hoje existem apenas 6 `.mp3` reais (todos de Freiburg). Nenhuma
  etapa shipped declara `escuta-identificar`; onde a escuta é o gesto natural, a etapa
  roda em leitura e carrega `escutaPlanejada: true` no JSON — o validador reprova
  qualquer `escuta-identificar` sem clipe em disco, inclusive “planejado”.
- **Repetição espaçada embutida:** além do `rev:` (2 palavras/dia reencontradas na fala
  de moradores), cada palavra-alvo tem trajetória Hóspede → Colega → Anfitrião: ouve/lê
  pedindo, usa fazendo, recupera ensinando. É o ciclo apresentação → prática controlada
  → produção livre disfarçado de vida na praça.
- **Suporte adaptativo sem trava:** `recomendarSuporte` (`src/core/roteiro.ts`) lê o
  `ProfileByLang` real: só `demonstrado` (sem ajuda, 1ª tentativa) sobe o suporte
  sugerido A1→A2→B1; `exposicao` sozinha mantém o apoio. A sugestão aponta a habilidade
  com menos demonstração, o ritual da semana e se a virada já está pronta para tentar.

## 3. Mapa por nível e por semana

Dados completos (vocabulário, estruturas, modalidades, `rev:`, currículo, flags) em
[`src/content/data/roteiro-a1-b1.json`](../src/content/data/roteiro-a1-b1.json),
validados por `validarRoteiro` no gate de entrega. Resumo:

### Arco A1 — “Chegar e ser reconhecido” (Freiburg)

| Semana | Papel | Ritual | Virada / gesto central |
|---|---|---|---|
| 1 · A volta da manhã | Hóspede | Cumprimentar, pedir e agradecer na feira, todo dia com alguém | **Ensinar as cores ao Jonas sem glosa** (jogável já) |
| 2 · Freguês do balcão | Hóspede | Pedir o café variando uma palavra por dia | Conferir o troco em voz alta |
| 3 · Quem pergunta, chega | Colega | Uma entrega por dia seguindo só a indicação do morador | Indicar o caminho a um recém-chegado |
| 4 · Lugar à mesa | Colega | Fechar o dia contando o que fez em 2 frases | Escrever o bilhete de agradecimento |

### Arco A2 — “Ficar, trabalhar e pertencer” (Freiburg → ponte)

| Semana | Papel | Ritual | Virada / gesto central |
|---|---|---|---|
| 5 · Mãos na oficina | Colega | Abrir o turno perguntando a ordem do trabalho | Contar no Perfekt o que consertou |
| 6 · O boato da praça | Colega | Ouvir 2 versões do mesmo fato e anotar o que muda | Contar a versão conferida a quem espalhou o boato |
| 7 · A carta que atravessa o Reno | Anfitrião | Reler uma frase da carta por dia, para um ouvinte novo | Combinar dia, trem e encontro da travessia |
| 8 · A ponte das duas línguas | Hóspede (FR) | Cumprimentar em francês de manhã; conferir em alemão à noite | Traduzir oralmente, com as próprias palavras, o recado da carta ao Henri |

### Arco B1 — “Guiar quem chega depois de você” (as duas margens)

| Semana | Papel | Ritual | Virada / gesto central |
|---|---|---|---|
| 9 · Anfitrião da praça | Anfitrião | Mostrar um canto da cidade por dia a quem chegou | Contar a lenda do Bächle sem apoio |
| 10 · Resolver sem intérprete | Anfitrião | Um mal-entendido por dia resolvido reformulando | Reformular até ser entendido, sem glosa |
| 11 · Morador das duas margens | Anfitrião (FR) | Apresentar amigos das duas cidades, mediando | Escrever a página do Wanderbuch sobre as duas cidades |
| 12 · Passar o Wanderbuch adiante | Anfitrião | Ensinar por dia uma palavra que já foi difícil para você | A última página: contar o seu ano de estrada |

Momentos de virada estruturais da jornada: **(i)** primeira conversa sem ajuda
(semana 1, com o Jonas); **(ii)** primeira vez em que um morador pede a *sua* versão
(semana 6); **(iii)** a travessia da fronteira como mensageiro entre línguas
(semana 8); **(iv)** inversão completa — você vira o “morador que ajuda” das cenas
iniciais de outro viajante (semanas 9–12).

## 4. O primeiro arco jogável (entregue nesta proposta)

Pacote JSON aditivo [`src/content/data/freiburg-roteiro-arco1.json`](../src/content/data/freiburg-roteiro-arco1.json),
mesclado por `loadStoryletPack` em `src/content/freiburg.ts` (MVP intocado), nos 3 níveis:

1. **Abertura** (`roteiro_abertura`, Hanna, após a primeira compra): a Hanna abre o
   Wanderbuch do jogador (item `wanderbuch-freiburg` em `freiburg-itens.ts`) e propõe
   a volta da manhã. Fio `roteiro-wanderbuch` no Caderno (`freiburg-fios.ts`).
2. **Ritual** (`roteiro_ritual`, Hanna): pedir na feira; a maçã antiga volta com
   `rev:apfel` na boca da Hanna, com outra intenção (oferecer, não vender).
3. **Virada** (`roteiro_virada`, Jonas, `semGlosa: true`): quem ensina as cores dos
   barcos é o jogador. Produção própria na 1ª tentativa grava `roteiro:virada-prova`
   (`set` + `setIfDemonstrated`) e o primeiro carimbo (`roteiro:carimbo1`); clicar na
   resposta conclui a cena sem demonstrar; errar faz o Jonas reformular, sem travar.

Desafio versionado `freiburg-roteiro-morgenrunde` (leitura) em
`ChallengeDef`/`CHALLENGE_SCHEMA`, com quest em `QUESTS`, sem nenhuma escuta
declarada. A virada não ganha `ChallengeDef` de propósito: o contrato das cenas
`semGlosa` proíbe desafio ancorado nelas — a evidência dela vem da produção no
diálogo (`sayFree`/`setIfDemonstrated`). A abertura só aparece depois que a Hanna
fiel já deu sua pista de Estrasburgo, para não sequestrar `hanna_fiel`. Percurso ponta a ponta em A1/A2/B1 provado em
`src/core/roteiro.test.ts` via `newGame`/`sayFree`.

## 5. Motor e tela (entregues)

- [`src/core/roteiro.ts`](../src/core/roteiro.ts) (puro): `validarRoteiro` (schema +
  mundo + currículo + mp3 reais + regras inegociáveis, plugado em
  `scripts/validar-entrega.mjs`), `avaliarProgressoRoteiro` (carimbos só por flags
  reais) e `recomendarSuporte` (só `demonstrado` sobe o suporte; nunca bloqueia).
- **Meu progresso → Percurso** abre com o cartão vivo do Wanderbuch (semana atual,
  suporte sugerido sem trava, ritual, próximo passo na cidade, carimbos) e as 12
  semanas recolhíveis por arco; as lições do currículo continuam logo abaixo, livres.

## 6. Decisões criativas para o Caio (prontas para `01-pendentes.md`)

1. **Quem carimba o Wanderbuch?** Opções: (a) um morador por semana, em cena (usado);
   (b) carimbo automático ao completar as etapas; (c) só nas viradas.
   *Impacto:* (a) amarra progresso a gente, mas exige cena de carimbo por semana.
   **Recomendação: (a)** — é o que transforma “subir de nível” em “ser reconhecido”;
   a cena pode ser curta e reaproveitar o morador do ritual.
2. **O papel de Anfitrião ensina moradores existentes ou viajantes novos?** Opções:
   (a) moradores mirins/da praça (Jonas — usado no arco 1); (b) um viajante novo fixo
   que chega na semana 9; (c) rodízio de recém-chegados de outras cidades.
   *Impacto:* (b) cria um “espelho” do jogador do capítulo 1 — arco emocional forte,
   mas é um NPC novo (elenco é zona congelada; exige missão de cidade).
   **Recomendação: (a) agora, (b) como clímax do B1** quando houver missão de elenco.
3. **A semana 8 (ponte) exige francês do zero ou “alemão com sotaque”?** Opções:
   (a) francês A1 honesto em Estrasburgo (usado no mapa); (b) semana bilíngue em
   Freiburg preparando a ida, francês só na chegada.
   *Impacto:* (a) entrega a virada da fronteira mais cedo; (b) suaviza a curva.
   **Recomendação: (a)**, porque a carta do Joris já é o gancho narrativo pronto e o
   jogador reencontra em francês os papéis que domina em alemão (i+1 entre línguas).
4. **Ritual diário trava no relógio real ou no relógio do jogo?** Opções: (a) relógio
   do jogo (12×, só jogando — convenção atual); (b) uma vez por dia real.
   *Impacto:* (b) cria hábito diário, mas pune quem joga em maratona.
   **Recomendação: (a)** — agenda viva sem punir ausência é contrato do projeto.
5. **Escuta entra quando?** Opções: (a) gravar primeiro as falas das viradas
   (poucas, alto valor); (b) gravar rituais inteiros por semana; (c) manter leitura
   até haver lote de vozes aprovado. *Impacto:* custo de ElevenLabs e tempo de revisão.
   **Recomendação: (a)** — as etapas já estão marcadas `escutaPlanejada`; virar
   `escuta-identificar` depois é troca de modalidade + clipes no JSON, e o validador
   garante que ninguém declare escuta antes do áudio existir.
6. **O Wanderbuch aparece como item físico no inventário ou só no Percurso?**
   Opções: (a) os dois (usado: item `wanderbuch-freiburg` + tela); (b) só tela.
   **Recomendação: (a)** — o item dá procedência (“aberto pela Hanna”) e os moradores
   podem reagir a ele em cenas futuras sem custo de motor.

## 7. Bloco curto para espelho no vault

> **Roteiro A1→B1 (Proposta C, #1073) — “Três papéis, uma palavra”.** 12 semanas no
> Wanderbuch (Freiburg → Estrasburgo): cada repertório é vivido como Hóspede (pedir),
> Colega (fazer junto) e Anfitrião (ensinar) — a inversão de papel é a repetição
> espaçada. Carimbo só por evidência sem ajuda; CEFR nunca tranca; escuta só com mp3
> real (hoje: nenhuma etapa declara escuta). Entregue: motor puro validado
> (`src/core/roteiro.ts` + gate), semana 1 jogável nos 3 níveis (Hanna abre o
> Wanderbuch → ritual com `rev:` → virada sem glosa ensinando o Jonas) e o cartão vivo
> em Meu progresso → Percurso. Decisões abertas: quem carimba, quem o Anfitrião ensina
> no B1, e quando gravar a escuta das viradas — ver §6 de `docs/roteiro-aprendizado.md`.
