# Dublin 2D — guia para experimentar a mala perdida

Este é um piloto de RPG visto de cima, em pixel art, com seis moradores, uma rua e dois interiores. O cliente usa Canvas 2D puro: a conversa, as consequências da mala e o Caderno usam o mesmo motor do jogo 3D.

## Como abrir

1. No computador, na pasta do projeto, execute `npm run dev`.
2. Abra [http://localhost:4170/jogo/2d/](http://localhost:4170/jogo/2d/). O jogo abre em Connolly Station.
3. Para testar no celular na mesma rede, execute `npm run dev -- --host 0.0.0.0 --port 4170` e abra `http://IP-DO-COMPUTADOR:4170/jogo/2d/` no celular (substitua IP-DO-COMPUTADOR pelo endereço local dele). O servidor de conversa não é iniciado pelo Vite; sem serviço, o indicador fica **Local** e a cena continua.
4. Depois de **autorização explícita** para gerar preview, a rota sugerida é [preview de Dublin 2D](https://idiomas.mnrs.com.br/jogo-preview/mvp-2d-dublin/2d/) (nome proposto, ainda não publicado; build com base `/jogo-preview/mvp-2d-dublin/`). Quando a publicação for autorizada, a rota será [https://idiomas.mnrs.com.br/jogo/2d/](https://idiomas.mnrs.com.br/jogo/2d/). Nenhuma dessas publicações foi feita nesta revisão.

## Jogue em cinco minutos

- No celular, toque num ponto do piso para andar até lá, ou use as setas na tela. Toque diretamente na mala ou no morador para aproximar e interagir. No computador, use mouse ou setas/WASD; Enter/Espaço interage; Esc fecha; C abre o Caderno.
- Na estação, vá à **mala verde**, no alto à direita, na plataforma 2. Leia a etiqueta: E. D., Belfast 10:15, recibo da Moore Street. Feche a caixa.
- Fale com **Ciarán**, no balcão à esquerda: escolha/escreva `Can I help?` e depois `I can find the owner.` (pode usar as sugestões).
- Saia pela porta inferior central. Na rua, atravesse a ponte e entre no **The Liffey Lantern**, na parte inferior esquerda. Fale com **Maeve**, no balcão à direita, ou com Aoife. Diga `I found a green bag. Do you know E. D.?`.
- Saia do pub pela porta inferior central. Encontre **Eoin**, perto da ponte na rua. Diga `I found your green bag from Belfast at 10:15!`. O jogo confirma a devolução e atualiza o objetivo.
- Sem sair do diálogo, pergunte `Are you going to Howth on the DART too?`. A conversa deve continuar mesmo após a resolução. Volte à estação: a mala não está mais lá.
- Abra **Caderno**. Confira *green bag*, *luggage tag*, *receipt*, *owner* e *lost and found* com traduções e evidências (visto/com apoio/sozinho, não prova de fluência). Recarregue a página: progresso e vocabulário permanecem; o avatar volta à estação. Use **Reiniciar cena** no Caderno se quiser começar de novo.

Alternativa curta: após `Can I help?`, escolha `Lost and Found, please.` com Ciarán e responda `My name is Ana. Thank you!` (pode usar seu próprio nome). Depois pergunte `Which platform goes to Howth?`. O registro nos Achados e Perdidos também resolve a história.

O modo **Online** é indicado quando o servidor realmente devolve resposta do modelo; erro de rede, falta de crédito ou serviço ausente caem no modo local. A conversa é textual; não simula escuta nem fala. Você pode esconder a tradução e escrever livremente.

## O que conferir visualmente (no celular e no computador)

- [ ] Tiles e personagens nítidos, sem borrão ou recortes estranhos; seis moradores reconhecíveis.
- [ ] Tocar para andar e D-pad funcionam sem andar sozinho, atravessar paredes ou prender ao fechar diálogo; setas/WASD e Enter no desktop.
- [ ] A caixa de diálogo é legível, a tradução e as sugestões cabem; o teclado virtual não encobre o campo e o botão Enviar (retrato e paisagem).
- [ ] A entrada e saída da estação e do pub são claras, sem salto estranho, travamento ou portal em loop; mala some quando resolvida.
- [ ] A fala do morador faz sentido, ensina algo útil e continua após resolver a mala; **Local** e **Online** não confundem.
- [ ] Caderno abre, rola, mostra o vocabulário e permite continuar/reiniciar.

Nenhum navegador, screenshot ou avaliação visual por IA foi usado; a ergonomia e fluidez em aparelho físico são a parte humana.

## Auditoria técnica

### Bundle

<!-- BUNDLE_METRICAS -->
| Medida (bytes) | 2D | 3D |
|---|---:|---:|
| JavaScript bruto | 918.385 | 8.194.587 |
| JavaScript gzip | 280.287 | 2.583.602 |
| HTML + JS + CSS bruto | 932.300 | 8.322.454 |
| HTML + JS + CSS gzip | 283.705 | 2.610.250 |
| Biblioteca Three.js (bruto) | 0 | 794.934 |

O JavaScript 2D tem 11.2% do tamanho do grafo 3D (teto: 1 MiB), sem Three.js. Há 7 ocorrências lexicais de `three` como inglês, não como dependência. Evidência: [bundle.json](../evidencias/issue-1013/bundle.json).
<!-- /BUNDLE_METRICAS -->

A medida soma arquivos únicos alcançáveis a partir dos HTMLs, incluindo chunks JS/CSS transitivos e os carregados sob demanda; gzip calculado por arquivo (não é medida de tráfego em uma visita ao 3D, não inclui modelos, áudio ou outros assets de `public/`). Os sprites do 2D são dados autorais em código: 28 tipos de tile (29 frames), um objeto, oito frames do jogador, seis sprites e seis retratos de moradores, todos CC0, conforme [CREDITOS-2D.md](../../src/cliente2d/CREDITOS-2D.md). O teste confere os inventários, zero imports do render 3D e nenhum símbolo de renderizador no pacote. O número inglês *three* é vocabulário legítimo e não é a biblioteca.

### Custo de conversa (USD)

<!-- CUSTO_METRICAS -->
| Cena lógica | Turnos | Opus 5.5 (estimado) | Haiku 5.5 (alternativo) |
|---|---:|---:|---:|
| Mala | 6 | US$ 0,344455 | US$ 0,006889 |
| Pós-mala | 2 | US$ 0,113400 | US$ 0,002268 |
| Total | 8 | US$ 0,457855 | US$ 0,009157 |

Agrupamento real de `somarCustoPorCenaNoLog`: `ciaran`: 4 turno(s), US$ 0,231750; `dublin-mala-ciaran`: 3 turno(s), US$ 0,170890; `eoin`: 1 turno(s), US$ 0,055215. Evidência: [custo.json](../evidencias/issue-1013/custo.json), com bytes exatos por prompt, tokens estimados e log agregado.
<!-- /CUSTO_METRICAS -->

Método: simulação sem rede e sem pagamento, com oito turnos reais do motor (`processarTurno` chama `montarContexto`; `server/modelo.ts` usa `sistema`, `mensagens` e o schema de `prompt.ts`). O teste injeta um cliente SDK inofensivo em `criarModelo`, mede os bytes UTF-8 dos prompts efetivamente montados, calcula uma aproximação de entrada de 4 bytes/token e usa o máximo configurado de 1.200 tokens de saída por turno. Usa a função real `custo` e agrega JSONL com `somarCustoPorCenaNoLog`. Cenário sem cache, sem voz. **Não é contagem exata de tokens do Claude, nem fatura, nem teto garantido:** a API/tokenizador oficial não foi acionada (ambiente sem autorização/credencial de produção); cache, raciocínio, schema, respostas e histórico alteram cobrança. Modo local tem custo de modelo zero. Preços são os do código, não uma consulta comercial.

O default do servidor no código desta revisão é `claude-opus-5-5`, não Haiku; `CONVERSA_MODELO`/`CONVERSA_PRECOS` podem sobrescrever em produção, que não foi acessada. A tabela alternativa Haiku 5.5 é informativa. O log atual agrupa por pauta quando presente e por NPC nos demais turnos; por isso três turnos constam na pauta e a parte restante não é separável de conversas normais pelo log sozinho. A divisão mala/pós-mala acima usa a ordem conhecida do teste. O pacote compartilhado de Dublin ainda não registra a pauta estruturada; o cliente usa a pauta real localmente e envia a função, contexto e fase no contrato existente ao servidor. O registro canônico da pauta e o ID de cena transversal no log são trabalho futuro em zona compartilhada.

Reproduza após construir: `npm run test -- src/cliente2d/auditoria-2d.test.ts --silent=false` (linhas `BUNDLE_2D_3D` e `CUSTO_2D`). A auditoria de build espera `dist/2d/index.html`; antes do build é pulada, depois precisa passar.
