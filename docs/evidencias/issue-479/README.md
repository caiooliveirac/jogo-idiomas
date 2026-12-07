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
- `medidas.mjs` — script que regenera `medidas.txt` (`node docs/evidencias/issue-479/medidas.mjs`, Node 24).

## Rebase na base atual da missão (07/12/2026)
A entrega anterior ficou sobre a `main` antiga (1bc9e5e); a `main` andou (incluindo Cairo #532 e #558,
que levaram a conversa livre a 6 moradores). Branch rebaseado em `c7e1425` sem conflito de geometria;
único ajuste: o teste "os outros dez eixos ficam como estavam" passou a esperar `npcs 6 · conversa 6`
(base atual) em vez de `2 · 1` (base antiga). Este lote não toca gente, currículo nem cenas.

## Segundo rebase (07/12/2026, publicação falhou: base avançou de novo)
Base esperada pela publicação: `288b5efd`; observada: `3dd79e2a`. Branch rebaseado em `3dd79e2a`
(`origin/main`), que traz #493 (Cairo: céu, luz e chão próprios), #546 (Xi'an: missões) e #565
(celular: shader por quadro). Rebase sem conflito: o `ambiente` do #493 entra no fim de
`cairo-mapa.ts` e os quarteirões deste lote ficam antes — os dois lados coexistem. Único ajuste:
o teste "os outros dez eixos ficam como estavam" passou a esperar `ambiente 3` (o #493 da main
acrescentou céu/luz/chão) em vez de `0`. A geometria do lote não mudou: mesmas 72 caixas,
13/13 destinos alcançáveis, 0 sobreposições. Todas as evidências foram regeradas sobre a base nova.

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

## Eixos inalterados por este lote (medição na base atual)
ruas 0 · fachadas 0 · kit 0 · marcos 0 · enfeites 0 · interiores 1 · missoes 0.
Vêm da `main`, não deste lote: ambiente 3 (#493) · npcs 6 (#532, #558) · conversa 6 (#532, #558).
Este lote não acrescenta nem remove morador, cena ou perfil de ambiente.

## Prova visual (só o Caio julga — sem navegador nesta entrega)
Preview: `?cidade=cairo`. Rota curta no RESUMO.md.
