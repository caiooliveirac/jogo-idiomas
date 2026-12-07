---
name: jogo-motor-npc
description: Motor único da conversa livre com moradores (ficha, memória por conta, Haiku pelo servidor, evidência do currículo). Use ao criar ou mudar morador que conversa, ao mexer em memória/lembrança de NPC, ou quando pedirem "conversar livre", "NPC lembrar", "Xi'an/Cairo com conversa".
---
# Motor de NPC (conversa livre)

Todo morador que conversa usa este motor; sem prompt por personagem. Depende de `jogo-curso` (ids do currículo) e `jogo-morador` (quem é, consequência). Spec: vault `specs/conversa-livre.md`.

**Onde mora cada coisa**
- Vault (autoria compartilhada): `conteudo/<cidade>/moradores/<id>.md` (biografia, relações, lugares, eventos possíveis, critério de progressão). Publicado para o jogo em `src/content/conversa/<cidade>.ts` (`Ficha` + `Unidade`).
- Conta (partida, servidor magalu `/var/www/jogo/dados`): encontros, lembranças por relação, promessas, preferências, evidência e revisão. Save local é espelho e junta na conta (`juntarPartidas`).
- Código: `src/core/conversa/` (motor, prompt, memória, caderno) e `server/` (único lugar com API paga; chave em `/etc/jogo-idiomas/conversa.env`).

**Ficha nova (uma por morador)**
1. `fatos` nunca se contradizem; `improvisavel` diz o que ele pode inventar; `desconhece` e `curiosidades` dão assunto.
2. `cadencia` varia na cidade (contador, lacônico, perguntador).
3. `objetos` e `oferece.exige` só com ids que existem em `curriculoDe(lang)` (sem id, sem evidência). Falta palavra? item `lex` no currículo (skill `jogo-curso`).
4. `encontros` com outros moradores: é só por eles que um fato não privado vira boato.
5. `local` com falas de reserva: o jogo conversa sem API.
6. Unidade: `alvos` usados por iniciativa do jogador concluem; `requer`, `oportunidades` (onde ele tem motivo) e `retorno` (outro morador).

**Memória** (`motor.ts`): tipos `contou` · `presenciou` · `prometeu` · `confirmado` · `ouviu`. Correção do jogador substitui (`corrige`). Contexto leva só as 6 mais pertinentes (assunto, importância, promessa aberta, menção recente pesa contra). Mostrar memória por gesto, apelido, guardar algo, cumprir promessa, pular apresentação.

**Prompt:** ficha + regras em cache (`sistemaEstavel`, sem nada dinâmico); hora, relação, repertório e lembranças no contexto curto. Mudou regra? suba `REGRAS_VERSAO`.

**Provar:** `npx vitest run src/core/conversa server`, `npm run check`; no PR a transcrição real e o custo (`/var/www/jogo/dados/log/<dia>.jsonl`).
