# Sondas independentes — #829

Base t1: `84d6746f`. Código e asserções executáveis: `src/core/casamento.test.ts`.

## Varredura de escolhas reais
Comando: `npx vitest run src/core/casamento.test.ts --silent=false`.
Cada sonda exige identidade da escolha, não apenas o mesmo valor de `ok`.
Cenas de A1, A2 e B1 com pelo menos uma escolha certa e uma errada;
excluídas cenas condicionadas a flags/skills ou com opções textualmente duplicadas.
Para cada escolha, forma normalizada sem pontuação (vírgulas de CJK incluídas);
para cada escolha com núcleo lexical, acrescenta também cortesia.

| Cidade | Idioma | Sondas |
|---|---|---:|
| Freiburg | de | 1.223 |
| Strasbourg | fr | 1.285 |
| Dublin | en | 354 |
| Kyoto | ja | 1.047 |
| Xi'an | zh | 492 |
| Cairo | arz | 276 |
| **Total** | | **4.677** |

Todas passaram. A suíte também testa seis cenas selecionadas nos três níveis,
com entrada vazia, pontuação, cortesia sem contexto, lixo e evidência real
de cópia vs. variante autoral declarada (inclusive fala).
Uma resposta de opção explicitamente oferecida que seja apenas uma fórmula
de cortesia continua válida por igualdade exata; não se aplica fuzzy a
cortesia sem núcleo, para não confundir um agradecimento com uma ação.

## Achados
- `sayFree` usava buscas independentes e retornava o primeiro `producoes`
  antes de conferir opção visível; também ignorava o desempate em conflito.
  Agora toda decisão passa por `matchChoice`.
- O ramo de resposta não reconhecida marcava `producaoPropria: true`,
  inclusive lixo/cópia de fala. Corrigido para false.
- A opção curta da padaria A1 aceitava `Ich möchte eine Brezel` declarada,
  mas rejeitava `Ich möchte gerne eine Brezel, bitte`. Normalização da
  construção redundante em alemão, sem retirar gern globalmente.
- A cobertura supostamente integral de `producoes` contava prefixos
  parciais; agora exige igualdade de tokens de conteúdo.
- Fórmulas de agradecimento japonesas e chinesas eram conteúdo; agora são
  cortesia. A posição sintática de 请 fica preservada (erro real de Su Jing).
- Equivalência de formas visíveis com acentos/cortesia preserva tokens
  estruturais e ordem; fórmula francesa é colapsada sem apagar il/vous.
- Vocativo árabe podia engolir palavra após pontuação; regex preserva
  fronteira, e ar-EG é normalizado pelo mesmo resolvedor de idioma.
- Sequência de apóstrofos não é texto; chave sem letras/números é rejeitada.

## Comandos focais
- `npx vitest run src/core/casamento.test.ts`: 82/82 verdes.
- Sete suítes da tarefa (casamento, Strasbourg 7 e 10, Xi'an fios 4,
  Kyoto lição 6, Cairo 8 e 5): 268/268 verdes durante a iteração,
  antes das últimas sondas adicionais.
