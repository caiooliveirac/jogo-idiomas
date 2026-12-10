# Issue #1003 — integração da `main` na branch da missão #819

## Por que o conflito persistia

A reconciliação anterior (#987, commit `a773bc1f`) entrou na branch da missão por **squash**: o conteúdo da
`main` até `3dd8b1aa` (#977) estava lá, mas sem o commit de merge. Para o git, a base comum continuava em
`7924954d`, e cada `git merge origin/main` tentava reaplicar 46 commits da `main` que já estavam no código, o que
gerava **53 arquivos em conflito** (add/add em arquivos de Kyoto e do Cairo, `metas.ts`, `prompt.ts`, `turno.ts`,
`dublin.ts`, `conversa-livre.ts`…).

Como confirmei qual `main` já estava integrada: comparei a árvore de `a773bc1f` com cada commit da `main` desde
`7924954d`. O menor número de arquivos diferentes (114) aparece em `3dd8b1aa`. Os 114 arquivos são só da missão
(fichas, prompt, local, turno, servidor de conversa, avaliador de qualidade, evidências). Nenhum foi apagado.

## Como foi feito

1. `git merge origin/main` (merge de verdade, com `MERGE_HEAD` = `42b63b7b`).
2. O conteúdo foi calculado com a base real: `git merge-tree --write-tree --merge-base=3dd8b1aa a773bc1f origin/main`.
   Com ela, a `main` trouxe só os 7 commits novos (#982, #984, #989, #990, #991, #997, #988), e restaram **6
   arquivos em conflito**. O tree resultante foi carregado no índice (`git read-tree --reset -u`) mantendo o
   `MERGE_HEAD`. O commit final tem dois pais: `a773bc1f` (missão) e `42b63b7b` (`main`).
3. Conferência: o tree final difere da `main` só nos 114 arquivos da missão e nos 6 testes do Cairo ajustados
   abaixo. Ele difere da missão só nos 50 arquivos da `main` desde `3dd8b1aa`.

## Conflitos e como cada intenção foi preservada

| Arquivo | Missão (#819) | `main` | Resolução |
|---|---|---|---|
| `src/ui/conversa-livre.ts` (timeout) | 20 s (Opus medium, #879) | 30 s (#988: 5 s mandava todo turno ao motor local) | **30 s**, decisão mais nova do dono, igual ao `proxy_read_timeout 30s` do nginx; a missão usa esforço `medium`, mais lento que o `low` medido na #988 |
| `src/ui/conversa-livre.ts` (transporte) | `try/catch` com `motivoLocal`/`detalheLocal`, `redirect: 'manual'`, para em `sem-rede`/`timeout` | `.catch`, `redirect: 'error'`, não repete após timeout | versão da missão: já não repete tempo esgotado (a intenção da #988) e mantém o rastreio do motivo local |
| `src/ui/conversa-livre.test.ts` | import em bloco com os novos símbolos | importa `TIMEOUT_CONVERSA_MS` | import da missão (já contém o símbolo); o teste da #988 (≥ 20 s) ficou e o teste da missão passa a exigir 30 s |
| `src/core/conversa/ficha-derivada.test.ts` | testa o piso derivado puro (`fichasDaCidade(..., {}, ...)`) | aceita derivado com capítulos quando todos os da cidade os têm; marca `done` dos capítulos | piso derivado da missão + fallback e flags de capítulos da `main` |
| `src/core/cairo-dikka.test.ts` | conversa 10 (4 moradores promovidos) | desafios = `cairo.challenges.length` | os dois |
| `src/core/cairo-fanus.test.ts` | conversa 10 | "ao menos 2 missões", fios com `arrayContaining` | os dois |
| `src/core/cairo-fios-2-revisao.test.ts` | checa os 4 promovidos (`cenaPrimeiro`) e `zeinab` sem capítulos | removeu a checagem de `zeinab` sem capítulos (#984 deu capítulos a ela) | promovidos da missão, sem a linha de `zeinab` |

### Ajustes semânticos (sem conflito textual)

Seis testes novos da `main` (`cairo-balah`, `cairo-kora`, `cairo-roshitta`, `cairo-tilifon`,
`cairo-fios-4-revisao`, `cairo-fios-6-revisao`) ainda supunham 6 fichas no Cairo. A missão promoveu `amira`,
`hoda`, `omar` e `zeinab` a fichas autorais com `cenaPrimeiro`. Os testes passam a esperar 10 fichas, mantêm as
checagens dos 6 originais e verificam que, nos 4 promovidos, a cena vem primeiro.

## Efeito da régua de ficha rica (#989) depois do merge

A #989 só ativa a régua quando as fichas trazem `genero`. As fichas da missão trazem, então a régua fica ativa.
Fichas que passam em `faltasFichaRica` após o merge:

| Cidade | Fichas | Ricas | O que mais falta |
|---|---|---|---|
| Dublin | 14 | 14 | — |
| Freiburg | 21 | 0 | `oportunidades` (20), `genero` (7) |
| Strasbourg | 12 | 0 | `oportunidades` (12), `genero` (3), `relacoes` (2) |
| Kyoto | 18 | 0 | `oportunidades` (18) |
| Xi'an | 10 | 0 | `oportunidades` (10), `genero` (6) |
| Cairo | 10 | 0 | `oportunidades` (10), `genero` (6) |

É o comportamento previsto pela #989: o eixo `conversa` das metas passa a pedir que essas fichas sejam
completadas. Nenhum teste nem check depende disso.

## Verificação

- `npx tsc -p .` → sem erros.
- Testes afetados durante a resolução (`src/core/conversa`, `src/core/metas.test.ts`, `src/core/cairo-*`,
  `src/core/kyoto-*`, `src/ui/conversa-livre.test.ts`, `server/`): primeiro 10 falhas, todas nos testes novos do
  Cairo que contavam 6 fichas; depois do ajuste, os 26 arquivos do Cairo passaram (488 testes).
- `npm run check` → **317 arquivos de teste, 5690 testes passaram** (1 falha esperada, 1 pulado), e peso,
  currículo, lista-alvo, validar-entrega e escala ficaram OK. Saída de 0. Resumo em `check-build.txt`.
- `npm run build` → cliente e servidor construídos, saída de 0.
