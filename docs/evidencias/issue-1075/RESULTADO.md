# Evidências — issue 1075

Motor puro de cloze (`src/core/cloze.ts`) e feedback corretivo diagnóstico (`src/core/feedback-corretivo.ts`). Sem tela nova, sem navegador e sem imagens.

## Testes dos módulos

Comando: `npx vitest run src/core/cloze.test.ts src/core/feedback-corretivo.test.ts`

Resultado: 2 arquivos, 26 testes, exit 0 (17 no cloze, 9 no feedback).

O que fica provado:

- Acerto autônomo na 1ª tentativa: `scoreEvidence(res.evidence).demonstrado === 1` e `reviewOutcome === 'recuperou'` (palavra credita `vocabulario`; artigo credita `gramatica`). `review()` avança `intervaloDias`.
- `glosa`, `escolha-guiada`, `painel` ou `firstTry: false`: `demonstrado === 0` e `reviewOutcome === 'reconheceu-assistido'`. O intervalo do SRS não avança.
- Erro: `reviewOutcome === 'errou'`, `demonstrado === 0`, `exposicao === 0.3`. `review()` zera o intervalo.
- `schon` ≠ `schön`, `der` ≠ `die` ≠ `das`, letra trocada não passa. Caixa, espaço e pontuação de borda passam.
- Feedback da 1ª tentativa não contém a resposta completa. Na 2ª, `reformulacao` traz o recast e `revelouResposta === true`.
- Classificação em `de`, `fr` e `en`: vazio, artigo/gênero, acento/trema/ß, letra, palavra faltante, ordem e resposta distante.
- `validateModuleBoundary` nos dois módulos: nenhuma issue.

## Régua do repositório

| Comando | Exit | Resumo |
| --- | --- | --- |
| `npm run check` | 0 | tsc limpo; vitest 337 arquivos, 5951 passed, 1 expected fail, 4 skipped (5956); peso, currículo, lista-alvo, entrega e escala ok. Duração dos testes: 454,63 s. |
| `npm run lexico` | 0 | Nós novos: dentro da régua. |
| `npm run build` | 0 | Cliente e `dist-server/conversa.mjs` gerados. O aviso de chunk grande já existia; estes módulos não entram no bundle (nada os importa ainda). |

O “1 expected fail” é a linha final do vitest do `npm run check`. Nenhum teste novo está marcado para falhar.

## Suposições

- Modo `artigo` só em `de`, `fr`, `es`, `it`. Em inglês a lacuna de palavra inclui o artigo adjacente (`the apple`), mas não há exercício só de artigo.
- Artigo adjacente é o token imediatamente antes do núcleo. `de la` e `de l'` contam como um artigo. Adjetivo no meio (`die gute Brezel`) não é engolido.
- Não há lacuna se a frase é só o termo, se o alvo está dentro de composto (`Honig` em `Waldhonig`), se a forma está flexionada (`schöner`) ou se a única diferença é `ß`/`ss`.
- `producaoPropria` é false só com `escolha-guiada` ou `painel`. Glosa, repetir, devagar e seta continuam produção própria, mas o resultado da revisão é `reconheceu-assistido`.
- Aceitar usa `answerKey` (sem fuzzy). A distância e a dobra de acento só classificam o desvio.
- Elisão francesa fica `___école`, sem espaço inventado.
- Núcleo latino de uma letra não vira lacuna.

## O que o dono deve olhar

Não há preview: nada visível mudou. Quando estes motores forem ligados à cena, conferir:

1. `Ich möchte ___, bitte.` com pista “6 letras, começa com B”, sem mostrar Brezel.
2. `___ Waldhonig`: `den`/`einen` passam; `dem`/`die`/`das` não, e o texto pede o artigo sem entregá-lo.
3. `schön` não aceita `schon`.
4. Primeira tentativa livre errada não mostra a frase; a segunda pode mostrar o recast em `reformulacao`.
