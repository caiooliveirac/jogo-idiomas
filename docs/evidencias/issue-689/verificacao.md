# #689: verificação da revisão final da #653

O ambiente é Chromium headless com o perfil iPhone 13 do Playwright e GPU **SwiftShader** (WebGL por software). FPS e tempo de quadro daqui **não** representam um iPhone. Rede, bytes, contagens e invariantes são determinísticos. Não houve captura de tela.

## Medição mobile após as correções (`medir-mobile-final.json`, commit `e8acd0e`)

| Métrica (Freiburg, abertura fria) | Antes (`origin/main`, t4) | Pré-t3 (t4) | Depois da revisão |
|---|---:|---:|---:|
| Pedidos e bytes, onda inicial | 85 · 74,19 MB | 84 · 73,19 MB | **34 · 18,14 MB** |
| Pedidos e bytes, depois do percurso | 88 · 76,33 MB | 88 · 76,34 MB | **49 · 23,50 MB** |
| Abertura repetida pela rede | 52,42 MB | 40,55 MB | **2,06 MB** (33 de 34 vindos do cache) |
| `exclusivosDesktop` no mobile | 57 | 57 | **0** |
| Duplicados / duas variantes | 0 / 0 | 0 / 0 | 0 / 0 |
| Texturas > 1024 px (disco / WebGL) | 57 / 0 | 57 / 0 | **0 / 0** |
| Cartão `#transicao` (`htmlCardMs` / 1ª aparição) | — / 591 ms | 29 / 74 ms | 29 / 56 ms |
| Bonecos provisórios visíveis | 0 (rede+avisos) | 0 (rede+avisos) | 0 (lido de `perf().ondas`) |
| Desktop 1280×720: pedidos a `/mobile/` | 0 | 0 | 0 |
| Corredor pronto ao chegar na Frau Hug | — | — | 6/20 (antes da correção nº 4: 2/21) |

Invariantes: **11/12 OK**. Ainda falha `ondaCorredorProntaAntesChegada`:
- O herói corre os cerca de 68 m em uns 290 quadros a 0,3 fps.
- Depois da revelação, a fila GPU em modo `suave` prepara 1 item por quadro.
- Com menos de 1 quadro por segundo, os 20 itens do corredor não terminam antes da chegada.
- No iPhone, a 30–60 fps, são poucos segundos. Só a medição `?medir=1` no aparelho confirma (`extras["ondas:frau-hug"]`).

O JSON `medir-mobile-intermediaria.json` foi medido no commit `b5b518a`, que já tem a correção do perfil mas não a da fila. Ele mostra o corredor em 2/21 com 2 itens de `resto` em voo, que foi o que motivou a correção nº 4.

## Comandos

- `npm run check`: exit 0, 219 arquivos e 3536 testes. Rodado antes das 2 últimas correções; os arquivos alterados depois foram retestados de forma direcionada.
- `npm run build`: exit 0.
- `node scripts/assets-mobile.mjs --checar`: OK, 146 ativos e teto de 1024 px.
- `node /tmp/…/dims.mjs dist/mobile/modelos` (ImageMagick): 115 GLBs, 115 imagens, máximo de 1024 px.
- `node scripts/medir-entrada-mobile.mjs --dist dist --desktop`: exit 1, só pelo invariante descrito acima.
- `node scripts/medir-viagem.mjs --json docs/evidencias/issue-689/medir-viagem.json`: **exit 0**. Viagem pelas 5 cidades com ida e volta, `cenasVivas` = 1, transição só depois do 1º quadro. Com a rede fora: erro com "Tentar novamente" e "Voltar para Freiburg"; voltar e retry ficam prontos, vocabulário preservado, 0 erros.
