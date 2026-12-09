# Evidências — Issue #793 (Casamento aproximado por idioma em `sayFree` e `matchChoice`)

Data: 2026-12-08  
Branch: `agente/793-implementar-casamento-aproximado-por-idi`

## 1. Pureza e fronteiras de `src/core/casamento.ts`
- Imports exclusivos: `./conversa/escrita.ts`, `./segmentar.ts`, `type { Choice } from './types.ts'`.
- Zero referências a DOM (`window`, `document`), zero rede (`fetch`) e zero imports de `src/content/`.
- Nenhum arquivo de `src/content/` foi alterado.

## 2. Cobertura verificada nos 6 idiomas (`src/core/casamento.test.ts`)
Total de testes novos em `src/core/casamento.test.ts`: **27 testes** (todos verdes).

| Idioma | Casos verificados |
|---|---|
| `de` (Freiburg) | Stopwords isoladas, fallback sem `lang` (`das rote`, `ich hole dein boot`), contraste de negação (`Ich habe Zeit` × `Ich habe keine Zeit`), prefixo `>= 4` com peso menor que exato (`Brezel` × `Brezeln`), bloqueio de prefixo curto (`la` × `Langsam`), cortesia pura → `null`, empate conflitante (`Ich möchte`) e intenção distinta (`info` × ação) → `null`. |
| `fr` (Strasbourg) | `mal` e `du` preservados; ligaduras `œ→oe`/`æ→ae` em `answerKey` e `foldLatino`; pares mínimos `J’ai mal à la tête` × `J’ai mal à ma tête`, `Un kilo de pommes` × `Un kilo des pommes`, `Je viens de Fribourg`/`du Brésil` × `Je viens à Fribourg`/`au Brésil`, `Oui, j’aime ce film` × `Oui, j’aime de ce film` (A1–B1, com e sem `producoes`), `J’aime du film` → `null`, `Après le pain ... non ?` × `Avant le pain`, cortesia composta `merci beaucoup`, cortesia pura → `null`. |
| `en` (Dublin) | `die` não removido; expansão de contrações negativas (`can't`/`cannot`, `isn't`/`isnt`, `dont`); contrastes de negação (`in the lake` × `not in the lake`, `can come` × `can't come`), preposições (`from Galway` × `to Galway`) e possessivos (`my bag` × `your bag`), omissão do traço → `null`, cortesia pura → `null`. |
| `ja` (Kyoto) | `了`/`的` preservados; `おねがいします`/`ください` colapsados sem vazar `し` para `魚をします`; pares mínimos `魚にします、おねがいします` × `魚をします`, `おさらをください` × `おさらがください`, hiragana em `producoes` com cortesia (`さかなにします、おねがいします`); vírgula `、` eliminada em `answerKey` (`お寺はどこですか` = `お寺は、どこですか？`, `おちゃください` = `おちゃ、ください`); cortesia/partículas puras → `null`. |
| `zh` (Xi'an) | Partículas `的了吗呢吧啊呀哦` filtradas no conteúdo e preservadas em `tokensBrutos`; descolamento de pronome+verbo (`我在`, `我去`, `我想去`); pares mínimos `何姐怎么了` × `何姐怎么`, `我喜欢周末打鼓` × `我喜欢周末打鼓吗`; ordem de tokens `师傅，去鼓楼` × `鼓楼，去师傅` (com e sem vírgula); vírgula `，` eliminada em `answerKey` (`师傅去鼓楼` = `师傅，去鼓楼。`); partículas puras → `null`. |
| `arz` (Cairo) | `grafiaAr` preservando limites de palavras; vocativo (`يا سلمى`, `يا دكتور طارق`, respeitando vírgula em `يا عم، شاي`) e `لو سمحت`; bloqueio de colisão de sufixo (`بتاع سيد لو سمحت` × `ده بتاعي!`, `بحب` × `بحبه`); concordância de gênero na mesma posse (`بتاعي` ↔ `بتاعتي`); alif medial egípcio ↔ MSA (`بكم` ↔ `بكام`); polaridade (`ايوه بتاعي` × `مش بتاعي`); empate `ok: true` equivalente em `hasan_minen` preservado. |

## 3. Comandos executados e resultados

### Suíte direcionada (critério de aceite)
```text
$ npx vitest run src/core/casamento.test.ts src/core/game.test.ts src/core/segmentar.test.ts
 ✓ src/core/game.test.ts (27 tests) 2516ms
 ✓ src/core/casamento.test.ts (27 tests) 62ms
 ✓ src/core/segmentar.test.ts (14 tests) 47ms

 Test Files  3 passed (3)
      Tests  68 passed (68)
```

### Verificação completa (`npm run check && npm run build`)
```text
=== CHECK EXIT: 0 ===
- vozes --juntar: OK
- assets-mobile --indice: OK
- tsc -p .: OK (0 erros)
- vitest run: Test Files 259 passed (259) | Tests 4053 passed | 1 skipped (4054) | Duration 645.41s
- scripts/peso.mjs: OK
- scripts/curriculo.mjs --checar: OK
- scripts/lista-alvo.mjs de --checar (A1 e A2): OK
- scripts/validar-entrega.mjs: OK
- scripts/escala.mjs: OK

=== BUILD EXIT: 0 ===
- vite build (cliente): built in 1.56s
- scripts/escala.mjs --json > dist/escala.json: OK
- scripts/metas.mjs --json > dist/metas.json: OK
- vite build -c server/vite.config.ts (dist-server/conversa.mjs): built in 494ms
```

### Verificação de zonas (`npm run zonas -- --base origin/main --zona motor`)
```text
fora da zona motor:
  cidade:cairo: src/core/cairo-moradores-5.test.ts
```
Justificativa: `src/core/cairo-moradores-5.test.ts:374` continha a única asserção legada que travava o bug antigo de prefixo árabe em `matchChoice` (`expect(matchChoice('بتاع سيد لو سمحت', ..., 'arz')?.ok).toBe(false)`). Com a correção na causa raiz em `src/core/casamento.ts`, o próprio `matchChoice` passou a devolver `certa`, e a linha foi atualizada para refletir o comportamento correto. Nenhum arquivo de `src/content/` foi tocado.
