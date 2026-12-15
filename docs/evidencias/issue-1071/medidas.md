# #1071 · Medidas da aba Percurso (Meu progresso)

Chromium headless (Playwright), WebGL por software (sem GPU), servidor de desenvolvimento do Vite, `?cidade=freiburg&nivel=A1`, save vazio.
"Antes" = a mesma aba com o bloco do roteiro removido do DOM (o render anterior era só `renderPercurso`). FPS não medido: o roteiro é HTML estático no Caderno, e o WebGL por software não representa o aparelho.

### Celular 390×844 (iPhone, toque, DPR 2)

Jogo carregou antes de abrir o Caderno: não (a camada #transicao foi escondida só para a captura). Canvas 3D escondido para a captura: não.

| Medida | Antes (Percurso sem roteiro) | Depois |
|---|---|---|
| Área visível do Caderno (px) | 707 | 707 |
| Altura total da aba (telas) | 3.29 | 5.17 |
| Cabeçalho do roteiro visível sem rolar | — | sim |
| Cartão da semana atual visível sem rolar | — | sim (termina em 647px) |
| Lista das 12 semanas (telas) | — | 1.08 (meta ≤ 3) |
| Estouro horizontal | não | não |
| Alvos de toque < 44px | 0 de 148 | 0 de 20 (só no roteiro) |

### Desktop 1280×800

Jogo carregou antes de abrir o Caderno: sim. Canvas 3D escondido para a captura: sim (o WebGL por software travava o screenshot; o Caderno não depende dele).

| Medida | Antes (Percurso sem roteiro) | Depois |
|---|---|---|
| Área visível do Caderno (px) | 607 | 607 |
| Altura total da aba (telas) | 3.14 | 5.19 |
| Cabeçalho do roteiro visível sem rolar | — | sim |
| Cartão da semana atual visível sem rolar | — | sim (termina em 637px) |
| Lista das 12 semanas (telas) | — | 1.17 (meta ≤ 2) |
| Estouro horizontal | não | não |
| Alvos de toque < 44px | 0 de 148 | 0 de 20 (só no roteiro) |

Capturas: mobile-percurso-antes.jpg, mobile-percurso-depois.jpg, mobile-semanas-depois.jpg, desktop-percurso-depois.jpg.
