# Evidência — Issue #896: Cairo · Shari' al-Muizz (`area` 13056 → 15168 m², meta final 15000)

## Resumo numérico

| Métrica | Antes (`main`) | Depois (`#896`) | Meta do lote / final |
|---|---:|---:|---:|
| `bounds` | `x ∈ [-24, 72]`, `z ∈ [-104, 32]` (`96 × 136 m`) | `x ∈ [-24, 72]`, `z ∈ [-126, 32]` (`96 × 158 m`) | — |
| `area` (área caminhável, m²) | `13056` | `15168` | `≥ 15000` (meta final batida) |
| `boxes` totais | `113` (`15` da `#309` + `57` da `#479` + `41` da `#841`) | `139` (`+26` em `QUARTEIROES_BAB_AL_NASR`) | — |
| `fachadas` (vagas `casario()`) | `106` | `130` (`+24` casas comuns `cairo-casa1..6`) | `24` (batida) |
| Arcos (`kind: 'arco'`) | `5` (`1` antigo + `2` no leste + `2` no norte) | `7` (`+2` em Suq al-Laymun e Shari' Bab al-Nasr) | — |
| `props` (bancos/árvores) | `10` | `14` (`+4` no eixo de Suq al-Laymun / Shari' Bab al-Nasr) | — |
| `labels` bilíngues | `13` | `15` (`+2` no setor extremo norte) | — |
| Outros eixos (`ambiente`, `ruas`, `kit`, `marcos`, `enfeites`, `interiores`, `npcs`, `conversa`, `guia`, `missoes`, `desafios`) | `3 / 1 / 6 / 3 / 0 / 1 / 10 / 6 / 10 / 0 / 0` | `3 / 1 / 6 / 3 / 0 / 1 / 10 / 6 / 10 / 0 / 0` | Inalterados |

## Traçado do novo setor extremo norte (`z ∈ [-126, -104]`)

- **Costas-com-costas sobre o fecho norte do Largo de Bab al-Futuh (`z = -104`, `x ∈ [-24, -11]` e `x ∈ [11.75, 72]`)**: 10 casas `kind: 'cairo'` (`d = 7 m`, `frente: '-z'`) mais as 2 esquinas da Shari' al-Muizz (`x = -8` com `frente: '+x'` e `x = 8.375` com `frente: '-x'`), sem nenhum fundo exposto.
- **Via/alameda L-O (`z ∈ [-119, -111]`, `8,0 m` livres de ponta a ponta)**:
  - **سوق الليمون · Suq al-Laymun** (`x ∈ [-24, -5]`, aberta ao Vale do Nilo a oeste), com árvore em `(-17.5, -115)`;
  - **شارع باب النصر · Shari' Bab al-Nasr** (`x ∈ [5, 72]`, rumo às antigas muralhas fatímidas a leste), com bancos e árvore no eixo `z = -115` (`x = 24, 40, 56`), mantendo `> 3 m` livres de cada lado;
  - Cruzamento com o prolongamento norte da **Shari' al-Muizz** (`x ∈ [-5, 5]`, `10,0 m` desimpedidos até `minZ = -126`).
- **Dois arcos (`kind: 'arco'`, só pilares colidem, vão livre `6,2 m`)**: na boca oeste de **Suq al-Laymun** (`x = -8, z = -115`) e na boca leste de **Shari' Bab al-Nasr** (`x = 8.375, z = -115`), saindo diretamente da Shari' al-Muizz.
- **Fecho norte contínuo (`z ∈ [-126, -119]`)**: 10 casas `kind: 'cairo'` (`frente: '+z'`) e 2 esquinas da al-Muizz (`frente: '+x'` e `'-x'`), preservando o eixo `x = 0` livre até a borda norte.
- **Escala humana**: todas as 24 casas novas têm 2 ou 3 pavimentos (`6,0–9,6 m`, razão `3,4–5,6×` o herói de `1,74 m`), fachada `6,5–7,53 m` e profundidade `6,0–7,0 m`, todas preenchidas pelo kit `cairo-casa1..6`.

## Rota de inspeção visual (para o dono no preview `?cidade=cairo`)

1. Partir da estação **محطة مصر** (`(0, 28)`) e subir a **Shari' al-Muizz** até o arco norte de Bab al-Futuh (`z = -95.5`), seguindo pelo corredor até o cruzamento em `z = -115`.
2. Passar sob o arco oeste (`(-8, -115)`) para conferir **سوق الليمون · Suq al-Laymun** (`x ∈ [-24, -11]`), a árvore central (`(-17.5, -115)`), as fachadas novas e a vista aberta para o Vale do Nilo.
3. Voltar ao cruzamento (`(0, -115)`), conferir a ponta norte da **Shari' al-Muizz** (`z = -124`) e dobrar sob o arco leste (`(8.375, -115)`) para percorrer **شارع باب النصر · Shari' Bab al-Nasr** (`x ∈ [11.75, 72]`) até o extremo leste, observando bancos, árvore, fecho norte e ausência de fundos expostos na emenda em `z = -104`.

## Verificação executada

- `npm run metas -- cairo --eixo area --minimo 15000` → código `0` (`15168 / 15000 ✓ bateu, pare aqui`).
- `npm run metas -- cairo` → `6/13` metas batidas, `area = 15168 / 15000 ✓`, `fachadas = 130 / 24 ✓`, eixo `cairo-area-15000` removido da fila, demais eixos inalterados.
- `dist/metas.json` → `cidades.cairo.area = [15168, 15000]`, `fachadas = [130, 24]`.
- `npm run zonas -- --base origin/main --zona cidade:cairo` → código `0` (todos os arquivos alterados pertencem a `cidade:cairo` ou `livre`).
- `npx vitest run src/core/cairo-mapa.test.ts src/core/cairo.test.ts src/core/cairo-ruas.test.ts src/render/cairo-ruas.test.ts src/ui/cairo-ruas-minimapa.test.ts src/ui/cairo-rtl.test.ts` → `6/6` arquivos, `68/68` testes passando.
- `npm run check && npm run build` → código `0` (`tsc -p .`, `vitest run` com `288/288` arquivos e `4910` testes passando / `1 expected fail` / `1 skipped`, validações de peso, currículo, lista-alvo, entrega, escala e builds Vite cliente/servidor verdes).
