# Produção de arte e movimento

Vale para personagens, objetos, fachadas, câmera e animação. Mantenha aqui o ciclo em andamento. O histórico fica no Git. Antes de iniciar, confira o estado e os PRs abertos para evitar repetir um experimento.

1. **Escolher um problema visível.** Descrever o que o jogador percebe, em qual ação e a que distância. Escolher o problema de maior impacto que caiba em um trecho jogável. Registrar a versão de partida e como repetir o trecho.
2. **Escolher uma intervenção.** Conferir o código, o acervo e as tentativas anteriores. Pesquisar uma referência quando ela mudar a decisão. Preferir reuso ou adaptação ao gerar outra peça. Se a tentativa falhar, registrar o motivo antes de mudar de abordagem.
3. **Executar no jogo.** Trabalhar no trecho escolhido usando a câmera e a interação reais. Usar a mesma rota antes e depois. Para movimento e escala, começar com os números de `npm run escala`; medir também o comportamento específico do NPC ou objeto que foi alterado.
4. **Julgar o resultado.** Comparar antes/depois, mantendo aparelho e enquadramento quando medir fluidez. Rodar as verificações da sessão. Reservar a captura curta para o marco em que silhueta, gesto ou leitura precisam de um olhar humano. Se faltar aparelho ou avaliação artística, registrar a pendência.
5. **Passar o avanço adiante.** Atualizar o quadro abaixo no mesmo PR da mudança, com evidência e a próxima ação executável. Uma falha volta ao passo 2. Após aprovação visual, guardar a peça ou rotina com caminho de uso e provar o reuso num segundo caso antes de aplicá-la em lote. Registrar gasto de geração e tokens quando disponível. Manter apenas uma entrada por frente ativa.

## Ponto de retomada

| Frente | Estado e referência | Próxima ação | Como decidir |
|---|---|---|---|
| Padaria de Freiburg | Diagnóstico por leitura em `3215178`. Em `src/render/scene.ts`, Frau Hug anda no eixo X com orientação fixa. Ao abrir diálogo o deslocamento passa a usar outro relógio e amplitude. O pão está ligado ao corpo. A prova jogável está pendente. | Com o modelo atual, repetir ida, volta e abertura de conversa no meio do trajeto. Medir orientação versus deslocamento e maior salto de posição ao abrir diálogo. Corrigir a rotina e repetir a mesma sequência. | Anda de frente nas duas direções e interrompe o serviço onde está. Registrar valores antes/depois e o que resta avaliar no celular. Depois, testar a entrega do pão da mão à prateleira. |

Quando a rotina estiver validada, usar a mesma padaria para avaliar a silhueta da padeira, do Brötchen e da Brezel na distância normal de jogo. Guardar o gesto de apanhar e depositar para o próximo comerciante. A escolha de figurino, malha e pacote de arte permanece em aberto até o teste na cena.
