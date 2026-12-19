# Evidências — #1135 (cor2 da missão #1070, rodada 2 de 3)

Achado da revisão: REQ-4 pedia `npm run check` e `npm run build` verdes **no SHA exato**, e isso nunca tinha sido confirmado. Esta rodada corrige um defeito real do motor (teto de 1 dívida por idioma corrompia o save), leva para `src/core` a lógica de visita que só existia no controlador da UI, testa o caminho do jogador ponta a ponta e roda a verificação completa no SHA do código.

## SHA verificado

`73c7d86c8cf37421011dde790dcea6319f98f955`: o commit com toda a mudança de código, testes e docs da missão. O commit seguinte só adiciona esta pasta (`docs/evidencias/**`, zona `livre`) e não toca código.

## Verificação completa (uma vez, no SHA acima)

| Comando | Saída | Exit | Duração |
|---|---|---|---|
| `npm run check` | [`check.log`](check.log) | **0** | 21:43:32 → 21:49:47 (vitest: 361 s) |
| `npm run build` | [`build.log`](build.log) | **0** | 21:49:47 → 21:50:06 |

Horários e exits: [`status-check-build.txt`](status-check-build.txt). Vitest no check: **336/336 arquivos, 5943 testes passando**, 1 falha esperada (`expected fail`, que já existia em `src/core/kyoto-fios-4-revisao.test.ts`, fora desta mudança) e 4 pulados. Os scripts de depois (peso, currículo, lista-alvo de/A2, validar-entrega, escala) também deram OK. O `git status` ficou limpo depois do build.

## Testes da fatia (alvo)

[`alvo-18-testes.log`](alvo-18-testes.log): `npx vitest run src/core/prototipo-pedagogia.test.ts --reporter=verbose`, **18/18**, exit 0.

- **17. teto por idioma**: com `die Tüte` aberta, uma 2ª lousa `de` (`das Brot`) não abre. Ajuda devolve `null`. Quatro tentativas (a palavra da outra conta, a certa, um erro e vazio) dão `teto-idioma` com `segue: true`. Não mudam contas, memória do NPC, perfil, vocabulário nem `memoryRevision`. `contaProxima` e a margem não oferecem a lousa barrada. Depois que a primeira conta é quitada, a segunda abre.
- **18. caminho do jogador ponta a ponta (A1/A2/B1, sem navegador)**: controle limpo (`demonstrado: 1`), depois o balcão da Hug, que passa por `contaProxima` → `visitarContaPalavra`, e um cartão sem a resposta. Em seguida vem o erro `Käse`, que não trava e mantém a afinidade, e a ajuda, que conta só como exposição. Depois a saída, o save/reload (`saveV` → `migrate` → `newGame`) e a transferência no Yilmaz, que quita sem `demonstrado`. Por fim, um segundo save/reload com o cartão quitado.

## Prova de que o teste 17 pega o defeito

As provas rodaram num worktree descartável em `/tmp`, sem mexer no repositório.

- [`prova-diff-sem-guarda-quitar.txt`](prova-diff-sem-guarda-quitar.txt) e [`prova-sem-guarda-quitar.log`](prova-sem-guarda-quitar.log): só a guarda de `tentarQuitarConta` foi removida, e o teste 17 falha com `expected { desfecho: 'quitada-limpa', … } to match object { desfecho: 'teto-idioma', … }`. Ou seja, sem a correção a 2ª lousa **quitava a conta aberta de outra palavra**.
- [`prova-diff-sem-guardas.txt`](prova-diff-sem-guardas.txt) e [`prova-sem-guardas.log`](prova-sem-guardas.log): as duas guardas foram removidas (quitar e ajuda), e o teste 17 falha já em `registrarAjudaConta`: `expected { …(7) } to be null`, porque a ajuda era gravada na conta errada.

Em ambos: 1 falhou, 17 passaram, exit 1.
