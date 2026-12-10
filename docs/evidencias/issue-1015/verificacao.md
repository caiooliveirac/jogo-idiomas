# Evidências — Issue #1015 (Strasbourg · fichas ricas na conversa livre: 0 → 5)

## Estado das metas (`npm run metas -- strasbourg --eixo conversa --minimo 5`)
- Saída: `Strasbourg · Place de la Cathédrale · moradores com ficha rica na conversa livre: 5 / 5 ✓ bateu, pare aqui` (exit 0)
- Contagem em `npm run metas -- strasbourg`:
  - `moradores com ficha rica na conversa livre: 5 / 10`
  - `já existe: roux, lucie, bastien, odile, colette`

## Moradores completados em `src/content/conversa/strasbourg.ts`
| Morador | Campos adicionados | Objetivo da oportunidade | Expressões vinculadas |
| --- | --- | --- | --- |
| `roux` (Madame Roux) | `genero: 'f'`, `oportunidades` (1) | `fr.can.pedir-comida` | `fr.lex.croissant`, `fr.lex.pain`, `fr.lex.café` |
| `lucie` (Lucie) | `genero: 'f'`, `oportunidades` (1) | `fr.can.escolher-prato` | `fr.lex.tarte-flambée`, `fr.lex.jus-de-pomme`, `fr.gram.querer` |
| `bastien` (Bastien) | `genero: 'm'`, `oportunidades` (1) | `fr.can.localizar` | `fr.lex.horloge`, `fr.lex.cathédrale`, `fr.lex.apôtres` |
| `odile` (Odile) | `oportunidades` (1) | `fr.can.saude` | `fr.lex.médicament`, `fr.lex.eau`, `fr.lex.pharmacie`, `fr.lex.croix-verte` |
| `colette` (Colette) | `relacoes` (+1 canônica: Marguerite), `oportunidades` (1) | `fr.can.comprar-alimentos` | `fr.gram.quantidade`, `fr.lex.kilo`, `fr.lex.pomme` |

## Testes focados
Comando:
```bash
npx vitest run src/core/conversa/strasbourg-ficha-rica.test.ts src/core/conversa/strasbourg.test.ts src/core/conversa/strasbourg-revisao.test.ts src/core/conversa/conversa.test.ts src/core/strasbourg-tarefas.test.ts server/strasbourg-api.test.ts
```
Resultado:
- `Test Files  6 passed (6)`
- `Tests  162 passed (162)`
  - `src/core/conversa/strasbourg-ficha-rica.test.ts` (12 tests)
  - `src/core/conversa/strasbourg.test.ts` (35 tests)
  - `src/core/conversa/strasbourg-revisao.test.ts` (49 tests — SHA-256 original preservado: `9496aeb99ca970f80858158c3434364b8e77bb3e3e56f9610c8fb3bdc7f7b09b`)
  - `src/core/conversa/conversa.test.ts` (54 tests)
  - `src/core/strasbourg-tarefas.test.ts` (6 tests)
  - `server/strasbourg-api.test.ts` (6 tests)

## Verificação completa (`npm run check && npm run build`)
- `tsc -p .`: 0 erros
- `vitest run`: `Test Files  318 passed (318)` · `Tests  5702 passed | 1 expected fail | 1 skipped (5704)`
- `scripts/peso.mjs`, `scripts/curriculo.mjs --checar`, `scripts/lista-alvo.mjs` (A1/A2), `scripts/validar-entrega.mjs`, `scripts/escala.mjs`: todos verdes
- `npm run build`: cliente (`built in 2.17s`) + servidor (`built in 776ms`), código de saída `0`
