# Medição mobile da viagem em página (#595 / parte #599)

Comando: `npm run build && node scripts/medir-viagem.mjs --json docs/evidencias/issue-599/medicao-mobile.json`
Perfil: `devices['iPhone 13']` (Playwright), uma página, **sem capturas de tela**.
GPU: **SwiftShader (WebGL por software, sem GPU no servidor)** — FPS e tempos são piso, não o do celular real.
Erros de console/página não tratados: **0**.

## Tempo até a 1ª interação (pedido → cena revelada) e memória ao chegar

| chegada | tipo | pronta (ms) | interação (ms) | tela só some após pronta+1º quadro | FPS chegada (3 s) | geometrias | texturas | programas | modelos no cache | cenas vivas |
|---|---|---|---|---|---|---|---|---|---|---|
| Freiburg (link direto) | frio | 17065 | 17781 | sim | 0,5 | 121 | 90 | 22 | 69 | 1 |
| Strasbourg | frio | 9138 | 9561 | sim | 0,7 | 67 | 53 | 20 | 29 | 1 |
| Kyoto | frio | 8798 | 9057 | sim | 0,7 | 60 | 61 | 17 | 25 | 1 |
| Freiburg (volta) | quente | 8144 | 8816 | sim | 0,5 | 127 | 125 | 22 | 69 | 1 |
| Cairo | frio | 4117 | 4490 | sim | 1,2 | 59 | 69 | 17 | 15 | 1 |
| Xi'an | frio | 4604 | 5214 | sim | 0,5 | 106 | 99 | 18 | 28 | 1 |
| Strasbourg (volta) | quente | 3719 | 4716 | sim | 0,7 | 77 | 111 | 20 | 27 | 1 |
| Freiburg (saldo 0) | quente | 5453 | 6960 | sim | 0,5 | 135 | 170 | 22 | 69 | 1 |

Leitura:
- **Nunca duas cidades**: `cenasVivas = 1` em todas as chegadas; o cache de modelos volta ao tamanho da cidade (Freiburg 69 → 69 → 69, Strasbourg 29 → 27).
- Geometrias e programas estabilizam (Freiburg 121 → 127 → 135; programas 22 → 22 → 22).
- **Texturas crescem** a cada visita (Freiburg 90 → 125 → 170): sobra textura fora dos materiais da cena (ambiente/céu/chão gerado/alvos do composer). Fica para a parte de render (t3) fechar; está registrada como limitação.
- Heap JS (Chromium, `performance.memory`): 300 MB → 450–495 MB no fim da sequência; com GC não forçado, é indicativo.
- Quente vs. frio: a revisita reaproveita o cache HTTP; o tempo dominante em SwiftShader é decodificar/subir a GPU, não rede. Não há espera imposta: a tela some no mesmo tique em que o 1º quadro fica pronto (teste `viagem quente` em `src/ui/transicao.test.ts`).
- FPS de chegada de 0,5–1,2 é do WebGL por software deste servidor; não representa o aparelho.

## Falha de rede (`page.route('**/*.glb', abort)`)

- Destino Kyoto com `.glb` abortado → estado `erro`, `#transicao` visível com **"Tentar novamente"** e **"Voltar para Freiburg"**.
- "Voltar" (rede restaurada) → `pronto` em Freiburg, vocabulário igual ao de antes.
- Nova falha para Xi'an → "Tentar novamente" com a rede de volta → `pronto` em Xi'an; `cenasVivas = 1`.

Números brutos: `docs/evidencias/issue-599/medicao-mobile.json`.
