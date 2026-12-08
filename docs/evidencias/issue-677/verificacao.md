# Evidências de verificação — issue #677 (t3 / missão #673)

Data: 2026-12-07 · Branch: `agente/677-servir-opus-5-5-low-tts-v4-turbo-stt-e-a` · Ambiente: Node v24.23.0 (Ubuntu 24.04 container, testes com mocks HTTP/streaming — nenhuma chamada real paga foi feita à Anthropic ou ElevenLabs).

## 1. Critérios de aceite e comandos executados

| Verificação | Comando | Resultado |
| --- | --- | --- |
| Typecheck | `npx tsc -p .` | PASS (0 erros) |
| Testes do servidor | `npx vitest run server/` | PASS — **8 arquivos, 48/48 testes** (`server/voz-api.test.ts`: 13/13 em 354 ms; demais 7 arquivos antigos: 35/35) |
| Bundle do servidor | `npx vite build -c server/vite.config.ts` | PASS — `dist-server/conversa.mjs` gerado (`1,736.60 kB` / `391.56 kB` gzip) em `439 ms`, 0 avisos de export indefinido |
| Check completo | `npm run check` | PASS — **218/218 arquivos, 3.547/3.547 testes**, `VALIDAÇÃO DE ENTREGA: PASS`, `0 referências a APIs pagas em src/ (481 arquivos)` |
| Build completo | `npm run build` | PASS — cliente (`dist/`) + servidor (`dist-server/conversa.mjs`) construídos sem erro |

## 2. Cobertura de `server/voz-api.test.ts` (13 testes)

1. **Opus 5.5 effort `low` sem `thinking: { type: 'disabled' }`**: confirma `resolverPensamento` retornando `'omitir'` para `claude-opus*`, ausência da chave `thinking` no payload de `client.messages.create`, presença de `output_config: { effort: 'low', format: { type: 'json_schema', schema: ESQUEMA_RESPOSTA } }` e propagação do `AbortSignal`.
2. **Cancelamento imediato de Opus via `AbortSignal`**: abortar o sinal encerra a chamada upstream, registra `erro: 'abortado'` e não persiste turno abortado.
3. **Segurança em `GET /jogo/api/saude`**: sanitiza chaves (`ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY`, `secret*`, `token*`) e retorna `modelo`, `esforco`, `pensamento`, `apiConfigurada`, `ttsConfigurado`, `ttsModelo: 'eleven_v4_turbo'` e `sttConfigurado`.
4. **Fidelidade e isolamento em `GET /jogo/api/conversa/voz`**: sintetiza exclusivamente `fala[i].orig` validada da conta autenticada; ignora tentativa de injeção via query (`texto`, `npc`, `cidade`); devolve `Content-Type: audio/mpeg`, `Cache-Control: no-store`, `X-Accel-Buffering: no`, `X-TTS-TTFB-Ms`, `X-TTS-Total-Ms`, `X-TTS-Cache`, `X-TTS-Voice-Id` e `X-TTS-Model`; responde `206` para `Range` (Safari iOS `<audio>`); retorna `404` para outra conta ou índice fora do alcance, `400` para índice inválido e `401` sem sessão.
5. **Prefetch em voo (`modoVoz: true`) + cache hit na repetição**: `POST /conversa/turno` inicia o prefetch do balão `0` antes do `GET /conversa/voz`; o primeiro `GET` devolve `X-TTS-Cache: prefetch` sem abrir nova chamada upstream; o segundo `GET` devolve `X-TTS-Cache: hit` e `X-TTS-TTFB-Ms: 0`.
6. **Indisponibilidade e teto diário TTS**: devolve `503 { ok: false, erro: 'tts-indisponivel' }` quando TTS não está configurado ou quando `charsTtsNoLog` + `CONVERSA_TTS_MAX_CHARS_DIA` atingem o teto.
7. **Escuta honesta (`POST /jogo/api/conversa/escuta`)**: grava em `livroDaConta` apenas os itens presentes nos `indicesOuvidos` (com `canal: 'escuta'`), nunca os balões cortados; corte com `indicesOuvidos: []` não grava nenhum item; reenvio devolve `repetido: true`.
8. **Aborto em desconexão do cliente (HTTP real)**: fechar/abortar `POST /conversa/turno`, `GET /conversa/voz` ou `POST /conversa/transcrever` dispara `signal.aborted === true` imediatamente no Opus, TTS e STT, sem persistir turno abortado.
9. **STT opcional (`POST /jogo/api/conversa/transcrever`)**: envia `FormData` (`model_id: 'scribe_v1'`, `file` Blob, `xi-api-key` no header), omite `language_code` por padrão/`hint=auto` (code-switching com português) e envia quando `hint` especifica idioma; devolve `200`, `413` acima de `512 KiB`, `415` para MIME não suportado e `503` sem chave.
10. **Catálogo público e amostras (`GET /jogo/api/conversa/vozes`, `GET /jogo/api/conversa/voz/amostra`)**: `/conversa/vozes?cidade=freiburg` é público e lista Lena e Frau Hug (Bärbel); `/conversa/voz/amostra` exige sessão, sintetiza apenas `registro.fraseTeste`, grava cache persistente em `DADOS/voz-amostras/` (fora de `public/voz/`) e devolve `hit` após reinício da memória LRU; candidata inválida devolve `404` e ausência de TTS devolve `503`.
11. **Árabe egípcio (Cairo, `arz`) e balão `i=1`**: confirma mapeamento `arz -> ar` em `language_code` e síntese correta de balões subsequentes (`i=1`).

## 3. Smoke test do bundle `dist-server/conversa.mjs`

Subindo o artefato empacotado em porta local isolada (`CONVERSA_DADOS` em diretório temporário):

- **Sem chaves**:
  - stdout: `conversa livre em 127.0.0.1:4197 · claude-opus-5-5 (effort=low, thinking=omitir) · teto US$ 3/dia · tts desligado · stt desligado`
  - `GET /jogo/api/saude`: `{"ok":true,"modelo":"claude-opus-5-5","raciocinio":false,"esforco":"low","pensamento":"omitir","regras":"conversa-2026.12.11","apiConfigurada":false,"ttsConfigurado":false,"ttsModelo":"eleven_v4_turbo","sttConfigurado":false,"base":"anthropic"}`
- **Com chaves fictícias no ambiente (sem rede externa)**:
  - stdout: `conversa livre em 127.0.0.1:4198 · claude-opus-5-5 (effort=low, thinking=omitir) · teto US$ 3/dia · tts eleven_v4_turbo · stt scribe_v1`
  - `GET /jogo/api/saude`: `apiConfigurada: true`, `ttsConfigurado: true`, `ttsModelo: "eleven_v4_turbo"`, `sttConfigurado: true` — zero ocorrências das chaves no stdout ou no JSON.
