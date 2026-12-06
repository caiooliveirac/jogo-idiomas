# Direção do jogo (constituição)

Fonte única das regras de produto aprovadas em 05/12 (issues #1, #4, #7, #8, #14). Pedagogia: [`pedagogia.md`](pedagogia.md). Pendências: [`vault-patch.md`](vault-patch.md).

| # | Regra | Onde / status |
|---|---|---|
|1|Escolha livre: missão pela história **ou** pela habilidade em atraso; meta de 6–7 opções simultâneas; sem trilho único|#1 · **entregue** (#12, #28): Quadro da Cidade com 7+ opções em Freiburg e 4 em Strasbourg (`missao.ts`, JSON)|
|2|Motor de situações, ações, condições e consequências; conteúdo novo é dado, não `if`; NPC lembra escolhas e muda acesso|**entregue** (#28): `storylets.ts`, `freiburg-mundo.json`, `strasbourg-storylets.json`, memória por NPC persistida|
|3|Pedagogia é patrimônio: XP ≠ proficiência; exposição ≠ evidência; salvar palavra em qualquer texto, fila única|#1/#10 · **entregue** (#12): `pedagogia.ts`, `vocab.ts`|
|4|Profissão e habilidade abrem ações reais (avaliar, fabricar, trocar, negociar, investigar, transportar); viagem nasce de pista|#1/#4 · **entregue** (#28): `profissoes.ts` no diálogo e `travelMotives` em `world.ts`/`trem.ts`|
|5|NPCs úteis fora de missão: base única canônica, encaminha ou admite que não sabe; guia/FAQ flutuante; anota no diário; zero IA paga|#7 · **entregue** (#28): `conhecimento.json`, `conhecimento.ts`, `diario.ts`, `guia.ts`, `#dialogo`|
|6|Agenda viva: 3 novidades/dia (encontro, oportunidade, surpresa), arco semanal, sazonal; ausência não pune; streak só comemora|#4 · **pendente** (próxima fatia sobre `storylets.ts`)|
|7|Inventário como autobiografia: item com procedência e efeito real; várias rotas para item essencial; sem grind|#4 · **entregue** (#28): `itemProvenance` e utilidade em `rpg.ts` + exibição em `ficha.ts`|
|8|Pesquisa antes de inventar: mecanismo comprovado → ação → aprendizagem → alternativa; sem copiar nome/asset|#4 · regra de processo|
|9|Cidade é pacote de conteúdo, não motor novo; Freiburg → Strasbourg prova portabilidade; densidade + orçamento de render medido|#8 · **entregue** (#28): Strasbourg JSON multi-NPC (4 opções), `cityDensityMetrics`, `scene.ts` `stats()`|
|10|Custo: nada pago no runtime; reusar áudio e textos já pagos; conteúdo em lote com validador|vale sempre (`jogo-vozes`)|
|11|Entrega = efeito jogável integrado, com teste; vídeo só em marco visual; gates mantidos|vale sempre (`jogo-verificar`)|
|12|Jogador nunca fica preso: diário, dicas graduais, alternativas, save sem repetir o barquinho|#18/#28 · **entregue**: `diario.ts`, `#guia`, save `world`+`diary` (barco não repete ao recarregar)|

## Próximas entregas
1. Agenda viva (regra 6), simulando 30 dias sem repetição sobre `storylets.ts`.
2. Validador de lote de conteúdo e expansão de vozes pré-gravadas (`jogo-vozes`).
3. Próximas cidades após consolidar Freiburg ↔ Strasbourg com o Caio.

Cite o nº da regra no PR e a evidência observável (teste ou percurso).
