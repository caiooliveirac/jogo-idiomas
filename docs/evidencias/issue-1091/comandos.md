# Issue #1091 · Verificações por checkout

Base `fb3915f672711b3783fd848af41c42d37b153d2d`. Node `v24.23.0`, npm `11.21.3`, Vitest `5.1.2`. Worktrees isoladas para cada candidata com as mesmas dependências. Os comandos pesados foram executados em sequência no container compartilhado. Os tempos são de parede, úteis para reproduzir a execução. Nenhum comando abriu navegador.

## Códigos de saída e tempos

| Checkout | `npm run lexico` | `npm run curriculo -- --checar` | `npm run check` | `npm run build` |
| --- | --- | --- | --- | --- |
| t1 | 0 · 2,43 s | 0 · 1,68 s | 0 · 432,06 s | 0 · 23,95 s |
| t2 | 0 · 2,94 s | 0 · 1,90 s | 0 · 422,50 s | 0 · 21,93 s |
| t3 | 0 · 2,52 s | 0 · 1,73 s | 0 · 423,19 s | 0 · 20,03 s |

## Saídas relevantes

### t1 · `1aac2285efa3e9decf2df5ca8eeb08eb9e870229`

```text
freiburg A1: 109 cenas, 925 falas, 5.8 palavras/fala, 99.3% na faixa do nível · palavras-alvo em uso: 105, em um lugar só 1, nunca ditas pelo jogador 6
freiburg A2: 109 cenas, 926 falas, 8.7 palavras/fala, 99.1% na faixa do nível · palavras-alvo em uso: 110, em um lugar só 1, nunca ditas pelo jogador 2
freiburg B1: 109 cenas, 929 falas, 11.5 palavras/fala, 99% na faixa do nível · palavras-alvo em uso: 109, em um lugar só 0, nunca ditas pelo jogador 3
Nós novos: dentro da régua.
matriz do currículo em dia
Test Files  336 passed (336)
Tests  5946 passed | 1 expected fail | 4 skipped (5951)
Duration  413.49s (tests 82%, import 16%, transform 2%)
lista-alvo de A1: em dia
lista-alvo de A2: em dia
Roteiro roteiro-de-a1-b1 validado: 3 arcos · 12 semanas · erros: 0
=== VALIDAÇÃO DE ENTREGA: PASS ===
dist/assets/main-DK9pxQop.js                                 16.06 kB │ gzip:   6.70 kB
dist/assets/main-Cim2Pw8J.js                              2,740.65 kB │ gzip: 777.89 kB
✓ built in 2.78s
dist-server/conversa.mjs             5,873.42 kB │ gzip: 1,401.71 kB
✓ built in 1.35s
```

### t2 · `4cfd0efbb18b3623b45c8d7fd0d2df4632bebea7`

```text
freiburg A1: 109 cenas, 912 falas, 5.8 palavras/fala, 99.3% na faixa do nível · palavras-alvo em uso: 102, em um lugar só 1, nunca ditas pelo jogador 5
freiburg A2: 109 cenas, 914 falas, 8.6 palavras/fala, 99.1% na faixa do nível · palavras-alvo em uso: 107, em um lugar só 1, nunca ditas pelo jogador 1
freiburg B1: 109 cenas, 916 falas, 11.3 palavras/fala, 99% na faixa do nível · palavras-alvo em uso: 106, em um lugar só 0, nunca ditas pelo jogador 2
Nós novos: dentro da régua.
matriz do currículo em dia
Test Files  336 passed (336)
Tests  5935 passed | 1 expected fail | 4 skipped (5940)
Duration  403.32s (tests 82%, import 16%, transform 2%)
lista-alvo de A1: em dia
lista-alvo de A2: em dia
Roteiro A1→B1 validado: 3 arcos · 12 semanas · 2 cidades · 11 viradas semGlosa · 6 MP3 reais (12 escutas aguardando gravação)
=== VALIDAÇÃO DE ENTREGA: PASS ===
dist/assets/main-OHf5MiLd.js                                 16.06 kB │ gzip:   6.70 kB
dist/assets/main-DXiTCGG5.js                              2,767.06 kB │ gzip: 785.66 kB
✓ built in 2.40s
dist-server/conversa.mjs             5,864.84 kB │ gzip: 1,399.83 kB
✓ built in 879ms
```

### t3 · `820e2dc1b4cb35149e7d9ae0da68efab0bec858b`

```text
freiburg A1: 105 cenas, 895 falas, 5.7 palavras/fala, 99.3% na faixa do nível · palavras-alvo em uso: 102, em um lugar só 1, nunca ditas pelo jogador 5
freiburg A2: 105 cenas, 897 falas, 8.5 palavras/fala, 99% na faixa do nível · palavras-alvo em uso: 107, em um lugar só 1, nunca ditas pelo jogador 1
freiburg B1: 105 cenas, 899 falas, 11.2 palavras/fala, 98.9% na faixa do nível · palavras-alvo em uso: 106, em um lugar só 0, nunca ditas pelo jogador 2
Nós novos: dentro da régua.
matriz do currículo em dia
Test Files  336 passed (336)
Tests  5937 passed | 1 expected fail | 4 skipped (5942)
Duration  407.98s (tests 83%, import 15%, transform 2%)
lista-alvo de A1: em dia
lista-alvo de A2: em dia
Roteiro A1→B1 validado: 12 semanas
=== VALIDAÇÃO DE ENTREGA: PASS ===
dist/assets/main-DueSBGtt.js                                 16.06 kB │ gzip:   6.70 kB
dist/assets/main-IdGMKHtS.js                              2,727.71 kB │ gzip: 774.22 kB
✓ built in 2.19s
dist-server/conversa.mjs             5,840.59 kB │ gzip: 1,394.72 kB
✓ built in 759ms
```

## Gate da branch de avaliação

Executado uma vez na branch `agente/1091-comparar-as-3-propostas-de-roteiro-a1b1` com `npm run check && npm run build`. Base de integração `origin/mission/1068` no SHA acima.

Saída da cadeia e tempo total: 0 · 422,92 s.

```text
Test Files  335 passed (335)
Tests  5925 passed | 1 expected fail | 4 skipped (5930)
Duration  385.53s (tests 81%, import 16%, transform 2%)
lista-alvo de A1: em dia
lista-alvo de A2: em dia
=== VALIDAÇÃO DE ENTREGA: PASS ===
dist/assets/main-BeUTkG3Y.js                                 16.06 kB │ gzip:   6.70 kB
dist/assets/main-DHUnO-hZ.js                              2,711.13 kB │ gzip: 769.13 kB
✓ built in 2.44s
dist-server/conversa.mjs             5,818.05 kB │ gzip: 1,390.29 kB
✓ built in 875ms
```

`git diff --check` passou nas três diferenças contra a base. A busca por marcadores literais de placeholder nos seis JSONs do roteiro não encontrou ocorrências.
