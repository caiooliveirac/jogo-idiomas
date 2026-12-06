# Direção do jogo (constituição)

Fonte única das regras aprovadas em 05/12 (issues #1, #4, #7, #8, #14). Pedagogia: [`pedagogia.md`](pedagogia.md). Pendências: [`vault-patch.md`](vault-patch.md).

**Diretriz central (#21, #4, coord. #18):** o jogo **não tem história linear**. O mundo oferece múltiplos NPCs simultâneos em JSON reutilizável; o jogador escolhe por interesse ou habilidade; o progresso persiste por NPC/habilidade sem prender ninguém numa abertura única.

| # | Regra | Onde / status |
|---|---|---|
|1|Escolha livre: sem história linear; missão por interesse **ou** habilidade; 6–7+ opções simultâneas|#1/#21 · **entregue** (#44): 8 opções em Freiburg, 4 em Strasbourg; escolha livre e percurso testados|
|2|Motor declarativo de storylets, condições e consequências; conteúdo em JSON, não `if`; NPC lembra escolhas e muda preço/acesso|#4/#21 · **parcial** (#44): storylets/reencontros JSON em 2 cidades; barco/corrida legados ainda no core|
|3|Pedagogia é patrimônio: XP ≠ proficiência; exposição ≠ evidência; salvar palavra em qualquer texto, fila única|#1/#10 · **entregue** (#12): `pedagogia.ts`, `vocab.ts`|
|4|Profissão/habilidade abre ações reais (avaliar, fabricar, trocar, negociar, investigar, transportar); viagem nasce de pista|#1/#4 · **parcial** (#44): avaliar, negociar, fabricar, investigar + viagem por pista; troca/transporte específicos pendentes|
|5|NPCs úteis fora de missão: base única canônica, encaminha ou admite desconhecer; guia/FAQ flutuante; anota no diário; sem IA paga|#7 · **entregue** (#44): 22 intenções, 13 perfis; consulta e diário mesmo após missão|
|6|Agenda viva: 3 novidades/dia, arco semanal, sazonais; determinística; ausência não pune; streak comemora|#4 · **pendente**|
|7|Inventário como autobiografia: item com procedência e efeito real; várias rotas; sem grind|#4 · **parcial** (#44): procedência/receitas/recados reais; reparo do Schiffle ainda pendente|
|8|Pesquisa antes de inventar: mecanismo comprovado → ação → aprendizagem → alternativa. Teste: um fluente jogaria?|#4 · processo|
|9|Cidade é pacote JSON/assets, não motor novo; Freiburg ↔ Strasbourg prova portabilidade → Japão/China; densidade e render medidos|#8 · **parcial** (#44): portabilidade provada; 9/4 NPCs úteis, densidade e FPS mobile pendentes|
|10|Custo: nada pago no runtime; reusar áudio/textos já pagos; conteúdo em lote com validador|vale sempre (`jogo-vozes`)|
|11|Entrega = efeito jogável integrado, com teste; vídeo só em marco visual; gates mantidos|vale sempre (`jogo-verificar`)|
|12|Jogador nunca fica preso: diário, dicas graduais, alternativas, save por cidade/NPC sem repetir abertura|**entregue** (#44): save/reload inclusive barco interrompido, diário e foco opcional|

## Próximas entregas
1. Aprovação do preview (#7); reconciliar gate/contratos da #14 conforme evidência da #44.
2. Agenda viva (regra 6), simulando 30 dias sem repetição; inventário do legado (#19).
3. Densidade 12–16, benchmark mobile 4/8/12 e só depois 3ª cidade (P-34).

Quem aplica uma regra cita o nº dela no PR e a evidência observável.
