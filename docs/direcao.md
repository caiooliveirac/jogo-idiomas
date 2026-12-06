# Direção do jogo (constituição)

Fonte única das regras aprovadas por Caio com o ChatGPT em 05/12 (issues #1, #4, #7, #8, #14). Pedagogia: [`pedagogia.md`](pedagogia.md). Pendências: [`vault-patch.md`](vault-patch.md).

**Diretriz central travada (#21, #4, coord. #18):** o jogo **não tem história linear**. O mundo sempre oferece múltiplos NPCs simultâneos em dados JSON reutilizáveis; o jogador escolhe por interesse ou habilidade; o progresso persiste por NPC e por habilidade; nenhuma abertura pode prender o jogador numa história única.

| # | Regra | Onde / status |
|---|---|---|
|1|Escolha livre: sem história linear; missão por interesse **ou** habilidade; meta de 6–7 opções simultâneas (barco/padaria são exemplos)|#1/#21 · 4 opções em JSON (`freiburg-storylets.json`); 6–7 em curso|
|2|Motor declarativo de situações/storylets, condições e consequências; conteúdo novo é JSON, não `if` por personagem; NPC lembra escolhas e muda preço/acesso|#4/#21 · `storylets.ts` (Jonas e Hanna em JSON; memória por NPC)|
|3|Pedagogia é patrimônio: XP ≠ proficiência por idioma; exposição ≠ evidência (ler ≠ ouvir, digitar ≠ falar, ajuda ≠ domínio); salvar palavra em qualquer texto, fila única|#1/#10 · feito (#12): `pedagogia.ts`, `vocab.ts`|
|4|Profissão e habilidade abrem ações reais (avaliar, fabricar, trocar, negociar, investigar, transportar); viagem nasce de pista, não de transporte|#1 · parcial (`professionAction`); expansão em curso|
|5|NPCs úteis fora de missão: base única de conhecimento, cada um sabe o seu, encaminha ou admite desconhecer; guia/FAQ flutuante; pergunta abre oportunidade e diário; sem IA paga|#7 · **pendente**|
|6|Agenda viva: 3 novidades/dia (encontro, oportunidade, surpresa), arco semanal, eventos sazonais; determinística por semente/estado/lacunas; ausência não pune; streak comemora|#4 · **pendente**|
|7|Inventário como autobiografia: item com procedência e efeito real (passe, bicicleta, ferramenta, coleção); várias rotas para item essencial; sem grind|#4 · **pendente**|
|8|Pesquisa antes de inventar: mecanismo comprovado (Tibia, Stardew, Animal Crossing, Duolingo…) → ação → aprendizagem → alternativa; sem copiar nome/asset. Teste: um fluente jogaria?|#4 · processo|
|9|Cidade é pacote JSON/assets, não motor novo; Freiburg → Strasbourg prova portabilidade → depois Japão/China; densidade antes de área; orçamento de render por aparelho|#8 · Strasbourg em esboço; pacote **pendente**|
|10|Custo: nada pago no runtime; reusar áudio/textos já pagos antes de gerar; conteúdo em lote com validador|vale sempre (`jogo-vozes`)|
|11|Entrega = efeito jogável integrado, com teste; vídeo só em marco visual; gates mantidos|vale sempre (`jogo-verificar`)|
|12|Jogador nunca fica preso: diário, dicas graduais, alternativas, save por cidade/NPC sem repetir abertura, rede tolerável|parcial (save por NPC + escolha livre; diário **pendente**)|

## Próximas entregas
1. Expandir Freiburg para 6–7 opções em JSON com profissões e procedência (regras 1, 4, 7).
2. Base canônica de conhecimento, guia/FAQ e diário (#7, regras 5, 12).
3. Pacote JSON multi-NPC de Strasbourg e travessia motivada (#8, regras 4, 9).
4. Agenda viva (regra 6), simulando 30 dias sem repetição.

Quem aplica uma regra cita o nº dela no PR e a evidência observável.
