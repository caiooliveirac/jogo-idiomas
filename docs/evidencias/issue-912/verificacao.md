# Evidências de verificação — Issue #912 (t2 da #846)

Integração da cena-aula no jogo, UI, rede de segurança para árvore roteirizada, validação HTTP/log de custo por cena no servidor e voz do Eoin.

## 1. Zonas (`npm run zonas -- --base origin/main --zona motor`)
- Resultado: `dentro da zona motor (20 arquivos)` (+ esta evidência em `docs/evidencias/issue-912/`, zona `livre`).
- Zero arquivos de cidades (`src/content/**`) modificados.

## 2. Verificação completa (`npm run check && npm run build`)
- `tsc -p .`: 0 erros de TypeScript.
- `vitest run`: **293 arquivos passaram (293)** · **5039 testes passaram**, 1 expected fail pré-existente, 1 skipped (total 5041), em 812,48 s.
- `scripts/peso.mjs`, `scripts/curriculo.mjs --checar`, `scripts/lista-alvo.mjs de --checar` (A1 e A2), `scripts/validar-entrega.mjs`, `scripts/escala.mjs`: todos verdes.
- `vite build` (cliente): `✓ built in 1.34s` (`dist/assets/main-D9oAhXVp.js` 2,38 MB / gzip 684,28 kB).
- `vite build -c server/vite.config.ts` (servidor): `✓ built in 414ms` (`dist-server/conversa.mjs` 4,84 MB / gzip 1,14 MB).

## 3. Testes direcionados da entrega (sem navegador)
- `src/core/conversa/cena.test.ts` — **13/13** passaram (92 ms):
  - Sem pauta: `substituiCena`, `pautaParaCena` e `conversaLivreAutoral` preservam 100% o comportamento anterior.
  - Com pauta ativa em Dublin (`ciaran_mala` → `ciaran_etiqueta` → Rota A ou Rota B `ciaran_achados`): `substituiCena` retorna `true` para ficha autoral (mesmo com `capitulos`), retorna `false` quando concluída ou com árvore de segurança ativa.
  - `voltarParaArvoreDeAula` abre exatamente o `beatAtual` e segura a árvore durante todo o capítulo até o encerramento do diálogo.
  - Avanço determinístico da Rota A e da Rota B devolvendo `beatAtual`/`beatResolvido` sem vazar para `ciaran_busca` na fase 4, e salvamento de recapitulação via `aplicarRecapitulacaoAula` em `vocab.ts` / `dueWords`.
- `src/ui/conversa-aula.test.ts` — **8/8** passaram (225 ms):
  - Funções puras de progresso (`renderProgressoAulaHtml`), recapitulação (`renderRecapitulacaoAulaHtml`) e canal de aparte do professor (`renderEnsinoHtml`).
  - Sem pauta: não envia `pautaId`/`beatAtual`/`beatResolvido`, oculta barra de aula e cai no motor local quando offline.
  - Com pauta e API ok: envia `pautaId`/`beatAtual`/`beatResolvido`, renderiza progresso em 5 tempos + aparte do professor visível na mesma tela, avança beats sem encerrar antes da fase 5 e salva recapitulação no caderno.
  - Rede de segurança verificada nos 4 cenários: **sem rede**, **timeout**, **erro HTTP 503 no meio da aula (`ciaran_etiqueta`)**, e **`origem: 'local'` contra servidor real** tanto por **teto diário esgotado** quanto por **falha da API** — em todos fecha `#conversaLivre`, aciona `voltarParaArvore` exatamente no `beatAtual`, abre `openDialogNode` na árvore e bloqueia reabertura da conversa livre.
- `src/ui/conversa-livre.test.ts` — **25/25** passaram (321 ms).
- `src/ui/conversa-ux-regua.test.ts` — **8/8** passaram (86 ms, régua mínima de 14 px atendida nas 3 escalas de texto).
- `server/app.test.ts` — **7/7** passaram (204 ms): validação segura de `pautaId`, `beatAtual` (≤ 64 chars) e `beatResolvido`, repasse de `mundo.pautas` para `processarTurno` e retrocompatibilidade sem pauta.
- `server/modelo.test.ts` — **4/4** passaram (11 ms): registro de `pauta` e `fase` no JSONL apenas quando presentes e `somarCustoPorCenaNoLog` agrupando `custoUsd` por `pauta` → `conversa` → `npc`.
- `server/voz.test.ts` — **10/10** passaram (156 ms).
- `server/vozes-catalogo.test.ts` — **8/8** passaram (23 ms): `eoin` em Dublin com `GFyWqnwcF2mv6dWlo3u1` (`John - Irish Man`), voz distinta dos 6 demais moradores, procedência em `server/vozes.ts`, `personaAlvo` masculina (`rapaz jovem...`), `fraseTeste` em inglês citando Merrion Square, Trinity College e Dublin, e `ouvidaHumano: false`.
