# Payload pendente para o vault (`caiooliveirac/jogo-idiomas-vault`) — #1070 (partes t3, t4, cor1 e r2t6)

> **Estado do protótipo (29/12/2026):** a fatia #1 (**Conta da palavra**) está **implementada** em `mission/1070` nos arquivos reais [`src/core/prototipo-pedagogia.ts`](../../../src/core/prototipo-pedagogia.ts) (entrada da fatia: manifesto, validação e interruptor `ativo`), [`src/core/conta-palavra.ts`](../../../src/core/conta-palavra.ts) (motor), [`src/core/conta-palavra-estado.ts`](../../../src/core/conta-palavra-estado.ts), [`src/content/freiburg-prototipo-pedagogia.ts`](../../../src/content/freiburg-prototipo-pedagogia.ts) (dados de Freiburg e manifesto) e [`src/ui/conta-palavra.ts`](../../../src/ui/conta-palavra.ts), com 23 testes em [`src/core/prototipo-pedagogia.test.ts`](../../../src/core/prototipo-pedagogia.test.ts), capturas em [`docs/evidencias/issue-1099/`](../../evidencias/issue-1099/) e recibo de integridade em [`docs/evidencias/issue-1154/`](../../evidencias/issue-1154/README.md). A spec alinhada ao código está em [`crivo-e-finalistas.md`](crivo-e-finalistas.md) §4–§5.

> **Estado do push no vault:** **PENDENTE (não enviado por falta de acesso neste ambiente).**
>
> **Acesso que faltou (conforme `AGENTS.md` §4.3):**
> - CLI `gh` não instalada no container (`command -v gh` → ausente).
> - Sem credencial Git para o repositório privado `caiooliveirac/jogo-idiomas-vault`: `GIT_TERMINAL_PROMPT=0 git ls-remote https://github.com/caiooliveirac/jogo-idiomas-vault.git HEAD` retornou `fatal: could not read Username for 'https://github.com': terminal prompts disabled`.
> - **`docs/vault-patch.md` NÃO foi editado** (está no teto de 4096 B e `scripts/peso.mjs` reprova qualquer bloco `## \`ideias.md\`` ali dentro).
>
> **Como aplicar no Mac (ou ambiente com `gh` / acesso ao vault):**
> 1. Clonar/atualizar `caiooliveirac/jogo-idiomas-vault` na branch `main` (`git pull --rebase`).
> 2. Cruzar as linhas abaixo contra o `ideias.md` real: **se a receita ou ideia já existir no banco, somar à linha existente em vez de duplicar** (`jogo-ideias` passo 3).
> 3. Adicionar o bloco da conversa em `conversas/2026-12-15-faiscas-pedagogia.md` e o handoff em `handoffs/2026-12-15-gemini-crivo-pedagogia.md`.
> 4. Commitar apenas esses arquivos na `main` do vault e fazer push.

---

## 1. Bloco pronto para `ideias.md`

> Todas entram como `nova` ou `portar (legado)` — nenhuma vira `aprovada` ou `issue #n` sem o sim do Caio (`jogo-ideias` passo 5). As 2 descartadas (`Vitrine sem legenda`, `Alto-falante de um fôlego`) e as 2 fundidas (`Carta com o ouvido errado`, `Recado de balcão`) ficam registradas apenas na conversa abaixo para não poluir a tabela ativa.

```markdown
| Conta da palavra (finalista #1) | divida-linguistica | hug / padaria; quitação opcional yilmaz / feira (portável 6/6) | escrita (produção limpa; transferência cross-NPC) | custo: dado + motor pequeno + arte 0 + pago 0 | vocab.ts, pedagogia.ts, casamento.ts, storylets | nova |
| Ferramenta com o nome errado (finalista #2) | ferramenta-com-nome | sommer / oficina → meier / queijo (portável 6/6; absorve par Kiste/Käse de carta-com-par) | escrita (etiqueta sem ajuda) | custo: dado + motor pequeno + arte 0 + pago 0 | casamento.ts, tags, procedência; conferir legado malentendido.ts/oficina.ts | nova |
| Tarde no balcão (finalista #3) | turno-no-balcao | hug / balcão com 2 fregueses vizinhos (portável 6/6) | escrita (inversão de papel: atender) | custo: dado + motor 0 + arte 0 + pago 0 | storylets, sayFree; conferir legado emprego.ts | nova |
| Carimbo pela metade | carimbo-pela-metade | mestre de ofício / bancada (variante Wanderbuch da família dívida) | escrita (linha com caderno dobrado) | custo: dado + motor pequeno + arte 0 + pago 0 | procedência, ELO_INTERVALOS; pode reusar motor da Conta da palavra | nova |
| Bilhete mit oder ohne | recado-de-balcao | banca / porta (absorve fantasia de recado curto entre vizinhos) | leitura (bilhete) + escrita (pedido) | custo: dado + motor 0 + arte 0 + pago 0 | storylets, inspect; evitar contraste binário chutável | nova |
| Caderneta do mestre | caderneta-alheia | dois mestres / mesma mesa (evento único Walz por cidade) | escrita (linha no idioma local) + leitura (capa) | custo: dado + motor 0 + arte 0 + pago 0 | storylets, item wanderbuch | nova |
| Dedicatória de uma palavra | dedicacao-uma-palavra | mestre que parte / colega na cidade seguinte (cola narrativa pós-tags) | escrita (rascunho e senha com livro fechado) | custo: dado + motor pequeno + arte 0 + pago 0 | tags de outras mecânicas, viagem grátis (#595) | nova |
| O outro aprendiz | aprendiz-repete | aprendiz visitante / balcão do mestre (efeito protégé) | escrita (papel); escuta só se houver mp3 e papel guardado | custo: dado + motor 0 + arte 0 + pago 0 | storylets, sayFree; ganha força com mp3 futuro | nova |
| Prova no meio da fila | prova-na-rotina | balcão em compra já aberta (máx. 1/dia por seed `diaDe`, sem banner) | escrita (reencontro curto) | custo: dado + motor pequeno + arte 0 + pago 0 | storylets, relógio, padrão já iniciado em keks-hug | nova |
| Porta dos fundos | frase-chave-do-lugar | porta lateral de oficina (porta principal sempre aberta) | escrita (bloco conhecido) | custo: dado + motor pequeno + arte de interior se abrir sala + pago 0 | interiores visitáveis (`EIXOS.interiores`), spots, flags | nova |
| Ronda do relógio | ronda-do-relogio | bancas da manhã e da tarde (`periodo:*`, nunca `feira` fora de Freiburg) | escrita (reencontro de `REV_POR_DIA = 2`) | custo: dado + motor pequeno + arte 0 + pago 0 | `revisao-espacada-enredo` (`revisao/1`), `rev.ts`, `vocab.ts`, `relogio.ts` | portar (legado) |
```

---

## 2. Bloco pronto para `conversas/2026-12-15-faiscas-pedagogia.md`

```markdown
# Faíscas criativas de pedagogia — rodada #1070 (15/12/2026)

Pedido do Caio: gerar mecânicas de aprendizado nativas da aventura (sem cara de exercício escolar), aplicar crivo independente (9 itens de `jogo-ideias` + evidência real, i+1, não tranca, custo de produção), registrar no vault, listar as 3 finalistas com recomendação e prototipar a #1 como fatia jogável pequena e reversível. Nenhuma issue nem produção em massa sem o sim do Caio.

## O que entrou no crivo (15 propostas)

- **Leva t1** (`docs/missoes/issue-1070/propostas-claude.md`, 8 propostas — ofício, Wanderbuch, mal-entendido, inversão):
  1. Ferramenta com o nome errado → **finalista #2** (`nova`)
  2. Carimbo pela metade → `banco (nova)` (variante Wanderbuch/oficina da dívida linguística)
  3. Tarde no balcão → **finalista #3** (`nova`)
  4. Bilhete mit oder ohne → `banco (nova)` (absorve recado curto; atenção a não reduzir a escolha binária)
  5. Carta com o ouvido errado → **fundida** em #2 (mesma mecânica de par lexical plausível → consequência física; preserva par `Kiste`/`Käse`)
  6. Caderneta do mestre → `banco (nova)` (evento único Walz por cidade)
  7. Dedicatória de uma palavra → `banco (nova)` (cola narrativa entre cidades, depende de tags prévias)
  8. O outro aprendiz → `banco (nova)` (inversão secundária; pede voz gravada para atingir o auge)
- **Leva t2** (`docs/missoes/issue-1070/propostas-gemini.md`, 7 propostas — mundo vivo, rotina, imersão):
  1. Conta da palavra → **finalista #1** (`nova`, absorve transferência cross-NPC de `t2#5`)
  2. Vitrine sem legenda → **descartada** (sobrepõe apoio SVG de `encomendas.ts`, nós `semGlosa` de Freiburg e humor de erro de #2/#3; risco de drill de quitanda)
  3. Prova no meio da fila → `banco (nova)` (bom tempero de storylet na linha de `keks-hug`)
  4. Ronda do relógio → **`portar (legado)`** (`revisao-espacada-enredo` / `revisao/1` + `rev.ts`)
  5. Recado de balcão → **fundida** (transferência cross-NPC em #1; recado curto em `t1#4`)
  6. Alto-falante de um fôlego → **descartada** no estado atual (só existem 6 `.mp3` no repo, todos em Freiburg — portabilidade 1/6; o clipe `yilmaz-7qsvv6.mp3` tem 14 palavras fora do léxico A1; canal `escuta` sem legenda já existe em `descobertas.ts`)
  7. Porta dos fundos → `banco (nova)` (boa recompensa espacial para depois dos interiores visitáveis)

## Top 3 finalistas e recomendação ao Caio

1. **#1 — Conta da palavra** *(recomendada para o 1º protótipo — fatia t4)*: lousa de fiado atrás do balcão + linha na margem do Wanderbuch. Errar ou pedir glosa entrega o pão do mesmo jeito (zero trava), mas risca a palavra na lousa (máx. 1 aberta por idioma). Quitar exige produção limpa sem ajuda ali mesmo (Frau Hug) **ou** noutro balcão da mesma língua (Frau Yilmaz = transferência/`reutilizacao`), integrado à fila única `vocab.ts` e a `pedagogia.ts`. Custo mínimo, 6/6 cidades (RTL/CJK via `casamento.ts`), arte 0, mp3 0, pago 0.
2. **#2 — Ferramenta com o nome errado**: o nome escrito na etiqueta manda a ferramenta/caixa da oficina para a loja vizinha (ex.: `Werkzeug`/`Kiste` vs `Käse` indo parar no queijeiro Meier). Maior impacto cômico espacial; atrás da #1 só por ser mais episódica que sistêmica.
3. **#3 — Tarde no balcão**: inversão de papéis pura (atender 2 vizinhos reais no balcão por uma hora; erro embrulha o pedido do outro freguês). Quase zero motor novo; atrás de #1 e #2 por ficar contida num único balcão.

## Decisões aguardando o sim do Caio

- Quais das 3 finalistas aprovar para produção (recomendação: #1 → #2 → #3) e se `Carimbo pela metade` vira variante de oficina sobre o mesmo estado da #1.
- Confirmar teto de **1 dívida aberta por idioma** (ou 2) após jogar o protótipo da #1 em Freiburg.
- Confirmar se a #1 vira eixo futuro em `src/core/metas.ts` para replicar nas outras 5 cidades.
- No Mac, conferir `malentendido.ts` (antes de escalar #2) e `emprego.ts` (antes de escalar #3) no repo legado `idiomas`.

## Referências no repositório do jogo

- Crivo completo e spec técnica da fatia #1 (alinhada ao código): `docs/missoes/issue-1070/crivo-e-finalistas.md`
- Protótipo jogável: `src/core/prototipo-pedagogia.ts`, `src/core/conta-palavra.ts`, `src/content/freiburg-prototipo-pedagogia.ts`, `src/ui/conta-palavra.ts`; abrir com `?conta=freiburg-conta-tuete&nivel=A1`
```

---

## 3. Bloco de handoff pronto para `handoffs/2026-12-15-gemini-crivo-pedagogia.md` (≤ 1 KB)

```markdown
- Estado: missão #1070 em `mission/1070`; fatia #1 Conta da palavra implementada (t4–cor1x #1154); vault sem push neste container.
- Mudou: crivo das 15 propostas e Top 3 (#1 Conta da palavra, #2 Ferramenta com o nome errado, #3 Tarde no balcão); protótipo em `src/core/prototipo-pedagogia.ts`, `src/core/conta-palavra.ts`, `src/content/freiburg-prototipo-pedagogia.ts` e `src/ui/conta-palavra.ts`; spec alinhada em `crivo-e-finalistas.md`.
- Verificado: 23 testes em `prototipo-pedagogia.test.ts`, recibo `lexico && check && build` verde em `docs/evidencias/issue-1154/`; `metas.ts`, `vault-patch.md` e `pedagogia.md` intocados.
- Próximo: Caio jogar `?conta=freiburg-conta-tuete` (A1/A2/B1) no preview e decidir se escala.
- Pendências: aplicar este payload em `ideias.md` e `conversas/` com `gh`/Mac; sem issue nem eixo em `metas.ts` antes do sim do Caio.
```
