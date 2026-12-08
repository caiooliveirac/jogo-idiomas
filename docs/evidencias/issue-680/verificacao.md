# Evidências — Issue #680 (Parte t1 da missão #674 · Dublin / Inglês A1–B1)

Data: 2026-12-07
Branch: `agente/680-criar-curriculo-a1b1-de-ingles-suporte-e`

## 1. Currículo de inglês A1–B1 (`src/content/curriculo/en.ts`)

- Versão: `en-2026.12.1` (`cidade: 'dublin'`, registrado em `CURRICULOS.en`; `'dublin'` propositalmente fora de `NORTE_COBRADO` até a integração em `t5`).
- Total: **62 itens** válidos (`validarCurriculo(curriculoEn) === []`), cobrindo **A1, A2 e B1** e as **6 habilidades** (`leitura`, `escuta`, `fala`, `escrita`, `gramatica`, `vocabulario`):
  - `can`: 23 itens (incluindo todos os 20 IDs estáveis combinados com `t3`/`t4`)
  - `gram`: 11 itens (incluindo todos os 10 IDs estáveis combinados com `t3`/`t4`)
  - `pron`: 4 itens (`foraDoChat: true`, A1–B1)
  - `hab`: 8 itens (`foraDoChat: true`, incluindo as 4 modalidades oficiais Cambridge B1 Preliminary com `interpretacao: false` e 4 práticas fora do chat A1–A2)
  - `lex`: 16 itens (todos os objetos/itens da conversa livre de Dublin, com singular/plural e sem falsos positivos em português)

Saída de `npm run curriculo -- en --licoes`:

```text
en.licao.cefr-cv-2020-01           A1   5 itens · no jogo 0 · cefr-cv-2020 · Module 1 (Arrivals & Greetings)
en.licao.cefr-cv-2020-02           A1   6 itens · no jogo 0 · cefr-cv-2020 · Module 2 (Getting Around & Connolly Station)
en.licao.cefr-cv-2020-03           A1   4 itens · no jogo 0 · cefr-cv-2020 · Module 3 (Food, Markets & Everyday Objects)
en.licao.cefr-cv-2020-04           A1   4 itens · no jogo 0 · cefr-cv-2020 · Module 4 (Routine, Preferences & Parks)
en.licao.cefr-cv-2020-05           A2   3 itens · no jogo 0 · cefr-cv-2020 · Module 5 (Markets, Budgeting & Comparisons)
en.licao.cefr-cv-2020-06           A2   4 itens · no jogo 0 · cefr-cv-2020 · Module 6 (Invitations, Music & Local Plans)
en.licao.cefr-cv-2020-07           A2   3 itens · no jogo 0 · cefr-cv-2020 · Module 7 (Past Events & Following Clues)
en.licao.cefr-cv-2020-08           B1   2 itens · no jogo 0 · cefr-cv-2020 · Module 8 (Heritage & Provenance)
en.licao.cefr-cv-2020-09           B1   4 itens · no jogo 0 · cefr-cv-2020 · Module 9 (Opinions & Travel Decisions)
en.licao.cefr-cv-2020-10           B1   3 itens · no jogo 0 · cefr-cv-2020 · Module 10 (Clarifying & Recommendations)
en.licao.cambridge-a2-b1-02        A1   4 itens · no jogo 0 · cambridge-a2-b1 · A2 Key · prática fora do chat
en.licao.cambridge-a2-b1-01-04     B1   4 itens · no jogo 0 · cambridge-a2-b1 · B1 Preliminary · 4 modalidades
en.licao.jogo-dublin-00            A1  16 itens · no jogo 0 · jogo-dublin · conversa livre · objetos de Dublin
```

## 2. Régua léxica de inglês (`scripts/dados/`)

- Script reprodutível: `node scripts/freq-en-das-listas.mjs`
  - `scripts/dados/freq-en.txt`: **3311 formas** (postos reais `wordfreq 3.1.1` + formas `UD_English-EWT` das listas versionadas `en-a1.json` e `en-a2.json`, complementadas com tabela auditável de palavras funcionais, fragmentos de contração e vocabulário cotidiano A1–B1/UK-IE).
  - `scripts/dados/lemas-en.txt`: **1578 lemas** com classe gramatical (`N V A D F P X`).
  - `scripts/dados/regua/en.json`: 55 nomes próprios de Dublin/Irlanda/personagens + referência A1/A2/B1.
  - Procedência registrada em `scripts/dados/FONTES.md`.

## 3. Catálogo das 30 experiências (`src/content/dublin-catalogo.ts`)

- Pureza estática (`validateContentPurity`): **0 problemas**.
- Total: **30 experiências** (números 1 a 30), todas com `fatosReais`, `ficcaoDoJogo`, `cefrAlvo`, `motivoStatus` e `fontesInstitucionais`:
  - **8 jogáveis (`centro-estacao`)**: #1 Trinity College Dublin, #3 Ha'penny Bridge, #4 Temple Bar, #6 St Stephen's Green, #7 Moore Street Market, #8 Merrion Square, #9 George's Street Arcade, #10 Connolly Station.
  - **2 catalogadas em `centro-estacao`** (sem fachadas/salas vazias): #2 Book of Kells (referência ativa no pátio de Trinity; Old Library/Long Room reservada para interior dedicado futuro) e #5 Grafton Street (eixo vivo conectado entre Trinity e St Stephen's Green; corredor comercial completo reservado para expansão).
  - **20 catalogadas em 4 distritos de expansão**: `medieval-historico` (#11–#14, #25), `industria-literatura` (#16–#20), `docklands-norte` (#15, #21–#24) e `parques-baia` (#26–#30).

## 4. Comandos e resultados de verificação

- `npx tsc -p .`: **PASS** (0 erros)
- `npx vitest run src/core/dublin-curriculo.test.ts`: **13/13 PASS**
- Suíte completa Vitest (218 arquivos, 3549 testes): **218/218 PASS** (`mundo-integrado.test.ts` 28/28 PASS; durante o pico de carga paralela inicial teve 1 timeout de 30s em B1, reexecutado isolado com sucesso em 70s)
- `node scripts/curriculo.mjs --checar`: **PASS** (`matriz do currículo em dia`)
- `node scripts/peso.mjs`: **PASS**
- `node scripts/lista-alvo.mjs de --checar` e `--nivel A2 --checar`: **PASS**
- `node scripts/validar-entrega.mjs`: **PASS** (0 falhas, 0 referências a APIs pagas)
- `node scripts/escala.mjs`: **PASS**
- `npm run build`: **PASS** (cliente Vite + servidor SSR `dist-server/conversa.mjs`)
- `npm run lexico`: **PASS** (`Nós novos: dentro da régua.`)
