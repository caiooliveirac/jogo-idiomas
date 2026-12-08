# Dublin — pacote jogável (issue #682, missão #674/t3)

Medido por `src/core/dublin-conteudo.test.ts` num `WorldDef` isolado (Dublin + cidades reais; `world.ts` intocado).

| métrica | valor |
|---|---|
| moradores úteis (`cityDensityMetrics`) | 14 (faixa 12–16) |
| opções simultâneas na chegada | 14 (meta ≥ 7) |
| atividades distintas | 7 (mala, mercado/jantar, sessão, medalhão, parque, Trinity, portas/trem) |
| nós de diálogo (iguais em A1/A2/B1) | 35 |
| fios no caderno | 7 |
| storylets (JSON) | 16 |
| desafios versionados | 8 (leitura-identificar 4, fala-livre 3, escolha-dialogo 1; zero escuta) |
| palavras no `lexicon` | 21, todas com ≥ 3 aparições por nível de estreia |
| `validateWorldContent` | ok, 0 erros |
| `conferirNorte` | [] (com a ponte `curriculoEnDublin`) |
| turista do primeiro botão A1/A2/B1 | sem regressão |
| régua (`regua`, `duplicadas`, `revSemPalavra`, `estreiasCurtas`) | 0 achados (raridade suspensa: não há `freq-en.txt` na base) |

Saída do teste: [teste-dublin.txt](teste-dublin.txt).
