# Evidências de verificação — Issue #727

## Escopo alterado
- `deploy/auto-publicar.sh` (zona `comum`): separação das etapas (`clone`, `npm_ci`, `check`, `build`, `ativar`), cabeçalhos `=== etapa: <nome> ===` em `ultimo.log`, lock portátil (`flock -n 9` no Linux/produção com fallback atômico via `mkdir` + limpeza segura no `EXIT` trap quando `flock` não existir no `PATH`), criação de `TMP` compatível com `TMPDIR` terminando em `/`, função autocontida `reportar_estado` (Node ESM inline via `node --input-type=module`) com sanitização defensiva (remoção de ANSI/`\r`, blocos `PRIVATE KEY` completos ou truncados, valores literais de variáveis sensíveis do ambiente excluindo variáveis não-sensíveis de CI, credenciais em URLs, headers `Authorization`/`Cookie`/`x-api-key`/`Bearer`/`Basic`, tokens conhecidos, JWTs, pares chave/valor sensíveis sem falso positivo em `passed:`/`Author:`, normalização de `$TMP/src/` para `<repo>/` e mascaramento de caminhos sensíveis incluindo prefixo `EACCES:/etc/jogo-idiomas/...` como `[CAMINHO_OCULTO]`), escrita atômica de `$ESTADO/estado.json` e `$ROOT/current/deploy-status.json`, e envio best-effort de status de commit ao GitHub (`curl` com `-K -` ou `gh api`, timeout <= 10s).
- `deploy/auto-publicar.test.ts` (zona `comum`): 17 testes end-to-end executando `deploy/auto-publicar.sh` real com repositório git bare local e stubs CommonJS isolados (compatíveis com Node 20/22/24+, git antigo ou novo, execução como root/CAP_DAC_OVERRIDE ou usuário comum, ambientes sem `flock`/`C.UTF-8` e GitHub Actions). Todos os tokens, chaves, blocos privados e JWT usados nos testes são gerados dinamicamente em tempo de execução (sem literais de segredo no código-fonte nem no histórico da branch).

## Comandos executados e resultados

### 1. Sintaxe Bash
```text
$ bash -n deploy/auto-publicar.sh
(exit 0)
```

### 2. Suíte dedicada de testes do publicador (padrão, sem detect-module, simulando CI e TMPDIR com `.env` e barra final)
```text
$ npx vitest run deploy/auto-publicar.test.ts
 ✓ deploy/auto-publicar.test.ts (17 tests) 4844ms
 Test Files  1 passed (1)
      Tests  17 passed (17)

$ NODE_OPTIONS="--no-experimental-detect-module" npx vitest run deploy/auto-publicar.test.ts
 ✓ deploy/auto-publicar.test.ts (17 tests) 4811ms
 Test Files  1 passed (1)
      Tests  17 passed (17)

$ CI=true GITHUB_ACTIONS=true GITHUB_TOKEN=stub_github_ci_valor GH_TOKEN=stub_gh_ci_valor \
  GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0='*' \
  GIT_AUTHOR_NAME=github-actions SSH_AUTH_SOCK=/tmp/ssh-agent.sock \
  NODE_OPTIONS="--no-experimental-detect-module" npx vitest run deploy/auto-publicar.test.ts
 ✓ deploy/auto-publicar.test.ts (17 tests) 4723ms
 Test Files  1 passed (1)
      Tests  17 passed (17)

$ TMPDIR="/tmp/runner.env-teste/" npx vitest run deploy/auto-publicar.test.ts
 ✓ deploy/auto-publicar.test.ts (17 tests) 4723ms
 Test Files  1 passed (1)
      Tests  17 passed (17)
```

Cenários cobertos:
1. Sucesso completo (`estado.json` == `current/deploy-status.json`, `status: "ok"`, `etapa: "no_ar"`, `em_producao === sha`, `trecho_log: ""`, `conversa: "ok"`, commit status `success` via `gh`, auto-atualização atômica de `auto-publicar.sh`).
2. Sucesso com `conversa-ativar.sh` falhando (`exit 0`, `status: "ok"`, `conversa: "falhou"`, site no ar e auto-atualização concluída).
3. Envio de commit status via `curl` quando `GH_TOKEN` está definido, com header `Authorization` passado via stdin (`-K -`) sem aparecer em argumentos CLI.
4. Falhas isoladas em `clone`, `npm_ci`, `check`, `build` e `ativar` (`exit 1`, SHA gravado em `.auto/falhou`, `current/healthz` e `index.html` preservados no SHA anterior, `estado.json` e `current/deploy-status.json` com `etapa` exata e `em_producao` anterior, commit status `failure` com `description.length <= 140`, sem auto-atualização).
5. Reexecução no mesmo SHA que falhou (`exit 0` imediato sem refazer build nem sobrescrever `estado.json`).
6. Sanitização completa: códigos ANSI, `\r`, tokens GitHub/Anthropic/OpenAI/ElevenLabs/Google/AWS/Slack/npm, JWT gerado dinamicamente via `base64url`, `Authorization: Bearer`, credenciais em URLs (`https://user:pass@`), blocos de chave privada, pares chave/valor (`ANTHROPIC_API_KEY=`, `_authToken=`, `password:`, `token:`), valores literais de variáveis sensíveis em `process.env`, caminhos sensíveis (`/etc/jogo-idiomas/conversa.env`, `EACCES:/etc/jogo-idiomas/chave.txt`, `/.config/gh/`, `/.ssh/`, `/.aws/`, `/.gnupg/`, `/.npmrc`, `/.netrc`, `.env.local`) -> `[CAMINHO_OCULTO]`, e normalização de `$TMP/src/` -> `<repo>/`.
7. Ausência de falso positivo na sanitização para variáveis não-sensíveis de CI (`GIT_CONFIG_KEY_0`, `GIT_AUTHOR_NAME`, `SSH_AUTH_SOCK`), `Author:` e `passed: 17`.
8. Limites de `trecho_log` (`<= 35` linhas e `<= 3500` caracteres) e `resumo` (`<= 140` caracteres em 1 linha).
9. Resiliência do reporte em sucesso e em falha quando `curl`/`gh` falham (`exit 1`) e `current/` não permite escrita (`chmod 555` quando efetivo ou bloqueio por diretório em `root`/capabilities), além de teste dedicado de `EISDIR` no `renameSync` garantindo limpeza de arquivos `.deploy-status.json.tmp.*` órfãos.
10. Falha sem `current` prévio (`em_producao: ""`) e com `AUTO_PUBLICAR_SEM_GITHUB=1` (nenhuma chamada a `gh`/`curl`).
11. Portabilidade sem `flock` no `PATH` e com `TMPDIR` terminando em `/`: lock atômico via `mkdir` bloqueia execução concorrente (sai `0` sem rodar build) e, quando livre, publica e limpa `lock.d` ao sair.

### 3. Typecheck direto do arquivo de teste
```text
$ npx tsc --ignoreConfig --noEmit --target ES2022 --module ESNext --moduleResolution bundler --strict --skipLibCheck --types node deploy/auto-publicar.test.ts
(exit 0)
```

### 4. Verificação completa do repositório
```text
$ npm run check && npm run build
 ✓ deploy/auto-publicar.test.ts (17 tests) 4951ms
 Test Files  247 passed (247)
      Tests  3889 passed | 1 skipped (3890)
   Duration  554.24s
✓ built in 1.76s (cliente)
✓ built in 353ms (servidor)
(exit 0)
```

### 5. Zonas do repositório e auditoria de segredos no histórico do PR
```text
$ npm run zonas -- --base origin/main --zona comum
dentro da zona comum (3 arquivos)

$ npm run zonas -- --base origin/mission/726 --zona comum
dentro da zona comum (3 arquivos)

$ git log -p origin/mission/726..HEAD | rg -n "(eyJ[A-Za-z0-9_-]{4,}\.|gh[pousr]_[A-Za-z0-9_]{6,}|...)"
(nenhuma ocorrência em nenhum commit do PR)
```
