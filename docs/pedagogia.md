# Constituição Pedagógica

Contrato único do Princípio #3 (roteador raiz: [`docs/constituicao.md`](constituicao.md)). Decisões no vault `~/Idiomas/Idiomas`; memória de agentes não é fonte de verdade.

## 1. Princípio central
- Escolha dupla: ver [narrativa](contratos/narrativa-estado.md).
- **RPG ≠ proficiência:** nível, XP, dinheiro, itens e profissões (`src/core/rpg.ts`) não são CEFR. Proficiência é **por idioma** (`escuta`, `leitura`, `fala`, `escrita`, `gramática`, `vocabulário`).
- **Sem bloqueio por CEFR:** CEFR ajusta suporte e complexidade, nunca tranca aventuras ou países.
- **Recompensa só por evidência:** exige evidência observável real — nunca mera conclusão, clique assistido ou XP.
- **Honestidade de modalidade:** escuta exige áudio `.mp3` real + resposta demonstrada (**leitura/text-only ≠ escuta**); **digitação ≠ fala**; **ajuda ≠ domínio**.
- Escopo: ver [mundo](contratos/mundo-cidade.md). Intercalar modalidades e recuperação ativa; preservar input compreensível (i+1). **Autoria:** régua em `src/core/lexico.ts` (`npm run lexico`, skill `jogo-aprender`).

## 2. Contrato de desafio, previsão e evidência
Contrato: [`src/core/pedagogia.ts`](../src/core/pedagogia.ts) · catálogo: [`src/content/desafios.ts`](../src/content/desafios.ts) · NPCs/quests: [`src/content/freiburg.ts`](../src/content/freiburg.ts), [`strasbourg.ts`](../src/content/strasbourg.ts), [`rpg.ts`](../src/content/rpg.ts).

Todo desafio versionado declara: **modalidade**, **habilidade**, **nível e idioma**, **mecanismo**, **contexto narrativo**, **evidência observável** e **assistência**.
- **Previsão antes / evidência depois:** oportunidades declaradas no catálogo; ficha e cartões leem o perfil real de `Game.state` (fraquezas, interesses, revisões).
- **Evidência:** glosa/painel, repetição, devagar, seta, escolha guiada ou nova tentativa = só exposição (0 demonstrado). Produção validada e ação por pista linguística sem ajuda na 1ª tentativa = 1 demonstrado.

**Fatia real:** barco = `leitura-identificar` (sem mp3 do barco, nunca conta como escuta); padaria = produção livre validada por variantes, distinguindo escrita de voz. Cópia das opções e fuzzy match não provam produção.

## 3. Vocabulário único e A1/A2/B1
- **Serviço único ([`src/core/vocab.ts`](../src/core/vocab.ts)):** meta ainda parcial: selecionar e **salvar palavras em qualquer diálogo, documento, desafio, menu ou quest** para revisão espaçada; sem reinventar persistência por NPC nem SRS paralelo. Encontros automáticos não entram na fila. Só recuperação sem pista avança intervalo; dedup por idioma, artigo, caixa e espaços. Evolui [`src/core/lexicon.ts`](../src/core/lexicon.ts); `Lex.said` legado não prova recuperação.
- **A1/A2/B1:** mapa, nós e enredo únicos; variar suporte (`gloss`, seta, visibilidade/velocidade) e complexidade. Errar nunca trava.

## 4. Inventário (legado e áudio)
**Verificado:** 553 clipes no mundo e no manifesto; só `hug-zjgggl.mp3` gravado. **Inacessível aqui:** repo antigo `idiomas` e vault `~/Idiomas/Idiomas` ([`vault-patch.md`](vault-patch.md)). \*Legado = `idiomas` (auditar no Mac/magalu).

|Item|Origem|Licença|Compat.?|Decisão|
|---|---|---|---|---|
|CEFR|CoE 2020 + `types.ts`|© CoE (citação)|Sim|Régua de suporte, sem bloqueio|
|i+1|Krashen + legado\*|Aberta / \*|Sim|Aplicar em A1–B1; auditar \*|
|FSRS|`ts-fsrs` + legado\*|MIT / \*|Sim|SM-2 reduzido em `src/core/vocab.ts`; auditar \*|
|Recuperação ativa|Literatura + `sayFree`|Aberta / próp.|Sim|Peso pleno na evidência|
|Cloze|Literatura + legado\*|Aberta / \*|Sim|Lacuna guiada no diálogo de Lukas; teste isolado pendente|
|Escuta|`audio.ts` + legado\*|Próp. / \*|Sim|MP3 local obrigatório; barco textual|
|Leitura|`freiburg.ts` + legado\*|Próp. / \*|Sim|Diálogos/quests + toque léxico|
|Escrita|`sayFree` + legado\*|Próp. / \*|Parcial|Texto em `sayFree` (≠ fala)|
|Fala|Web Speech + legado\*|Browser / \*|Parcial|Transcrição opcional, sem medir pronúncia|
|Gramática|Legado\* (ausente aqui)|Inacessível|A ver|Auditar \* antes de criar|
|Léxico|`src/core/lexicon.ts` + legado\*|Próp. / \*|Sim|Unificar em `src/core/vocab.ts` (dedup)|
|Evidências|`game.ts` + legado\*|Próp. / \*|Sim|Formalizar em `pedagogia.ts`|
|Assistência|`hud.ts` + legado\*|Próp. / \*|Sim|Só exposição com ajuda|
|Diálogos|`freiburg.ts` + legado\*|Próp. / \*|Sim|Manter MVP; só ler \*|
|ElevenLabs|`public/voz/` (`eleven_v4`)|11Labs (a confirmar)|Sim|Reusar `hug-zjgggl.mp3`; zero API|
