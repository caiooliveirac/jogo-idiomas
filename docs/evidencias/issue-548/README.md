# Issue #548 — revisão adversarial da Marguerite (10º morador de Strasbourg)

Todos os comandos saíram 0:

| Comando | Log | Resultado |
|---|---|---|
| `npm run check` | `check.log` | 145 arquivos / 2174 testes verdes (inclui `src/render/elenco.test.ts`, `src/core/strasbourg-revisao.test.ts`) |
| `npm run build` | `build.log` | ok |
| `npm run lexico` | `lexico.log` | "Nós novos: dentro da régua" |
| `node scripts/curriculo.mjs --checar` | `curriculo-checar.log` | matriz em dia |
| `npm run curriculo -- fr` | `curriculo-fr.log` | `fr.can.cinema-artes` e `fr.can.justificar-opiniao` = ouve e diz |
| `npm run consequencias` | `consequencias.log` | nenhuma flag de Strasbourg em "Só quem gravou lembra"; `marguerite:cinema` lida por `theo_pos_bis` |
| `npm run metas -- strasbourg --eixo npcs --minimo 10` | `metas-npcs-min10.log` | 0 |
| `npm run metas -- strasbourg` | `metas-strasbourg.log` | npcs 10/10, missões 13, ruas 3, conversa 0/6 |

Prova de regressão: com o `src/content/` da t1 (stash) e os testes novos, 11 testes reprovam (10 do bloco
"Revisão #548" + o teste de variantes certas, endurecido); com a correção, os 29 testes do arquivo passam.
O teste do currículo « ouve e diz » foi acrescentado depois e trava a perda de « un film comique » na boca do jogador.
