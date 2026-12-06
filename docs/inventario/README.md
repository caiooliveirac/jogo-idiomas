# Inventário do jogo antigo (`caiooliveirac/idiomas`) e guia de decisão

> **Status:** somente leitura e diagnóstico. **Nenhum conteúdo, áudio, modelo 3D ou código do jogo antigo foi migrado neste PR.** Tudo aguarda decisão antes da Fatia 1.

- **Fonte auditada:** `caiooliveirac/idiomas` · branch `main` · commit `789aaaf` (`2026-12-05`, PRs #500–#505) · **2.080 arquivos / 160,7 MiB** no git.
- **Manifesto completo em dados:** [`jogo-antigo.json`](jogo-antigo.json) (gerado por `scripts/inventario-legado.mjs`, 23 itens: **9 aproveitar direto**, **8 converter**, **6 largar**).

---

## 1. Resumo executivo dos números reais

Cobertura por caminhos: **2.018 de 2.080 arquivos** referenciados; 62 restantes discriminados por grupo no JSON (infra, testes auxiliares e módulos transversais, sem decisão de migração automática). `kit.json` é referência compartilhada entre mundo e modelos 3D, não dois ativos. Os totais de descarte são de grupos disjuntos; não somar unidades heterogêneas. Pesos em MiB/KiB (1.024).

O trabalho recente dos PRs #500–#505 (**pipeline `historia/1`**, capítulo **"Ajudante no café"** em `cafe-carreira.json`, **`padaria.json`**, **`misterio-pao.json`**, revisão em enredo `revisao/de.json` e as **4 skills**) **não se perde**: os JSONs entram inteiros no `jogo-idiomas` (Fatia 1) sem reescrever nenhuma fala, preservando textos para conferir correspondência com MP3 pagos.

### Aproveitar direto (9 itens)

| ID | O que é | Quantidade real | Esforço | Destino no `jogo-idiomas` | Caminho concreto |
|---|---|---:|---|---|---|
| `textos-dialogo-historias-json` | Histórias em JSON `historia/1` (PRs 500–505: `cafe-carreira.json` "Ajudante no café", `padaria.json`, `misterio-pao.json`) + `personas.json` | **67 falas** (3 pacotes, 5 histórias, 1 arco, 24 nós, 78 saídas) | pequeno | `src/content/historias/` | Copiar os 3 JSONs intactos sem mudar nenhuma fala (preserva os 17 MP3 versionados com chave e texto correspondentes de `misterio-pao`). |
| `skills-pipeline-conteudo` | Skills `criar-historia`, `escrever-falas`, `criar-reencontro`, `migrar-historia` + `docs/conteudo/` | **4 skills** (+ 3 docs) | pequeno | `.claude/skills/` e `docs/conteudo/` | Copiar ajustando caminhos para `src/content/historias/` (respeitando teto de 2,5 KiB em `scripts/peso.mjs`). |
| `audios-elevenlabs-pagos` | MP3 ElevenLabs `eleven_v4` já pagos no git + catálogo `voices.json` | **104 MP3** (9 `de/eleven`, 91 `de/npc`, 4 `fr/npc`; 10,5 MiB; 76 vozes) | pequeno | `public/voz/` e `scripts/vozes.mjs` | Copiar os MP3 que casam por texto exato com falas migradas e registrar no manifesto (`src/core/clip.ts`), sem gerar áudio novo. *(Obs.: `script.json` tem 83 clipes roteirizados extras sem MP3 no disco.)* |
| `audios-humanos-tatoeba` | MP3 humanos gravados de alemão (Tatoeba) + `human.json` | **50 MP3** (9 `CC BY 4.0`, 41 `CC BY-NC 4.0`; 553 KiB) | pequeno | `public/voz/human/` e `src/core/vocab.ts` | Copiar com atribuição de autor; filtrar apenas os 9 `CC BY 4.0` se houver uso comercial. |
| `vocabulario-lexico-packs` | Léxico (`lex/`), packs de frequência/exemplos (`packs/`) e `vocabtest.ts` (X_Lex) | **25 idiomas** (485.441 formas, 329.210 lemas, 81.302 entradas com sentidos (134.304 sentidos individuais), 19.888 exemplos; 25,2 MiB) | pequeno | `public/lang/`, `src/core/vocab.ts` | Servir sob demanda `de` e `fr` primeiro na fila única de `vocab.ts`, preservando fontes, autoria e licenças por entrada. |
| `revisao-espacada-enredo` | Revisão em enredo `revisao/1` (`de.json`) + runtime/validador | **8 perfis NPC** (6 modelos, 17 falas, 35 termos com pistas) | pequeno | `src/content/revisao/` e `src/core/vocab.ts` | Importar `de.json` intacto e plugar na fila única FSRS de `vocab.ts` (sem agenda paralela). |
| `flashcards-fsrs-pedagogia` | FSRS-6 (`fsrs.ts`) + `schedule`, `lexicon`, `mastery`, `mining`, `cefr` | **37 módulos TS** (+ 25 testes) | médio | `src/core/vocab.ts` e `src/core/pedagogia.ts` | Trocar SM-2 reduzido por FSRS-6 puro e portar seletivamente evidências/mastery (subsidia a implementação de P-27). |
| `modelos-3d-kit-cc0` | Kit 3D CC0 1.0 (Quaternius, Kenney, `stadtarchiv.glb`) + texturas PBR e HDR | **16 `.glb`** (+ 15 `.jpg`, 1 `.hdr`, `CREDITS.md`; 4,0 MiB) | médio | `public/world/` e `src/render/scene.ts` | Copiar ativos CC0 validando `sha256` e carregar seletivamente via `GLTFLoader` sob piso de FPS (mecânica antes do visual). |
| `sincronizacao-progresso-auth` | Protocolo de sync (`sync.mjs`, `syncMerge.mjs`, `sync.ts`) + SQL Postgres | **3 migrations SQL** (+ 5 arquivos sync, 9 de apoio à persistência) | médio | `server/sync/` (opcional) e `src/core/pedagogia.ts`, `src/main.ts` | Reusar cursor `rev` + `sync_doc` quando precisar de sync Mac ↔ celular. *(Nota: não há login multiusuário/OAuth, só token único `IDIOMAS_TOKEN`.)* |

### Converter (8 itens)

| ID | O que é | Quantidade real | Esforço | Destino no `jogo-idiomas` | Caminho concreto |
|---|---|---:|---|---|---|
| `compilador-pipeline-historia` | Compilador, validador, exportador e relatório de falas (`src/lib/rpg/conteudo/`, PRs 500–505) | **6 módulos TS** (+ 3 testes, 2 fixtures) | médio | `src/core/storylets.ts` e `scripts/conteudo.mjs` | Adaptar o compilador `historia/1` para o motor de situações do `jogo-idiomas` (Regra 2), ligando desafios a `pedagogia.ts` e preservando o portão anti-softlock + áudio. **É o que faz os 3 JSONs (incl. "Ajudante no café") rodarem inteiros.** |
| `nucleo-rpg-legado` | Núcleo em `src/lib/rpg/*.ts` (quest, arcos, Luna, piloto, economia, rotinas, save) | **35 módulos TS** (+ 21 testes) | grande | `src/core/game.ts`, `rpg.ts`, `pedagogia.ts` e `src/content/` | Extrair contratos puros e adaptar seletivamente em lotes junto do pipeline, agenda e inventário. |
| `cultura-biblioteca-narrativa` | Fichas culturais de Freiburg (`de-freiburg.json`) + biblioteca narrativa (13 JSONs) | **104 verbetes** (56 cultura + 48 biblioteca) | pequeno | `src/content/cultura/` e `src/core/conhecimento.ts` | Normalizar schema JSON para alimentar respostas determinísticas de NPCs e almanaque (Regra 5, sem IA paga). |
| `moradores-elenco-memoria` | Moradores de Freiburg (`de-freiburg.ts`), encontros (`de-encontros.ts`) + motor `rpg/npc/` | **24 moradores** (24 com encontros, 49 assuntos e 24 favores) | médio | `src/content/freiburg-npcs.json` e `src/core/npc-memoria.ts` | Extrair elenco/assuntos para JSON usando IDs canônicos (`frau-hug`, `cidade-res-selin`, `cidade-res-vogt`, `herr-kuhn`) e portar memória de escolhas. |
| `pacotes-historias-rpg-ts` | Pacotes de histórias e missões RPG ainda em TypeScript (excluídos wrappers `padaria.ts` e `misterio-pao.ts`) | **38 módulos TS** (27 módulos de packs + 11 de missões RPG) | grande | `src/content/historias/*.json` | Converter em lotes pequenos via skill `migrar-historia` com trava de texto exato, priorizando correspondência comprovada com MP3 versionados ou cache externo. |
| `cidades-regioes-mundo` | Regiões `de-altstadt.ts` e `fr-saint-claire.ts` + catálogos em `src/lib/world/` | **2 regiões** (+ 17 módulos TS, 4 JSONs) | médio | `src/content/world.ts`, `freiburg*.ts`, `strasbourg*.ts` | Converter metadados de bairros/lugares para pacote portável de cidade (Regra 9: Freiburg ↔ Strasbourg), sem trazer o render antigo. |
| `diretor-agenda-inventario-rpg` | Diretor de acontecimentos (15 famílias) + inventário com procedência | **41 módulos TS** (33 diretor + 8 inventário) | grande | `src/core/agenda.ts` e `src/core/rpg.ts` | Extrair seletor determinístico sem punir ausência (Regra 6) e procedência de itens (Regra 7) para o núcleo puro. |
| `missoes-cenas-legadas` | Missões agnósticas de idioma (`src/data/missions/`) e cenas vetoriais 2D (`src/data/scenes/`) | **18 itens** (10 missões + 8 cenas) | médio | `src/content/historias/` (seleção) | Reaproveitar só temas situacionais úteis reescritos em `historia/1`; descartar render 2D vetorial antigo. |

### Largar (6 itens — 1.402 arquivos / 116,2 MiB ficam para trás)

| ID | O que é | Quantidade real | Por que largar |
|---|---|---:|---|
| `planos-docs-evidencias-scripts` | `docs/` (exceto `docs/conteudo/`), `DECISIONS.md`, `FINDINGS.md`, `ROADMAP.md`, `scripts/` | **1.099 arquivos** (112,7 MiB; 782 evidências, 104 specs, 92 scripts) | Peso histórico morto (~70% do repo antigo); violaria o orçamento enxuto do `jogo-idiomas`. |
| `views-ui-legadas` | Camada React e telas concorrentes em `src/views/` | **153 arquivos** (1,5 MiB) | Causa raiz da sensação de "dois jogos misturados" (`Today`, `Lab`, `World3D`, `worldConnected`, `Campaign`, `Studio`). |
| `camadas-sobrepostas-lib-sw` | `src/lib/{agents,formats,game,scenario,speech,visual}/ + Corpus Engine (exceto registro de fontes/licenças reaproveitado)` + `src/sw/` | **99 arquivos** (517 KiB) | Protótipos concorrentes, drills 2D e service worker acoplados ao app antigo. |
| `assets-pwa-legado` | `public/splash/`, `public/atalhos/`, ícones e `manifest.webmanifest` antigos | **34 arquivos** (1,3 MiB) | Acoplados às rotas antigas (`/estudar`, `/campanha`, `/mundo`). |
| `rotas-backend-legado` | `server/{tts,speak,convai,mcp,corpus,static,...}.mjs` (exceto `sync*`) | **10 módulos `.mjs`** (16 arquivos) | Proibido pela Regra 10 (runtime pago: ElevenLabs ao vivo, ConvAI, Forvo) e desnecessário no deploy estático. |
| `prototipo-monolitico-legacy` | `legacy/deutschwerk.html` | **1 arquivo** (68 KiB) | Protótipo inicial obsoleto. |

---

## 2. O que está fora do git (limites desta auditoria)

Não pode ser contado a partir do clone do GitHub e exige checagem via SSH no `magalu` (ou no Mac) antes de desligar o app antigo:
1. **`magalu:$IDIOMAS_MEDIA_DIR` (ex.: `/dados/media`):** cache de MP3 gerados ao vivo por `/api/tts` (ElevenLabs D-90) e áudios do Corpus Engine — pode haver mais áudios já pagos lá.
2. **`magalu:$IDIOMAS_WORLD_DIR` (ex.: `/dados/world/hd` e `regions/`):** pacote 3D HD (casas Objaverse `CC BY 4.0`, peças MakeHuman `CC0`, NPCs Meshy Pro e texturas KTX2).
3. **`magalu` PostgreSQL (`$DATABASE_URL`):** progresso real do Caio em `sync_doc`, `bridge_card`, `bridge_event` e tabelas `corpus_*`.
4. **`magalu` nginx / `pm2` / `.env`:** vhost ativo (`/etc/nginx/sites-available/idiomas.mnrs.com.br.conf`), snippet `/etc/nginx/snippets/jogo-idiomas.conf`, segredos (`IDIOMAS_TOKEN`, `ELEVENLABS_API_KEY`) e estado do processo `pm2 idiomas`.
5. **Mac do Caio (`~/Idiomas/Idiomas`):** vault Obsidian de decisões e pendências.

---

## 3. Recomendação: um único jogo e uma única URL

**Situação documentada nas configurações versionadas (a confirmar no servidor):**
- Em `caiooliveirac/idiomas` (`deploy/idiomas.mnrs.com.br.conf` + `deploy/labctl.conf`), a URL pura **`https://idiomas.mnrs.com.br/`** faz proxy reverso para o processo `pm2 idiomas` em `127.0.0.1:3160` (app antigo).
- Em `jogo-idiomas` (`vite.config.ts` com `base: '/jogo/'` + `deploy/nginx.conf`), o jogo novo roda como snippet estático em **`https://idiomas.mnrs.com.br/jogo/`** dentro do mesmo vhost.

**Recomendação objetiva:**
1. **Repositório único de produto:** **`jogo-idiomas`** (núcleo pedagógico puro, deploy estático rápido, zero runtime pago, regras de `docs/direcao.md`). Congelar `caiooliveirac/idiomas` para novas features imediatamente (apenas leitura/referência).
2. **URL canônica única:** **`https://idiomas.mnrs.com.br/`** (a URL pura/raiz, sem `/jogo/`).
3. **Plano de virada com gates de preservação e rollback:**
   - **Durante as Fatias 1 e 2:** o `jogo-idiomas` segue publicado em `/jogo/` enquanto recebe o pipeline `historia/1`, os 3 JSONs (incluindo "Ajudante no café") e os áudios pagos.
   - **Checagem prévia obrigatória no `magalu` (via SSH):** inventariar PostgreSQL, `$IDIOMAS_MEDIA_DIR`, `$IDIOMAS_WORLD_DIR`, vhost, snippet e service worker antigo; obter backup restaurável do banco e exportar progresso local. A mesma origem HTTP não torna os schemas de save compatíveis: legado usa chaves `id:*`, novo `freiburg-memoria-v1`. Não desligar antes de validar importação ou alternativa de recuperação aprovada, mesmo se sync ficar para a Fatia 6.
   - **No dia da virada (após Caio jogar e aprovar a Fatia 2):**
     1. Alterar `base: '/'` em `vite.config.ts` e apontar `location /` do vhost `idiomas.mnrs.com.br` diretamente para `/var/www/jogo/current/` (estático, mantendo `Cache-Control` de `assets/`, `voz/` e `/healthz`).
     2. Substituir o snippet da subpasta (não manter aliases concorrentes); testar redirecionamento temporário de `/jogo` e `/jogo/` para `/`, preservando parâmetros quando compatíveis. Após validação, tornar `301`. Definir destino das rotas antigas (URLs de histórias, PWA, API) sem prometer compatibilidade automática; invalidar o service worker antigo de escopo raiz e testar atualização/rollback antes de parar o proxy.
     3. Parar o `pm2 idiomas` (desligando `/api/tts`, `/api/convai`, `/api/speak` para zerar qualquer risco de custo em runtime) e arquivar o repositório `caiooliveirac/idiomas` como *read-only* no GitHub. Manter backup e configuração de rollback; se for preciso consultar o legado, usar cópia local offline, não outra URL pública.

---

## 4. Ordem sugerida de migração em fatias jogáveis

Todas as fatias respeitam: pipeline JSON reutilizável, mecânica antes do visual, custo zero em runtime e validação por código/testes (sem navegador). **Cada fatia termina em um link jogável:** [preview atual `/jogo/`](https://idiomas.mnrs.com.br/jogo/) nas Fatias 1–2 e enquanto a virada não for autorizada; depois [URL canônica `/`](https://idiomas.mnrs.com.br/). Os resultados abaixo são critérios futuros, não entregas já publicadas. Subdividir lotes grandes; cada subfatia deve manter esse mesmo link jogável.

| Fatia | Escopo e IDs do manifesto | Por que nesta ordem | Link jogável ao final |
|---:|---|---|---|
| **1** | **Pipeline `historia/1` + 3 JSONs dos PRs 500–505** (`compilador-pipeline-historia`, `textos-dialogo-historias-json`, `skills-pipeline-conteudo`, primeiro lote de `nucleo-rpg-legado`) | Entrega a Regra 2 (motor orientado a dados) e traz imediatamente "Ajudante no café", "Madrugada na padaria" e o arco "O pão que encolheu" preservando as falas dos JSONs. | Freiburg no jogo novo rodando barco + padaria + "Ajudante no café" + 3 capítulos de "O pão que encolheu" a partir de JSON validado. |
| **2** | **Áudios pagos + léxico `de`/`fr` sob demanda** (`audios-elevenlabs-pagos`, `audios-humanos-tatoeba`, `vocabulario-lexico-packs`) | Maior retorno por esforço pequeno: seleciona do acervo de 104 MP3 ElevenLabs (começando pelos 17 de `misterio-pao`) e 50 humanos conforme licença e enriquece o toque de vocabulário em `vocab.ts`. **Marco candidato para virar a URL canônica para `/`, condicionado à preservação do progresso e à checagem do servidor.** | Mesmas histórias da Fatia 1 com voz onde houver MP3 correspondente (custo R$ 0) e consulta rica de palavras/exemplos. |
| **3** | **FSRS-6 + revisão espaçada dentro do enredo** (`flashcards-fsrs-pedagogia`, `revisao-espacada-enredo`) | Implementa P-27 (substitui SM-2 reduzido por FSRS-6) e ativa os 8 perfis e 35 pistas de `revisao/de.json` na fila única (Regra 3). | Palavras salvas nas falas vencem no FSRS-6 e viram pedidos naturais da Frau Hug e moradores no enredo. |
| **4** | **Moradores, cultura e 1º lote de pacotes TS com MP3 pago** (`moradores-elenco-memoria`, `cultura-biblioteca-narrativa`, `pacotes-historias-rpg-ts`) | Entrega Regra 5 (NPCs úteis fora de missão) e começa a drenar os 38 módulos TS via `migrar-historia` priorizando os que tiverem voz comprovada. | Freiburg com elenco canônico de moradores, perguntas culturais respondidas sem IA paga e 6–7 opções simultâneas (Regra 1). |
| **5** | **Cidade portável (Freiburg ↔ Strasbourg), agenda viva, inventário e 3D CC0** (`cidades-regioes-mundo`, `diretor-agenda-inventario-rpg`, `modelos-3d-kit-cc0`) | Fecha Regras 6, 7 e 9 (Strasbourg com os MP3s franceses que casarem, 3 novidades/dia, itens com procedência) e só então aplica modelos `.glb` CC0 medindo FPS no celular. | Viagem narrativa Freiburg ↔ Strasbourg, novidades diárias sem punição e cena 3D atualizada dentro do orçamento de FPS. |
| **6** | **Sync multi-dispositivo (opcional) e temas seletivos** (`sincronizacao-progresso-auth`, `missoes-cenas-legadas`) | Só entra se o Caio quiser sincronizar progresso entre Mac e celular via `sync_doc` e escolher roteiros extras para virar `historia/1`. | Jogo offline-first com sincronização opcional entre aparelhos. |

---

**Subdivisão da Fatia 5:** (5a) agenda e inventário jogáveis em Freiburg; (5b) travessia e cidade portável com o visual atual; (5c) kit 3D e orçamento de render. Não bloquear o jogo em 5a/5b por falta de visual novo.

## 5. Como regerar ou validar o manifesto

```bash
# Validar offline (testes unitários + schema do docs/inventario/jogo-antigo.json)
npm run check

# Regerar a partir de um clone raso temporário de caiooliveirac/idiomas (limpo automaticamente)
npm run inventario -- --clone

# Conferir se docs/inventario/jogo-antigo.json bate 100% com o HEAD do repo antigo (exit 0/1)
npm run inventario -- --clone --check

# Ou apontando para um checkout local limpo, sem arquivos extras (somente leitura)
npm run inventario -- --origem /caminho/para/idiomas --check
```

---

O `--check` compara com HEAD atual, não com um commit fixo. Se o legado avançar, revisar novamente os números e o guia.

## 6. Decisões para o Caio aprovar antes da Fatia 1

1. **URL única e congelamento:** aprova congelar o repo `idiomas` para novas features agora e virar `https://idiomas.mnrs.com.br/` para o `jogo-idiomas` (com `301` de `/jogo/` → `/`) após a Fatia 2 jogável e os gates de preservação de progresso e servidor?
2. **Ordem das fatias:** começar pela **Fatia 1** (adaptar o compilador `historia/1` + trazer intactos `cafe-carreira.json` "Ajudante no café", `padaria.json`, `misterio-pao.json` e as 4 skills) e **Fatia 2** (reaproveitar os 104 MP3 ElevenLabs + léxico `de`/`fr`)?
3. **Licença dos 50 MP3 humanos (Tatoeba):** 41 deles são `CC BY-NC 4.0` (uso não comercial) e 9 são `CC BY 4.0`. Manter os 50 (projeto pessoal/não comercial) ou filtrar só os 9 `CC BY 4.0`?
4. **Checagem no `magalu` antes da Fatia 2:** autoriza rodar o levantamento somente leitura em `$IDIOMAS_MEDIA_DIR` (para ver se existem MP3 ElevenLabs já pagos fora do git) e `$IDIOMAS_WORLD_DIR`, vhost/service worker, exportação local e backup restaurável do Postgres antes da virada de URL?
5. **Sync entre Mac e celular (Fatia 6):** prioridade baixa (ficar só em `localStorage` nas Fatias 1–5) ou puxar para antes da virada de URL?
