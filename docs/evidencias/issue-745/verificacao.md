# Verificação da revisão #745

Base da integração: b4df60c (entrega #727). Código auditado: deploy/auto-publicar.sh, deploy/activate.sh, deploy/nginx.conf e deploy/auto-publicar.test.ts. Não há integração externa nem credenciais reais nos testes.

| Comando | Resultado |
|---|---|
| `bash -n deploy/auto-publicar.sh` | 0 |
| `npx vitest run deploy/auto-publicar.test.ts` | 29/29 (16,32 s na última execução focada) |
| `npm run zonas -- --base origin/main --zona comum` | 0 |
| `npm run check` | 0 — 247 arquivos, 3901 testes verdes, 1 pulado; 600,53 s no Vitest; validação de entrega PASS e régua de escala verde |
| `npm run build` | 0 — build cliente 1,92 s e SSR 509 ms (tempos Vite) |

## Cobertura observável

- Instalação por cópia atômica, execução da cópia instalada sem arquivos auxiliares e falha de clone do SHA seguinte.
- Contrato v1 com campos exatos; espelhos JSON idênticos; resumo <= 140; trecho <= 3500 e <= 35 linhas; descrição GitHub igual ao resumo.
- Redação de tokens sintéticos, credenciais em URLs, cabeçalhos, caminhos, PEM, valores especiais/aspas e representações JSON, múltiplos pares na mesma linha, dumps e log volumoso (>100 KiB em linha e >256 KiB no total). Controles removidos e JSON parseável.
- Falhas de clone, npm ci, check, build e ativação preservam healthz anterior; novo SHA só vai ao ar com as etapas verdes; mesmo SHA falho não é repetido.
- Node não-zero, current ausente, current sem escrita ou destino bloqueado, gh ausente e expirado (stub), curl HTTP/timeout (códigos 22 e 28 simulados), ultimo.log vazio e ausente: canais best-effort, sem mudança no resultado da publicação.
- Sem navegador, rede externa ou acesso à produção. Testes com repositório Git local, stubs e diretórios descartáveis. Quando a conta não respeita chmod 0555, usa-se EISDIR para simular falha de espelhamento.

A primeira verificação completa detectou uma regressão de ordem da redação (corpo de PEM confundido com atribuição), foi interrompida para economizar recursos e corrigida; a suíte focada e a verificação completa definitiva passaram. Avisos de tamanho de chunks e configuração Vite existentes não impediram o build.
