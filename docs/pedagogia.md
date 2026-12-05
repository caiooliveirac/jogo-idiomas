# Constituição Pedagógica

Contrato único. Decisões no vault `~/Idiomas/Idiomas`; memória de agentes não é fonte de verdade.

## 1. Princípio central
- **Escolha dupla:** missão por interesse narrativo **ou** por habilidade linguística em atraso.
- **RPG ≠ proficiência:** nível, XP, dinheiro, itens e profissões (`src/core/rpg.ts`) não são CEFR. Proficiência é **por idioma** (`escuta`, `leitura`, `fala`, `escrita`, `gramática`, `vocabulário`).
- **Sem bloqueio por CEFR:** CEFR ajusta suporte e complexidade, nunca tranca aventuras.
- **Recompensa só por evidência:** exige evidência observável real — nunca mera conclusão, clique assistido ou XP.
- **Preservar** Freiburg (barco + padaria) e A1/A2/B1; legado `idiomas` só leitura/reuso.

## 2. Contrato de desafio, previsão e evidência
Contrato: [`src/core/pedagogia.ts`](../src/core/pedagogia.ts) · catálogo: [`src/content/desafios.ts`](../src/content/desafios.ts) · NPCs/quests: [`src/content/freiburg.ts`](../src/content/freiburg.ts), [`strasbourg.ts`](../src/content/strasbourg.ts), [`rpg.ts`](../src/content/rpg.ts).

Todo desafio versionado declara: **modalidade**, **habilidade**, **nível e idioma**, **mecanismo**, **contexto narrativo**, **evidência observável** e **assistência**.
- **Previsão antes / evidência depois:** oportunidades declaradas no catálogo; ficha e cartões leem o perfil real de `Game.state` (fraquezas, interesses, revisões).
- **Evidência:** glosa/painel, repetição, devagar, seta, escolha guiada ou nova tentativa = só exposição (0 demonstrado). Produção validada e ação por pista linguística sem ajuda na 1ª tentativa = 1 demonstrado.

**Fatia real:** barco = leitura de pista + ação (sem mp3 do barco); padaria = produção livre validada por variantes, escrita ou voz. Cópia das opções e fuzzy match não provam produção.

## 3. Vocabulário único e A1/A2/B1
- **Serviço único ([`src/core/vocab.ts`](../src/core/vocab.ts)):** em diálogo, quest ou desafio, tocar termo do acervo consulta contexto/áudio disponível e permite salvar. Encontros automáticos não entram na fila. Só recuperação sem pista avança intervalo; dedup por idioma, artigo, caixa e espaços. Evolui [`src/core/lexicon.ts`](../src/core/lexicon.ts); sem SRS paralelo; `Lex.said` legado não prova recuperação.
- **A1/A2/B1:** mapa, nós e enredo únicos; variar suporte (`gloss`, seta, visibilidade/velocidade) e complexidade. Errar nunca trava.

## 4. Inventário (legado e áudio)
**Verificado:** 105 clipes previstos; só `hug-zjgggl.mp3` gravado. **Inacessível aqui:** repo antigo `idiomas` (`~/idiomas`, `~/Projetos/idiomas`, `/`) e vault `~/Idiomas/Idiomas` ([`vault-patch.md`](vault-patch.md)). \*Legado = `idiomas` (auditar no Mac/magalu).

|Item|Origem|Licença|Compat.?|Decisão|
|---|---|---|---|---|
|CEFR|CoE 2020 + `types.ts`|© CoE (citação)|Sim|Régua de suporte, sem bloqueio|
|i+1|Krashen + legado\*|Aberta / \*|Sim|Aplicar em A1–B1; auditar \*|
|FSRS|`ts-fsrs` + legado\*|MIT / \*|Sim|SM-2 reduzido em `vocab.ts`; auditar \*|
|Recuperação ativa|Literatura + `sayFree`|Aberta / próp.|Sim|Peso pleno na evidência|
|Cloze|Literatura + legado\*|Aberta / \*|Sim|Tipo no contrato; sem exercício nesta fatia|
|Escuta|`audio.ts` + legado\*|Próp. / \*|Sim|MP3 local; barco textual|
|Leitura|`freiburg.ts` + legado\*|Próp. / \*|Sim|Diálogos/quests + toque léxico|
|Escrita|`sayFree` + legado\*|Próp. / \*|Parcial|Texto em `sayFree`|
|Fala|Web Speech + legado\*|Browser / \*|Parcial|Transcrição opcional, sem medir pronúncia|
|Gramática|Legado\* (ausente aqui)|Inacessível|A ver|Auditar \* antes de criar|
|Léxico|`lexicon.ts` + legado\*|Próp. / \*|Sim|Unificar em `vocab.ts` (dedup)|
|Evidências|`game.ts` + legado\*|Próp. / \*|Sim|Formalizar em `pedagogia.ts`|
|Assistência|`hud.ts` + legado\*|Próp. / \*|Sim|Só exposição com ajuda|
|Diálogos|`freiburg.ts` + legado\*|Próp. / \*|Sim|Manter MVP; só ler \*|
|ElevenLabs|`public/voz/` (`eleven_v4`)|11Labs (a confirmar)|Sim|Reusar `hug-zjgggl.mp3` (1/105); zero API|
