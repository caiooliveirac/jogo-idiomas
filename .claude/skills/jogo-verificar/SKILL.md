---
name: jogo-verificar
description: Provar que o jogo e seu conteúdo funcionam sem abrir navegador nem tirar screenshot. Use depois de qualquer mudança de código ou conteúdo, antes de dizer que terminou.
---
# Verificar (sem screenshot)

Via jogo-sessao, carregar só o contrato pertinente; registrar decisões no vault/Claude Mem (ou patch).

```bash
npm run check     # tsc + vitest + peso de contexto + validador de entrega (`npm run validar`)
npm run build
npm run integridade -- --saida docs/evidencias/issue-<n>   # lexico && check && build num commit limpo → recibo
npm run smoke     # Chromium headless (só quando o ambiente autorizar e a mudança exigir)
```

1. **Validação automatizada:** `npm run check` executa `tsc -p .`, toda a suíte Vitest, `scripts/peso.mjs` (orçamento e testes citados) e `scripts/validar-entrega.mjs` (cidades, quests, CEFR sem bloqueio, honestidade de escuta/MP3, anti-travamento, flags, RPG, pureza de `src/content/`, zero API paga em `src/` e links/referências da constituição e patch).
2. **TDD para regras:** mudou regra de jogo, conteúdo ou pedagogia? Escrever/atualizar teste antes em `src/core/validar-conteudo.test.ts`, `game.test.ts`, `pedagogia.test.ts` ou `vocab.test.ts`; UI (`src/ui/*.test.ts`) sempre lê estado do núcleo, sem motor paralelo.
3. **Prestação de contas obrigatória:** relatar **qual regra/contrato foi aplicado + evidência observável** (comandos, arquivos, contagens e saída PASS/FAIL) — nunca só "li a regra".
4. **Automatizado ≠ prova no jogo:** separar o que foi provado por código/testes do que depende de validação humana no preview (teste criativo "fluente jogaria?", 30–60 FPS em celular com 4/8/12 NPCs animados, diversão, ergonomia e arte).
5. **Visual e publicação:** nunca abrir navegador para "dar uma olhada"; vídeo (`npm run video`) só em marco visual explícito. Check verde → merge na `main` publica sozinho (`AGENTS.md` §3).
6. **Mexeu em render/pós-processamento?** `npm run nitidez -- <url>` (no magalu: `NO_SERVIDOR=1 CHROMIUM_PATH=...`): resolução real ≥ CSS × min(dpr,1,5) e serrilhado ≤ 1,15× o MSAA (`?semao`).
7. **Prova de integridade para revisão:** o recibo (`integridade.json`) vale para a árvore testada sem `docs/evidencias/`; quem revisa roda `npm run integridade -- --conferir <recibo> --ref <sha>` (sai 0 só se for o mesmo conteúdo, verde).
