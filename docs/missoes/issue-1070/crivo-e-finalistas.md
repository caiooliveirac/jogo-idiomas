# Crivo independente, Top 3 finalistas e especificação da fatia #1 (#1070 · parte t3)

Revisão arquitetural e pedagógica independente (issue #1089) sobre as **15 propostas** produzidas em `t1` (`propostas-claude.md`, 8 propostas) e `t2` (`propostas-gemini.md`, 7 propostas).

> **Regra de produto respeitada:** nenhuma issue foi aberta e nenhuma produção em massa nas 6 cidades foi planejada. Todas as propostas ficam em `nova` ou `portar (legado)` aguardando o sim do Caio. `docs/vault-patch.md` permanece intocado.

---

## 1. Base fática verificada no repositório (antes do crivo)

Para não aprovar propostas no papel que quebrariam no código real, o crivo conferiu diretamente o repositório:

1. **Acesso ao vault `caiooliveirac/jogo-idiomas-vault`**: indisponível neste container (`gh` ausente; `GIT_TERMINAL_PROMPT=0 git ls-remote` recusado sem credencial). Cruzamento feito contra o espelho `docs/vault-patch.md`, `docs/pedagogia.md`, `.claude/skills/jogo-ideias/SKILL.md`, `docs/inventario/jogo-antigo.json` e o código real de `src/`. Payload completo para colar/empurrar no vault está em `docs/missoes/issue-1070/vault-ideias-pendentes.md`.
2. **Invariante `semGlosa` em Freiburg**: o código tem exatamente **12** nós `semGlosa` (`hoffmann_ohne`, `hug_ohne`, `joris_ohne`, `lenz_ohne`, `meier_ohne`, `mia_ohne`, `nico_ohne`, `seidel_ohne`, `selin_ohne`, `sommer_ohne`, `vogt_ohne`, `yilmaz_ohne`), travados por igualdade exata em `src/core/freiburg-sem-glosa.test.ts`. *(Correção factual sobre `t2`, que citou 13.)*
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
| **t2#1** | **Conta da palavra** (`propostas-gemini.md`) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8✓ 9✓` (9/9) | **A** — Escrita limpa quita; ajuda = exposição e não quita; quitação noutro balcão prova transferência (`reutilizacao`); liga direto em `vocab.ts` sem SRS paralelo. | **A** — Mesmo `id` A1/A2/B1; usa `die Tüte` já no léxico e currículo `de.ts`; início já marcado (progresso começado). | **A** — Pão sai mesmo errando/pedindo ajuda; erro reformula; faltar/viajar nunca chama `errou` nem cai afinidade; teto 1/idioma. | **A** — 1 módulo puro + dado + gancho fino de UI; arte 0, mp3 0, pago 0; 6/6 cidades (RTL/CJK nativos). | Motor: distinta de `rev.ts` (passivo) e `semGlosa`. Legado: `nova` (`divida` = 0 em `jogo-antigo.json`). Absorve transferência cross-NPC de `t2#5`. | **`finalista` (#1)** — Melhor equilíbrio entre criatividade nativa, rigor pedagógico, motivo de voltar sem culpa e custo mínimo de protótipo. |
| **t1#1** | **Ferramenta com o nome errado** (`propostas-claude.md`) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8✓ 9~` (8,5/9 · `9~`: laço episódico) | **A** — Escrita pura na etiqueta; glosa/etiqueta aberta = exposição; `escuta` fica 0 sem mp3; erro plausível não ganha ponto. | **B** — Excelente contraste lexical, mas exemplo original (`der Hobel`) está fora de `freiburg.lexicon` e Goethe A1; corrigível usando `das Werkzeug`/`die Kiste` vs `der Käse`. | **A** — Erro vira a melhor piada do jogo (objeto atravessa a praça até o queijeiro); ofício segue e ausência não pune. | **A** — Função pura + dado; arte 0, mp3 0, pago 0; 6/6 cidades. | Motor: distinta de `encomendas.ts` e `fabricar`. Legado: `nova` (conferir `malentendido.ts` e `oficina.ts` antes de escalar). Sobrepõe parte postal de `t1#5`. | **`finalista` (#2)** — Humor espacial mais forte ("só este jogo teria"); atrás da #1 só por ser mais episódica que sistêmica e depender mais de encenação espacial. |
| **t1#3** | **Tarde no balcão** (`propostas-claude.md`) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8✓ 9✓` (9/9) | **A** — Inversão de papel cobra produção ativa (`escrita`) de falas antes só ouvidas; tocar pão = 0; frase do outro freguês = 0 + reformulação. | **B** — Reuso brilhante de vocabulário de padaria em nova intenção (atender); exemplo `Kümmel` fora do léxico atual (trocar por `Brezel`/`Nusszopf`/`Tüte`). | **A** — Saída "chamar o mestre" sem skill; erro embrulha o outro pedido com graça; recusar não baixa afinidade. | **A** — Quase zero motor novo (storylet + `sayFree` + tags); arte 0, mp3 0, pago 0; 6/6 cidades. | Motor: distinta de `comercio.ts` (aqui você vende). Legado: `nova` (conferir `emprego.ts` para não repetir falas). | **`finalista` (#3)** — Inversão de papéis pura, custo baixíssimo e forte apelo para fluentes; atrás de #1 e #2 por ficar contida num único balcão. |
| **t1#2** | **Carimbo pela metade** (`propostas-claude.md`) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8✓ 9✓` (9/9) | **A** — Escrita com caderno dobrado; abrir caderno/glosa = exposição e carimbo não fecha. | **B** — `das Brett` está fora de `freiburg.lexicon` (substituível por `das Holz`/`die Kiste`). | **A** — Corte torto vira lembrança com procedência; dívida espera sem punir. | **B** — Baixo custo, mas depende do intervalo multi-dia (`ELO_INTERVALOS`), dificultando sentir o ciclo numa visita curta. | Sobrepõe família "dívida de palavra" com `t2#1` (mas sem transferência entre moradores). Legado: `nova` (não é `loot-stempel.ts`). | **`banco (nova)`** — Excelente variante de oficina/Wanderbuch da família dívida; se o Caio aprovar #1, pode compartilhar o mesmo núcleo de estado. |
| **t1#4** | **Bilhete mit oder ohne** (`propostas-claude.md`) | `1✓ 2✓ 3✓ 4~ 5✓ 6✓ 7✓ 8✓ 9~` (8/9 · `4~`: binário 50/50) | **B** — Separa leitura e escrita, mas contraste binário (`mit`/`ohne`) facilita chute se não exigir a frase completa. | **B** — `Zwiebeln` e `Lange Rote` ausentes de `freiburg.lexicon` (no currículo existe `Mit Milch`/`Ohne Milch`). | **A** — Os dois pratos existem e são comidos; erro vira careta + reformulação. | **A** — Só dado + inspect; arte 0, pago 0; 6/6 cidades. | Absorve fantasia de recado curto de `t2#5`. Legado: `nova` (conferir `malentendido.ts`). | **`banco (nova)`** — Receita cultural charmosa e barata para cenas pontuais, mas estreita demais para virar mecânica-chefe #1. |
| **t1#5** | **Carta com o ouvido errado** (`propostas-claude.md`) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8~ 9✓` (8,5/9 · `8~`: aproxima de `encomendas`) | **A** — Escrita do pedido separada da entrega; carta à vista zera escuta. | **A** — `die Kiste` e `der Käse` já estão em `freiburg.lexicon` e `curriculo/de.ts`. | **A** — Pacote trocado tem uso e humor; papel espera na mesa; viagem grátis (#595). | **B** — Envolve portador + retorno/viagem entre lugares; mais fricção de loop que `t1#1`. | **Forte sobreposição** de mecânica com `t1#1` (mesma `consequenciaDaFrase` com par `Kiste`/`Käse`) e de fluxo com `src/core/encomendas.ts`. Legado: checar `familia-cartas.ts`. | **`fundida`** — Fundida na família de mal-entendido com consequência física da finalista #2 (`t1#1`), guardando o par `Kiste`/`Käse` e a extensão postal para uma fase futura. |
| **t1#6** | **Caderneta do mestre** (`propostas-claude.md`) | `1✓ 2✓ 3✓ 4~ 5✓ 6✓ 7✓ 8✓ 9~` (8/9 · `4~`: capa = escolha simples; `9~`: evento único) | **B** — Honesta ao zerar crédito na língua anterior, mas errar o caderno mede mais atenção à capa que produção linguística. | **B** — Reusa apresentação (`Ich bin Schreiner`), porém baixa rejogabilidade (1 evento por cidade). | **A** — Guilda errada vira saudação cômica; não assinar não pune. | **A** — Só dado + storylets + item carimbo existente; pago 0. | Adjacente aos carimbos já existentes no Wanderbuch (`src/content/rpg.ts` e aba Carimbos em `painel.ts`). Legado: `nova`. | **`banco (nova)`** — Ótimo momento autoral único de Walz por cidade, mas estreito para liderar um sistema pedagógico. |
| **t1#7** | **Dedicatória de uma palavra** (`propostas-claude.md`) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8~ 9✓` (8,5/9 · `8~`: exige ponte entre 2 cidades) | **B** — Tabela não dá ponto; porém o rascunho inicial é genérico e a prova real só ocorre na cidade seguinte. | **B** — A palavra trocada é input legítimo (1 palavra i+1), mas depende de tags criadas por outras cenas. | **A** — Sem tag ou sem rascunho deixa linha gentil `heute`; sem queda de afinidade. | **C** — Coordena 2 cidades/zonas + tags prévias; protótipo de 1 dia fica truncado sem viagem completa. | Compõe com `wanderbuch-dedicace-henri` e `brief-joris`. Legado: `nova`. | **`banco (nova)`** — Brilhante como cola narrativa *depois* que mecânicas geradoras de tags (#1/#2/#3) existirem; ruim como primeiro protótipo isolado. |
| **t1#8** | **O outro aprendiz** (`propostas-claude.md`) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8~ 9✓` (8,5/9 · `8~`: perde força sem áudio) | **A** — Separa escrita do papel da escuta; papel na mão zera escuta. | **A** — Reusa blocos já praticados em papel de tutor (efeito protégé). | **A** — Recusar fecha com afinidade intacta; erro vira correção amigável dos dois. | **C** — Sem `.mp3` gravado (0 em 5 cidades), "ouvir ele repetir em voz alta" vira só texto; falta NPC aprendiz livre no Cairo. | Próxima narrativamente do arco do Haruto (`freiburg-haruto.ts`) e superada em consequência física por `t1#3` (Tarde no balcão). Legado: `nova`. | **`banco (nova)`** — Boa segunda forma de inversão de papéis para quando houver voz pré-gravada ou elenco folgado. |
| **t2#2** | **Vitrine sem legenda** (`propostas-gemini.md`) | `1✓ 2~ 3✓ 4✓ 5✓ 6✓ 7✓ 8✗ 9~` (7/9 · `2~`/`9~`: risco de drill de loja; `8✗`: colide com `encomendas`/`rev`) | **B** — Escrita honesta, mas repete compra de fruta como exercício diário se girar por fila. | **B** — A1 objeto SVG → A2 frase → B1 sem apoio, mas repete exatamente a curva já feita em `encomendas.ts`. | **A** — Sacola trocada + reformulação, compra segue. | **B** — Baixo custo, mas disputa slots de `REV_POR_DIA` com `rev.ts` e não justifica peça paralela. | **Sobreposição tripla**: apoio SVG graduado já existe em `src/core/encomendas.ts`; produção sem glosa na Yilmaz já existe em `yilmaz_ohne`; erro trocando item é feito com mais graça em `t1#1` e `t1#3`. | **`descartada`** — Não sobra mecânica inédita relevante entre `encomendas.ts`, `semGlosa`, `t1#1` e `t1#3`; alto risco de parecer flashcard de quitanda. |
| **t2#3** | **Prova no meio da fila** (`propostas-gemini.md`) | `1~ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8✓ 9~` (8/9 · `1~`/`9~`: consequência e retorno discretos) | **A** — Surpresa sem banner (Deci/Koestner/Ryan 1999); 1/dia determinística por `diaDe`. | **A** — Reencontro no meio da compra, sem estreias. | **A** — Compra termina normal ao errar; não mexe no elo; ausência ignorada. | **A** — Baixo custo (storylet + seed `diaDe`); 6/6 cidades. | Já tem precedente vivo em Freiburg (`keks-hug` — notar o troco sem ajuda) e precisa não confundir com `provaElo`. Legado: `nova`. | **`banco (nova)`** — Bom tempero de storylet para balcões (alinhado ao `keks-hug`), mas consequência discreta demais para ficar no Top 3. |
| **t2#4** | **Ronda do relógio** (`propostas-gemini.md`) | `1~ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8✓ 9✓` (8,5/9) | **A** — Usa `sortearRev` + `vocab.ts` sem SRS paralelo; ajuda não avança intervalo. | **A** — Reencontros genuínos de palavras devidas (`REV_POR_DIA = 2`). | **A** — Falta não chama `errou`; fila intacta; banca funciona mesmo com fila vazia. | **A** — Reusa `rev.ts`, `relogio.ts` e `vocab.ts`; alerta correto de não usar flag `feira` fora de Freiburg. | **Diretamente coberta pelo legado** (`revisao-espacada-enredo`: `revisao/1`, 8 perfis, 17 falas, 35 pistas, `agendasNpc: 3`) e parcialmente ativa em `src/core/rev.ts`. | **`portar (legado)`** — Classificação honesta: não é mecânica criativa inédita, e sim evolução/porte natural de `revisao/1` + `rev.ts`. |
| **t2#5** | **Recado de balcão** (`propostas-gemini.md`) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8~ 9✓` (8,5/9 · `8~`: sobrepõe `encomendas` e Xi'an) | **A** — Boa sacada de exigir outro NPC (`reutilizacao` em `livro.ts`); chip/cesto calado = apoio. | **B** — Exemplo `"Die Erdbeeren sind da"` usa termo fora do léxico atual de Freiburg. | **B** — Não pune afinidade, mas no erro "o saco não abre e fica aberto", menos vivo que `t1#1`/`t1#4`. | **A** — Dado + motor pequeno; 6/6 cidades (evitando colidir com `jiaren:recado` em Xi'an). | Sobrepõe em fantasia com `t1#4`, `t1#5`, `encomendas.ts` e arco `sujing`/`fangli` de Xi'an; sobrepõe em transferência cross-NPC com `t2#1`. | **`fundida`** — A regra forte (transferência em outro morador provando `reutilizacao`) foi fundida na finalista #1 (`t2#1`); a fantasia de recado curto soma em `t1#4`. |
| **t2#6** | **Alto-falante de um fôlego** (`propostas-gemini.md`) | `1✓ 2✓ 3✓ 4✓ 5~ 6✓ 7✓ 8✗ 9~` (6,5/9 · `5~`: só escala pagando áudio; `8✗`: sobrepõe `descobertas`) | **A** — Rigor admirável em escuta pura (sem legenda, replay = exposição). | **D** — **Falha verificada no repo:** usar o mesmo `.mp3` (`yilmaz-7qsvv6.mp3`, 14 palavras com `Obst`/`Gemüse`/`Erdbeeren`/`Pfalz` fora do léxico) viola A1 (teto 9 palavras e 0 estreias em escuta). | **A** — Alvo errado não tranca e não chama `errou` na fila. | **D** — **Portabilidade 1/6 hoje:** só existem 6 `.mp3` reais em todo o repo, todos em Freiburg (0 nas outras 5 cidades). | O contrato de escuta pura sem texto (`audioVerified` + `writtenSeen === false`) já existe em `src/core/descobertas.ts`. | **`descartada`** — Inviável hoje sem gerar áudio pago (T-07), viola i+1 com os 6 clipes atuais e duplica o canal `escuta` de `descobertas.ts`. Reavaliar apenas após portar MP3s do legado (`audios-elevenlabs-pagos` / `tatoeba`). |
| **t2#7** | **Porta dos fundos** (`propostas-gemini.md`) | `1✓ 2✓ 3✓ 4✓ 5✓ 6✓ 7✓ 8~ 9✓` (8,5/9 · `8~`: recompensa espacial exige interior real) | **A** — Escrita limpa abre a lateral; glosa/fresta = exposição. | **A** — Reusa frase/bloco conhecido sem estreia. | **A** — Porta da frente sempre aberta; erro responde pela fresta e segue. | **C** — **Custo oculto:** sem interior/sala de bastidor real atrás da porta, vira "abrir uma flag"; com interior real, exige modelos 3D (`EIXOS.interiores`, executor `motor`). | Adjacente a `src/core/interiores.ts` (portais) e `src/core/descobertas.ts`. Legado: `nova`. | **`banco (nova)`** — Boa recompensa espacial para ativar *depois* que as cidades tiverem interiores visitáveis prontos, não antes. |

**Resumo numérico do crivo (15/15 avaliadas):**
- **3 `finalista`**: `t2#1` (#1), `t1#1` (#2), `t1#3` (#3)
- **7 `banco (nova)`**: `t1#2`, `t1#4`, `t1#6`, `t1#7`, `t1#8`, `t2#3`, `t2#7`
- **1 `portar (legado)`**: `t2#4` (`revisao-espacada-enredo`)
- **2 `fundida`**: `t1#5` (em `t1#1`), `t2#5` (transferência em `t2#1` + recado em `t1#4`)
- **2 `descartada`**: `t2#2` (sobreposição tripla + risco de drill), `t2#6` (falha de i+1 e portabilidade 1/6 no acervo atual de MP3)

---

## 3. Top 3 Finalistas e recomendação ao Caio

### Comparativo direto

| Posição | Mecânica (origem) | Pilar criativo ("só este jogo teria") | Impacto pedagógico | Custo de protótipo / escala | Portabilidade (6 cidades) |
|---|---|---|---|---|---|
| **#1** | **Conta da palavra** (`t2#1` + transferência de `t2#5`) | Lousa de fiado atrás do balcão + margem do Wanderbuch: você sai com o pão mesmo precisando de ajuda, mas "deve" a palavra à lousa e pode quitar ali ou no balcão de outro vizinho. | **Máximo:** fecha a ponte entre ajuda/exposição (P-26), recuperação ativa sem punição (`vocab.ts`) e transferência entre contextos (`reutilizacao`). | **Muito baixo:** 1 módulo puro (`conta-palavra.ts`), 1 arquivo de dado por cidade, painel enxuto, arte 0, mp3 0, pago 0. | **6/6 imediata** (Freiburg Hug↔Yilmaz; Strasbourg Roux↔Henri; Kyoto Tanaka↔Haruto; Cairo Hoda↔Sayyid [RTL]; Xi'an Lao Ma↔Lao Bai [CJK]; Dublin Niamh↔Aoife). |
| **#2** | **Ferramenta com o nome errado** (`t1#1` + par `Kiste`/`Käse` de `t1#5`) | Mal-entendido espacial físico: o nome escrito na etiqueta manda a ferramenta/caixa da oficina para a loja errada do outro lado da praça (ex.: queijo do Meier), gerando cena cômica e procedência no objeto. | **Alto:** transforma erro plausível em contraste lexical inesquecível com reformulação natural (T-09) e humor que até fluente provoca de propósito. | **Baixo:** função pura de consequência de frase + dado; porém o punch espacial ganha muito se tiver deslocamento/cena nos dois NPCs. | **6/6 imediata** (usando termos já no léxico de cada cidade, ex.: `Werkzeug`/`Kiste` vs `Käse` em Freiburg). |
| **#3** | **Tarde no balcão** (`t1#3`) | Inversão de papéis: o mestre sai por 1 hora e você assume o balcão atendendo 2 vizinhos reais; errar embrulha o pedido do outro freguês e vira anedota lembrada pelos dois. | **Alto:** força passagem de compreensão passiva para produção ativa no papel de quem atende, com escolha social de quem atender primeiro. | **Mínimo de motor:** cabe quase todo em storylet + `sayFree` + tags; precisa apenas curadoria de 2 fregueses por cidade e checar `emprego.ts` no legado. | **6/6 imediata** (todos os pacotes têm balcão + 2 moradores vizinhos). |

### Por que prototipar a #1 (**Conta da palavra**) primeiro

1. **Resolve uma lacuna estrutural do jogo inteiro, não só uma cena avulsa:** hoje, quando o jogador pede glosa ou erra uma palavra, a regra P-26 marca 0 demonstrado e a conversa termina — o jogador não leva um objeto social concreto que o convide a voltar sem culpa. A lousa de fiado transforma P-26 em **fantasia jogável** (o pão sai, o giz fica na lousa e na margem do Wanderbuch).
2. **Única das 15 que une recuperação espaçada + transferência entre moradores (`reutilizacao`) no mesmo ciclo:** quitar `die Tüte` tanto na Frau Hug (onde abriu) quanto na banca da Frau Yilmaz (outro morador, outra compra!) prova domínio transferível de verdade — usando `vocab.ts` e `pedagogia.ts` reais sem criar SRS paralelo.
3. **A fantasia funciona 100% já numa fatia pequena e reversível:** diferentemente de #2 (cuja travessia física pela praça pede encenação entre dois locais no 3D para atingir o auge) ou #3 (que precisa de dois diálogos sequenciais de fregueses), a lousa de fiado da #1 é tátil, imediata e divertida num único painel de papel-e-giz ligado à Bäckerei Hug, à banca da Frau Yilmaz e ao Caderno — **e ainda incorpora reformulação bem-humorada quando o jogador erra com um par plausível** (`Käse`, `Boot`, `Apfel`)!
4. **Arquitetura limpa para "nenhum ganho fica preso a uma cidade" (09/12):** nasce como motor puro e agnóstico em `src/core/conta-palavra.ts` + dado isolado em `src/content/freiburg-contas.ts`, pronto para virar eixo em `src/core/metas.ts` **somente se e quando o Caio aprovar**.

### Decisões que só o Caio precisa aprovar antes de escalar

1. **Quais das 3 finalistas promover de `nova` para `aprovada`** (e em que ordem: recomendamos #1 → #2 → #3; se #1 for aprovada, confirmar se `t1#2` Carimbo pela metade entra depois como skin de oficina sobre o mesmo estado de dívida).
2. **Teto e ritmo da Conta da palavra em produção:** manter o teto de **1 dívida aberta por idioma** (proposto aqui para evitar sensação de cobrança/lista) ou permitir até 2?
3. **Eixo em `src/core/metas.ts`:** só após jogar o protótipo da #1 em Freiburg, decidir se vira eixo próprio (ex.: `contas`) para a fila do Mission replicar nas outras 5 cidades.
4. **Conferência no repo legado `idiomas` (no Mac):** antes de virar produção nas cidades, conferir o texto de `malentendido.ts` (para #2) e `emprego.ts` (para #3) e reconciliar `docs/missoes/issue-1070/vault-ideias-pendentes.md` no vault real.

---

## 4. Especificação técnica enxuta da fatia jogável da #1 (contrato para `t4`)

> **Escopo estrito de `t4`:** prototipar **apenas a #1 (`Conta da palavra`)** como fatia pequena, isolada, jogável no runtime real de Freiburg e facilmente reversível (sem alterar `src/core/metas.ts`, sem tocar `docs/vault-patch.md`, sem alterar os 12 nós `semGlosa` de Freiburg, sem API paga, sem `.mp3` novo).

### 4.1. Módulo puro em `src/core/conta-palavra.ts`

**Fronteira arquitetural:** zero DOM, zero Three.js, zero áudio, zero rede, zero `if` de personagem ou cidade. Reusa obrigatoriamente:
- `answerKey` e `matchChoice` de `src/core/casamento.ts` (nunca reimplementar normalização de DE/FR/EN/JA/ZH/ARZ);
- `recordEvidence` e `Game` de `src/core/game.ts`;
- `Evidence`, `Assist`, `scoreEvidence` de `src/core/pedagogia.ts`;
- `saveWord`, `review`, `vocabKey` de `src/core/vocab.ts`;
- `parecePortuguesBr` e `fracaoNativa` de `src/core/conversa/escrita.ts` (já usadas em `src/core/game.ts` para ponte em português sem punir como erro lexical).
- **Atenção a ciclos de importação:** manter os tipos e normalizadores (`ContaPalavraEstado`, `ContasPalavraMapa`, `normalizeContaPalavra`, `normalizeContasPalavraMap`) puros em `src/core/conta-palavra.ts` (ou em tipos leves sem importar runtime de `game.ts` no topo) para que `src/core/pedagogia.ts` possa importá-los sem ciclo com `src/core/game.ts` (ou passar `recordEvidence` / manter `pedagogia.ts` chamando `normalizeContasPalavraMap` de um bloco sem dependência de `game.ts`, exatamente como `interiores.ts` e `conversa/tarefa-estado.ts` fazem).

#### Tipos exatos a exportar em `src/core/conta-palavra.ts`

```ts
import type { Assist, Evidence, Skill } from './pedagogia.ts'
import type { Level, Vec } from './types.ts'

export const CONTA_PALAVRA_SCHEMA = 1 as const

export type ContaStatus = 'aberta' | 'quitada'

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
  /** Enunciado curto no balcão (respeita teto 9 / 15 / 24 palavras da jogo-aprender). */
  situacaoDe: string
  situacaoPt: string
  /** Risco/anotação visível na lousa de giz (sem entregar a resposta no B1). */
  lousa: string
  /** Dica sob demanda (revelar conta como assistência 'glosa' => exposição, não quita). */
  dicaPt: string
  /** Resposta-modelo canônica exibida só na ajuda/reformulação. */
  formaCerta: string
  /** Variantes válidas para produção própria (casadas via answerKey/matchChoice). */
  producoesCertas: readonly string[]
  /** Prompt específico quando o jogador tenta quitar no 2º morador (transferência). */
  situacaoTransferenciaDe: string
  situacaoTransferenciaPt: string
  /** Variantes válidas na transferência (se omitido, aceita `producoesCertas`). */
  producoesTransferencia?: readonly string[]
}

export interface ContaPalavraDef {
  id: string
  v: typeof CONTA_PALAVRA_SCHEMA
  cityId: string
  lang: string
  /** Modalidade honesta da fatia: digitar = 'escrita-curta' / skill 'escrita' (nunca 'fala'). */
  modalidade: 'escrita-curta'
  skill: 'escrita'
  /** Termo canônico já presente no lexicon da cidade (ex.: 'die Tüte'). */
  termo: string
  termoPt: string
  /** IDs reais do currículo do idioma (ex.: src/content/curriculo/de.ts). */
  curriculo: readonly string[]
  /** Morador/balcão onde a lousa nasce. */
  donoNpcId: string
  donoNome: string
  lugarNome: string
  /** Moradores alternativos na mesma língua onde a dívida também pode ser quitada (transferência). */
  transferenciaNpcIds: readonly string[]
  transferenciaNomes: Readonly<Record<string, string>>
  /** Item ou benefício cotidiano entregue mesmo se errar/pedir ajuda (nunca tranca). */
  entregaCotidiana: string
  /** Fala curta quando o jogador abre a dívida por ajuda ou erro (entrega o pão + risca a lousa). */
  falaAberturaDe: string
  falaAberturaPt: string
  /** Fala curta quando o jogador quita sem ajuda no dono ou por transferência. */
  falaQuitouDe: string
  falaQuitouPt: string
  falaTransferiuDe: string
  falaTransferiuPt: string
  /** Fala de reformulação para entrada vazia/irreconhecível (sempre entrega e segue). */
  falaReformaDe: string
  falaReformaPt: string
  /** Pares plausíveis de erro que viram humor + reformulação sem travar. */
  paresErrados: readonly ContaPalavraParErrado[]
  /** Graduação A1 / A2 / B1 no mesmo id; nunca bloqueia por nível. */
  niveis: Record<Level, ContaPalavraNivelSpec>
}

export interface ContaPalavraEstado {
  contaId: string
  lang: string
  status: ContaStatus
  abertaEm: number
  /** Tentativas na lousa (para distinguir 1ª tentativa limpa vs tentativas seguintes). */
  tentativas: number
  /** Assistências usadas na rodada atual (ex.: ['glosa']); limpa só quando abre nova rodada noutro momento ou permanece bloqueando crédito pleno da rodada atual. */
  assistsRodada: Assist[]
  /** Último erro plausível ou texto de reformulação registrado (opcional). */
  ultimoDesvio?: string
  quitadaEm?: number
  quitadaEmNpcId?: string
  transferida?: boolean
  /** Nota curta persistida para a margem do Wanderbuch. */
  notaMargem: string
}

export type ContasPalavraMapa = Record<string, ContaPalavraEstado>

export type DesfechoConta =
  | 'quitada-limpa'       // 1ª tentativa (ou tentativa limpa na sessão sem ajuda) -> demonstrado = 1, lousa apaga
  | 'exposicao-assistida' // acertou com glosa/ajuda -> demonstrado = 0, exposicao = 1, lousa segue aberta
  | 'erro-plausivel'      // par errado (ex. Käse) -> piada + reformulação, segue = true, lousa segue aberta
  | 'reforma'             // vazio / irreconhecível -> reformula forma certa, segue = true, lousa segue aberta
  | 'ponte-pt'            // digitou em português -> acolhe com a forma no idioma, exposicao, sem erro lexical

export interface ResultadoTentativaConta {
  desfecho: DesfechoConta
  quitou: boolean
  transferida: boolean
  /** Invariante T-09: o jogo nunca trava; o pão/item do balcão sempre sai. */
  segue: true
  falaDe: string
  falaPt: string
  evidence: Evidence
  estado: ContaPalavraEstado
}
```

#### Funções puras obrigatórias em `src/core/conta-palavra.ts`

1. **`validarContaDef(def: ContaPalavraDef): { ok: boolean; erros: string[] }`**
   - Garante `v === CONTA_PALAVRA_SCHEMA`, `id`/`cityId`/`lang`/`termo`/`donoNpcId` preenchidos;
   - Rejeita qualquer tentativa de cobrar `skill !== 'escrita'` ou `modalidade !== 'escrita-curta'` por teclado (invariante: teclado ≠ fala, sem escuta sem `.mp3`);
   - Exige os 3 níveis `A1`, `A2`, `B1` preenchidos com `producoesCertas.length > 0`, `situacaoDe`, `lousa`, `formaCerta`, `falaReformaDe`;
   - Exige `curriculo.length > 0`.
2. **`normalizeContaPalavra(raw: unknown, fallbackId?: string): ContaPalavraEstado | null`** e **`normalizeContasPalavraMap(raw: unknown): ContasPalavraMapa`**
   - Normalização conservadora (mesmo padrão de `normalizeOrderProgress` / `normalizeDiscoveryProgress` em `src/core/pedagogia.ts`):
     - Ignora chaves perigosas (`__proto__`, `constructor`, `prototype`);
     - Se `status` for inválido ou ausente, cai para `'aberta'` (nunca promove save corrompido a `'quitada'`);
     - Sanitiza `assistsRodada` contra `ASSISTS` (removendo `'nenhuma'`);
     - Se o objeto estiver incompleto numa conta `'aberta'`, não inventa demonstração nem zera `assistsRodada` indevidamente.
3. **`contasAbertasDoIdioma(contas: Readonly<ContasPalavraMapa> | undefined, lang: string): ContaPalavraEstado[]`**
   - Filtra contas com `status === 'aberta'` e `lang` normalizado.
4. **`abrirContaPalavra(g: Game, def: ContaPalavraDef, opts?: { now?: number; assist?: Assist }): { aberta: boolean; motivo?: 'teto-idioma' | 'ja-aberta'; estado: ContaPalavraEstado }`**
   - Enforça o **teto de 1 dívida aberta por idioma** (`lang`): se já houver *outra* conta aberta no mesmo idioma, retorna `{ aberta: false, motivo: 'teto-idioma', estado: existente }` sem punir nem sobrescrever;
   - Se a mesma `def.id` já estiver aberta, retorna `{ aberta: false, motivo: 'ja-aberta', estado: existente }`;
   - Caso contrário, cria `ContaPalavraEstado` com `status: 'aberta'`, `tentativas: 0`, `assistsRodada: []`, `notaMargem: \`Devo a ${def.donoNome}: ${def.termo}\``;
   - Chama `saveWord(g.state.vocab, { lang: def.lang, termo: def.termo, pt: def.termoPt, contexto: def.niveis[g.state.level].situacaoDe, fonte: 'desafio', now, saved: true })` (fila única de `vocab.ts` — sem SRS paralelo!);
   - Registra tag `fiado:aberto:${def.id}` em `g.state.npcMemory[def.donoNpcId]` sem alterar `affinity`;
   - Incrementa `g.state.memoryRevision++`.
5. **`registrarAjudaConta(g: Game, def: ContaPalavraDef, assist: Exclude<Assist, 'nenhuma'>, now?: number): ContaPalavraEstado`**
   - Garante que a conta exista (se não estiver aberta, abre antes);
   - Adiciona `assist` em `estado.assistsRodada` (deduplicado) para esta tentativa;
   - Registra `review(g.state.vocab, def.termo, 'reconheceu-assistido', { lang: def.lang, now })` (intervalo **não** avança);
   - Incrementa `g.state.memoryRevision++`.
6. **`novaTentativaSemAjuda(g: Game, def: ContaPalavraDef): ContaPalavraEstado | null`**
   - Permite que, em um retorno posterior (ex.: depois de fechar a lousa e voltar sem colar), o jogador inicie nova tentativa com `assistsRodada = []` se a conta ainda estiver `'aberta'` — mantendo `tentativas` histórico honesto e garantindo que só **1ª tentativa sem ajuda** (ou primeira tentativa limpa da rodada após ajuda prévia? **Decisão rigorosa P-26:** `firstTry` na `Evidence` é `estado.tentativas === 0 && estado.assistsRodada.length === 0`; após erro ou ajuda na mesma sessão, o jogador ainda pode **quitar a lousa** com produção limpa sem ajuda numa nova visita/sessão limpa — mas o teste verifica explicitamente a diferença entre 1ª tentativa limpa `demonstrado === 1` vs tentativa com glosa `demonstrado === 0` e tentativa pós-erro na mesma sessão!).
   - *Esclarecimento cristalino para `t4` sem ambiguidade:*
     - `tentarQuitarConta` avalia `const semAjuda = estado.assistsRodada.length === 0` e `const primeiraTentativa = estado.tentativas === 0`.
     - **Acertou sem ajuda (`semAjuda === true`)**:
       - Se `primeiraTentativa`: `evidence = { challengeId: \`conta:${def.id}\`, lang: def.lang, skill: 'escrita', ok: true, firstTry: true, assists: ['nenhuma'], t: now, modalidade: 'escrita-curta', producaoPropria: true }` → `scoreEvidence` dá **`demonstrado: 1, exposicao: 1, nivel: 'recuperacao-plena'`**.
       - Se não foi a primeira tentativa (errou antes na mesma conta e agora acertou sem ajuda): `firstTry: false` → `scoreEvidence` dá `demonstrado: 0, exposicao: 1` (respeita P-26 ao pé da letra!), **mas a lousa quita** porque o jogador produziu a forma certa sem ajuda e sem travar, e `review(vocab, def.termo, 'recuperou')` só roda se `firstTry && semAjuda` (ou seja, recuperação plena sem pista recente)! Assim nunca existe brecha para "errar/ver reformulação e colar logo em seguida ganhando ponto de recuperação plena"!
     - **Acertou COM ajuda (`semAjuda === false`)**:
       - `evidence` leva `assists: [...estado.assistsRodada]`, `producaoPropria: false` → `scoreEvidence` dá **`demonstrado: 0, exposicao: 1, nivel: 'reconhecimento-assistido'`**.
       - Chama `review(g.state.vocab, def.termo, 'reconheceu-assistido')` (intervalo **não** avança!).
       - **`quitou: false`** — a lousa permanece `'aberta'` (como especificado na fantasia: ajuda mostra e entrega o pão, mas não apaga o risco de giz!).
     - **Par errado plausível (`match` contra `def.paresErrados`)**:
       - `evidence` leva `ok: false, firstTry: primeiraTentativa, assists: ..., producaoPropria: false` → `scoreEvidence` dá **`demonstrado: 0, exposicao: 0.3`**.
       - Chama `review(g.state.vocab, def.termo, 'errou')`.
       - Devolve `{ desfecho: 'erro-plausivel', quitou: false, segue: true, falaDe: par.reformulacaoDe, falaPt: par.reformulacaoPt }`.
       - Grava `par.tag` (se houver) em `npcMemory[npcId]` **sem alterar `affinity`**.
     - **Ponte em português** (entrada em português detectada sem casar em alemão):
       - Registra `assists: ['glosa']`, `ok: false`, `producaoPropria: false` (exposição acolhedora, **não** chama `review(..., 'errou')`, **não** baixa afinidade);
       - Devolve `{ desfecho: 'ponte-pt', quitou: false, segue: true, falaDe: nivelSpec.formaCerta, falaPt: \`Em alemão você pode dizer assim: "${nivelSpec.formaCerta}" (${def.termoPt}).\` }`.
     - **Vazio ou irreconhecível**:
       - Nunca lança exceção; se vazio, devolve `reforma` sem penalizar `vocab.ts`; se texto não reconhecido em língua-alvo, registra `ok: false` em `evidence` e devolve `{ desfecho: 'reforma', quitou: false, segue: true, falaDe: def.falaReformaDe, falaPt: def.falaReformaPt }`.
     - **Quando `quitou === true`**:
       - Marca `status = 'quitada'`, `quitadaEm = now`, `quitadaEmNpcId = npcId`, `transferida = npcId !== def.donoNpcId`;
       - Atualiza `notaMargem` (`"Quitada na Bäckerei Hug: die Tüte"` ou `"Quitada na banca da Frau Yilmaz (transferida): die Tüte"`);
       - Grava tag `fiado:quitado:${def.id}` em `npcMemory[def.donoNpcId]` e, se `transferida`, grava também `fiado:transferido:${def.id}` em `npcMemory[npcId]` — sempre preservando `affinity >= anterior`.
7. **`sairDaContaSemTravar(g: Game, def: ContaPalavraDef): { segue: true }`**
   - Saída explícita sem skill: fecha a interação sem chamar `errou`, sem tocar `affinity`, mantendo a lousa exatamente como estava.
8. **`contaProxima(g: Game, defs: readonly ContaPalavraDef[], raio?: number): { def: ContaPalavraDef; npcId: string; modo: 'dono' | 'transferencia'; label: string } | null`**
   - Usa a posição atual do herói (`g.state.player`) contra `npcPos` (ou posição do NPC em `g.city.npcs`) para oferecer o ponto da lousa perto da `hug` (ou perto da `yilmaz` quando a conta está aberta!) sem nenhum hardcode de coordenada ou nome no motor.

#### Persistência retrocompatível (3 pontos mínimos no motor)

- `src/core/pedagogia.ts`:
  - Adicionar `contas?: ContasPalavraMapa` (opcional) em `SavedState` e `SaveInput`.
  - Em `saveV` e `migrate`: normalizar com `normalizeContasPalavraMap(obj.contas)` e incluir `...(Object.keys(contas).length > 0 ? { contas } : {})`.
  - Saves antigos `v1`, `v2` e `v3` sem o campo `contas` migram sem erro e sem criar dívidas falsas.
- `src/core/game.ts`:
  - Adicionar `contas: ContasPalavraMapa` em `State` (inicializado em `newGame` via `normalizeContasPalavraMap(memory.contas)`).
  - Adicionar `contas?: ContasPalavraMapa` em `Memory`.
- `src/ui/pedagogia-bridge.ts`:
  - Em `captureMemory`, copiar `contas` de `g.state.contas` para `saved.contas` (igual a `orders` e `discoveries`).

---

### 4.2. Dados isolados em `src/content/freiburg-contas.ts`

- **Zona:** `cidade:freiburg` (padrão `src/content/freiburg-*` já listado em `zonas.json`!).
- **Pureza (`validateContentPurity`):** contém **apenas** `import type { ContaPalavraDef } from '../core/conta-palavra.ts'` e o array constante `CONTAS_FREIBURG: readonly ContaPalavraDef[]`. Zero DOM, zero rede, zero áudio inexistente.
- **1 situação completa em Freiburg nos 3 níveis (`A1`, `A2`, `B1`), mesmo `id: 'freiburg-conta-tuete'`:**
  - `lang: 'de'`, `cityId: 'freiburg'`, `modalidade: 'escrita-curta'`, `skill: 'escrita'`.
  - `termo: 'die Tüte'` (já existe em `freiburg.lexicon`: `{ de: 'die Tüte', pt: 'o saquinho', re: 'Tüte' }`).
  - `curriculo: ['de.lex.Tüte', 'de.can.fazer-compras-de-alimentos', 'de.gram.acusativo-basico', 'de.can.fazer-pedido-cortes']` (todos existem em `src/content/curriculo/de.ts`!).
  - `donoNpcId: 'hug'` (`Frau Hug`, `Bäckerei Hug`), `transferenciaNpcIds: ['yilmaz']` (`Frau Yilmaz`, `Banca da feira · Münsterplatz`).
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
  - Não mexe em `freiburg.dialog` nem em `semGlosa` (`freiburg-sem-glosa.test.ts` segue exatamente com 12 nós).
  - Não cria nem referencia `.mp3` ausente.

---

### 4.3. Gancho mínimo e reversível na interface (`src/ui/`)

Para o jogador experimentar o ciclo completo no jogo real **sem poluir o HUD nem quebrar `tema.test.ts` / `seguranca-paineis.test.ts` / layout mobile (`REQ-5`)**:

1. **`index.html`**: adicionar 1 linha `<div id="conta-palavra" class="tela" hidden></div>` logo abaixo de `<div id="descoberta" class="tela" hidden></div>`. (Reversível em 1 linha.)
2. **`src/ui/conta-palavra.ts`** (novo módulo fino):
   - Exporta função pura `renderContaPalavraHtml(opts)` (escapando 100% dos textos dinâmicos com `esc()`, usando `ic('lapis')`, `ic('traduzir')`, `ic('enviar')`, `ic('trocar')`, `ic('fechar')` de `src/ui/icones.ts` — **zero emojis novos**!).
   - Exibe numa única dobra visível em `390×844` e `1280×800`:
     - Cabeçalho compacto: local (`Bäckerei Hug` ou `Banca da Frau Yilmaz`), nível atual (`A1`/`A2`/`B1`), estado da lousa (`Aberta` / `Quitada`).
     - Quadro de lousa (`.conta-lousa`) com o risco de giz do nível + fala curta do morador (`lang` e `dir` via `direcao-texto.ts`).
     - Campo de escrita livre (`<input>` + botão enviar `.alvo-toque` `>= 44px`), sempre acima da dobra.
     - Linha de ações secundárias (`.alvo-toque` `>= 44px`, `flex-wrap: wrap`):
       - **Ver ajuda / glosa** (avisa honestamente: *"Mostra o modelo — conta só como exposição e não apaga a lousa"*);
       - **Tentar na Frau Yilmaz (transferência)** / **Voltar à Frau Hug** (permite testar o pagamento no 2º balcão com 1 toque ou andando até lá na praça!);
       - **Levar a Brezel e deixar para depois** (saída explícita sem skill, nunca tranca!).
     - Faixa de retorno (`role="status"`): mostra a reformulação ou a confirmação de quitação + linha gravada na margem do Wanderbuch + resumo honesto de evidência (`demonstrado` vs `exposição`).
   - Exporta controlador leve `createContaPalavraController(deps)` seguindo exatamente o molde de `src/ui/encomendas.ts` / `src/ui/descobertas.ts`.
3. **`src/ui/hud.ts` e `src/main.ts`** (gancho mínimo e reversível):
   - Em `HudPedagogyHooks`: adicionar `contas?: readonly ContaPalavraDef[]` e `onOpenConta?(match)` (idêntico a `orders`/`onOpenOrder` e `discoveries`/`onOpenDiscovery`).
   - Na praça (`#acao`): quando o jogador chega perto da `hug` (ou `yilmaz` com conta aberta), oferece abrir a lousa sem roubar prioridade de conversas ativas; **e** no menu do Caderno (`src/ui/painel.ts`), mostrar 1 botão discreto *"Lousa de fiado"* (quando em cidade com conta definida, exibindo o estado da margem) + suporte à rota direta `?conta=freiburg-conta-tuete` em `src/main.ts` para o Caio testar em 1 clique no preview!
   - Adicionar `#conta-palavra` à lista de painéis bloqueantes em `src/main.ts` (mesma linha onde estão `#encomenda`, `#descoberta`, `#interior-painel`).
4. **`src/ui/painel.css`**:
   - Adicionar classes com prefixo `.conta-*` usando **exclusivamente variáveis CSS já declaradas em `:root` de `index.html`** (`var(--papel)`, `var(--papel-2)`, `var(--tinta)`, `var(--tinta-2)`, `var(--borda)`, `var(--acento)`, `var(--verde)`, `var(--verde-claro)`, `var(--mostarda)`, `var(--mostarda-claro)`, `var(--ardosia)`, `var(--ardosia-claro)`, `var(--branco)`, `var(--raio-m)`, `var(--raio-g)`, `var(--fs-*)`). **Zero novos códigos `#hex`** (garante `src/ui/tema.test.ts` verde!).
   - Garantir `width: min(520px, calc(100% - 16px)); max-width: 100%; overflow-wrap: anywhere;` e `min-height: 44px; min-width: 44px` em todos os botões/inputs (garante `scrollWidth <= clientWidth` em `390×844` e `1280×800`).

---

### 4.4. Lista exata de testes automatizados que `t4` deve escrever

Arquivo principal: **`src/core/prototipo-pedagogia.test.ts`** (rodando em Vitest sem navegador, cobrindo `REQ-3` e `REQ-4`):

1. **`valida definição de Conta da palavra e rejeita modalidade desonesta`**:
   - `CONTAS_FREIBURG` passa em `validarContaDef`;
   - definição com `skill: 'fala'` ou `modalidade: 'fala-livre'` no teclado é rejeitada;
   - definição sem um dos níveis `A1`/`A2`/`B1` ou sem `curriculo` é rejeitada.
2. **`A1, A2 e B1 compartilham o mesmo id e nunca bloqueiam por nível`**:
   - abrir e jogar `freiburg-conta-tuete` em `A1`, `A2` e `B1` funciona sem trava; o texto da lousa e o suporte variam entre os níveis (`die T___` → `Ich hätte gern ___.` → sem legenda).
3. **`1ª produção limpa sem ajuda quita a lousa e registra evidência honesta em escrita`**:
   - acertar na 1ª tentativa sem ajuda → `desfecho === 'quitada-limpa'`, `quitou === true`, `scoreEvidence(ev).demonstrado === 1`, `ev.skill === 'escrita'`, `ev.modalidade === 'escrita-curta'`, `ev.producaoPropria === true`;
   - `profile.de.escrita.demonstrado >= 1`, `profile.de.fala.demonstrado === 0`, `profile.de.escuta.demonstrado === 0`;
   - `vocab.entries['de:tüte'].recuperacoes >= 1` e `intervaloDias >= 1`.
4. **`usar glosa/ajuda gera apenas exposição e não quita a lousa nem avança vocab.ts`**:
   - chamar `registrarAjudaConta(g, def, 'glosa')` e depois enviar a resposta certa → `desfecho === 'exposicao-assistida'`, `quitou === false`, `estado.status === 'aberta'`;
   - `scoreEvidence(ev).demonstrado === 0`, `scoreEvidence(ev).exposicao === 1`;
   - `vocab.entries['de:tüte'].intervaloDias === 0` (não avançou).
5. **`transferência entre moradores: dívida aberta na Hug pode ser quitada na Yilmaz`**:
   - `abrirContaPalavra` em `hug`, depois `tentarQuitarConta` com `npcId: 'yilmaz'` sem ajuda → `quitou === true`, `transferida === true`, `estado.quitadaEmNpcId === 'yilmaz'`;
   - `npcMemory.hug.tags` inclui `fiado:quitado:freiburg-conta-tuete` e `npcMemory.yilmaz.tags` inclui `fiado:transferido:freiburg-conta-tuete`.
6. **`erro plausível (Käse / Boot / Apfel) vira humor com reformulação, segue sem travar e mantém afinidade`**:
   - enviar `'Käse'` → `desfecho === 'erro-plausivel'`, `quitou === false`, `segue === true`, `falaDe` contém `'Tüte'`, `estado.status === 'aberta'`, `scoreEvidence(ev).demonstrado === 0`;
   - `affinity` do morador não cai;
   - enviar `''` (vazio) ou `'xyz123'` → `desfecho === 'reforma'`, `segue === true`, nunca lança exceção.
7. **`ponte em português acolhe sem punir como erro lexical`**:
   - enviar `'um saquinho por favor'` → `desfecho === 'ponte-pt'`, `segue === true`, `quitou === false`, devolve forma alemã, `vocab.entries['de:tüte'].erros === 0`.
8. **`teto de 1 dívida aberta por idioma e ausência nunca pune`**:
   - segunda conta aberta no mesmo idioma `de` devolve `aberta: false, motivo: 'teto-idioma'`; conta em outro idioma (`fr`) abre normalmente;
   - simular passagem de dias ou viagem sem chamar `tentarQuitarConta` deixa `affinity`, `vocab.entries['de:tüte'].erros` e `intervaloDias` intactos; `sairDaContaSemTravar` devolve `segue: true` sem punição.
9. **`persistência via saveV/migrate preserva contas e aceita saves antigos v1/v2/v3`**:
   - roundtrip `saveV` → `migrate` preserva `contas['freiburg-conta-tuete']` (aberta ou quitada/transferida);
   - `migrate` em save antigo sem campo `contas` devolve estado válido sem erro;
   - `normalizeContaPalavra` com payload corrompido/parcial nunca promove conta inválida a `'quitada'`.
10. **`aderência ao conteúdo real de Freiburg e invariantes do repositório`**:
    - `freiburg.lexicon` contém `die Tüte`;
    - todos os IDs em `def.curriculo` existem em `curriculoDe.itens`;
    - `freiburg.dialog` mantém exatamente 12 nós `semGlosa` (invariante `freiburg-sem-glosa.test.ts` intocado).
11. **`renderização pura da UI escapa XSS, respeita RTL e traz controles acessíveis (sem navegador)`**:
    - `renderContaPalavraHtml` escapa `<img src=x onerror=alert(1)>`, inclui `.alvo-toque`, botão de saída sem skill, opção de ajuda honesta e opção de transferência;
    - com dado sintético `lang: 'arz'`, aplica `dir="rtl"` no texto alvo.

---

## 5. Verificação de segurança contra regressões

- `docs/vault-patch.md`: **não alterado** (0 bytes adicionados).
- `src/core/metas.ts`: **não alterado** (nenhum eixo novo antes do sim do Caio).
- `public/voz/`: **nenhum `.mp3` exigido ou criado**.
- `npm run zonas`: `t3` toca apenas `docs/missoes/**` e `docs/evidencias/**` (zona `livre`). Na `t4`, o núcleo (`src/core/conta-palavra.ts`, `pedagogia.ts`, `game.ts`, `ui/*`) fica em `motor` e os dados (`src/content/freiburg-contas.ts`) em `cidade:freiburg` — isolados e reversíveis.
