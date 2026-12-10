# Evidências — Issue #1016 (Kyoto · fichas ricas na conversa livre: 0 → 5)

## Metas de Kyoto (`npm run metas -- kyoto`)

- Antes: `moradores com ficha rica na conversa livre: 0 / 18`
- Depois: `moradores com ficha rica na conversa livre: 5 / 18`
  - `já existe: haruto, tanaka, fumiko, kazuo, kosei`
  - próximo lote da fila: `kyoto-conversa-10`
- Aceite `npm run metas -- kyoto --eixo conversa --minimo 5`:
  - `Kyoto · rua do templo · moradores com ficha rica na conversa livre: 5 / 5 ✓ bateu, pare aqui` (exit code 0)

## Alterações por morador (`src/content/conversa/kyoto.ts`)

| Morador | Lacuna anterior (`faltasFichaRica`) | Adicionado | `faltasFichaRica` após |
| --- | --- | --- | --- |
| `haruto` | `oportunidades 0/1` | 2 oportunidades (`ja.can.perguntar-sobre-foto`, `ja.can.falar-do-trabalho`) | `[]` |
| `tanaka` | `fatos 4/5`, `oportunidades 0/1` | 1 fato canônico (dango 200 ienes + chá verde quente de graça) + 2 oportunidades (`ja.can.pedir-comida`, `ja.can.falar-de-gostos`) | `[]` |
| `fumiko` | `oportunidades 0/1` | 2 oportunidades (`ja.can.gostos-comida-japonesa`, `ja.can.falar-do-cafe-da-manha`) | `[]` |
| `kazuo` | `oportunidades 0/1` | 2 oportunidades (`ja.can.perguntar-o-que-a-casa-tem`, `ja.can.descrever-casa`) | `[]` |
| `kosei` | `oportunidades 0/1` | 2 oportunidades (`ja.can.combinar-dia`, `ja.can.convidar-por-experiencia`) | `[]` |

Os outros 13 moradores (`mei`, `sakura`, `yuki`, `daiki`, `ren`, `aoi`, `sora`, `sota`, `naoko`, `sato`, `kenji`, `yamada`, `mika`) permaneceram intocados para os lotes seguintes.

## Testes executados

1. Suíte focada:
   `npx vitest run src/core/conversa/kyoto-ficha-rica.test.ts src/core/conversa/kyoto.test.ts src/core/conversa/conversa.test.ts src/core/conversa/ficha-rica.test.ts server/kyoto-api.test.ts`
   - Resultado: **5 test files passed, 114 tests passed** (`kyoto-ficha-rica.test.ts`: 6/6, `kyoto.test.ts`: 46/46, `conversa.test.ts`: 54/54, `ficha-rica.test.ts`: 3/3, `server/kyoto-api.test.ts`: 5/5).
2. Verificação completa (`npm run check && npm run build`):
   - `tsc -p .`: 0 erros
   - `vitest run`: **318 test files passed, 5696 passed | 1 expected fail | 1 skipped (5698)**
   - `peso.mjs`, `curriculo.mjs --checar`, `lista-alvo.mjs`, `validar-entrega.mjs`, `escala.mjs`: todos verdes
   - `vite build` (cliente em 2.12s + servidor SSR em 653ms): verde
3. Zona (`npm run zonas -- --base origin/main --zona cidade:kyoto`):
   - Validado após commit na branch `agente/1016-agente-kyoto-rua-do-templo-moradores-com` (código de saída 0).
