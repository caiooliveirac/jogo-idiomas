# Propostas (Gemini) — mundo vivo, rotina da cidade e imersão (#1070 · `cor2x` #1158)

Sete mecânicas de aprendizado nativas da cidade viva, autoradas por **Gemini** (`cor2x`, issue #1158) no eixo **mundo vivo, rotina da cidade, imersão cotidiana e consequência social**, para cumprir o requisito `REQ-1` de autoria real por IA distinta de `t1` ([`propostas-claude.md`](propostas-claude.md), produzida por `grok` na #1076).

> **Procedência transparente:** na rodada `t2` (#1077), o orquestrador roteou este arquivo para `grok` (mesmo modelo de `t1`). Para corrigir a autoria apontada na revisão (`REQ-1`), esta leva foi **integralmente reescrita por Gemini** (#1158), garantindo **duas IAs distintas** entre os dois arquivos (`grok` em `propostas-claude.md` e `gemini` em `propostas-gemini.md`). A proposta **#1 (Conta da palavra)** permanece ancorada na semente explícita do pedido do Caio (*"dívidas de palavras"*) e reescrita aqui sobre o motor real do jogo (`src/core/vocab.ts`, `src/core/pedagogia.ts`, `src/core/casamento.ts`, `src/core/storylets.ts`), mantendo rastreabilidade direta com o protótipo jogável; as propostas **#2 a #7** são criações novas de Gemini, distintas tanto da leva `t1` quanto do rascunho anterior da `t2`. Nada além da fatia #1 já prototipada vira código ou issue sem o sim do Caio.

---

## Nota de leitura e conferência local

- **Vault `caiooliveirac/jogo-idiomas-vault`**: inacessível neste container (`gh` ausente, sem credenciais remotas). Fallback usado: `docs/vault-patch.md` (decisões `#595` viagem grátis, `P-26` ajuda = exposição, `P-27` fila única em `src/core/vocab.ts`, `P-30` ausência nunca pune), `.claude/skills/jogo-ideias/SKILL.md`, `.claude/skills/jogo-premissa/SKILL.md`, `.claude/skills/jogo-aprender/SKILL.md`, `docs/pedagogia.md` e código real de `src/`.
- **Passo 0 (`jogo-ideias`) — inventário legado `docs/inventario/jogo-antigo.json`**: conferido via `rg` sobre os 23 itens:
  - `divida` / `dívida`: **0** ocorrências; `recado`: **0**; `placa`: **0**; `quadro`: **0**; `senha`: **0**; `cortesia` / `formal`: **0** (`registro.ts` no legado é apenas registro técnico de conteúdo em `src/lib/rpg/conteudo/registro.ts`).
  - `revisao-espacada-enredo` (`revisao/1`, 17 falas) existe no legado e cobre revisão passiva em diálogo — a proposta **#4** aqui distingue-se explicitamente ao exigir **produção ativa curta sem aviso no balcão**, ligada à fila única `vocab.ts` (e não a um SRS paralelo).
  - `favoresEncontros` (24 favores) e `troca.ts` (troca de itens RPG) existem no legado — registrados com transparência nas propostas **#2** e **#5** (aqui a troca é **leitura + escrita no quadro comunitário**, não inventário RPG).
- **Faíscas sorteadas (`jogo-premissa`, `shuf -i 1-10 -n 2`)**:
  - 1º sorteio: **7** (*Progresso já começado* — Nunes e Drèze, 2006) e **8** (*Dois moradores querem coisas diferentes*).
  - 2º sorteio: **1** (*Inverter o papel*) e **2** (*Só existe aqui* — costume real e verificável).
  - Fontes já citadas em `jogo-premissa`: Deci, Koestner e Ryan (1999); Potts e Shanks (2014); Nunes e Drèze (2006); Ryan, Rigby e Przybylski (2006).
- **Elenco e currículo reais conferidos em `src/content/`**: Freiburg (`hug`, `yilmaz`, `meier`, `sommer`, `lenz`, `vogt` — com `de.can.tratar-por-du-ou-sie` já em `hug` e `de.can.ler-avisos-e-placas-locais` já em `lenz`), Strasbourg (`roux`), Kyoto (`tanaka`), Cairo (`hoda`), Xi'an (`laoma`), Dublin (`niamh`).

---

## O que esta leva não repete do motor atual

| Já existe no motor | Onde | Como estas 7 propostas vão além |
|---|---|---|
| Revisão passiva `rev:<palavra>` (2/dia) | `src/core/rev.ts` | Não é fala passiva de NPC: #1 e #4 exigem produção própria real e gravam evidência honesta sem duplicar a fila `vocab.ts`. |
| Nós `semGlosa` com lacuna em diálogo | `src/content/freiburg-cap*.ts` (13 nós na árvore atual) | A ação sai do nó fixo de história e mora na rotina do balcão, na placa do dia, no quadro da praça ou no registro social. |
| Encomendas entre cidades (SVG / legenda / texto) | `src/core/encomendas.ts` | Não é entrega de pacote com 2 botões fixos; em #2 e #5 o jogador medeia ou decide por produção escrita própria. |
| Descoberta espacial por pista | `src/core/descobertas.ts` | Não é "achar um ponto no mapa"; em #3 e #6 a língua muda a escolha dentro de um lugar onde o herói já está. |
| Elos `[1, 3, 7, 14]` dias e provas anunciadas | `src/core/elos.ts`, `provaElo` | Nenhuma proposta cria escada paralela de rank nem prova anunciada com tela de exame. |
| Profissões (`avaliar`, `negociar`, `investigar`, `fabricar`) | `src/core/profissoes.ts` | Nenhuma mecânica exige ter ofício desbloqueado para jogar. |
| Casamento multilíngue e ponte PT | `src/core/casamento.ts`, `src/core/conversa/escrita.ts` | Reaproveitados integralmente (DE/FR/EN/JA/ZH/ARZ, incluindo RTL e CJK), sem normalizador duplicado. |

---

## Contrato pedagógico comum às 7 propostas

1. **Zero API paga e zero `.mp3` obrigatório:** texto/dados locais e validação determinística pura; nenhuma mecânica depende de LLM ao vivo, TTS do navegador ou áudio inexistente (hoje só há 6 `.mp3` em Freiburg e 0 nas demais 5 cidades).
2. **CEFR não tranca:** cada mecânica roda em `A1`, `A2` e `B1` no mesmo `id`; o nível ajusta apenas o suporte i+1 e o teto de palavras da `jogo-aprender` (9 / 15 / 24).
3. **Ausência nunca pune (P-30):** ficar dias sem jogar ou viajar para outra cidade (`#595`) nunca dispara `errou`, nunca derruba afinidade e nunca tranca loja.
4. **Modalidade honesta (T-15, P-26):** digitar no teclado conta apenas como `escrita` (nunca `fala`); `leitura` só conta quando o texto-alvo exige escolha ou ação observável sem glosa; qualquer ajuda (`glosa`, `repetir`, `devagar`, `escolha-guiada`) registra apenas exposição (fator 0 de demonstrado).
5. **Erro vira cena, nunca tela de erro (T-09):** errar reformula na fala natural do morador, mantém o fluxo do dia (o pão, o recado ou o atendimento saem) e nunca reduz afinidade.
6. **Sem `if` de personagem no motor:** tudo entra por definição tipada em `src/content/<cidade>-*.ts`, portável às 6 cidades.

---

## 1. Conta da palavra

**Fantasia jogável.** No balcão da padaria (ou da barraca de comida em qualquer cidade), o herói pede o item do dia mas esquece uma palavra cotidiana (ex.: `die Tüte`, o saquinho). A padeira entrega o pretzel embrulhado mesmo assim — ninguém sai de mãos vazias — e faz um **risco de giz na lousa atrás do balcão** com a pista daquela palavra. O herói pode pagar essa dívida linguística voltando depois ao mesmo balcão **ou** usando a mesma palavra de forma limpa noutro balcão da mesma língua (ex.: na banca da feira), provando transferência real. Pedir glosa mostra a forma certa, mas não apaga o risco; só produção própria sem ajuda limpa a lousa.

**Por que só este jogo.** Une três elementos que um app de flashcards nunca tem juntos: um balcão onde o cotidiano continua mesmo quando você erra, uma memória física compartilhada entre dois vizinhos reais da mesma cidade e uma linha discreta na margem do Wanderbuch — sem streak, sem coração e sem exame.

**Premissa (`jogo-premissa`).**
1. **Wanderbuch:** ganha uma nota discreta na margem ("Lousa aberta" → "Quitada em Bäckerei Hug / transferida em Frau Yilmaz: die Tüte"), sem virar cola antes da quitação.
2. **Quem aproxima e o que lembra:** a dona do balcão (`hug`) lembra da dívida aberta/quitada (`fiado:aberto:*`, `fiado:quitado:*`) e o segundo morador (`yilmaz`) lembra quando o herói quita por transferência (`fiado:transferido:*`), sem punir afinidade (Ryan, Rigby e Przybylski, 2006).
3. **O que leva para a próxima cidade:** o hábito da lousa com teto de **1 dívida aberta por idioma** no save; viajar nunca cobra dívida alemã em Strasbourg nem penaliza quem parte.

**Laço pedagógico.**
- **Modalidade:** `escrita` (`escrita-curta`, `skill: 'escrita'`, nunca `fala`).
- **i+1 (A1/A2/B1 no mesmo `id`):** A1 exibe o primeiro risco já começado na lousa (`die T___`, faísca 7 — Nunes e Drèze, 2006); A2 pede a estrutura em acusativo (`Ich hätte gern ___.`); B1 exibe apenas o risco de giz sem legenda, exigindo pedido educado completo. Palpite vem sempre antes da glosa (Potts e Shanks, 2014).
- **Demonstrado vs. exposição:** 1ª tentativa limpa sem ajuda gera `demonstrado = 1` em `src/core/pedagogia.ts` e `recuperou` em `src/core/vocab.ts`; pedir glosa, errar ou copiar a reformulação da mesma rodada gera apenas exposição (`demonstrado = 0`) e mantém a lousa aberta até uma nova visita sem ajuda.
- **Erro:** desvio plausível (`Käse`, `Boot`, `Apfel`) dispara resposta bem-humorada + reformulação natural com a forma certa; ponte em português acolhe sem punir como erro lexical; sair sem responder mantém tudo intacto (`segue: true`).

**Portabilidade (6/6 cidades).** Mesmo motor puro (`src/core/conta-palavra.ts`), só mudam os dados por cidade: Freiburg (`hug` → `yilmaz`), Strasbourg (`roux` → outro balcão `fr`), Kyoto (`tanaka` → vizinho `ja`), Cairo (`hoda` → banca `arz`, RTL nativo), Xi'an (`laoma` → vizinho `zh`), Dublin (`niamh` → vizinho `en`).

**Auto-crivo (`jogo-ideias`).**

| # | Critério | Veredito | Justificativa |
|---|---|---|---|
| 1 | Idioma muda a ação? | **Sim** | Produzir a forma apaga a lousa (ou quita por transferência); errar mantém o risco e entrega o item. |
| 2 | Fluente ainda jogaria? | **Sim** | Quita em 1 frase curta no balcão e segue a exploração sem atrito. |
| 3 | Situação sem trilho nem `if` de pessoa? | **Sim** | `donoNpcId`, `transferenciaNpcIds` e `paresErrados` são dados puros. |
| 4 | Prova honesta (T-15, P-26)? | **Sim** | Escrita ≠ fala; ajuda e cópia de reformulação = exposição, nunca quitação limpa. |
| 5 | Zero API paga / voz sem custo? | **Sim** | 100% local, zero rede, zero `.mp3` obrigatório. |
| 6 | Faltar nunca pune (P-30)? | **Sim** | Lousa espera sem prazo, afinidade intacta, viagem livre. |
| 7 | Pouco texto na tela? | **Sim** | Uma lousa de 1 linha, uma fala curta e 1 campo de texto. |
| 8 | Reusa o que existe? | **Sim** | `vocab.ts`, `pedagogia.ts`, `casamento.ts`, `storylets.ts`, `painel.ts`. |
| 9 | Cria motivo de voltar? | **Sim** | O risco aberto na lousa e a chance de quitá-lo noutro balcão puxam a volta sem culpa. |
| — | **Custo** | — | 1 módulo puro + dado por cidade + gancho fino de UI / arte 0 / pago 0. |
| — | **Estado** | — | `nova` (0 ocorrências de `divida`/`dívida` em `jogo-antigo.json`). |

**Linha para `ideias.md`.**
`| Conta da palavra | divida-linguistica (nova) | hug → yilmaz / padaria e feira (6 cidades) | escrita | dado + motor fino / arte 0 / pago 0 | vocab.ts, pedagogia.ts, casamento.ts, storylets.ts | nova |`

**Fatia de 1 dia.** Motor puro `src/core/conta-palavra.ts` + dados `src/content/freiburg-prototipo-pedagogia.ts` + cartão `#conta-palavra` e margem do Caderno; testes provando A1/A2/B1, evidência honesta (sem ajuda vs. ajuda/reformulação), transferência Hug → Yilmaz, humor sem trava, teto 1/idioma e retrocompatibilidade de save.

---

## 2. Eco do vizinho

**Fantasia jogável.** Ao passar por um morador ocupado (ex.: Frau Sommer na oficina ou Frau Hug no balcão), ela pede um recado rápido para um vizinho da mesma praça (ex.: pedir duas peras ou reservar um pedaço de Bergkäse no Herr Meier). Quando o herói chega ao segundo morador, o texto original **não fica colado na tela**: ele reconta o recado em 1 frase curta no idioma local. Se acertar, o vizinho atende e comenta o recado na volta; se trocar um substantivo plausível (pedir maçãs em vez de peras, ou pão em vez de queijo), o vizinho entrega o item trocado com humor e a cena vira uma anedota lembrada pelos dois moradores.

**Por que só este jogo.** Transforma memória de trabalho e produção espontânea (recontar sem copiar) num favor vivo entre vizinhos reais da praça. Distingue-se de `encomendas.ts` (que transporta volumes com opções prontas) e de `t1#5 Carta com o ouvido errado` (em que o herói escreve um bilhete levado por terceiro): aqui o herói é o mensageiro presencial e precisa recuperar a frase de cabeça no outro balcão.

**Premissa (`jogo-premissa`).**
1. **Wanderbuch:** registra uma linha curta na margem de recados ("Recado da Sommer para o Meier: resolvido / virou história das maçãs").
2. **Quem aproxima e o que lembra:** aproxima o par remetente–destinatário (`recado:ok:*` ou `recado:troca:*`); ambos comentam o desfecho na próxima conversa.
3. **O que leva para a próxima cidade:** o repertório de fórmulas de pedido indireto ("Ela pediu...", "Para...") que reaparece com novos pares de vizinhos em cada cidade.

**Laço pedagógico.**
- **Modalidade:** `escrita` (produção curta sem texto-cola à vista).
- **i+1 (A1/A2/B1 no mesmo `id`):** A1 pede o núcleo nominal + cortesia (`Zwei Birnen, bitte.`); A2 pede destinatário + item (`Für Frau Sommer: zwei Birnen.`); B1 pede frase indireta completa (`Frau Sommer fragt nach zwei Birnen.`). Consultar o rascunho/glosa no meio do caminho conta como `glosa` (exposição, 0 demonstrado).
- **Demonstrado vs. exposição:** recontar corretamente na 1ª tentativa sem consultar a cola = `demonstrado = 1`; abrir a cola ou reformular após dica = exposição.
- **Erro:** troca plausível de item entrega o outro produto e gera cena cômica nos dois balcões (nunca bloqueia nem reduz afinidade); erro não reconhecido recebe reformulação gentil do vizinho.

**Portabilidade (6/6 cidades).** Pares de vizinhos reais já existentes no elenco: Freiburg (`hug` ↔ `meier` / `sommer` ↔ `yilmaz`), Strasbourg (`roux` ↔ vizinho), Kyoto (`tanaka` ↔ vizinho), Cairo (`hoda` ↔ calçada vizinha), Xi'an (`laoma` ↔ banca próxima), Dublin (`niamh` ↔ vizinho de Moore Street).

**Auto-crivo (`jogo-ideias`).**

| # | Critério | Veredito | Justificativa |
|---|---|---|---|
| 1 | Idioma muda a ação? | **Sim** | O que o herói escreve no 2º balcão define o item real levado de volta e a reação dos dois moradores. |
| 2 | Fluente ainda jogaria? | **Sim** | É um favor curto de 30 segundos entre vizinhos que rende falas extras e humor. |
| 3 | Situação sem trilho nem `if` de pessoa? | **Sim** | Definido por par `origemNpcId`/`destinoNpcId` e tabela de desvios em dados. |
| 4 | Prova honesta (T-15, P-26)? | **Sim** | Escrita sem cola à vista; abrir cola = exposição. |
| 5 | Zero API paga / voz sem custo? | **Sim** | 100% determinístico local. |
| 6 | Faltar nunca pune (P-30)? | **Sim** | O recado não expira nem pune se o herói for embora. |
| 7 | Pouco texto na tela? | **Sim** | 1 fala na origem, 1 linha no destino. |
| 8 | Reusa o que existe? | **Sim** | `casamento.ts`, `storylets.ts`, `pedagogia.ts`, `vocab.ts`. |
| 9 | Cria motivo de voltar? | **Sim** | Fechar o laço trazendo o retorno (ou a piada da troca) ao 1º morador. |
| — | **Custo** | — | 1 motor enxuto + dado por cidade / arte 0 / pago 0. |
| — | **Estado** | — | `nova` (0 `recado` em `jogo-antigo.json`; distinto dos 24 `favoresEncontros` legados por exigir produção escrita sem cola com consequência de troca). |

**Linha para `ideias.md`.**
`| Eco do vizinho | mediacao-presencial (nova) | par de moradores da praça (6 cidades) | escrita | dado + motor pequeno / arte 0 / pago 0 | casamento.ts, storylets.ts, pedagogia.ts | nova |`

**Fatia de 1 dia.** Tipo `RecadoVizinhoDef` + função pura `avaliarRecado` em `src/core/` + 1 recado em Freiburg (`sommer` → `meier`); testes provando A1/A2/B1, consulta de cola = exposição, desvio plausível gravando tag nos dois NPCs sem punir afinidade e save retrocompatível.

---

## 3. Placa que mudou de manhã

**Fantasia jogável.** Em um ponto que o herói visita todo dia (a feira, a padaria ou o aviso do Dr. Lenz — já ligado a `de.can.ler-avisos-e-placas-locais`), uma **placa curta de 1 linha sem tradução** muda conforme o dia ou período (`dia:*`, `periodo:*`): *"Heute: Birnen statt Äpfel"* ou *"Eingang links — Ofen heiß"*. Se o herói lê a placa e age de acordo (escolhe peras ou entra pelo gesto certo no balcão), o morador elogia quem presta atenção na praça; se ele age no piloto automático de ontem (pede maçãs), o morador ri e aponta para a placa reformulando em voz natural — e serve o que tem, sem tela de erro.

**Por que só este jogo.** É leitura funcional no mundo (ler avisos curtos porque a cidade está viva e muda de um dia para o outro), inspirada na faísca 2 (*Só existe aqui* — placas reais de feira e padaria alemã) sem virar quiz de interpretação de texto.

**Premissa (`jogo-premissa`).**
1. **Wanderbuch:** anota o costume/expressão de placa lida com autonomia ("Placa da feira: *statt* — em vez de").
2. **Quem aproxima e o que lembra:** o dono da banca ou o Dr. Lenz lembra que o herói já lê os avisos da rua sozinho (`placa:lida-autonoma:*`).
3. **O que leva para a próxima cidade:** o reflexo de olhar placas antes de agir — em Kyoto (avisos curtos de loja), Cairo (placas de rua em árabe) ou Dublin (quadros de giz de pub/mercado).

**Laço pedagógico.**
- **Modalidade:** `leitura` (texto curto no mundo sem glosa; ação observável escolhe entre 2–3 ações cotidianas reais do lugar, não tradução em PT).
- **i+1 (A1/A2/B1 no mesmo `id`):** A1 usa 3–5 palavras com contraste claro (*"Heute: Birnen, keine Äpfel"*); A2 usa condição/horário (*"Ab 12 Uhr: nur noch Brezeln"*); B1 usa aviso idiomático curto de bairro (*"Wegen Markt heute Zugang über den Hof"*).
- **Demonstrado vs. exposição:** agir conforme a placa na 1ª escolha sem pedir tradução = `demonstrado = 1` em `leitura`; abrir a tradução da placa antes de agir = exposição (`demonstrado = 0`).
- **Erro:** agir no piloto automático de ontem gera uma microcena simpática ("Olha a placa hoje!") e completa a compra/visita alternativa sem travar.

**Portabilidade (6/6 cidades).** Usa o relógio já existente (`src/core/relogio.ts`, `dia:*` e `periodo:*`, sem depender de `feira` acoplada a Freiburg). Funciona nas 6 cidades (inclusive RTL no Cairo e CJK em Kyoto/Xi'an).

**Auto-crivo (`jogo-ideias`).**

| # | Critério | Veredito | Justificativa |
|---|---|---|---|
| 1 | Idioma muda a ação? | **Sim** | Ler o aviso muda o pedido/entrada escolhida na praça. |
| 2 | Fluente ainda jogaria? | **Sim** | Leitura instantânea de 1 segundo que recompensa atenção ao mundo vivo. |
| 3 | Situação sem trilho nem `if` de pessoa? | **Sim** | Definição por spot/morador + flags de relógio. |
| 4 | Prova honesta (T-15, P-26)? | **Sim** | Modalidade `leitura` pura; abrir glosa da placa = exposição. |
| 5 | Zero API paga / voz sem custo? | **Sim** | Texto curto estático por dado, zero áudio/rede. |
| 6 | Faltar nunca pune (P-30)? | **Sim** | A placa só reflete o período atual; não há prazo nem falta. |
| 7 | Pouco texto na tela? | **Sim** | 1 linha de placa (3–8 palavras). |
| 8 | Reusa o que existe? | **Sim** | `relogio.ts`, `pedagogia.ts`, `storylets.ts`, currículo `de.can.ler-avisos-e-placas-locais`. |
| 9 | Cria motivo de voltar? | **Sim** | O aviso da praça muda entre manhã/tarde/dias, dando frescor à visita. |
| — | **Custo** | — | Dado + integrador mínimo com `relogio.ts` / arte 0 (usa prop de placa existente) / pago 0. |
| — | **Estado** | — | `nova` (0 ocorrências de `placa` em `jogo-antigo.json`). |

**Linha para `ideias.md`.**
`| Placa que mudou de manhã | leitura-no-lugar (nova) | yilmaz / lenz / placas de praça (6 cidades) | leitura | dado + integrador pequeno / arte 0 / pago 0 | relogio.ts, pedagogia.ts, storylets.ts | nova |`

**Fatia de 1 dia.** Tipo `PlacaDiaDef` + seletor puro por flags de `relogio.ts` + 2 placas alternadas na banca da Yilmaz em Freiburg; testes provando A1/A2/B1, escolha autônoma vs. glosa = exposição, piloto automático sem travar e zero dependência de `feira` fora de Freiburg.

---

## 4. Pedido pela metade no balcão

**Fantasia jogável.** Sem aviso de "teste" nem troca de tela, **no máximo uma vez por dia**, um morador com quem o herói já conversou interrompe o atendimento cotidiano com uma pergunta curta e natural puxando **uma palavra já vencida na fila única `vocab.ts`** (ex.: enquanto embala o pão, Frau Hug pergunta *"Wie heißt das noch mal für unterwegs?"* ou aponta o item que o herói aprendeu dias atrás). Se o herói completa de cabeça em 1 frase curta, ganha o elogio espontâneo de surpresa (Deci, Koestner e Ryan, 1999) e avança o intervalo daquela palavra; se não lembrar ou pedir dica, ela completa a frase sorrindo e o atendimento segue sem interrupção.

**Por que só este jogo.** É a revisão espaçada ativa disfarçada de conversa de balcão — exatamente o que Caio citou (*"NPC que testa você sem avisar"* e *"revisão espaçada disfarçada de rotina da cidade"*). Diferente de `src/core/rev.ts` (que só insere uma fala passiva `rev:<palavra>` sem resposta do jogador) e diferente do legado `revisao-espacada-enredo` (17 falas prontas de diálogo), aqui o gatilho puxa a fila única `paraReencontrar()` de `vocab.ts` e pede **produção ativa curta** com teto rígido de 1/dia.

**Premissa (`jogo-premissa`).**
1. **Wanderbuch:** marca discretamente a palavra como reencontrada na rua (sem selo de exame nem pontuação artificial).
2. **Quem aproxima e o que lembra:** o morador que fez a pergunta surpresa ganha um comentário cálido de familiaridade ("Você lembrou na hora!").
3. **O que leva para a próxima cidade:** o ritmo de reencontrar palavras vivas na fila única por idioma; viajar para outra língua silencia automaticamente palavras de outro `lang`.

**Laço pedagógico.**
- **Modalidade:** `escrita` (produção curta de 1 palavra/bloco na rotina).
- **i+1 (A1/A2/B1 no mesmo `id`):** A1 oferece o contexto visual + lacuna parcial; A2 pede o termo com artigo/cortesia; B1 faz a pergunta aberta no meio da frase sem lacuna.
- **Demonstrado vs. exposição:** acertar na 1ª tentativa sem glosa chama `review(vocab, termo, 'recuperou')` e registra `demonstrado = 1`; pedir ajuda chama `'reconheceu-assistido'` (`demonstrado = 0`); errar sem ajuda chama `'errou'` para aquela palavra, reformula na boca do morador e segue.
- **Erro e ausência:** nunca bloqueia a compra; pular dias **nunca** chama `errou` nem acumula "dívida punitiva" (teto continua 1/dia mesmo depois de semanas fora).

**Portabilidade (6/6 cidades).** 100% orientado pela fila única `src/core/vocab.ts` filtrada por `city.lang` + templates curtos por morador em `src/content/<cidade>-*.ts`.

**Auto-crivo (`jogo-ideias`).**

| # | Critério | Veredito | Justificativa |
|---|---|---|---|
| 1 | Idioma muda a ação? | **Sim** | Responder de cabeça desbloqueia o elogio espontâneo e avança o intervalo real; errar recebe reformulação natural. |
| 2 | Fluente ainda jogaria? | **Sim** | 1 pergunta curta e natural no balcão, no máximo 1 vez por dia, sem interromper o passeio. |
| 3 | Situação sem trilho nem `if` de pessoa? | **Sim** | Qualquer morador elegível com template no dado pode puxar a palavra vencida do seu domínio. |
| 4 | Prova honesta (T-15, P-26)? | **Sim** | Produção própria em `escrita`; glosa = exposição; 0 SRS paralelo (`vocab.ts` único). |
| 5 | Zero API paga / voz sem custo? | **Sim** | Sem rede e sem áudio novo. |
| 6 | Faltar nunca pune (P-30)? | **Sim** | Teto 1/dia mesmo após ausência longa; não responder nunca reduz afinidade. |
| 7 | Pouco texto na tela? | **Sim** | Uma pergunta curta de balcão e 1 campo. |
| 8 | Reusa o que existe? | **Sim** | `vocab.ts` (`paraReencontrar`, `review`), `casamento.ts`, `pedagogia.ts`. |
| 9 | Cria motivo de voltar? | **Sim** | Palavras aprendidas voltam vivas nas conversas dos dias seguintes. |
| — | **Custo** | — | 1 selecionador puro sobre `vocab.ts` + templates por cidade / arte 0 / pago 0. |
| — | **Estado** | — | `nova` (evolução ativa de `rev.ts` e distinta do legado passivo `revisao-espacada-enredo` por cobrar produção própria com P-26). |

**Linha para `ideias.md`.**
`| Pedido pela metade no balcão | revisao-ativa-rotina (nova) | moradores de balcão (6 cidades) | escrita | dado + selecionador sobre vocab.ts / arte 0 / pago 0 | vocab.ts, casamento.ts, pedagogia.ts | nova |`

**Fatia de 1 dia.** Função pura `sortearTesteRotina(g, templates, now)` com teto 1/dia lendo `vocab.ts` + avaliador reutilizando `casamento.ts`; testes provando teto 1/dia, isolamento por idioma, ajuda = exposição, ausência longa sem punição e A1/A2/B1.

---

## 5. Quadro de trocas da praça

**Fantasia jogável.** Inspirada diretamente na faísca 8 (*Dois moradores querem coisas diferentes*): num quadro comunitário da praça, há **dois bilhetes curtos sem tradução** presos com tachinha — por exemplo, a Frau Sommer precisa de um pedaço de pão/café para a tarde na oficina, enquanto o Herr Vogt pede um pedaço de queijo na mesma hora. O herói lê os dois bilhetes, escolhe **quem ajudar hoje** e escreve uma resposta curta no bilhete escolhido (oferecendo o item ou combinando passar lá). Os dois moradores lembram da escolha: quem foi ajudado agradece com uma fala pessoal, e o outro brinca dizendo que da próxima vez chega mais cedo ao quadro.

**Por que só este jogo.** Combina leitura real (entender o que cada morador pede) com escrita curta e agência narrativa de verdade — o herói decide quem ajudar, e a cidade lembra dos dois lados, sem "opção errada". Distingue-se do `troca.ts` legado (troca mecânica de itens de RPG sem leitura/escrita no idioma) e das descobertas espaciais (`descobertas.ts`).

**Premissa (`jogo-premissa`).**
1. **Wanderbuch:** guarda o registro da escolha ("Quadro da praça: ajudei a Sommer com o café; o Vogt ficou para a próxima").
2. **Quem aproxima e o que lembra:** aproxima o morador escolhido (`quadro:ajudou:<npc>`) e deixa uma tag simpática no outro (`quadro:proxima:<npc>`), sem baixar afinidade de ninguém.
3. **O que leva para a próxima cidade:** o hábito de ler anúncios curtos de comunidade (quadros de bairro de Strasbourg, quadros de templos/lojas em Kyoto, avisos de café no Cairo).

**Laço pedagógico.**
- **Modalidade:** `leitura` (escolher qual pedido atende) + `escrita` curta (escrever a resposta de confirmação no idioma), cada uma registrada honestamente na sua modalidade.
- **i+1 (A1/A2/B1 no mesmo `id`):** A1 tem bilhetes de 4–6 palavras e resposta de 2–3 palavras (`Ich bringe Kaffee.`); A2 inclui horário/lugar (`Ich komme am Nachmittag.`); B1 exige justificar brevemente a escolha ou propor alternativa.
- **Demonstrado vs. exposição:** ler e responder sem abrir glosa = `demonstrado = 1`; abrir glosa nos bilhetes = exposição (`demonstrado = 0`), mantendo a escolha narrativa jogável.
- **Erro:** escrever uma resposta trocada ou incompleta recebe reformulação amável do morador escolhido e ainda completa o gesto sem travar.

**Portabilidade (6/6 cidades).** 1 quadro de avisos por cidade com pares de moradores reais já existentes no elenco, sem arte nova (reusa prop de placa/mural).

**Auto-crivo (`jogo-ideias`).**

| # | Critério | Veredito | Justificativa |
|---|---|---|---|
| 1 | Idioma muda a ação? | **Sim** | Entender os dois bilhetes decide quem o herói ajuda e o que escreve na resposta. |
| 2 | Fluente ainda jogaria? | **Sim** | Dilema social leve e charmoso entre moradores queridos. |
| 3 | Situação sem trilho nem `if` de pessoa? | **Sim** | Pares de bilhetes 100% em dados por cidade. |
| 4 | Prova honesta (T-15, P-26)? | **Sim** | Leitura e escrita separadas; glosa = exposição. |
| 5 | Zero API paga / voz sem custo? | **Sim** | Texto local, zero API/áudio. |
| 6 | Faltar nunca pune (P-30)? | **Sim** | Ignorar o quadro não prejudica ninguém nem perde afinidade. |
| 7 | Pouco texto na tela? | **Sim** | Dois cartões de 1 linha cada + 1 campo curto. |
| 8 | Reusa o que existe? | **Sim** | `storylets.ts` (tags nos 2 NPCs), `casamento.ts`, `pedagogia.ts`. |
| 9 | Cria motivo de voltar? | **Sim** | O morador que ficou para depois puxa conversa na visita seguinte. |
| — | **Custo** | — | 1 módulo pequeno + dados por cidade / arte 0 / pago 0. |
| — | **Estado** | — | `nova` (0 `quadro` em `jogo-antigo.json`; distinto do `troca.ts` legado de inventário RPG por centrar-se em leitura/escrita bilíngue com memória dupla). |

**Linha para `ideias.md`.**
`| Quadro de trocas da praça | dilema-bilhetes (nova) | pares de moradores no mural da praça (6 cidades) | leitura + escrita | dado + módulo pequeno / arte 0 / pago 0 | storylets.ts, casamento.ts, pedagogia.ts | nova |`

**Fatia de 1 dia.** Tipo `QuadroTrocasDef` + `responderBilheteQuadro` em `src/core/` + 1 par (`sommer` vs. `vogt`) em Freiburg; testes provando gravação de tag nos dois NPCs sem punir afinidade, A1/A2/B1 e glosa = exposição.

---

## 6. Senha da hora certa

**Fantasia jogável.** Inspirada na faísca 9 (*A língua abre a porta dos fundos*) combinada com a faísca 2 (*Só existe aqui*): durante uma conversa comum, um morador menciona de passagem um costume local ligado a um período do dia (ex.: em Freiburg, pedir o resto quentinho da fornada da tarde na padaria; no Cairo, pedir o chá do jeito dos habitués na calçada). Mais tarde, no período correspondente (`periodo:tarde` ou `periodo:manha`), a **porta da frente continua 100% aberta**, mas se o herói escrever espontaneamente aquela frase de costume no balcão — sem aviso nem botão de dica piscando — o morador abre um gesto de habitué (uma história curta de bastidor ou um assento reservado).

**Por que só este jogo.** Recompensa o jogador que realmente prestou atenção a um costume local e o reutilizou em contexto real, sem jamais trancar conteúdo essencial para quem não lembrou.

**Premissa (`jogo-premissa`).**
1. **Wanderbuch:** ganha uma nota de costume local descoberto ("Freiburg, à tarde: o pedido da fornada quente").
2. **Quem aproxima e o que lembra:** o morador passa a tratar o herói como conhecido da casa (`costume:habitue:*`).
3. **O que leva para a próxima cidade:** a curiosidade de prestar atenção às frases de costume em cada nova cultura (padaria de Strasbourg, casa de chá de Kyoto, banca de Xi'an, pub/mercado de Dublin).

**Laço pedagógico.**
- **Modalidade:** `escrita` (reutilização espontânea em outro momento — grau máximo `reutilizacao`).
- **i+1 (A1/A2/B1 no mesmo `id`):** A1 aceita a expressão-chave de 2–3 palavras; A2 pede a frase curta de pedido; B1 aceita variação polida natural.
- **Demonstrado vs. exposição:** usar a expressão espontaneamente sem dica no momento = `demonstrado = 1`; se o jogador consultar a pista no Caderno na hora, ganha a cena de bastidor como exposição (`demonstrado = 0`), sem travar.
- **Erro:** escrever outra coisa simplesmente segue o atendimento normal pela porta da frente — nunca existe erro punitivo.

**Portabilidade (6/6 cidades).** Usa apenas `relogio.ts` (`periodo:*`) + `casamento.ts` + flags em `storylets.ts`; 1 costume verificável por cidade em `src/content/<cidade>-*.ts`.

**Auto-crivo (`jogo-ideias`).**

| # | Critério | Veredito | Justificativa |
|---|---|---|---|
| 1 | Idioma muda a ação? | **Sim** | A frase de costume abre a cena de habitué; sem ela, a porta normal continua aberta. |
| 2 | Fluente ainda jogaria? | **Sim** | Sensação genuína de segredo cultural e pertencimento local. |
| 3 | Situação sem trilho nem `if` de pessoa? | **Sim** | Costume, período e produções vivem 100% em dado. |
| 4 | Prova honesta (T-15, P-26)? | **Sim** | Reutilização espontânea = demonstrado; consulta na hora = exposição. |
| 5 | Zero API paga / voz sem custo? | **Sim** | Zero rede, zero áudio novo. |
| 6 | Faltar nunca pune (P-30)? | **Sim** | Perder o período não gera perda; o costume volta no dia seguinte. |
| 7 | Pouco texto na tela? | **Sim** | Uma frase curta de costume e uma fala de acolhida. |
| 8 | Reusa o que existe? | **Sim** | `relogio.ts`, `casamento.ts`, `storylets.ts`, `pedagogia.ts`. |
| 9 | Cria motivo de voltar? | **Sim** | Querer testar o costume ouvido ontem no período certo de hoje. |
| — | **Custo** | — | 1 verificador puro pequeno + dado por cidade / arte 0 / pago 0. |
| — | **Estado** | — | `nova` (0 ocorrências de `senha` em `jogo-antigo.json`). |

**Linha para `ideias.md`.**
`| Senha da hora certa | costume-habitue (nova) | balcão de bairro por período (6 cidades) | escrita | dado + verificador pequeno / arte 0 / pago 0 | relogio.ts, casamento.ts, storylets.ts | nova |`

**Fatia de 1 dia.** Tipo `CostumePeriodoDef` + `tentarCostumePeriodo` em `src/core/` + 1 costume de tarde na padaria de Freiburg; testes provando porta da frente sempre aberta, abertura de bastidor no período certo, consulta = exposição e A1/A2/B1.

---

## 7. Troco de registro

**Fantasia jogável.** Inspirada na faísca 1 (*Inverter o papel*) e no currículo real já presente em Freiburg (`de.can.tratar-por-du-ou-sie` em `hug`): ao pedir algo ou explicar um caminho a um morador mais formal (ex.: Dr. Lenz ou Frau Hug no primeiro encontro) ou a um par informal, o registro usado pelo herói (`du` vs. `Sie` em alemão; `tu` vs. `vous` em francês; forma polida vs. casual em japonês/mandarim/árabe/inglês) **nunca barra o atendimento**, mas muda a reação social! Se o herói usa um tom seco ou informal demais com um mestre recém-conhecido, o morador responde com um sorriso cúmplice e reformula no registro adequado ("Aqui a gente ainda está no *Sie*, hein — mas toma seu pão!"); se calibra bem o registro, o morador comenta que o herói já soa como alguém da cidade.

**Por que só este jogo.** Pragmática e registro social (`du/Sie`, `tu/vous`, `teineigo`, `nín/nǐ`) são o coração de falar um idioma em comunidade e quase nenhum jogo de idiomas trata isso como cena social viva em vez de tabela gramatical chata.

**Premissa (`jogo-premissa`).**
1. **Wanderbuch:** registra uma nota breve de etiqueta da cidade ("Com mestres recém-conhecidos: *Sie*; depois de ganhar confiança, eles convidam para o *du*").
2. **Quem aproxima e o que lembra:** o morador lembra da evolução da intimidade (`registro:calibrado:*`) — e, quando a relação amadurece, pode até convidar o herói a mudar de `Sie` para `du` (ou de `vous` para `tu`)!
3. **O que leva para a próxima cidade:** sensibilidade de registro que muda de cultura para cultura — o mesmo conceito serve em todas as 6 cidades.

**Laço pedagógico.**
- **Modalidade:** `escrita` (produção curta avaliada pelo registro + intenção, sem exigir gramática enciclopédica).
- **i+1 (A1/A2/B1 no mesmo `id`):** A1 contrasta apenas `bitte` + pronome/fórmula básica (`Haben Sie ...?` vs. `Gib mir ...`); A2 contrasta `du`/`Sie` em pedido cotidiano; B1 inclui nuance de cortesia (`Könnten Sie ...?` / `Dürfte ich ...?`).
- **Demonstrado vs. exposição:** acertar intenção + registro adequado sem dica = `demonstrado = 1`; usar registro trocado ainda completa a ação cotidiana e devolve reformulação bem-humorada (exposição, 0 punição); abrir guia de registro antes de enviar = exposição.
- **Erro:** nunca bloqueia a compra nem derruba afinidade; vira momento memorável de etiqueta cultural.

**Portabilidade (6/6 cidades).** Regra pura baseada em listas de marcadores/produções por registro no dado da cidade: Freiburg (`du`/`Sie`), Strasbourg (`tu`/`vous`), Kyoto (`-masu`/`desu` vs. plano), Xi'an (`nín` 您 vs. `nǐ` 你), Cairo (fórmulas de cortesia egípcias `law samaht` / `ya ustaz`), Dublin (pedidos polidos vs. diretos em inglês irlandês).

**Auto-crivo (`jogo-ideias`).**

| # | Critério | Veredito | Justificativa |
|---|---|---|---|
| 1 | Idioma muda a ação? | **Sim** | O registro muda a reação social do morador e destrava o convite de intimidade ao longo da estadia. |
| 2 | Fluente ainda jogaria? | **Sim** | Brincar com a etiqueta social entre cidades é divertido até para quem já domina o idioma. |
| 3 | Situação sem trilho nem `if` de pessoa? | **Sim** | Nível de formalidade esperado vem do dado do morador/cena (`formal` | `informal`). |
| 4 | Prova honesta (T-15, P-26)? | **Sim** | Escrita própria; dica de etiqueta = exposição. |
| 5 | Zero API paga / voz sem custo? | **Sim** | Classificação determinística via `casamento.ts` + marcadores no dado. |
| 6 | Faltar nunca pune (P-30)? | **Sim** | Zero penalidade por ausência ou por errar o registro. |
| 7 | Pouco texto na tela? | **Sim** | 1 fala do morador, 1 campo curto e 1 reação social breve. |
| 8 | Reusa o que existe? | **Sim** | `casamento.ts`, `storylets.ts`, `pedagogia.ts`, currículo `de.can.tratar-por-du-ou-sie`. |
| 9 | Cria motivo de voltar? | **Sim** | Evoluir a relação até o morador oferecer o `du`/`tu` na cidade. |
| — | **Custo** | — | 1 classificador puro de registro + dado por cidade / arte 0 / pago 0. |
| — | **Estado** | — | `nova` (0 ocorrências de `cortesia`/`formal` em `jogo-antigo.json`). |

**Linha para `ideias.md`.**
`| Troco de registro | etiqueta-social-registro (nova) | hug / lenz / mestres e vizinhos (6 cidades) | escrita | dado + classificador pequeno / arte 0 / pago 0 | casamento.ts, storylets.ts, pedagogia.ts | nova |`

**Fatia de 1 dia.** Função pura `avaliarRegistroSocial(def, input, nivel)` em `src/core/` + 1 cena de pedido formal em Freiburg (`hug` / `lenz`, ligada a `de.can.tratar-por-du-ou-sie`); testes provando que registro informal não trava nem derruba afinidade, registro adequado sem dica = `demonstrado: 1`, dica = exposição e A1/A2/B1.

---

## Mapa resumo das 7 propostas (Gemini)

| # | Nome | Eixo | Modalidade | Cidades | Estado |
|---|---|---|---|---|---|
| 1 | **Conta da palavra** | Dívida de palavra + transferência | `escrita` | 6/6 | `nova` (âncora prototipada) |
| 2 | **Eco do vizinho** | Mediação presencial sem cola | `escrita` | 6/6 | `nova` |
| 3 | **Placa que mudou de manhã** | Leitura funcional no lugar + relógio | `leitura` | 6/6 | `nova` |
| 4 | **Pedido pela metade no balcão** | Revisão ativa sem aviso (1/dia) | `escrita` | 6/6 | `nova` |
| 5 | **Quadro de trocas da praça** | Dilema social entre 2 moradores | `leitura` + `escrita` | 6/6 | `nova` |
| 6 | **Senha da hora certa** | Costume local / porta dos fundos | `escrita` | 6/6 | `nova` |
| 7 | **Troco de registro** | Pragmática e etiqueta (`du`/`Sie`, etc.) | `escrita` | 6/6 | `nova` |

## Fora desta parte

- Nenhuma proposta #2–#7 virou código, issue ou eixo em `src/core/metas.ts` sem aprovação do Caio.
- `docs/missoes/issue-1070/propostas-claude.md` permanece intocada (autoria `grok` da `t1` #1076; esta rodada em Gemini não altera nem atribui autoria falsa àquela leva).
