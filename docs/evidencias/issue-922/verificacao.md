# Evidências — issue #922 (parte r4t3 da missão #819)

Data: 2026-12-09. Branch: `agente/922-blindar-fallback-autoral-contra-repetica`. Commit da lógica: `e6245614`.

Sem captura de tela. O julgamento visual fica com o dono. Nesta rodada o navegador não foi aberto.

## Comandos

| Comando | Resultado |
| --- | --- |
| `npx vitest run src/core/conversa/conversa.test.ts src/core/conversa/dublin.test.ts src/core/conversa/ficha-derivada.test.ts src/ui/conversa-livre.test.ts` | 4 arquivos, 109 testes, exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm run zonas -- --base origin/mission/819 --zona motor` | exit 0. Com a lógica: `dentro da zona motor (2 arquivos)`. Com esta evidência (zona `livre`): `dentro da zona motor (3 arquivos)` |
| `npm run check` | exit 0. Vitest: 274 arquivos, 4438 passed, 1 expected fail, 1 skipped (4440). Duração 721,86 s |
| `npm run build` | exit 0. Cliente `built in 2.42s`. Servidor `dist-server/conversa.mjs` 4944,43 kB, `built in 832ms` |

## Casos que o teste trava

Entrada no modo local, sem modelo.

| Caso | Entrada | Resultado observado no teste |
| --- | --- | --- |
| Maeve, com as duas falas anteriores da cena | `Yes, I love it! What can you tell me about these monks?` | `limiteLocal: true`, `entendeu: false`, 1 balão de `FALAS_OCUPADO.en`, zero repetição de "Brilliant! The monks wrote it by hand, you know." e de "Do you like the manuscript?" |
| Segundo turno aberto, mesma memória mais o balão anterior | `And what about the history of the college?` | outra variante, sem repetir a anterior |
| Maeve | `What are the monks famous for?` | limite local; não devolve Book of Kells nem manuscript |
| Rónán | `What's good to eat around here?` | limite local; não devolve "This is the lake." nem fala de pato |
| Maeve | `What?` | sentido `não entendeu`, sem `limiteLocal` |
| Maeve | `What is` / `What's` / `Whats` / `What are` | limite local; não é "não entendi" e não aponta objeto |
| Rónán | `What's this?` e os outros demonstrativos da lista | aponta objeto (`This is the lake.` no turno 0); sem `limiteLocal` |
| Niamh / Maeve / Rónán | `What is the soda bread?` / `What's the Book of Kells?` / `What is the lake?` | objeto citado, sem `limiteLocal` |
| Maeve / Rónán / Aoife | nome, Hello, Thank you, Bye, `A cup of tea, please` | ramos determinísticos, sem `limiteLocal` |
| 6 idiomas | `zzzqqq` e de novo com a fala anterior em `ultimasFalas` | limite, `entendeu: false`, 1 balão, variante diferente; cumprimento do idioma não marca limite |

## Frase de abertura de cada idioma (variante 0)

- en: `Sorry, I can’t answer that well just now. Ask me again in a minute!`
- de: `Entschuldigung, das kann ich gerade nicht gut beantworten. Frag mich gleich noch einmal!`
- fr: `Désolé, je ne peux pas bien répondre à ça maintenant. Redemandez-moi dans un moment !`
- ja: `すみません、今それにはうまく答えられません。またあとで聞いてください。`
- zh: `不好意思，这个我现在答不好。过一会儿再问我吧。`
- arz: `معلش، مش قادر أجاوب على ده كويس دلوقتي. اسألني تاني كمان شوية!`

Cada idioma tem 3 variantes. `rom` vazio em en/de/fr e preenchido em ja/zh/arz. A glosa em português diz que não consegue responder bem agora e pede para perguntar de novo.
