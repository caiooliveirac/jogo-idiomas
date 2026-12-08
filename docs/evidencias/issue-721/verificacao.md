# Evidências de verificação — issue #721 (`t3` da missão #718)

Data: 2026-12-08  
Branch: `agente/721-integrar-api-do-assistente-voz-tts-banco`

## 1. Critérios de aceite diretos

Comando:
```bash
npx vitest run server/assistente-api.test.ts server/app.test.ts server/progresso.test.ts server/voz.test.ts src/ui/dados-locais.test.ts src/core/conversa/assistente.test.ts src/core/conversa/memoria-ajudas.test.ts scripts/validar-offline-apple.test.ts && npm run typecheck
```

Resultado (pós-merge com `t1` #719 / PR #728 e `t2` #720 / PR #723):
- `src/core/conversa/assistente.test.ts`: 24 passed (24) — 64ms
- `server/assistente-api.test.ts`: 12 passed (12) — 556ms
- `server/app.test.ts`: 5 passed (5) — 202ms
- `server/progresso.test.ts`: 4 passed (4) — 7566ms
- `server/voz.test.ts`: 10 passed (10) — 170ms
- `src/ui/dados-locais.test.ts`: 19 passed (19) — 33ms
- `src/core/conversa/memoria-ajudas.test.ts`: 13 passed (13) — 274ms
- `scripts/validar-offline-apple.test.ts`: 4 passed (4) — 55ms
- Total: **8 passed (8) · 91 passed (91)**
- `tsc -p .`: **exit 0** (zero erros)

## 2. Auditoria de segurança (zero API paga ou chave em `src/`)

Comando:
```bash
rg -n "ANTHROPIC_API_KEY|ELEVENLABS_API_KEY|CONVERSA_API_KEY|VOZ_API_KEY|@anthropic-ai|elevenlabs\.io|sk-ant-" src/
```

Resultado: **0 ocorrências** em `src/`. Chamadas a Anthropic (`criarAssistenteModelo`) e ElevenLabs (`server/voz.ts`) residem exclusivamente em `server/`, sob `CONVERSA_TETO_USD_DIA` e `VOZ_TETO_CARACTERES_DIA`.

## 3. Verificação completa e build (`npm run check && npm run build`)

- `tsc -p .`: OK
- `vitest run`: **249 passed (249) · 3920 passed | 1 skipped (3921)**
- `scripts/peso.mjs`: OK
- `scripts/curriculo.mjs --checar`: `matriz do currículo em dia`
- `scripts/lista-alvo.mjs de --checar` / `--nivel A2 --checar`: `em dia`
- `scripts/validar-entrega.mjs` e `scripts/escala.mjs`: OK
- `vite build` (cliente): `✓ built in 1.27s`
- `vite build -c server/vite.config.ts` (servidor): `dist-server/conversa.mjs 3,949.20 kB │ gzip: 928.64 kB · ✓ built in 402ms`

## 4. Cenários cobertos em `server/assistente-api.test.ts`

1. Sessão obrigatória (`401`) em `/conversa/assistente`, `/conversa/assistente/voz`, `POST /conta/ajudas` e `GET /conta/ajudas`.
2. Tradutor em modo `auto`, seleção manual de idioma (`origemIdioma: 'en'`), simplificação para A1 (tanto via `tipo: 'simplificar'` quanto via `{ acao: 'traduzir', simplificar: true }`) e validações (`400`/`404`).
3. Todas as 6 ações (`entender`, `ideias`, `falta_palavra` com cursor cirúrgico, `comeco` com 3 degraus progressivos, `parecido`, `ensaiar` privado com suporte a microfone indisponível) + `naturalidade` (veredito + 3 alternativas de tom `casual`/`educado`/`direto`), comprovando que `ensaiar` nunca altera nem avança turnos da relação.
4. `parecido` com histórico vazio (nunca inventa memória; oferece `aprenderNova`), com histórico real em `partida.relacoes`/`livros`/`registro` e em `vocab` via `buscarMemoriaReal` de `t1`, com bloqueio de alucinação do modelo (`refIdEscolhido` inexistente) e isolamento estrito entre duas contas.
5. `criarAssistenteModelo` com `montarPromptAssistente`/`lerRespostaAssistente` e `ESQUEMA_ASSISTENTE` de `t1`, compartilhamento de `podeGastar`/`gastou`, log JSONL, rate-limit `429` e fallback limpo para `executarAssistenteLocal`.
6. `POST /conversa/assistente/voz` com voz do morador (`VOZ_POR_MORADOR.xian.xiaoyun`), cache (`x-voz-origem: api` → `cache`), validação de texto vazio / > 220 chars (`400`) e degradação `503` (`voz-desligada`, `voz-teto`, `voz-sem-credito`).
7. Honestidade pedagógica em `POST /conversa/turno` via `ajudasDoTurno` (contrato oficial de `t2` `{ exposicoes, intencoesConsultadas }`): uso de tradutor mantém evidência como `assistida`/`entendido` com `apoios: ['tradutor']`, enquanto consulta pura de intenção (`ideias`) preserva produção `autonoma`.
8. Persistência em disco após reinício do servidor nos recortes `zh` A1 (2 ajudas no mesmo turno = 1 turno assistido = 50%, separando abertura de painel e falha), `zh` A2 e `de` A1; idempotência em reenvios concorrentes; isolamento entre duas contas; retrocompatibilidade de conta antiga sem campo `ajudas`.
9. Cliente `criarConta` (`src/ui/conta.ts`): enfileiramento offline idempotente (`jogo-idiomas:ajudas` e `jogo-idiomas:fila-ajudas`), progressão idempotente de desfecho (`consultou` → `enviou` via `atualizarDesfechoAjuda`), fatiamento < 64 KB, `despachar()` com `keepalive`, `carregarAjudas()`, merge em `POST /conta` e `POST /conta/vincular`, e limpeza/isolamento estrito ao trocar de conta em `vincular()`.
