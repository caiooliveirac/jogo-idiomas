# Evidências — Issue #1043 (Cairo · fichas ricas na conversa livre 0 → 5/10)

## Resumo da entrega
- Escopo: lote 1 de Cairo · Shari' al-Muizz (`hasan`, `sayyid`, `salma`, `nadia`, `karim`), preservando intacto o lote 2 (`tarek`, `zeinab`, `hoda`, `omar`, `amira`) e todo o conteúdo pré-existente.
- Zona: estritamente `cidade:cairo` (`src/content/conversa/cairo.ts`, `src/core/conversa/cairo-revisao-541.test.ts`, `src/core/conversa/cairo-ficha-rica.test.ts`) e `livre` (`docs/evidencias/issue-1043/verificacao.md`).

## Verificação das metas (`npm run metas -- cairo` e `--eixo conversa --minimo 5`)
```text
Cairo · Shari' al-Muizz (cairo): 7/13 metas batidas
  · moradores com ficha rica na conversa livre            5 / 10
      já existe: hasan, sayyid, salma, nadia, karim
  → próximo: cairo-conversa-10 [mission, grupo cairo:gente]

Cairo · Shari' al-Muizz · moradores com ficha rica na conversa livre: 5 / 5 ✓ bateu, pare aqui
```

## Testes focados do Cairo
Comando:
`npx vitest run src/core/conversa/cairo-ficha-rica.test.ts src/core/conversa/cairo.test.ts src/core/conversa/cairo-revisao.test.ts src/core/conversa/cairo-revisao-541.test.ts`

Resultado:
- `src/core/conversa/cairo.test.ts`: 37 passed
- `src/core/conversa/cairo-revisao-541.test.ts`: 27 passed (`HASH_ANTIGOS` preservado)
- `src/core/conversa/cairo-ficha-rica.test.ts`: 6 passed
- `src/core/conversa/cairo-revisao.test.ts`: 18 passed
- Total: 4 files passed, 88 tests passed.

## Verificação completa (`npm run check && npm run build`)
- `tsc -p .`: 0 erros
- `vitest run`: 330 passed (330), 5896 passed | 1 expected fail | 3 skipped (5900)
- `scripts/peso.mjs`, `scripts/curriculo.mjs --checar`, `scripts/lista-alvo.mjs de --checar` (A1 e A2), `scripts/validar-entrega.mjs`, `scripts/escala.mjs`: todos verdes
- `npm run build`: cliente (1.76s) e servidor (`dist-server/conversa.mjs`, 489ms) compilados sem erros.
