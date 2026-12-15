# Roteiro de Aprendizado A1 → A2 → B1 · O Ano do Wanderbuch (Proposta B)

> **Escopo:** arquitetura pedagógico-narrativa multi-semana da jornada **Freiburg (DE) ↔ Estrasburgo (FR)** para o `jogo-idiomas`.
> **Contratos seguidos:** [`docs/constituicao.md`](constituicao.md), [`docs/pedagogia.md`](pedagogia.md), [`docs/contratos/narrativa-estado.md`](contratos/narrativa-estado.md), [`docs/contratos/agenda-recompensas.md`](contratos/agenda-recompensas.md) e skills `jogo-premissa`, `jogo-aprender`, `jogo-semana` e `jogo-curso`.
> **Execução no código:** motor puro em [`src/core/roteiro.ts`](../src/core/roteiro.ts), catálogo validado em [`src/content/data/roteiro-a1-b1.json`](../src/content/data/roteiro-a1-b1.json) e Arco 1 jogável em [`src/content/data/freiburg-roteiro-arco1.json`](../src/content/data/freiburg-roteiro-arco1.json).

---

## 1. Tese criativa e pedagógica: a Espiral dos Três Papéis

A maioria dos roteiros de idiomas fracassa como jogo porque empilha capítulos de livro didático (*"Semana 1: Cumprimentos · Semana 2: Comida · Semana 3: Direções"*). Mesmo com personagens simpáticos, **uma pessoa fluente no idioma não teria vontade de jogar**.

A **Proposta B** inverte o eixo: em vez de avançar por listas temáticas de apostila, o jogador vive um **Ano de Estrada (*Auf der Walz*)** guiado pelo **Wanderbuch** e organizado como **a Espiral dos Três Papéis Sociais** na comunidade da fronteira do Alto Reno:

| Arco | Faixa sugerida | Papel social | Cidade & idioma | O que muda na relação com a praça | Virada central |
|---|---|---|---|---|---|
| **Arco I · Chegada à Praça** | **A1** (Sem. 1–4) | **O Recém-Chegado (*Der Gast*)** | Freiburg (`de`) | Sobrevive, observa, pede, entrega pequenos recados e conquista o primeiro registro no *Wanderbuch*. | **Primeira cena sem ajuda (`semGlosa`)**: produzir o pedido/resposta sem tradução à vista nem opção entregue. |
| **Arco II · Ofício e Vizinhança** | **A2** (Sem. 5–8) | **O Aprendiz e Vizinho (*Der Geselle*)** | Freiburg → Fronteira do Reno (`de`) | Assume turnos reais, constrói o próprio barco em dias sucessivos, media versões conflitantes e ouve o *„Wollen wir uns duzen?“* da Frau Hug. | **Inversão de papel + fronteira**: guia a recém-chegada Ana em alemão (de aprendiz a anfitrião) e leva a carta de Joris através do Reno. |
| **Arco III · Duas Margens** | **B1** (Sem. 9–12) | **O Anfitrião e Mediador (*Le Passeur / Der Vermittler*)** | Estrasburgo (`fr`) ↔ Freiburg (`de`) | Estreia o francês em Estrasburgo (com suporte independente por idioma) enquanto usa alemão B1 e francês crescente para ligar histórias dos dois lados do Reno. | **Mediação bilateral sem rede**: negocia, interpreta nuances culturais e fecha o selo das duas margens (abrindo o horizonte de Kyoto via Haruto). |

### Por que alguém fluente ainda jogaria?
1. **Consequência social real e dilemas sem gabarito único:** dois moradores pedem coisas diferentes (o boato do pão entre Hoffmann, Hug e Meier; o ritmo do café da Selin vs entregas do Nico); o jogador decide a quem dar prioridade, e ambos lembram.
2. **O erro abre cena, nunca tela de erro:** pedir *"ein Boot"* na feira da Hanna ou levar uma sacola de papel para carregar 5 kg de maçãs na oficina do Opa Schreiner gera humor local e reformulação natural na voz do morador.
3. **A língua abre a porta dos fundos:** quem entende o subtexto descobre o arquivo de 1317 do Dr. Lenz, o segredo de Opa Vogt no *Stammtisch*, o truque do *Schieber* do Bächle e o convite de *duzen* da Frau Hug.
4. **Mistério e artesanato que atravessam fronteiras:** o fio da **tradição de medidas e ofícios do Alto Reno** liga a marca de pão de 1317 na catedral de Freiburg, os carpinteiros da *Walz* (Joris, Frau Sommer, Opa Schreiner, Herr Vogt), o livreiro Weber e o livreiro Henri diante da catedral e do relógio astronômico de Estrasburgo — até a chegada de Haruto, carpinteiro de templos de Kyoto.

### Base científica e regras inegociáveis
- **Input compreensível (Krashen, *i+1*) + régua autoral (`npm run lexico`):** A1 ≤ 9, A2 ≤ 15 e B1 ≤ 24 palavras por fala; palavras fora da faixa entram no `lexicon` com glosa e reencontro.
- **Palpite antes da resposta (Potts & Shanks, 2014) e recuperação ativa (Roediger & Karpicke, 2006):** nós `semGlosa: true` convidam o jogador a arriscar com suas próprias palavras (`producoes`) antes de consultar apoio; apenas recuperação na 1ª tentativa sem assistência gera `demonstrado = 1`.
- **Progresso já começado (Nunes & Drèze, 2006):** o *Wanderbuch* nunca começa em branco desanimador; já nasce aberto com a folha de estrada e carimbos iniciais de boas-vindas (como o cartão da padaria da Frau Hug com 2 carimbos dados), enquanto carimbos pedagógicos só fecham com evidência real.
- **Surpresa em vez de prêmio anunciado (Deci, Koestner & Ryan, 1999) + vínculo/autonomia (Ryan, Rigby & Przybylski, 2006):** medalhas chegam de surpresa, moradores notam o retorno e o jogador escolhe livremente a ordem das semanas.
- **Invariantes absolutos verificados em código (`src/core/roteiro.ts` + `scripts/validar-entrega.mjs`):**
  1. **CEFR nunca tranca:** todas as 12 semanas e os 3 arcos têm `bloqueadaPorNivel: false` e são acessíveis em `A1`, `A2` ou `B1` mudando apenas suporte e complexidade.
  2. **RPG ≠ proficiência:** XP, euros, itens e afinidade nunca somam proficiência; evidência de idioma é separada por idioma (`de` ≠ `fr`).
  3. **Recompensa de marco só por evidência:** carimbos pedagógicos do *Wanderbuch* exigem evidência demonstrada real (`setIfDemonstrated` / `demonstrado > 0`), nunca clique assistido.
  4. **Ajuda ≠ domínio · Digitação ≠ fala · Leitura ≠ escuta:** usar glosa, dica ou opção pronta conta só como exposição; digitação (`escrita-curta`) nunca credita `fala`; escuta (`escuta-identificar`) exige `.mp3` real no disco.

---

## 2. Honestidade de áudio e intercalação de modalidades

Hoje existem exatamente **6 arquivos `.mp3` reais** em `public/voz/`, todos de **Freiburg (`de`)**:

| Arquivo `.mp3` real | Morador | Cena no manifesto | Texto gravado | Uso honesto no roteiro |
|---|---|---|---|---|
| `hug-zjgggl.mp3` | Frau Hug | `A1 hug_oi` | *"Hallo! Ich bin Frau Hug. Eine Brezel?"* | Escuta ambiental / saudação de balcão (cena `hug_oi` tem outras falas sem áudio, logo o desafio segue `fala-livre`/`escrita-curta`). |
| `yilmaz-7qsvv6.mp3` | Frau Yilmaz | `aoPassar yilmaz` | *"Frisches Obst, frisches Gemüse! Was darf’s denn sein? Heute gibt es Erdbeeren aus der Pfalz."* | Escuta ambiental verificada na feira (Arco I, Semana 1 e 2). |
| `yilmaz-za7y3t.mp3` | Frau Yilmaz | `aoPassar yilmaz` | *"Schönen Tag noch! Und bis Samstag!"* | Escuta ambiental verificada de despedida na feira (Arco I, Semana 1 e 3). |
| `passant-100m2cr.mp3` | Passante | `aoPassar passant` | *"Ich wohne in einer kleinen Wohnung in der Nähe vom Bahnhof."* | Escuta ambiental verificada de moradia/localização (Arco I, Semana 3). |
| `passant-19j0422.mp3` | Passante | `aoPassar passant` | *"Die Straße ist nass, und der Fluss führt viel mehr Wasser als gestern."* | Escuta ambiental verificada de clima/água (Arco II, Semana 6). |
| `passant-1c78hmr.mp3` | Passante | `aoPassar passant` | *"Das Krankenhaus liegt hinter dem Bahnhof, neben der alten Apotheke."* | Escuta ambiental verificada de referência urbana (Arco II, Semana 5). |

**Regra de intercalação honesta:**
- **Enquanto não houver novos `.mp3` gravados:** nenhum desafio multi-fala declara `escuta-identificar`. Alternamos canais entre cenas vizinhas usando **modalidades 100% honestas**: `leitura-placa` → `escolha-dialogo` → `cloze` → `escrita-curta` → `fala-livre` (com Web Speech opcional ou conversa local/servidor sem nunca confundir texto digitado com fala) + escuta ambiental ancorada somente nos 6 `.mp3` acima.
- **Escuta futura (`planejadasEscuta`):** cada semana declara explicitamente quais cenas de escuta ativa estão com status `aguardando-gravacao`, para que a gravação por lotes de áudio destrave desafios `escuta-identificar` sem retrabalho de arquitetura.

---

## 3. Como Freiburg (DE) e Estrasburgo (FR) dialogam na fronteira do Reno

A passagem do Reno não é um "reset" de progresso nem uma parede de nível:
- **Viagem grátis e motivada por pista (#595):** o trem liga Freiburg a Estrasburgo a qualquer momento sem nível nem moeda, mas ganha peso narrativo na Semana 8 quando **Joris** entrega a carta para **Henri** e **Herr Weber** pede a entrega do livro alsaciano.
- **Dois perfis independentes no mesmo *Wanderbuch*:** ao cruzar a ponte do Reno, o jogador pode estar no suporte **B1 em alemão** e começar com suporte **A1 em francês** (Madame Roux, Henri, Théo, Mathis, Bastien). O motor (`src/core/roteiro.ts`) calcula o nível sugerido **por idioma**, nunca misturando pontos de `de` e `fr`.
- **Ponte bilíngue de conteúdo:** personagens de fronteira (**Joris** aos sábados em Estrasburgo, **Bastien** falando da fronteira do Reno, **Herr Weber** e **Henri** trocando gravuras e livros, **Frau Hug** e **Madame Roux** nas padarias de cada margem) fazem o jogador alternar entre **B1 em alemão** (explicar de onde veio, narrar o que descobriu em Freiburg, negociar) e **A1→A2→B1 em francês** (pedir, localizar, opinar sobre música e teatro, mediar pedidos entre as duas cidades).

---

## 4. Mapa completo A1 → A2 → B1 (3 Arcos · 12 Semanas)

### Arco I — A1 · O Recém-Chegado (*Der Gast* · Semanas 1 a 4 · Freiburg `de`)

#### Semana 1 (Arco 1 Jogável!) — **A Ronda da Manhã (*Die Morgenrunde*)**
- **Papel & Marco do Wanderbuch:** Chegada ativa à praça · Carimbo **`wanderbuch-eintrag-markt`** (*Erster Markteintrag · Münsterplatz*, só por evidência na virada sem glosa).
- **Moradores & Cenários:** Quadro do Kaufhaus (`arco1-tafel`), **Hanna** (feira), **Opa Schreiner** (oficina atrás do Münster), **Klara** (Historisches Kaufhaus), **Frau Hug** (padaria) e **Lena** (Bächle).
- **Vocabulário-alvo:** `das Wanderbuch`, `der Markt`, `der Apfel`, `der Honig`, `die Tüte`, `das Holz`, `die Kiste`, `messen`, `frisch`, `richtig`, `der Stempel`.
- **Blocos prontos:** *"Eine große Kiste aus Holz, bitte."* · *"Wie viel kostet das?"* · *"Ich brauche keine Tüte."* · *"Heute ohne Hilfe!"*
- **Currículo (`de`):** `de.can.ler-avisos-e-placas-locais`, `de.can.fazer-compras-de-alimentos`, `de.can.pedir-informacao-e-ajuda`, `de.can.dar-e-entender-instrucoes`, `de.gram.artigo-indefinido-e-negacao`, `de.gram.acusativo-basico`.
- **Intercalação de modalidades:** `leitura-placa` (Quadro `arco1_tafel`) → `escolha-dialogo` + produção (Hanna) → `cloze` de oficina (Opa Schreiner) → `escrita-curta` / `fala-livre` sem glosa (Klara `arco1_virada_ohne`). Escuta ambiental real: `yilmaz-7qsvv6.mp3`, `yilmaz-za7y3t.mp3`, `hug-zjgggl.mp3`. *Planejada (aguardando gravação):* recado falado da Hanna.
- **Ritual & Retomada (`rev:`):** Ritual da manhã com a Hanna (`arco1-ritual-manha`) + palavras da banca (`rev:apfel`, `rev:tüte`, `rev:holz`) reaparecendo na boca do Opa Schreiner como especificação de madeira e na Klara como conferência de registro.
- **Adaptação A1 / A2 / B1:** A1 usa frase curta (≤ 9 palavras) e glosa visível antes da virada; A2 pede justificativa simples (*"für die Äpfel und den Honig"*) e glosa só ao tocar; B1 introduz objeção de peso/material e escolha cortês sem glosa desde a entrada.
- **Momento de virada:** **`arco1_virada_ohne`** (`semGlosa: true`): diante do Kaufhaus, Klara pede que o jogador nomeie sem ajuda o objeto de madeira que o Opa preparou para a feira; só a produção própria sem assistência grava `arco1:virada-demonstrada` e libera o carimbo.

#### Semana 2 — **A Medida de 1317 (*Das Brotmaß am Münster*)**
- **Papel & Marco do Wanderbuch:** Ouvinte curioso dos boatos da feira · Carimbo **`wanderbuch-stempel-hug`** e **`wanderbuch-stempel-lenz`**.
- **Moradores & Cenários:** **Herr Hoffmann** (banca de Brezeln), **Dr. Lenz** (contraforte noroeste do Münster / Stadtarchiv), **Frau Hug** (padaria), **Herr Meier** (banca de queijos), **Frau Yilmaz** (frutas).
- **Vocabulário-alvo:** `die Brezel`, `das Maß`, `messen`, `das Archiv`, `der Doktor`, `der Bäcker`, `der Käse`, `nebenan`, `beschuldigen`, `sich entschuldigen`.
- **Blocos prontos:** *"Stimmt das Maß?"* · *"Ich habe eine Frage zum Brot."* · *"Tut mir leid, ich habe mich geirrt."*
- **Currículo (`de`):** `de.can.perguntar-sobre-coisas`, `de.can.pagar-e-pedir-a-conta`, `de.can.contar-ate-vinte`, `de.can.falar-de-cultura-e-historia`, `de.gram.perguntas-w`, `de.gram.verbo-posicao-2`.
- **Modalidades:** `leitura-identificar` (marcas de pão e arquivo) → `escolha-dialogo` (confrontar versões entre Hoffmann e Meier) → `escrita-curta` (contar o resultado à Frau Hug) → `fala-livre` (desmentido gentil com Herr Meier). Escuta ambiental real: `hug-zjgggl.mp3`, `yilmaz-7qsvv6.mp3`. *Planejada:* fala do Dr. Lenz no contraforte.
- **Ritual & Retomada (`rev:`):** Feira matinal (`yilmaz_dia`, `meier_dia`, `hoffmann_dia`, seg–sáb 7h–14h); `rev:brezel`, `rev:maß`, `rev:doktor`, `rev:richtig` voltam na boca da Hug e do Hoffmann mudando de boato para confirmação.
- **Adaptação A1 / A2 / B1:** A1 compara *klein/groß/richtig*; A2 explica causa com *weil*/*denn*; B1 argumenta contra acusação apressada (*beschuldigen* / *sich entschuldigen*).
- **Momento de virada:** **`lenz_ohne` / `hoffmann_ohne`** (`semGlosa: true`): confirmar sem tradução quem mediu o pão e o que a pedra do Münster mostra.

#### Semana 3 — **O Bächle, o Crocodilo e os Mosaicos (*Spuren am Wasser*)**
- **Papel & Marco do Wanderbuch:** Explorador das ruas e placas · Foto/registro **`foto-krokodil`** e notas de cidade.
- **Moradores & Cenários:** **Jonas** (Fischbrunnen), **Passante** (Rathaus/canal), **Lena** (Bächle), **Klara** (Kaufhaus), spots de placa (`krokodil-schild`, mosaicos do calçamento).
- **Vocabulário-alvo:** `das Boot`, `links`, `geradeaus`, `das Schild`, `das Krokodil`, `füttern`, `der Stein`, `der Schlüssel`, `die Traube`, `nass`.
- **Blocos prontos:** *"Wo ist der Kanal?"* · *"Immer geradeaus und dann links."* · *"Bitte nicht füttern!"*
- **Currículo (`de`):** `de.can.nomear-lugares-na-cidade`, `de.can.perguntar-e-dar-caminho`, `de.can.nomear-cores`, `de.can.ler-avisos-e-placas-locais`, `de.gram.imperativo-sie`, `de.gram.adjetivo-com-sein`.
- **Modalidades:** `leitura-placa` (placa real do crocodilo no canal e mosaicos) → `leitura-identificar` (pistas de direção) → `escrita-curta` (descrever ao Passante o que viu). Escuta ambiental real: `passant-100m2cr.mp3`, `yilmaz-za7y3t.mp3`. *Planejada:* aviso do Jonas na beira do Bächle.
- **Ritual & Retomada (`rev:`):** Volta diária com o Passante (`passant_dia`); `rev:boot`, `rev:links`, `rev:schild`, `rev:krokodil`, `rev:traube` voltam trocando de lenda infantil para orientação urbana e compras de uva na Yilmaz.
- **Adaptação A1 / A2 / B1:** A1 usa esquerda/direita/cor; A2 usa pontos de referência compostos (*hinter*, *neben*); B1 relata a lenda e orienta turistas com desvios.
- **Momento de virada:** **`passant_ohne` / `yilmaz_ohne`** (`semGlosa: true`): orientar sem seta nem glosa até um marco real da praça.

#### Semana 4 — **Quinta à Noite na Weinstube (*Der erste Stammtisch*)**
- **Papel & Marco do Wanderbuch:** Convidado da mesa dos habituais · Carimbo **`wanderbuch-stempel-vogt`**.
- **Moradores & Cenários:** **Martina Seidel** (Weinstube am Bächle), **Herr Vogt** (avô da Lena), **Herr Meier** (habitual da quinta), **Joris** (carpinteiro).
- **Vocabulário-alvo:** `die Weinstube`, `der Stammtisch`, `der Saft`, `Prost!`, `das Rätsel`, `der Kamm`, `der Zahn`, `beißen`, `der Schreiner`, `die Uhr`.
- **Blocos prontos:** *"Ist hier noch frei?"* · *"Einen Apfelsaft, bitte."* · *"Am Donnerstag um acht."* · *"Prost!"*
- **Currículo (`de`):** `de.can.dizer-dias-da-semana`, `de.can.entender-e-dizer-horas`, `de.can.pedir-comida-e-bebida`, `de.can.combinar-encontro-simples`, `de.gram.tempo-am-um-von-bis`, `de.gram.moegen-e-moechten`.
- **Modalidades:** `escolha-dialogo` (etiqueta da mesa) → `cloze` (dias/horários) → `fala-livre` / `escrita-curta` (pedir bebida e responder à adivinha de Martina). *Planejada:* brinde e adivinha falada da Martina.
- **Ritual & Retomada (`rev:`):** Ritual semanal `stammtisch-semanal` (`dia:qui` + `periodo:noite`, com rodízio de 4 semanas via `semana:0..3` — faltar nunca pune, volta na quinta seguinte!); `rev:stammtisch`, `rev:rätsel`, `rev:käse` voltam de manhã com Herr Meier.
- **Adaptação A1 / A2 / B1:** A1 combina dia e bebida; A2 conta o que fez na semana; B1 decifra adivinhas com jogo de palavras (*Kamm/Zähne/beißen*).
- **Momento de virada:** **`seidel_ohne`** (`semGlosa: true`): nomear o encontro semanal e sustentar a troca na Weinstube sem ajuda — fechando o Arco I (A1) e habilitando a prova de elo Bronze/Prata na Frau Hug (`hug_prova`).

---

### Arco II — A2 · O Aprendiz e Vizinho (*Der Geselle* · Semanas 5 a 8 · Freiburg → Reno `de`)

#### Semana 5 — **O Turno da Praça (*Kaffee, Fahrrad und Alltag*)**
- **Papel & Marco do Wanderbuch:** Ajudante de confiança no trabalho cotidiano · Registro de ofício e **bicicleta de entregas**.
- **Moradores & Cenários:** **Selin** (café ao norte do Münster), **Nico** (entregador de bicicleta), **Lukas** (comércio), **Frau Sommer** (oficina).
- **Vocabulário-alvo:** `das Café`, `der Tee`, `der Kuchen`, `die Milch`, `arbeiten`, `das Fahrrad`, `die Kette`, `liefern`, `das Werkzeug`, `reparieren`.
- **Blocos prontos:** *"Einen Kaffee ohne Milch, bitte."* · *"Können Sie das Fahrrad reparieren?"* · *"Ich helfe heute im Café."*
- **Currículo (`de`):** `de.can.falar-do-dia-de-trabalho`, `de.can.falar-de-transporte`, `de.can.pedir-favor-e-resolver-mal-entendido`, `de.gram.preposicao-ohne-acusativo`, `de.gram.dativo-com-mit-e-lugar`, `de.gram.verbos-modais-basicos`.
- **Modalidades:** `cloze` (preposições *ohne/mit* com Lukas e Selin) → `leitura-identificar` (pedido de cliente no café) → `escrita-curta` (repassar pedido sem erro). Escuta ambiental real: `passant-1c78hmr.mp3`. *Planejada:* pedidos rápidos no balcão da Selin.
- **Ritual & Retomada (`rev:`):** Turno diário da Selin (`selin_dia`, `!periodo:noite`) e rota do Nico (`nico_dia`); `rev:café`, `rev:milch`, `rev:fahrrad`, `rev:liefern` voltam em Hoffmann e Sommer.
- **Adaptação A1 / A2 / B1:** A1 anota 1 item simples; A2 combina bebida + restrição (*ohne Milch*) + direção; B1 lida com troca de pedido e imprevisto na bicicleta quebrada.
- **Momento de virada:** **`selin_ohne` / `nico_ohne`** (`semGlosa: true`): anotar o pedido de um cliente ou explicar o conserto da corrente sem apoio.

#### Semana 6 — **A Madeira e a Corrida (*Ein eigenes Schiffle*)**
- **Papel & Marco do Wanderbuch:** Aprendiz de oficina construindo seu próprio objeto · Item **`mein-schiffle`** + Carimbo **`wanderbuch-stempel-sommer`**.
- **Moradores & Cenários:** **Frau Sommer** (oficina a leste do Münster), **Mia** (Bächle), **Joris** (carpinteiro), **Herr Vogt** (caixa de madeira).
- **Vocabulário-alvo:** `die Werkstatt`, `der Zimmermann`, `das Holz`, `sägen`, `malen`, `bauen`, `das Segel`, `das Rennen`, `gewinnen`, `Vorsicht!`.
- **Blocos prontos:** *"Zuerst messen, dann sägen."* · *"Welche Farbe passt zum Segel?"* · *"Am Samstag sehen wir uns beim Rennen!"*
- **Currículo (`de`):** `de.can.falar-de-oficina-e-conserto`, `de.can.falar-de-hobbys`, `de.can.falar-de-esporte-e-competicoes`, `de.can.propor-atividades-e-reagir`, `de.gram.perfekt-regulares-e-ieren`, `de.gram.imperativo-du-ihr-sie`.
- **Modalidades:** `leitura-identificar` (etapas do projeto multi-dia `outroDia: true` na oficina) → `escrita-curta` (escolher medidas/cor e combinar com Mia) → `fala-livre` (negociar a caixa do Nico com Herr Vogt). Escuta ambiental real: `passant-19j0422.mp3`. *Planejada:* instruções passo a passo da Frau Sommer.
- **Ritual & Retomada (`rev:`):** Conserto da tarde (`sommer_auftrag`, `periodo:tarde`) + corrida de sábado (`dia:sab`); `rev:holz`, `rev:sägen`, `rev:rennen`, `rev:gewinnen` reaparecem no palpite do Herr Meier sobre o SC Freiburg!
- **Adaptação A1 / A2 / B1:** A1 segue verbo imperativo simples; A2 descreve a sequência no *Perfekt* (*gemessen, gesägt, gemalt*); B1 compara técnicas de carpintaria com Joris e Haruto.
- **Momento de virada:** **`sommer_ohne`** (`semGlosa: true`): explicar à mestra qual ferramenta/passo falta para finalizar o próprio barco sem glosa.

#### Semana 7 — **Freguês de Casa e o Convite do „Du“ (*Stammkunde & Duzen*)**
- **Papel & Marco do Wanderbuch:** Membro reconhecido do bairro · Cartão completo **`stempelkarte-hug`** e virada cultural do *duzen* (`hug:du`).
- **Moradores & Cenários:** **Frau Hug** (padaria), **Herr Meier** (feira), **Dr. Lenz** (domingo no Stadtarchiv), **Opa Schreiner**.
- **Vocabulário-alvo:** `duzen`, `der Nusszopf`, `die Laugenstange`, `der Beutel`, `süß`, `die Oma`, `die Enkelin`, `schneien`, `der Trick`, `die Kurve`.
- **Blocos prontos:** *"Wollen wir uns duzen?"* · *"Wie immer, bitte."* · *"Ich habe meinen eigenen Beutel dabei."*
- **Currículo (`de`):** `de.can.tratar-por-du-ou-sie`, `de.can.falar-da-rotina-diaria`, `de.can.falar-da-familia`, `de.can.falar-de-festas-e-tradicoes`, `de.gram.oracao-com-weil`, `de.gram.oracao-com-wenn`.
- **Modalidades:** `escolha-dialogo` (escolha de registro *Sie* vs *Du*) → `escrita-curta` (responder ao convite da Frau Hug) → `fala-livre` (conversa de domingo com Dr. Lenz sobre o Schlossberg). Escuta ambiental real: `hug-zjgggl.mp3`. *Planejada:* cena emocional do convite de *duzen* com voz da Frau Hug.
- **Ritual & Retomada (`rev:`):** Cartão de 10 carimbos da padaria (`stempelkarte`, que já começa com 2 carimbos presentes — Nunes & Drèze 2006!); `rev:duzen`, `rev:nusszopf`, `rev:beutel` passam a ser notados por Herr Meier na feira (`hug:du`).
- **Adaptação A1 / A2 / B1:** A1 reconhece a troca *Sie → du*; A2 justifica hábitos do bairro com *weil*; B1 discute etiqueta social alemã (quem propõe o *duzen*).
- **Momento de virada:** **O convite do *duzen* (`hug_du`) + prova de elo Prata/Ouro (`hug_prova`):** transição real de registro linguístico — os moradores da praça percebem e comentam que Frau Hug agora trata você por *du*!

#### Semana 8 — **De Turista a Anfitrião & A Carta do Reno (*Gastgeber & Abschied*)**
- **Papel & Marco do Wanderbuch:** Anfitrião de Freiburg pronto para cruzar a fronteira · Cartão **`karte-ana`** + Carta **`brief-joris`** + **`carta-weber`**.
- **Moradores & Cenários:** **Ana** (estudante brasileira recém-chegada), **Joris** (despedida rumo a Estrasburgo), **Herr Weber** (livraria/ponte para Estrasburgo), **Haruto** (carpinteiro de Kyoto, gancho futuro).
- **Vocabulário-alvo:** `der Brief`, `der Zug`, `das Elsass`, `die Buchhandlung`, `die Geschichte`, `die Wahrheit`, `der Tempel`, `der Nagel`, `langsamer`, `noch einmal`.
- **Blocos prontos:** *"Willkommen in Freiburg! Ich zeige dir den Weg."* · *"Wer ins Bächle tritt, heiratet hier."* · *"Ich nehme den Zug nach Straßburg."*
- **Currículo (`de`):** `de.can.falar-de-paises-e-linguas`, `de.can.falar-de-viagem-e-destinos`, `de.can.dar-e-entender-rotas-detalhadas`, `de.can.apresentar-um-tema-curto`, `de.gram.oracao-com-dass`, `de.gram.pronome-man`.
- **Modalidades:** `fala-livre` / `escrita-curta` (explicar a cidade e a lenda do Bächle para a Ana — inversão total do papel da Semana 1!) → `leitura-identificar` (carta do Joris e encomenda do Weber para Henri). *Planejada:* despedida falada do Joris na estação.
- **Ritual & Retomada (`rev:`):** Palavras da Semana 1 (`Bäckerei`, `Boot`, `Bächle`, `links`, `Wanderbuch`) voltam **na SUA boca como anfitrião** guiando a Ana!
- **Adaptação A1 / A2 / B1:** A1 dá direção simples à Ana; A2 conta a lenda completa com *wenn* e *man*; B1 explica o motivo da viagem a Estrasburgo e acolhe as dúvidas de Haruto falando claro.
- **Momento de virada:** **Inversão de Papel (`ana_c2`, `temporada:anfitriao`) + Passagem da Fronteira:** você deixou de ser o recém-chegado e agora apresenta Freiburg a outra recém-chegada — e embarca no trem grátis para Estrasburgo levando a carta do Joris.

---

### Arco III — B1 · O Mediador das Duas Margens (*Le Passeur / Der Vermittler* · Semanas 9 a 12 · Estrasburgo `fr` ↔ Freiburg `de`)

> **Nota pedagógica de fronteira:** em Estrasburgo, o suporte adaptativo do **francês (`fr`)** acompanha suas evidências reais em `fr` (começando gentil em A1 se você ainda não praticou francês), enquanto os encontros em **alemão (`de`)** com Joris e a ponte de retorno a Freiburg exercitam **B1**. Os dois idiomas convivem no mesmo *Wanderbuch* sem jamais trancar um ao outro.

#### Semana 9 — **Do Outro Lado do Reno (*La lettre sur l’Ill*)**
- **Papel & Marco do Wanderbuch:** Mensageiro entre duas cidades · Carimbos **`wanderbuch-tampon-roux`** e **`wanderbuch-dedicace-henri`**.
- **Moradores & Cenários:** **Madame Roux** (Boulangerie Roux), **Henri** (Bouquiniste junto à catedral), **Camille** (estação), **Joris** (aos sábados no telhado em frente à catedral).
- **Vocabulário-alvo:** `bonjour`, `le croissant`, `le pain`, `le four`, `la lettre`, `le livre`, `le bouquiniste`, `le tampon`, `le cahier`, `le pont`.
- **Blocos prontos:** *"Bonjour, un croissant, s’il vous plaît."* · *"J’ai une lettre de Joris, de Fribourg."* · *"C’est combien ?"*
- **Currículo (`fr` + ponte `de`):** `fr.can.cumprimentar`, `fr.can.pedir-comida`, `fr.can.preco`, `fr.can.levar-mensagem`, `fr.can.classificar-livro`, `fr.gram.etre`, `fr.gram.venir-de`.
- **Modalidades:** `leitura-identificar` (carta de Joris e classificação de livro com Henri) → `escrita-curta` / `fala-livre` (estreia na banca da Madame Roux) → `escolha-dialogo` (marcar encontro de sábado com Joris). *Planejada:* boas-vindas em francês da Madame Roux e do Henri (hoje 0 `.mp3` em `fr`).
- **Ritual & Retomada (`rev:`):** Fornada diária da Madame Roux e banca do Henri (`henri_dia`); `rev:lettre`, `rev:livre`, `rev:tampon`, `rev:pain` voltam em contextos cruzados entre boulangerie e bouquiniste.
- **Adaptação A1 / A2 / B1:** A1 faz pedido simples e entrega a carta; A2 explica quem é Joris e de onde veio (*de l’autre côté du Rhin*); B1 compara o ofício dos padeiros e carpinteiros de Freiburg e Estrasburgo.
- **Momento de virada:** **`roux_sans_aide` / `henri_sans_aide`** (`semGlosa: true`): primeira interação autônoma no novo idioma sem tradução à vista.

#### Semana 10 — **A Melodia do Ill e o Relógio (*Musique et Cathédrale*)**
- **Papel & Marco do Wanderbuch:** Cúmplice artístico da praça · Dedicatória **`dedicatoria-ill`** e partitura **`partition-ponts`**.
- **Moradores & Cenários:** **Théo** (acordeonista no Quai de l’Ill), **Bastien** (relógio astronômico da catedral), **Colette** (frutas da Alsácia), **Marguerite** (projecionista aposentada).
- **Vocabulário-alvo:** `la musique`, `la valse`, `le pont`, `l’horloge`, `la cathédrale`, `l’apôtre`, `le tram`, `le soleil`, `la pluie`, `le cadeau`.
- **Blocos prontos:** *"J’adore cette mélodie, encore une fois !"* · *"À quelle heure sonne l’horloge ?"* · *"Je préfère la valse."*
- **Currículo (`fr`):** `fr.can.musica`, `fr.can.dedicar`, `fr.can.anunciar-bis`, `fr.can.horas`, `fr.can.localizar`, `fr.can.preferencias`, `fr.can.cinema-artes`.
- **Modalidades:** `leitura-placa` (`horloge-plaque` e `estojo-ill`) → `escolha-dialogo` (escolher estilo musical que persiste na memória do Théo!) → `fala-livre` / `escrita-curta` (pedir bis e dedicatória). *Planejada:* falas cantadas/comentadas do Théo (lembrando que os motivos musicais existem, mas a fala vocal aguarda `.mp3`).
- **Ritual & Retomada (`rev:`):** Volta ao Quai de l’Ill (`theo_bis`, `bastien_dia`); `rev:horloge`, `rev:pont`, `rev:mot`, `rev:cadeau` voltam na boca da Madame Roux e da Colette.
- **Adaptação A1 / A2 / B1:** A1 escolhe valsa/alegre e pergunta a hora; A2 justifica gosto musical e combina o bis; B1 comenta arte, cinema e memória urbana com Marguerite.
- **Momento de virada:** **`theo_sans_aide`** (`semGlosa: true`) + **Bis com dedicatória personalizada**: o que você pediu dias antes muda a música tocada hoje!

#### Semana 11 — **Mesa, Conselho e Contradição (*Nuances à la Winstub*)**
- **Papel & Marco do Wanderbuch:** Interlocutor capaz de negociar, aconselhar e resolver mal-entendidos · Gravura **`gravure-cathedrale`** e receita/bilhete da Winstub.
- **Moradores & Cenários:** **Mathis** (Winstub), **Lucie** (refeição e família), **Odile** (farmácia da cruz verde), **Étienne** (estudante de Colmar) + retorno cruzado ao **Stammtisch** em Freiburg (B1 `de`).
- **Vocabulário-alvo:** `la tarte flambée`, `le jus de pomme`, `le dîner`, `la table`, `le métier`, `l’outil`, `le prix`, `la route`, `le client`, `le kougelhopf`.
- **Blocos prontos:** *"Qu’est-ce que vous conseillez aujourd’hui ?"* · *"Il faut boire beaucoup d’eau."* · *"Je ne suis pas tout à fait d’accord, parce que…"*
- **Currículo (`fr` + B1 `de`):** `fr.can.escolher-prato`, `fr.can.opiniao`, `fr.can.justificar-opiniao`, `fr.can.saude`, `fr.can.orientacao-medica`, `fr.gram.imperativo`, `fr.gram.comparacao`, `de.can.deduzir-sentido-e-explicar`, `de.gram.deshalb-e-trotzdem`.
- **Modalidades:** `cloze` (imperativo/comparação em conselhos e menu) → `escrita-curta` (justificar opinião sem ajuda) → `fala-livre` (mediação de preferências na mesa). *Planejada:* conselhos falados da Odile e diálogo de mesa do Mathis.
- **Ritual & Retomada (`rev:`):** Refeição na Lucie (`lucie_dia`) e conversa na Winstub; `rev:tarte flambée`, `rev:prix`, `rev:métier`, `rev:route` reaparecem em novos papéis (cliente → conselheiro).
- **Adaptação A1 / A2 / B1:** A1 escolhe prato e entende conselho direto; A2 compara pratos e relata passado simples (*imparfait*); B1 sustenta opinião divergente com educação (*trotzdem*, *cependant*, *parce que*).
- **Momento de virada:** **`lucie_sans_aide`** (`semGlosa: true`) + resolução de um mal-entendido de encomenda/receita sem tradução.

#### Semana 12 — **O Selo das Duas Margens (*Le Passeur du Rhin*)**
- **Papel & Marco do Wanderbuch:** Mediador bilíngue e embaixador da estrada · **Selo das Duas Margens** (prova de elo em Henri + fechamento do ciclo Freiburg↔Estrasburgo + cartão **`karte-haruto`** apontando Kyoto).
- **Moradores & Cenários:** **Henri** (prova e gravura), **Joris** (ponte entre Freiburg, Estrasburgo e Colmar), **Bastien** (fronteira), **Herr Weber** e **Frau Hug** (retorno triunfal a Freiburg), **Haruto** (próxima temporada: Kyoto).
- **Vocabulário-alvo:** consolidação ativa do núcleo A1–B1 em `de` e A1–A2 em `fr` (`Wanderbuch`, `Stempel`, `Brücke/pont`, `Brief/lettre`, `Werkstatt/métier`, `Geschichte/histoire`, `Grenze/frontière`).
- **Blocos prontos:** *"J’ai appris ce métier à Fribourg et je continue à Strasbourg."* · *"Ich erzähle dir, wie es auf der anderen Seite des Rheins ist."*
- **Currículo (`fr` + `de`):** `fr.can.viagem`, `fr.can.contar-passado`, `fr.can.falar-do-trabalho`, `fr.gram.imparfait`, `de.can.falar-de-planos-profissionais`, `de.can.relatar-passado-e-justificar`, `de.gram.oracao-relativa-nom-akk`.
- **Modalidades:** `leitura-identificar` (comparar registros do Wanderbuch) → `escrita-curta` (narrar a viagem em 2–3 frases próprias) → `fala-livre` (prova de elo com Henri em Estrasburgo e conversa B1 de despedida/ponte em Freiburg). *Planejada:* cerimônia falada do selo das duas margens.
- **Ritual & Retomada (`rev:`):** Reencontro aberto nas duas cidades (`henri_prova` + `hug_prova` + `haruto_c3`), fechando um arco e abrindo imediatamente a curiosidade por **Kyoto** (sem fim morto!).
- **Adaptação A1 / A2 / B1:** A1 resume de onde veio e o que levou; A2 liga dois fatos passados; B1 narra a jornada comparando costumes das duas margens e recomendando a próxima cidade.
- **Momento de virada:** **Prova de Mediação Bilateral (`henri_prova` + retorno a Freiburg)**: o jogador fecha o ciclo de aprendiz → anfitrião → mediador e recebe a indicação para a próxima temporada da estrada.

---

## 5. Detalhamento do Arco 1 Jogável (Semana 1 · Freiburg: *Die Morgenrunde*)

Implementado integralmente como pacote JSON validado em [`src/content/data/freiburg-roteiro-arco1.json`](../src/content/data/freiburg-roteiro-arco1.json), mesclado via `loadStoryletPack` em [`src/content/freiburg.ts`](../src/content/freiburg.ts), com fio no Caderno em [`src/content/freiburg-fios.ts`](../src/content/freiburg-fios.ts) (`arco1-morgenrunde`) e item autobiográfico em [`src/content/freiburg-itens.ts`](../src/content/freiburg-itens.ts) (`wanderbuch-eintrag-markt`).

### Resposta às 3 perguntas da `jogo-premissa`
1. **O que entra no Wanderbuch?** O registro carimbado **`wanderbuch-eintrag-markt`** (*Erster Markteintrag · Münsterplatz*), concedido **exclusivamente** quando o jogador demonstra a resposta sem ajuda na cena `semGlosa: true` (`arco1_virada_ohne`).
2. **Que mestre ou vizinho aproxima, e o que ele lembra?** **Hanna** (lembra que você levou o recado da caixa e oferece desconto de cliente amigo), **Opa Schreiner** (lembra que você soube especificar a madeira certa na oficina) e **Klara** (registra a primeira entrada autônoma no caderno diante do Historisches Kaufhaus).
3. **O que o herói leva para a próxima etapa/cidade?** A credibilidade de quem resolve pedidos reais na praça (desconto e afinidade persistentes na memória dos NPCs), o 1º carimbo de evidência no *Wanderbuch* e a menção ao livreiro **Weber** e à rota de Estrasburgo no ritual de retorno.

### Especificidade cultural verificável
- **Münstermarkt de Freiburg** (segunda a sábado, 7h30–13h30, em torno da Münsterplatz, com bancas de frutas/mel da Floresta Negra — *Waldhonig* — e o **Historisches Kaufhaus** vermelho de 1532 na borda sul da praça). Fonte histórica pública: Stadt Freiburg im Breisgau / Freiburg Münstermarkt.
- **Tradição da *Walz* e *Wanderbuch*:** caderno de registros e carimbos de mestres e cidades que comprova a passagem e o ofício do viajante.

### Tabela Situação × Motivo de retorno × Consequência (skill `jogo-semana`)

| Situação (nó) | Tamanho | Relógio | Motivo de retorno | Fala que muda a ação | Erro que rende cena | Flag lida por outro morador |
|---|---|---|---|---|---|---|
| `arco1_tafel` (Quadro do Kaufhaus) | Pequena (1 min) | Qualquer hora | Fio aberto no Caderno (`arco1-morgenrunde`) | Ler o aviso e aceitar a ronda (*"Ich mache die Runde!"*) | Perguntar quanto custa pagar o carimbo → aviso lembra: *"Kein Geld! Nur drei Worte auf dem Platz."* | `arco1:aberto` (lida pela **Hanna**) |
| `arco1_hanna` (Banca da Hanna) | Média (3 min) | Qualquer hora (feira destacada) | Compromisso com o Opa Schreiner + `rev:` (`apfel`, `tüte`, `holz`) | Confirmar o recado da caixa de madeira (*"Eine große Kiste aus Holz, bitte."*) | Pedir *"ein Boot"* → Hanna ri lembrando o Bächle da Lena e reformula com *Kiste aus Holz* | `arco1:hanna-ok`, `pista:arco1-kiste` (lidas pelo **Opa Schreiner**) |
| `arco1_opa` (Oficina do Opa Schreiner) | Média (3–4 min) | Qualquer hora | Revisão que virou pedido de oficina (`rev:holz`, `rev:tüte`, `rev:apfel`) + lacuna (`cloze`) | Completar material/objeto (*"Eine Kiste aus Holz!"*) | Responder *"Eine Tüte aus Papier"* → Opa brinca que maçãs e mel rasgam o papel e reformula o termo *Holz* | `arco1:opa-ok` (lida pela **Klara**) |
| `arco1_klara_entrada` → **`arco1_virada_ohne`** (`semGlosa: true`) → `arco1_klara_selo` | Média (4 min) | Qualquer hora | **Momento de virada** sem ajuda; se usar apoio, volta depois sem travar | Produzir sem ajuda *"Eine Kiste aus Holz."* / *"Aus Holz."* na 1ª tentativa → grava `arco1:virada-demonstrada` via `setIfDemonstrated` | Dizer *"Aus Brot"* → Klara ri lembrando a padaria da Frau Hug e reformula sem punir | `arco1:virada-demonstrada`, `arco1:virada-ok` (lidas pela **Hanna** no ritual e pelo **motor do Roteiro**!) |
| `arco1_ritual_hanna` (Ritual da Manhã) | Pequena (1 min) | Repetível | Vínculo (Hanna lembra a caixa pronta e dá desconto) + `rev:` + gancho para **Weber / Estrasburgo** | Responder ao cumprimento usando a palavra que voltou | Trocar fruta/material → Hanna corrige com carinho e continua o diálogo | `arco1:ritual-feito` + `priceDelta: -10` + pista para `weber` |

---

## 6. Decisões criativas para o Caio (prontas para `01-pendentes.md`)

Cada decisão abaixo já possui uma proposta funcional implementada (para nunca travar a entrega), mas pede a palavra final de produto/gosto do Caio jogando:

### D-01 · Cadência de avanço das semanas (relógio real vs marcos jogáveis)
- **Opções:**
  - *(A)* Semanas livres por marcos de evidência (o jogador avança no próprio ritmo; o relógio real só tempera eventos como feira e quinta de Stammtisch).
  - *(B)* Semanas presas ao calendário real (1 semana real por arco, com pausa forçada entre capítulos).
- **Impacto no jogador:** *(B)* cria FOMO e frustra quem tem um fim de semana livre para jogar; *(A)* combina binge saudável com rituais que recompensam voltar em dias diferentes.
- **Recomendação fundamentada:** **Opção (A)** — implementada no motor (`src/core/roteiro.ts`). Mantém a agenda viva sem punir ausência (Princípio #6) e sem trancar o ritmo.

### D-02 · Limiar de sugestão adaptativa de suporte (`A1 → A2 → B1`)
- **Opções:**
  - *(A)* Sugerir A2 após ≥ 6 pontos demonstrados sem ajuda no idioma (cobrindo ≥ 2 habilidades distintas) e B1 após ≥ 16 pontos (cobrindo ≥ 3 habilidades), sempre com troca manual livre.
  - *(B)* Subir a sugestão automaticamente só por número de cenas concluídas.
- **Impacto no jogador:** *(B)* empurra quem clicou com glosa para textos difíceis demais; *(A)* garante que a sugestão reflita autonomia real (`demonstrado > 0`), sem jamais bloquear.
- **Recomendação fundamentada:** **Opção (A)** — implementada em `recomendarSuporteRoteiro`, alinhada ao contrato *ajuda ≠ domínio* (P-26).

### D-03 · Carimbos do *Wanderbuch*: só por evidência ou também por conclusão assistida?
- **Opções:**
  - *(A)* Carimbo de marco pedagógico só fecha com evidência demonstrada sem ajuda (`setIfDemonstrated`); conclusão assistida fecha a história sem travar e mostra no caderno *"concluída com apoio — tente sem ajuda para o carimbo"*.
  - *(B)* Entregar o carimbo mesmo com apoio e diferenciar só por cor (prata/ouro).
- **Impacto no jogador:** *(A)* preserva o valor genuíno do carimbo e convida à rejogabilidade voluntária; *(B)* dilui a fronteira entre exposição e domínio.
- **Recomendação fundamentada:** **Opção (A)** — implementada no Arco 1 (`arco1_virada_ohne` → `arco1_klara_selo`) e validada no motor (`exigeEvidencia: true`).

### D-04 · Independência de nível na fronteira Freiburg (DE) → Estrasburgo (FR)
- **Opções:**
  - *(A)* Suporte independente por idioma: o jogador pode jogar B1 em alemão e A1 em francês na mesma partida, e o cartão do Percurso sugere o nível do idioma da cidade atual.
  - *(B)* Nível único global herdado de Freiburg para Estrasburgo.
- **Impacto no jogador:** *(B)* derruba o jogador que chegou a B1 em alemão direto num B1 de francês que ainda não conhece; *(A)* torna a fronteira acolhedora e realista.
- **Recomendação fundamentada:** **Opção (A)** — implementada em `recomendarSuporteRoteiro(roteiro, progresso, { lang })`.

### D-05 · Prioridade do 1º lote pago de gravação de áudio (`.mp3` ElevenLabs)
- **Opções:**
  - *(A)* Gravar primeiro os **momentos de virada e rituais do Arco 1** (~18 clipes: Hanna, Opa Schreiner, Klara e Frau Hug) para destravar `escuta-identificar` já na Semana 1.
  - *(B)* Gravar primeiro toda a chegada de Estrasburgo (`fr`) para ter pelo menos 6 clipes reais em francês.
- **Impacto no jogador:** *(A)* fecha uma experiência completa de 4 habilidades já na 1ª semana; *(B)* remove o silêncio total na estreia do francês.
- **Recomendação fundamentada:** **Opção (A) em micro-lote (12 clipes do Arco 1 DE) + 6 clipes ambientais de Estrasburgo (Madame Roux, Henri, Théo)** — baixo custo de caracteres e máximo impacto sensorial nas duas cidades.

### D-06 · Visibilidade da repetição espaçada (`rev:`) no Percurso
- **Opções:**
  - *(A)* Mostrar no cartão da semana atual um aviso discreto (*"Palavras que voltam na praça: die Kiste, das Holz"*) sem revelar a frase exata do morador.
  - *(B)* Deixar 100% invisível para preservar o efeito surpresa do reencontro.
- **Impacto no jogador:** *(A)* dá clareza ao aprendiz que abre o Caderno querendo saber o que revisar; *(B)* parece mais orgânico na rua.
- **Recomendação fundamentada:** **Opção (A)** no Caderno (sob demanda) mantendo 100% orgânico na rua (zero popup de flashcard durante o diálogo).

### D-07 · Peso emocional do *„Duzen“* da Frau Hug (Semana 7)
- **Opções:**
  - *(A)* Exigir vínculo narrativo + ao menos 1 virada sem ajuda anterior para o convite do *duzen*, fazendo outros moradores (Herr Meier) comentarem o fato.
  - *(B)* Liberar o *duzen* desde a Semana 1.
- **Impacto no jogador:** *(A)* cria uma das memórias culturais mais marcantes do jogo (um adulto fluente em alemão sorri ao reconhecer a etiqueta real do *Sie → Du*).
- **Recomendação fundamentada:** **Opção (A)** — mantém o marco na Semana 7, conectado a `temporada:anfitriao` e aos ecos já existentes em `freiburg-voltam.ts`.

### D-08 · Visão padrão da aba *Percurso do idioma* em Meu progresso
- **Opções:**
  - *(A)* Abrir o **Roteiro do Wanderbuch** no topo (cartão da semana atual + suporte sugerido + 3 arcos recolhíveis) e manter as **Lições do currículo** logo abaixo em seção recolhível (sempre acessível e livre).
  - *(B)* Manter a lista seca de 25 lições no topo e colocar o roteiro numa sub-aba escondida.
- **Impacto no jogador:** *(A)* faz a primeira tela em `390×844` e `1280×800` respirar aventura, mostrar imediatamente o próximo passo na cidade e reduzir a rolagem total; *(B)* esconde o coração pedagógico do jogo.
- **Recomendação fundamentada:** **Opção (A)** — implementada em `src/ui/trilha.ts` e `src/ui/progresso.ts`, com medição antes/depois no Chromium.

---

## 7. Bloco pronto para espelho no vault

### Para `specs/roteiro-aprendizado.md` (< 1 KB)
```markdown
# Spec — Roteiro de Aprendizado A1→B1 (Wanderbuch)
Jornada de 3 arcos / 12 semanas entre Freiburg (DE) e Estrasburgo (FR) pela Espiral dos Três Papéis (Recém-chegado A1 → Aprendiz/Vizinho A2 → Mediador das Duas Margens B1).
Contratos: `docs/roteiro-aprendizado.md`, `src/core/roteiro.ts`, `src/content/data/roteiro-a1-b1.json`, `src/content/data/freiburg-roteiro-arco1.json`.
Regras: CEFR nunca tranca; carimbos do Wanderbuch só por evidência (`setIfDemonstrated`); escuta exige `.mp3` real em `public/voz/`; digitação ≠ fala; suporte adaptativo independente por idioma (`de`/`fr`).
Aceite: `roteiro.test.ts` · `trilha.test.ts` · `npm run validar` · `npm run lexico` · `npm run curriculo -- --checar`.
```

### Linhas prontas para `01-pendentes.md`
```markdown
- #1072 (Roteiro D-01/D-02): validar semanas livres por marcos (sem trava de calendário) e limiares de suporte sugerido A2 (≥6 pts/2 skills) e B1 (≥16 pts/3 skills).
- #1072 (Roteiro D-03/D-04): confirmar carimbos pedagógicos do Wanderbuch só por evidência (`setIfDemonstrated`) e suporte independente DE/FR na fronteira do Reno.
- #1072 (Roteiro D-05): aprovar micro-lote de áudio ElevenLabs (12 clipes Arco 1 DE + 6 ambientais FR) antes de ativar `escuta-identificar`.
- #1072 (Roteiro D-06..D-08): jogar o Arco 1 (*Die Morgenrunde*) em Freiburg e avaliar ritmo, humor dos erros, virada `semGlosa` da Klara e a nova aba Percurso.
```
