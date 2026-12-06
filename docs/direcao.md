# Direção do jogo (constituição)

Fonte única das regras de produto que o Caio aprovou com o ChatGPT em 05/12 (issues #1, #4, #7, #8, #14). Cada regra diz onde vive e se já está no jogo. Pedagogia em detalhe: [`pedagogia.md`](pedagogia.md). Números de design ainda abertos estão no [`vault-patch.md`](vault-patch.md) como pendências do Caio.

| # | Regra | Onde / status |
|---|---|---|
|1|Escolha livre: missão pela história **ou** pela habilidade em atraso; meta de 6–7 opções significativas ao mesmo tempo; sem trilho único (barco e padaria são exemplos)|#1 · contrato feito (#12); 6–7 opções **pendente**|
|2|Motor de situações, ações, condições e consequências; conteúdo novo é dado, não `if` por personagem; NPC lembra escolhas e isso muda acesso e acontecimentos|**pendente**: `game.ts` ainda tem Lena/Hug/regata no núcleo. Prova: duas histórias com a mesma ação e consequências diferentes|
|3|Pedagogia é patrimônio: XP ≠ proficiência por idioma; exposição não é evidência (ler ≠ ouvir, digitar ≠ falar, ajuda ≠ domínio); salvar palavra em qualquer texto, fila única|#1/#10 · feito (#12): `pedagogia.ts`, `vocab.ts`|
|4|Profissão e habilidade abrem ações reais (avaliar, fabricar, trocar, negociar, investigar, transportar); viagem nasce de pista, não de transporte|#1 · **pendente**|
|5|NPCs úteis fora de missão: base única de conhecimento, cada um sabe o seu, encaminha ou admite que não sabe; guia/FAQ flutuante; pergunta pode abrir oportunidade e anotar no diário; sem IA paga em runtime|#7 · **pendente**|
|6|Agenda viva: 3 novidades por dia (encontro, oportunidade, surpresa), arco semanal, eventos sazonais; seleção determinística por semente/estado/lacunas; ausência não pune; streak só comemora|#4 · **pendente** (depois do motor da regra 2)|
|7|Inventário como autobiografia: item com procedência e efeito real (passe de trem, bicicleta, ferramenta, coleção); várias rotas para item essencial; sem grind|#4 · **pendente**|
|8|Pesquisa antes de inventar: mecanismo comprovado (Tibia, Stardew, Animal Crossing, Duolingo…) → ação → aprendizagem → alternativa; sem copiar nome ou asset. Teste: um fluente ainda teria vontade de jogar?|#4 · regra de processo|
|9|Cidade é pacote de conteúdo, não motor novo; Freiburg → Strasbourg prova portabilidade → só então Japão/China; densidade antes de área; orçamento de render medido por aparelho|#8 · Strasbourg em esboço; pacote portável **pendente**|
|10|Custo: nada pago no runtime; reusar áudio e textos já pagos antes de gerar; conteúdo em lote com validador|vale sempre (`jogo-vozes`)|
|11|Entrega = efeito jogável integrado, com teste; vídeo só em marco visual; gates de revisão e publicação mantidos|vale sempre (`jogo-verificar`)|
|12|Jogador nunca fica preso: diário, dicas graduais, alternativas, save, rede tolerável|parcial (errar não trava); diário **pendente**|

## Ordem das próximas entregas
1. Motor de situações/storylets (regra 2) com duas histórias de Freiburg, tirando Lena/Hug/barco do núcleo.
2. Conhecimento dos NPCs e guia (#7) sobre esse motor.
3. Pacote de cidade e travessia Freiburg ↔ Strasbourg com motivo narrativo (#8, regra 4).
4. Agenda viva e itens com procedência (regras 6–7), simulando 30 dias sem repetição.

Quem aplica uma regra cita o número dela no PR e a evidência observável (teste ou percurso).
