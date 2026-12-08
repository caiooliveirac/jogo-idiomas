# Medição Comparativa Mobile — Antes (`origin/main`) × Depois (`mission/653`)

Missão **#653** · Parte **t4** (**#665**)  
Script reproduzível: [`scripts/medir-entrada-mobile.mjs`](../../../scripts/medir-entrada-mobile.mjs) (`npm run medir:mobile`)  
Dados brutos:
- Baseline (`origin/main`, commit `e2471263`): [`docs/evidencias/issue-653/baseline-main.json`](baseline-main.json)
- Branch atual (`mission/653`, commit `49f07590`, com **t1 + t2**, pré-merge de **t3** #664): [`docs/evidencias/issue-653/depois-mobile.json`](depois-mobile.json)

> **Estado desta execução (transparência de integração paralela):**  
> `t3` (#664 — seleção pré-pedido `resolverUrlModelo`, entrada inicial na GPU e ondas `Frau Hug → Bächle`) rodou em paralelo com `t4` (#665) e ainda não estava integrado em `mission/653` (`49f07590`) no momento desta captura. Por isso:
> 1. O cartão de chegada imediato no HTML (**t2**, #663) e as 115 variantes mobile `≤ 1024 px` + `dist/perfis-assets.json` (**t1**, #662) já estão medidos abaixo.
> 2. O auditor **reprovou corretamente (`exit 1`)** no modo `atual` os dois invariantes que dependem do merge de `t3`: `zeroExclusivosDesktopNoMobile` (**57** GLBs desktop 2K ainda pedidos no mobile em Freiburg) e `zeroTexturasAcima1024NoMobile` (`ativosDisco>1024=57`), comprovando que o harness detecta vazamento de assets desktop sem falso-positivo.
> 3. Com os 57 arquivos reais pedidos por Freiburg cruzados contra `dist/perfis-assets.json`, a troca para `mobile/modelos/*.glb` (assim que `t3` entrar em `mission/653`) reduz de imediato **39,11 MB** nos ativos 3D da cidade (`70,66 MB → 31,55 MB`, **-55,4%**, e total `76,34 MB → 37,23 MB`, **-51,2%**), além da redução adicional antes da revelação via carregamento incremental por ondas.
> 4. Na etapa **t5** (revisão após o merge de `t3` + `t4` em `mission/653`), basta re-executar:
>    ```bash
>    npm run build && npm run medir:mobile -- --dist dist --desktop --json docs/evidencias/issue-653/depois-mobile.json
>    ```
>    para validar `exit 0` com todos os 11 invariantes verdes e atualizar a coluna **Depois** abaixo.

> **Atualização da revisão t5 (#689), depois do merge de t1–t4:** as tabelas abaixo são do estado **pré-t3** (`49f07590`) e continuam valendo como registro histórico. Os números atuais estão em [`../issue-689/verificacao.md`](../issue-689/verificacao.md), com o JSON bruto em `../issue-689/`.
>
> A revisão achou um defeito que só aparece com o t3 integrado. A ponte `perfis-bridge.ts` devolvia `desktop` para todo celular sem `?perfil=`. Depois da correção, na mesma emulação iPhone 13, a abertura fria de Freiburg ficou assim:
> - **47 pedidos / 22,99 MB** (antes: 88 / 76,34 MB), sendo **17,37 MB** na onda inicial;
> - **0 `exclusivosDesktop`** e 0 duplicados;
> - na abertura repetida, só **2,06 MB** pela rede.

---

## 1. Ambiente da medição (emulação ≠ iPhone físico)

| Campo | Valor registrado no JSON |
|---|---|
| Tipo | `emulacao-headless` |
| Dispositivo emulado | `iPhone 13 (Playwright)` (`390×664`, `hasTouch: true`, DPR 3) |
| GPU WebGL detectada | `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)` |
| Sistema / Hardware | `Linux 6.8.0-151-generic (x64)` · 8 CPUs · Node `v24` |
| Servidor HTTP local | `/jogo/` com `cache-control: max-age=3600` e `content-length` real (sem capturas de tela) |

**O que esta emulação valida com rigor (determinístico):**
- Presença e instante de renderização do cartão de chegada no HTML (`#transicao[data-pre="chegada"]`, `htmlCardMs`).
- Contagem exata de requisições HTTP, origem (`rede` vs `cache`), bytes transferidos (onda inicial e total) e ausência de downloads duplicados ou de duas variantes.
- Ausência de pedidos a `exclusivosDesktop` no mobile, ausência de texturas `> 1024 px` nos arquivos baixados/WebGL, e preservação de 100% da arte desktop (`0` pedidos a `/mobile/` no viewport `1280×720`).
- Isolamento de vozes offline (`**/voz/**` abortado sem travar a revelação) e `0` erros não tratados de console/página.

**O que SÓ o iPhone físico mede de verdade (não extrapolar de SwiftShader):**
- FPS real, `p50`/`p95`/`máx` de tempo de quadro e contagem real de pausas `> 50 ms` / `> 100 ms` (em SwiftShader a rasterização em CPU gera piso artificial de `0,4–0,6 FPS` e `~2000 ms/quadro`, contra 30–60 FPS na Apple GPU).
- Tempo real de revelação e tempo até andar em rede móvel (4G/5G/Wi-Fi) com decodificação/upload na Apple GPU.
- Avaliação visual de nitidez das texturas 1024 px e fluidez percebida no toque.

---

## 2. Comparativo Antes (`origin/main`) × Depois (`mission/653` pré-`t3`)

### 2.1 Abertura fria mobile (`?cidade=freiburg&nivel=A1&medir=1`)

| Métrica | Antes (`origin/main` · `e2471263`) | Depois (`mission/653` · `49f07590`, t1+t2) | Observação / Delta |
|---|---:|---:|---|
| Cartão `#transicao` já no HTML (`data-pre="chegada"`) | **não** (`false`) | **sim** (`true`) | Cartão nasce pintado antes do JS (**t2**) |
| `htmlCardMs` (`window.__fbBoot`) | `n/a` | **29 ms** | Marca síncrona no parse do HTML |
| 1ª aparição do cartão `#transicao` | **591 ms** | **74 ms** | **-517 ms (-87,5%)** — fim da tela bege vazia |
| `entryMs` / `motorMs` (`__fbBoot`) | `n/a` | **66 ms / 735 ms** | Bootstrap leve sem `three` (**t2**) |
| Revelação: `prontaMs` / `interacaoMs` | 16 489 ms / 16 824 ms | 17 809 ms / 18 344 ms | Software WebGL (aguarda `t3` para ondas) |
| Revelação: tempo de parede | 33 601 ms | 45 000 ms | Variação de CPU SwiftShader sem `t3` |
| Tela some só após pronta + 1º quadro | sim | sim | Invariante #595 preservado |
| Tempo até andar (desde navegação) | 51 171 ms (+14 583 ms após revelar) | 81 045 ms (+30 121 ms após revelar) | 1º passo real com `KeyD` sob SwiftShader |
| Requisições até revelação (onda inicial) | 85 req | 84 req | Aguarda `t3` (ondas) |
| Bytes de rede até revelação (onda inicial) | **74,19 MB** (ativos: 68,52 MB) | **73,19 MB** (ativos: 67,52 MB) | Aguarda `t3` (`resolverUrlModelo` + ondas) |
| Requisições totais após percurso | 88 req (72 modelos únicos) | 88 req (72 modelos únicos) | 0 duplicações de rede |
| Bytes de rede totais após percurso | **76,33 MB** (ativos: 70,66 MB) | **76,34 MB** (ativos: 70,66 MB) | Potencial pronto em `dist/mobile/`: **-39,11 MB** (**→ 37,23 MB** pós-`t3`) |
| Pedidos `exclusivosDesktop` no mobile | 57 modelos > 1024 px (sem manifesto) | **57** (`FAIL` esperado pré-`t3`) | Detectado automaticamente pelo harness |
| Texturas `> 1024 px` no disco / WebGL imagem | 57 disco / 0 WebGL | 57 disco (`FAIL` pré-`t3`) / 0 WebGL | Hoje `gpu.ts` reduz via canvas *após* download |
| Downloads duplicados / duas variantes | 0 / 0 | **0 / 0** | OK |
| Bonecos provisórios visíveis / falhas de personagem | 0 / 0 | **0 / 0** | `heroi_ele`, `frau_hug`, `lena` todos HTTP 200 |

### 2.2 Percurso `Início (-37.5, 4.5) → Bäckerei Hug (-6, 20.4) → Bächle / Fischbrunnen / Lena (28.5, 16.5)`

> Os tempos de quadro abaixo são em **SwiftShader (CPU)** — servem como baseline reproduzível do harness e prova de execução completa do percurso, não como FPS do iPhone real.

| Métrica do percurso | Antes (`origin/main`) | Depois (`mission/653`, pré-`t3`) |
|---|---:|---:|
| Percurso concluído (`frau-hug` e `baechle`) | **sim** (`pos final 27.72, 16.54`) | **sim** (`pos final 27.72, 16.54`) |
| Quadros medidos (percurso completo) | 88 quadros (0,5 fps) | 88 quadros (0,4 fps) |
| `p50` / `p95` / `máx` (percurso completo) | 2066,7 / 2999,8 / 3216,4 ms | 2083,2 / 5733,1 / 6216,5 ms |
| Pausas `> 50 ms` / `> 100 ms` (completo) | 88 / 88 (SwiftShader) | 88 / 88 (SwiftShader) |
| Trecho `inicio→frau-hug` (`p50` / `p95` / `máx`) | 42 q · 2683,2 / 2999,9 / 3216,4 ms | 42 q · 2699,9 / 5949,7 / 6216,5 ms |
| Trecho `frau-hug→baechle` (`p50` / `p95` / `máx`) | 46 q · 1583,2 / 2066,7 / 2099,8 ms | 46 q · 1516,7 / 2083,2 / 2216,6 ms |

### 2.3 Abertura repetida (quente, mesmo contexto com `cache-control: max-age=3600`)

| Métrica | Antes (`origin/main`) | Depois (`mission/653`, pré-`t3`) |
|---|---:|---:|
| Cartão `#transicao` já no HTML | não (`primeiraAparicao = 1508 ms`) | **sim** (`htmlCard = 1171 ms`) |
| Revelação (`prontaMs` / `interacaoMs` / parede) | 17 157 / 17 504 / 34 772 ms | 17 099 / 17 465 / 35 430 ms |
| Tempo até andar (desde navegação) | 51 406 ms (+13 772 ms após revelar) | 52 361 ms (+14 083 ms após revelar) |
| Requisições (rede / cache HTTP) | 85 total (**59 rede** / 26 cache) | 85 total (**44 rede** / 41 cache) |
| Bytes transferidos pela rede (vs total) | **52,42 MB** (de 74,19 MB) | **40,55 MB** (de 74,19 MB) |

> **Achado importante sobre o cache HTTP:** enquanto Freiburg baixa ~74–76 MB em GLBs desktop 2K, o volume excede a cota do cache HTTP efêmero do navegador, expulsando parte dos primeiros arquivos e forçando re-download de 40–52 MB na revisita. Com a redução para ~37 MB após `t3`, os ativos mobile cabem com folga muito maior no cache HTTP.

### 2.4 Isolamento de vozes offline e regressão desktop

| Validação | Antes (`origin/main`) | Depois (`mission/653`, pré-`t3`) | Resultado |
|---|---:|---:|---|
| Vozes bloqueadas (`**/voz/**` abortado) | `pronto`, 1 abortada, 0 erros | `pronto`, 1 abortada, 0 erros | **PASS** |
| Desktop (`1280×720`): modelos de `modelos/` | 68 modelos (73,19 MB) | 68 modelos (73,19 MB) | **PASS** |
| Desktop (`1280×720`): pedidos a `/mobile/` | **0** | **0** | **PASS** |
| Erros de console/página não tratados (5 cenários) | **0** | **0** | **PASS** |

---

## 3. Roteiro acionável para o Caio medir no iPhone físico (`?medir=1`)

> Executar após a integração de `t3` na branch da missão (link de preview `https://idiomas.mnrs.com.br/jogo-preview/<nome>/?cidade=freiburg&nivel=A1&medir=1` ou produção `https://idiomas.mnrs.com.br/jogo/?cidade=freiburg&nivel=A1&medir=1`).

1. **Abertura fria (aba privada):** abra uma **aba privada nova** no Safari do iPhone e acesse a URL com `?cidade=freiburg&nivel=A1&medir=1`. Observe se o cartão *"Próxima parada · Freiburg · Münsterplatz"* já aparece imediatamente (sem tela bege vazia).
2. **Primeiro percurso real:** assim que Freiburg revelar, feche o cartão de missão (*"Explorar livremente"*) e ande normalmente do ponto inicial até a **Frau Hug** (*Bäckerei Hug*) e siga ao longo do **Bächle** até a região da **Fischbrunnen / Lena**.
3. **Copiar JSON (abertura fria):** toque na pill `📏 andar … · p95 … · pausas …` no topo da tela e toque em **"Copiar JSON"** (se o Safari bloquear a cópia automática, a caixa de texto aparecerá selecionada — toque em **"Copiar JSON"** uma segunda vez). Cole o JSON em uma nota ou na issue #653.
4. **Abertura repetida (cache quente):** na **mesma aba** (sem fechar a aba privada), recarregue a página. Assim que revelar, dê os primeiros passos até a frente da padaria, abra a pill `📏` e toque em **"Copiar JSON"** novamente (o campo `historico` do JSON já compara automaticamente a abertura fria com a repetida e confirma `tipoAmbiente: "iphone-fisico"` com `Apple GPU`).
5. **O que observar visualmente (só o olho humano julga):**
   - O cartão de chegada aparece na hora e a barra avança sem o cartão piscar ou saltar quando o motor 3D assume?
   - Ao revelar Freiburg, controles, câmera, herói e Frau Hug já aparecem pintados (zero bonecos provisórios simples)?
   - O 1º toque para andar responde sem engasgo e o caminho até Frau Hug e o Bächle flui sem travadas perceptíveis?
   - A nitidez das texturas 1024 px (Frau Hug, barracas, fachadas e calçamento) está boa na tela do iPhone?
