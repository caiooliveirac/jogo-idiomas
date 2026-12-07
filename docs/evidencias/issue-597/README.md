# Evidências — issue #597 (t1 da missão #595)

Viagem gratuita, instantânea e todos-para-todos + catálogo/motor de dicas CEFR de estação.
Verificação por código e testes sem navegador (regra do Caio, 05/12/2026); julgamento visual fica para o dono.

## Comandos e resultados (07/12/2026)

| Comando | Resultado |
| --- | --- |
| `npx tsc -p .` | sem erros |
| `npx vitest run` (suites afetadas: viagem-gratuita, world, cairo, trem, memoria, descobertas ui/core, encomendas-revisao, descobertas-revisao, mundo-integridade, conhecimento, encomendas) | 152 testes verdes |
| `npm run check` | **EXIT=0** · 184 arquivos de teste · **3163 testes verdes** · peso/currículo/validar-entrega/escala OK (`check.log`) |
| `npm run build` | **EXIT=0** (`build.log`) |
| `npx vitest run src/core/viagem-gratuita.test.ts --reporter=verbose` | **15 testes verdes** (`viagem-gratuita.test.log`) |

## Números da entrega

- **20 pares direcionados** (5 cidades × 4 destinos) viajam com `money = 0` nos níveis **A1/A2/B1** (60 viagens testadas), com `price === 0`, `minutes === 0`, `h.money` e `agoraJogo(state)` intactos.
- Circuito `freiburg → strasbourg → kyoto → cairo → xian → freiburg` preserva diário, inventário, amizades, coleção, encomendas, descobertas, perfil por idioma, evidências e vocabulário; procedência só com `Viagem de trem para …` (5 registros limpos).
- Cidade futura hipotética (`nova-cidade`) entra na malha sem trilho novo (teste com `WorldDef` estendido).
- Catálogo: **60 dicas** = 5 cidades × 3 níveis × 4; ids únicos; leitura obrigatória em `ja` (kana), `zh` (pinyin com tons), `arz` (transliteração latina + frase em escrita árabe RTL).
- Anti-repetição: 2 ciclos completos por conjunto sem repetição enquanto houver dica não exibida e sem repetição em sequência na virada do ciclo.
- Exposição/salvamento de dica: **zero `Evidence` criada, zero `demonstrado` incrementado**; palavra salva com `fonte: 'estacao'`, deduplicada, `heard/said/recuperacoes = 0`; `normalizeVocabStore` preserva a fonte (retrocompatível).
- Áudio: nenhuma dica declara `audioLine` sem fala real; `audioDaDica` só devolve referência quando o `clipId` consta no manifesto (testado com clipe sintético dentro/fora do conjunto).
- Fatos canônicos `freiburg:hauptbahnhof-trem` e `strasbourg:gare-trem-freiburg`: `minutes: 0`, `priceCents: 0`, textos A1/A2/B1 (alvo + pt) sem preço/duração; `mundo-integridade.test.ts` confere fato × trilho real.

## Arquivos

- `check.log` — `npm run check` completo (EXIT=0).
- `build.log` — `npm run build` completo (EXIT=0).
- `viagem-gratuita.test.log` — suíte nova em modo verbose (15 testes).
