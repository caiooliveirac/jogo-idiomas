# Crivo independente, Top 3 finalistas e especificação da fatia #1 (#1070 · parte t3)

Revisão arquitetural e pedagógica independente (issue #1089, atualizada nas rodadas `cor2x` #1158 e `r5r5jogo` #1162) sobre as **15 propostas** em `t1` ([propostas-claude.md](propostas-claude.md), 8 propostas) e na leva Gemini ([propostas-gemini.md](propostas-gemini.md), 7 propostas). O registro para o vault está em [vault-ideias-pendentes.md](vault-ideias-pendentes.md).

> **Procedência e alteração formal `REQ-1 -> REQ-A3` (decisão do orquestrador, 29/12/2026).** Na rodada original, `t1` (`propostas-claude.md`, #1076) e `t2` (`propostas-gemini.md`, #1077) foram ambas roteadas a `grok`, e o crivo independente (`t3` #1089) foi feito por `gemini`. Na rodada `cor2x` (#1158), o arquivo [`propostas-gemini.md`](propostas-gemini.md) foi **integralmente reescrito por Gemini** (mantendo a proposta #1 **Conta da palavra** como âncora da semente *"dívidas de palavras"* do pedido do Caio e trazendo 6 novas mecânicas de autoria Gemini: `g#2`–`g#7`), estabelecendo **duas IAs distintas** entre os dois arquivos (`grok` em `propostas-claude.md` e `gemini` em `propostas-gemini.md`), sem alterar nem atribuir autoria falsa de Claude a `propostas-claude.md`. Por **decisão formal do orquestrador em 29/12/2026** (autonomia delegada pelo Caio), **`REQ-1` foi substituído por `REQ-A3`**, considerado **atendido** pelos dois conjuntos de propostas produzidos em partes e sessões independentes (`t1` #1076 e `t2` #1077, com reescrita Gemini em `cor2x` #1158) mais o crivo independente por outra IA (`t3` #1089), deixando de ser obrigatória a exigência literal *"Claude e Gemini"*. O crivo e a especificação (`t3` #1089), o protótipo (`t4` #1099), `cor1x` (#1154), `cor2x` (#1158) e `r5r5jogo` (#1162) foram produzidos por `gemini`; `cor1` (#1128), `r2t6` (#1132), `cor2` (#1135) e `cor3` (#1138) por `claude`.
>
> **Estado (29/12/2026):** a fatia #1 está **implementada** na branch `mission/1070`. As seções 4 e 5 abaixo descrevem o código real depois de `t4`–`r5r5jogo` (não mais um contrato futuro).

> **Regra de produto respeitada:** nenhuma issue foi aberta e nenhuma produção em massa nas 6 cidades foi planejada. Todas as propostas ficam em `nova` ou `portar (legado)` aguardando o sim do Caio. `docs/vault-patch.md` permanece intocado.

---

## 1. Base fática verificada no repositório (antes do crivo)

Para não aprovar propostas no papel que quebrariam no código real, o crivo conferiu diretamente o repositório:

1. **Acesso ao vault `caiooliveirac/jogo-idiomas-vault`**: indisponível neste container (`gh` ausente; `GIT_TERMINAL_PROMPT=0 git ls-remote` recusado sem credencial). Cruzamento feito contra o espelho `docs/vault-patch.md`, `docs/pedagogia.md`, `.claude/skills/jogo-ideias/SKILL.md`, `docs/inventario/jogo-antigo.json` e o código real de `src/`. Payload completo para colar/empurrar no vault está em [vault-ideias-pendentes.md](vault-ideias-pendentes.md).
2. **Invariante `semGlosa` em Freiburg**: na época do crivo o código tinha exatamente **12** nós `semGlosa` (`hoffmann_ohne`, `hug_ohne`, `joris_ohne`, `lenz_ohne`, `meier_ohne`, `mia_ohne`, `nico_ohne`, `seidel_ohne`, `selin_ohne`, `sommer_ohne`, `vogt_ohne`, `yilmaz_ohne`), travados por igualdade exata em `src/core/freiburg-sem-glosa.test.ts` *(na árvore integrada com a `main` #1150, passou a 12 `*_ohne` + `opa_probe` = 13)*. *(Correção factual sobre `t2`, que citou 13 antes da #1150.)*
3. **Acervo real de áudio `.mp3` em `public/voz/`**: existem apenas **6 arquivos `.mp3`** no repositório inteiro, **todos em Freiburg** (`hug-zjgggl.mp3`, 3 `passant-*`, 2 `yilmaz-*`) e **0** em Strasbourg, Kyoto, Xi'an, Dublin e Cairo. O único clipe de banca da Yilmaz (`yilmaz-7qsvv6.mp3`) tem **14 palavras** (`"Frisches Obst, frisches Gemüse! Was darf’s denn sein? Heute gibt es Erdbeeren aus der Pfalz."`), estourando o teto A1 de 9 palavras e usando termos ausentes de `freiburg.lexicon` (`Obst`, `Gemüse`, `Erdbeeren`, `Pfalz`).
4. **Léxico e currículo reais de Freiburg** (`src/content/freiburg.ts` e `src/content/curriculo/de.ts`):
   - **Já existem no léxico e/ou currículo**: `die Tüte` (`de.lex.Tüte`), `die Brezel`, `das Brot`, `der Käse`, `die Kiste`, `das Werkzeug`, `das Holz`, `der Nagel`, `sägen`, `der Apfel`, `die Birne`, `die Traube`, `der Nusszopf`, `das Wanderbuch`, `der Stempel`, `de.can.fazer-compras-de-alimentos`, `de.can.fazer-pedido-cortes`, `de.gram.acusativo-basico`, `de.can.falar-de-oficina-e-conserto`.
   - **Não existem hoje em `freiburg.lexicon` nem em `curriculo/de.ts`**: `der Hobel` (`t1#1`), `das Brett` (`t1#2`), `Kümmel` (`t1#3`), `Zwiebeln` e `Lange Rote` (`t1#4`). Qualquer protótipo com esses termos precisaria estender o léxico ou arriscar reprovação em `npm run lexico`.
5. **Motor existente já cobre**:
   - Revisão espaçada passiva em fala de NPC: `src/core/rev.ts` (`rev:<palavra>`, teto `REV_POR_DIA = 2`, usa `paraReencontrar` de `src/core/vocab.ts`).
   - Encomendas entre cidades ou locais com apoio visual graduado (SVG em A1 → legenda A2 → texto B1) e separação `audioVerified`/`writtenSeen`: `src/core/encomendas.ts`.
   - Descobertas espaciais por pista (leitura ou escuta real sem texto): `src/core/descobertas.ts`.
   - Casamento multilíngue (DE/FR/EN/JA/ZH/ARZ com `answerKey`, `matchExactChoice`, `matchChoice` e ponte PT): `src/core/casamento.ts` + `src/core/game.ts`.
   - Evidência rigorosa (P-26: ajuda = exposição, 0 demonstrado; escrita ≠ fala) e saves v3 retrocompatíveis: `src/core/pedagogia.ts`.
   - Elos com anti-repetição `[1, 3, 7, 14]` dias: `src/core/elos.ts`.
   - Graus do livro (`contato`, `apoio`, `recuperacao`, `reutilizacao` via `jaDisseEmOutroContexto`): `src/core/conversa/livro.ts`.
   - Item espontâneo de troco no balcão sem ajuda já existe em Freiburg: `keks-hug` (`src/content/freiburg-itens.ts`).
   - Guardas de interface: `src/ui/tema.test.ts` (proíbe crescer cores hex soltas fora de `:root` em `index.html` e emojis em `src/ui/*.ts` — exige `var(--...)` e `ic('...')`), `src/ui/seguranca-paineis.test.ts` (exige `esc()`), alvos táteis `>= 44px`.

---

## 2. Matriz de crivo completa (todas as 15 propostas)

**Legenda dos 9 itens de `jogo-ideias`:**
`1` idioma muda ação (T-09) · `2` fluente ainda joga · `3` situação sem trilho/`if` de pessoa · `4` prova honesta (T-15/P-26) · `5` zero API paga (T-07) · `6` faltar não pune · `7` pouco texto · `8` reusa o que existe · `9` motivo de voltar.
Símbolos na coluna 9-itens: `✓` atende · `~` atende com ressalva/ajuste · `✗` falha no estado atual do repo.

**Notas nos 4 eixos do Caio:** `A` excelente · `B` bom (com ressalva pequena) · `C` médio/fraco · `D` reprovado no estado atual.

| ID | Proposta (origem) | 9 itens `jogo-ideias` (1–9) | Evidência real | i+1 | Não tranca | Custo / Portab. | Duplicidade (motor / legado / `t1`×`t2`) | Decisão e motivo objetivo |
|---|---|---|---|---|---|---|---|---|
| **g#1** | **Conta da palavra** (`propostas-gemini.md`, Gemini #1158) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8✓ 9✓` (9/9) | **A** — Escrita limpa quita; ajuda e cópia de reformulação = exposição e não quitam; quitação noutro balcão prova transferência (`reutilizacao`); liga direto em `vocab.ts` sem SRS paralelo. | **A** — Mesmo `id` A1/A2/B1; usa `die Tüte` já no léxico e currículo `de.ts`; início já marcado (progresso começado). | **A** — Pão sai mesmo errando/pedindo ajuda; erro reformula; faltar/viajar nunca chama `errou` nem cai afinidade; teto 1/idioma. | **A** — 1 módulo puro + dado + gancho fino de UI; arte 0, mp3 0, pago 0; 6/6 cidades (RTL/CJK nativos). | Motor: distinta de `rev.ts` (passivo) e `semGlosa`. Legado: `nova` (`divida` = 0 em `jogo-antigo.json`). | **`finalista` (#1)** — Melhor equilíbrio entre criatividade nativa, rigor pedagógico, motivo de voltar sem culpa e custo mínimo de protótipo. |
| **t1#1** | **Ferramenta com o nome errado** (`propostas-claude.md`) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8✓ 9~` (8,5/9 · `9~`: laço episódico) | **A** — Escrita pura na etiqueta; glosa/etiqueta aberta = exposição; `escuta` fica 0 sem mp3; erro plausível não ganha ponto. | **B** — Excelente contraste lexical, mas exemplo original (`der Hobel`) está fora de `freiburg.lexicon` e Goethe A1; corrigível usando `das Werkzeug`/`die Kiste` vs `der Käse`. | **A** — Erro vira a melhor piada do jogo (objeto atravessa a praça até o queijeiro); ofício segue e ausência não pune. | **A** — Função pura + dado; arte 0, mp3 0, pago 0; 6/6 cidades. | Motor: distinta de `encomendas.ts` e `fabricar`. Legado: `nova` (conferir `malentendido.ts` e `oficina.ts` antes de escalar). Sobrepõe parte postal de `t1#5`. | **`finalista` (#2)** — Humor espacial mais forte ("só este jogo teria"); atrás da #1 só por ser mais episódica que sistêmica e depender mais de encenação espacial. |
| **t1#3** | **Tarde no balcão** (`propostas-claude.md`) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8✓ 9✓` (9/9) | **A** — Inversão de papel cobra produção ativa (`escrita`) de falas antes só ouvidas; tocar pão = 0; frase do outro freguês = 0 + reformulação. | **B** — Reuso brilhante de vocabulário de padaria em nova intenção (atender); exemplo `Kümmel` fora do léxico atual (trocar por `Brezel`/`Nusszopf`/`Tüte`). | **A** — Saída "chamar o mestre" sem skill; erro embrulha o outro pedido com graça; recusar não baixa afinidade. | **A** — Quase zero motor novo (storylet + `sayFree` + tags); arte 0, mp3 0, pago 0; 6/6 cidades. | Motor: distinta de `comercio.ts` (aqui você vende). Legado: `nova` (conferir `emprego.ts` para não repetir falas). | **`finalista` (#3)** — Inversão de papéis pura, custo baixíssimo e forte apelo para fluentes; atrás de #1 e #2 por ficar contida num único balcão. |
| **t1#2** | **Carimbo pela metade** (`propostas-claude.md`) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8✓ 9✓` (9/9) | **A** — Escrita com caderno dobrado; abrir caderno/glosa = exposição e carimbo não fecha. | **B** — `das Brett` está fora de `freiburg.lexicon` (substituível por `das Holz`/`die Kiste`). | **A** — Corte torto vira lembrança com procedência; dívida espera sem punir. | **B** — Baixo custo, mas depende do intervalo multi-dia (`ELO_INTERVALOS`), dificultando sentir o ciclo numa visita curta. | Sobrepõe família "dívida de palavra" com `g#1` (mas sem transferência entre moradores). Legado: `nova` (não é `loot-stempel.ts`). | **`banco (nova)`** — Excelente variante de oficina/Wanderbuch da família dívida; se o Caio aprovar #1, pode compartilhar o mesmo núcleo de estado. |
| **t1#4** | **Bilhete mit oder ohne** (`propostas-claude.md`) | `1✓ 2✓ 3✓ 4~ 5✓ 6✓ 7✓ 8✓ 9~` (8/9 · `4~`: binário 50/50) | **B** — Separa leitura e escrita, mas contraste binário (`mit`/`ohne`) facilita chute se não exigir a frase completa. | **B** — `Zwiebeln` e `Lange Rote` ausentes de `freiburg.lexicon` (no currículo existe `Mit Milch`/`Ohne Milch`). | **A** — Os dois pratos existem e são comidos; erro vira careta + reformulação. | **A** — Só dado + inspect; arte 0, pago 0; 6/6 cidades. | Legado: `nova` (conferir `malentendido.ts`). | **`banco (nova)`** — Receita cultural charmosa e barata para cenas pontuais, mas estreita demais para virar mecânica-chefe #1. |
| **t1#5** | **Carta com o ouvido errado** (`propostas-claude.md`) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8~ 9✓` (8,5/9 · `8~`: aproxima de `encomendas`) | **A** — Escrita do pedido separada da entrega; carta à vista zera escuta. | **A** — `die Kiste` e `der Käse` já estão em `freiburg.lexicon` e `curriculo/de.ts`. | **A** — Pacote trocado tem uso e humor; papel espera na mesa; viagem grátis (#595). | **B** — Envolve portador + retorno/viagem entre lugares; mais fricção de loop que `t1#1`. | **Forte sobreposição** de mecânica com `t1#1` (mesma `consequenciaDaFrase` com par `Kiste`/`Käse`) e de fluxo com `src/core/encomendas.ts`. Legado: checar `familia-cartas.ts`. | **`fundida`** — Fundida na família de mal-entendido com consequência física da finalista #2 (`t1#1`), guardando o par `Kiste`/`Käse` e a extensão postal para uma fase futura. |
| **t1#6** | **Caderneta do mestre** (`propostas-claude.md`) | `1✓ 2✓ 3✓ 4~ 5✓ 6✓ 7✓ 8✓ 9~` (8/9 · `4~`: capa = escolha simples; `9~`: evento único) | **B** — Honesta ao zerar crédito na língua anterior, mas errar o caderno mede mais atenção à capa que produção linguística. | **B** — Reusa apresentação (`Ich bin Schreiner`), porém baixa rejogabilidade (1 evento por cidade). | **A** — Guilda errada vira saudação cômica; não assinar não pune. | **A** — Só dado + storylets + item carimbo existente; pago 0. | Adjacente aos carimbos já existentes no Wanderbuch (`src/content/rpg.ts` e aba Carimbos em `painel.ts`). Legado: `nova`. | **`banco (nova)`** — Ótimo momento autoral único de Walz por cidade, mas estreito para liderar um sistema pedagógico. |
| **t1#7** | **Dedicatória de uma palavra** (`propostas-claude.md`) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8~ 9✓` (8,5/9 · `8~`: exige ponte entre 2 cidades) | **B** — Tabela não dá ponto; porém o rascunho inicial é genérico e a prova real só ocorre na cidade seguinte. | **B** — A palavra trocada é input legítimo (1 palavra i+1), mas depende de tags criadas por outras cenas. | **A** — Sem tag ou sem rascunho deixa linha gentil `heute`; sem queda de afinidade. | **C** — Coordena 2 cidades/zonas + tags prévias; protótipo de 1 dia fica truncado sem viagem completa. | Compõe com `wanderbuch-dedicace-henri` e `brief-joris`. Legado: `nova`. | **`banco (nova)`** — Brilhante como cola narrativa *depois* que mecânicas geradoras de tags (#1/#2/#3) existirem; ruim como primeiro protótipo isolado. |
| **t1#8** | **O outro aprendiz** (`propostas-claude.md`) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8~ 9✓` (8,5/9 · `8~`: perde força sem áudio) | **A** — Separa escrita do papel da escuta; papel na mão zera escuta. | **A** — Reusa blocos já praticados em papel de tutor (efeito protégé). | **A** — Recusar fecha com afinidade intacta; erro vira correção amigável dos dois. | **C** — Sem `.mp3` gravado (0 em 5 cidades), "ouvir ele repetir em voz alta" vira só texto; falta NPC aprendiz livre no Cairo. | Próxima narrativamente do arco do Haruto (`freiburg-haruto.ts`) e superada em consequência física por `t1#3` (Tarde no balcão). Legado: `nova`. | **`banco (nova)`** — Boa segunda forma de inversão de papéis para quando houver voz pré-gravada ou elenco folgado. |
| **g#2** | **Eco do vizinho** (`propostas-gemini.md`, Gemini #1158) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8✓ 9✓` (9/9) | **A** — Recontar de cabeça no 2º balcão sem cola à vista prova recuperação e transferência; consultar cola = exposição. | **A** — Graduação A1 (item + cortesia) → A2 (destinatário) → B1 (discurso indireto), usando itens reais da feira. | **A** — Troca plausível gera cena cômica nos dois balcões e nunca trava nem derruba afinidade. | **A** — Motor enxuto + dados de pares de vizinhos; arte 0, mp3 0, pago 0; 6/6 cidades. | Distinta de `encomendas.ts` (sem pacote/botão pronto) e de `t1#5` (mediação presencial, não carta enviada). Legado: `nova`. | **`banco (nova)`** — Candidata fortíssima (quase empata com #3); fica em banco porque `g#1` já cobre transferência entre dois balcões e o Top 3 ganha mais diversidade com #2 (humor espacial) e #3 (inversão de papéis). |
| **g#3** | **Placa que mudou de manhã** (`propostas-gemini.md`, Gemini #1158) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8✓ 9✓` (9/9) | **A** — Leitura funcional pura (agir conforme aviso curto sem tradução); abrir glosa = exposição. | **A** — 3–5 palavras (A1) → horário (A2) → aviso idiomático (B1), ancorada em `de.can.ler-avisos-e-placas-locais`. | **A** — Agir no piloto automático de ontem gera piada gentil e atende com o item disponível. | **A** — Dado + integrador leve em `relogio.ts` (`dia:*`/`periodo:*`, sem acoplar `feira`); 6/6 cidades. | Distinta de `descobertas.ts` (o herói já está no lugar). Legado: `nova` (0 `placa` em `jogo-antigo.json`). | **`banco (nova)`** — Melhor mecânica pura de `leitura` do conjunto; excelente candidata para uma 2ª onda após o Top 3. |
| **g#4** | **Pedido pela metade no balcão** (`propostas-gemini.md`, Gemini #1158) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8✓ 9✓` (9/9) | **A** — Revisão ativa surpresa (1/dia) puxando `paraReencontrar()` de `vocab.ts`, sem SRS paralelo e com P-26. | **A** — Reencontros genuínos de termos já vistos, sem estreias; apoio reduzido de A1 a B1. | **A** — Nunca trava a compra; ausência longa mantém teto 1/dia e nunca dispara `errou`. | **A** — Selecionador puro sobre `vocab.ts` + templates por cidade; arte 0, pago 0; 6/6 cidades. | Evolução ativa de `rev.ts` (passivo) e distinta do legado passivo `revisao-espacada-enredo` por cobrar produção própria. Legado: `nova` (complementa `revisao/1`). | **`banco (nova)`** — Complemento natural para depois da #1 (`Conta da palavra`), ampliando revisão ativa no cotidiano. |
| **g#5** | **Quadro de trocas da praça** (`propostas-gemini.md`, Gemini #1158) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8✓ 9✓` (9/9) | **A** — Separa `leitura` dos 2 bilhetes e `escrita` da resposta curta; glosa = exposição. | **A** — Bilhetes curtos graduados de 4 palavras (A1) a justificativa breve (B1). | **A** — Os dois moradores lembram com simpatia; nenhum perde afinidade nem tranca. | **B** — Pede curadoria de pares de bilhetes e reações nos 2 NPCs por cidade; arte 0, pago 0; 6/6 cidades. | Distinta do `troca.ts` legado (troca mecânica de itens RPG). Legado: `nova`. | **`banco (nova)`** — Ótima agência narrativa (faísca 8) para enriquecer a praça numa fase posterior. |
| **g#6** | **Senha da hora certa** (`propostas-gemini.md`, Gemini #1158) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8~ 9✓` (8,5/9 · `8~`: brilho máximo com canto/bastidor visível) | **A** — Reutilização espontânea sem dica (`reutilizacao`); consulta na hora = exposição. | **A** — Expressão de 2–3 palavras (A1) até variação polida (B1), ligada a costume real do período. | **A** — Porta da frente sempre aberta; erro ou esquecimento nunca pune. | **B** — Zero arte obrigatória na versão de fala, mas atinge potencial máximo quando combinada a interiores visitáveis. | Adjacente a `interiores.ts` e `relogio.ts`. Legado: `nova` (0 `senha` em `jogo-antigo.json`). | **`banco (nova)`** — Excelente recompensa cultural de habitué para ativar junto aos interiores visitáveis. |
| **g#7** | **Troco de registro** (`propostas-gemini.md`, Gemini #1158) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8✓ 9✓` (9/9) | **A** — Escrita própria avaliada em intenção + registro (`du`/`Sie`, `tu`/`vous`, `teineigo`, `nín`/`nǐ`); guia = exposição. | **A** — Ancorada no currículo real (`de.can.tratar-por-du-ou-sie` já em `hug`), graduando de cortesia básica (A1) a nuance social (B1). | **A** — Registro trocado nunca bloqueia atendimento nem baixa afinidade; vira humor cultural + reformulação. | **B** — Classificador de marcadores de registro exige cuidado por idioma (6 línguas). | Sem equivalente direto no motor nem no legado (`cortesia`/`formal` = 0 em `jogo-antigo.json`). | **`banco (nova)`** — Brilhante como camada pragmática transversal numa 2ª fase; atrás do Top 3 no custo inicial de calibração multilíngue. |

**Resumo numérico do crivo (15/15 avaliadas — 8 de `propostas-claude.md` [grok, #1076] + 7 de `propostas-gemini.md` [gemini, #1158]):**
- **3 `finalista`**: `g#1` (#1), `t1#1` (#2), `t1#3` (#3)
- **11 `banco (nova)`**: `t1#2`, `t1#4`, `t1#6`, `t1#7`, `t1#8`, `g#2`, `g#3`, `g#4`, `g#5`, `g#6`, `g#7`
- **1 `fundida`**: `t1#5` (em `t1#1`)
- *(Histórico `t2` #1077 substituído por Gemini #1158: as descartadas `Vitrine sem legenda` e `Alto-falante de um fôlego` e o porte legado `Ronda do relógio` não entram na leva Gemini vigente.)*

---

## 3. Top 3 Finalistas e recomendação ao Caio

### Comparativo direto

| Posição | Mecânica (origem) | Pilar criativo ("só este jogo teria") | Impacto pedagógico | Custo de protótipo / escala | Portabilidade (6 cidades) |
|---|---|---|---|---|---|
| **#1** | **Conta da palavra** (`g#1`, `propostas-gemini.md`) | Lousa de fiado atrás do balcão + margem do Wanderbuch: você sai com o pão mesmo precisando de ajuda, mas "deve" a palavra à lousa e pode quitar ali ou no balcão de outro vizinho. | **Máximo:** fecha a ponte entre ajuda/exposição (P-26), recuperação ativa sem punição (`vocab.ts`) e transferência entre contextos (`reutilizacao`). | **Muito baixo:** 1 módulo puro (`conta-palavra.ts`), 1 arquivo de dado por cidade, painel enxuto, arte 0, mp3 0, pago 0. | **6/6 imediata** (Freiburg Hug↔Yilmaz; Strasbourg Roux↔Henri; Kyoto Tanaka↔Haruto; Cairo Hoda↔Sayyid [RTL]; Xi'an Lao Ma↔Lao Bai [CJK]; Dublin Niamh↔Aoife). |
| **#2** | **Ferramenta com o nome errado** (`t1#1` + par `Kiste`/`Käse` de `t1#5`) | Mal-entendido espacial físico: o nome escrito na etiqueta manda a ferramenta/caixa da oficina para a loja errada do outro lado da praça (ex.: queijo do Meier), gerando cena cômica e procedência no objeto. | **Alto:** transforma erro plausível em contraste lexical inesquecível com reformulação natural (T-09) e humor que até fluente provoca de propósito. | **Baixo:** função pura de consequência de frase + dado; porém o punch espacial ganha muito se tiver deslocamento/cena nos dois NPCs. | **6/6 imediata** (usando termos já no léxico de cada cidade, ex.: `Werkzeug`/`Kiste` vs `Käse` em Freiburg). |
| **#3** | **Tarde no balcão** (`t1#3`) | Inversão de papéis: o mestre sai por 1 hora e você assume o balcão atendendo 2 vizinhos reais; errar embrulha o pedido do outro freguês e vira anedota lembrada pelos dois. | **Alto:** força passagem de compreensão passiva para produção ativa no papel de quem atende, com escolha social de quem atender primeiro. | **Mínimo de motor:** cabe quase todo em storylet + `sayFree` + tags; precisa apenas curadoria de 2 fregueses por cidade e checar `emprego.ts` no legado. | **6/6 imediata** (todos os pacotes têm balcão + 2 moradores vizinhos). |

### Por que prototipar a #1 (**Conta da palavra**) primeiro

1. **Resolve uma lacuna estrutural do jogo inteiro, não só uma cena avulsa:** hoje, quando o jogador pede glosa ou erra uma palavra, a regra P-26 marca 0 demonstrado e a conversa termina — o jogador não leva um objeto social concreto que o convide a voltar sem culpa. A lousa de fiado transforma P-26 em **fantasia jogável** (o pão sai, o giz fica na lousa e na margem do Wanderbuch).
2. **Única das 15 que une recuperação espaçada + transferência entre moradores (`reutilizacao`) no mesmo ciclo:** quitar `die Tüte` tanto na Frau Hug (onde abriu) quanto na banca da Frau Yilmaz (outro morador, outra compra!) prova domínio transferível de verdade — usando `vocab.ts` e `pedagogia.ts` reais sem criar SRS paralelo.
3. **A fantasia funciona 100% já numa fatia pequena e reversível:** diferentemente de #2 (cuja travessia física pela praça pede encenação entre dois locais no 3D para atingir o auge) ou #3 (que precisa de dois diálogos sequenciais de fregueses), a lousa de fiado da #1 é tátil, imediata e divertida num único painel de papel-e-giz ligado à Bäckerei Hug, à banca da Frau Yilmaz e ao Caderno — **e ainda incorpora reformulação bem-humorada quando o jogador erra com um par plausível** (`Käse`, `Boot`, `Apfel`)!
4. **Arquitetura limpa para "nenhum ganho fica preso a uma cidade" (09/12):** nasce como motor puro e agnóstico em `src/core/conta-palavra.ts` (com a entrada da fatia em `src/core/prototipo-pedagogia.ts`) + dado isolado em `src/content/freiburg-prototipo-pedagogia.ts`, pronto para virar eixo em `src/core/metas.ts` **somente se e quando o Caio aprovar**.

### Decisões que só o Caio precisa aprovar antes de escalar

1. **Quais das 3 finalistas promover de `nova` para `aprovada`** (e em que ordem: recomendamos #1 → #2 → #3; se #1 for aprovada, confirmar se `t1#2` Carimbo pela metade entra depois como skin de oficina sobre o mesmo estado de dívida).
2. **Teto e ritmo da Conta da palavra em produção:** manter o teto de **1 dívida aberta por idioma** (proposto aqui para evitar sensação de cobrança/lista) ou permitir até 2?
3. **Eixo em `src/core/metas.ts`:** só após jogar o protótipo da #1 em Freiburg, decidir se vira eixo próprio (ex.: `contas`) para a fila do Mission replicar nas outras 5 cidades.
4. **Conferência no repo legado `idiomas` (no Mac):** antes de virar produção nas cidades, conferir o texto de `malentendido.ts` (para #2) e `emprego.ts` (para #3) e reconciliar `docs/missoes/issue-1070/vault-ideias-pendentes.md` no vault real.

---

## 4. Especificação técnica da fatia jogável da #1 (implementada em `t4`, corrigida em `cor1`)

> **Escopo da fatia:** **apenas a #1 (`Conta da palavra`)**, pequena, isolada, jogável no runtime real de Freiburg e reversível (sem alterar `src/core/metas.ts`, sem tocar `docs/vault-patch.md`, sem alterar os nós `semGlosa` de Freiburg — 12 `*_ohne` + `opa_probe` na árvore integrada com a `main` —, sem API paga, sem `.mp3` novo). Esta seção nasceu como contrato para `t4` e foi reescrita em `r2t6` (#1132) conferindo linha a linha contra [`conta-palavra.ts`](../../../src/core/conta-palavra.ts), [`conta-palavra-estado.ts`](../../../src/core/conta-palavra-estado.ts), [`freiburg-prototipo-pedagogia.ts`](../../../src/content/freiburg-prototipo-pedagogia.ts) e [`ui/conta-palavra.ts`](../../../src/ui/conta-palavra.ts).

### 4.1. Motor puro em `src/core/conta-palavra.ts` + estado em `src/core/conta-palavra-estado.ts`

**Fronteira arquitetural:** zero DOM, zero Three.js, zero áudio, zero rede, zero `if` de personagem ou cidade. O motor reusa:
- `answerKey` e `matchChoice` de `src/core/casamento.ts` (nenhuma normalização de DE/FR/EN/JA/ZH/ARZ reimplementada);
- `recordEvidence`, `npcPos`, `TALK_RADIUS` e `Game` de `src/core/game.ts`; `dist` de `src/core/map.ts`;
- `Assist` e `Evidence` de `src/core/pedagogia.ts` (a UI usa `scoreEvidence`);
- `saveWord`, `review` e `normalizeTerm` de `src/core/vocab.ts`;
- `parecePortuguesBr`, `fracaoNativa` e `nomeIdioma` de `src/core/conversa/escrita.ts`;
- `emptyNpcMemory` de `src/core/storylets.ts`.

**Sem ciclo de importação:** `CONTA_PALAVRA_SCHEMA`, `ContaStatus`, `ContaPalavraEstado`, `ContasPalavraMapa`, `normalizeContaPalavra` e `normalizeContasPalavraMap` vivem em [`src/core/conta-palavra-estado.ts`](../../../src/core/conta-palavra-estado.ts), que só importa `type { Assist }` de `pedagogia.ts`. `src/core/conta-palavra.ts` os **re-exporta**. Assim `pedagogia.ts` (`SaveInput`/`SavedState`, `saveV`, `migrate`), `game.ts` (`State.contas`, `Memory.contas`, `newGame`) e `ui/pedagogia-bridge.ts` (`captureMemory`) importam o estado sem puxar o runtime de `game.ts` (mesmo padrão de `interiores.ts` e `conversa/tarefa-estado.ts`).

#### Tipos exportados

```ts
// src/core/conta-palavra-estado.ts (re-exportado por src/core/conta-palavra.ts)
import type { Assist } from './pedagogia.ts'

export const CONTA_PALAVRA_SCHEMA = 1 as const

export type ContaStatus = 'aberta' | 'quitada'

export interface ContaPalavraEstado {
  contaId: string
  lang: string
  status: ContaStatus
  abertaEm: number
  /** Tentativas na lousa (para distinguir 1ª tentativa limpa vs tentativas seguintes). */
  tentativas: number
  /** Assistências usadas na rodada atual (ex.: ['glosa']); impede crédito pleno na mesma tentativa. */
  assistsRodada: Assist[]
  /** Último erro plausível registrado (id do par, opcional). */
  ultimoDesvio?: string
  quitadaEm?: number
  quitadaEmNpcId?: string
  transferida?: boolean
  /** Nota curta persistida para a margem do Wanderbuch (ver `notaMargemConta`). */
  notaMargem: string
}

export type ContasPalavraMapa = Record<string, ContaPalavraEstado>
```

```ts
// src/core/conta-palavra.ts
import type { Assist, Evidence } from './pedagogia.ts'
import type { Choice, Level } from './types.ts'

export interface ContaPalavraParErrado {
  id: string
  /** Formas aceitas para este desvio plausível (ex.: ['der Käse', 'Käse', 'einen Käse']). */
  producoes: readonly string[]
  /** Reformulação bem-humorada na boca do morador, contendo a forma certa. */
  reformulacaoDe: string
  reformulacaoPt: string
  /** Tag opcional de memória gravada no morador sem punir afinidade. */
  tag?: string
}

export interface ContaPalavraNivelSpec {
  situacaoDe: string          // enunciado curto no balcão (teto 9 / 15 / 24 palavras da jogo-aprender)
  situacaoPt: string
  lousa: string               // risco de giz visível; nunca entrega a resposta (ver validarContaDef)
  dicaPt: string              // só aparece no bloco de ajuda
  formaCerta: string          // resposta-modelo: só na ajuda e nas falas que reformulam
  producoesCertas: readonly string[]
  situacaoTransferenciaDe: string
  situacaoTransferenciaPt: string
  producoesTransferencia?: readonly string[] // somadas a producoesCertas na transferência
}

export interface ContaPalavraDef {
  id: string
  v: typeof CONTA_PALAVRA_SCHEMA
  cityId: string
  lang: string
  modalidade: 'escrita-curta' // digitar = escrita, nunca 'fala'
  skill: 'escrita'
  termo: string               // termo canônico já presente no léxico da cidade (ex.: 'die Tüte')
  termoPt: string
  curriculo: readonly string[]
  donoNpcId: string
  donoNome: string
  lugarNome: string
  transferenciaNpcIds: readonly string[]
  transferenciaNomes: Readonly<Record<string, string>>
  entregaCotidiana: string    // o item sai mesmo se errar ou pedir ajuda (nunca tranca)
  falaAberturaDe: string; falaAberturaPt: string
  falaQuitouDe: string; falaQuitouPt: string
  falaTransferiuDe: string; falaTransferiuPt: string
  falaReformaDe: string; falaReformaPt: string
  paresErrados: readonly ContaPalavraParErrado[]
  niveis: Record<Level, ContaPalavraNivelSpec> // A1/A2/B1 no mesmo id; nunca bloqueia por nível
}

export type DesfechoConta = 'quitada-limpa' | 'exposicao-assistida' | 'erro-plausivel' | 'reforma' | 'ponte-pt' | 'teto-idioma' | 'local-invalido' | 'ja-quitada'

export interface ResultadoTentativaConta {
  desfecho: DesfechoConta
  quitou: boolean
  transferida: boolean
  segue: true                 // invariante T-09: o jogo nunca trava; o item do balcão sempre sai
  falaDe: string
  falaPt: string
  evidence: Evidence
  estado: ContaPalavraEstado
  bloqueadaPor?: string       // só em 'teto-idioma': a conta do mesmo idioma que segue aberta (intacta)
}

export interface ContaProximaMatch {
  def: ContaPalavraDef
  npcId: string
  modo: 'dono' | 'transferencia'
  label: string
}
```

#### Funções (como estão no código)

1. **`respostasDaConta(def, level): string[]`** — todas as formas que quitariam a lousa no nível: `formaCerta` + `producoesCertas` + `producoesTransferencia` (deduplicadas, sem vazias).
2. **`textoEntregaResposta(def, level, texto): string | null`** — diz se um texto exibido entrega a resposta. Compara **tokens normalizados inteiros** via `answerKey` (em `ja`/`zh`, onde `answerKey` tira os espaços, cada caractere vira token e a busca é por **caracteres contíguos**) contra o núcleo `normalizeTerm(def.termo, lang)` (ex.: `tüte`, sem artigo) e contra **todas** as respostas de `respostasDaConta`. Devolve a forma encontrada ou `null`. Serve para validar o dado, marcar revelação na rodada e testar a UI sem navegador.
3. **`notaMargemConta(def, estado, level): string`** — texto da margem do Caderno:
   - antes de abrir (sem estado): `` `${def.lugarNome} · ${risco}` ``;
   - aberta: `` `Devo a ${def.donoNome}: ${risco}` ``, onde `risco = def.niveis[level].lousa`. **Nunca** usa `def.termo` numa conta aberta; saves antigos que gravaram o termo são recalculados aqui e ficam mascarados enquanto a conta estiver aberta;
   - quitada: `estado.notaMargem` persistido (ou `` `Quitada em ${def.lugarNome}: ${def.termo}` `` como fallback).
4. **`validarContaDef(def): { ok; erros }`**
   - `v === CONTA_PALAVRA_SCHEMA`; `id`, `cityId`, `lang`, `termo`, `donoNpcId` e `falaReformaDe` preenchidos; `curriculo` não vazio;
   - recusa teclado desonesto: `skill !== 'escrita'` ou `modalidade !== 'escrita-curta'` (teclado ≠ fala; sem escuta sem `.mp3`);
   - em cada nível `A1`/`A2`/`B1`: `situacaoDe`, `lousa`, `formaCerta` e `producoesCertas` não vazias;
   - **anti-vazamento (cor1):** com `textoEntregaResposta`, recusa qualquer superfície mostrada antes da ajuda que contenha o núcleo do termo ou uma resposta aceita: `lousa`, `situacaoDe`, `situacaoPt`, `situacaoTransferenciaDe`, `situacaoTransferenciaPt`, `entregaCotidiana`, `donoNome`, `lugarNome` e cada `transferenciaNomes.<id>` (erro `nivel <N>: <campo> entrega a resposta antes da ajuda ("<forma>")`).
5. **`normalizeContaPalavra(raw, fallbackId?)`** e **`normalizeContasPalavraMap(raw)`** (em `conta-palavra-estado.ts`)
   - ignora chaves perigosas (`__proto__`, `constructor`, `prototype`); `contaId` cai para a chave do mapa;
   - valida `lang` (minúsculas, `/^[a-z-]{2,12}$/`); fora disso a entrada é descartada;
   - `abertaEm` e `tentativas` viram inteiros não negativos; `assistsRodada` é filtrado contra `glosa`, `repetir`, `devagar`, `seta`, `escolha-guiada`, `painel` (sem `'nenhuma'`, sem duplicatas);
   - `status: 'quitada'` **só** é aceito quando `tentativas >= 1`, `quitadaEm` é número finito não negativo e `quitadaEmNpcId` não é vazio; caso contrário a conta fica `'aberta'` e os metadados de quitação são descartados (save corrompido nunca vira quitação). Quitada válida zera `assistsRodada`;
   - `notaMargem` vazia cai para `` `Lousa: ${contaId}` `` (e a UI recalcula com `notaMargemConta`).
6. **`contasAbertasDoIdioma(contas, lang)`** — contas `'aberta'` com `lang` normalizado.
7. **`abrirContaPalavra(g, def, opts?: { now?; assist? })`** → `{ aberta; motivo?: 'teto-idioma' | 'ja-aberta'; estado }`
   - mesma `def.id` já aberta → `ja-aberta`; outra conta aberta no mesmo idioma → `teto-idioma` (sem punir nem sobrescrever);
   - **`contaQueBloqueia(contas, def)` (cor2, #1135)** devolve a conta do mesmo idioma que barra `def` (ou `null`). Com ela, `tentarQuitarConta` numa lousa barrada devolve `teto-idioma` (`quitou: false`, `segue: true`, `bloqueadaPor`) sem gravar conta, evidência, vocab nem afinidade, e `registrarAjudaConta` devolve `null`. Antes, as duas usavam o estado da **outra** conta: a 2ª lousa em alemão quitava a da `Tüte` com a nota `Quitada em Bäckerei Hug: das Brot`;
   - cria `status: 'aberta'`, `tentativas: 0`, `assistsRodada: []` (ou `[opts.assist]`) e `notaMargem = notaMargemConta(def, estado, level)` — ou seja, `Devo a Frau Hug: <risco do nível>`, nunca o termo;
   - chama `saveWord(g.state.vocab, { lang, termo: def.termo, pt: def.termoPt, contexto: situacaoDe, fonte: 'desafio', now, saved: false, heard: false })`: entra na fila única de `vocab.ts` **sem** ir para "Para dizer de novo" e **sem** contar como ouvida, porque a lousa ainda não mostrou a palavra. Só `registrarAjudaConta` e `tentarQuitarConta` gravam `saved: true`;
   - grava a tag `fiado:aberto:${def.id}` na memória do dono sem tocar `affinity`; `memoryRevision++`.
8. **`registrarAjudaConta(g, def, assist, now?)`** — abre a conta se preciso; se a lousa já estiver `'quitada'`, retorna o estado sem mutar `assistsRodada`, `vocab` nem `memoryRevision` (`cor2x`, #1158); caso contrário, acrescenta `assist` em `assistsRodada` (deduplicado), grava `saveWord(..., saved: true)` (a ajuda mostrou a forma), chama `review(..., 'reconheceu-assistido')` (intervalo **não** avança) e incrementa `memoryRevision++`.
9. **`novaTentativaSemAjuda(g, def)`** — numa visita posterior, se a conta segue `'aberta'`, zera `assistsRodada` e mantém `tentativas` (histórico honesto para P-26). Quem decide quando chamá-la é **`visitarContaPalavra(g, def, opts?)`** (cor2, #1135), regra pura que antes morava no controlador DOM: 1ª visita abre a conta; conta aberta com rodada assistida **já tentada** → `novaTentativaSemAjuda`; ajuda vista sem tentativa → segue à vista; lousa barrada pelo teto → `{ abriu: false, motivo: 'teto-idioma', bloqueadaPor }` sem mexer em nada (ver 4.3).
10. **`tentarQuitarConta(g, def, input, opts?: { npcId?; now? })`** — sempre devolve `segue: true`. Primeiro confere **`npcValidoParaConta(def, npcId)`** (cor1x, #1154): se `opts.npcId` foi informado e não é `def.donoNpcId` nem está em `def.transferenciaNpcIds`, devolve `desfecho: 'local-invalido'` (`quitou: false`, `transferida: false`, `segue: true`) sem abrir conta, gravar tag em `npcMemory` nem tocar em evidência, vocab ou afinidade. Validado o local, abre a conta se ainda não existir (ou devolve `teto-idioma`); se a conta já estiver `'quitada'`, devolve `desfecho: 'ja-quitada'` (`quitou: false`, `segue: true`) de forma idempotente sem duplicar evidência nem mutar estado (`cor2x`, #1158). Caso contrário, grava `saveWord(..., saved: true)`. Calcula `semAjuda = assistsRodada.length === 0` e `primeiraTentativa = tentativas === 0`. Ordem de avaliação: casamento exato por `answerKey` contra as produções certas (na transferência, `producoesTransferencia` + `producoesCertas`) e `formaCerta`; depois exato contra `paresErrados`; depois `matchChoice` com a escolha certa e os pares.
    - **Vazio:** `reforma` com `falaReformaDe`; não conta tentativa, não chama `recordEvidence` nem `review`.
    - **Certa e sem ajuda:** `quitada-limpa`, `quitou: true`. Evidência `{ skill: 'escrita', modalidade: 'escrita-curta', ok: true, firstTry: primeiraTentativa, assists: ['nenhuma'], producaoPropria: true }` via `recordEvidence`. Na 1ª tentativa `scoreEvidence` dá `demonstrado: 1` e `review(..., 'recuperou')`; depois de tentativas anteriores dá `demonstrado: 0` e `review(..., 'reconheceu-assistido')` — **a lousa quita mesmo assim** (P-26 ao pé da letra). Marca `status: 'quitada'`, `quitadaEm`, `quitadaEmNpcId`, `transferida`, grava `fiado:quitado:${def.id}` no dono e, se transferida, `fiado:transferido:${def.id}` no morador da transferência.
    - **Certa com ajuda na rodada:** `exposicao-assistida`, `quitou: false`, `firstTry: false`, `assists: [...assistsRodada]`, `producaoPropria: false` → `demonstrado: 0`; `review(..., 'reconheceu-assistido')`; fala `falaAberturaDe`; a lousa segue aberta.
    - **Par errado plausível** (`Käse`, `Boot`, `Apfel`): `erro-plausivel`, `ok: false`, `review(..., 'errou')`, `ultimoDesvio = par.id`, fala `par.reformulacaoDe`, `par.tag` gravada no morador da tentativa sem tocar `affinity`.
    - **Ponte em português** (`parecePortuguesBr` e `fracaoNativa < 0.5`): `ponte-pt`, `assists` inclui `'glosa'`, sem `review` (não pune como erro lexical). `falaDe = nivelSpec.formaCerta` e `` falaPt = `Em ${nomeIdioma(lang)} você pode dizer assim: "${nivelSpec.formaCerta}" (${def.termoPt}).` `` (ex.: `Em alemão você pode dizer assim: ...`).
    - **Irreconhecível:** `reforma` com `falaReformaDe`, `ok: false` registrado, sem `review`.
    - **`marcarRevelacaoNaRodada` (cor1):** quando a fala de `erro-plausivel`, `ponte-pt`, entrada vazia (`reforma`) ou `reforma` irreconhecível revela a resposta (checado com `textoEntregaResposta` sobre `falaDe`/`falaPt`), o motor acrescenta `'glosa'` em `assistsRodada`. Digitar a resposta logo em seguida dá `exposicao-assistida` com `quitou: false` e `demonstrado: 0`. A lousa só apaga numa rodada nova (reabrir a lousa → `novaTentativaSemAjuda`), e mesmo aí não é 1ª tentativa (`demonstrado: 0`).
    - **`notaMargem` quitada:** `` `Quitada em ${def.lugarNome}: ${def.termo}` `` no dono e `` `Quitada em ${localNome} (transferida): ${def.termo}` `` na transferência, com `localNome = def.transferenciaNomes[npcId] ?? npcId` (ex.: `Quitada em Frau Yilmaz · Banca da feira (transferida): die Tüte`).
11. **`sairDaContaSemTravar(g, def)`** → `{ segue: true }`: saída sem skill, sem `errou`, sem tocar `affinity` nem a lousa.
12. **`contaProxima(g, defs, raio = TALK_RADIUS + 0.6)`** → `ContaProximaMatch | null`: só considera `def.cityId === g.city.id`; mede `dist(g.state.player, npcPos(g, id))` até o dono (rótulo `Lousa de fiado · ${donoNome}` ou `Lousa quitada · ${donoNome}`) e, com a conta aberta, até cada morador de transferência (`Quitar lousa · ${transferenciaNomes[id]}`). Pula a lousa barrada pelo teto por idioma (`contaQueBloqueia`). Sem coordenada nem nome fixo no motor.

#### Persistência retrocompatível

- `src/core/pedagogia.ts`: `contas?: ContasPalavraMapa` em `SavedState` e `SaveInput`; `saveV` e `migrate` normalizam com `normalizeContasPalavraMap` e só gravam o campo quando há contas. Saves `v1`/`v2`/`v3` sem `contas` migram sem erro e sem dívida falsa.
- `src/core/game.ts`: `contas: ContasPalavraMapa` em `State` (em `newGame`, `normalizeContasPalavraMap(memory.contas)`) e `contas?` em `Memory`.
- `src/ui/pedagogia-bridge.ts`: `captureMemory` copia `g.state.contas` normalizado para `saved.contas` (ou remove o campo quando vazio).

---

### 4.2. Dados isolados em `src/content/freiburg-prototipo-pedagogia.ts`

- **Zona:** `cidade:freiburg` (padrão `src/content/freiburg-*` já listado em `zonas.json`!).
- **Pureza (`validateContentPurity`):** contém **apenas** `import type { ContaPalavraDef, PrototipoPedagogiaDef } from '../core/prototipo-pedagogia.ts'`, o array constante `CONTAS_FREIBURG: readonly ContaPalavraDef[]` e o manifesto `PROTOTIPO_PEDAGOGIA_FREIBURG` (`mecanica: 'conta-palavra'`, `missao: 1070`, `finalista: 1`, `niveis: ['A1','A2','B1']`, `ativo: true`), listado em `PROTOTIPOS_PEDAGOGIA`. Zero DOM, zero rede, zero áudio inexistente.
- **1 situação completa em Freiburg nos 3 níveis (`A1`, `A2`, `B1`), mesmo `id: 'freiburg-conta-tuete'`:**
  - `lang: 'de'`, `cityId: 'freiburg'`, `modalidade: 'escrita-curta'`, `skill: 'escrita'`.
  - `termo: 'die Tüte'` (já existe em `freiburg.lexicon`: `{ de: 'die Tüte', pt: 'o saquinho', re: 'Tüte' }`).
  - `curriculo: ['de.lex.Tüte', 'de.can.fazer-compras-de-alimentos', 'de.gram.acusativo-basico', 'de.can.fazer-pedido-cortes']` (todos existem em `src/content/curriculo/de.ts`!).
  - `donoNpcId: 'hug'`, `donoNome: 'Frau Hug'`, `lugarNome: 'Bäckerei Hug'`, `transferenciaNpcIds: ['yilmaz']`, `transferenciaNomes: { yilmaz: 'Frau Yilmaz · Banca da feira' }`.
  - `entregaCotidiana: 'Brezel no papel (mesmo sem acertar a palavra)'`.
  - **Nível A1** (≤ 9 palavras; apoio de traço começado):
    - `situacaoDe`: `"Hier ist die Brezel. Und zum Mitnehmen?"` (7 palavras)
    - `situacaoPt`: `"Aqui está o pretzel. E para levar?"`
    - `lousa`: `"die T___ (para levar a Brezel)"`
    - `formaCerta`: `"Eine Tüte, bitte."`
    - `producoesCertas`: `['die Tüte', 'Tüte', 'eine Tüte', 'Eine Tüte, bitte.', 'Tüte, bitte']`
    - `situacaoTransferenciaDe`: `"Zwei Äpfel! Brauchen Sie etwas zum Tragen?"` (7 palavras)
    - `situacaoTransferenciaPt`: `"Duas maçãs! Precisa de algo para carregar?"`
    - `producoesTransferencia`: `['die Tüte', 'Tüte', 'eine Tüte', 'Eine Tüte, bitte.', 'Ja, eine Tüte, bitte.']`
  - **Nível A2** (≤ 15 palavras; bloco funcional com acusativo):
    - `situacaoDe`: `"Die Brezel ist warm. Was brauchen Sie noch?"` (8 palavras)
    - `situacaoPt`: `"O pretzel está quentinho. Do que mais você precisa?"`
    - `lousa`: `"Ich hätte gern ___."`
    - `formaCerta`: `"Ich hätte gern eine Tüte."`
    - `producoesCertas`: `['Ich hätte gern eine Tüte.', 'Ich brauche eine Tüte.', 'Ich möchte eine Tüte.', 'Eine Tüte, bitte.', 'Haben Sie eine Tüte?']`
    - `situacaoTransferenciaDe`: `"Die Äpfel rollen sonst weg! Wie nehmen Sie sie mit?"` (10 palavras)
    - `situacaoTransferenciaPt`: `"Senão as maçãs saem rolando! Como você vai levá-las?"`
  - **Nível B1** (≤ 24 palavras; sem pista da palavra na lousa):
    - `situacaoDe`: `"Auf der Tafel steht noch ein Strich von gestern. Wie bitten Sie darum?"` (13 palavras)
    - `situacaoPt`: `"Na lousa ainda há um risco de ontem. Como você pede isso?"`
    - `lousa`: `"— (risco de giz sem legenda)"`
    - `formaCerta`: `"Könnten Sie mir bitte eine Tüte geben?"`
    - `producoesCertas`: `['Könnten Sie mir bitte eine Tüte geben?', 'Ich hätte gern eine Tüte, bitte.', 'Kann ich bitte eine Tüte haben?', 'Hätten Sie eine Tüte für mich?', 'Ich brauche eine Tüte, bitte.']`
    - `situacaoTransferenciaDe`: `"Frau Hug erzählte von Ihrem Strich an der Tafel. Wie fragen Sie hier nach dem Papier?"` (16 palavras)
    - `situacaoTransferenciaPt`: `"A Frau Hug contou do seu risco na lousa. Como você pede aqui o papel para levar?"`
  - **Pares errados plausíveis (termos reais de `freiburg.lexicon`):**
    1. `kaese`: `['der Käse', 'Käse', 'einen Käse', 'Käse, bitte']` → `reformulacaoDe`: `"Käse? Haha, den hat Herr Meier! Hier brauchst du eine Tüte. Nimm deine Brezel ruhig mit."` (`tag: 'fiado:piada-kaese'`)
    2. `boot`: `['das Boot', 'Boot', 'ein Boot', 'Boot, bitte']` → `reformulacaoDe`: `"Ein Boot für eine Brezel? Nein, eine Tüte! Hier, nimm die Brezel trotzdem."` (`tag: 'fiado:piada-boot'`)
    3. `apfel`: `['der Apfel', 'Apfel', 'einen Apfel', 'Äpfel']` → `reformulacaoDe`: `"Äpfel gibt es bei Frau Yilmaz! Für das Brot brauchst du eine Tüte."` (`tag: 'fiado:piada-apfel'`)
  - **Reforma padrão (`falaReformaDe`):** `"Kein Problem! Das heißt: eine Tüte. Nimm deine Brezel mit — der Strich wartet."`
- **Garantias:**
  - Passa em `validarContaDef`, inclusive na checagem anti-vazamento: nenhuma lousa, situação, entrega, nome de dono, lugar ou transferência contém `Tüte` nem uma resposta aceita do nível (o risco A1 é `die T___ (para levar a Brezel)`).
  - Não mexe em `freiburg.dialog` nem em `semGlosa` (`freiburg-sem-glosa.test.ts` segue intacto com os 12 `*_ohne` + `opa_probe` da `main` #1150, 13 nós no total).
  - Não cria nem referencia `.mp3` ausente.

---

### 4.3. Gancho mínimo e reversível na interface (`src/ui/`, `src/main.ts`, `index.html`)

1. **[`index.html`](../../../index.html)**: 1 linha `<div id="conta-palavra" class="tela" hidden></div>`.
2. **[`src/ui/conta-palavra.ts`](../../../src/ui/conta-palavra.ts)** (HTML puro + controlador DOM leve):
   - **`renderContaPalavraHtml(opts)`** — função pura, 100% dos textos dinâmicos via `esc()`, `lang`/`dir` via `rtlAttr()`, ícones oficiais `ic('lapis')`, `ic('traduzir')`, `ic('enviar')`, `ic('trocar')`, `ic('fechar')` e `ic('tchau')` (zero emoji novo). Mostra:
     - cabeçalho: `Lousa de fiado · <lugarNome ou transferenciaNomes[npc]>`, nome de quem fala, nível e selo `Aberta na lousa` / `Quitada`;
     - lousa (`.conta-lousa`) com o risco do nível e `def.entregaCotidiana` (o item cotidiano vem do conteúdo da cidade);
     - fala do balcão (`situacaoDe` ou `situacaoTransferenciaDe`); a tradução (`situacaoPt`) aparece em A1 ou quando a ajuda está ativa;
     - `ajudaAtiva = mostrarAjuda || Boolean(estado?.assistsRodada.length)`: com ajuda ativa e conta não quitada aparece o bloco `.conta-ajuda` (forma-modelo, `termoPt` e `dicaPt`, avisando que conta só como exposição). Por isso, depois de um `Käse`, o cartão já reabre com a ajuda visível (a fala revelou a forma e `marcarRevelacaoNaRodada` pôs `'glosa'` na rodada);
     - campo `#conta-input` com placeholder **neutro** `` `Escreva aqui em ${nomeIdioma(def.lang)}` `` (ex.: `Escreva aqui em alemão`; nunca a resposta) e botão `Enviar`;
     - ações secundárias: `Ver ajuda / glosa`, `Tentar em <morador da transferência>` / `Voltar a <dono>` e a saída genérica **`Levar e deixar para depois`** (sem nome de item fixo: serve à Frau Yilmaz e a outras cidades);
     - retorno (`.conta-retorno`, `role="status"`): fala do morador + tradução + resumo honesto de evidência (`demonstrado em escrita` / `exposição`) + `Margem do caderno: <notaMargemConta>` (ex.: `Devo a Frau Hug: die T___ (para levar a Brezel)` depois de um erro, nunca `die Tüte`);
     - quitada: `.conta-quitada-box` com `Margem do Wanderbuch: <nota quitada>` e `Voltar para a praça`.
   - **`renderContaMargemHtml(defs, contas, cityId, level)`** — nota na margem do Caderno, um botão `data-abrir-conta` por conta da cidade, com status genérico `Quitada` / `Aberta` / **`Disponível`** e `notaMargemConta` logo abaixo (ex.: `Bäckerei Hug · die T___ (para levar a Brezel)`); só mostra o termo depois de quitada. Lousa barrada pelo teto por idioma não aparece (o botão não abriria nada).
   - **`createContaPalavraController({ container, getGame, onPersist, onOpen? })`** — molde de `encomendas.ts`/`descobertas.ts`. `open(def, { npcId? })` delega a regra a `visitarContaPalavra` (motor puro, testado sem navegador):
     - sem estado → `abrirContaPalavra` e ajuda escondida;
     - **só** quando `prev.status === 'aberta' && prev.tentativas > 0 && prev.assistsRodada.length > 0` → `novaTentativaSemAjuda` (nova visita depois de rodada assistida: limpa a ajuda para tentar sem colar);
     - nos demais casos, a ajuda fica visível se `prev.assistsRodada.length > 0`;
     - `abriu: false` (teto por idioma) → o cartão não abre e a conta aberta fica intacta.
     - Botões: `help` → `registrarAjudaConta(..., 'glosa')`; `leave` → `sairDaContaSemTravar`; `toggle-transfer` troca o morador ativo apenas quando `npcValidoParaConta(activeDef, nextNpc)` é verdadeiro (mesma guarda aplicada em `open`); `close` e toque no fundo fecham. Cada ação chama `onPersist` (save).
3. **[`src/ui/hud.ts`](../../../src/ui/hud.ts)**: `HudPedagogyHooks.contas` e `onOpenConta(match)`; o botão `#acao` mostra o rótulo de `contaProxima` perto da `hug` (ou da `yilmaz` com conta aberta) sem roubar prioridade de conversa, convite, ação, portal, encomenda ou descoberta.
4. **[`src/main.ts`](../../../src/main.ts)**: `CONTAS_PALAVRA = contasAtivas(PROTOTIPOS_PEDAGOGIA)` (só manifestos com `ativo: true`); rota direta **`?conta=freiburg-conta-tuete`** resolvida por `contaDaRota` (com `&nivel=A1|A2|B1`, padrão `A1`) que pula o início e abre a lousa; `#conta-palavra` na lista de painéis bloqueantes; tecla de ação abre a lousa próxima; ganchos `contaMargem`/`abrirConta` para o Caderno.
5. **[`src/ui/painel.ts`](../../../src/ui/painel.ts)**: a aba Caderno anexa `contaMargem(g)` e liga os botões `data-abrir-conta`.
6. **[`src/ui/painel.css`](../../../src/ui/painel.css)**: classes `.conta-*` só com variáveis de `:root` em `index.html` (zero `#hex` novo, `tema.test.ts` verde), `width: min(520px, calc(100% - 16px))`, `overflow-wrap: anywhere` e alvos `>= 44px`.
7. **`reescreverCaminhosRenomeados` e `compararEscopoAceite`** em [`src/core/prototipo-pedagogia.ts`](../../../src/core/prototipo-pedagogia.ts) (cor1xx #1166 + cor2xx #1170): para cada renome do diff candidato, troca a origem pelo destino vigente em `ativos_esperados` e em cada `requisitos[].evidencias_esperadas`. Não duplica o destino, não mantém a origem ausente, segue cadeia, devolve o original em ciclo e ignora caminhos inseguros (`..`, absolutos, barra invertida) e cópias (`copia: true`). `compararEscopoAceite` compara `alvos_runtime`, `ativos_esperados` e `requisitos[].evidencias_esperadas` por ID (invalidação isolada por campo e repetição idempotente). `ARQUIVOS_FATIA_CONTA_PALAVRA` é a lista vigente da fatia. O jogo não ramifica nessas funções: quem liga a lousa continua sendo `contasAtivas(PROTOTIPOS_PEDAGOGIA)` em `main.ts`, que importa o arquivo vigente do dado.

---

### 4.4. Testes automatizados em `src/core/prototipo-pedagogia.test.ts` (26 testes)

Arquivo: [`src/core/prototipo-pedagogia.test.ts`](../../../src/core/prototipo-pedagogia.test.ts) (Vitest, sem navegador; cobre `REQ-3` e `REQ-4`).

1. **valida definição e rejeita modalidade desonesta ou incompleta** — `CONTAS_FREIBURG` passa; `skill: 'fala'`, `modalidade: 'fala-livre'`, nível ausente ou `curriculo` vazio são recusados.
2. **A1, A2 e B1 no mesmo id, suporte i+1 variando, sem bloqueio por nível** — a lousa vai de `die T___` a `Ich hätte gern ___.` e a risco sem legenda.
3. **1ª produção limpa sem ajuda quita com evidência honesta em escrita** — `quitada-limpa`, `demonstrado === 1`, `skill: 'escrita'`, `modalidade: 'escrita-curta'`; fala e escuta seguem em 0; `vocab` avança.
4. **glosa/ajuda gera só exposição** — `exposicao-assistida`, `quitou: false`, `demonstrado === 0`, `intervaloDias` não avança.
5. **transferência Hug → Yilmaz** — `quitou`, `transferida`, `quitadaEmNpcId === 'yilmaz'`, tags `fiado:quitado:*` na Hug e `fiado:transferido:*` na Yilmaz.
6. **erro plausível (`Käse`/`Boot`/`Apfel`) vira humor sem travar** — reformulação com `Tüte`, lousa aberta, afinidade intacta; vazio e ruído viram `reforma` sem exceção.
7. **ponte em português acolhe sem punir** — `ponte-pt`, forma alemã devolvida, `erros === 0`.
8. **teto de 1 dívida por idioma e ausência nunca pune** — `teto-idioma` em `de`, `fr` abre; o tempo passando não mexe em afinidade nem em vocab.
9. **persistência `saveV`/`migrate`** — roundtrip de conta aberta e quitada/transferida; saves `v1`/`v2`/`v3` sem `contas`; payload corrompido nunca vira `'quitada'`.
10. **aderência a Freiburg** — `die Tüte` no léxico, currículo existente, nós `semGlosa` preservados (12 `*_ohne` + `opa_probe` = 13 na árvore integrada com a `main`).
11. **renderização pura da UI** — escapa XSS, `.alvo-toque`, saída sem skill, ajuda e transferência; dado sintético `arz` com `dir="rtl"`. **Sem hardcoding de Freiburg:** com uma conta sintética do Cairo, o cartão traz `Levar e deixar para depois`, a margem traz `Disponível`, e nenhum dos dois contém `Brezel` nem `padaria` (case-insensitive).
12. **nada antes da ajuda entrega a resposta** — em A1/A2/B1, no dono e na transferência: placeholder, lousa, situação e margem do Caderno passam em `textoEntregaResposta`; só o bloco de ajuda revela; a margem mostra o termo só depois de quitada.
13. **copiar o placeholder A1 não quita nem gera `demonstrado`** — e a recuperação real em seguida ainda gera.
14. **fala que revela a forma vira ajuda da rodada** — vazio, `Käse`, ponte PT e ruído, nos 3 níveis: `assistsRodada` recebe `'glosa'`, digitar a forma em seguida é `exposicao-assistida` (`demonstrado: 0`); depois de `novaTentativaSemAjuda` a lousa quita, ainda com `demonstrado: 0`.
15. **abrir a lousa não põe a palavra em "Para dizer de novo" nem conta como ouvida** — `saved: false`, `heard: 0`, fora de `dueWords`; ajuda e tentativa põem `saved: true`.
16. **`validarContaDef` recusa dado que vaza a resposta** — lousa, `situacaoTransferenciaDe` e nomes com a resposta são recusados; em japonês a busca é por caractere contíguo (`レジ袋はいりますか` entrega `袋`, `パンはいりますか` não).
17. **teto por idioma não sobrescreve a conta aberta (cor2, #1135)** — com a `Tüte` aberta, uma 2ª conta em alemão: `visitarContaPalavra` devolve `abriu: false`; `registrarAjudaConta` devolve `null`; `tentarQuitarConta` com `Eine Tüte, bitte.`, a forma da 2ª, `Käse` e vazio devolve `teto-idioma` sem mudar contas, memória dos moradores, perfil, vocab nem `memoryRevision`; balcão e margem não oferecem a lousa barrada; quitada a 1ª, a 2ª abre. Sem a correção, o teste falha (`quitada-limpa` na conta errada).
18. **caminho do jogador ponta a ponta, sem navegador, em A1/A2/B1 (cor2, #1135)** — balcão da Hug (`contaProxima` → `visitarContaPalavra` → cartão sem a resposta) → `Käse` vira humor (afinidade igual, 0 demonstrado) → copiar a forma revelada é `exposicao-assistida` → sair sem travar → **save real** (`saveV` → `migrate` → `newGame`) com a conta aberta e a palavra na fila → outro dia, banca da Yilmaz por transferência numa rodada nova sem ajuda → quita com `demonstrado: 0` e exposição > 0 (P-26: não foi a 1ª tentativa) → save de novo: quitada e transferida, cartão sem formulário e com o termo. Controle no mesmo nível: quem acerta de primeira sem ajuda tem `demonstrado: 1`.
19. **manifesto de Freiburg confere com o conteúdo real (cor3, #1138)** — `validarPrototipoPedagogia(PROTOTIPO_PEDAGOGIA_FREIBURG, freiburg)` sem erros; `contasAtivas(PROTOTIPOS_PEDAGOGIA)` (o que `main.ts` liga) é exatamente a lousa de Freiburg; `contaDaRota` abre só id existente da cidade em jogo.
20. **manifesto quebrado é recusado (cor3, #1138)** — dono ou morador de transferência que não mora na cidade, transferência para o próprio dono ou sem nome, termo fora do léxico, idioma/cidade divergentes, `skill: 'fala'`, id repetido, lista vazia, nível B1 ausente, mecânica sem fatia, finalista fora do Top 3, `ativo` não booleano e versão errada.
21. **interruptor reversível (cor3, #1138)** — com `ativo: false`, nem balcão nem banca oferecem a lousa, a margem do Caderno fica vazia e a rota `?conta=` não abre; a conta aberta atravessa `saveV` → `migrate` intacta e, religada, a mesma lousa volta e se oferece por transferência.
22. **morador fora do dono e de `transferenciaNpcIds` é recusado no motor puro (cor1x, #1154)** — `npcValidoParaConta` e `tentarQuitarConta` com `'sommer'`, `'intruso'`, `''` e `'   '` (antes ou depois de abrir a conta) devolvem `desfecho: 'local-invalido'`, `quitou: false`, `transferida: false`, `segue: true`, `demonstrado === 0`, sem vazar resposta e sem mutar `contas`, `npcMemory`, `profile`, `vocab` nem `memoryRevision`; em seguida a transferência válida (`'yilmaz'`) segue quitando normalmente.
23. **contrato UI/CSS sem navegador para 390×844 e 1280×800 (cor1x, #1154)** — verifica `#conta-palavra` em `index.html`, contenção horizontal/vertical (`overflow-x: hidden`, `max-width: 100%`, `max-height: calc(100dvh - 20px)`, `overflow-wrap: anywhere`, `min-width: 0`, media query `<= 420px`), alvos táteis `>= 44px`, zero `#hex` solto no bloco da Conta da palavra em `src/ui/painel.css`, e `.alvo-toque` em todos os botões/inputs gerados em A1/A2/B1 (dono, transferência, aberta, quitada e margem).
24. **idempotência em conta já quitada (cor2x, #1158)** — depois de quitada, novas chamadas a `tentarQuitarConta` (acerto, `Käse`, vazio, transferência) devolvem `desfecho: 'ja-quitada'`, `quitou: false`, `segue: true`, `demonstrado === 0`, e `registrarAjudaConta` retorna a conta intacta sem mutar `contas`, `npcMemory`, `profile`, `vocab` nem `memoryRevision`.
25. **renome do dado nos dois campos do aceite (cor1xx, #1166)** — `reescreverCaminhosRenomeados` troca a origem pelo destino vigente em `ativos_esperados` e em `requisitos[].evidencias_esperadas`, sem duplicar e sem deixar a origem; requisito sem evidências não ganha o campo; a lista de entrada não é mutada; cadeia resolve até o fim; ciclo e prefixo não reescrevem; o arquivo vigente existe, a origem não, e `main.ts` importa `PROTOTIPOS_PEDAGOGIA` do arquivo vigente. Os bytes de `src/ui/conta-palavra.ts` e do bloco da lousa em `painel.css` permanecem os da medição 390×844 / 1280×800.
26. **caminhos inseguros, cópias e comparação de escopo por campo/ID (cor2xx, #1170)** — `destinoVigente` ignora `..`, caminhos absolutos, barra invertida e cópias (`copia: true`); `compararEscopoAceite` detecta invalidação isolada em `alvos_runtime`, `ativos_esperados` e `requisitos[].evidencias_esperadas` por ID (independente da ordem dos requisitos) e confirma repetição idempotente sem falso positivo.

---

## 5. Estado da implementação, regressões e o que só o Caio julga

**Implementado** em `mission/1070` (`t4` #1099 + `cor1` #1128 + `r2t6` #1132 + `cor2` #1135 + `cor3` #1138 + `r3r3t1` #1141 + `r4r4pr` #1151 + `cor1x` #1154 + `cor2x` #1158 + `r5r5jogo` #1162 + `cor1xx` #1166 + `cor2xx` #1170):

> **Decisão formal de aceite (`REQ-1 -> REQ-A3`, 29/12/2026):** por autonomia delegada pelo Caio, o orquestrador substituiu formalmente `REQ-1` por `REQ-A3`, dando o requisito como atendido pelos dois conjuntos de propostas em partes/sessões independentes (`t1` #1076 e `t2` #1077, com reescrita Gemini em `cor2x` #1158) somados ao crivo independente por outra IA (`t3` #1089), sem exigir literalmente *"Claude e Gemini"*.

| Parte | Arquivo |
|---|---|
| Estado e normalização | [`src/core/conta-palavra-estado.ts`](../../../src/core/conta-palavra-estado.ts) |
| Motor puro | [`src/core/conta-palavra.ts`](../../../src/core/conta-palavra.ts) |
| Persistência | [`src/core/pedagogia.ts`](../../../src/core/pedagogia.ts), [`src/core/game.ts`](../../../src/core/game.ts), [`src/ui/pedagogia-bridge.ts`](../../../src/ui/pedagogia-bridge.ts) |
| Entrada da fatia (manifesto, validação, interruptor) | [`src/core/prototipo-pedagogia.ts`](../../../src/core/prototipo-pedagogia.ts) |
| Dados de Freiburg e manifesto | [`src/content/freiburg-prototipo-pedagogia.ts`](../../../src/content/freiburg-prototipo-pedagogia.ts) |
| Interface | [`src/ui/conta-palavra.ts`](../../../src/ui/conta-palavra.ts), [`src/ui/painel.css`](../../../src/ui/painel.css), [`src/ui/hud.ts`](../../../src/ui/hud.ts), [`src/ui/painel.ts`](../../../src/ui/painel.ts), [`src/main.ts`](../../../src/main.ts), [`index.html`](../../../index.html) |
| Testes (26) | [`src/core/prototipo-pedagogia.test.ts`](../../../src/core/prototipo-pedagogia.test.ts) |
| Evidências finais consolidadas (`docs/evidencias/issue-1070/`) | [`verificacao.md`](../../evidencias/issue-1070/verificacao.md), [`integridade.json`](../../evidencias/issue-1070/integridade.json), [`alvo-testes.log`](../../evidencias/issue-1070/alvo-testes.log), [`metricas-ui.json`](../../evidencias/issue-1070/metricas-ui.json), [`conta-390-aberta.jpg`](../../evidencias/issue-1070/conta-390-aberta.jpg), [`conta-390-humor.jpg`](../../evidencias/issue-1070/conta-390-humor.jpg), [`conta-1280-aberta.jpg`](../../evidencias/issue-1070/conta-1280-aberta.jpg), [`conta-1280-quitada.jpg`](../../evidencias/issue-1070/conta-1280-quitada.jpg) |

**Regressões vigiadas:**
- `docs/vault-patch.md`, `docs/pedagogia.md` e `src/core/metas.ts`: **não alterados** (nenhum eixo novo antes do sim do Caio).
- `public/`: nenhum ativo nem `.mp3` novo.
- `npm run zonas`: o motor (`src/core/conta-palavra*.ts`, `src/core/prototipo-pedagogia.ts`, `pedagogia.ts`, `game.ts`, `src/ui/*`, `src/main.ts`, `index.html`) fica em `motor`; os dados (`src/content/freiburg-prototipo-pedagogia.ts`) em `cidade:freiburg`; `docs/missoes/**` e `docs/evidencias/**` em `livre`. Tudo isolado e reversível.

**Checklist curto para o julgamento humano do Caio (no preview):**
- [ ] Abrir `?conta=freiburg-conta-tuete` em `&nivel=A1`, `A2` e `B1`: a lousa e a fala do balcão parecem i+1 em cada nível, e nada na tela entrega `Tüte` antes da ajuda?
- [ ] Digitar `Käse`: a piada da Frau Hug soa natural e gentil, o pão sai e a lousa continua aberta (sem sensação de punição)?
- [ ] Tocar `Ver ajuda / glosa`: fica claro que ajuda conta só como exposição e que a lousa só apaga numa visita nova, sem colar?
- [ ] Fechar, reabrir e tocar `Tentar em Frau Yilmaz`: quitar na banca da feira dá a sensação de "a palavra serviu em outro lugar"?
- [ ] Abrir o Caderno: a nota da margem (`Disponível` / `Aberta` / `Quitada`) é discreta e útil, sem virar cola?
- [ ] Tom e ergonomia no celular: o cartão cabe, os botões são fáceis de tocar e o texto em português da interface soa como o resto do jogo?
