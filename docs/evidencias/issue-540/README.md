# Evidências · issue #540 — 10º morador com corpo do elenco em Strasbourg (9 → 10)

Moradora nova: **Marguerite**, projecionista aposentada, rua do chevet (x 26, z -85), corpo `fig_turista`
(mulher, ~1,62 m) — equilibra Strasbourg em 5 mulheres / 5 homens. Zero `.glb` novo, zero API paga em `src/`.
Norte curricular: `fr.can.cinema-artes` + `fr.can.justificar-opiniao` (ambos em `falta` antes deste lote).

## Comandos e resultado (todos saída 0)

| Comando | Resultado |
|---|---|
| `npm run metas -- strasbourg --eixo npcs --minimo 10` | exit **0** (`metas-npcs-min10.log`) |
| `npm run metas -- strasbourg` | `npcs` **10 / 10**; missoes 13, ruas 3, conversa 0 (`metas-strasbourg.log`) |
| `npm run lexico` | exit **0** · "Nós novos: dentro da régua" (`lexico.log`) |
| `npm run curriculo -- fr` | `fr.can.cinema-artes` e `fr.can.justificar-opiniao` = **ouve e diz** (`curriculo-fr.log`) |
| `node scripts/curriculo.mjs --checar` | exit **0** · "matriz do currículo em dia" |
| `npm run consequencias` | `theo:bis-repetir`/`theo:bis-surpreender` fora de "Só quem gravou lembra"; `marguerite:cinema` lembrada por `theo_pos_bis`, não órfã (`consequencias.log`) |
| `npm run check` | exit **0** · tsc + **145 arquivos / 2161 testes** + peso + curriculo + validar-entrega + escala (`check.log`) |
| `npm run build` | exit **0** (`build.log`) |

## Invariantes preservados (verificados por teste)

- `strasbourg.npcs[0..8]` intactos (posição, nó, capítulos, flags, modelo); Marguerite em `[9]`, `opcional: true`, sem `if`.
- `reagem('mathis:winstub').sort() === ['henri_c2','henri_metier','roux_oi']`; última linha de `roux_oi` = `if: 'mathis:winstub'`.
- `src/content/strasbourg-mapa.ts` **não alterado**; 13 fios, 3 ruas, 0 conversa livre.
- 10 corpos distintos (`new Set(modelos).size === 10`), cada um no elenco sob a chave do id, adulto 1,55–1,85 m.
- Caminhada real `walkTo + step` desde `anchors.start` até abrir `marguerite_chevet` nos 3 níveis, sem teleporte (salto < 0,5 m) e sem interceptar outra cena.

## Arquivos de teste

- Novo: `src/core/strasbourg-moradores-10.test.ts` (16 testes: meta exata, corpos, integridade dos 9, geometria + caminhada, opcional/painel, paridade/progressão, sayFree, norte por nível, consequências bilaterais, par mínimo, curiosidade MAMCS).
- Atualizados: `src/core/strasbourg-moradores-7.test.ts` (contagem ≥ 9, `.slice(0,9)`, `Set === npcs.length`), `src/core/turista.test.ts` (`+3`, `marguerite` na lista `errou-sem-concluir`), `src/core/validar-conteudo.test.ts` (`npcsUteis === 10`).
