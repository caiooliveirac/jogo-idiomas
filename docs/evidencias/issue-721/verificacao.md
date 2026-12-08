# Evidências de verificação — issue #721 (`t3` da missão #718)

Data: 2026-12-08  
Branch: `agente/721-integrar-api-do-assistente-voz-tts-banco`

## 1. Critérios de aceite diretos

Comando:
```bash
npx vitest run server/assistente-api.test.ts server/app.test.ts server/progresso.test.ts server/voz.test.ts src/ui/dados-locais.test.ts && npm run typecheck
```

Resultado:
- `server/assistente-api.test.ts`: 12 passed (12) — 466ms
- `server/app.test.ts`: 5 passed (5) — 177ms
- `server/progresso.test.ts`: 4 passed (4) — 7360ms
- `server/voz.test.ts`: 10 passed (10) — 157ms
- `src/ui/dados-locais.test.ts`: 19 passed (19) — 30ms
- Total: **5 passed (5) · 50 passed (50)**
- `tsc -p .`: **exit 0** (zero erros)

## 2. Auditoria de segurança (zero API paga ou chave em `src/`)

Comando:
```bash
rg -n "ANTHROPIC_API_KEY|ELEVENLABS_API_KEY|CONVERSA_API_KEY|VOZ_API_KEY|@anthropic-ai|elevenlabs\.io|sk-ant-" src/
```

Resultado: **0 ocorrências** em `src/`. Chamadas a Anthropic (`criarAssistenteModelo`) e ElevenLabs (`server/voz.ts`) residem exclusivamente em `server/`, sob `CONVERSA_TETO_USD_DIA` e `VOZ_TETO_CARACTERES_DIA`.

## 3. Verificação completa e build (`npm run check && npm run build`)

- `tsc -p .`: OK
- `vitest run`: **247 passed (247) · 3883 passed | 1 skipped (3884)**
- `scripts/peso.mjs`: OK (`peso fixo por sessão: 7253 B ≈ 2072 tokens`)
- `scripts/curriculo.mjs --checar`: `matriz do currículo em dia`
- `scripts/lista-alvo.mjs de --checar` / `--nivel A2 --checar`: `em dia`
- `scripts/validar-entrega.mjs` e `scripts/escala.mjs`: OK
- `vite build` (cliente): `✓ built in 1.77s`
- `vite build -c server/vite.config.ts` (servidor): `dist-server/conversa.mjs 3,812.61 kB │ gzip: 889.31 kB · ✓ built in 409ms`

## 4. Cenários cobertos em `server/assistente-api.test.ts`

1. Sessão obrigatória (`401`) em `/conversa/assistente`, `/conversa/assistente/voz`, `POST /conta/ajudas` e `GET /conta/ajudas`.
2. Tradutor em modo `auto`, seleção manual de idioma (`origemIdioma: 'en'`), simplificação para A1 e validações (`400`/`404`).
3. Todas as 6 ações (`entender`, `ideias`, `falta_palavra`, `comeco` passos 1–3, `parecido`, `ensaiar`) + `naturalidade` (ajuste de tom), comprovando que `ensaiar` não altera nem avança turnos da relação.
4. `parecido` com histórico vazio (nunca inventa memória; oferece `novaExpressao`), com histórico real em `partida.relacoes`/`livros`/`registro` e em `vocab`, com bloqueio de alucinação do modelo e isolamento entre duas contas.
5. `criarAssistenteModelo` com structured outputs, compartilhamento de `podeGastar`/`gastou`, log JSONL, rate-limit `429` e fallback limpo para `executarAssistenteLocal`.
6. `POST /conversa/assistente/voz` com voz do morador (`VOZ_POR_MORADOR.xian.xiaoyun`), cache (`x-voz-origem: api` → `cache`), validação de texto vazio / > 220 chars (`400`) e degradação `503` (`voz-desligada`, `voz-teto`, `voz-sem-credito`).
7. Honestidade pedagógica em `POST /conversa/turno` via `ajudasDoTurno`: uso de tradutor mantém evidência como `assistida`/`entendido`, enquanto consulta pura de intenção (`ideias`, `exposicaoLinguistica: false`) preserva produção `autonoma`.
8. Persistência em disco após reinício do servidor nos recortes `zh` A1 (2 ajudas no mesmo turno = 1 turno assistido = 50%, separando abertura de painel e falha), `zh` A2 e `de` A1; idempotência em reenvios concorrentes; isolamento entre duas contas; retrocompatibilidade de conta antiga sem campo `ajudas`.
9. Cliente `criarConta` (`src/ui/conta.ts`): enfileiramento offline idempotente (`jogo-idiomas:ajudas` e `jogo-idiomas:fila-ajudas`), fatiamento < 64 KB, `despachar()` com `keepalive`, `carregarAjudas()`, merge em `POST /conta` e `POST /conta/vincular`, e limpeza/isolamento estrito ao trocar de conta em `vincular()`.
