# Evidências — Issue #1046 (Cairo · fichas ricas na conversa livre 5 → 10/10)

## Resumo da entrega
- Escopo: lote 2 de Cairo · Shari' al-Muizz (`tarek`, `zeinab`, `hoda`, `omar`, `amira`), completando apenas `faltasFichaRica` (genero de `tarek` + `oportunidades` nos 5) e preservando byte-a-byte `hasan`, `sayyid`, `salma`, `nadia`, `karim`, `UNIDADES_ARZ` e `src/content/curriculo/arz.ts`.
- Zona: estritamente `cidade:cairo` (`src/content/conversa/cairo.ts`, `src/core/conversa/cairo-ficha-rica.test.ts`) e `livre` (`docs/evidencias/issue-1046/verificacao.md`).

## Verificação das metas (`npm run metas -- cairo` e `--eixo conversa --minimo 10`)
```text
Cairo · Shari' al-Muizz (cairo): 8/13 metas batidas
  ✓ moradores com ficha rica na conversa livre           10 / 10
      já existe: hasan, sayyid, salma, nadia, karim, tarek, zeinab, hoda, omar, amira

Cairo · Shari' al-Muizz · moradores com ficha rica na conversa livre: 10 / 10 ✓ bateu, pare aqui
```

## Testes focados do Cairo
Comando:
`npx vitest run src/core/conversa/cairo-ficha-rica.test.ts src/core/conversa/cairo.test.ts src/core/conversa/cairo-revisao.test.ts src/core/conversa/cairo-revisao-541.test.ts`

Resultado:
- `src/core/conversa/cairo.test.ts`: 37 passed
- `src/core/conversa/cairo-revisao-541.test.ts`: 27 passed (`HASH_ANTIGOS` preservado, `arz-2026.12.5` travada)
- `src/core/conversa/cairo-ficha-rica.test.ts`: 6 passed (10/10, 5 m e 5 f, fluxo + Caderno)
- `src/core/conversa/cairo-revisao.test.ts`: 18 passed
- Total: 4 files passed, 88 tests passed.

## Zona (`npm run zonas -- --base origin/main --zona cidade:cairo`)
```text
dentro da zona cidade:cairo (2 arquivos)
EXIT:0
```

## Verificação completa (`npm run check && npm run build`)
- `npm run check`: exit 0 (tsc + vitest + peso + currículo + lista-alvo + validar-entrega + escala; `VALIDAÇÃO DE ENTREGA: PASS`, 6 cidades / 43 quests / 45 desafios, Cairo 10 NPCs úteis).
- `npm run build`: exit 0 (cliente built in 2.18s, servidor `dist-server/conversa.mjs` built in 883ms, sem erros).
