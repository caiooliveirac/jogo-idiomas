# Compatibilidade com o caderno de progresso + checklist pós-merge — missão #638 (PR #602)

Data: 2026-12-07 · Branch: `agente/638-agente-listas-alvo-a1-e-a2-dos-25-idioma`
Integração: merge limpo de `origin/claude/listas-alvo-idiomas` (`05dc869`) sobre `origin/main` (`4b202b8`).
**Nenhuma lista foi reescrita**: os 50 JSONs e `scripts/dados/**` conferidos bit a bit (blob a blob) com o PR #602 — ver `integridade-git.txt` (50/50 OK).

## 1. Estado do "caderno de progresso" auditado

- `origin/main` (`4b202b8`, PR #596) já contém o caderno consumindo as listas: `src/main.ts` (`listaDe`, `abrirPratica`, aba `listaAlvo`/`praticar`), `src/ui/pratica.ts`, `src/ui/painel.ts`.
- `origin/mission/636` (caderno de progresso) está em `4b202b8` com **0 commits próprios** — nenhum trabalho do caderno foi publicado além do que já está na main. A auditoria portanto cobre todo o código real existente.
- Varredura de todos os branches remotos por commits não-mergeados em `src/core/lista-alvo.ts`, `src/ui/lista-alvo-carregar.ts`, `src/content/lista-alvo/`, `src/ui/pratica.ts`: só `origin/claude/listas-alvo-idiomas` (este PR) e `origin/claude/lista-alvo-a1` (branch pré-squash do #596, diff vazio contra a main — já integrado). Nenhum outro consumidor pendente.

## 2. Contrato ponto a ponto (pedido do dono)

| Contrato | Estado | Evidência |
|---|---|---|
| `src/content/lista-alvo/<lang>-<nivel>.json` — 25 idiomas × A1/A2, estrutura `ListaAlvo` (`v/lang/nivel/versao/criterio/fontes/palavras`) | Preservado bit a bit; A1 480–700 palavras, A2 600–780, sem lema repetido A1↔A2 | `integridade-git.txt`; `listas-alvo-idiomas.test.ts` (suítes A1/A2) |
| `src/ui/lista-alvo-carregar.ts` — `temLista(lang, nivel='A1')` e `carregarLista(lang, nivel='A1')` | Assinaturas **idênticas**; 50 imports dinâmicos sob demanda; `listaDe`/`abrirPratica` na main funcionam sem mudança | teste novo `carregarLista resolve os 50 JSONs…`; `build-chunks.txt` (50 `import()`, 0 estático) |
| Campos `l/a/pt/p/k/alt/f/r` (+ `c/ex/jogo`) em `src/core/lista-alvo.ts` | `p` (pronúncia/pinyin) e `k` (conceito do esqueleto) são **opcionais acrescidos**; demais campos intactos; tipos validados nas 50 listas | teste novo de tipos; `zh-A1` tem `p` em 497/497, `ja-A1` 557 com `alt`, `fr-A1` 369 com `f` |
| `termoAlvo` | artigos com apóstrofo (`l'anno`) e grego (`η πόρτα`) corretos; `vocabKey` casa com/sem artigo | testes `confere: pinyin…` e `lista-alvo.test.ts` |
| `confere` | aceita pronúncia sem tom/espaço/dígito (`shi`/`shì`/`shi4`), alternativa curada em kana (`です` por `だ`); flexão do pacote não vale | testes A1 existentes + casos novos zh/ja/de-A2 |
| `progressoLista`, `filaPratica`, `opcoesSentido`, `registrarPratica` | assinaturas intactas; fluxo `conhecer→reconhecer→lembrar`, fila por frequência/vencidas e registro na **fila única** (`vocab.ts`, P-27, sem SRS paralelo) validados em `zh-A1`, `ja-A1`, `fr-A1`, `ar-A1` e `de-A2` | teste novo `fluxo conhecer→reconhecer→lembrar…` |
| `src/core/vocab.ts` | `ARTICLES` ganha `it`, `nl`, `el` (linhas 106–108); `mission/595` toca `VocabSource`/`normalizeVocabStore` em linhas disjuntas — merge-tree limpo | `merge-tree-dry-runs.txt` |

**Nenhum ajuste extra foi necessário**: o código do caderno na main compila e passa sem tocar em `src/main.ts`, `src/ui/painel.ts`, `src/ui/pratica.ts` nem `index.html` (o PR #602 não os toca; `tsc -p .` verde no check).

### Lacuna conhecida: Cairo (`arz`) × lista `ar`
Cairo usa `lang: 'arz'` (árabe egípcio) e o acervo tem `ar` (árabe padrão). `temLista('arz')` é `false` → `listaDe` devolve `null` → a aba do caderno fica vazia e `abrirPratica` não abre nada, **sem quebrar** (mesmo comportamento de qualquer cidade sem lista). Comportamento travado em teste (`idioma sem lista… devolve null sem quebrar o caderno`). Alias `arz→ar` **não** foi feito de propósito: misturaria dialeto com padrão e gravaria a prática na chave `ar` enquanto o resto do jogo usa `arz` — decisão de produto para o dono (proposta: lista `arz` própria a partir da frequência dialetal já no acervo, ou alias consciente com `lang` preservado). Registrado em `## Pendências para o backlog` do RESUMO.

## 3. Concorrência (não atropelar outros agentes)

`git merge-tree --write-tree` de HEAD contra os branches ativos (`merge-tree-dry-runs.txt`):
- `mission/636`, `mission/613`, `mission/595`, `mission/588`: **exit 0, sem conflito**.
- `mission/612`: conflito em `src/ui/painel.ts` — **já existente entre `mission/612` e a main** (controle com `origin/main` sem o PR #602 dá o mesmo conflito). O PR #602 não toca em `painel.ts`; nada introduzido por esta integração.
- Zonas tocadas: exatamente `motor` + `comum` (`zonas.txt`, exit 0) — as zonas em que a missão foi enfileirada.

## 4. Verificação

- `npm run check` exit 0 (`check.log`): `vozes --juntar` (6425 clipes), `tsc -p .`, **vitest 195 arquivos / 3209 testes** (3206 do PR + 3 novos desta missão), `peso` (tetos intactos), `curriculo --checar`, `lista-alvo de --checar` A1 **em dia** e A2 **em dia** (sem regenerar nada), `validar-entrega`, `escala`.
- `npm run build` exit 0 (`build.log`, `build-chunks.txt`): 50 chunks `*-a1-*.js`/`*-a2-*.js` separados em `dist/assets/` (3,08 MB no total, **fora** do carregamento inicial); entry `index-*.js` com 2,8 kB e 0 ocorrências de dados de lista; main chunk referencia as 50 listas só via `import()` dinâmico.
- Listas intactas após o check: `git diff HEAD -- src/content/lista-alvo scripts/dados` vazio.

## 5. Checklist pós-merge (orquestrador/dono)

1. Mesclar este PR na fila certa (zonas `motor`+`comum`); após o merge, o timer `jogo-idiomas-deploy` (~2 min, `deploy/auto-publicar.sh`) roda `npm ci && npm run check && npm run build` em clone limpo. O gate `lista-alvo de --nivel A2 --checar` sai 0 graciosamente sem `acervo/legado-idiomas` (caso do servidor).
2. Conferir publicação: `curl -s https://idiomas.mnrs.com.br/jogo/healthz` deve devolver o SHA da `main` pós-merge. Log: `/var/www/jogo/.auto/ultimo.log` (magalu).
3. **Fechar o PR #602 original como integrado por esta missão** (o branch `claude/listas-alvo-idiomas` já está contido neste merge) para evitar merge duplicado.
4. Conferência visual opcional do dono (preview/produção): abrir o Caderno em Strasbourg (`fr`), Kyoto (`ja`) e Xi'an (`zh`) — resumo da lista A1 carrega sob demanda; prática aceita pinyin sem tom em Xi'an (`shi` por `是`) e kana em Kyoto (`たべる` por `食べる`). Cairo (`arz`) segue sem aba de lista até decisão sobre o alias (seção 2).

## 6. Contratos aplicados

- `docs/contratos/pipeline-conteudo.md`: conteúdo é dado (`src/content/` só dados), zero API paga em runtime, check verde → produção automática; evidência observável = `check.log` + `build-chunks.txt`.
- `docs/pedagogia.md` / P-27: vocabulário único por idioma — `registrarPratica` grava na fila única de `vocab.ts` (`saveWord`/`review`), sem SRS paralelo; evidência = teste de fluxo nas 5 listas não-alemãs/A2.
- `AGENTS.md` §2 (zonas): só `motor`+`comum`, sem bloco novo em arquivo compartilhado de cidade; evidência = `zonas.txt` exit 0.