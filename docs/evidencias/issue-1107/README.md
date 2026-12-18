# Evidências · #1107 (correção rodada 1 da missão #1068)

Todas as evidências foram geradas sem navegador, pelo motor real e pelos testes. Para reproduzir: `XP_LOG=1 npx vitest run src/core/roteiro.test.ts` e `ALTURA_LOG=1 npx vitest run src/ui/trilha.test.ts`.

| Arquivo | O que prova |
|---|---|
| `xp.jsonl` | **(a)** XP medido no motor, em A1/A2/B1. Caminho guiado (clicar nas frases e na lacuna, depois sair) = **0**; antes eram 6, porque o motor dá +3 por escolha limpa. Caminho autônomo (digitar a pergunta sem glosa) = **20**, só do carimbo. |
| `validador.jsonl` | **(a)** Cópias em memória do mundo, reprovadas pelo `validarRoteiro`: carimbo, item ou XP por `consequences`; virada por `consequences`; `done` de capítulo igual à flag do carimbo; nó sem `rewardOnly`; `reward.xp` em escolha guiada. O roteiro real dá 0 erros. **(b)** Escuta sem resposta, ou contada como exposição, gera `escuta-sem-resposta`. |
| `escuta.jsonl` | **(b)** S02, S03, S05 e S08: cada escuta tem uma pergunta depois do áudio, com 3 opções. Conta como demonstrado. Um teste confere que a certa está na fala do mp3 (manifesto de vozes) e que as erradas não estão. |
| `strasbourg.jsonl` | **(c)** Em Strasbourg, `roteiroDaCidade` devolve o roteiro do alemão. Antes era `ROTEIROS.fr`, indefinido, e o bloco sumia. Com `flagsPorCidade`, o carimbo de Freiburg vem do progresso salvo: S01 aparece feita e a semana atual passa a S02. Só com as flags vivas, S01 voltaria a "aberta". |
| `altura.jsonl` | **(d)** Altura estimada da aba Percurso (roteiro + lições recolhidas) em 390×844 (painel de 707 px) e 1280×800 (607 px), em 3 estados. O fim do arco atual fica antes de rolar: 530–672 px. A aba inteira ocupa 1,15–1,19 tela; antes eram 5,18/5,19 na t1 e 1,57/1,43 na t2. |
| `testes.txt` | Os 58 testes de `roteiro.test.ts`, `trilha.test.ts` e `progresso.test.ts`, todos verdes. |
| `check.txt` | Resumo de `npm run lexico && npm run check && npm run build`: exit 0, 336 arquivos e 5963 testes, roteiro com 0 erros, `peso` ok, currículo em dia, build ok. |

## Como a altura foi estimada (premissas)

O estimador é `alturaEstimada`, em `src/ui/trilha.test.ts`:

1. Abre o HTML real da aba e tira o conteúdo de todo `<details>` fechado, deixando só o `summary`.
2. Soma as alturas bloco a bloco, com estas premissas:
   - fonte Nunito, com largura média de 0,55 em (0,58 em no negrito; 0,72 em no h3 em caixa alta com letter-spacing);
   - line-height 1,35;
   - `summary` com mínimo de 44 px e `.pg-botao` com mínimo de 48 px, como em `progresso.css`;
   - paddings, bordas e gaps tirados de `progresso.css`;
   - largura útil de 366 px no celular e 674 px no desktop.

É uma **estimativa**, não uma medida de pixel. A folga contra o painel é de 35 a 77 px (fim do arco atual). A aba inteira fica em ≤ 1,3 tela, e o teste reprova se passar disso.

## O que o dono deve olhar no preview (390×844 e 1280×800)

- **Meu progresso → Percurso:** o cabeçalho "Wanderbuch", o cartão da semana atual e as 4 semanas do arco atual aparecem sem rolar. Os outros arcos e "Lições do currículo (livres)" ficam numa linha cada e abrem com toque.
- **Sem rolagem horizontal:** os toques nas linhas são confortáveis.
- **Em Strasbourg, depois do carimbo do Opa:** o Percurso continua mostrando o roteiro, com S01 carimbada.
- **No arco do Opa:** clicar na lacuna não mexe na barra de XP; digitar a pergunta dá o carimbo com +20.
