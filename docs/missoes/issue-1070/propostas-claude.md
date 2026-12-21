# Propostas — ofício, Wanderbuch, mal-entendido e inversão

Parte **t1** da missão #1070 (issue #1076). Zona `livre`. São propostas para o crivo. Nada aqui vira issue, código de produção nem decisão fechada.

O nome do arquivo é o do contrato desta parte (`propostas-claude.md`). O eixo é o pedido criativo desta parte: ofício dos moradores, cartões, carimbos e cartas do Wanderbuch, humor com consequência de mal-entendido linguístico, e inversão de papéis. Rotina da cidade, revisão disfarçada de calendário e imersão ambiental ficam para a outra leva de propostas, para as duas não repetirem a mesma ideia.

## Nota de leitura

`gh` não está neste container (`command not found`). O vault não respondeu. Não foram lidos `ideias.md`, `roteiro/inicio.md`, `00-decisoes.md` nem `01-pendentes.md` na origem.

Fallback local usado de fato: `.claude/skills/jogo-ideias/SKILL.md`, `.claude/skills/jogo-premissa/SKILL.md`, `.claude/skills/jogo-aprender/SKILL.md`, `docs/pedagogia.md`, `docs/contratos/narrativa-estado.md`, `docs/vault-patch.md` (espelho parcial das decisões e pendências), `docs/inventario/jogo-antigo.json` e o motor/conteúdo citados abaixo.

As receitas da coluna `ideias.md` são **nomes propostos**. Quando o vault responder, o crivo cruza com a linha que já existir e soma nela, em vez de abrir outra. Nenhuma receita foi dada como já presente no banco.

## O que já existe e estas propostas não reapresentam

Motor atual, deixado quieto salvo composição explícita:

| Peça | Onde | Estas propostas não são isto |
|---|---|---|
| Flag `rev:<palavra>`, no máximo 2 por dia | `src/core/rev.ts` | Não é revisão que reabre fala pronta. Nenhuma dívida abaixo consome a fila de `vocab.ts`. |
| 12 cenas `semGlosa` com lacuna e `producoes` | `src/core/freiburg-sem-glosa.test.ts` e irmãs | Não é mais uma compra com lacuna. O molde de evidência (lacuna, 1ª tentativa, ajuda = exposição) é que se reusa. |
| Encomenda entre cidades (A1 desenho, A2 legenda, B1 sem desenho) | `src/core/encomendas.ts` | A carta desta leva é uma frase do jogador que escolhe o objeto. Não são as duas opções fixas nem o SVG. |
| Descoberta espacial por pista | `src/core/descobertas.ts` | O bilhete na porta não é achar um lugar: as duas leituras já são tardes jogáveis. |
| Elos e intervalo `[1, 3, 7, 14]` | `src/core/elos.ts` | O carimbo pela metade pode **usar** esse intervalo para não voltar todo dia. Não cria outro relógio nem outro placar. |
| `avaliar`, `negociar`, `investigar`, `fabricar` | `src/core/profissoes.ts` | Nenhuma ação nova de profissão. Quem não tem o ofício faz a cena igual. Ofício aqui é o do morador. |
| Memória (`affinity`, `tags`, `priceDelta`, `clues`) e relógio (`dia:sab`, `periodo:tarde`) | `src/core/storylets.ts` | É o lugar onde a consequência mora. A regra nova, quando existe, é pura e sem `if` de pessoa. |

Conteúdo que já joga e só serve de chão, não de ideia:

- O item `wanderbuch` e os carimbos-lembrança (`wanderbuch-stempel-sommer`, `hug`, `vogt`, `lenz`, `henri`, `wanderbuch-dedicace-henri`) em `src/content/rpg.ts`. São souvenires de fala pronta. As propostas põem **uma frase do jogador** dentro do caderno.
- A medalha `stempelkarte` / `hug:karte-voll` (cartão da padaria que já nasce com dois carimbos). Não é a mecânica 2.
- A piada do Haruto, Käse contra Schreiner, em `src/content/freiburg-haruto.ts`. É tom. A mecânica 1 faz o objeto **andar** até a loja do nome dito.
- Inspect do Wanderbuch no quarto (`src/content/interiores.ts`). A página 1 já existe. As propostas acrescentam uma linha, não uma tela nova.

Legado em `docs/inventario/jogo-antigo.json` (só o inventário; o fonte do `idiomas` não está aqui):

| Arquivo citado no inventário | Por que não marquei `portar (legado)` |
|---|---|
| `malentendido.ts` | Missão a migrar. O inventário não descreve a regra. As mecânicas 1, 4 e 5 são contratos de dados (frase → consequência), não aquele pacote. Antes de virar issue, ler o texto lá para não repetir fala pronta. |
| `familia-cartas.ts` | Pacote de história. A mecânica 5 é a frase que o jogador escreve. Não é portar o pacote. |
| `historia-1845-oficio.ts` | História de ofício. Não é dívida de frase nem balcão. |
| `loot-stempel.ts`, `stempel.test.ts` | Loot de carimbo. A mecânica 2 é a linha em branco que muda o corte. |
| `oficina.ts`, `oficinaCasos.ts`, `bancada.ts`, `bancadaCasos.ts` | Casos de bancada. A mecânica 1 roteia pelo nome; não reabre a oficina antiga. |
| `encomenda.ts` | Já portada em `src/core/encomendas.ts`. |
| `vizinhoConvite.ts`, `emprego.ts` | Convite e emprego. A tarde no balcão é uma hora, sem trabalho obrigatório. |
| `gravando.ts` | Não se propõe gravar a voz do jogador nem medir pronúncia. |
| FSRS, flashcard, `revisao/1` | Fora deste eixo. Ajuda continua exposição (P-26). |

Estado de todas as oito: **`nova`**, com a ressalva da tabela. Nenhuma bate em decisão travada do espelho em `docs/vault-patch.md` (CEFR não tranca, viagem não se cobra, prêmio só por evidência, zero API em runtime, sem `if` de personagem no motor). Não há `conflito` a registrar.

## Contrato comum (vale para as oito)

- Três níveis, os mesmos ids de nó. A1/A2/B1 mudam suporte e tamanho da frase (até 9 / 15 / 24 palavras; no máximo 4 / 5 / 6 palavras-alvo estreantes na cena). Rascunhos abaixo **não** passaram por `npm run lexico`.
- Sempre há saída sem habilidade (`ok && !info && !skill`) e toda escolha `ok: false` traz `reply` com a forma certa na boca do morador. Errar abre a cena torta. Não existe tela de erro, vida, energia nem bloqueio por CEFR.
- Faltar não baixa afinidade, não fecha loja e não estraga o dia seguinte. O fio fica aberto como convite.
- Modalidade honesta, no estado de hoje do jogo: o que o jogador digita é `escrita`. `fala` não se credita (digitação não é fala; não há nota de pronúncia). `escuta` só com `.mp3` já gravado e sem o texto entregando a resposta. Se o texto está na tela, a cena é `leitura` e a escuta conta 0. Glosa, repetir, devagar, seta, chip tocado ou bilhete aberto na hora = exposição (P-26). Clique no objeto não é evidência.
- Quem credita é `src/core/pedagogia.ts`. Estas regras não criam placar paralelo nem chamam rede.
- Uma pessoa fluente ainda joga porque o que muda é o prato, a ferramenta, o carimbo ou quem lembra — não um acerto abstrato.
- Pouco texto: uma linha. O resto é objeto, margem, carimbo ou o gesto de guardar o papel.
- Portabilidade: a regra lê ids (`npcId`, `lugarId`, `itemId`, `tag`). Freiburg, Strasbourg, Kyoto, Xi'an, Dublin e Cairo são linhas de dado. Árabe usa a `direcao: rtl` que o pacote de Cairo já declara. Mandarim e japonês casam frase pelo caminho que o jogo já usa (`sayFree` / `matchChoice`, com `Intl.Segmenter` no zh). Nenhum `if (npc === 'hug')`.
- Faíscas da `jogo-premissa` usadas de propósito (o eixo da issue já fixava ofício, caderno, mal-entendido e inversão; não houve sorteio solto): 1 inverter o papel, 2 costume que só existe aqui, 3 o erro vira cena, 4 surpresa em vez de anúncio, 6 alguém nota a volta, 8 dois moradores querem coisas diferentes, 10 a interpretação muda o rumo.

Peça de motor, no máximo uma, compartilhada pelas mecânicas 1, 2, 5 e 7. As outras quatro cabem em storylet + `sayFree` + flag.

```ts
// esboço — não está no código
type ResultadoFrase = {
  via: 'certo' | 'par' | 'reforma' // fora das variantes: reformula e a cena segue
  consequenciaId: string
  credito: 'demonstrado' | 'exposicao' | 'nenhum' // ajuda => exposicao; reformular => nenhum
}
```

`consequenciaDaFrase(producao, contrato, ajuda)` é pura, sem DOM, sem rede, sem nome de morador. O contrato traz `producoesCertas`, `paresErrados` (produção plausível → id da consequência) e a fala de reformulação. Produção vazia ou irreconhecível não lança exceção: devolve `reforma`.

## 1. Ferramenta com o nome errado

### Fantasia

A plaina da bancada está com a etiqueta em branco. Você pergunta o nome, e mais tarde um vizinho pede "aquela coisa". O nome que você produz é o que vai escrito no barbante. Se você diz Käse, o vizinho atravessa a praça e entrega a plaina no queijo do Meier. O Meier segura a ferramenta como quem recebeu um queijo muito duro. Os dois lembram. A plaina volta com a palavra certa na margem do Wanderbuch. Da próxima vez o barbante fica no bolso: você diz o nome sem olhar.

### Por que só este jogo

A palavra escolhe a porta. O ofício continua (a plaina volta, o trabalho segue), e o erro é uma travessia engraçada, não um aviso. Uma pessoa que já fala alemão ainda quer ver onde a ferramenta foi parar e o que o Meier vai dizer dela amanhã.

Não parece cartão: não há frente e verso, nem "tente de novo" num painel. Há um objeto na mão e uma loja do outro lado da praça. A piada Käse/Schreiner do Haruto fica sendo vocabulário reencontrado; aqui quem anda é a ferramenta.

### Premissa

1. No Wanderbuch entra o esboço da ferramenta com o nome que você escreveu e, se errou, a correção do dono na margem.
2. Aproxima o dono da ferramenta e o vizinho que a recebeu; um lembra `nome-certo` ou `nome-trocado`, o outro lembra que a coisa chegou.
3. O herói leva a ferramenta com procedência ("plaina da Sommer, uma tarde no queijo do Meier") e a frase da margem, que o mestre da cidade seguinte pede ao ver o cabo na mochila.

### Laço pedagógico

- **Modalidade.** Nomear no balcão, digitando, é `escrita`. Ouvir o dono dizer o nome na primeira vez só é `escuta` se houver mp3 e a etiqueta continuar em branco, sem legenda. Ler a margem ou a etiqueta é `leitura`. Copiar a etiqueta é ajuda. Nada disso conta como `fala`.
- **Input.** A1, o dono diz uma frase curta já quase conhecida e estreia no máximo uma palavra (`der Hobel`): "Das ist ein Hobel." (4). A2 reusa Käse, de outra boca e com outra intenção (recusar, não vender): "Das ist kein Käse. Das ist ein Hobel." (8). B1 cabe numa frase de quem devolve: "Der Hobel, den du Käse genannt hast, liegt hier." (9). Suporte: A1 glosa no toque; A2 glosa escondida; B1 só se o jogador pedir. Pedir glosa zera o demonstrado daquela tentativa.
- **Evidência.** 1 em `escrita` se a primeira produção casa com as variantes certas, sem glosa, sem chip e sem a etiqueta à vista. 0 se houve ajuda, se a pessoa só entregou o objeto, ou se disse o par errado. O par errado ainda é input compreensível (a correção sai na boca dos dois moradores). Não avança `rev:` nem o intervalo de `vocab.ts`: se a palavra também está na fila única, só o serviço único é que conta recuperação.
- **Erro e falta.** Par plausível: a ferramenta vai à outra loja, os dois reformulam, a etiqueta ganha a margem, o ofício segue no mesmo dia. Fora das variantes: o vizinho pede de novo com a ferramenta na mão ("Ein Hobel?", já a forma certa) e a cena não fecha no vazio. Não nomear: a ferramenta fica na bancada; afinidade intacta; dá para conversar de outra coisa. Os dois caminhos encerram.

### Portabilidade

Dado `ferramentaEmprestada`: `{ id, donoNpcId, lugarId, itemId, certas[], pares[{ producoes, npcDestinoId, tag }], reforma }`. O motor só lê esses campos.

| Cidade | Instância (rascunho) |
|---|---|
| Freiburg | Sommer (`hobel`) → se a produção é Käse, destino Meier. Reusa `bergkaese`. |
| Strasbourg | Joris, no sábado, nomeia `un rabot`; par plausível manda a Henri como se fosse `un livre`. |
| Kyoto | Haruto nomeia `かんな`; se você diz `おちゃ`, a Tanaka recebe a plaina junto do chá. |
| Xi'an | Yang Ayi (皮影) nomeia a faca do teatro; par com algo da loja do Lao Ma, a confirmar com falante antes de entrar no léxico. Não reusar o fio da pimenta. |
| Dublin | Aoife e a lanterna; par plausível leva o objeto à banca de pão da Niamh se você diz `loaf`. |
| Cairo | Amira e a lanterna (`fanus`, fio já existente — a instância nova é o nome emprestado, não um segundo fio). Par plausível: a lanterna chega na ahwa do Sayyid. |

### Auto-crivo

| # | Critério | | Justificativa |
|---|---|---|---|
| 1 | O idioma muda a ação | Sim | O nome escrito escolhe o `npcDestinoId`; errar entrega na outra loja e reformula. |
| 2 | Fluente ainda jogaria | Sim | A travessia e a lembrança dos dois valem mesmo sem dúvida lexical. |
| 3 | Situação entre várias, sem if de pessoa | Sim | Um storylet opcional; a regra é o contrato, não a Sommer. |
| 4 | Prova honesta | Sim | Digitar o nome é escrita; etiqueta aberta ou glosa é exposição; escuta só com mp3 sem texto. |
| 5 | Zero API paga | Sim | Mp3 único, se houver; o resto é dado local. |
| 6 | Faltar não pune | Sim | A ferramenta fica na bancada; afinidade não cai; a conversa segue. |
| 7 | Pouco texto | Sim | Uma linha na etiqueta; o resto é o objeto atravessando a praça. |
| 8 | Reusa o que existe | Sim | `sayFree`, tags, procedência, item `bergkaese`; falta só `consequenciaDaFrase` se não couber em flag. |
| 9 | Motivo de voltar | Sim | A margem cobra o nome com o barbante no bolso; o destino lembra `nome-trocado`. |

Custo: `dado` + `motor` pequeno (a função pura, se a flag não bastar) + `arte` nenhuma na fatia (barbanate é texto no objeto que já existe) + `pago=0`.

Legado: **`nova`**. Adjacente a `oficina.ts` / `bancada.ts` e à fala do Haruto; não é esse código. Não é `fabricar` nem encomenda.

### Linha para `ideias.md`

`| Ferramenta com o nome errado | ferramenta-com-nome | ofício / balcão (dado: dono + destino) | escrita (nomear); escuta só com mp3 e etiqueta em branco | custo: dado + motor pequeno + arte 0 + pago 0 | sayFree, tags, procedência | nova |`

### Fatia de 1 dia

Um contrato Freiburg (Hobel / Käse / reforma) e `consequenciaDaFrase` com teste `src/core/oficio-frase.test.ts`: A1, A2 e B1 com os mesmos ids; produção certa sem ajuda credita `escrita` e nenhuma outra habilidade; glosa credita exposição; Käse gera destino Meier, tag `nome-trocado` e não lança; string vazia devolve `reforma` e o nó segue; ausência do jogador não mexe em `affinity`. Um nó com saída sem skill. Sem UI nova: o painel de produção que já existe. Sem mp3 nesta fatia — a primeira nomeação fica declarada como leitura da boca do mestre com texto, e o teste afirma que `escuta` permanece 0.

## 2. Carimbo pela metade

### Fantasia

A Sommer molha o carimbo só de um lado. No Wanderbuch fica um retângulo roxo com um risco em branco: o nome da peça que você ainda deve à serra. Você sai com o meio-carimbo. No outro dia — não no dia seguinte obrigatório; no intervalo que o elo já usa — ela para a lâmina no ar e aponta o risco. A palavra que você escreve é o corte. Se a palavra é outra, ela corta assim mesmo: torto, lixável, usável, e ri enquanto diz o nome certo. A peça fica com essa história. O carimbo só fecha quando você escreve a linha com o caderno dobrado.

### Por que só este jogo

O Wanderbuch de quem faz a Walz é o livro em que o mestre escreve o que o aprendiz sabe fazer com a mão. Aqui a linha em branco é uma dívida de ofício, e a madeira obedece à palavra. Quem já fala a língua ainda quer o carimbo inteiro e a peça torta de lembrança.

Não parece cartão de revisão: o meio-carimbo não pergunta "lembra?". Ele espera a palavra para a serra andar. O cartão cheio da padaria (`stempelkarte`) continua sendo outra coisa — fidelidade de balcão, sem linha linguística.

### Premissa

1. No Wanderbuch entra o carimbo meio-impresso; quando a linha se paga, entra a palavra e uma dedicatória de uma só palavra do mestre.
2. Aproxima o mestre do ofício; ele lembra `divida:aberta` ou `divida:paga` e o nome da peça.
3. O herói leva a peça com procedência ("cortada com a palavra errada" ou "cortada na linha certa") e o carimbo; na cidade seguinte o colega pede para ler a linha, não para ver o selo.

### Laço pedagógico

- **Modalidade.** Completar a linha é `escrita`. O pedido do mestre com texto na tela é `leitura`. Só vira `escuta` com mp3 e o risco ainda em branco, sem legenda. Não é `fala`.
- **Input.** A1 reusa peça já ouvida na oficina: "Das ist ein Brett." (4). A2 soma o reencontro `Nagel`, de outra intenção (negar o prego, não apresentar o templo): "Ein Brett ohne Nagel." (4). B1: "Das Brett, das ich gestern gesägt habe." (7). Uma estreia no máximo no A1 (`Brett`, se o léxico ainda não tiver). O intervalo de volta é o de `ELO_INTERVALOS` (`1, 3, 7, 14`), para a serra não virar lição diária. Isso não soma elo sozinho.
- **Evidência.** 1 em `escrita` na primeira produção certa, caderno dobrado, sem glosa e sem chip. Caderno aberto, glosa ou chip = exposição, a peça mesmo assim sai pronta. Fechar o carimbo por toque = 0. A palavra nova do mestre, dita enquanto ele lixa, é input, não ponto.
- **Erro e falta.** Palavra errada plausível: o corte torto acontece, a procedência registra, ele reformula lixando, a dívida continua aberta para o próximo intervalo. Fora das variantes: ele repete a forma curta e oferece de novo, sem travar a oficina. Não voltar: a dívida não expira em castigo; a afinidade fica; quando você aparece, o risco continua em branco e ele guarda o lugar na bancada.

### Portabilidade

Dado `dividaOficio`: `{ id, mestreNpcId, lugarId, certas por nível, parErrado, itemPecaId, procedenciaErrada, intervalo: 'elo' }`. O relógio é o que `elos.ts` já exporta. Sem segundo SRS.

| Cidade | Instância (rascunho) |
|---|---|
| Freiburg | Sommer, a linha é `Brett`. |
| Strasbourg | Joris no telhado de sábado, a linha é `une latte`. |
| Kyoto | Haruto, a linha é a caixa sem prego (`はこ`, palavra a confirmar na régua). |
| Xi'an | Yang Ayi, a linha é uma peça do 皮影 que ela já nomeia na cena dela. |
| Dublin | Séamus, a linha é `the spine` do livro na bancada da livraria. |
| Cairo | Amira, a linha é uma parte da lanterna que o fio `fanus` já pôs na rua — a dívida aponta para essa fala, não duplica o fio. |

### Auto-crivo

| # | Critério | | Justificativa |
|---|---|---|---|
| 1 | O idioma muda a ação | Sim | A palavra decide o corte e a procedência da peça; errar reformula no lixamento. |
| 2 | Fluente ainda jogaria | Sim | Quer o carimbo inteiro e a peça com história. |
| 3 | Situação entre várias, sem if de pessoa | Sim | Storylet opcional no intervalo; o mestre é um id. |
| 4 | Prova honesta | Sim | Linha digitada é escrita; caderno aberto é ajuda; elo não sobe por toque. |
| 5 | Zero API paga | Sim | Frases autoradas no dado. |
| 6 | Faltar não pune | Sim | A dívida espera; a afinidade não cai; a oficina abre igual. |
| 7 | Pouco texto | Sim | Um risco no carimbo; a peça mostra o resto. |
| 8 | Reusa o que existe | Sim | Item-lembrança, procedência, `ELO_INTERVALOS`, `sayFree`; a função pura só se a flag não guardar a linha. |
| 9 | Motivo de voltar | Sim | O meio-carimbo e a serra parada são o fio; a volta respeita o intervalo. |

Custo: `dado` + `motor` pequeno (guardar a linha e a procedência; o intervalo já existe) + `arte` 0 (o carimbo é o item que já existe, com uma linha) + `pago=0`.

Legado: **`nova`**. Não portar `loot-stempel` nem a `stempelkarte`. Não é `rev:`.

### Linha para `ideias.md`

`| Carimbo pela metade | carimbo-pela-metade | mestre de ofício / bancada | escrita (a linha); leitura se o texto estiver na tela | custo: dado + motor pequeno + arte 0 + pago 0 | procedência, ELO_INTERVALOS, sayFree | nova |`

### Fatia de 1 dia

Estado `{ aberta, paga, procedencia }` num teste ao lado de `consequenciaDaFrase`: pagar certo sem ajuda marca `escrita` e `divida:paga`; par errado grava procedência torta e deixa `aberta`; ajuda não credita; chamar no mesmo dia-calendário não reabre a serra (usa `diasEntre`); não chamar ninguém não altera `affinity`. Nó da Sommer com os três níveis e uma saída "deixa a serra para outro dia" sem skill. Sem desenho novo de carimbo.

## 3. Tarde no balcão

### Fantasia

A Hug diz "bin gleich zurück" e sai até o Bächle. Você fica do lado de cá do balcão. Entram dois vizinhos, cada um com um pedido, e os dois não cabem na mesma frase. Você atende com a frase que ontem só ouvia. Quem você não atende espera e lembra. Se a frase pede a coisa errada, a pessoa leva assim mesmo, agradece e conta à Hug. Ela volta rindo e te chama pelo ofício trocado uma vez — e o pão, mesmo o trocado, já foi embrulhado. No caderno, a lápis: "uma hora no balcão". O carimbo dela só encosta se pelo menos um atendimento saiu sem ajuda.

### Por que só este jogo

Você aprendeu o ofício como freguês. A cidade, por uma tarde, te põe no lugar de quem vende. A inversão é o ofício inteiro, não um diálogo em que você "explica a palavra". Quem é fluente ainda escolhe quem atender primeiro, porque os dois lembram.

Não parece exercício de balcão de livro didático: não há fila infinita nem meta de acertos. São duas pessoas, uma hora, e a Hug volta de qualquer jeito.

### Premissa

1. No Wanderbuch entra a nota a lápis "estive no balcão"; o carimbo do mestre só se houve produção sem ajuda.
2. Aproxima o mestre (`balcao:certo` ou `balcao:trocou`) e cada freguês (o que levou, ou `esperou`).
3. O herói leva a frase de atendimento pronta para a próxima cidade e a anedota que o mestre já terá contado ao colega.

### Laço pedagógico

- **Modalidade.** A frase que você digita para embrulhar é `escrita`. O pedido do freguês com texto é `leitura`. Pedido só em mp3, sem o texto na tela, é `escuta`, e a resposta digitada continua `escrita` — os dois créditos não se misturam. Não é `fala`.
- **Input.** A1, bloco que a Hug já usa, agora na sua boca: "Gern, ein Brot." (3). A2, um freguês pede o que o outro não quer: "Ein Brot ohne Kümmel." (4). B1, você confirma o pedido dele com as palavras dele: "Sie möchten ein Brot ohne Kümmel, richtig?" (7). Reuso de `Brot` em outra intenção (oferecer, não pedir). Estreia no máximo uma palavra no A2 (`Kümmel`, se ainda não estiver no léxico; se estiver, zero estreia).
- **Evidência.** 1 em `escrita` se a produção casa com o pedido **daquele** freguês, na primeira tentativa, sem glosa e sem chip. Tocar o pão na prateleira entrega o pão (o mundo não trava) e credita 0. Atender os dois com a mesma frase: o segundo recebe o que a frase diz, tag `balcao:trocou`, crédito 0 nesse segundo. Glosa = exposição.
- **Erro e falta.** Frase do outro freguês: ele leva, agradece, a Hug reformula ao voltar ("Ohne Kümmel, nicht mit"), o embrulho não se desfaz. Fora das variantes: o freguês repete o próprio pedido devagar (ajuda, logo exposição se você acertar depois) e você pode chamar a Hug. Saída sem skill, sempre visível: "chamar a Hug de volta". Não assumir o balcão: a tarde dela segue, afinidade igual, a nota a lápis simplesmente não existe.

### Portabilidade

Dado `turnoBalcao`: `{ id, mestreNpcId, lugarId, quando (flag de relógio opcional), fregueses[{ npcId, pedido por nível, certas[], item, itemSeFraseDoOutro }] }`. Dois fregueses já bastam. A flag de relógio é as que `storylets` já entendem (`periodo:tarde`, `dia:sab`); se a flag não estiver de pé, o turno simplesmente não aparece — não é castigo, é a pessoa estar no balcão.

| Cidade | Instância (rascunho) |
|---|---|
| Freiburg | Hug, dois vizinhos, pão com e sem cominho. |
| Strasbourg | Roux, sábado, `un pain` / `un croissant`. O Joris pode ser um dos fregueses, como id no dado. |
| Kyoto | Tanaka, `おちゃ` e outro pedido que a cena dela já tenha. |
| Xi'an | Lao Ma, duas tigelas; não reescrever o fio `lazi`, só apontar se o pedido for o que o fio já ensinou. |
| Dublin | Niamh, `a loaf` / `a scone`. |
| Cairo | Sayyid, dois chás (com açúcar e sem); ou a Hoda no kushari, uma tarde. |

### Auto-crivo

| # | Critério | | Justificativa |
|---|---|---|---|
| 1 | O idioma muda a ação | Sim | A frase escolhe o embrulho; a frase do outro freguês embrulha o outro pedido. |
| 2 | Fluente ainda jogaria | Sim | Escolhe quem atende e convive com a anedota que a Hug conta. |
| 3 | Situação entre várias, sem if de pessoa | Sim | Um storylet a mais na hora; dá para ir ao rio em vez do balcão. |
| 4 | Prova honesta | Sim | Digitar é escrita; tocar o pão é 0; mp3 sem texto é outra habilidade. |
| 5 | Zero API paga | Sim | Falas no dado; mp3 só se já existir. |
| 6 | Faltar não pune | Sim | Não assumir o turno não mexe na afinidade; "chamar o mestre" sempre fecha. |
| 7 | Pouco texto | Sim | Uma frase por embrulho; o pão na mão faz o resto. |
| 8 | Reusa o que existe | Sim | Só dado: storylet, `sayFree`, tags, item. Motor novo: nenhum. |
| 9 | Motivo de voltar | Sim | O carimbo a lápis e o freguês que esperou pedem outra tarde, sem cota. |

Custo: `dado` + `motor` 0 + `arte` 0 (o balcão da Hug e o da Roux já existem) + `pago=0`.

Legado: **`nova`**. `emprego.ts` no inventário é missão de emprego, não esta hora. Conferir antes de produzir para não repetir fala. Não é `negociar`.

### Linha para `ideias.md`

`| Tarde no balcão | turno-no-balcao | mestre que sai / balcão | escrita (a frase do embrulho); leitura ou escuta no pedido, sem misturar | custo: dado + motor 0 + arte 0 + pago 0 | storylets, sayFree | nova |`

### Fatia de 1 dia

Dois storylets de dado em Freiburg (ou um nó com dois fregueses) e um teste de conteúdo no estilo dos testes de cena: os três níveis compartilham ids; existe escolha que fecha sem skill; produção certa sem ajuda soma `escrita` e não soma `escuta`; a frase do segundo freguês no primeiro entrega o item errado, grava `balcao:trocou` e a Hug tem `reply`; chamar a Hug encerra com afinidade igual à de quem nunca abriu o balcão. Sem função nova se `sayFree` já casar as `producoes`.

## 4. Bilhete mit oder ohne

### Fantasia

Na porta da banca, antes de abrir, um bilhete manuscrito pergunta a única coisa que Freiburg pergunta à Lange Rote: com cebola ou sem. Um vizinho te pediu para falar com a banca no lugar dele. Você produz a frase. O prato que chega é o da frase, não o do desejo. Se você diz "mit" quando ele pediu "ohne", ele come cebola, faz uma careta e ri, e a banca repete a forma certa enquanto já está servindo. O bilhete sai da porta e vai para o Wanderbuch. As duas tardes são comidas de verdade. Ninguém desfaz o prato.

Fonte do costume, para o PR quando isto for produção: [visit.freiburg.de — Die Lange Rote](https://visit.freiburg.de/entdecken/kulinarik/lange-rote) ("Mit Zwiebeln oder ohne? Das ist die Frage").

### Por que só este jogo

A preposição não é o assunto da cena. O assunto é a linguiça de 35 cm que não cabe no pão e a pergunta que a cidade inteira faz. Entender muda o prato que uma pessoa real vai comer. Quem é fluente ainda pode trocar o recado e conviver com a careta.

Não parece aula de `mit`/`ohne`: não há tabela de preposição, nem certo/errado abstrato. Há um prato. As duas frases são alemão que funciona; o que a evidência mede é se você carregou o pedido do vizinho, não se acertou uma casinha gramatical.

### Premissa

1. No Wanderbuch entra o bilhete colado, com a frase que você de fato disse sublinhada.
2. Aproxima quem pediu (`recado:fiel` ou `recado:cebola`) e quem serviu (lembra o prato).
3. O herói leva o bilhete e o bloco "mit Zwiebeln" / "ohne Zwiebeln"; na cidade seguinte um mestre de cozinha faz a mesma pergunta sobre um prato local, porque você chega contando.

### Laço pedagógico

- **Modalidade.** Ler o bilhete é `leitura`. Produzir o pedido na banca, digitando, é `escrita`. Não é `escuta`, a menos que uma fatia futura grave o vizinho em mp3 sem mostrar o bilhete — aí são dois desafios, dois créditos. Não é `fala`.
- **Input.** A1, o bilhete cabe em uma linha: "Ohne Zwiebeln, bitte." (3). O vizinho já escreveu isso na margem do seu caderno (progresso começado: a frase não nasce do zero). A2: "Heute die Lange Rote ohne Zwiebeln." (6). B1: "Er möchte die Lange Rote ohne Zwiebeln." (7). `Zwiebeln` pode ser a estreia única do A1; `Bitte` e o molde do pedido reusam a padaria. A2/B1 não apresentam a preposição de novo como se fosse nova: mudam quem pede e o tamanho.
- **Evidência.** 1 em `leitura` se você abre o bilhete e escolhe o lado pedido sem glosa (a ação seguinte usa essa leitura). 1 em `escrita` se a produção na banca repete esse lado, sem glosa e sem o bilhete aberto. Bilhete aberto na hora de produzir = exposição da escrita. Dizer o outro lado de propósito: o prato segue a frase (mundo ok) e o crédito da transmissão é 0. Não se dá ponto "por produzir qualquer coisa".
- **Erro e falta.** Lado trocado: o prato vem, a careta acontece, a banca reformula com a forma do vizinho, todo mundo come, as tags ficam. Fora das variantes: a banca oferece os dois pratos com gesto (apontar, não um quiz) e uma saída "fico com o que o senhor já está grelhando" fecha sem skill. Não ler o bilhete: a banca serve o padrão dela naquele dia; o vizinho pede outra vez depois, sem mágoa mecânica.

### Portabilidade

Dado `recadoDeBalcao`: `{ id, autorDoPedidoNpcId, bancaNpcId, lugarId, ladoA, ladoB, certasA[], certasB[], pratoA, pratoB }`. Os dois lados são jogáveis. O "certo" da evidência é o lado que o autor pediu, lido no dado, não um gabarito escondido na UI.

| Cidade | Instância (rascunho) |
|---|---|
| Freiburg | Lange Rote, `mit` / `ohne` Zwiebeln, banca do mercado. |
| Strasbourg | Roux: `sans sucre` / `avec du sucre` no café, pedido levado por um id de vizinho. |
| Kyoto | Tanaka: `さとうあり` / `さとうなし` no chá. |
| Xi'an | Lao Bai ou Lao Ma: com pimenta ou sem, só se o fio `lazi` não for reescrito — o recado aponta para o vocabulário que o fio já tiver deixado. |
| Dublin | Niamh: `with butter` / `without butter`. |
| Cairo | Sayyid: chá `بسكر` / `من غير سكر`, alinhado ao que a ahwa já pede. RTL do pacote, sem caixa especial no motor. |

### Auto-crivo

| # | Critério | | Justificativa |
|---|---|---|---|
| 1 | O idioma muda a ação | Sim | A frase escolhe o prato que sai da grelha; o lado trocado ainda é servido. |
| 2 | Fluente ainda jogaria | Sim | Levar o recado de outro e encarar a careta é cena, não lição. |
| 3 | Situação entre várias, sem if de pessoa | Sim | A banca é um lugar entre outros; ninguém é obrigado a passar na porta. |
| 4 | Prova honesta | Sim | Leitura do bilhete e escrita do pedido são créditos separados; bilhete aberto na hora é ajuda. |
| 5 | Zero API paga | Sim | Texto autorado. A fonte do costume é citação, não chamada de rede. |
| 6 | Faltar não pune | Sim | Não levar o recado não baixa afinidade; a banca serve o padrão do dia. |
| 7 | Pouco texto | Sim | Uma linha na porta; o prato é o resto. |
| 8 | Reusa o que existe | Sim | Só dado e inspect de porta, no molde dos interiores. |
| 9 | Motivo de voltar | Sim | O vizinho que comeu cebola comenta no outro dia; o bloco serve na cidade seguinte. |

Custo: `dado` + `motor` 0 + `arte` 0 (texto no inspect da porta) + `pago=0`.

Legado: **`nova`**. `malentendido.ts` fica de conferência de fala, não de porte da missão. Não é descoberta espacial.

### Linha para `ideias.md`

`| Bilhete mit oder ohne | recado-de-balcao | banca / porta | leitura (o bilhete) e escrita (o pedido); sem escuta nesta cena | custo: dado + motor 0 + arte 0 + pago 0 | storylets, inspect | nova |`

### Fatia de 1 dia

Um bilhete e dois pratos em Freiburg, teste de conteúdo: produzir `ohne` quando o pedido é `ohne` credita `escrita` e não credita `escuta`; produzir `mit` entrega o outro prato, tag `recado:cebola`, crédito 0, `reply` da banca preenchido; glosa marca exposição; os três níveis usam os mesmos ids; há saída sem skill; não abrir o bilhete deixa `affinity` igual. A frase A1 tem 3 palavras. `npm run lexico` nesse nó, na fatia, antes de chamar a frase de fechada.

## 5. Carta com o ouvido errado

### Fantasia

Você escreve uma frase num papel: o que a oficina precisa. Alguém leva o papel (na mesma cidade ou na próxima; a viagem que já existe, sem passagem nova). Quem recebe lê com o ouvido da própria oficina. "Eine Kiste" na letra apertada volta como Käse, embrulhado, cheiroso, inútil para pregar e ótimo no pão. Os dois objetos existem. A carta volta colada no Wanderbuch com a leitura dele na margem. Se a frase estava certa, volta a caixa sem prego e a margem é dedicatória, não correção. Você explica a troca no dia seguinte, com o papel no bolso.

### Por que só este jogo

A sua caligrafia é o objeto que viaja. O mal-entendido não é um balão de "quase": é um pacote na mão, com procedência. Quem é fluente ainda escreve o pedido porque quer a caixa — e ainda ri se chegar queijo.

Não parece ditado nem correção ortográfica: não há palavra sublinhada em vermelho. Há um pacote. A encomenda que o motor já tem (duas opções, desenho no A1, legenda no A2) continua sendo outra regra: lá o jogador reconhece um pedido pronto; aqui o jogador **escreve** a frase que parte.

### Premissa

1. No Wanderbuch entra a carta com a sua linha e, ao lado, a leitura de quem recebeu.
2. Aproxima o portador (lembra que levou) e o destinatário (`carta:kiste` ou `carta:kaese`).
3. O herói leva o objeto que chegou e a frase da margem; na cidade seguinte apresenta o pacote com essa frase, o livro fechado.

### Laço pedagógico

- **Modalidade.** Escrever a carta é `escrita`. A margem, quando você olha, é `leitura`. A leitura em voz alta do destinatário só é `escuta` numa montagem em que o mp3 toca com a carta virada para baixo. Com a carta à vista, aquela montagem é `leitura` e `escuta` fica 0. O validador da fatia recusa crédito duplo no mesmo instante. Não é `fala`.
- **Input.** A1: "Ich brauche eine Kiste." (4). A2 reusa `Nagel` em intenção nova (pedir ausência): "Ich brauche eine Kiste ohne Nagel." (6). B1: "Können Sie eine kleine Kiste ohne Nagel machen?" (8). O par errado cabe em uma palavra que a cidade já conhece (`Käse`). Quem recebe reformula numa frase curta: "Käse? Sie brauchen eine Kiste." (5).
- **Evidência.** 1 em `escrita` se a primeira produção casa com a caixa, sem glosa e sem modelo na tela. Receber o objeto certo não credita (consequência não é prova). Explicar a troca no outro dia, carta no bolso, é outro desafio de `escrita`, não um bônus automático. Carta à vista + áudio = exposição de escuta.
- **Erro e falta.** Par plausível: chega o outro objeto, a oficina segue, a margem explica, dá para usar o queijo no pão e a caixa, se vier, na bancada. Fora das variantes: o portador volta no mesmo dia e pede a frase de novo, olhando para você, sem perder o papel. Não escrever: o papel fica na mesa; o destinatário não espera ofendido; no outro dia o portador ainda pode levar. Viagem, se a carta cruzar cidade, usa a estação que já é grátis (#595 no espelho): a carta não vira pedágio.

### Portabilidade

Dado `cartaOficio`: `{ id, portadorNpcId, destinatarioNpcId, deCidade, paraCidade, pares[{ producoes, itemId, leitura por nível }], reforma }`. `paraCidade` pode ser a mesma. O matcher é `consequenciaDaFrase`.

| Cidade | Instância (rascunho) |
|---|---|
| Freiburg | Você escreve `Kiste`; par `Käse` volta `bergkaese`. Portador é um id (Joris cabe como dado). Destino: bancada da Sommer. |
| Strasbourg | `un livre` (Henri) contra `une livre` de pão (Roux): o artigo é o ouvido. |
| Kyoto | Você escreve `はこ`; a Tanaka lê outro monossílabo da cena dela. Par a confirmar com falante; sem confirmação a fatia não estreia a palavra. |
| Xi'an | Su Jing já é entregadora (`kuaidi`): ela é o `portadorNpcId` no dado, sem código com o nome dela. O par fica no ofício da Yang Ayi, distinto do par da mecânica 1. |
| Dublin | Séamus pede `a book`; o par `a loaf` chega da Niamh. |
| Cairo | Não encostar no fio `roshitta`. Instância: um recado curto até a Amira sobre a lanterna, par que o léxico de Cairo já tiver, senão fica fora da primeira fatia. |

### Auto-crivo

| # | Critério | | Justificativa |
|---|---|---|---|
| 1 | O idioma muda a ação | Sim | A frase escolhe o pacote; o par plausível entrega o outro e vem com reformulação. |
| 2 | Fluente ainda jogaria | Sim | Quer a caixa, e o queijo no lugar dela é cena. |
| 3 | Situação entre várias, sem if de pessoa | Sim | Escrever é opcional; o portador é um id. |
| 4 | Prova honesta | Sim | Escrever é escrita; o pacote não prova; áudio com carta à vista não é escuta. |
| 5 | Zero API paga | Sim | Não há geração de texto. Os pares são dados. |
| 6 | Faltar não pune | Sim | O papel espera na mesa; afinidade estável; a estação não cobra a carta. |
| 7 | Pouco texto | Sim | Uma frase no papel; o pacote faz o resto. |
| 8 | Reusa o que existe | Sim | `sayFree`, `addItem`, procedência, viagem já grátis; a função pura é a mesma da mecânica 1. |
| 9 | Motivo de voltar | Sim | A margem pede a frase no outro dia, com o papel no bolso. |

Custo: `dado` + `motor` pequeno (a mesma função da mecânica 1) + `arte` 0 na fatia (`bergkaese` já existe; a caixa pode ser flag + linha no caderno até existir item) + `pago=0`.

Legado: **`nova`**. Não portar `familia-cartas.ts` nem `encomenda.ts`.

### Linha para `ideias.md`

`| Carta com o ouvido errado | carta-com-par | portador + ofício | escrita (a carta); escuta só com mp3 e carta virada | custo: dado + motor pequeno + arte 0 + pago 0 | consequenciaDaFrase, procedência, viagem grátis | nova |`

### Fatia de 1 dia

O contrato Kiste/Käse/reforma no teste da função pura: três níveis; ajuda força `exposicao` e `escuta === 0` enquanto a carta está visível; Käse adiciona `bergkaese` com procedência e não credita `escrita`; string desconhecida devolve `reforma` sem exceção; não escrever não altera `affinity`. Um nó. Sem UI nova. A travessia de cidade fica fora da fatia (a mesma função aceita `paraCidade` igual à origem).

## 6. A caderneta do mestre

### Fantasia

Na mesa do café há dois cadernos abertos: o da relojoeira e o da padeira. Cada um pede uma linha sua, sobre o ofício que você já traz. Você escolhe quem assina primeiro. A linha no idioma da cidade, sem ajuda, ganha o carimbo dele no seu Wanderbuch. A linha na língua da cidade anterior ele aceita com um sorriso — é gesto de viagem, não é prova da língua nova, e não leva carimbo. Se você escreve no caderno errado, a guilda errada te adota por uns dias: a padeira te chama de relojoeiro e oferece pão "para o relógio". A porta dos fundos continua aberta. O outro mestre lembra que o caderno dele ficou em branco, sem ficar frio.

### Por que só este jogo

Na Walz os dois lados assinam. O herói não só coleciona carimbo: escreve no livro de quem ensina, e o idioma da linha decide se o carimbo desce. Dois mestres querem coisas diferentes. Quem é fluente ainda escolhe a quem promete a linha, porque os dois vão lembrar o branco ou o engano.

Não parece ficha cadastral: são dois objetos em cima da mesa e uma saudação que muda nos dias seguintes. O carimbo-lembrança que o jogo já dá ao fim de uma conversa não tem esta escolha.

### Premissa

1. No Wanderbuch entra a cópia da linha e, só se ela foi no idioma da cidade e sem ajuda, o carimbo daquele mestre.
2. Aproxima os dois mestres: um lembra `assinou`, o outro `em-branco` ou `assinou-o-meu-por-engano`.
3. O herói leva a linha; o colega da próxima cidade abre o Wanderbuch nessa página e continua a frase, em vez de pedir apresentação do zero.

### Laço pedagógico

- **Modalidade.** Escrever a linha é `escrita`. Ler o nome na capa, para saber de quem é o caderno, é `leitura`. Não há escuta nesta cena. Não há fala.
- **Input.** A1, bloco de ofício já ouvido, agora como apresentação: "Ich bin Schreiner." (3) — e a outra linha aceita, sem crédito, pode ser a frase da cidade anterior. A2 reusa a Hug em outra intenção (contar onde aprendeu, não comprar): "Ich habe bei der Bäckerei gelernt." (6). B1: "Der Meister, bei dem ich gelernt habe, backt Brot." (9). Estreia: nenhuma obrigatória no A1 se `Schreiner` já entrou com o Joris ou o Haruto; se não entrou, é a única.
- **Evidência.** 1 em `escrita` só para a linha do idioma da cidade, primeira tentativa, sem glosa e sem uma linha-modelo escrita na página. Linha no idioma anterior: tag de amizade possível, crédito 0 na língua nova (não se finge evidência). Caderno errado: crédito 0, tag `assinou-o-meu-por-engano`. Glosa = exposição.
- **Erro e falta.** Caderno errado: a saudação trocada dura em bark/storylet condicionado à tag, some quando você assina o certo, e nunca fecha loja. Idioma anterior: sorriso, sem carimbo, convite para escrever a linha local ainda hoje ou outro dia. Fora das variantes: o mestre oferece a forma curta em voz (reformulação) e você pode fechar o caderno. Não assinar ninguém: os dois trabalham, afinidade igual, os cadernos continuam na mesa como fio, não como dívida.

### Portabilidade

Dado `cadernetaMestre`: `{ id, donoNpcId, outraNpcId, lugarId, linhaLocal por nível, linhaDeOutraLinguaAceita[], carimboItemId }`. A saudação trocada é um storylet com `requiredTags`, não um ramo dentro de `game.ts`.

| Cidade | Instância (rascunho) |
|---|---|
| Freiburg | Sommer e Hug, mesa do café que as duas já compartilham no Kornhaus. |
| Strasbourg | Henri e Roux. |
| Kyoto | Haruto e Tanaka. |
| Xi'an | Yang Ayi e Lao Ma, cadernos no balcão de cada um. |
| Dublin | Séamus e Niamh. |
| Cairo | Amira e Sayyid. A linha em árabe segue o RTL do pacote. |

### Auto-crivo

| # | Critério | | Justificativa |
|---|---|---|---|
| 1 | O idioma muda a ação | Sim | A língua da linha decide o carimbo; o caderno errado muda a saudação dos dias seguintes. |
| 2 | Fluente ainda jogaria | Sim | Escolhe a quem promete a linha e lida com a guilda que adotou por engano. |
| 3 | Situação entre várias, sem if de pessoa | Sim | Dois storylets na mesma mesa; dá para não sentar. |
| 4 | Prova honesta | Sim | Só a linha local sem ajuda credita escrita; a língua anterior não conta como a nova. |
| 5 | Zero API paga | Sim | Linhas autoradas. |
| 6 | Faltar não pune | Sim | Caderno em branco não baixa afinidade nem tranca ofício. |
| 7 | Pouco texto | Sim | Uma linha por caderno; a saudação dos dias seguintes é curta. |
| 8 | Reusa o que existe | Sim | Tags, item-carimbo que já existe, storylet. Motor novo: nenhum. |
| 9 | Motivo de voltar | Sim | O caderno que ficou em branco continua na mesa; a cidade seguinte continua a frase. |

Custo: `dado` + `motor` 0 + `arte` 0 + `pago=0`.

Legado: **`nova`**. Não é o loot `stempel`. O item de carimbo já existente só recebe a linha se a evidência passou; senão nem é criado.

### Linha para `ideias.md`

`| Caderneta do mestre | caderneta-alheia | dois mestres / mesma mesa | escrita (a linha); leitura da capa | custo: dado + motor 0 + arte 0 + pago 0 | storylets, item wanderbuch | nova |`

### Fatia de 1 dia

Dois inspects na mesa de Freiburg e um teste: linha local sem ajuda cria o item de carimbo e credita `escrita`; a mesma linha com glosa não cria o item; linha marcada como outro idioma não credita `de` e não cria carimbo; assinar o id da Hug quando o contrato pedia Sommer grava a tag de engano e não credita; não assinar deixa `affinity` dos dois igual. Saída "fechar os cadernos" sem skill. Três níveis, mesmos ids.

## 7. Dedicatória de uma palavra

### Fantasia

A Sommer está atrasada para o trem. "Escreve você, na minha voz." Você rascunha uma frase sobre o que fizeram juntos. Ela pega o lápis e troca **uma** palavra. A palavra não é prêmio anunciado: sai de uma tabela pequena, conforme a tag que você realmente tem (`balcao:trocou` → `beinahe`; `divida:paga` → o nome da peça; `nome-trocado` → o nome cômico; sem tag → `heute`, que não finge façanha). Ela fecha o caderno. Na outra cidade o colega lê essa palavra em voz alta e espera a frase inteira, com o livro fechado. Se você abre o livro, ele sorri do mesmo jeito e a viagem segue; o elo é que não anda.

### Por que só este jogo

A dedicatória do Wanderbuch é o objeto da premissa, e o conteúdo dela é o que a cidade lembra de você, não uma nota. A palavra trocada é i+1 com procedência. Quem é fluente ainda quer saber qual palavra o mestre achou que era a verdade.

Não parece redação escolar com correção do professor: não há nota, nem reescrita livre por modelo. Há uma palavra, um lápis e um colega na estação seguinte que já ouviu falar. A dedicatória estática que o Henri já dá (`wanderbuch-dedicace-henri`) é fala pronta de souvenir. Aqui o rascunho é seu e a troca é uma tabela.

### Premissa

1. No Wanderbuch entra a dedicatória, com uma palavra na letra do mestre.
2. Aproxima esse mestre (lembra que você escreveu por ele) e o colega da próxima cidade (lembra a palavra que leu).
3. O herói leva a frase reescrita; ela é a senha discreta com o próximo mestre.

### Laço pedagógico

- **Modalidade.** O rascunho é `escrita`. A palavra que ele troca é input (exposição da palavra nova), nunca ponto. Na cidade seguinte, ouvir a palavra só é `escuta` com mp3 e o caderno fechado; caderno aberto = `leitura` e escuta 0. Responder a frase, digitando, é de novo `escrita`. São desafios separados. Não é `fala`.
- **Input.** O rascunho usa bloco conhecido. A1: "Wir haben heute gearbeitet." (4). A palavra nova, uma só, entra na troca (`beinahe` no A2, se a tag existir): a frase que você reencontra lá é "Wir haben beinahe gearbeitet." (4). B1 não alonga a lista: "Der Meister sagt, wir haben beinahe gearbeitet." (7). Sem tag, a troca é `heute`, que no A1 já estava no rascunho — ou seja, sem façanha não se ganha palavra nova de enfeite. Teto de palavras da régua folgado de propósito.
- **Evidência.** 1 em `escrita` se o rascunho casa com as variantes, sem glosa. A tabela não credita nada ao ser aplicada (escolher template não é o jogador produzindo). Na cidade seguinte, 1 em `escrita` se você produz a frase inteira sem abrir o caderno e sem glosa. Abrir, repetir o áudio ou pedir glosa = exposição. O colega não anuncia que isto vale elo.
- **Erro e falta.** Rascunho fora das variantes: ele não reclama; escreve a linha curta inteira (você fica com evidência 0 no rascunho) e ainda troca a palavra, para a próxima cidade ter o que perguntar. Não rascunhar: ele deixa uma linha gentil de uma palavra (`heute`) ao se despedir, sem carimbo de façanha e sem queda de afinidade. A tabela é finita e local. Proibido completar isto com API, mesmo "só para a frase ficar mais bonita".

### Portabilidade

Dado `dedicatoria`: `{ id, mestreNpcId, colegaNpcId, cidadeColega, rascunho por nível, trocas[{ seTag, palavra, fala }], senao }`. Tags são strings genéricas que outros storylets já gravaram. A primeira instância pode ser Sommer → Henri, usando a ligação que as estações já têm. Qualquer par de cidades do pacote serve, inclusive a volta Kyoto → Freiburg.

### Auto-crivo

| # | Critério | | Justificativa |
|---|---|---|---|
| 1 | O idioma muda a ação | Sim | A frase que você leva é a senha que o colega reconhece; errar o rascunho só muda quem escreve a linha, e a viagem segue. |
| 2 | Fluente ainda jogaria | Sim | Quer ver qual palavra o mestre escolheu a partir do que aconteceu. |
| 3 | Situação entre várias, sem if de pessoa | Sim | Despedir-se na estação é uma opção; o colega é um id. |
| 4 | Prova honesta | Sim | Rascunho, palavra trocada e frase na outra cidade são três momentos; ajuda não vira acerto; template não dá ponto. |
| 5 | Zero API paga | Sim | Tabela fechada no dado. Sem geração. |
| 6 | Faltar não pune | Sim | Sem rascunho, a linha gentil existe e a afinidade fica. |
| 7 | Pouco texto | Sim | Uma frase, uma palavra trocada. |
| 8 | Reusa o que existe | Sim | Tags de storylet, item-lembrança, `sayFree`; a escolha da palavra é a função pura (ou um `if` de tag no dado, não de pessoa). |
| 9 | Motivo de voltar | Sim | A palavra espera na outra cidade, sem anúncio de prêmio. |

Custo: `dado` + `motor` pequeno (escolher a linha pela tag; cabe na mesma função, com `seTag` no contrato) + `arte` 0 + `pago=0`.

Legado: **`nova`**. Compõe com o item de dedicatória que já existe; não o substitui por texto gerado. Não é conflito com P-32: o roteador é a tabela, não uma intenção paga.

### Linha para `ideias.md`

`| Dedicatória de uma palavra | dedicacao-uma-palavra | mestre que parte / colega na outra cidade | escrita (rascunho e, depois, a frase); escuta só com mp3 e caderno fechado | custo: dado + motor pequeno + arte 0 + pago 0 | tags, consequenciaDaFrase ou escolha por tag | nova |`

### Fatia de 1 dia

`montarDedicatoria(tags, contrato)` pura, no mesmo teste: tag `balcao:trocou` escolhe `beinahe`; sem tag escolhe `heute` e o texto não contém façanha; o teste de crédito é separado e prova que aplicar a tabela não incrementa perfil; produção do rascunho com glosa fica em exposição; "abrir o caderno" na pergunta do colega zera `escuta` mesmo que um mp3 fictício esteja marcado. Sem chamada de rede (o teste falha se `fetch` aparecer no módulo). Um par de nós pode esperar a fatia seguinte: a função não precisa da viagem real.

## 8. O outro aprendiz

### Fantasia

Chega alguém que também está aprendendo, e o ofício dele na língua da cidade é menor que o seu. Ele pede a frase do pão, no balcão, sem plateia e sem aviso de prova. Você escreve a frase num papel. Ele guarda o papel no bolso e, na frente do mestre, diz o que você escreveu. Se estava certo, o mestre só assente e o aprendiz assina o seu Wanderbuch como par. Se estava torto, os dois ouvem a correção na mesma frase, riem, e ele assina mesmo assim — com a palavra já corrigida. A assinatura não é a nota. Na cidade seguinte ele já está lá e completa a frase com você, sem o papel.

### Por que só este jogo

A inversão é de papel (você ensina o que acabou de pedir) e a consequência é pública, na boca de outra pessoa, no ofício de verdade. A "prova" não foi anunciada: o prêmio, se vier, é ele te citar depois. Quem é fluente ainda escreve a frase, porque alguém vai dizê-la em voz alta na frente do mestre.

Não parece teste surpresa de escola: o mestre não está com gabarito, não há sino, e errar não expulsa ninguém do balcão. O Haruto, em Freiburg, já pede caminho e você indica a oficina — história fechada dele. Isto é um visitante genérico cuja repetição é uma segunda cena no mesmo dia.

### Premissa

1. No Wanderbuch entra a assinatura do outro aprendiz ao lado da palavra que ficou (a sua ou a corrigida).
2. Aproxima o aprendiz (`ensinei`) e o mestre (`ouviu-a-repeticao`).
3. O herói leva a frase que ficou; na próxima cidade o aprendiz pede para completá-la, agora sem sussurrar.

### Laço pedagógico

- **Modalidade.** Escrever no papel para ele é `escrita`. Ele lê em voz alta: isso só é `escuta` sua se o papel estiver no bolso dele e houver mp3, e se a sua resposta à pergunta do áudio não estiver escrita na tela. Papel ainda na sua mão = a escuta conta 0. Completar a frase na cidade seguinte, digitando, é `escrita` de novo. Não é `fala` (você não é avaliado por voz).
- **Input.** A1, a frase que você já produziu como freguês, agora para outro usar: "Ein Brot, bitte." (3). A2, ele pergunta como recusar um detalhe: "Ein Brot ohne Kümmel, bitte." (5). B1, a forma polida que o mestre usaria: "Ich hätte gern ein Brot ohne Kümmel." (7). A palavra nova, se você errar, é a que o mestre põe na correção — uma, na boca dele, não uma lista.
- **Evidência.** 1 em `escrita` na frase que você escreve, se casa com as variantes, sem glosa e sem chip. A fala dele, mesmo certa, não é a sua evidência (é linha autorada). 1 em `escuta` só na montagem com mp3, papel guardado, e uma resposta que o áudio pede sem legenda. Completar na outra cidade sem o papel é outro 1 de `escrita`. Assinatura no caderno acontece nos dois casos e não credita.
- **Erro e falta.** Produção plausível errada: ele diz, o mestre reformula para os dois, a tag é `repetiu:corrigido`, a assinatura acontece, o crédito da escrita é 0. Fora das variantes: ele diz que não entendeu e pergunta ao mestre (a cena fecha; você pode escrever de novo mais tarde). Recusar ensinar: escolha sempre disponível, tag neutra `nao-ensinei`, afinidade sem delta, ele pergunta ao mestre, você segue o dia. Não é ofensa mecânica.

### Portabilidade

Dado `aprendizVisitante`: `{ id, npcId, mestreNpcId, cidadeSeguinte, frase por nível, certas[], parErrado, falaCorrecao, mp3? }`. O npc pode ser um morador que já viaja (o id vai no dado) ou um figurante declarado no pacote da cidade. `game.ts` não ganha nome novo.

| Cidade | Instância (rascunho) |
|---|---|
| Freiburg | Um aprendiz na padaria da Hug. Não reusar os nós do Haruto. |
| Strasbourg | Joris aprendendo francês, mestre Roux, sábado — ele já está no dado da cidade; aqui é o id no contrato. |
| Kyoto | Mei pergunta como pedir à Tanaka; o Haruto ouve. |
| Xi'an | A Qiang (estudante) pergunta como pedir ao Lao Ma. |
| Dublin | Eoin pergunta à Niamh, com você no meio. |
| Cairo | Um estudante já presente no pacote pede o chá do Sayyid; se não houver id folgado, a fatia dessa cidade espera. |

### Auto-crivo

| # | Critério | | Justificativa |
|---|---|---|---|
| 1 | O idioma muda a ação | Sim | A frase que você escreve é a que ele diz na frente do mestre; a torta vira correção dos dois. |
| 2 | Fluente ainda jogaria | Sim | Alguém vai citar você em público e, depois, na outra cidade. |
| 3 | Situação entre várias, sem if de pessoa | Sim | Ensinar é uma escolha; recusar fecha sem skill. |
| 4 | Prova honesta | Sim | Sua escrita é a sua; a fala dele não te dá ponto; papel na mão anula escuta. |
| 5 | Zero API paga | Sim | A repetição é fala autorada, mp3 se existir. Sem gravar o jogador. |
| 6 | Faltar não pune | Sim | Recusar não muda afinidade; ele pergunta ao mestre e o dia segue. |
| 7 | Pouco texto | Sim | Uma frase no papel; o resto é ele falando e assinando. |
| 8 | Reusa o que existe | Sim | Só dado: storylet, `sayFree`, tags, item de assinatura no caderno. |
| 9 | Motivo de voltar | Sim | Ele está na cidade seguinte e completa a frase; alguém notou a volta. |

Custo: `dado` + `motor` 0 + `arte` 0 + `pago=0`. Mp3 da repetição é opcional e fora da fatia de 1 dia (sem mp3, a escuta fica 0 de propósito).

Legado: **`nova`**. Não é `vizinhoConvite.ts` nem `gravando.ts`. Não é a história do Haruto.

### Linha para `ideias.md`

`| O outro aprendiz | aprendiz-repete | aprendiz visitante / balcão do mestre | escrita (o papel); escuta só se o mp3 tocar com o papel guardado | custo: dado + motor 0 + arte 0 + pago 0 | storylets, sayFree | nova |`

### Fatia de 1 dia

Um storylet, dois nós (escrever / ouvir a repetição), teste: produção certa sem ajuda credita `escrita` e grava `repetiu:certo` sem creditar `escuta`; par errado grava `repetiu:corrigido`, tem `reply` do mestre e credita 0; flag `papel:na-mao` força escuta 0 mesmo com um clip marcado; recusar encerra com `affinity` inalterada; A1/A2/B1 nos mesmos ids; há saída sem skill. Sem áudio novo. Sem nós do Haruto.

## Mapa para o crivo

Não é ranking. É para separar as oito e ver o que a fatia de um dia já consegue provar.

| # | Nome | Verbo do jogador | O erro vira | Canal que a fatia credita | Motor novo |
|---|---|---|---|---|---|
| 1 | Ferramenta com o nome errado | Nomear o que está na mão | A ferramenta atravessa a praça | escrita | a função pura |
| 2 | Carimbo pela metade | Completar o risco do carimbo | A serra corta torto | escrita | estado da dívida + a função |
| 3 | Tarde no balcão | Atender no lugar do mestre | O freguês leva o outro embrulho | escrita | nenhum |
| 4 | Bilhete mit oder ohne | Levar o recado até a banca | O prato vem com a frase dita | leitura e escrita | nenhum |
| 5 | Carta com o ouvido errado | Escrever o pedido que viaja | O outro pacote chega | escrita | a mesma função |
| 6 | Caderneta do mestre | Assinar o livro de um dos dois | A guilda errada te saúda | escrita | nenhum |
| 7 | Dedicatória de uma palavra | Rascunhar na voz do mestre | Ele escreve a linha, a senha segue | escrita | escolha por tag |
| 8 | O outro aprendiz | Ensinar a frase num papel | Os dois são corrigidos juntos | escrita (escuta fica 0 sem mp3) | nenhum |

As oito passam o crivo interno com Sim. Nenhuma pede API em runtime, trava por CEFR, pune ausência ou usa tela genérica de erro. Nenhuma credita `fala`. A `escuta` só entra quando houver mp3 e o texto não estiver entregando a resposta; as fatias de um dia deixam isso em 0 de propósito.

Diferenças que o crivo não deve colapsar:

- 1 roteia um objeto que já está na mão. 5 manda fabricar ou embrulhar um objeto a partir da frase. 2 muda o corte da peça que é sua dívida.
- 3 você vende. 8 você ensina, e quem fala em público é o outro.
- 4 você lê um recado e o prato obedece. 6 você escolhe em qual livro escreve.
- 7 a palavra nova é do mestre, escolhida por tag, e só vira senha na cidade seguinte. Não é o meio-carimbo da 2.

## Suposições

- O vault segue indisponível até alguém com `gh` cruzar as oito linhas com `ideias.md`. Se a receita já existir, a linha nova morre e o texto soma na antiga.
- O fonte de `malentendido.ts`, `familia-cartas.ts`, `oficina.ts` e `loot-stempel.ts` não foi lido (não está neste repositório). Por isso o estado é `nova` com ressalva, e não `portar (legado)`.
- Itens: `bergkaese` existe em `src/content/rpg.ts`. Caixa e plaina, na fatia, são flag e linha no caderno, não modelo 3D.
- Frases em japonês, mandarim e árabe são instâncias de dado para o autor da cidade, a confirmar com falante e com `npm run lexico` antes de qualquer produção. As de Freiburg estão contadas para caber na régua, e mesmo assim são rascunho.
- A única peça de motor sugerida é uma função pura só. Quatro mecânicas nem precisam dela. Nada disto entra em `src/` nesta parte.
