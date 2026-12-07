# Evidências · issue #544 — Cairo · conversa livre 4 → 6 (Ḥasan + Dr. Tarek)

Parte t1 da missão #541. Branch `agente/544-adicionar-hasan-e-o-6o-morador-dr-tarek`.
Sem navegador, sem API paga: tudo verificado por código, testes determinísticos e números.

## Metas (antes → depois)

| eixo | antes (`main`) | depois |
|---|---|---|
| moradores na conversa livre (`conversa`) | 4 / 6 | **6 / 6 ✓** |
| moradores com corpo do elenco (`npcs`) | 5 / 10 | **6 / 10** |
| área caminhável | 4416 m² | 4416 m² (inalterado) |
| interiores visitáveis | 1 / 3 | 1 / 3 (inalterado) |

Demais eixos inalterados. `npm run metas -- cairo --eixo conversa --minimo 6` sai **0**
(`6 / 6 ✓ bateu, pare aqui`). Saída completa em [`metas-depois.txt`](metas-depois.txt).

## Portões (todos verdes)

- `npm run check` → exit **0** · 159 arquivos / **2748 testes** verdes (tsc + vitest + peso + currículo + validar-entrega + escala).
- `npm run build` → exit **0**.
- `npm run lexico` → exit **0** (palavras novas صيدلية/دوا/بنك com ≥3 aparições por nível).
- `npm run curriculo -- --checar` → exit **0** (matriz regenerada, `arz-2026.12.3`).
- Conjunto de aceite (`src/core/conversa`, `cairo.test.ts`, `cairo-moradores-5.test.ts`, `saydaliyya.test.ts`, `curriculo.test.ts`, `server/app.test.ts`, `src/render/elenco.test.ts`) → **14 arquivos / 431 testes** verdes ([`testes-aceite.txt`](testes-aceite.txt)).

## O que entrou

- **6º morador `tarek`** (Dr. Tarek, دكتور طارق), farmacêutico na calçada leste `(3.2, -32)`, entre a banca da
  Nadia `(3.2, -21)` e o Sabil-Kuttab de Katkhuda `(3.4, -40)`. Corpo `base_old` (idoso, 1,72 m), distinto dos
  outros 5 e fora do pool da multidão; **zero `.glb` novo`.**
- **Cena `cairo-saydaliyya.ts`** (2 nós, A1/A2/B1): Módulo 6.2 (`arz.can.perguntar-por-servicos`, `arz.gram.fih`)
  e Módulo 8.1 (`arz.can.falar-do-trabalho`). Errada plausível no índice 0 com reformulação; curiosidade `info`;
  saída `fechar` com `set: ['tarek:saydaliyya']`, `reward { xp: 10, friend: 'Dr. Tarek', stat: { cultura: 1 } }`, sem item.
  Consequência `if: 'hasan:minen'` (o Ḥasan contou que o herói é brasileiro; encontro às dez).
- **Fichas `HASAN` e `TAREK`** em `conversa/cairo.ts`: cadências da cidade fecham **2/2/2**
  (contadores sayyid+salma, perguntadores nadia+hasan, lacônicos karim+tarek); encontro simétrico
  `hasan ↔ tarek` às **10h**; nenhum dos dois vende (só o sayyid vende شاي por 150).
- **Currículo `arz-2026.12.3`**: 8 itens `arz.lex.*` novos (ordens 6012–6019) + variantes latinas realistas dos
  can-dos (`fein`/`feen` para onde-fica; `ala tul`, `fi saydaliyya hina`, `bitishtagal eh` etc.).
  **4 unidades** `arz-a1-08..11` (Ḥasan: Módulos 5.1/6.1; Dr. Tarek: 6.2/8.1). Percurso `01 → 11 → null`
  avançável em árabe **e** em latim realista.
- Na matriz, `perguntar-por-servicos`, `gram.fih` e `falar-do-trabalho` passam de `falta`/`só ouve` a **`ouve e diz`**.

## Verificações de conteúdo (testes determinísticos)

- **Hash SHA-256 de `hasan`/`sayyid` intacto** (`cairo-moradores-5.test.ts:468`): os dois antigos e suas cenas
  não mudaram; o teste agora confere os 5 primeiros (`.slice(0, 5)`) e `npcs >= 5`.
- **Romanização cairotina exata no A1** (ج = g, ق = ʾ, ع = ʿ, ح = ḥ, ش = š, خ = x), mesmo número de frases;
  **A2/B1 sem `«»` nem diacríticos**. Dicionário árabe ↔ romanização com 80+ conferências por nível.
- **Sonda `sayFree`**: variações naturais (harakat, sem hamza, ة→ه, espaçamento, pontuação, يا طارق, لو سمحت)
  avançam nos 3 níveis sem disparar o reply de erro; produção própria real (`producaoPropria`) em cada nível.
- **Posição caminhável**: folga 0,8 m, 1,8 m da parede leste, ≥7 m de todos os NPCs, ≥8 m dos pontos da multidão,
  fora da reta `start → hasan → sayyid` do robô; `walkingRoute` alcança.
- **Zero falso positivo em português**: frases PT comuns não casam nenhum `arz.lex.*`.
- **`#335` preservado**: `hasan.curriculo` continua só o que as cenas dele ensinam (a ficha não acrescenta itens).

## Rota para julgamento humano do Caio (preview)

Abrir `?cidade=cairo` e caminhar da estação (`محطة مصر`) para o norte pela Shari' al-Muizz:
Ḥasan `(2, 13)` → ʿAmm Sayyid `(-3.4, 7.4)` → Salma `(-3.2, -7.5)` → Nadia `(3.2, -21)` →
**Dr. Tarek `(3.2, -32)`** → Karim `(-3.2, -35)`. Conferir o corpo/posição do Dr. Tarek na calçada leste
(idoso, `base_old`) e abrir a conversa livre com o Ḥasan e com o Dr. Tarek.

> As vozes do Dr. Tarek são **placeholders** no manifesto (41 clipes, sem MP3). A geração paga (ElevenLabs)
> é do orquestrador/dono, fora deste sandbox. O jogo conversa sem voz gravada (motor local).