# Dossiê visual de Dublin — 8 marcos aprovados + kit georgiano (#802 · t1 · #805)

Data: 08/12/2026 · Direção de arte: Claude Opus 5.5 · Família visual: diorama pintado de Freiburg/Strasbourg (texturas mate pintadas, pinceladas visíveis, proporções levemente "de brinquedo" mas arquitetura fiel, letreiros em branco porque o jogo escreve o texto, nada de fotorrealismo cru).

## 0. Estado efetivo: **BLOQUEIO ARTÍSTICO**

> **Nenhum GLB de Dublin foi gerado nem integrado nesta parte.** Este executor não tem cliente Tripo (`~/.config/tripo` ausente), nem oficina de conceitos (`~/bin/conceito.sh` ausente), nem escrita no vault, nem permissão em `public/modelos/` (ver [`preflight-e-producao.md`](preflight-e-producao.md)). A curadoria (§3) não achou acervo licenciado fiel ao estilo e ao orçamento para nenhum dos 8 marcos. Pela regra do pedido, **a geração foi interrompida antes de qualquer gasto** e **nada aqui deve ser lido como entrega visual**. As cascas procedurais (`src/render/irlanda.ts`, `cascaDublin` em `src/render/estacao.ts`) continuam no jogo só porque são o que existe; não são aceite artístico.
>
> **Executor/credencial ausente:** cliente MCP do Tripo da VPS (`~/.config/tripo/tripo.mjs`) + `~/bin/conceito.sh` (Codex + image_gen) + escrita no vault. Quem tem: a VPS/magalu (onde Freiburg foi feito) ou uma sessão do Caio com o MCP do Tripo. Roteiro pronto em §5.

O que ficou pronto e não depende de credencial: `rua.json` dos 8 marcos + kit, **40 referências reais licenciadas escolhidas** (72 baixadas) com autor e licença, **9 pranchas**, **17 pedidos de conceito diorama** prontos para `conceitos.mjs`, curadoria de acervo aberto e envelopes de encaixe no mapa.

Tudo no formato do vault, para copiar 1:1 para `caiooliveirac/jogo-idiomas-vault`:
`docs/evidencias/issue-802/vault/arte/cidades/dublin/{rua.json, refs/<peca>/{fontes,escolha}.json, pranchas/<peca>.jpg, prompts/*.txt, prompts/pedidos.json}` (fotos brutas fora do git: `referencias.mjs` as baixa de novo pelo `fontes.json`).

## 1. Tabela consolidada

Legenda de status: **bloqueado** = sem Tripo e sem acervo fiel; nenhum asset produzido. "Antes" = casca procedural atual, triângulos medidos em #681 (`docs/evidencias/issue-681/metricas-dublin.json`).

| # | Marco (peça) | No mapa hoje | Antes (procedural) | Referências → prancha | Conceito | Tripo task → model | Créditos | GLB | Frente | Dimensões | Triângulos | Disco | SHA256 | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Ha'penny Bridge (`hapenny`) | `ponte-dublin` em (0,0), 6 × 13 m, h 3,8; âncora `hapennyBridge` · **recorte jogável** | 3.062 tri | 8 baixadas, 6 escolhidas → [prancha](vault/arte/cidades/dublin/pranchas/hapenny.jpg) | prompt pronto (`hapenny-beauty/sheet`, base de água) | — | 0 | — | — | — | — | — | — | **bloqueado** |
| 2 | Trinity College · Campanile + West Front (`trinity`) | `portico-dublin` em (40,24), 16 × 14 m, h 9,2 · **recorte jogável** | 1.586 tri | 8 → 4 → [prancha](vault/arte/cidades/dublin/pranchas/trinity.jpg) | prompt pronto | — | 0 | — | — | — | — | — | — | **bloqueado** |
| 3 | Temple Bar · fachada icônica = pub "The Liffey Lantern" (`templebar`) | `pub-dublin` em (-12,20), 12 × 8 m, 3 andares, entrada norte + interior `dublin-pub-temple-bar` · **recorte jogável** | 2.678 tri | 8 → 4 → [prancha](vault/arte/cidades/dublin/pranchas/templebar.jpg) | prompt pronto (letreiro **em branco**) | — | 0 | — | — | — | — | — | — | **bloqueado** |
| 4 | Christ Church Cathedral (`christchurch`) | `torre-dublin` em (-42,45), 18 × 11 m, h 11,5 · **recorte jogável** | 660 tri | 8 → 4 → [prancha](vault/arte/cidades/dublin/pranchas/christchurch.jpg) | prompt pronto | — | 0 | — | — | — | — | — | — | **bloqueado** |
| 5 | Dublin Castle · Record Tower (+ Chapel Royal) (`castelo`) | `torre-dublin` em (-42,22), 9 × 9 m, h 12,5 · **recorte jogável** | 604 tri | 8 → 4 → [prancha](vault/arte/cidades/dublin/pranchas/castelo.jpg) | prompt pronto | — | 0 | — | — | — | — | — | — | **bloqueado** |
| 6 | Connolly Station (`connolly`) | `cascaDublin` + `PAVILHAO_DUBLIN` centro (32,-48), 9,2 × 5 m, h 5 (topo 8,2), frente +z · **recorte jogável** | 2.038 tri | 6 → 4 → [prancha](vault/arte/cidades/dublin/pranchas/connolly.jpg) | prompt pronto | — | 0 | — | — | — | — | — | — | **bloqueado** |
| 7 | Guinness Storehouse + St James's Gate (`guinness`) | **não existe no mapa** (expansão oeste; posição é de t2 #806) — não renderiza | — | 8 → 4 → [prancha](vault/arte/cidades/dublin/pranchas/guinness.jpg) | prompt pronto | — | 0 | — | — | — | — | — | — | **bloqueado** |
| 8 | Samuel Beckett Bridge (`beckett`) | **não existe no mapa** (expansão leste no Liffey; posição é de t2 #806) — não renderiza | — | 8 → 4 → [prancha](vault/arte/cidades/dublin/pranchas/beckett.jpg) | prompt pronto (base de água) | — | 0 | — | — | — | — | — | — | **bloqueado** |
| kit | Casas georgianas `dublin-casa1..6` (`casas`) | 14 prédios `kind: 'georgiana'` procedurais (Merrion Square, Temple Bar, Grafton) | 2.178–3.222 tri/prédio | 10 → 6 → [prancha](vault/arte/cidades/dublin/pranchas/casas.jpg) | prompt pronto (`casas-kit`, grade 2 × 3) | — | 0 | — | — | — | — | — | — | **bloqueado** |

Totais: **0 gerações Tripo, 0 créditos, 0 compras, 0 GLB, 0 linhas novas em `public/modelos/CREDITOS.md`.** Autorização de #674 (1 geração por marco) **intacta** para o executor certo.

## 2. Pranchas de referência (exibir ao Caio)

![Ha'penny Bridge](vault/arte/cidades/dublin/pranchas/hapenny.jpg)
![Trinity College](vault/arte/cidades/dublin/pranchas/trinity.jpg)
![Temple Bar](vault/arte/cidades/dublin/pranchas/templebar.jpg)
![Christ Church Cathedral](vault/arte/cidades/dublin/pranchas/christchurch.jpg)
![Dublin Castle](vault/arte/cidades/dublin/pranchas/castelo.jpg)
![Connolly Station](vault/arte/cidades/dublin/pranchas/connolly.jpg)
![Guinness Storehouse](vault/arte/cidades/dublin/pranchas/guinness.jpg)
![Samuel Beckett Bridge](vault/arte/cidades/dublin/pranchas/beckett.jpg)
![Casas georgianas](vault/arte/cidades/dublin/pranchas/casas.jpg)

**Como as fotos foram escolhidas:** pela regra do Caio (05/12) o agente não abre nem julga imagem; a escolha foi feita pelos metadados do Commons (título, descrição, resolução, licença), descartando pintura histórica (Brocas), placa informativa, interior de estação e fotos de baixa resolução. **O Caio deve olhar as 9 pranchas e trocar o que não servir** antes de pintar os conceitos (`prancha.py` regrava `escolha.json`).

Licenças das 40 escolhidas: CC BY-SA 4.0 (13), CC BY-SA 2.0 (11), CC BY 4.0 (8), CC BY-SA 3.0 (4), CC BY 2.0 (3), CC BY 3.0 (1). As fotos servem de **referência** para conceitos e modelos novos (como em Freiburg); nenhuma foto entra no jogo. As pranchas são colagens com atribuição na própria imagem; por conter fotos BY-SA, a prancha em si fica sob **CC BY-SA 4.0**.

## 3. Curadoria de acervo aberto antes de gastar

Busca pública do Sketchfab (`/v3/search?downloadable=true`, sem token) em 08/12/2026, 40 termos (marcos, pubs, casas georgianas, Dublin geral): 187 resultados, 64 com nome pertinente. Dados brutos: [`curadoria-sketchfab-busca.json`](curadoria-sketchfab-busca.json), detalhes dos 6 mais promissores: [`curadoria-sketchfab-detalhes.json`](curadoria-sketchfab-detalhes.json). Revalida e amplia a auditoria de #674 (`docs/evidencias/issue-674/arte-licencas-custos.md` §2).

| Candidato | Autor · licença | Faces | Decisão | Por quê |
|---|---|---|---|---|
| *Georgian Building (Merchant's Arch, Dublin)* `8ecfb335…` | Adele.Keane · CC BY 4.0 | 2.320 | **Candidato de apoio (não marco)** | Prédio georgiano real colado à Ha'penny Bridge, low-poly e licença livre. Download exige token OAuth do Sketchfab (não há aqui) e o estilo precisa do olho do Caio. Útil como vizinho da ponte, não substitui nenhum dos 8 |
| *DAE crib – Irish Pub Diorama* `e4c57b29…` | AlexanderVerbruggen · CC BY 4.0 | 37.269 | Não usado | Pub genérico de fantasia (leprechaun), não Temple Bar; 3,7× o teto de 10k |
| *Irish Pub* `5bb0a707…` | micahlavigne · CC BY 4.0 | 19.056 | Não usado | Genérico, ~2× o teto, fora da família diorama (já recusado em #674) |
| *The Oval – Cork Pub* `3c3e8d94…` | Lost_Gecko · CC BY 4.0 | 2.208 | Não usado | Pub de Cork feito para Cities: Skylines; não é Dublin |
| *Trinity College Dublin* (+ *and Parliament House*) `89850663…`, `f40d4994…` | vuvo · CC BY 4.0 | 0 (nuvem de pontos LiDAR, 1,7 M vértices) | Rejeitado | Sem malha; não é modelo |
| *The Campanile of Trinity College* `a17a3164…` | LumiV · CC BY 4.0 | 252.602 | Rejeitado | Fotogrametria 25× o teto, fotorrealista |
| *Christ Church Cathedral crypt* (3 modelos) | b-unicycling · CC BY 4.0 | 39–99 k | Rejeitado | Só cripta/entrada, fotogrametria |
| *Dublin Castle Lyon* `6e2df4ec…` | tecochard · CC BY 4.0 | 611.796 | Rejeitado | Não é o castelo de Dublin |
| *Connolly Train Station Clock* `4eb8a2fa…` | reencon · CC BY 4.0 | 50.000 | Rejeitado | Só o relógio |
| *Samuel Beckett Bridge* `8d44a066…` | igor.elovikov · **Free Standard** | 38.224 | Rejeitado (licença) | Licença Standard não é aberta; 3,8× o teto |
| *georgian style modern townhouse*, *Rí Rá Irish Pub (Charlotte)* | — · **CC BY-NC** | 158–352 k | Rejeitado (licença NC) | NC proibido |
| Ha'penny Bridge, Guinness Storehouse / St James's Gate, Record Tower | — | — | **Nada encontrado** | Zero resultado baixável com licença livre |

Outros acervos: Poly Haven (só texturas/HDRI; já em uso o `granite_tile_04`), Kenney/Quaternius (`acervo/legado-idiomas/`, sem arquitetura irlandesa), comunidade Meshy (CC0, mas só pelo site logado — skill `jogo-pronto`), galeria pública do Tripo (licença não clara → não usar). **Conclusão: nenhum dos 8 marcos nem o kit tem acervo fiel; todos caem no caminho Tripo.** Único reaproveitamento possível é o Merchant's Arch como vizinho, a decidir pelo Caio.

## 4. Direção de arte (o que cada modelo tem de acertar)

Princípio: **reconhecer Dublin sem placa**. Cada marco tem três traços que sobrevivem à estilização (gravados em `rua.json` e impressos na prancha); o conceito diorama é pintado sobre a referência de estilo de Freiburg (`arte/marcos/kaufhaus/beauty.png`, `arte/casas/kitA.png`) para manter a família.

- **Paleta da cidade:** tijolo vermelho-marrom, granito de Wicklow e pedra de Portland cinza-claro, ferro fundido verde-garrafa e creme, portas georgianas (vermelho, amarelo, azul-cobalto, verde), Liffey cinza-esverdeado, luz quente de lampião. Evitar o cinza uniforme das cascas atuais: pedra pintada com variação de tom, como o Münster de Freiburg.
- **Pontes (Ha'penny, Beckett):** o prompt genérico de `prompts.py` fala em "building… roof profile… cobblestone base"; para as duas pontes os textos foram ajustados à mão para "structure… deck and arch profile… river water between granite quay bases" (sem isso o Tripo tende a fechar o vão como um prédio). **Ha'penny**: arco elíptico raso branco/creme + três lampiões em arcos sobre o tabuleiro, 6 × 13 m no mapa, vão livre para a água. **Beckett**: o mastro curvo em forma de harpa é o traço; os cabos são finos demais para malha leve → modelar como poucos planos com textura (alpha) ou aceitar cabos grossos estilizados, a decidir no conceito.
- **Temple Bar / The Liffey Lantern:** a referência é o pub real The Temple Bar (frente vermelha, cestas de flores, lanternas), mas o jogo escreve o nome fictício "The Liffey Lantern": **letreiro em branco** no conceito e no GLB. Entrada norte e interior já existem; o GLB tem de respeitar a porta transitável (`entry: 'north'`) e o vestíbulo de `entrada.ts`.
- **Trinity:** o Campanile é o marco; a West Front palladiana dá a escala de fundo. Pegada atual 16 × 14 m é pequena para os dois: priorizar o Campanile isolado no Front Square e deixar a West Front como fachada de fundo do kit, se t2 preferir.
- **Christ Church:** a ponte coberta gótica sobre a rua até o Synod Hall é o traço que nenhuma outra catedral do jogo tem; pegada 18 × 11 m.
- **Dublin Castle:** contraste entre a torre redonda escura (Record Tower) e a Chapel Royal clara ao lado; a torre sozinha vira "torre genérica".
- **Connolly:** campanile italianizante com relógio sobre o pavilhão (`PAVILHAO_DUBLIN`, topo 8,2 m); o GLB substitui a casca, a colisão do pavilhão continua.
- **Guinness:** 7 andares de tijolo e ferro + Gravity Bar de vidro; em escala real esmagaria o recorte → modelo comprimido (3–4 andares) e o portão de St James's Gate em primeiro plano. Só entra no mapa se t2 der lugar real; **hoje não renderiza**.
- **Kit georgiano (`dublin-casa1..6`):** tijolo liso, 4 andares com janelas que diminuem a cada piso, portas coloridas com bandeira semicircular, grade preta sobre o porão, platibanda escondendo o telhado. Variar largura (2–3 vãos), cor da porta e térreo com loja em 2 das 6.

**Orçamento por peça (meta mobile):** ≤ 10 k triângulos por marco (exceção medida e justificada só para Christ Church/Trinity se a silhueta pedir), textura ≤ 1024 px no jogo (Tripo gera 2K; `integrar.mjs`/t2 reduz), frente medida por `scripts/frente.mjs`.

**Revisão t4 (#818):** a tabela acima é a fotografia de t1. Guinness e Samuel já têm fallback no recorte após t2; nenhum GLB foi entregue. Consulte [status consolidado e nomes canônicos](revisao-e-pos-deploy.md) antes de integrar.

## 5. Roteiro para o executor com Tripo (VPS) — 8 gerações autorizadas no máximo

Pré-requisito, nesta ordem, **sem pular**: (a) `node ~/.config/tripo/tripo.mjs` responde e o **saldo** cobre os até 8 marcos autorizados pelo custo lido na conta (anotar em `rua.json.tripo.saldoVerificado`); (b) o Caio olhou as pranchas (§2); (c) cada conceito `beauty` foi aprovado pelo Caio (AGENTS.md §5: gasto pago só com conceito aprovado).

```sh
# 0. copiar o espelho para o vault (uma vez)
rsync -a docs/evidencias/issue-802/vault/arte/cidades/dublin/ <vault>/arte/cidades/dublin/
node scripts/visual/referencias.mjs <vault> dublin            # re-baixa as fotos brutas (não estão no git)
# 1. conceitos diorama (assinatura Codex, sem custo Tripo); NÃO rodar prompts.py de novo: ele desfaz o ajuste das pontes
node scripts/visual/conceitos.mjs <vault> dublin
# 2. por marco aprovado, na ordem do recorte jogável: hapenny, templebar, trinity, christchurch, castelo, connolly, depois guinness, beckett
python3 -I scripts/visual/vistas.py ...   # frente|esquerda|costas a partir do sheet
scripts/visual/subir.sh <png> <upload_url> <owner_id>         # 3 vistas
#    multivista HD v3.5, 20–50k faces, textura 2K → anotar task_id em rua.json.tripo.gerado ANTES de pedir a próxima
node scripts/visual/baixar-tripo.mjs <vault> dublin <peca> <model_id>
# 3. kit: somente curadoria/conceito por enquanto; geração paga exige autorização separada.
# 4. integrar (frente medida, sha256, CREDITOS.md com task → model, créditos reais, autor/licença das refs)
node scripts/visual/integrar.mjs <vault>/arte/cidades/dublin/tripo/<peca>.glb <slug-canônico-da-tabela-de-revisão> "Tripo multivista a partir de conceito diorama (refs Commons: ver rua.json)" "<task_id> → <model_id>" <créditos lidos na conta>
#    → JSON com bytes, sha, triângulos (scripts/visual/triangulos.mjs), créditos, frente e tamanho: copiar para a tabela §1
```

Regras de parada: **1 geração por marco** (resultado ruim = volta ao conceito, não regenera em série), **zero compra**; saldo insuficiente para o próximo marco = parar e registrar em `01-pendentes.md` do vault. Depois de integrar, a etapa de retomada liga `modelo: { nome, giro }` no mapa, e a tabela §1 é preenchida com frente, dimensões, triângulos, disco e SHA256 de cada GLB.

## 6. Referências escolhidas (autor e licença)

#### Ha'penny Bridge (`hapenny`) — prancha `vault/arte/cidades/dublin/pranchas/hapenny.jpg`

| ref | arquivo no Commons | autor | licença |
|---|---|---|---|
| 02.jpg | [Ha'penny Bridge, Dublin - 2022-07-20.jpg](https://commons.wikimedia.org/wiki/File:Ha%27penny_Bridge,_Dublin_-_2022-07-20.jpg) | The wub | CC BY-SA 4.0 |
| 04.jpg | [Ha'Penny Bridge in Dublin, Ireland.jpg](https://commons.wikimedia.org/wiki/File:Ha%27Penny_Bridge_in_Dublin,_Ireland.jpg) | Chris Rycroft | CC BY 2.0 |
| 05.jpg | [Dublin - Ha'penny Bridge - 20141216112726.jpg](https://commons.wikimedia.org/wiki/File:Dublin_-_Ha%27penny_Bridge_-_20141216112726.jpg) | Dieglop | CC BY-SA 4.0 |
| 06.jpg | [Dubln - River Liffey with Ha'Penny Bridge in distance.jpg](https://commons.wikimedia.org/wiki/File:Dubln_-_River_Liffey_with_Ha%27Penny_Bridge_in_distance.jpg) | P. Hughes | CC BY 4.0 |
| 07.jpg | [Ha'penny Bridge, Dublin - geograph.org.uk - 2209066.jpg](https://commons.wikimedia.org/wiki/File:Ha%27penny_Bridge,_Dublin_-_geograph.org.uk_-_2209066.jpg) | Christopher Hilton | CC BY-SA 2.0 |
| 08.jpg | [Dublin - Ha'penny Bridge - 20150316165452.jpg](https://commons.wikimedia.org/wiki/File:Dublin_-_Ha%27penny_Bridge_-_20150316165452.jpg) | Dieglop | CC BY-SA 4.0 |

#### Trinity College Dublin · Campanile and West Front (`trinity`) — prancha `vault/arte/cidades/dublin/pranchas/trinity.jpg`

| ref | arquivo no Commons | autor | licença |
|---|---|---|---|
| 05.jpg | [Campanile, Trinity College Dublin - 2022-07-20.jpg](https://commons.wikimedia.org/wiki/File:Campanile,_Trinity_College_Dublin_-_2022-07-20.jpg) | The wub | CC BY-SA 4.0 |
| 06.jpg | [Trinity College Dublin - Campanile (2025).jpg](https://commons.wikimedia.org/wiki/File:Trinity_College_Dublin_-_Campanile_(2025).jpg) | P. Hughes | CC BY 4.0 |
| 07.jpg | [Trinity-College-Campanile-Front.JPG](https://commons.wikimedia.org/wiki/File:Trinity-College-Campanile-Front.JPG) | Bjørn Christian Tørrissen | CC BY-SA 3.0 |
| 08.jpg | [Trinity College, Dublin, Ireland (Campanile and Graduate Memorial Buil](https://commons.wikimedia.org/wiki/File:Trinity_College,_Dublin,_Ireland_(Campanile_and_Graduate_Memorial_Building).jpg) | Patrick Theiner | CC BY-SA 3.0 |

#### The Temple Bar pub, Temple Bar (`templebar`) — prancha `vault/arte/cidades/dublin/pranchas/templebar.jpg`

| ref | arquivo no Commons | autor | licença |
|---|---|---|---|
| 01.jpg | [2008-05-23 The Temple Bar, Dublin, Ireland.jpg](https://commons.wikimedia.org/wiki/File:2008-05-23_The_Temple_Bar,_Dublin,_Ireland.jpg) | Gordon Leggett | CC BY-SA 4.0 |
| 06.jpg | [The Temple Bar, 48 Temple Bar, Dublin - geograph.org.uk - 6402302.jpg](https://commons.wikimedia.org/wiki/File:The_Temple_Bar,_48_Temple_Bar,_Dublin_-_geograph.org.uk_-_6402302.jpg) | Jo and Steve Turner | CC BY-SA 2.0 |
| 02.jpg | [Rainy day at Merchant's Arch, Temple Bar, Dublin.jpg](https://commons.wikimedia.org/wiki/File:Rainy_day_at_Merchant%27s_Arch,_Temple_Bar,_Dublin.jpg) | David Kernan | CC BY 4.0 |
| 04.jpg | [Oliver St. John Gogarty Pub, Dublin.jpg](https://commons.wikimedia.org/wiki/File:Oliver_St._John_Gogarty_Pub,_Dublin.jpg) | Sürrell | CC BY-SA 3.0 |

#### Christ Church Cathedral, Dublin (`christchurch`) — prancha `vault/arte/cidades/dublin/pranchas/christchurch.jpg`

| ref | arquivo no Commons | autor | licença |
|---|---|---|---|
| 01.jpg | [01 Christ Church Cathedral, Dublin Exterior.png](https://commons.wikimedia.org/wiki/File:01_Christ_Church_Cathedral,_Dublin_Exterior.png) | NateBergin | CC BY 4.0 |
| 03.jpg | [Dublin Christ Church Cathedral Exterior Facade 2.jpg](https://commons.wikimedia.org/wiki/File:Dublin_Christ_Church_Cathedral_Exterior_Facade_2.jpg) | Zairon | CC BY 4.0 |
| 02.jpg | [Dublin Christ Church Cathedral Exterior South Portal.jpg](https://commons.wikimedia.org/wiki/File:Dublin_Christ_Church_Cathedral_Exterior_South_Portal.jpg) | Zairon | CC BY 4.0 |
| 06.jpg | [Dublin Christ Church Cathedral Exterior Choir 6.jpg](https://commons.wikimedia.org/wiki/File:Dublin_Christ_Church_Cathedral_Exterior_Choir_6.jpg) | Zairon | CC BY 4.0 |

#### Dublin Castle · Record Tower and Chapel Royal (`castelo`) — prancha `vault/arte/cidades/dublin/pranchas/castelo.jpg`

| ref | arquivo no Commons | autor | licença |
|---|---|---|---|
| 01.jpg | [The Chapel Royal and the Record Tower, Dublin Castle, Dublin, Ireland.](https://commons.wikimedia.org/wiki/File:The_Chapel_Royal_and_the_Record_Tower,_Dublin_Castle,_Dublin,_Ireland.jpg) | Osama Shukir Muhammed Amin FRCP(Glasg) | CC BY-SA 4.0 |
| 03.jpg | [2019 Dublin Castle, Record Tower 1.jpg](https://commons.wikimedia.org/wiki/File:2019_Dublin_Castle,_Record_Tower_1.jpg) | Bärwinkel,Klaus | CC BY-SA 4.0 |
| 05.jpg | [Dublin Castle, Chapel Royal and Record Tower - geograph.org.uk - 43278](https://commons.wikimedia.org/wiki/File:Dublin_Castle,_Chapel_Royal_and_Record_Tower_-_geograph.org.uk_-_4327813.jpg) | Jonathan Hutchins | CC BY-SA 2.0 |
| 08.jpg | [Dublin Castle Record Tower 01.JPG](https://commons.wikimedia.org/wiki/File:Dublin_Castle_Record_Tower_01.JPG) | J.-H. Janßen | CC BY-SA 3.0 |

#### Connolly Station (Amiens Street) (`connolly`) — prancha `vault/arte/cidades/dublin/pranchas/connolly.jpg`

| ref | arquivo no Commons | autor | licença |
|---|---|---|---|
| 05.jpg | [CONNOLLY RAILWAY STATION (AMIENS STREET)-111215.jpg](https://commons.wikimedia.org/wiki/File:CONNOLLY_RAILWAY_STATION_(AMIENS_STREET)-111215.jpg) | William Murphy | CC BY-SA 2.0 |
| 06.jpg | [The Italianate Towers of Connolly Station, Amiens Street - geograph.or](https://commons.wikimedia.org/wiki/File:The_Italianate_Towers_of_Connolly_Station,_Amiens_Street_-_geograph.org.uk_-_1972244.jpg) | Eric Jones | CC BY-SA 2.0 |
| 01.jpg | [Connolly Railway Station - Dublin (5368532506).jpg](https://commons.wikimedia.org/wiki/File:Connolly_Railway_Station_-_Dublin_(5368532506).jpg) | William Murphy from Dublin, Ireland | CC BY-SA 2.0 |
| 02.jpg | [Connolly Railway Station - Dublin (5367910721).jpg](https://commons.wikimedia.org/wiki/File:Connolly_Railway_Station_-_Dublin_(5367910721).jpg) | William Murphy from Dublin, Ireland | CC BY-SA 2.0 |

#### Guinness Storehouse and St James's Gate (`guinness`) — prancha `vault/arte/cidades/dublin/pranchas/guinness.jpg`

| ref | arquivo no Commons | autor | licença |
|---|---|---|---|
| 01.jpg | [Dublin - Guinness Storehouse - 20160507155400.jpg](https://commons.wikimedia.org/wiki/File:Dublin_-_Guinness_Storehouse_-_20160507155400.jpg) | Dieglop | CC BY-SA 4.0 |
| 02.jpg | [Dublin - Guinness Storehouse - 20160507155342.jpg](https://commons.wikimedia.org/wiki/File:Dublin_-_Guinness_Storehouse_-_20160507155342.jpg) | Dieglop | CC BY-SA 4.0 |
| 05.jpg | [Dublin - Guinness Storehouse - 20160516154420.jpg](https://commons.wikimedia.org/wiki/File:Dublin_-_Guinness_Storehouse_-_20160516154420.jpg) | Dieglop | CC BY-SA 4.0 |
| 07.jpg | [Dublin - Guinness Storehouse - 20160519155342.jpg](https://commons.wikimedia.org/wiki/File:Dublin_-_Guinness_Storehouse_-_20160519155342.jpg) | Dieglop | CC BY-SA 4.0 |

#### Samuel Beckett Bridge (`beckett`) — prancha `vault/arte/cidades/dublin/pranchas/beckett.jpg`

| ref | arquivo no Commons | autor | licença |
|---|---|---|---|
| 02.jpg | [Samuel Beckett Bridge, Dublin 20150807 1.jpg](https://commons.wikimedia.org/wiki/File:Samuel_Beckett_Bridge,_Dublin_20150807_1.jpg) | DXR | CC BY-SA 4.0 |
| 05.jpg | [Samuel Beckett Bridge (48099699908).jpg](https://commons.wikimedia.org/wiki/File:Samuel_Beckett_Bridge_(48099699908).jpg) | Metro Centric | CC BY 2.0 |
| 08.jpg | [Dublin - Samuel Beckett Bridge.jpg](https://commons.wikimedia.org/wiki/File:Dublin_-_Samuel_Beckett_Bridge.jpg) | P. Hughes | CC BY 4.0 |
| 03.jpg | [Samuel Beckett Bridge and Sir Rogerson's Quay, Dublin 20150807 1.jpg](https://commons.wikimedia.org/wiki/File:Samuel_Beckett_Bridge_and_Sir_Rogerson%27s_Quay,_Dublin_20150807_1.jpg) | DXR | CC BY-SA 4.0 |

#### Georgian townhouses of Dublin (kit dublin-casa1..6) (`casas`) — prancha `vault/arte/cidades/dublin/pranchas/casas.jpg`

| ref | arquivo no Commons | autor | licença |
|---|---|---|---|
| 06.jpg | [Georgian town houses, Merrion Square, West - geograph.org.uk - 6411376](https://commons.wikimedia.org/wiki/File:Georgian_town_houses,_Merrion_Square,_West_-_geograph.org.uk_-_6411376.jpg) | N Chadwick | CC BY-SA 2.0 |
| 08.jpg | [Georgian houses in Fitzwilliam Square - geograph.org.uk - 7589869.jpg](https://commons.wikimedia.org/wiki/File:Georgian_houses_in_Fitzwilliam_Square_-_geograph.org.uk_-_7589869.jpg) | Marathon | CC BY-SA 2.0 |
| 10.jpg | [Georgian Townhouses along Fitzwilliam Square South - - geograph.org.uk](https://commons.wikimedia.org/wiki/File:Georgian_Townhouses_along_Fitzwilliam_Square_South_-_-_geograph.org.uk_-_3685599.jpg) | Joseph Mischyshyn | CC BY-SA 2.0 |
| 05.jpg | [Doors Of Dublin - Henrietta Street 4282286979.jpg](https://commons.wikimedia.org/wiki/File:Doors_Of_Dublin_-_Henrietta_Street_4282286979.jpg) | William Murphy | CC BY-SA 2.0 |
| 01.jpg | [Dublin is famous for its Georgian Doors. - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Dublin_is_famous_for_its_Georgian_Doors._-_panoramio.jpg) | Pastor Sam | CC BY 3.0 |
| 03.jpg | [Dublin colorful doors (6178596615).jpg](https://commons.wikimedia.org/wiki/File:Dublin_colorful_doors_(6178596615).jpg) | Leandro Neumann Ciuffo | CC BY 2.0 |

Total escolhido: 40 referências (mínimo da cidade: 12)
