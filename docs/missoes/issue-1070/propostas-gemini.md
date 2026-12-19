# Propostas — mundo vivo, rotina e imersão (#1077, parte t2 da #1070)

Sete mecânicas nativas da cidade, para o crivo da parte seguinte. Nada aqui é código, issue nem gasto. O nome do arquivo segue o contrato da missão (par das propostas longas). Esta leva cobre **dívida de palavra, favor linguístico, cena sem tradução no lugar físico, prova no meio da rotina, revisão espaçada disfarçada de relógio** e o desenho **portável às seis cidades** (`freiburg`, `strasbourg`, `kyoto`, `cairo`, `xian`, `dublin`).

Não é a leva de narrativa, ofício e carimbo do Wanderbuch (parte irmã). O caderno aparece só na resposta obrigatória da premissa: o que fica escrito na margem. A mecânica é a praça.

## Nota de leitura

- Vault `caiooliveirac/jogo-idiomas-vault`: **inacessível**. `gh` não está instalado neste ambiente (`command not found`). Fallback usado: `docs/vault-patch.md` (decisões #595 viagem grátis, P-26 ajuda = exposição, P-27 fila única de vocabulário, P-30 agenda sem punir ausência, elo com intervalos 1/3/7/14).
- `ideias.md`, `roteiro/inicio.md`, `00-decisoes.md` e `01-pendentes.md` do vault **não foram lidos**. Receitas abaixo são nomes novos; quem cruzar com o banco do vault deve somar à linha existente, não duplicar.
- Passo 0 da `jogo-ideias`: `docs/inventario/jogo-antigo.json` (23 itens). Contagens no texto bruto: `divida`/`dívida` 0, `recado` 0, `placa` 0, `wanderbuch` 0. Há `favoresEncontros: 24` e o item `revisao-espacada-enredo` (8 perfis de reencontro, 17 falas). Há também `rotinas` dentro do núcleo RPG legado, sem mecânica nomeada. Estado `nova` ou `portar (legado)` sai desse cruzamento, não de memória.
- Sorteio da `jogo-premissa` (`shuf -i 1-10 -n 2`): primeiro par **10** (a interpretação muda o rumo) e **8** (dois moradores querem coisas diferentes). Segundo par, no mesmo shell: **3** (o erro vira cena) e **9** (a língua abre a porta dos fundos). Os quatro entram nas mecânicas 2, 5 e 7. Fontes já citadas na skill, sem paper novo: Deci, Koestner e Ryan (1999); Potts e Shanks (2014); Nunes e Drèze (2006); Ryan, Rigby e Przybylski (2006).

## O que esta leva não repete

O motor atual já tem isto. Reapresentar como inédito seria falso.

| Já existe | Onde | O que as sete fazem em vez disso |
| --- | --- | --- |
| `rev:<palavra>`, no máximo 2 por dia | `src/core/rev.ts` | A palavra devida vira objeto, lousa ou banca. Não é mais uma fala condicional dentro do diálogo aberto. |
| Nós `semGlosa: true` (o pedido cita 12 `*_ohne` em Freiburg; o código de Freiburg tem 13) | `src/content/freiburg-cap*.ts` e irmãos em Strasbourg e Kyoto | A lacuna mora no prop (vitrine, porta, alto-falante), não num nó de conversa com glosa escondida. |
| Encomenda entre cidades | `src/core/encomendas.ts` | O que viaja é uma frase ou uma dívida, não um volume com duas opções de balcão. |
| Descoberta espacial | `src/core/descobertas.ts` | O herói já está no lugar. A língua muda o que o lugar faz. Não há mapa para decifrar. |
| Elo 1, 3, 7, 14 dias | `src/core/elos.ts` | O intervalo continua no perfil. A cidade não ganha outra escada de rank. |
| `avaliar`, `negociar`, `investigar`, `fabricar` | `src/core/profissoes.ts` | Favor linguístico não exige profissão e não tranca quem não a tem. |
| Storylet, memória, relógio | `src/core/storylets.ts`, `src/core/relogio.ts` | São a base. Nenhum `if` de personagem no motor. |
| Quatro graus de evidência | `src/core/conversa/livro.ts` | `reutilizacao` abre efeito no mundo. `apoio` não abre. |
| Dica da tela de trem | `src/content/dicas-estacao.ts` | Continua só exposição. A escuta nova é ação na praça, com mp3 que já existe. |
| Prova de elo anunciada | `CityContent.provaElo` (Hug, Henri) | A prova desta leva não se anuncia e não sobe tier. |
| Fala ao passar, com `pt` no dado | `src/content/freiburg-ao-passar.ts` | O clip pode ser reusado; a legenda não aparece sozinha. |
| Capítulos de recado já escritos | Xi'an (`sujing`, `fangli`, flag `jiaren:recado`) | Não são reescritos. O motor genérico é outra peça. |

`src/core/agenda.ts` **não existe** (o contrato `docs/contratos/agenda-recompensas.md` descreve entregas futuras). Estas mecânicas não dependem dele: entram como dado + storylet + relógio.

A flag `feira` em `src/core/relogio.ts` dispara em qualquer cidade quando o aparelho não é domingo e a hora está entre 7h e 14h. O comentário fala do Münstermarkt; a função não recebe a cidade. As rotinas novas usam `periodo:*` e `dia:*`. `feira` fica só num dado de Freiburg, se o autor quiser o mercado alemão de verdade.

## Contrato comum

Vale para as sete. O laço de cada uma só especializa.

- **Zero API paga.** Sem rede no resolver. Voz = mp3 já no manifesto, gravado uma vez. Sem TTS do navegador, sem ElevenLabs ao vivo.
- **CEFR não tranca.** O mesmo `id` existe em A1, A2 e B1. O nível só muda apoio e tamanho da fala (teto da `jogo-aprender`: 9 / 15 / 24 palavras).
- **Ausência não pune.** Não chamar a rotina não dispara `errou`, não desce afinidade, não fecha loja, não quebra sequência. A viagem continua grátis (#595).
- **Modalidade honesta.** `escuta` só com `clipId` presente no manifesto; senão a entrada é inválida e não entra no sorteio. Teclado conta `escrita`, nunca `fala` (correção já feita em `src/core/pedagogia.ts`). `leitura` é agir sobre texto visível no mundo. Ajuda (`glosa`, `repetir`, `devagar`, `seta`, `escolha-guiada`, `painel`) = exposição, fator 0 de demonstrado (P-26).
- **Erro reformula e a cena segue** (T-09). A forma certa sai na boca do morador. Não há tela de falha.
- **Primeira produção sem ajuda** = `recuperacao-plena` / `ReviewOutcome 'recuperou'`. Com ajuda = `reconheceu-assistido`, e a dívida ou o recado **não quita**. Produção errada sem ajuda = `errou` naquela palavra (fila de `src/core/vocab.ts`) e o mundo segue. Pular o dia **não** chama `errou`.
- **Pouco texto.** Uma lacuna, um objeto, um gesto. O resto é o lugar.
- **Motivo de voltar.** Fio aberto (lousa, recado, porta) ou o relógio, que traz o mesmo lugar noutro dia sem castigo.
- **Fluente ainda joga.** Quem já fala a língua quita na hora, leva o pão, entra na cozinha. O beat não vira lição.

Evidência passa por `Evidence` (`firstTry`, `assists`, `producaoPropria`, `modalidade`) em `src/core/pedagogia.ts`. Palavra da fila passa por `vocab.ts`. Grau do livro (`contato` / `apoio` / `recuperacao` / `reutilizacao`) só sobe com o canal declarado. Repetir a fala do morador ou aceitar o chip = `apoio`.

## Peça genérica (não construir nesta parte)

Um módulo puro, sem DOM, three.js, áudio ou rede: `src/core/rotina-viva.ts`. O dado, um arquivo por cidade, no padrão de zona: `src/content/<cidade>-rotinas.ts`. Ids de morador e de spot vêm do conteúdo. O motor não cita Hug nem Hoda.

```ts
type Kind = 'divida' | 'vitrine' | 'prova' | 'ronda' | 'recado' | 'alto-falante' | 'porta'
type ModalidadeHonesta = 'leitura' | 'escrita' | 'escuta'

interface RotinaDef {
  id: string
  kind: Kind
  lang: string
  modalidade: ModalidadeHonesta
  npc: string
  lugar: string
  termo: string            // chave já existente no lexicon da cidade
  clipId?: string          // obrigatório se modalidade === 'escuta'
  quando?: string[]        // flags de relógio já existentes: periodo:*, dia:*
  niveis: Record<'A1' | 'A2' | 'B1', {
    lacuna: string         // alvo visível; o pt não está aqui
    producoes: string[]
    apoio: 'objeto' | 'lacuna' | 'gesto'
  }>
  efeitoAcerto: { flag: string }
  efeitoErro: { flag: string; segue: true }
}
```

`avaliar(def, ctx)` devolve efeito de mundo, texto de reformulação (id de fala já escrita) e o esboço de `Evidence`. Regras do validador, testáveis sem cidade real:

- `escuta` sem clip no mapa de manifesto → entrada rejeitada.
- `efeitoErro.segue !== true` → rejeitada.
- campo de bloqueio por nível → rejeitada.
- produção do teclado com `modalidade: 'fala'` → rejeitada.
- ausência (função não chamada, ou dia seguinte sem tentativa) → estado da fila e afinidade intactos.

O casamento da produção **não** ganha normalizador novo. Reusa a comparação que `src/core/game.ts` já faz com `producoes` (acento, árabe, CJK). Se essa função for local ao arquivo, a fatia extrai o mínimo; não copia a regra.

**Eixo futuro em `src/core/metas.ts` (só desenho):** `rotinas`, grupo `gente`, executor `mission`, lote 2. `medir` conta defs em `src/content/<cidade>-rotinas.ts` que o validador aceita (3 níveis, modalidade honesta, erro que segue, `pago = 0`). `como` aponta Freiburg como cidade-modelo no dia em que uma fatia existir. A meta numérica fica com o dono. Esta parte **não** adiciona o eixo: `Eixo` é união fechada e mexer nela seria motor compartilhado fora do pedido.

Custo de escala das sete: dado por cidade, um motor, arte 0 (spots `placa` / `balcao` / `vitrine` e modelos de morador já existem), pago 0.

---

## 1. Conta da palavra

**Fantasia.** Na padaria da Frau Hug, o pão sai mesmo assim. No quadro atrás do balcão fica um risco e a palavra que faltou (`die Tüte`, ou o pedaço `Ich hätte gern …`). No outro dia a lousa ainda está lá. Quitar é produzir a forma na boca da situação — na própria Hug ou, se o relógio for de feira **em Freiburg**, na banca da Yilmaz, com outra intenção. A lousa apaga. Se o herói viaja, a lousa continua em Freiburg e o trem não pergunta nada.

**Por que só este jogo.** A dívida é um item do léxico com dono, lugar e prazo, não um coração de streak nem um cartão "escreva a tradução". Quem deve pode pagar noutro balcão da mesma língua, porque a fila é uma só (`vocab.ts`) e a memória é por morador (`storylets`). Um app de lista não tem lousa nem deixa o pão sair.

**Premissa.**

1. Wanderbuch: uma linha de margem, não carimbo de nível — "devo à Hug: Tüte".
2. A Hug lembra a tag `fiado` e, na volta, olha o quadro antes de olhar o herói (Ryan, Rigby e Przybylski, 2006). A Yilmaz, se receber o pagamento, lembra que o pão da praça e o morango da feira usaram a mesma forma.
3. O herói leva a dívida aberta no save, por idioma. Na cidade nova não há cobrança alemã. Pode abrir outra conta, no máximo uma aberta por língua.

**Laço pedagógico.**

- Modalidade: `escrita` (lacuna + `producoes`). Não há `fala` pelo teclado. `escuta` não entra: a Hug não precisa de mp3 para esta conta. Se no futuro a fala dela tiver clip, o clip é cor, não a prova.
- i+1: A1, objeto na mão (o saco) e uma palavra na lousa; a lousa já nasce com o primeiro traço feito por ela (Nunes e Drèze, 2006). A2, o bloco `Ich hätte gern …` com um buraco. B1, ela não diz a palavra; pede o embrulho certo e o herói escreve a frase curta. Glosa em português só se pedida, e aí não quita (Potts e Shanks, 2014: o palpite vem antes da glosa).
- Demonstrado: primeira produção que casa, sem assistência, `producaoPropria`. Exposição: glosa, chip, repetir a fala dela, ou só levar o pão calado.
- Erro: ela diz a forma certa como quem confirma um pedido ("Die Tüte, ja?") e o pão sai do mesmo jeito. A dívida permanece. Dá para tentar de novo noutro dia. A loja não fecha.

**Portabilidade.** `kind: 'divida'`. Dado por cidade, mesmo tipo. Pares-modelo, sem capítulo novo nesta parte: Strasbourg `roux`; Kyoto `tanaka`; Cairo `hoda` (kushari); Xi'an `laoma` (paomo); Dublin `niamh` (Moore Street). Eixo `rotinas` contaria cada def válida. Teto: 1 dívida aberta por `lang`. Pagar é opcional.

**Auto-crivo.**

| Item | Crivo |  | Como |
| --- | --- | --- | --- |
| 1 | O idioma muda a ação? | sim | Produzir a forma apaga a lousa. Errar deixa o risco e entrega o pão. |
| 2 | Fluente ainda jogaria? | sim | Quita em uma frase e segue o pedido. |
| 3 | Situação, sem trilho nem `if` de pessoa? | sim | `npc` e `lugar` são campos. Vale entre outras cenas do balcão. |
| 4 | Prova honesta? | sim | Escrita ≠ fala. Ajuda não quita. |
| 5 | Zero API paga? | sim | Texto já escrito. Sem voz nova. |
| 6 | Faltar nunca pune? | sim | Lousa espera. Afinidade intacta. Trem livre. |
| 7 | Pouco texto? | sim | Uma palavra ou um bloco no quadro. |
| 8 | Reusa o que existe? | sim | `vocab.ts`, flags, memória de NPC. Não é a fala `rev:`. |
| 9 | Motivo de voltar? | sim | O risco no quadro. |
| | Custo | | dado + motor / arte 0 / pago 0 |
| | Estado | | `nova` — `divida` não aparece no inventário. Os 24 `favoresEncontros` do legado são favores de rua, não uma palavra fiada. |

**Linha para `ideias.md`.**

`| Conta da palavra | dívida-linguística (receita nova; ideias.md do vault não lido) | hug / padaria; cobrança opcional yilmaz | escrita | dado + motor / arte 0 / pago 0 | vocab.ts, storylets, relógio | nova |`

**Fatia de 1 dia.** `src/core/rotina-viva.ts` + `src/core/rotina-viva.test.ts` + uma def em `src/content/freiburg-rotinas.ts` com termo que já passe em `revSemPalavra` (existe no lexicon). Testes: A1/A2/B1 no mesmo id; acerto sem ajuda quita e marca `recuperou`; glosa não quita; produção errada devolve `segue: true` e mantém a flag da dívida; simular "não jogou o dia" não chama `errou` nem mexe afinidade; teclado com modalidade `fala` é rejeitado.

---

## 2. Vitrine sem legenda

**Fantasia.** A banca da Yilmaz de manhã (`periodo:manha`) troca o que está na frente: fruta, saco, pão. Não há português no vidro nem no caixote. O herói escreve o que leva. Se acerta, sai aquilo. Se erra o nome, ela põe a outra coisa na sacola, olha o que ele apontou e diz a forma certa — o caminho torto, não a tela de erro. Antes de ir embora, uma segunda produção troca o item. A compra existe nos dois casos.

**Por que só este jogo.** O enunciado é o estoque e o relógio, não um cartão cloze. `semGlosa` hoje é nó de diálogo; encomenda hoje é carta com duas opções desenhadas. Aqui não há carta: o prop é a pergunta. Pessoa fluente continua fazendo compra de manhã.

**Premissa.**

1. Wanderbuch: nada no acerto comum. Se o caminho torto aconteceu, um rabisco do que saiu na sacola ("levei o outro").
2. A Yilmaz lembra o item trocado. Não há mestre de rank. Quem aproxima é a feirante, que no dia seguinte coloca na frente o item da vez passada.
3. O herói leva o item com procedência (cidade, NPC, manhã), utilidade de sempre. Não leva lição.

**Laço pedagógico.**

- Modalidade: `escrita`. O objeto não é texto, então não é `leitura`. Sem mp3 obrigatório. Se a reformulação dela tiver clip já pago (o acervo de `yilmaz-hallo` / falas ao passar), o clip toca como cor; a prova continua a escrita, salvo uma def separada de `escuta` que esconda o texto.
- i+1: A1, só o objeto (arte vetorial já permitida em encomenda/descoberta, ou o modelo da banca) e uma palavra. A2, `Ich hätte gern …`. B1, quantidade ou recusa curta, ainda sob o teto de 24 palavras, sem glosa na banca. Apoio visual some no B1; o pedido de glosa continua disponível e desce para exposição.
- Demonstrado: o item certo na primeira produção limpa. Exposição: seta no objeto, glosa, ou escolher o nome numa lista.
- Erro: sacola "errada", reformulação, `errou` só nessa palavra, jogador segue na praça. Palpite antes de qualquer português (Potts e Shanks, 2014).

**Portabilidade.** `kind: 'vitrine'`. O relógio escolhe o estoque entre termos **já devidos ou já vistos** — no máximo os 2 de `REV_POR_DIA` — e, se a fila estiver vazia, um termo antigo do lexicon da banca, para o lugar não ficar mudo nem virar prova. Portas: `roux` (pão), `tanaka` (balcão), `nadia` (souk), `laobai` (roujiamo), `niamh` (pão em Moore Street). Eixo `rotinas`. Arte: reuso de prop; sem modelo novo.

**Auto-crivo.**

| Item | Crivo |  | Como |
| --- | --- | --- | --- |
| 1 | O idioma muda a ação? | sim | A palavra decide o que entra na sacola. |
| 2 | Fluente ainda jogaria? | sim | É a compra da manhã. |
| 3 | Situação, sem trilho nem `if` de pessoa? | sim | Estoque é lista no dado. `quando` é flag de relógio. |
| 4 | Prova honesta? | sim | Escrita. Seta e glosa não contam. |
| 5 | Zero API paga? | sim | Sem áudio novo. |
| 6 | Faltar nunca pune? | sim | A manhã seguinte só oferece de novo. |
| 7 | Pouco texto? | sim | Objeto e uma lacuna. |
| 8 | Reusa o que existe? | sim | Relógio, lexicon, arte de prop já descrita em encomendas. Não é nó `*_ohne`. |
| 9 | Motivo de voltar? | sim | O estoque muda com `periodo` e com a fila. |
| | Custo | | dado + motor / arte 0 / pago 0 |
| | Estado | | `nova` — `placa` 0 no inventário; placas atuais de Freiburg levam `pt` no dado. |

**Linha para `ideias.md`.**

`| Vitrine sem legenda | cena-no-objeto (receita nova; ideias.md do vault não lido) | yilmaz / banca, periodo:manha | escrita | dado + motor / arte 0 / pago 0 | relógio, lexicon, REV_POR_DIA | nova |`

**Fatia de 1 dia.** A mesma peça `rotina-viva` com `kind: 'vitrine'` e duas entradas de estoque em `freiburg-rotinas.ts`. Testes: manhã resolve estoque A, tarde não usa essa def; produção A entrega flag do item A; produção B entrega o item B e a flag de caminho torto com `segue: true`; ajuda não marca demonstrado; fila vazia ainda resolve um termo de fallback sem exigir `rev:`.

---

## 3. Prova no meio da fila

**Fantasia.** O herói já está comprando. No meio do preço, a Hug (ou a Niamh, o Henri, a Mei, a Zeinab, o Liushifu) enfia uma pergunta que ninguém anunciou: o nome do que está no balcão, o portão, o troco. Não há selo "desafio" nem cena de `provaElo`. Acertar muda um detalhe já da rotina (o troco certo, a porta lateral, o embrulho). Errar: ela mesma completa a forma, sorri, e a compra termina no preço normal. No máximo uma prova dessas por dia real na cidade, e ela não consome os 2 slots de `rev:`. Se as duas disparariam, a prova espera.

**Por que só este jogo.** A prova é um storylet de prioridade alta **por baixo** de uma atividade que já é o objetivo (comprar, atravessar, esperar). O jogador não entrou num modo exame. A surpresa não vem com banner; o prêmio anunciado é que corroeria a vontade (Deci, Koestner e Ryan, 1999). Fluente topa o bate-papo porque a fila é real.

**Premissa.**

1. Wanderbuch: sem carimbo. Se acertou de primeira, dias depois um vizinho comenta — isso pode virar dedicatória curta, nunca medalha de elo.
2. O morador da fila lembra o dia em `npcMemory.tags` (`provou-sozinho` ou `eu-disse`). Não é o examinador do elo.
3. O herói leva a tag e, se o efeito foi um desconto já previsto em `priceDelta`, o centavo. Leva também a frase, que outro morador pode cobrar como reutilização (mecânica 5), não como lição.

**Laço pedagógico.**

- Modalidade declarada na def: `escrita` na fatia (lacuna no balcão). `leitura` só se a pergunta estiver num papel já visível. `escuta` só com `clipId` real e com o texto escondido até a resposta ou até o pedido de repetir. Sem clip, essa variante não existe.
- i+1: o mesmo beat. A1, uma palavra que já apareceu na cidade (reencontro, não estreia; teto de palavras novas da `jogo-aprender`). A2, um bloco de balcão. B1, a implicação (qual embrulho, qual portão) sem a palavra-alvo na pergunta.
- Demonstrado: primeira resposta certa, sem ajuda, no canal declarado. Exposição: ela completa sozinha, ou o herói pede para repetir / ver o português.
- Erro: reformulação na fala seguinte, compra concluída, sem rebaixa de elo, sem trava da praça. Pode haver outra prova noutro dia; a do mesmo dia não insiste.

**Portabilidade.** `kind: 'prova'`. Condição de storylet: atividade de superfície aberta (flag de balcão já existente, ex. `padaria`) e `quando` opcional. Sorteio determinístico com seed do dia (`diaDe` em `relogio.ts`) para o mesmo save não mudar a prova no reload. Portas: `hug`, `henri`, `mei`, `zeinab`, `liushifu`, `niamh`. Eixo `rotinas`. Não substitui `provaElo`.

**Auto-crivo.**

| Item | Crivo |  | Como |
| --- | --- | --- | --- |
| 1 | O idioma muda a ação? | sim | Acerto muda troco, porta ou embrulho. Erro segue o preço cheio, sem multa. |
| 2 | Fluente ainda jogaria? | sim | É conversa de fila, não exame. |
| 3 | Situação, sem trilho nem `if` de pessoa? | sim | Prioridade de storylet + tag `rotina`. |
| 4 | Prova honesta? | sim | Canal declarado. Repetir áudio seria exposição, e só se houver mp3. |
| 5 | Zero API paga? | sim | Falas pré-escritas. |
| 6 | Faltar nunca pune? | sim | Fora da praça, a prova não existe e não falha. |
| 7 | Pouco texto? | sim | Uma pergunta no meio de uma cena que já estava aberta. |
| 8 | Reusa o que existe? | sim | Storylets, `diaDe`, memória. Não é `provaElo` nem linha `rev:`. |
| 9 | Motivo de voltar? | sim | O morador lembra; o beat pode voltar noutro dia, sem ofensiva. |
| | Custo | | dado + motor / arte 0 / pago 0 |
| | Estado | | `nova` |

**Linha para `ideias.md`.**

`| Prova no meio da fila | prova-na-rotina (receita nova; ideias.md do vault não lido) | hug / balcão (e os cinco pares) | escrita | dado + motor / arte 0 / pago 0 | storylets, relógio, pedagogia.ts | nova |`

**Fatia de 1 dia.** Def `kind: 'prova'` ligada à flag `padaria`, mais testes: no máximo 1 id por `diaDe`; o slot `rev:` continua 2; acerto grava tag e evidência; erro grava reformulação com `segue: true` e não mexe no elo; segundo reload no mesmo dia devolve a mesma prova (seed); dia sem visita não grava tentativa.

---

## 4. Ronda do relógio

**Fantasia.** De manhã a padaria, de tarde outro balcão. O lugar abre porque o relógio do aparelho diz `periodo:manha` ou `periodo:tarde`, não porque um cartão venceu. Nos dois pontos do dia cabem, no máximo, as palavras que `sortearRev` já escolheria (`REV_POR_DIA = 2`). A Yilmaz pesa a fruta e usa a palavra como quem usa, sem dizer "revisão". Se ninguém deve palavra, a banca vende assim mesmo. Se o herói não aparece, a fila de `vocab.ts` fica onde estava.

**Por que só este jogo.** A revisão espaçada deixa de ser encontro marcado com NPC (formato `revisao/1` do legado, 8 perfis) e deixa de ser fala `if: rev:` dentro da conversa. O lugar físico é que puxa a palavra devida, com o teto que já impede a cidade de virar lição. Fluente compra sem perceber o agendamento.

**Premissa.**

1. Wanderbuch: nenhum carimbo de revisão. O elo, se a evidência for limpa, sobe pelo caminho que já existe — esta ronda não tem cena de promoção.
2. O morador do turno lembra só que aquela forma voltou na banca dele (`tags`), não um "acertou a lição".
3. O herói leva o intervalo atualizado da palavra (`recuperou` ou `errou`) e nada mais. Não leva castigo por ter faltado à feira.

**Laço pedagógico.**

- Modalidade: `escrita` na fatia (a palavra entra no pedido real). `leitura` se o termo estiver só na placa do preço, sem produção. Misturar os dois no mesmo crédito é proibido: a def escolhe um.
- i+1: A1, a palavra devida sozinha, objeto à vista. A2, a palavra dentro do bloco do ofício desse morador. B1, a palavra não está na fala dele; o herói é que a põe. São reencontros: não estreiam termo (item 3 da `jogo-aprender`).
- Demonstrado: produção limpa na primeira tentativa → `recuperou`, e o intervalo da fila anda (1 → 2 → 4…, como `vocab.ts` já faz). Exposição: glosa ou chip → `reconheceu-assistido`, intervalo **não** anda. Ausência: nenhum dos dois.
- Erro: ele repete a forma na frase seguinte, a venda acaba, `errou` repõe `due` agora. A banca não expulsa.

**Portabilidade.** `kind: 'ronda'`. O resolver chama a lógica de `sortearRev` (ou a lista já sorteada no save do dia) e só então ata a palavra a um `lugar` com `quando`. Cidades sem nenhuma fala `rev:` escrita continuam com a ronda em fallback de lexicon, senão o eixo nunca sairia de Freiburg/Strasbourg — e esse fallback é **exposição de uso**, não uma palavra nova na fila, até o autor escrever a fala. Não usar a flag global `feira` fora de Freiburg. Eixo `rotinas`.

**Auto-crivo.**

| Item | Crivo |  | Como |
| --- | --- | --- | --- |
| 1 | O idioma muda a ação? | sim | A forma certa entra no pedido; a errada muda o peso da conversa, não o direito de comprar. |
| 2 | Fluente ainda jogaria? | sim | Com a fila vazia, é só a banca. |
| 3 | Situação, sem trilho nem `if` de pessoa? | sim | Turnos são dados com `periodo:*`. |
| 4 | Prova honesta? | sim | Um canal por def. Ajuda não avança intervalo. |
| 5 | Zero API paga? | sim | Sem FSRS novo e sem rede. O legado tinha FSRS; aqui não se porta o algoritmo, só o hábito de reencontrar. |
| 6 | Faltar nunca pune? | sim | Não chama `errou`. Não encolhe intervalo. |
| 7 | Pouco texto? | sim | A palavra cabe no que a banca já ia dizer. |
| 8 | Reusa o que existe? | sim | `sortearRev`, `REV_POR_DIA`, `vocab.ts`, relógio. |
| 9 | Motivo de voltar? | sim | Outro período, outra banca, a mesma fila. |
| | Custo | | dado + motor / arte 0 / pago 0 |
| | Estado | | `portar (legado)` — o item `revisao-espacada-enredo` já é revisão dentro do enredo. A evolução é o lugar e o relógio, não outra cena de reencontro. |

**Linha para `ideias.md`.**

`| Ronda do relógio | ronda-do-relogio (evolui revisao/1; ideias.md do vault não lido) | yilmaz + hug / manhã e tarde | escrita | dado + motor / arte 0 / pago 0 | rev.ts, vocab.ts, relógio | portar (legado) |`

**Fatia de 1 dia.** Testes com relógio injetado: 9h ata no máximo 2 termos de uma fila fictícia à banca da manhã; 15h ata o que sobrou à outra; terceiro termo não aparece; pular de 9h para o dia seguinte sem `avaliar` deixa `intervaloDias` e `due` iguais; `reconheceu-assistido` não multiplica o intervalo; `recuperou` multiplica como `vocab.ts` já especifica.

---

## 5. Recado de balcão

**Fantasia.** A Yilmaz entrega um cesto e uma frase só. A Hug precisa ouvir essa frase para abrir o saco das frutas — não um pacote rastreado, uma fala. No caminho o herói escreve o recado. Se dois vizinhos querem frases diferentes (a Hoda manda um recado ao Sayyid; o Sayyid tinha pedido outro), as duas quitam o favor: muda a tag de memória, não o acesso à rua (faísca 8). Xi'an já tem capítulos de recado (`sujing`, `fangli`); esta peça não os reescreve.

**Por que só este jogo.** Encomenda carrega bem entre cidades, com balcão e duas opções. Aqui o payload é uma produção no livro, de um morador a outro, no mesmo dia, muitas vezes na mesma cidade. O grau `reutilizacao` (outro contexto) é que aplica o efeito. Repetir a frase da origem com o chip fica em `apoio` e o saco não abre. Fluente entrega recado o tempo todo.

**Premissa.**

1. Wanderbuch: a frase na margem, com o nome de quem mandou e de quem recebeu. Não é carimbo.
2. Os dois lembram. Origem: "ele levou". Destino: "ele disse" ou "ele trouxe o cesto e eu completei a frase".
3. O herói leva a tag `recado:<id>` e, se quiser viajar, a mesma frase como pista social — não como passagem. A cidade seguinte não exige esse recado.

**Laço pedagógico.**

- Modalidade: `escrita` ao entregar. A origem pode ter sido `leitura` (bilhete curto) ou `escuta` (clip já existente, texto escondido). Os canais não se somam: cada passo declara o seu. Ouvir e depois copiar o chip = exposição nos dois.
- i+1: A1, a frase pronta de no máximo 9 palavras, um bloco que serve amanhã ("Die Erdbeeren sind da" é exemplo de forma, não cópia fechada: o autor confirma no lexicon com `npm run lexico` antes de virar dado). A2, um encaixe (a fruta muda). B1, o herói escolhe o registro (direto ou educado) e os dois moradores reagem diferente, os dois caminhos válidos.
- Demonstrado: produção própria no destino, sem ajuda, e o contexto é outro (`jaDisseEmOutroContexto` em `livro.ts`). Exposição: chip, glosa, ou entregar o cesto calado (o destino entende pelo objeto e repete a frase).
- Erro: o destino reformula, fica com o cesto, flag `recado:exposto`. O favor continua aberto. Dá para voltar. Ninguém fica ofendido em número: afinidade não cai.

**Portabilidade.** `kind: 'recado'`. Campos `deNpc`, `paraNpc`, `termo`, `producoes` por nível. O motor olha ids. Pares-modelo: Yilmaz→Hug; Roux→Théo; Tanaka→Haruto; Hoda→Sayyid (os dois querem coisas diferentes — duas defs, o herói entrega uma); Laoma→Sujing só se não colidir com `jiaren:recado`; Niamh→Aoife. Eixo `rotinas` conta a def, não o capítulo antigo de Xi'an.

**Auto-crivo.**

| Item | Crivo |  | Como |
| --- | --- | --- | --- |
| 1 | O idioma muda a ação? | sim | A frase abre o saco. O cesto sozinho só gera reformulação. |
| 2 | Fluente ainda jogaria? | sim | É favor de vizinho. |
| 3 | Situação, sem trilho nem `if` de pessoa? | sim | Par de ids no dado. Convive com a compra. |
| 4 | Prova honesta? | sim | Escrita na entrega. Chip = apoio. Escuta só com mp3 no passo de origem. |
| 5 | Zero API paga? | sim | Frase pré-escrita. |
| 6 | Faltar nunca pune? | sim | O cesto pode esperar. Sem ofensa numérica. |
| 7 | Pouco texto? | sim | Uma frase sob o teto do nível. |
| 8 | Reusa o que existe? | sim | Livro (graus), memória, flags. Não é `encomendas.ts`. |
| 9 | Motivo de voltar? | sim | Favor aberto e dois moradores que lembram. |
| | Custo | | dado + motor / arte 0 / pago 0 |
| | Estado | | `nova` — `recado` 0 no inventário. Capítulos de Xi'an continuam como estão. |

**Linha para `ideias.md`.**

`| Recado de balcão | favor-linguístico (receita nova; ideias.md do vault não lido) | yilmaz → hug / praça | escrita | dado + motor / arte 0 / pago 0 | livro.ts, storylets; não reescrever sujing | nova |`

**Fatia de 1 dia.** Uma def de recado e testes: entrega com produção limpa em outro `npc` marca efeito e grau de reutilização; a mesma frase com chip no mesmo morador da origem fica em apoio e não abre o saco; os dois destinos (faísca 8) completam sem se excluir; erro traz `segue: true`; não visitar ninguém não altera afinidade.

---

## 6. Alto-falante de um fôlego

**Fantasia.** Perto da banca, o herói ouve uma frase que já existe em mp3 (as falas ao passar da Yilmaz, ou o equivalente já pago da cidade). Não há legenda. Ele caminha até o caixote certo. Se erra o caixote, um gesto aponta e a frase pode tocar de novo: o segundo toque já não é prova. A estação continua no lugar; a dica da tela de trem (#595) continua só exposição e não entra nesta conta. Se a cidade não tiver o arquivo, o alto-falante não existe — a praça sim.

**Por que só este jogo.** `ao-passar` hoje traz `de` e `pt` no dado: é clima, não escuta. A dica da baldeação é texto de espera. Aqui a prova é o passo até o objeto, com o texto escondido, e só na primeira vez sem repetir. Fluente usa o aviso para achar a fruta. Quem não ouve bem pede repetir e segue a vida, sem "perdeu o trem": a viagem nem está em jogo neste beat.

**Premissa.**

1. Wanderbuch: nada. Escuta não vira carimbo.
2. O morador não "corrige o exame". Se o herói acerta o caixote, a Yilmaz só segue o pregão. A memória pode guardar `ouviu-sozinho`.
3. O herói leva, no perfil, evidência de `escuta` daquele `clipId` — ou exposição, se pediu texto ou replay. Não leva áudio novo.

**Laço pedagógico.**

- Modalidade: `escuta`, condicionada a `clipId` cujo arquivo o manifesto marca presente. Sem arquivo a def é inválida (não vira `leitura` disfarçada). Pedir legenda ou "de novo" = assistência `repetir` / `glosa` = exposição. Não há estreia de palavra nesse áudio (regra da `jogo-aprender`: escuta sem palavra estreante).
- i+1: A1, uma frase já ouvida na cidade, dois caixotes possíveis (gesto basta). A2, a frase distingue um detalhe (qual fruta). B1, a frase não nomeia o caixote; o herói infere. Os três usam o **mesmo** mp3, para não gravar nada.
- Demonstrado: primeiro deslocamento ao alvo certo, sem legenda e sem replay. Exposição: qualquer ajuda, ou acerto depois do replay.
- Erro: o alvo errado não tranca o certo. Alguém aponta. `errou` não se aplica a "passo no mapa" a menos que a def tenha produção escrita; nesta fatia o erro espacial é exposição do clip, não `errou` na fila, para não punir um clique torto como lapsos de vocabulário. A frase certa reaparece na boca do morador se ele já tiver essa fala escrita.

**Portabilidade.** `kind: 'alto-falante'`. O dado aponta `clipId` + dois `lugar` (certo e torto). O motor recebe um mapa `clipId → boolean` montado fora, a partir do manifesto; não lê disco nem rede. Cidades: só entra quem já tem mp3 de morador. Onde não houver, a meta desse kind fica em zero sem falhar o check da cidade. Eixo `rotinas` conta somente def com clip presente. Arte 0, pago 0: proibido gerar voz para "completar" a cidade.

**Auto-crivo.**

| Item | Crivo |  | Como |
| --- | --- | --- | --- |
| 1 | O idioma muda a ação? | sim | A frase decide o caixote. O outro caixote é o caminho torto. |
| 2 | Fluente ainda jogaria? | sim | É um aviso de banca. |
| 3 | Situação, sem trilho nem `if` de pessoa? | sim | Um spot a mais na praça que já existe. |
| 4 | Prova honesta? | sim | Sem mp3 não há beat. Legenda ≠ escuta. Replay ≠ demonstrado. |
| 5 | Zero API paga? | sim | Clip já no repositório. |
| 6 | Faltar nunca pune? | sim | Sem o jogador, ninguém marca falta. |
| 7 | Pouco texto? | sim | Texto nenhum até a ajuda. |
| 8 | Reusa o que existe? | sim | Mp3 de `ao-passar` ou do manifesto da cidade. Não é `dicas-estacao`. |
| 9 | Motivo de voltar? | sim | Outro período pode tocar outra fala já gravada, se o dado tiver. |
| | Custo | | dado + motor / arte 0 / pago 0 |
| | Estado | | `nova` — os mp3 estão no inventário como acervo, não como prova de passo. |

**Linha para `ideias.md`.**

`| Alto-falante de um fôlego | escuta-de-um-folego (receita nova; ideias.md do vault não lido) | yilmaz / banca | escuta | dado + motor / arte 0 / pago 0 | manifesto de voz já pago, ao-passar | nova |`

**Fatia de 1 dia.** Testes com mapa de clip falso: presente + alvo certo na primeira vez → evidência `escuta` demonstrada; replay antes do passo → exposição; clip ausente → `avaliar` rejeita e não cria evidência; pedir `pt` → exposição; nenhuma asserção abre arquivo de áudio nem rede.

---

## 7. Porta dos fundos

**Fantasia.** A oficina do Joris tem a porta da rua, sempre aberta para a conversa normal, e uma porta lateral. Na lateral não há tradução: um risco de giz, uma ferramenta, o barulho da plaina. A frase certa — uma que o herói já viu na cidade — encosta a porta. A frase errada: alguém responde pela fresta com a forma certa e a porta fica como estava. A entrada principal não some. Em Strasbourg é a porta do forno da Roux; em Kyoto, a oficina do Haruto; no Cairo, o lado da banca da Amira; em Xi'an, os fundos da Fangli; em Dublin, os fundos da livraria do Seamus.

**Por que só este jogo.** Descoberta pede para achar um marco a partir de uma pista. Aqui o herói já está na porta. A língua é a chave, e a fachada continua servindo quem não tem a frase (faísca 9). O que ele escreve decide se a tag de "dentro" existe depois (faísca 10): outro storylet pode notar, sem trilho obrigatório. Fluente pede para entrar porque quer ver a oficina, não porque um módulo mandou.

**Premissa.**

1. Wanderbuch: se entrou, uma linha do mestre na margem ("viste a oficina"), não um elo.
2. O Joris lembra que a porta lateral abriu. Se só houve fresta, lembra a reformulação. Afinidade não cai.
3. O herói leva a tag `porta:<lugar>` e uma frase que o mestre da próxima cidade reconhece como jeito de pedir a entrada dos fundos — pista social, viagem continua sem ela.

**Laço pedagógico.**

- Modalidade: `escrita` na fatia. `leitura` apenas se o giz for a prova (ler e agir), em def separada, sem produção. `escuta` não entra nesta porta enquanto não houver mp3 da frase: não se inventa o som da plaina como voz.
- i+1: A1, a palavra já conhecida e o objeto (a ferramenta). A2, o bloco de pedir para entrar (`Ist hier noch frei?` é modelo de bloco da skill; a porta usa o bloco equivalente já ensinado na cidade, não uma estreia). B1, a frase não está no giz; o herói a produz a partir do ofício. Glosa sob demanda = exposição, porta não abre.
- Demonstrado: primeira produção limpa abre e grava a flag. Exposição: glosa, chip, ou a frase dita por ele através da fresta.
- Erro: fresta, reformulação, `segue: true`, porta principal intacta, nova tentativa noutro momento do mesmo dia ou depois. Sem contador de vidas.

**Portabilidade.** `kind: 'porta'`. Campos `lugar`, `frase`, `efeitoAcerto.flag`, `entradaPrincipal` (spot que nunca é desligado). O resolver não sabe o nome do ofício. Eixo `rotinas`. Arte 0: a "porta" pode ser um spot `kind` já usado (`placa` ou `balcao`) com rótulo curto, sem malha nova, até o dono querer modelo.

**Auto-crivo.**

| Item | Crivo |  | Como |
| --- | --- | --- | --- |
| 1 | O idioma muda a ação? | sim | A frase abre a lateral. Sem ela, a rua segue pela porta da frente. |
| 2 | Fluente ainda jogaria? | sim | Entrar na oficina é curiosidade, não exercício. |
| 3 | Situação, sem trilho nem `if` de pessoa? | sim | Spot opcional ao lado de um NPC já existente. |
| 4 | Prova honesta? | sim | Escrita. Sem mp3, sem fingir escuta. |
| 5 | Zero API paga? | sim | Sem áudio novo e sem modelo pago. |
| 6 | Faltar nunca pune? | sim | A porta da frente não depende desta. |
| 7 | Pouco texto? | sim | Giz de uma palavra ou um bloco. |
| 8 | Reusa o que existe? | sim | Spot, flags, lexicon. Não é descoberta de mapa. |
| 9 | Motivo de voltar? | sim | A lateral continua fechada até a frase, sem prazo. |
| | Custo | | dado + motor / arte 0 / pago 0 |
| | Estado | | `nova` |

**Linha para `ideias.md`.**

`| Porta dos fundos | frase-chave-do-lugar (receita nova; ideias.md do vault não lido) | joris / oficina | escrita | dado + motor / arte 0 / pago 0 | storylets, spots, lexicon | nova |`

**Fatia de 1 dia.** Uma def `kind: 'porta'` em `freiburg-rotinas.ts`. Testes: produção limpa liga só a flag lateral; erro não desliga a entrada principal e devolve reformulação; glosa não liga a flag; segundo acerto no mesmo dia não duplica evidência demonstrada (intervalo de elo, se alguém somar depois, continua sendo o de `elos.ts` — a fatia não soma elo sozinha); A1/A2/B1 compartilham o id.

---

## As sete juntas

| # | Nome | Kind | Canal da fatia | Estado | Faísca |
| --- | --- | --- | --- | --- | --- |
| 1 | Conta da palavra | `divida` | escrita | nova | volta que alguém nota |
| 2 | Vitrine sem legenda | `vitrine` | escrita | nova | 3, erro vira cena; 10, o nome muda o item |
| 3 | Prova no meio da fila | `prova` | escrita | nova | surpresa sem banner |
| 4 | Ronda do relógio | `ronda` | escrita | portar (legado) | reencontro no lugar |
| 5 | Recado de balcão | `recado` | escrita | nova | 8, dois moradores |
| 6 | Alto-falante de um fôlego | `alto-falante` | escuta | nova | palpite antes do texto |
| 7 | Porta dos fundos | `porta` | escrita | nova | 9 e 10 |

Distintas de propósito: dívida é o que o herói deve; recado é o que ele carrega para outro; vitrine escolhe objeto; porta escolhe acesso; prova é um beat não anunciado dentro de compra; ronda é a fila espaçada amarrada ao relógio; alto-falante é a única escuta, e só com arquivo real.

Nenhuma usa API paga, nenhuma tranca por CEFR, nenhuma pune ausência, nenhuma registra teclado como `fala`.

## Fora desta parte

- Não registrar no vault (isso é o crivo, com o sim do dono).
- Não criar `src/core/rotina-viva.ts`, nem o eixo `rotinas`, nem dado de cidade.
- Não escolher a finalista.
- Frases de exemplo não são cópia fechada: antes de virarem nó, `npm run lexico` e a régua da `jogo-aprender`.
