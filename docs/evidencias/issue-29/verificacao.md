# Evidências de verificação — issue #29

Verificação executada em `2026-12-05` sobre o commit auditado `789aaaf` (`caiooliveirac/idiomas`, branch `main`), sem abrir navegador, sem chamadas a APIs pagas e sem migrar ativos/conteúdo.

## 1. Reprodutibilidade contra o repositório legado real

```text
$ node scripts/inventario-legado.mjs --clone --check
OK: docs/inventario/jogo-antigo.json idêntico (22 itens, commit 789aaaf).
(exit code: 0)
```

Limpeza de diretórios temporários confirmada após execução (`ls -d /tmp/idiomas-audit /tmp/inventario-idiomas-*` → nenhum encontrado).

## 2. Gate offline (`npm run check`)

```text
$ npm run check
> tsc -p . && vitest run && node scripts/peso.mjs

 ✓ src/core/pedagogia.test.ts (27 tests)
 ✓ scripts/inventario-legado.test.ts (4 tests)
 ✓ src/core/vocab.test.ts (13 tests)
 ✓ src/ui/vocab.test.ts (8 tests)
 ✓ src/ui/hud.test.ts (9 tests)
 ✓ src/ui/missao.test.ts (7 tests)
 ✓ src/core/game.test.ts (22 tests)
 ✓ src/ui/ficha.test.ts (5 tests)
 ✓ src/core/rpg.test.ts (6 tests)
 ✓ src/core/world.test.ts (7 tests)

 Test Files  10 passed (10)
      Tests  108 passed (108)

peso fixo por sessão (CLAUDE.md + descrições das skills + skill jogo-sessao + decisões + pendentes + último handoff): 3.5 KB ≈ 1014 tokens
(exit code: 0)
```

## 3. Build de produção (`npm run build`)

```text
$ npm run build
vite v8.4.1 building client environment for production...
✓ 33 modules transformed.
dist/index.html                 15.27 kB │ gzip:   4.13 kB
dist/assets/index-ad3Iys2T.js  698.93 kB │ gzip: 188.30 kB
✓ built in 270ms
(exit code: 0)
```

## 4. Resumo dos números auditados (`docs/inventario/jogo-antigo.json`)

- **Total no repo legado:** 2.080 arquivos (168.508.668 bytes)
- **Itens inventariados:** 22 (9 `aproveitar`, 7 `converter`, 6 `largar`)
- **Áudios MP3 ElevenLabs já pagos:** 104 (9 `de/eleven`, 91 `de/npc`, 4 `fr/npc`; 10.970.739 bytes)
- **Áudios MP3 humanos (Tatoeba):** 50 (9 `CC BY 4.0`, 41 `CC BY-NC 4.0`; 566.501 bytes)
- **Modelos 3D CC0 (`.glb`):** 16 (+ 15 `.jpg` + 1 `.hdr`; 4.192.795 bytes)
- **Vocabulário (`lex/` + `packs/`):** 25 idiomas (485.441 formas, 329.210 lemas, 81.302 sentidos, 19.888 exemplos)
- **Histórias JSON (`historia/1`, PRs 500–505):** 3 pacotes (`cafe-carreira.json`, `misterio-pao.json`, `padaria.json`), 5 histórias/capítulos, 1 arco, 24 nós, 78 saídas, 67 falas
- **Revisão em enredo (`revisao/1`):** 8 perfis NPC, 6 modelos, 17 falas, 35 termos com pistas
- **Pacotes/missões RPG ainda em TS:** 38 (27 pacotes + 11 missões RPG; wrappers `padaria.ts` e `misterio-pao.ts` excluídos)
- **Moradores de Freiburg:** 24 moradores, 16 com encontros (50 assuntos)
- **Cultura + biblioteca narrativa:** 56 fichas culturais + 48 entradas de biblioteca (104 verbetes)
- **Skills do pipeline:** 4 (`criar-historia`, `criar-reencontro`, `escrever-falas`, `migrar-historia`)
- **Migrations de banco:** 3 (`001_bridge.sql`, `002_sync.sql`, `003_corpus.sql`)
- **Arquivos classificados como `largar`:** 1.405 arquivos (121.859.757 bytes)
