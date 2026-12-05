# Constituição Pedagógica

Fonte única das regras pedagógicas. Memória de agentes **não** é fonte de verdade (decisões do dono moram em `~/Idiomas/Idiomas`).

## 1. Princípio central
- **Escolha dupla:** missão por interesse narrativo **ou** por habilidade linguística em atraso.
- **RPG ≠ proficiência:** nível, XP, dinheiro, itens e profissões (`src/core/rpg.ts`) não são CEFR. Proficiência é **por idioma** (`escuta`, `leitura`, `fala`, `escrita`, `gramática`, `vocabulário`).
- **Sem bloqueio por CEFR:** CEFR ajusta suporte e complexidade, nunca tranca aventuras.
- **Recompensa só por evidência:** exige evidência observável real — nunca mera conclusão, clique assistido ou XP.
- **Arquitetura preservada:** manter Freiburg (barco + padaria) e A1/A2/B1; repo antigo `idiomas` é só leitura/reaproveitamento (sem reativar missões).

## 2. Contrato de desafio, previsão e evidência
Contrato: [`src/core/pedagogia.ts`](../src/core/pedagogia.ts) · catálogo: [`src/content/desafios.ts`](../src/content/desafios.ts) · NPCs/quests: [`src/content/freiburg.ts`](../src/content/freiburg.ts), [`strasbourg.ts`](../src/content/strasbourg.ts), [`rpg.ts`](../src/content/rpg.ts).

Todo desafio versionado declara: **modalidade**, **habilidade**, **nível e idioma**, **mecanismo**, **contexto narrativo**, **evidência observável** e **assistência**.
- **Previsão antes / evidência depois:** quest exibe antes as oportunidades previstas; ao fim, registra a evidência real e atualiza o perfil do idioma (priorizar fraquezas, interesses e revisões).
- **Reconhecimento assistido × recuperação genuína:** acerto com tradução aberta, glosa, repetição lenta ou escolha assistida = *assistido* (peso parcial); sem ajuda na 1ª tentativa, cloze ou texto/voz livre = *recuperação genuína* (peso pleno).

## 3. Vocabulário único e A1/A2/B1
- **Serviço único ([`src/core/vocab.ts`](../src/core/vocab.ts)):** em diálogo, quest ou desafio, tocar palavra/expressão mostra significado/contexto, toca áudio **já disponível** (zero API paga) e salva para revisão espaçada com deduplicação e histórico por idioma. Evolui [`src/core/lexicon.ts`](../src/core/lexicon.ts); sem SRS paralelo.
- **A1/A2/B1 sem triplicar a cena:** mapa, nós e enredo são únicos; o nível muda só suporte (`gloss: sempre|toque|ajuda`, seta, visibilidade/velocidade) e complexidade linguística. Errar nunca trava.

## 4. Inventário (motor antigo, repo atual e áudio)
**Verificado:** código atual e `public/voz/` (`manifest.json`: 105 clipes `eleven_v4`; só `hug-zjgggl.mp3` gravado). **Inacessível aqui:** repo antigo `idiomas` (`~/idiomas`, `~/Projetos/idiomas`, `/`) e vault `~/Idiomas/Idiomas` ([`vault-patch.md`](vault-patch.md)). \*Legado = `idiomas` (auditar no Mac/magalu).

|Item|Origem|Licença|Compat.?|Decisão|
|---|---|---|---|---|
|CEFR|CoE 2020 + `types.ts`|© CoE (citação)|Sim|Régua de suporte, sem bloqueio|
|i+1|Krashen + legado\*|Aberta / \*|Sim|Aplicar em A1–B1; auditar \*|
|FSRS|`ts-fsrs` + legado\*|MIT / \*|Sim|Unificar em `vocab.ts`; ver \*|
|Recuperação ativa|Literatura + `sayFree`|Aberta / próp.|Sim|Peso pleno na evidência|
|Cloze|Literatura + legado\*|Aberta / \*|Sim|Modalidade em `desafios.ts`|
|Escuta|`audio.ts` + legado\*|Próp. / \*|Sim|Reusar mp3 local; sem glosa|
|Leitura|`freiburg.ts` + legado\*|Próp. / \*|Sim|Diálogos/quests + toque léxico|
|Escrita|`sayFree` + legado\*|Próp. / \*|Parcial|Evoluir `sayFree` e cloze|
|Fala|Web Speech + legado\*|Browser / \*|Parcial|Opcional, fallback texto|
|Gramática|Legado\* (ausente aqui)|Inacessível|A ver|Auditar \* antes de criar|
|Léxico|`lexicon.ts` + legado\*|Próp. / \*|Sim|Unificar em `vocab.ts` (dedup)|
|Evidências|`game.ts` + legado\*|Próp. / \*|Sim|Formalizar em `pedagogia.ts`|
|Assistência|`hud.ts` + legado\*|Próp. / \*|Sim|Ponderar evidência por ajuda|
|Diálogos|`freiburg.ts` + legado\*|Próp. / \*|Sim|Manter MVP; só ler \*|
|ElevenLabs|`public/voz/` (`eleven_v4`)|11Labs (pago)|Sim|Reusar `hug-zjgggl.mp3` (1/105); zero API|
