# Evidências — #1141 (r3r3t1 da #1070)

Correção dos dois documentos que ainda apontavam para a origem do renome do dado de Freiburg, e leitura focal do escopo vigente. Código, UI e ativos não entram neste patch. Sem navegador.

## Documentos

- [`docs/missoes/issue-1070/crivo-e-finalistas.md`](../../missoes/issue-1070/crivo-e-finalistas.md) §4: o link e o rótulo passam a ser `src/content/freiburg-prototipo-pedagogia.ts`.
- [`docs/evidencias/issue-1138/README.md`](../issue-1138/README.md): descreve os arquivos em uso. Os logs da #1138, da #1135 e as capturas da #1099 ficam como evidência da rodada de origem e não foram reescritos.

## Escopo vigente

A lista que o gate deve carregar está em [`lista-efetiva.txt`](lista-efetiva.txt). Ela sai do diff integrado `merge-base(origin/main, HEAD)..HEAD` com `git diff --name-status --find-renames`: renome entra só pelo destino; arquivo apagado no intervalo não é alvo. Entram também os alvos de runtime do contrato que o diff não altera (`package.json`, `src/core/rev.ts`, `src/core/metas.ts`, `src/core/types.ts` e as árvores `src/core`, `src/content`, `src/ui`) e os arquivos desta pasta.

No histórico das partes há uma origem de renome e quatro caminhos que existiram e foram removidos de propósito. Nenhum dos cinco está na lista vigente. A lista renderizada no corpo da revisão #1140 e a causa `dados-aceite-incompletos` de 2026-12-20 ainda acumulam essa origem: a união gravada por parte, não o diff integrado.

## Leitura focal (modo verificação)

O scanner do executor não está neste container (`/dados/agente` ausente; não há binário de gate no `PATH`). A leitura abaixo repete a operação do gate: `git cat-file -e <árvore>:<caminho>` para cada item da lista, sem publicação, merge ou deploy.

- [`leitura-focal.log`](leitura-focal.log): todos os caminhos da lista resolvem. Exit 0.
- [`prova-alvo-ausente.log`](prova-alvo-ausente.log): a mesma leitura com um alvo obrigatório inexistente (`src/content/__alvo_obrigatorio_ausente__.ts`) sai 1.
- [`busca-nome-removido.log`](busca-nome-removido.log): a busca pelo nome removido na documentação em `docs/`, na lista efetiva e nos arquivos de evidência do gate desta pasta devolve 0.
- [`alvo-21-testes.log`](alvo-21-testes.log): `npx vitest run src/core/prototipo-pedagogia.test.ts --reporter=verbose`, 21/21, exit 0.
- [`check.log`](check.log) e [`build.log`](build.log): `npm run check` e `npm run build` no commit `8304da6e6115ea62a11c7cf7fc9e02d7a999661a`. Check: 336 arquivos, 5946 passaram, 1 falha esperada, 4 pulados (5951), exit 0. Build: exit 0. Estes logs são a saída dessa rodada; o SHA que os contém é reconferido fora do Git.

## Operação impedida

Atualizar a fonte do escopo da #1070 no Mission Control (replanejamento já emitido nesta rodada, ou gravar a lista regenerada no executor) não foi possível daqui: `POST` na API de comentários do GitHub respondeu 401 e o diretório do executor não está montado. O dado que continua chegando ao gate, até essa gravação, é a lista acumulada das partes antigas (a que a #1140 renderizou), que ainda inclui a origem do renome. O PR #1131 segue aberto. Esta parte não faz merge nem deploy.
