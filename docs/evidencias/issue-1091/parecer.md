# Issue #1091 · Parecer do torneio A1 → A2 → B1

**A t1, “Palavras emprestadas”, é a vencedora para a t5.** É a proposta em que a regra pedagógica rende a melhor cena jogável. Três moradores emprestam frases, o Opa faz o papel de visitante e o jogador devolve a pergunta com suas próprias palavras. Em A1, A2 e B1, só a produção autônoma deu o primeiro carimbo. O ritual da oficina ficou disponível no dia seguinte e a mesma *Brezel* voltou com dois usos novos. A escolha indica a base da revisão final da #1068. O aceite de produto segue parcial.

## Comparação ponderada

Notas de 0 a 10, com média ponderada pelas cinco dimensões. As regras inegociáveis também são condições de aceite. A média compara o trabalho entregue e o retrabalho até a integração.

| Dimensão | Peso | t1 · PR #1090 | t2 · PR #1081 | t3 · PR #1083 |
| --- | ---: | ---: | ---: | ---: |
| Criatividade pedagógica e “um fluente jogaria?” | 30% | 9,2 | 9,0 | 8,0 |
| Constituição Pedagógica | 25% | 8,0 | 5,0 | 2,5 |
| Primeiro arco jogável, JSON e régua | 25% | 9,0 | 8,0 | 7,0 |
| Percurso no Caderno | 10% | 8,0 | 9,0 | 5,5 |
| Decisões criativas para o Caio | 10% | 8,0 | 8,5 | 7,5 |
| **Nota final** | **100%** | **8,61** | **7,70** | **6,08** |

### 1. Criatividade e vontade de voltar

- **t1.** O vocabulário circula como empréstimo entre pessoas. Com `rev:brezel` ativo, Frau Seidel retoma a *Brezel* da padaria como acompanhamento de vinho. O Opa a transforma em letreiro de ofício. A simulação confirmou as duas falas em jogo. A virada muda de pergunta curta (*Wie heißt das?*) para localizar a padaria (*Wissen Sie, wo die Bäckerei ist?*) e mediar duas perguntas de um visitante em B1. O mapa projeta relatos concorrentes de uma cheia, a mediação para Haruto e o retorno da primeira palavra no fim do ano, quando Joris serve de ponte em Estrasburgo. O convite chega depois do Wanderbuch e a ronda passa por três encontros anteriores, o que adia o primeiro contato com a ideia.
- **t2.** É o plano mais rico para a fronteira. A medida de pão de 1317, a passagem de *Sie* a *du*, Ana ouvindo do jogador uma história que contou antes e a entrega de carta e livro entre as margens dão propósito aos três papéis de hóspede, aprendiz e mediador. A ronda abre cedo, após a padaria, e a encomenda da caixa costura feira, oficina e Kaufhaus. A mesma resposta curta, *Eine Kiste aus Holz!*, resolve a virada nos três níveis. O ritual com Hanna perde acesso após a primeira conclusão, apesar de `repeatable: true`, em `src/content/data/freiburg-roteiro-arco1.json`.
- **t3.** A inversão hóspede → colega → anfitrião dá um destino à repetição. A maçã volta como oferta e a cor do barco vira algo que o jogador ensina a Jonas. O melhor desfecho é passar a um viajante novo a palavra que custou aprender. A fatia jogável tem três cenas por nível e concentra a surpresa em um diálogo. A flag `roteiro:ritual` encerra o ritual da feira para visitas futuras. A ponte da carta e o anfitrião em Estrasburgo ficam no mapa.

O teste do fluente foi aplicado ao que se faz em cena, à consequência para os moradores e ao motivo para voltar. A reação de uma pessoa jogando segue para o preview.

### 2. Regras inegociáveis em execução

A mesma prova rodou nos três níveis com `newGame`, encontros reais, `choose` e `sayFree`. “Erro + escrita” é a correção na mesma visita. Os casos começaram com as flags de chegada à virada. Os testes das candidatas cobrem os caminhos de abertura.

| Resultado em A1, A2 e B1 | t1 | t2 | t3 |
| --- | --- | --- | --- |
| Clique guiado / erro + escrita | 0 / 0 carimbos, 0 itens | 0 / 0 carimbos, 0 itens | **1 / 1 carimbos, sem flag de prova** |
| Escrita autônoma | 1 carimbo, 1 escrita, 0 fala | 1 carimbo, 1 escrita, 0 fala | 1 carimbo, 1 escrita, 0 fala, embora a etapa declare `fala-livre` |
| Virada após tentativa guiada, dia seguinte | Opa oferece nova visita | Klara oferece nova visita | Jonas volta ao diálogo comum |
| Ritual disponível no dia após concluí-lo | Sim | Não | Bloqueado pela flag de conclusão |

- **t1** condiciona o carimbo e o item a `wb:fr:zurueck`, gerada por `setIfDemonstrated`. Glosa seguida de resposta correta e reabertura no mesmo dia deram zero carimbos. A produção autônoma no dia seguinte do jogo carimbou nos três níveis. O roteiro calcula recomendações a partir do perfil e preserva a escolha do jogador. Em cópia do pacote na memória, o validador aceitou carimbo e item em `consequences`, e o motor pagou por clique nessa cópia. É uma brecha de validação a fechar dentro da t5. Nos dados entregues, o clique do arco ainda soma 6 XP geral via `src/core/game.ts`. O XP do RPG é separado do perfil linguístico, mas é recompensa pela ação assistida.
- **t2** protege o prêmio da Klara na semana 1 e calcula apoio de alemão e francês separadamente. Em Estrasburgo, clicar em *J’ai une lettre de Joris* no diálogo legado de Henri gera `pista:henri`. O avaliador passa a contar um carimbo na semana 9 com zero demonstrações em francês. O mesmo cálculo aceita `mosaik:c2` na semana 3 e `henri:c2` na semana 12 isoladamente. A causa está em `flagsEvidencia.some(...)` em `src/core/roteiro.ts`, alimentado com flags narrativas no JSON.
- **t3** grava `roteiro:virada1` e `roteiro:carimbo1` e concede 25 XP explícitos em `consequences`, mesmo quando `setIfDemonstrated` retém `roteiro:virada-prova`. Isso aparece no Percurso e fecha o retorno a Jonas. O teste de erro seguido de resposta corrigida aceita o carimbo entregue por esse caminho. O perfil em si mantém a distinção de canal.
- As três permitiram alcançar a cena em A1, A2 e B1. A t1 usa produção, virada e diferença entre exposição e demonstração para orientar apoio e próximo passo. A t2 também usa vocabulário vencido e mantém perfis por língua. A t3 escolhe o nível principalmente por contagem acumulada de demonstrações. As três têm seis `.mp3` em disco e a semana nova é textual. A t2 distingue áudio ambiental de escuta avaliável. A t1 chama de `escuta-identificar` quatro exposições futuras que têm áudio ambiental, sem resposta observável. A t3 marca escuta futura e a deixa fora da fatia.

### 3. Primeiro arco, régua e arquitetura

Os três mapas têm 12 semanas. A S01 é a fatia nova integrada via `loadStoryletPack` em Freiburg e os demais roteiros descrevem o ano de estrada. As cenas A1, A2 e B1 de cada pacote passaram pela régua lexical e pela verificação de currículo. Veja os resultados dos comandos completos na evidência do parecer.

| Medida | t1 | t2 | t3 |
| --- | ---: | ---: | ---: |
| Nós de diálogo novos por nível | 7 | 7 | 3 |
| Desafios versionados da fatia | 4 | 3 | 1 |
| Linhas de `src/core/roteiro.ts` | 343 | 846 | 226 |
| Dois JSONs de produção, em bytes | 89.455 | 108.000 | 44.178 |
| Maior JS do app após gzip, em kB no log de build | 777,89 | 785,66 | 774,22 |

- **t1** concretiza a diferença de complexidade nas perguntas e explicita no JSON que S02–S12 são planejadas. O pacote preserva os encontros anteriores nos testes. Flags `wb:*` dedicadas preservam a origem dos carimbos futuros. A mesclagem de capítulos em `src/core/storylets.ts` afeta o carregador comum e merece regressão com capítulos da base e do pacote.
- **t2** usa alemão idiomático no contexto da encomenda e testa os três caminhos completos. O motor tem 846 linhas e contém tratamento especial por identificador da semana 1. As semanas seguintes dependem de referências ao conteúdo legado e precisam de auditoria de origem das flags antes de computar carimbos.
- **t3** tem o menor motor e constrói uma fatia curta com a inversão de papel. O catálogo dá nomes a ações de semanas futuras com `nos: []`. A validação passa pelo esquema, mas a recompensa da única virada jogável contraria o texto e o comportamento prometido. Corrigir exige alinhar as consequências, a modalidade, o avaliador e os testes.

### 4. Experiência observável no Percurso

| Medida na primeira abertura | t1, 390×844 / 1280×800 | t2, 390×844 / 1280×800 | t3 |
| --- | --- | --- | --- |
| Semana atual antes de rolar | Sim / sim | Sim / sim | Sem medida textual disponível |
| Lista das semanas em alturas do painel | 1,08 / 1,17 | 0,59 / 0,50 | Sem medida textual disponível |
| Aba completa em alturas do painel | 5,18 / 5,19 | 1,57 / 1,43 | Sem medida textual disponível |
| Alvo menor que 44 px ou estouro horizontal | 0 / 0 | 0 / 0 | CSS prevê 44 px, sem medida textual disponível |
| HTML do trecho em Freiburg, bytes / controles `button` | 14.499 / 8 | 24.419 / 9 | 8.930 / 0 |
| Mediana por render em Node | 0,187 ms | 0,498 ms | 0,073 ms |

A t1 põe o próximo encontro no cartão, tem botões para encontrar moradores e distingue preparação de atividade jogável. O bloco some em Estrasburgo porque `src/main.ts` consulta o catálogo de roteiros pelo idioma atual e só há entrada `de`. A t2 mantém o roteiro nas duas margens e recolhe as lições do currículo, o que reduz a rolagem. Seu rótulo “Livre” também aparece em semanas sem arco novo jogável. A t3 usa 12 semanas recolhíveis e deixa as lições acessíveis, mas o roteiro de Freiburg aparece em outros percursos e o trecho gerado só indica o próximo encontro em texto.

As medidas de viewport vêm dos relatórios textuais das candidatas, que usaram condições distintas de carregamento. A t1 escondeu transição/canvas na rodada final e a t2 bloqueou os GLBs. Nesta revisão, a verificação independente se limitou a HTML, CSS e testes sem navegador. As medianas medem geração de HTML em CPU compartilhada e não estimam FPS. Fontes por SHA em `docs/evidencias/issue-1071/medidas.md` e `docs/evidencias/issue-1072/medidas-ui.json`.

### 5. Decisões para o Caio

- **t1 apresenta cinco decisões.** A ordem mercado → caminhos → oficina tem motivação didática e reaproveita cenas existentes. A sugestão de apoio só no Percurso preserva a conversa. A escolha de B1 entre Freiburg e a fronteira e a ordem dos lotes de áudio têm impactos claros. A opção de premiar a segunda tentativa assistida precisa sair da lista de escolhas.
- **t2 apresenta oito decisões.** A cadência por marcos, a transição para o *du* e o recolhimento do currículo descrevem efeitos concretos para quem joga. Três opções ainda tratam como abertas regras fixas do contrato, ao admitir auxílio como domínio, conclusão como evidência ou nível único para alemão e francês.
- **t3 apresenta seis decisões.** Usar o relógio do jogo e pôr o carimbo em cena com um morador são opções claras. O viajante que espelha o jogador serve ao clímax de B1. Carimbo automático por conclusão deve sair das opções.

## Ajustes cirúrgicos para a t5

1. **Blindar a recompensa na t1.** Cobrir `consequences.setFlags` e `consequences.reward` no validador. Usar o regime `rewardOnly` nas novas cenas quando couber, com teste de clique, glosa, erro, retorno e produção autônoma em A1/A2/B1. Conferir que o carimbo e a experiência explícita só chegam com prova, inclusive ao restaurar o save, e que a fusão de capítulos conserva os encontros do MVP.
2. **Manter o Wanderbuch visível ao atravessar o Reno.** Aproveitar da t2 o mesmo percurso nas duas cidades com evidência por idioma, preservando a distinção entre semana jogável e planejada. No reencontro sugerido, mostrar apenas palavras com fala `rev:` ativa no destino. A palavra vencida *die Apotheke* fez a t1 mandar à Seidel para uma fala de *Brezel*, sem gerar flag `rev:`.
3. **Explicitar o que a semana avalia.** Chamar os quatro clipes futuros de áudio ambiental enquanto houver só exposição. Deixar a escuta ativa planejada até existir áudio da atividade e resposta verificável. Trocar “segunda tentativa com ajuda” pela decisão real de como convidar a uma nova tentativa autônoma.

Para o próximo playtest, vale comparar o convite tardio do Opa com o quadro mais cedo da t2. O currículo recolhível da t2 é uma opção se o Percurso ficar longo. A ideia da t3 que merece registro é fechar o ano ensinando a um viajante novo a primeira palavra difícil.

## Verificação e evidências

Checkouts locais dos SHAs das três candidatas, a partir da mesma base. Foram executados `npm run lexico`, `npm run curriculo -- --checar`, `npm run check` e `npm run build` em cada uma. Na branch da avaliação, `npm run check && npm run build` foi executado uma vez. As três candidatas e a verificação final retornaram código 0. O Vitest registrou 5.946 testes passando na t1, 5.935 na t2 e 5.937 na t3. O verde da suíte coexistiu com os desvios de evidência reproduzidos acima.

- Status, tempos, contagem de testes e trechos dos validadores em `docs/evidencias/issue-1091/comandos.md`.
- Provas reexecutáveis e resultados em `docs/evidencias/issue-1091/reproducao.md`, `docs/evidencias/issue-1091/t1-percurso.jsonl`, `docs/evidencias/issue-1091/t2-percurso.jsonl` e `docs/evidencias/issue-1091/t3-percurso.jsonl`.
- Casos de carimbo legado, retomada real e lacunas da t1 em `docs/evidencias/issue-1091/t2-marco-legado.jsonl` e `docs/evidencias/issue-1091/t1-limites.jsonl`.

## Riscos, limites e preview

- A autoria de S02–S12 e as gravações futuras ficam fora da fatia jogável do torneio. A prova do microfone e a reação de quem joga ficam para a revisão humana. Os números de interface cobrem as condições descritas pelos relatórios textuais.
- A avaliação usou o contrato e as skills locais, o dossiê e as referências Git disponíveis no container. O vault privado estava fora do acesso desta execução. Este parecer é o handoff da escolha para o orquestrador.
- Preview proposto para a vencedora, a publicar pelo orquestrador. Disponibilidade não verificada. [Freiburg, proposta t1](https://idiomas.mnrs.com.br/jogo-preview/issue-1071/?cidade=freiburg&nivel=A1)
- Na revisão humana em 390×844 e 1280×800, conferir se o próximo passo aparece ao abrir **Meu progresso → Percurso**, se “onde praticar” chega ao morador e se as semanas futuras são distinguíveis. Jogar a virada do Opa em A1 e B1, voltando após usar ajuda, e verificar se a mudança de papel dá vontade de visitar a oficina de novo.

## Pendências para o backlog

- [ ] Fechar a brecha de carimbo por consequências e o XP geral por escolha assistida nos novos nós (`src/core/roteiro.ts`, `src/core/game.ts`, `src/content/data/freiburg-roteiro-arco1.json`). Exige alteração na vencedora e testes na t5.
- [ ] Preservar o percurso em Estrasburgo e ligar a recomendação de reencontro à fala que o jogador consegue encontrar (`src/main.ts`, `src/content/roteiro.ts`, `src/core/roteiro.ts`). Exige fiação e regressão de viagem e save na t5.
- [ ] Distinguir áudio ambiental de avaliação de escuta com resposta no catálogo e explicitar o retorno após ajuda nas decisões (`src/content/data/roteiro-a1-b1.json`, `docs/roteiro-aprendizado.md`). Exige revisão da vencedora na t5.
- [ ] Autorar itens B1 no currículo de alemão (`src/content/curriculo/de.ts`) para dar norte próprio às semanas 9–12. A t1 declara a lacuna e usa itens A2 para aquelas tarefas. A expansão do currículo exige autoria própria.
