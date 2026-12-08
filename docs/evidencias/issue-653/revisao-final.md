# Revisão final da #653 (t5 · #689)

Revisão adversarial de t1 (#662), t2 (#663), t3 (#664) e t4 (#665), feita em `mission/653` depois do merge das quatro partes. A fonte de cada defeito está no código e no teste citado. Dados da medição: [`docs/evidencias/issue-689/`](../issue-689/).

## Defeitos encontrados e corrigidos (cada um travado por teste sem navegador)

| # | Eixo | Defeito | Correção | Teste |
|---|---|---|---|---|
| 1 | 2 | **Celular real baixava a arte desktop 2K.** `src/render/perfis-bridge.ts` (t3) chamava o `selecionarPerfilAssets` do t1 com uma string, mas o t1 espera `{ busca, ehCelular }`. Sem `?perfil=` e sem `?leve=`, o resultado era sempre `'desktop'`. A medição t4 (emulação iPhone 13) confirmou: 57 pedidos de `exclusivosDesktop`. | A ponte foi reescrita para importar o núcleo direto e injetar `ehCelular()` e `BASE_URL`. | `src/render/perfis-bridge.test.ts` |
| 2 | 2 | **Perfil recalculado a cada pedido.** Se a janela muda de tamanho no meio da carga (lado menor cruzando 700 px), `modelo.ts` evicta o GLB e baixa a outra variante, ou seja, as duas. | O perfil da página é decidido uma vez por `location.search`. | `perfis-bridge.test.ts` › "decidido uma vez" |
| 3 | 6 | **`?medir=1` não mostrava painel no iPhone.** `src/ui/medicao-bridge.ts` achava o t2 via `import.meta.glob` e: nunca chamava `montar()`; chamava métodos que não existem (`registrarRegiao`, `atualizarMedicaoViagem`, `marcar('revelacao')`); não passava o perfil. Resultado: sem pill e sem "Copiar JSON", e o JSON do t2 saía sem marcos Frau Hug/Bächle, sem `prontaMs`/`interacaoMs` e sem `desktopEmMobile`. | O t2 é importado direto: `montar()`, `registrarMarco`, `marcar` convertido para ms desde a navegação, e ondas, memória e fallback anotados a cada marco. | `src/ui/medicao-bridge.test.ts` (2 casos novos) |
| 4 | 4 | **Corredor Frau Hug → Bächle sem vaga.** Itens de `resto` a menos de 28 m do início (ocultos no 1º enquadramento) ocupavam as 2 vagas da fila incremental antes do corredor. Medido: ao chegar na Frau Hug, corredor 2/21 prontos e 0 carregando, com 2 itens de `resto` em voo. | Nova função `candidatasIncrementais` (pura, em `src/core/ondas-carga.ts`): o corredor pendente tem prioridade, e o `resto` próximo só antecipa com o corredor todo em voo. | `src/core/ondas-carga.test.ts` › `candidatasIncrementais` |
| 5 | 4 | **Morador de ronda classificado só pelo ponto `at`.** O Nico (bicicleta) ia para o corredor embora a rota passe a 2,5 m do início: atravessava o 1º enquadramento invisível (mas falante) e aparecia de repente. | `planejarOndasCidade` usa a onda mais cedo entre `at` e os pontos da ronda. | `ondas-carga.test.ts` › "moradores de ronda" |
| 6 | 4 | **`.glb` que falha nas ondas incrementais deixava o morador invisível para sempre** (ex.: a Lena, da missão principal). A tarefa ainda contava como `pronta`. | O boneco simples volta a aparecer, porque é melhor que sumir da missão, e a tarefa vira `falha` em `estadoOndas()`. | `src/render/preparo-cena.test.ts` › "#689: .glb da Lena falha" |
| 7 | 6 | **Harness t4 não lia os bonecos provisórios do jogo.** Procurava `perf.provisoriosVisiveis`, mas o campo real é `perf.ondas.provisoriosVisiveis`. A contagem caía sempre no fallback "rede+avisos". | Lê `perf.ondas.provisoriosVisiveis`. | `scripts/medir-entrada-mobile.test.ts` › `extrairProvisoriosDePerf` |

## Conferido e OK (sem mudança)

- **Pipeline t1:** são 115 GLBs em `dist/mobile/modelos`. Abri cada imagem embutida com o ImageMagick (`identify`), independente do script do t1: 115 imagens, máximo de **1024 px**, nenhuma acima.
  - `--checar` OK. Nenhum ativo ≤ 1024 px ganhou variante, ou seja, nada foi ampliado nem duplicado.
  - `git diff e247126..HEAD -- public/modelos public/texturas` está vazio.
  - `EXT_meshopt_compression` continua em `extensionsRequired`.
  - `scripts/postura.mjs` dá o mesmo resultado em desktop e mobile (`frau_hug` Idle/Walk/Run).
- **Manifesto `dist/perfis-assets.json`:** 146 ativos e 0 caminhos faltando no `dist`. Nenhum caminho tem `..`, `/` inicial ou `\`.
  - A lista mobile não contém nenhum `exclusivosDesktop`, e não há GLB mobile órfão fora da lista.
  - Nada do empacotamento Apple foi tocado.
- **Cartão no HTML (t2):** `#transicao` vem no `dist/index.html` sem stylesheet bloqueante. O único `<script type="module">` é diferido.
  - O chunk de entrada tem 8 KB, sem `three`. O `three` fica em chunk próprio.
  - O motor que falha mostra "Tentar novamente"; na 2ª falha, a página recarrega.
- **Dispose e ondas:** a auditoria confirmou que `view.dispose()` aborta as ondas e descarta chegadas tardias, e que não há `visible = true` religando bonecos na rua.
  - O plano de ondas é genérico nas 5 cidades. No Cairo o corredor fica vazio e a multidão começa logo.

## Comandos verificados

Ver também [`docs/evidencias/issue-689/verificacao.md`](../issue-689/verificacao.md).

```bash
npm run check              # verde
npm run build              # verde
node scripts/assets-mobile.mjs --checar
node scripts/medir-entrada-mobile.mjs --dist dist --desktop --json docs/evidencias/issue-689/medir-mobile-final.json
node scripts/medir-viagem.mjs --json docs/evidencias/issue-689/medir-viagem.json
```

## Checklist curto para o Caio no preview

Preview: `https://idiomas.mnrs.com.br/jogo-preview/<nome>/?cidade=freiburg&nivel=A1`

1. **Cartão:** no iPhone, o cartão "Próxima parada · Freiburg" aparece na hora, sem tela bege, e não pisca quando o 3D assume.
2. **Primeiro quadro e primeiro passo:** Freiburg aparece com herói, Frau Hug, Joris e bancas já pintados, sem boneco geométrico. O Nico de bicicleta já aparece pintado se passar perto do início. O primeiro toque para andar responde sem travar.
3. **Caminho:** indo da Frau Hug pelo Bächle até a Lena, prédios e moradores já estão prontos quando entram em vista.
4. **Nitidez:** as texturas de 1024 px (Frau Hug, bancas, fachadas) estão aceitáveis no iPhone. No desktop, a arte continua 2K.
5. **Medição no iPhone físico:** abra `…/?cidade=freiburg&nivel=A1&medir=1` numa aba privada. Agora a pill "📏 andar …" aparece no topo; antes desta revisão ela não aparecia.
   - Ande até a Frau Hug e depois até o Bächle. Toque na pill e depois em **Copiar JSON**. Se o Safari recusar, a caixa de texto aparece selecionada: toque de novo.
   - No JSON, confira:
     - `ambiente.tipoAmbiente = "iphone-fisico"`;
     - `perfil = "mobile"`;
     - `recursos.desktopEmMobile = []`;
     - os marcos `frau-hug` e `baechle`;
     - `extras["ondas:frau-hug"].corredor`.
   - Recarregue a mesma aba e copie de novo. O `historico` compara a abertura fria com a repetida.
