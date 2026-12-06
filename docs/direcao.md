# Direção do jogo (constituição)

Fonte única das regras aprovadas em 05/12 (issues #1, #4, #7, #8, #14). Pedagogia: [`pedagogia.md`](pedagogia.md). Pendências: [`vault-patch.md`](vault-patch.md).

**Diretriz central (#21, #4, coord. #18):** o jogo **não tem história linear**. O mundo oferece múltiplos NPCs simultâneos em JSON reutilizável; o jogador escolhe por interesse ou habilidade; o progresso persiste por NPC/habilidade sem prender ninguém numa abertura única.

| # | Regra | Onde / status |
|---|---|---|
|1|Escolha livre: sem história linear; missão por interesse **ou** habilidade; 6–7+ opções simultâneas|#1/#21 · **entregue** (#12, #25, #39, #28): Quadro da Cidade com 8 opções em Freiburg e 4 em Strasbourg (`missao.ts`)|
|2|Motor declarativo de storylets, condições e consequências; conteúdo em JSON, não `if`; NPC lembra escolhas e muda preço/acesso|#4/#21 · **entregue** (#25, #39, #28): `storylets.ts`, `freiburg-storylets.json`, `freiburg-mundo.json`, `strasbourg-storylets.json`|
|3|Pedagogia é patrimônio: XP ≠ proficiência; exposição ≠ evidência; salvar palavra em qualquer texto, fila única|#1/#10 · **entregue** (#12): `pedagogia.ts`, `vocab.ts`|
|4|Profissão/habilidade abre ações reais (avaliar, fabricar, trocar, negociar, investigar, transportar); viagem nasce de pista|#1/#4 · **entregue** (#39, #27, #28): `profissoes.ts` no diálogo e `travelMotives` em `world.ts`/`trem.ts`|
|5|NPCs úteis fora de missão: base única canônica, encaminha ou admite desconhecer; guia/FAQ flutuante; anota no diário; sem IA paga|#7 · **entregue** (#26, #28): `conhecimento.json`, `conhecimento.ts`, `guia.ts`, `#guiaBtn` e `askNpcOutOfQuest`|
|6|Agenda viva: 3 novidades/dia, arco semanal, sazonais; determinística; ausência não pune; streak comemora|#4 · **pendente**|
|7|Inventário como autobiografia: item com procedência e efeito real; várias rotas; sem grind|#4 · **entregue** (#39, #28): `itemProvenance` em `rpg.ts`, exibido em `ficha.ts` e ações de profissão|
|8|Pesquisa antes de inventar: mecanismo comprovado → ação → aprendizagem → alternativa. Teste: um fluente jogaria?|#4 · processo|
|9|Cidade é pacote JSON/assets, não motor novo; Freiburg ↔ Strasbourg prova portabilidade → Japão/China; densidade e render medidos|#8 · **entregue** (#27, #28): Freiburg ↔ Strasbourg em JSON, `cityDensityMetrics` e `view.stats()` (`scene.ts`)|
|10|Custo: nada pago no runtime; reusar áudio/textos já pagos; conteúdo em lote com validador|vale sempre (`jogo-vozes`)|
|11|Entrega = efeito jogável integrado, com teste; vídeo só em marco visual; gates mantidos|vale sempre (`jogo-verificar`)|
|12|Jogador nunca fica preso: diário, dicas graduais, alternativas, save por cidade/NPC sem repetir abertura|**entregue** (#25, #26, #28): `diario.ts`, save `world`+`diary` sem repetir barco (#18) e fluxo livre|

## Próximas entregas
1. Revisão final da #21 (`t6`) e fechamento das issues `#7` e `#8`.
2. Agenda viva (regra 6), simulando 30 dias sem repetição.
3. Densidade de 12–16 NPCs úteis por cidade e 3ª cidade (Japão/China, P-34).

Quem aplica uma regra cita o nº dela no PR e a evidência observável.
