# Meu progresso: prova no navegador (07/12/2026)

Roteiro: `prova.mjs` (Playwright, Chromium headless) e `adaptacao.mjs` (duas contas de teste pela API).
Resultado bruto: `resultados.json`. Rodado sobre o jogo em dev (Vite) com `/jogo/api` no serviço da conversa local,
dados numa pasta de teste, sem chave de modelo (o servidor responde pelo motor local).

**Ambiente de medição:** MacBook Pro (Apple M5, 16 GB), macOS 26.5, Chromium 156 headless com GPU (Metal),
viewport 360×740 @2x com toque (desktop: 1280×800). O jogo 3D continua desenhando atrás do Caderno durante a medição.
Tempos medidos dentro da página com `performance.now()`.

## Escala: 5.000 entradas num idioma (só para o teste)
| Medida | Valor |
|---|---|
| Entradas semeadas na conta de teste (25 pedidos de 200) | 5000 em 772 ms |
| Espelho no aparelho (índice inteiro + ponta da janela) | 755 KB no localStorage |
| Primeira abertura neste aparelho (liga à conta e baixa o índice, rede local) | 184 ms |
| Abrir o Caderno (índice já no aparelho) | 6.1 ms |
| Abrir o Repertório (toque até a lista pronta) | 9.6 ms |
| Busca na coleção inteira, por tecla (20 amostras) | mediana 0.2 ms, máximo 0.4 ms |
| Linhas montadas | 20 de 5000 (Página 1 de 250 · 5000 itens) |
| Elementos no Caderno inteiro | 189 |

Item do fim da coleção: a busca `wort0000` acha `Wort0000 | palavra de teste 0 | sozinho`. Pela paginação, com busca "wort" e filtro
"Sozinho": `Página 84 de 84 · 1667 itens`, rolagem 249 px; abre a ficha, pratica, volta duas telas:
busca, filtro, página, rolagem e foco iguais (`voltar.igual = true`).

## Passeio em 360 px (conta nova)
Escreve "Ohne Milch, bitte" ao Nico → Meu progresso → O que consigo fazer → **Pedir uma bebida** (sozinho) →
«Ohne Milch, bitte» com Nico, por escrito, sem ajuda → expressão **Ohne Milch** → Tentar em outra situação
(cena real: "Mit Milch oder ohne?") → responde → retorno "com apoio (a forma estava na tela pouco antes)" →
Ver no histórico. Depois: revelar + copiar = apoio; histórico com 5 episódios; conta com 5 tentativas.

## Sem rede → sincroniza ao voltar; segundo aparelho
Pratica sem rede: "aguardando sincronização · 2 tentativa(s) na fila". Fecha a página. Reabre com rede, sem
abrir morador: fila vazia, as duas tentativas na conta, "sincronizado". Outro aparelho (0 episódios) liga pelo
código e passa a ver 4 episódios e a relação com o Nico.

## Escritas
Kyoto: busca `こん` acha `こんにちは`; campo de 17 px, `enterkeyhint`, sem maiúscula automática. Cairo: busca `شنطه`
acha `شنطة` (ة = ه), trecho e campo de resposta com `dir="rtl"` e `unicode-bidi: isolate`. Com a área visível
reduzida a 420 px (teclado aberto) o campo de resposta continua à vista.

## Adaptação (duas contas de teste, motor local)
Conta A escreve "Ohne Milch" numa prática do menu; na visita seguinte o Nico abre com
`Hallo! Einen Kaffee? / Wie trinkst du deinen Kaffee?`; "Wie bitte?" → `Mit Milch?`;
"Was ist das Fahrrad?" → `Das ist das Fahrrad.`.
Conta B, nova: `Hallo! Einen Kaffee? / Mit Milch?`.
