# Evidências — #1128 (cor1 da #1070): ajuda visível sem registro não infla `demonstrado`

## O defeito (bloqueador B1 da revisão)

`src/ui/conta-palavra.ts` punha no campo A1 o placeholder `Ex.: Eine Tüte, bitte.`, que está em
`producoesCertas` A1 (`src/content/freiburg-contas.ts`). Copiar o que estava escrito no campo chegava a
`tentarQuitarConta` com `tentativas = 0` e `assistsRodada = []`: `quitada-limpa`, `scoreEvidence(...).demonstrado = 1`
e `review(..., 'recuperou')` em `vocab.ts`.

O código mostrava a resposta em mais três lugares sem registrar ajuda. Achei esses três ao conferir o caminho:

| Onde | O que aparecia | Efeito |
|---|---|---|
| Margem do Caderno (`renderContaMargemHtml`) | `Bäckerei Hug · die Tüte` antes de abrir; `Devo a Frau Hug: die Tüte` com a conta aberta | o botão da margem abre a lousa: copiar = `demonstrado = 1` |
| Entrada vazia | `falaReformaDe` diz "Das heißt: eine Tüte" e **não** conta tentativa | digitar em seguida = `firstTry = true`, `demonstrado = 1` |
| Abrir a lousa | `saveWord(saved: true)` punha "die Tüte" em "Para dizer de novo", na mesma página da margem | cola no Caderno antes de qualquer tentativa |

## A correção

- O placeholder agora é neutro: `Escreva aqui em alemão`, tirado de `nomeIdioma(lang)`, sem exemplo.
- `notaMargemConta(def, estado, level)` fica em `src/core`. Com a lousa aberta, a margem copia só o risco de giz do nível (`die T___`, `Ich hätte gern ___.`, `—`). O termo só aparece depois de quitada. Isso vale também para saves antigos que gravaram o termo.
- `marcarRevelacaoNaRodada` atua quando a fala do morador mostra a forma (vazio, erro plausível, ponte PT ou reformulação): a rodada ganha `glosa`. Digitar em seguida vira `exposicao-assistida` e a lousa continua aberta. Na visita seguinte a rodada recomeça limpa, mas não conta como 1ª tentativa (P-26).
- Ao abrir a lousa, a palavra entra na fila única com `saved: false` e `heard: false`. Ajuda, tentativa ou quitação põem `saved: true`.
- `validarContaDef` recusa dado cuja lousa, situação (DE/PT, dono e transferência), entrega ou nomes já trazem a resposta antes da ajuda. A comparação usa `textoEntregaResposta`: palavra inteira na chave do motor (`answerKey`), por caractere em ja/zh.

## Testes

`src/core/prototipo-pedagogia.test.ts` (16 testes; 12–16 novos, 9 e 11 ajustados):

- **12**: nada antes da ajuda entrega a resposta: placeholder, cartão inteiro (texto e atributos), A1/A2/B1, dono e transferência, sem estado e com conta aberta, além da margem do Caderno (antes, aberta e save antigo). O mesmo teste prova que o detector não é vazio: a resposta aparece só dentro do bloco `conta-ajuda`.
- **13**: caminho do jogador. Copiar o placeholder A1 renderizado dá `demonstrado = 0`, não quita e deixa o perfil `escrita.demonstrado = 0`. A recuperação real num jogo novo continua dando `demonstrado = 1`.
- **14**: em A1/A2/B1, vazio, Käse, ponte PT e ruído revelam a forma e põem `glosa` na rodada. A cópia logo depois vira `exposicao-assistida`; a visita seguinte quita com `demonstrado = 0`.
- **15**: abrir a lousa não põe a palavra em `dueWords` nem soma `heard`. Ajuda ou tentativa põem.
- **16**: `validarContaDef` recusa lousa ou situação que entrega a resposta; ja usa busca por caractere.

### Prova de regressão (o teste pega o defeito)

Pus de volta só o placeholder antigo e rodei `npx vitest run src/core/prototipo-pedagogia.test.ts`:

```
× 12. nada que aparece antes da ajuda entrega a resposta ...
× 13. caminho do jogador: copiar o placeholder A1 não quita nem gera demonstrado ...
AssertionError: placeholder A1/hug: "Ex.: Eine Tüte, bitte.": expected 'tüte' to be null
AssertionError: placeholder copiado: "Ex.: Eine Tüte, bitte.": expected 1 to be +0 // Object.is equality
Tests  2 failed | 14 passed (16)
```

Com a correção: `Tests  16 passed (16)`.

### Testes vizinhos

`npx vitest run` nos 30 arquivos de teste que citam conta, painel, `freiburg-sem-glosa` ou `seguranca-paineis`, mais `src/core/vocab.test.ts`:
`Test Files 31 passed (31) · Tests 510 passed | 1 skipped (511)`.

### Verificação completa

Ver `check.md`, ao lado.
