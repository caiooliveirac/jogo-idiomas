# Evidências — issue #479 · Cairo · Shari' al-Muizz · área caminhável 4416 → 8832 m²

Lote `cairo-area-8416` (meta final 15000). Regra/contrato aplicado: `docs/contratos/mundo-cidade.md`
§1 (cidade como pacote, arquitetura própria do Cairo) e §2 (densidade antes de área — quarteirões
cheios de casario, não mapa vazio); escala real contra o herói de 1,74 m (`src/content/escala.ts`).

## Arquivos
- `metas.txt` — `npm run metas -- cairo` (area **8832**, demais eixos inalterados) e o aceite
  `npm run metas -- cairo --eixo area --minimo 8416` → **exit 0** ("✓ bateu, pare aqui").
- `check.txt` — `npm run check` completo (tsc + vitest + peso + currículo + validar-entrega + escala).
- `build.txt` — `npm run build` (vite + escala.json + metas.json + server).
- `testes-mapa.txt` — `vitest run src/core/cairo-mapa.test.ts --reporter=verbose` (12 testes).
- `medidas.txt` — números de geometria/escala/conectividade medidos por código (sem navegador).

## O que mudou (números)
- `bounds`: `{ minX: -24, maxX: 24 → 72, minZ: -60, maxZ: 32 }` → **96 × 92 = 8832 m²** (antes 48 × 92 = 4416).
- 15 caixas antigas intactas (índices 0..14); `QUARTEIROES_LESTE` anexado a partir do índice 15.
- Casas novas `kind: 'cairo'`, `floors: 2|3`, fachada 5.5–8 m, profundidade 6–8 m, paleta do Cairo,
  `frente` explícita, sem `name`/`roof`/`modelo`. Parede 6.45–9.5 m = **3.7–5.5×** o herói de 1,74 m.
- 3 ruas N-S de **7 m** entre paredes (Suq al-Sagha x 18.5–25.5, Darb al-Asfar x 38.5–45.5,
  Khan el-Khalili x 58.5–65.5); 2 travessas L-O de **6 m** (z −16…−10 e z 8…14);
  largo do Khan ao norte (z −52…−37, ~15 m de fundo); faixa sul de acesso z 27–32 (~5 m).
- Borda leste fechada olhando para dentro (`frente: '-x'`); fecho norte `frente: '+z'`;
  fileira costas-com-costas atrás da fileira leste antiga (`frente: '+x'`); Katkhuda solto.
- 2 arcos `kind: 'arco'` nas bocas sul (vão livre ~5.2 m, só pilares colidem).
- `render/egito.ts`: `fachada()` prioriza `b.frente` (fallback `streetSide`) — muxarabi na face certa.
- `core/casario.ts`: `'cairo'` em `COMUNS` (pronto para o futuro `kitCasas`; `fachadas` segue **0**).

## Eixos inalterados (medição)
ambiente 0 · ruas 0 · fachadas 0 · kit 0 · marcos 0 · enfeites 0 · interiores 1 · npcs 2 · conversa 1 · missoes 0.

## Prova visual (só o Caio julga — sem navegador nesta entrega)
Preview: `?cidade=cairo`. Rota curta no RESUMO.md.
