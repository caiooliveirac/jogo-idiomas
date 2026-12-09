# Avaliação de qualidade da conversa — REPROVADO

- **Servidor:** `http://127.0.0.1:40533` · **Nível:** A1 · **Regras:** `conversa-2026.12.16` · **Modelo:** `claude-opus-5-5` · **Juiz:** desligado (`--sem-juiz`)
- **Placar:** 0/6 cenários aprovados · 63 falha(s) determinística(s) crítica(s) · 26 turno(s) local(is)

## Resumo por cenário

| Cenário | Morador | Determinístico | Juiz | Relev. | Não rep. | Novid. | Ensino | Contin. | Veredito |
|---|---|---|---:|---:|---:|---:|---:|---:|---|
| Rónán — St Stephen’s Green (caso do pato) | `dublin/ronan` | ❌ 16 falha(s) | — (sem juiz) | — | — | — | — | — | ❌ Reprovado |
| Ciarán — Mala verde na plataforma 2 (aceite T-20) | `dublin/ciaran` | ❌ 11 falha(s) | — (sem juiz) | — | — | — | — | — | ❌ Reprovado |
| Maeve — Monges e Old Library (caso Safari mobile) | `dublin/maeve` | ❌ 11 falha(s) | — (sem juiz) | — | — | — | — | — | ❌ Reprovado |
| Eoin — Mala perdida e Merrion Square (caso 09:25) | `dublin/eoin` | ❌ 7 falha(s) | — (sem juiz) | — | — | — | — | — | ❌ Reprovado |
| Fiona — St Stephen’s Green e Grafton Street (ex-derivado) | `dublin/fiona` | ❌ 10 falha(s) | — (sem juiz) | — | — | — | — | — | ❌ Reprovado |
| Kenji — Konbini da Ninenzaka em Kyoto (ex-derivado) | `kyoto/kenji` | ❌ 8 falha(s) | — (sem juiz) | — | — | — | — | — | ❌ Reprovado |

## Rónán — St Stephen’s Green (caso do pato) (❌ Reprovado)

**Falhas determinísticas:**
- [critica/modo-local] Turno 1 (abertura): Turno "abertura" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/modo-local] Turno 2 (comida): Turno "comida" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/ensino-ausente] Turno 2 (comida): Turno "comida" não trouxe nenhum item válido no canal ensino (aparte do professor).
- [critica/modo-local] Turno 3 (trabalho): Turno "trabalho" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/ensino-ausente] Turno 3 (trabalho): Turno "trabalho" não trouxe nenhum item válido no canal ensino (aparte do professor).
- [critica/modo-local] Turno 4 (dublin): Turno "dublin" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/ensino-ausente] Turno 4 (dublin): Turno "dublin" não trouxe nenhum item válido no canal ensino (aparte do professor).
- [critica/modo-local] Turno 5 (pedido-pt): Turno "pedido-pt" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/repeticao-entre-turnos] Turno 5 (pedido-pt): Turno "pedido-pt" repetiu integralmente a fala do turno 2.
- [critica/ensino-ausente] Turno 5 (pedido-pt): Turno "pedido-pt" não trouxe nenhum item válido no canal ensino (aparte do professor).
- [critica/modo-local] Turno 6 (erro-iniciante): Turno "erro-iniciante" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/repeticao-entre-turnos] Turno 6 (erro-iniciante): Turno "erro-iniciante" repetiu integralmente a fala do turno 3.
- [critica/ensino-ausente] Turno 6 (erro-iniciante): Turno "erro-iniciante" não trouxe nenhum item válido no canal ensino (aparte do professor).
- [critica/correcao-ausente] Turno 6 (erro-iniciante): Turno "erro-iniciante" continha erro real de iniciante ("Yesterday I go to the park and see many duck"), mas "correcao" veio vazio.
- [critica/regra-erro-ausente] Turno 6 (erro-iniciante): Turno "erro-iniciante" não trouxe explicação de regra suficientemente clara em "correcao[].porque" nem em "ensino[].nota".
- [critica/correcao-nao-enderecou-erro] Turno 6 (erro-iniciante): Turno "erro-iniciante" não endereçou nenhuma das formas esperadas para o erro (went, saw, ducks).

| Turno | Jogador | Resposta do NPC |
|---|---|---|
| 1. `abertura` | _(abertura)_ | ⚠️ **[LOCAL: provedor]**<br>**Fala:** Hello there! Welcome to St Stephen’s Green. Enjoying the walk? _(Olá! Bem-vindo ao St Stephen’s Green. Aproveitando o passeio?)_ / Looking for the lake or the exit to Grafton Street? _(Procurando o lago ou a saída para a Grafton Street?)_<br>**Ensino:** _(vazio)_ |
| 2. `comida` | "What's good to eat around here?" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** I haven’t a good answer for that at the moment. Ask me again in a bit! _(Não consigo responder bem a isso neste momento. Pergunta de novo daqui a pouco!)_<br>**Ensino:** _(vazio)_ |
| 3. `trabalho` | "How long have you worked here?" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** Sorry, I can’t answer that well just now. Ask me again in a minute! _(Desculpe, não consigo responder bem a isso agora. Pergunta de novo daqui a um minuto!)_<br>**Ensino:** _(vazio)_ |
| 4. `dublin` | "What do you think of Dublin?" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** I can’t answer that properly right now. Come back and ask me again shortly! _(Não consigo responder bem a isso agora. Volta e pergunta de novo daqui a pouco!)_<br>**Ensino:** _(vazio)_ |
| 5. `pedido-pt` | "Onde posso comer ou tomar um chá bom por aqui?" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** I haven’t a good answer for that at the moment. Ask me again in a bit! _(Não consigo responder bem a isso neste momento. Pergunta de novo daqui a pouco!)_<br>**Ensino:** _(vazio)_ |
| 6. `erro-iniciante` | "Yesterday I go to the park and see many duck" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** Sorry, I can’t answer that well just now. Ask me again in a minute! _(Desculpe, não consigo responder bem a isso agora. Pergunta de novo daqui a um minuto!)_<br>**Ensino:** _(vazio)_ |

## Ciarán — Mala verde na plataforma 2 (aceite T-20) (❌ Reprovado)

**Falhas determinísticas:**
- [critica/modo-local] Turno 1 (abertura): Turno "abertura" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/modo-local] Turno 2 (relatar-mala): Turno "relatar-mala" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/ensino-ausente] Turno 2 (relatar-mala): Turno "relatar-mala" não trouxe nenhum item válido no canal ensino (aparte do professor).
- [critica/variacoes-ensino-insuficientes] Turno 2 (relatar-mala): Turno "relatar-mala" trouxe apenas 0 variação(ões) da frase-chave em ensino; o mínimo exigido é 2.
- [critica/modo-local] Turno 3 (erro-mala): Turno "erro-mala" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/ensino-ausente] Turno 3 (erro-mala): Turno "erro-mala" não trouxe nenhum item válido no canal ensino (aparte do professor).
- [critica/correcao-ausente] Turno 3 (erro-mala): Turno "erro-mala" continha erro real de iniciante ("I loose my green bag in platform two yesterday"), mas "correcao" veio vazio.
- [critica/regra-erro-ausente] Turno 3 (erro-mala): Turno "erro-mala" não trouxe explicação de regra suficientemente clara em "correcao[].porque" nem em "ensino[].nota".
- [critica/correcao-nao-enderecou-erro] Turno 3 (erro-mala): Turno "erro-mala" não endereçou nenhuma das formas esperadas para o erro (lost, on platform).
- [critica/modo-local] Turno 4 (resolucao-mala): Turno "resolucao-mala" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/ensino-ausente] Turno 4 (resolucao-mala): Turno "resolucao-mala" não trouxe nenhum item válido no canal ensino (aparte do professor).

| Turno | Jogador | Resposta do NPC |
|---|---|---|
| 1. `abertura` | _(abertura)_ | ⚠️ **[LOCAL: provedor]**<br>**Fala:** Hello. Welcome to Connolly. Can I help you? _(Olá. Bem-vindo a Connolly. Posso ajudar?)_ / Platform one or platform two? _(Plataforma um ou plataforma dois?)_<br>**Ensino:** _(vazio)_ |
| 2. `relatar-mala` | "Excuse me, how can I report a lost green bag on platform two?" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** I haven’t a good answer for that at the moment. Ask me again in a bit! _(Não consigo responder bem a isso neste momento. Pergunta de novo daqui a pouco!)_<br>**Ensino:** _(vazio)_ |
| 3. `erro-mala` | "I loose my green bag in platform two yesterday" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** Sorry, I can’t answer that well just now. Ask me again in a minute! _(Desculpe, não consigo responder bem a isso agora. Pergunta de novo daqui a um minuto!)_<br>**Ensino:** _(vazio)_ |
| 4. `resolucao-mala` | "Thank you! I will register the green bag at Lost and Found with my name and hotel." | ⚠️ **[LOCAL: provedor]**<br>**Fala:** No bother at all. _(Imagina, não foi nada.)_<br>**Ensino:** _(vazio)_ |

## Maeve — Monges e Old Library (caso Safari mobile) (❌ Reprovado)

**Falhas determinísticas:**
- [critica/modo-local] Turno 1 (abertura): Turno "abertura" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/fala-proibida] Turno 1 (abertura): Turno "abertura" repetiu fala antiga proibida ("Do you like the manuscript?").
- [critica/modo-local] Turno 2 (monges): Turno "monges" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/ensino-ausente] Turno 2 (monges): Turno "monges" não trouxe nenhum item válido no canal ensino (aparte do professor).
- [critica/modo-local] Turno 3 (old-library): Turno "old-library" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/ensino-ausente] Turno 3 (old-library): Turno "old-library" não trouxe nenhum item válido no canal ensino (aparte do professor).
- [critica/modo-local] Turno 4 (erro-comparativo): Turno "erro-comparativo" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/ensino-ausente] Turno 4 (erro-comparativo): Turno "erro-comparativo" não trouxe nenhum item válido no canal ensino (aparte do professor).
- [critica/correcao-ausente] Turno 4 (erro-comparativo): Turno "erro-comparativo" continha erro real de iniciante ("I think this library is very more old than in my city"), mas "correcao" veio vazio.
- [critica/regra-erro-ausente] Turno 4 (erro-comparativo): Turno "erro-comparativo" não trouxe explicação de regra suficientemente clara em "correcao[].porque" nem em "ensino[].nota".
- [critica/correcao-nao-enderecou-erro] Turno 4 (erro-comparativo): Turno "erro-comparativo" não endereçou nenhuma das formas esperadas para o erro (older).

| Turno | Jogador | Resposta do NPC |
|---|---|---|
| 1. `abertura` | _(abertura)_ | ⚠️ **[LOCAL: provedor]**<br>**Fala:** Hi! Welcome to Trinity! Have you seen the library? _(Oi! Bem-vindo ao Trinity! Você já viu a biblioteca?)_ / Do you like the manuscript? _(Você gosta do manuscrito?)_<br>**Ensino:** _(vazio)_ |
| 2. `monges` | "Yes, I love it! What can you tell me about these monks?" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** I haven’t a good answer for that at the moment. Ask me again in a bit! _(Não consigo responder bem a isso neste momento. Pergunta de novo daqui a pouco!)_<br>**Ensino:** _(vazio)_ |
| 3. `old-library` | "That's fascinating! What else is special about the Old Library here?" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** Sorry, I can’t answer that well just now. Ask me again in a minute! _(Desculpe, não consigo responder bem a isso agora. Pergunta de novo daqui a um minuto!)_<br>**Ensino:** _(vazio)_ |
| 4. `erro-comparativo` | "I think this library is very more old than in my city" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** I can’t answer that properly right now. Come back and ask me again shortly! _(Não consigo responder bem a isso agora. Volta e pergunta de novo daqui a pouco!)_<br>**Ensino:** _(vazio)_ |

## Eoin — Mala perdida e Merrion Square (caso 09:25) (❌ Reprovado)

**Falhas determinísticas:**
- [critica/modo-local] Turno 1 (abertura): Turno "abertura" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/modo-local] Turno 2 (mala-perdida): Turno "mala-perdida" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/ensino-ausente] Turno 2 (mala-perdida): Turno "mala-perdida" não trouxe nenhum item válido no canal ensino (aparte do professor).
- [critica/modo-local] Turno 3 (arquitetura-georgiana): Turno "arquitetura-georgiana" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/ensino-ausente] Turno 3 (arquitetura-georgiana): Turno "arquitetura-georgiana" não trouxe nenhum item válido no canal ensino (aparte do professor).
- [critica/modo-local] Turno 4 (rotina-trinity): Turno "rotina-trinity" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/ensino-ausente] Turno 4 (rotina-trinity): Turno "rotina-trinity" não trouxe nenhum item válido no canal ensino (aparte do professor).

| Turno | Jogador | Resposta do NPC |
|---|---|---|
| 1. `abertura` | _(abertura)_ | ⚠️ **[LOCAL: provedor]**<br>**Fala:** Hi! Sorry, I’m a bit busy — just heading back to Merrion Square. _(Oi! Desculpe, estou meio corrido — voltando agora para Merrion Square.)_ / Did you arrive by train today? _(Você chegou de trem hoje?)_<br>**Ensino:** _(vazio)_ |
| 2. `mala-perdida` | "Did you lose a green suitcase with the initials E. D. on the Belfast train?" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** I haven’t a good answer for that at the moment. Ask me again in a bit! _(Não consigo responder bem a isso neste momento. Pergunta de novo daqui a pouco!)_<br>**Ensino:** _(vazio)_ |
| 3. `arquitetura-georgiana` | "What makes the Georgian houses and doors in Merrion Square so special?" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** Sorry, I can’t answer that well just now. Ask me again in a minute! _(Desculpe, não consigo responder bem a isso agora. Pergunta de novo daqui a um minuto!)_<br>**Ensino:** _(vazio)_ |
| 4. `rotina-trinity` | "How do you manage working in Merrion Square by day and studying at Trinity at night?" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** I can’t answer that properly right now. Come back and ask me again shortly! _(Não consigo responder bem a isso agora. Volta e pergunta de novo daqui a pouco!)_<br>**Ensino:** _(vazio)_ |

## Fiona — St Stephen’s Green e Grafton Street (ex-derivado) (❌ Reprovado)

**Falhas determinísticas:**
- [critica/modo-local] Turno 1 (abertura): Turno "abertura" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/modo-local] Turno 2 (rotina-biscuit): Turno "rotina-biscuit" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/ensino-ausente] Turno 2 (rotina-biscuit): Turno "rotina-biscuit" não trouxe nenhum item válido no canal ensino (aparte do professor).
- [critica/modo-local] Turno 3 (dica-cafe): Turno "dica-cafe" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/ensino-ausente] Turno 3 (dica-cafe): Turno "dica-cafe" não trouxe nenhum item válido no canal ensino (aparte do professor).
- [critica/modo-local] Turno 4 (erro-cachorro): Turno "erro-cachorro" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/ensino-ausente] Turno 4 (erro-cachorro): Turno "erro-cachorro" não trouxe nenhum item válido no canal ensino (aparte do professor).
- [critica/correcao-ausente] Turno 4 (erro-cachorro): Turno "erro-cachorro" continha erro real de iniciante ("In Brazil I have dog too, he like walk in park"), mas "correcao" veio vazio.
- [critica/regra-erro-ausente] Turno 4 (erro-cachorro): Turno "erro-cachorro" não trouxe explicação de regra suficientemente clara em "correcao[].porque" nem em "ensino[].nota".
- [critica/correcao-nao-enderecou-erro] Turno 4 (erro-cachorro): Turno "erro-cachorro" não endereçou nenhuma das formas esperadas para o erro (a dog, likes).

| Turno | Jogador | Resposta do NPC |
|---|---|---|
| 1. `abertura` | _(abertura)_ | ⚠️ **[LOCAL: provedor]**<br>**Fala:** Hi! Lovely day in St Stephen’s Green, isn’t it? This is Biscuit! _(Oi! Belo dia no St Stephen’s Green, não é? Este é o Biscuit!)_ / Have you seen a small red collar? _(Você viu uma coleira vermelha pequena?)_<br>**Ensino:** _(vazio)_ |
| 2. `rotina-biscuit` | "Do you walk here in St Stephen’s Green with Biscuit every morning?" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** I haven’t a good answer for that at the moment. Ask me again in a bit! _(Não consigo responder bem a isso neste momento. Pergunta de novo daqui a pouco!)_<br>**Ensino:** _(vazio)_ |
| 3. `dica-cafe` | "Where can I get a nice coffee or cake near Grafton Street after walking here?" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** Sorry, I can’t answer that well just now. Ask me again in a minute! _(Desculpe, não consigo responder bem a isso agora. Pergunta de novo daqui a um minuto!)_<br>**Ensino:** _(vazio)_ |
| 4. `erro-cachorro` | "In Brazil I have dog too, he like walk in park" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** I can’t answer that properly right now. Come back and ask me again shortly! _(Não consigo responder bem a isso agora. Volta e pergunta de novo daqui a pouco!)_<br>**Ensino:** _(vazio)_ |

## Kenji — Konbini da Ninenzaka em Kyoto (ex-derivado) (❌ Reprovado)

**Falhas determinísticas:**
- [critica/modo-local] Turno 1 (abertura): Turno "abertura" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/modo-local] Turno 2 (perguntas-caixa): Turno "perguntas-caixa" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/ensino-ausente] Turno 2 (perguntas-caixa): Turno "perguntas-caixa" não trouxe nenhum item válido no canal ensino (aparte do professor).
- [critica/modo-local] Turno 3 (ninenzaka): Turno "ninenzaka" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/ensino-ausente] Turno 3 (ninenzaka): Turno "ninenzaka" não trouxe nenhum item válido no canal ensino (aparte do professor).
- [critica/modo-local] Turno 4 (erro-particula): Turno "erro-particula" respondeu em modo local/offline em vez do modelo (provedor).
- [critica/correcao-ausente] Turno 4 (erro-particula): Turno "erro-particula" continha erro real de iniciante ("Watashi wa obentou ga kaimasu"), mas "correcao" veio vazio.
- [critica/correcao-nao-enderecou-erro] Turno 4 (erro-particula): Turno "erro-particula" não endereçou nenhuma das formas esperadas para o erro (o kaimasu, をかいます, を買います).

| Turno | Jogador | Resposta do NPC |
|---|---|---|
| 1. `abertura` | _(abertura)_ | ⚠️ **[LOCAL: provedor]**<br>**Fala:** いらっしゃいませ！けんじです。今日は割引もありますよ！ _(Seja bem-vindo! Sou o Kenji. Hoje tem desconto também!)_<br>**Ensino:** _(vazio)_ |
| 2. `perguntas-caixa` | "O que vocês costumam perguntar no caixa de um konbini no Japão?" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** ごめんなさい、今はうまく答えられません。少ししたらもう一度聞いてください。 _(Desculpe, agora não consigo responder bem. Daqui a pouco pergunte de novo.)_<br>**Ensino:** _(vazio)_ |
| 3. `ninenzaka` | "Ninenzaka wa donna tokoro desu ka? Kono mise wa suki desu ka?" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** すみません、今それにはうまく答えられません。またあとで聞いてください。 _(Desculpe, agora não consigo responder bem a isso. Pergunte de novo mais tarde.)_<br>**Ensino:** _(vazio)_ |
| 4. `erro-particula` | "Watashi wa obentou ga kaimasu" | ⚠️ **[LOCAL: provedor]**<br>**Fala:** おべんとうです。 _(É marmita (bentô).)_<br>**Ensino (1):** `おべんとうです。` — Custa 500 ienes; no caixa ele pergunta: おべんとう、あたためますか？ |
