# Auditoria de Acervo, Licenças, Catálogos Abertos e Tripo3D — Dublin (#674 · t2 / #681)

Data da auditoria: 07/12/2026 · Escopo: recorte espacial/visual de Dublin (Centro + Connolly Station), kit modular irlandês/georgiano, 3 interiores visitáveis, textura de chão e os 8 marcos aprovados pelo Caio.

---

## 1. Inspeção do acervo local (`public/modelos/`, `public/texturas/`, `acervo/legado-idiomas/`)

| Diretório inspecionado | O que existe | Reaproveitado em Dublin? | Motivo |
|---|---|---|---|
| `public/modelos/` | Marcos/casas de Freiburg, Strasbourg, Kyoto e Xi'an; móveis de interiores alemães/alsacianos/japoneses/chineses; 4 figurantes rigados (`fig_estudante.glb`, `fig_senhora.glb`, `fig_turista.glb`, `fig_trabalhador.glb`) e pacotes de animação `anim/*.glb` | **Sim (apenas os 4 corpos rigados de personagens)** | Zero arquitetura emprestada de outras cidades (evita enxaimel alemão ou telhado alsaciano em Dublin); os 4 figurantes já pagos e validados servem aos 3 figurantes de multidão e aos 3 NPCs internos com zero 404 e zero custo novo. |
| `public/texturas/` | 5 chãos CC0 do Poly Haven (`chao_freiburg.jpg` a `chao_cairo.jpg`), `chao_paralelepipedo.jpg`, mapas normais de água e mosaicos de Freiburg | **Sim (`agua_normal1.jpg`, `agua_normal2.jpg`) + novo chão próprio `chao_dublin.jpg`** | Cada cidade exige calçamento próprio; adicionado `chao_dublin.jpg` (Poly Haven `granite_tile_04`, CC0 1.0, 1024×1024, 218 KB). |
| `acervo/legado-idiomas/` | 16 GLBs CC0 de Quaternius/Kenney (personagens low-poly, árvores, carros, fonte, `stadtarchiv.glb`) e 14 texturas PBR 512 px CC0 do Poly Haven (`brick`, `cobble`, `grass`, `plaster`, `roof`) em `manifesto.json` (261 itens) | **Não (nenhum marco irlandês/georgiano presente)** | O legado não possui pubs, fachadas georgianas, pontes em arco nem marcos de Dublin. |

---

## 2. Pesquisa em catálogos externos abertos (CC0, CC-BY, MIT)

Pesquisa executada via APIs públicas em 07/12/2026 (Poly Haven API, Sketchfab Data API v3 com filtro `downloadable=true`, Wikimedia Commons para referências arquitetônicas verificadas por HTTP 200). **Regra aplicada:** nenhum asset com licença NC, extração/rip de jogos ou licença proprietária/não-redistribuível foi incorporado.

### 2.1. Texturas (Poly Haven — CC0 1.0)
- **Selecionada e incorporada:** `granite_tile_04` (*Granite Tile 04*, autor **Amal Kumar**, CC0 1.0, 2 m × 2 m, https://polyhaven.com/a/granite_tile_04) → baixado `granite_tile_04_diff_1k.jpg` (md5 `595d91a7ea4a3c4f9ba63186b070a2a4`, 897 KB) e otimizado com ImageMagick (`-strip -interlace JPEG -sampling-factor 4:2:0 -quality 80`) para `public/texturas/chao_dublin.jpg` (**1024×1024 px, 218 KB / 223.664 bytes**, sha256 `3a3d539b8de12ebdefc91ac844ff8b4a3ef09f547e207e593e707278fde5f592`), registrado em `public/texturas/CREDITOS.md`.
- Candidatas avaliadas e preteridas: `granite_tile_03` (Charlotte Baglioni, 1,05 MB original, aspecto de revestimento de parede), `cobblestone_pavement` (Charlotte Baglioni, já usada no legado HD), `grey_stone_path` (Amal Kumar, pedras irregulares de jardim).

### 2.2. Modelos 3D encontrados no Sketchfab (auditoria de licença, polígonos e estilo)

| Modelo encontrado (Sketchfab) | Autor | Licença | Faces | Decisão | Motivo técnico |
|---|---|---|---|---|---|
| *The Campanile of Trinity College* (`a17a3164...`) | LumiV | CC BY 4.0 | 252.602 | **Não usado** | Fotogrametria 25× acima do teto de 10.000 triângulos; destoaria da estética diorama pintado de Freiburg/Strasbourg. |
| *Dublin: Christ Church Cathedral crypt entrance* (`794f1a03...`) | b-unicycling | CC BY 4.0 | 99.293 | **Não usado** | Apenas entrada da cripta, fotogrametria ~10× acima do orçamento. |
| *Connolly Train Station Clock* (`4eb8a2fa...`) | reencon | CC BY 4.0 | 50.000 | **Não usado** | Apenas o relógio isolado, 5× acima do teto por marco inteiro. |
| *Samuel Beckett Bridge* (`8d44a066...`) | igor.elovikov | **Sketchfab Standard** | 38.224 | **Rejeitado (licença)** | Licença *Free Standard* incompatível com distribuição livre/comercial aberta e 3,8× acima do teto. |
| *The Oval - Cork Pub [Ireland]* (`3c3e8d94...`) | Lost_Gecko | CC BY 4.0 | 2.208 | **Não usado** | Scan fotográfico de pub de Cork (não Temple Bar), estética fotorrealista distinta do diorama pintado, sem vestíbulo transitável compatível com `entrada.ts`, e download da API Sketchfab exige OAuth. |
| *Irish Pub* (`5bb0a707...`) | micahlavigne | CC BY 4.0 | 19.056 | **Não usado** | Quase 2× o teto de 10.000 triângulos e fora da família visual diorama. |
| *Ha'penny Bridge* / *Guinness Storehouse* / *Record Tower* | — | — | — | **Nenhum resultado CC0/CC-BY utilizável** | Sem modelos compatíveis em estilo e orçamento. |

**Conclusão da curadoria:** o **kit modular procedural irlandês/georgiano** (`src/render/irlanda.ts`) + **casca Connolly Station** (`src/render/estacao.ts`) entrega identidade arquitetônica autêntica na mesma linguagem diorama de Freiburg/Strasbourg, com `THREE.LOD`, portas coloridas determinísticas, lanternas integradas ao relógio noturno (`entrance-lantern`), colisões exatas de `entrada.ts` e **≤ 3.222 triângulos por edificação** (menos de 1/3 do limite de 10.000 triângulos).

---

## 3. Auditoria honesta de Tripo3D

- **Verificação realizada no ambiente:**
  - `~/.config/tripo` ausente (`No such file or directory`).
  - Nenhuma variável de ambiente ou credencial Tripo configurada no container descartável do Mission.
  - Por regra de segurança, nenhuma busca alternativa de credenciais nem transação foi tentada.
- **Resultado registrado:**
  - **Gerações Tripo realizadas:** `0`
  - **Créditos Tripo gastos:** `0` (saldo não verificável neste ambiente; **Tripo indisponível neste ambiente**)
  - **Compras / cobranças:** `0`
  - **Autorização do Caio preservada:** intacta (até 1 geração por marco dos 8 aprovados, caso se deseje substituir a casca procedural por `.glb` pintado em execução futura na VPS com cliente Tripo).
  - Nenhum `.glb` fantasma foi declarado em `dublinMapa` ou `ESTACAO_VISUAL_DUBLIN` → **0 requisições 404**.

---

## 4. Tabela consolidada — 8 marcos aprovados, kit georgiano, interiores, chão e elenco

Todas as contagens de triângulos abaixo foram **medidas diretamente nas árvores Three.js reais** geradas por `src/render/irlanda.ts`, `src/render/estacao.ts` e `src/render/interior.ts` (assertadas em `src/render/dublin-visual.test.ts`).

| Item | Status | URL / Origem | Autor | Licença | Atribuição | Triângulos (medidos) | Tamanho em disco | Custo real |
|---|---|---|---|---|---|---|---|---|
| **1. Ha'penny Bridge** | Kit procedural (`ponteDublin`, jogável e transitável) | Ref.: [Wikimedia Commons · Ha'penny Bridge](https://commons.wikimedia.org/wiki/Category:Ha%27penny_Bridge) (HTTP 200) · `src/render/irlanda.ts` | Projeto `jogo-idiomas` | Do projeto | N/A (código próprio) | **3.062** (≤ 10.000) | 0 B (procedural) | US$ 0 / 0 créd. |
| **2. Trinity College / Campanile** | Kit procedural (`porticoDublin`, jogável) | Ref.: [Wikimedia Commons · Campanile](https://commons.wikimedia.org/wiki/Category:Campanile,_Trinity_College,_Dublin) (HTTP 200) · `src/render/irlanda.ts` | Projeto `jogo-idiomas` | Do projeto | N/A (código próprio) | **1.586** (≤ 10.000) | 0 B (procedural) | US$ 0 / 0 créd. |
| **3. Temple Bar (*The Liffey Lantern*)** | Kit procedural (`pubDublin`, jogável + interior #1) | Ref.: [Wikimedia Commons · Temple Bar](https://commons.wikimedia.org/wiki/Category:Temple_Bar,_Dublin) (HTTP 200) · `src/render/irlanda.ts` | Projeto `jogo-idiomas` | Do projeto | N/A (código próprio) | **2.678** (≤ 10.000) | 0 B (procedural) | US$ 0 / 0 créd. |
| **4. Christ Church Cathedral** | Kit procedural (`torreDublin` gótica, silhueta oeste) | Ref.: [Wikimedia Commons · Christ Church](https://commons.wikimedia.org/wiki/Category:Christ_Church_Cathedral,_Dublin) (HTTP 200) · `src/render/irlanda.ts` | Projeto `jogo-idiomas` | Do projeto | N/A (código próprio) | **660** (≤ 10.000) | 0 B (procedural) | US$ 0 / 0 créd. |
| **5. Dublin Castle · Record Tower** | Kit procedural (`torreDublin` cilíndrica, silhueta oeste) | Ref.: [Wikimedia Commons · Record Tower](https://commons.wikimedia.org/wiki/Category:Record_Tower,_Dublin_Castle) (HTTP 200) · `src/render/irlanda.ts` | Projeto `jogo-idiomas` | Do projeto | N/A (código próprio) | **604** (≤ 10.000) | 0 B (procedural) | US$ 0 / 0 créd. |
| **6. Connolly Station** | Kit procedural (`cascaDublin` + kit modular de estação) | Ref.: [Wikimedia Commons · Dublin Connolly](https://commons.wikimedia.org/wiki/Category:Dublin_Connolly_railway_station) (HTTP 200) · `src/render/estacao.ts` | Projeto `jogo-idiomas` | Do projeto | N/A (código próprio) | **2.038** (49 malhas, ≤ 10.000) | 0 B (procedural) | US$ 0 / 0 créd. |
| **7. Guinness Storehouse** | Catalogado (fora do recorte inicial Centro+Estação) | Ref.: [Wikimedia Commons · Guinness Storehouse](https://commons.wikimedia.org/wiki/Category:Guinness_Storehouse) (HTTP 200) — previsto para expansão oeste (Liberties / St James's Gate) | — | — | — | 0 (expansão futura) | 0 B | US$ 0 / 0 créd. |
| **8. Samuel Beckett Bridge** | Catalogado (fora do recorte inicial Centro+Estação) | Ref.: [Wikimedia Commons · Samuel Beckett Bridge](https://commons.wikimedia.org/wiki/Category:Samuel_Beckett_Bridge) (HTTP 200) — previsto para expansão leste (Docklands) | — | — | — | 0 (expansão futura) | 0 B | US$ 0 / 0 créd. |
| **Kit modular georgiano** (`casaGeorgiana`, 14 prédios no mapa) | Kit procedural (portas coloridas, fanlight, sash windows, grades dentro da pegada, chaminés, LOD) | Ref.: [Wikimedia Commons · Doors in Dublin](https://commons.wikimedia.org/wiki/Category:Doors_in_Dublin) & [Merrion Square](https://commons.wikimedia.org/wiki/Category:Merrion_Square) (HTTP 200) · `src/render/irlanda.ts` | Projeto `jogo-idiomas` | Do projeto | N/A (código próprio) | **2.178–3.222** por prédio (≤ 10.000) | 0 B (procedural) | US$ 0 / 0 créd. |
| **George's Street Arcade** | Kit procedural (`galeriaDublin`, jogável + interior #2) | Ref.: [Wikimedia Commons · George's Street Arcade](https://commons.wikimedia.org/wiki/Category:George%27s_Street_Arcade) (HTTP 200) · `src/render/irlanda.ts` | Projeto `jogo-idiomas` | Do projeto | N/A (código próprio) | **866** (≤ 10.000) | 0 B (procedural) | US$ 0 / 0 créd. |
| **Moore Street Market** (4 barracas com toldos) | Kit procedural (`barraca`, motor existente) | `src/render/scene.ts` + `src/content/dublin-mapa.ts` | Projeto `jogo-idiomas` | Do projeto | N/A (código próprio) | **536** por barraca | 0 B (procedural) | US$ 0 / 0 créd. |
| **Interior #1: `dublin-pub-temple-bar`** | Kit procedural de interiores (`src/render/interior.ts`) | `src/content/dublin-interiores.ts` (balcão, lousa, mesa, estante; NPC `aoife`) | Projeto `jogo-idiomas` | Do projeto | N/A | **3.974** (≤ 10.000) | 0 B (procedural) | US$ 0 / 0 créd. |
| **Interior #2: `dublin-arcade-antiquario`** | Kit procedural de interiores (`src/render/interior.ts`) | `src/content/dublin-interiores.ts` (balcão, vitrine de mapas, mesa, quadro; NPC `orla`) | Projeto `jogo-idiomas` | Do projeto | N/A | **3.974** (≤ 10.000) | 0 B (procedural) | US$ 0 / 0 créd. |
| **Interior #3: `dublin-merrion-livraria`** | Kit procedural de interiores (`src/render/interior.ts`) | `src/content/dublin-interiores.ts` (balcão, estante de livros, mesa de chá, quadro; NPC `seamus`) | Projeto `jogo-idiomas` | Do projeto | N/A | **5.918** (≤ 10.000) | 0 B (procedural) | US$ 0 / 0 créd. |
| **Chão de Dublin (`chao_dublin.jpg`)** | Baixado e otimizado (1024×1024 JPEG) | [Poly Haven · Granite Tile 04](https://polyhaven.com/a/granite_tile_04) · sha256 `3a3d539b8de12ebdefc91ac844ff8b4a3ef09f547e207e593e707278fde5f592` | Amal Kumar | **CC0 1.0** | Creditado em `public/texturas/CREDITOS.md` | N/A (textura 1024×1024) | **223.664 B** (218 KB) | US$ 0 |
| **Multidão / NPCs internos** (`fig_estudante`, `fig_senhora`, `fig_turista`, `fig_trabalhador`) | Reutilizados do acervo já versionado | `public/modelos/fig_*.glb` (sha256 em `public/modelos/CREDITOS.md`) | Acervo do projeto (Tripo Studio, conta do Caio, 06/12/2026) | Do projeto | Creditados em `public/modelos/CREDITOS.md` | Já otimizados no acervo | 4,01 MB totais já em disco (0 B novos) | US$ 0 / 0 créd. novos |

---

## 5. Resumo de orçamento e desempenho (sem navegador)

- **Triângulos totais da rua de Dublin + Connolly Station (24 caixas + estação):** `50.538` triângulos (máximo por marco: `3.222` triângulos — 32% do limite de `10.000`).
- **Estratégia de LOD:** todos os 6 construtores de `src/render/irlanda.ts` usam `THREE.LOD` (distâncias de corte 36–46 m) para suprimir adornos finos (raios de fanlight, caixilhos de sash, potes de chaminé, floreiras, treliças diagonais da ponte, seteiras) à distância.
- **Texturas:** 1 nova textura JPEG (`chao_dublin.jpg`, 1024×1024 px, 218 KB, pronta para perfil mobile `#653`).
- **Requisições 404:** `0` (todos os modelos referenciados existem em `public/modelos/`).
- **Custo total desta entrega:** **US$ 0,00 · 0 gerações Tripo · 0 créditos gastos**.
