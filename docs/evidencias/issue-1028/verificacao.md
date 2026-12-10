# Evidências — Issue #1028 (Kyoto · fichas ricas na conversa livre: 5 → 10)

Data: 2026-12-09
Branch: `agente/1028-agente-kyoto-rua-do-templo-moradores-com`
Zona: `cidade:kyoto` (`zonas.json`)

## 1. Estado das metas (`npm run metas -- kyoto`)

Antes:
- `moradores com ficha rica na conversa livre`: `5 / 18` (`haruto, tanaka, fumiko, kazuo, kosei`)

Depois:
- `moradores com ficha rica na conversa livre`: `10 / 18` (`haruto, tanaka, mei, sakura, yuki, fumiko, daiki, kazuo, kosei, ren`)
- Aceite `npm run metas -- kyoto --eixo conversa --minimo 10`:
  ```
  Kyoto · rua do templo · moradores com ficha rica na conversa livre: 10 / 10 ✓ bateu, pare aqui
  ```
- Próximo lote sugerido automaticamente: `kyoto-conversa-15 [mission, grupo kyoto:gente]`

## 2. Cobertura `faltasFichaRica` nos 18 moradores de Kyoto

| Morador | Lote | `faltasFichaRica` | `oportunidades` |
|---|---|---|---|
| `haruto` | Lote 1 (#1016, intocado) | `[]` | 2 |
| `tanaka` | Lote 1 (#1016, intocado) | `[]` | 2 |
| `fumiko` | Lote 1 (#1016, intocado) | `[]` | 2 |
| `kazuo` | Lote 1 (#1016, intocado) | `[]` | 2 |
| `kosei` | Lote 1 (#1016, intocado) | `[]` | 2 |
| `mei` | **Lote 2 (#1028)** | `[]` | 2 (`ja.can.perguntar-onde-alguem-esta`, `ja.can.falar-do-dia-de-folga`) |
| `sakura` | **Lote 2 (#1028)** | `[]` | 2 (`ja.can.pedir-para-repetir`, `ja.can.perguntar-origem`) |
| `yuki` | **Lote 2 (#1028)** | `[]` | 2 (`ja.can.dizer-onde-mora-e-idade`, `ja.can.perguntar-sobre-foto`) |
| `daiki` | **Lote 2 (#1028)** | `[]` | 2 (`ja.can.pedir-em-lanchonete`, `ja.can.escolher-prato`) |
| `ren` | **Lote 2 (#1028)** | `[]` | 2 (`ja.can.pedir-emprestado`, `ja.can.pedir-ajuda-com-japones`) |
| `aoi`, `sora`, `sota`, `naoko`, `sato`, `kenji`, `yamada`, `mika` | Lotes futuros (intocados) | `["oportunidades 0/1"]` | 0 |

## 3. Verificações executadas

- `npx vitest run src/core/conversa/kyoto.test.ts src/core/conversa/kyoto-ficha-rica.test.ts server/kyoto-api.test.ts src/core/kyoto-curriculo.test.ts`: **4 arquivos, 65 testes aprovados**.
- `npx vitest run src/core/conversa/conversa.test.ts src/ui/conversa-livre.test.ts src/core/conversa/ficha-rica.test.ts`: **3 arquivos, 92 testes aprovados**.
- `npm run check && npm run build`: **verde** (exit 0) — `tsc -p .`, **326 arquivos / 5760 testes aprovados** (1 expected fail, 3 skipped), `peso`, `curriculo`, `lista-alvo`, `validar-entrega`, `escala`, `vite build` (cliente + servidor) e `dist/metas.json`.
- `npm run zonas -- --base origin/main --zona cidade:kyoto`: conferido após commit, todos os arquivos alterados dentro de `cidade:kyoto` e `livre`.
