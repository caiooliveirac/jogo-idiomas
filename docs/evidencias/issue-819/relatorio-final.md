# Missão #819 — revisão final independente (#968)

**Situação em 09/12/2026:** integração revisada na branch de trabalho; não publicada. A análise abaixo separa o que foi medido no código e em testes locais do que depende da produção e do modelo real. Não houve acesso ao servidor de produção, ao GitHub ou ao vault, nem execução de chamadas pagas.

## A. Diagnóstico dos últimos sete dias e da queda às 09:25

**Resposta direta: não foi possível determinar a causa real da passagem ao modo local do Eoin às 09:25 de 09/12 (BRT, 12:25 UTC).** O diretório `/var/www/jogo/dados` não existe neste contêiner. O comando `node scripts/diagnostico-conversa.mjs` saiu com código 1 e informou explicitamente que os dados de produção estavam indisponíveis ([saída](../issue-968/diagnostico-producao.txt)). Não é ausência de erros nos logs; é ausência dos próprios logs. Nenhuma tentativa de contornar o isolamento foi feita.

| Medida real, 03–09/12/2026 (UTC) | Resultado |
| --- | --- |
| Chamadas ao modelo de conversa e turnos `ok` | Indisponível |
| Falhas por teto diário | Indisponível |
| Falhas por erro HTTP/API, abortamento, recusa, parse ou falta de chave | Indisponível |
| Gasto conversa × assistente (e eventual participação de testes) | Indisponível |
| Turnos das contas, turnos locais e percentual do total | Indisponível |
| Motivo específico do episódio Eoin (teto, modelo, servidor, sessão/rede) | Indeterminado |

### O que a tela antiga explica — e o que não explica

A base anterior à missão (referência de código `7924954d`) usava um teto diário padrão de US$ 3 compartilhado com o assistente, esforço `low`, textos derivados da primeira cena e o mesmo aviso “sem conexão: conversa local” para qualquer origem local. O Eoin ainda tinha ficha derivada; perguntas livres podiam receber novamente a fala de sua cena, e as sugestões voltavam à apresentação. Assim, a repetição de “Is it at the station?” e os chips “my name is”/“i am from” são compatíveis com o fallback antigo em qualquer uma das falhas. São reflexos da versão anterior à missão, **não** um diagnóstico do que disparou o fallback e não provam que o serviço tenha caído. Não foi possível verificar o SHA que estava publicado às 09:25.

Um bloqueio por orçamento faria o servidor recusar a próxima chamada, apesar de a rede estar funcionando. Um erro HTTP do provedor, recusa, resposta inválida ou abortamento também levaria ao caminho local. Uma sessão vencida, falha de rede ou servidor indisponível poderia impedir que a chamada chegasse ao modelo. A mensagem antiga não distinguia esses casos. O novo código distingue origem (`api` ou `local`), motivo (`sessao`, `rede`, `servidor`, `provedor`) e, quando conhecido, detalhe (`teto-diario`, `sem-chave`, `erro-api`, `abortado`, `recusa`, `parse`).

### Comandos somente de leitura para completar com acesso autorizado à produção

Executar a versão deste script na máquina que já tem os dados, sem copiar chaves nem abrir acesso adicional:

```sh
node scripts/diagnostico-conversa.mjs --dados /var/www/jogo/dados \
  --dias 7 --ate 2026-12-09 --episodio 2026-12-09T12:25:00Z --minutos 5 --npc eoin
journalctl -u jogo-conversa --since '2026-12-09 12:20:00 UTC' \
  --until '2026-12-09 12:30:00 UTC' --no-pager
```

Cruzar a linha da mesma chamada do Eoin com os status HTTP no log do serviço/proxy e o horário da partida. Se há `teto-diario`, verificar gasto acumulado e teto efetivamente configurado; se há erro de API, abortamento ou falha de parse, verificar aquela chamada; se não há chamada, investigar sessão/rede/status do servidor. Ausência de uma linha não prova problema de rede. Em logs históricos sem ID de origem do consumidor, rajadas são indícios de automação, não identificação de testes/agentes. As contas guardam resumos por intervalo de conversa (data final): o percentual de `turnosLocais/turnos` da janela é aproximado, não a hora exata de cada turno. Versões antigas podiam contar a abertura local apenas no numerador; o script limita a fração histórica ao total, mas não inventa uma correção retroativa. O contador novo exclui a abertura em ambos.

### Prova do diagnóstico sobre dados sintéticos

O script foi executado com uma [fixture reproduzível](../issue-968/diagnostico-fixture/) deliberadamente **fictícia**, de duas datas de log dentro dos sete dias. O [resultado completo](../issue-968/diagnostico-fixture.txt) mostra:

- Conversa: 31 registros de chamada, 25 `ok` (80,6%), 6 falhas: 1 teto, 1 sem chave, 1 HTTP 500, 1 abortado, 1 recusa, 1 parse. US$ 0,60.
- Assistente: 2 registros, 1 `ok`, 1 bloqueio por teto, US$ 0,11. Uma linha de áudio descartada; dois marcadores de turno local do servidor separados (não somados duas vezes como chamadas).
- Conta fictícia: 3/5 turnos locais (60%); exemplo de rajada de 22 chamadas, sem atribuição conclusiva. Os números são do teste, **não** de partidas do jogador.
- Janela Eoin: evento fictício de teto às 12:25:00 UTC, marcador local correspondente, depois sem chave, erro HTTP 500 e um `ok`; o filtro selecionou o NPC e a janela corretos. O teste também mostra p50/p90 por esforço (apenas valores da fixture, não benchmark do provedor).

Reprodução:

```sh
node scripts/diagnostico-conversa.mjs --dados docs/evidencias/issue-968/diagnostico-fixture \
  --dias 7 --ate 2026-12-09 --episodio 2026-12-09T12:25:00Z --minutos 5 --npc eoin
npx vitest run scripts/diagnostico-conversa.test.ts
```

## B–F. O que a missão entregou e o que a revisão corrigiu

| Frente | Estado integrado comprovado pelo código/testes |
| --- | --- |
| Tetos, esforço, custo e latência | Conversa com teto padrão US$ 10/dia e esforço `medium`; tradutor/ajudas com US$ 3/dia e `low`, controles independentes reconstruídos do log ao reiniciar. `/saude` expõe valores efetivos sem chave. O custo e esforço continuam registrados. O teto é checado antes de chamar, não uma garantia de centavos exatos diante de chamadas em curso. A medição real de custo/latência aguarda produção. |
| Fichas das seis cidades | 85 fichas autorais, nenhuma derivada no elenco atual; cada uma tem um estilo pedagógico próprio na cidade. Preservados os IDs, currículos, cenas, ofertas, relações e limites de enredo. |
| Ficha derivada futura | Usa profissão, resumo, tom, local e temas de conhecimento; pode saber o cotidiano de um morador real sem inventar fatos de missão; não fica lacônica simplesmente por ter poucas falas. `cenaPrimeiro` preserva a narrativa roteirizada mesmo nas fichas promovidas a autorais. |
| Prompt T-20 / Aula | Conversar primeiro: responder de fato, com novidade concreta, e usar o teto iniciante na complexidade de cada balão (1–4). A parte de professor, em paralelo, ensina duas formas úteis em situação prática, regra com exemplos e/ou uso cultural (até 3 itens, nota em português no A1). Correção só de erro real. Completar a mala não é despedida: continua a conversa. Versão `conversa-2026.12.16`. |
| Motivo do modo local | Contrato servidor → motor → interface, registro de falha e aviso apropriado, sem confundir teto com perda de conexão. Retomar uma pergunta preservada usa novo ID de tentativa, mantém um balão do jogador e não repete a pergunta no histórico do modelo. |
| Fallback | Não responde uma pergunta aberta com fala da cena. Quando não sabe, assume o limite e alterna variantes sem repetir as anteriores; ainda resolve as intenções determinísticas de vocabulário, apresentação, compras previstas e despedida. |
| Sugestões contextuais | Consideram a pergunta atual, objetos e notas da ficha e assunto do turno nos seis idiomas; eliminam apresentação descontextualizada e oferecem expressões úteis para continuar. |
| Interface mobile | Falha e retorno têm origem/motivo, a pergunta não some, pode ser retomada, e o aviso antigo dá lugar à resposta. A medição é textual e numérica, não visual. |
| Juiz de qualidade | Bateria fixa de casos reais, validadores determinísticos e juiz LLM opcional; reprova fallback local como evidência de qualidade do modelo, repetição, fuga de pergunta, ensino sem vínculo e encerramento cedo. |

### Integridade das fichas

Medição sobre as fichas carregadas pelo motor, não uma soma escrita à mão ([saída](../issue-968/fichas-eoin.txt)):

| Cidade | Fichas | Derivadas | Jeitos de ensinar distintos na cidade | Objetos |
| --- | ---: | ---: | ---: | ---: |
| Kyoto | 18 | 0 | 18 | 73 |
| Xi’an | 10 | 0 | 10 | 39 |
| Cairo | 10 | 0 | 10 | 38 |
| Freiburg | 21 | 0 | 21 | 84 |
| Strasbourg | 12 | 0 | 12 | 48 |
| Dublin | 14 | 0 | 14 | 42 |
| **Total** | **85** | **0** | **85** | **324** |

Dublin: 42/42 objetos cobertos por 33 entradas distintas `en.lex.*` reais. Os oito antes derivados, Rónán, Fiona, Eoin, Siobhán, Declan, Pádraig, Aisling e Colin, têm personalidade, rotina, opiniões, relações, conhecimento local, voz e método de ensino. Rónán conhece o parque, o bairro georgiano, história e comida, e os patos são uma mania em vez de sua única fala. Ciarán está ancorado na mala **verde**, plataforma 2, iniciais E. D., trem das 10:15 de Belfast, recibo da Moore Street e caminho pelo Lost & Found. O teste de contrato verifica também o ensino em dois canais e a continuidade. As fichas, gramática e dados foram conferidos por testes, não pelo juízo estético/narrativo do jogador.

### Achados da revisão adversarial e correções

1. A pergunta do Eoin sobre uma mala podia virar apenas identificação do objeto; cumprimento/agradecimento inicial também sequestrava perguntas abertas. Corrigido em `src/core/conversa/local.ts`, com regressões nas seis línguas, incluindo localização e pedidos gerados pelos próprios chips. “Me fale mais sobre…” com cortesia não dá nome nem oferece compra por engano; pedido explícito de compra conhecido continua funcionando, inclusive em japonês, mandarim e árabe egípcio. Dois testes antigos (Kyoto e Cairo) supunham erroneamente que uma pergunta de localização era vocabulário. Foram atualizados para separar o reconhecimento lexical (inclusive sufixo possessivo egípcio) da resposta de limite em pergunta aberta, preservando a cobertura original.
2. Sugestões existentes (inclusive quando já havia duas) podiam manter um assunto antigo. Motor e UI passam a reaplicar a regra contextual à pergunta atual e seus objetos, evitando fórmulas de apresentação fora do contexto. O fallback considera também as duas últimas falas para não reciclar o aviso consecutivamente.
3. A UI trocava o aviso de falha na tela, mas o histórico persistido e usado pelo modelo podia ficar com duas cópias da pergunta. O campo de retomada referencia a tentativa local anterior do mesmo morador/conta e mesma entrada; remove o par incompleto antes da nova tentativa, sem perder IDs para deduplicação de rede. Teste de API com histórico real de duas tentativas e um único par final, além de teste da UI. Motivo e detalhe do transporte passam pelo motor antes de persistir; metadados do auxílio no turno de texto são preservados na retomada.
4. Aberturas locais inflavam o percentual embora o total excluísse a abertura. Contadores alinhados (3 perguntas, 3 locais no cenário Eoin). O diagnóstico não mistura os novos marcadores de turnos locais com chamadas LLM, separa sem-chave e áudio, aceita janela/timestamp com fuso e reporta mediana e p90 por esforço. Teste de fixture com picos apenas indiciários.
5. As rotas de voz descartavam `Ficha.genero` ao resolver voz sem ID dedicado. Corrigidas nos pontos de uso do servidor e testadas nas APIs, preservando catálogo dedicado e procedência. Nada de novas vozes pagas. Linhas de voz e marcadores de turno local não são somadas ao reconstruir orçamento; erros do assistente são sanitizados no log.
6. A auditoria da Maeve aceitava a repetição de apenas um dos dois balões anteriores, e “chip contextual” significava só não conter um termo proibido. Reforço: zero repetição de qualquer balão anterior, ao menos dois chips efetivamente relacionados, uma instância da pergunta antes e depois e tentativa com novo ID.

## Cenário Eoin — regressão real reproduzida sem modelo

Teste `src/core/conversa/dublin.test.ts`: abre a conversa e envia **três perguntas livres consecutivas** ao motor com teto simulado. As respostas da fixture são reais do motor local (não do Claude), com origem `local`, motivo `provedor`, detalhe `teto-diario` e limite reconhecido. A abertura roteirizada está fora da contagem e do critério de chips das perguntas.

| Jogador | Resposta | Sugestões |
| --- | --- | --- |
| Where is the green suitcase? | I haven’t a good answer for that at the moment. Ask me again in a bit! | Tell me about the suitcase. / Can you tell me more about the suitcase? |
| Did you leave your bag at the station? | Sorry, I can’t answer that well just now. Ask me again in a minute! | Tell me about the suitcase. / Can you tell me more about the suitcase? |
| Can you tell me about Merrion Square? | I can’t answer that properly right now. Come back and ask me again shortly! | Tell me about the door. / Can you tell me more about the door? (porta georgiana, objeto descrito na ficha) |

Resultado: 3/3 turnos locais contados; 3 respostas distintas; zero “Is it at the station?”; zero chips “my name is” ou “i am from” nessas perguntas. Os chips permitem continuar sobre o assunto, mas o modo local não finge saber a resposta factual. Evidência: [transcrição e contadores](../issue-968/fichas-eoin.txt).

## Maeve — auditoria mobile numérica

Comando executado no build final:
```sh
node scripts/medir-conversa-mobile.mjs --dist dist --cenario maeve --so-mobile \
  --json docs/evidencias/issue-968/maeve-mobile.json
```

**Código 0; 15/15 invariantes; zero erros de console, zero captura de tela.** Chromium headless usado apenas pelo script numérico, em emulação de toque 390×844, perfil leve, WebGL por software. Não é uma execução do Safari ou do Claude: a API e o erro de teto foram simulados pelo próprio roteiro de auditoria.

| Medida DOM/CSS | Resultado | Limite |
| --- | --- | --- |
| Menor leitura (66 textos) | 14 px | ≥14 px |
| Menor fala (9 falas) | 18 px | ≥16 px |
| Menor alvo (61 alvos) | 44 × 44 px | ≥44 × 44 px |
| Subpainéis / campos / microfones máximos observados | 1 / 1 / 1 | ≤1 cada |
| Campo inteiro dentro do viewport / fala visível / cena visível | Sim / sim / sim | Sim |
| Topo do painel (margem de cena) | 219,45 px | ≥80 px |
| Chips visíveis na amostra A1 | 3/3 | todos |
| Foco automático / erros de console | Não / 0 | não / 0 |

Transcrição curta do teste (respostas da **API simulada**, não fatos verificados pelo modelo):

| Etapa | Origem / motivo | Fala e sugestões |
| --- | --- | --- |
| Abertura | `api` | “Hi! Welcome to Trinity! Have you seen the Book of Kells yet?” / “The monks spent years illuminating every single page by hand.” |
| Pergunta “Yes, I love it! What can you tell me about these monks?” | `local / provedor / teto-diario` | “Sorry, I’m a bit tied up right now. Catch me in a minute!”; chips “It’s beautiful!”, “Tell me about the Book of Kells.”, “What is the manuscript?”; rodapé “modelo indisponível ou no limite agora: modo local”. |
| Retomada da mesma pergunta | `api` | “The monks worked in scriptoria for years using lapis lazuli and gold leaf.” / “They even drew little cats and mice in the margins when they got distracted!”; chips “Did they use real gold?”, “Can we see the Long Room?”; rodapé vazio. |

A pergunta permaneceu visível com um balão na falha e um na retomada; controle de retomada visível, nova tentativa com ID diferente, aviso substituído, nenhum dos dois balões de abertura repetido e chips no assunto. A auditoria automatizada não julgou aparência nem a veracidade histórica do texto simulado. O teste de API separado verificou também a deduplicação no histórico do modelo no servidor real com modelo de teste. Evidências: [saída curta](../issue-968/maeve-mobile.txt), [métricas, transcrição e invariantes](../issue-968/maeve-mobile.json).

## Juiz de qualidade: o que foi possível validar

`npx vitest run scripts/avaliar-conversa-qualidade.test.ts`: 20 testes passaram ([saída](../issue-968/juiz-deterministico.txt)). A bateria inclui Rónán (comida, trabalho, Dublin, pergunta em português e erro real), Ciarán (mala verde, pelo menos dois jeitos de dizer, regra e continuação), Maeve (monges/manuscrito), Eoin (mala / estação / Merrion Square) Fiona (outra ex-derivada) e Kenji (Kyoto). Os testes do avaliador cobrem detecção de falas recorrentes, itens de ensino e continuidade, origem local, decisão do juiz simulado, comparativo e seleção de exemplos. **Não há `ANTHROPIC_API_KEY` disponível** ([ambiente](../issue-968/ambiente.txt)). Portanto não há veredito do modelo/julgador real, nem 3–5 diálogos antes/depois com Claude; não os substituí por exemplos inventados.

Também executei a CLI com `--sem-juiz` de ponta a ponta contra o servidor recém-compilado, em loopback, armazenamento temporário e ambiente vazio de chaves. A saúde local confirmou `apiConfigurada=false`, áudio desativado, tetos 10/3, esforços medium/low. Os **26/26 turnos dos seis cenários** obtiveram resposta com `local/provedor/sem-chave`, custo US$ 0. O avaliador corretamente **reprovou 6/6 cenários** (63 falhas críticas, incluindo origem local e ausência de ensino de modelo); código 1 **esperado** nesse teste negativo. Isso demonstra que o avaliador não confunde fallback com qualidade do Claude, e não representa 63 regressões de produção. [Relatório da bateria offline](../issue-968/qualidade-local.md) · [saída/exit](../issue-968/qualidade-local.txt) · [saúde](../issue-968/qualidade-local-saude.json) · [dados estruturados](../issue-968/qualidade-local.json).

Com credencial previamente autorizada e orçamento de testes, em dois checkouts/ambientes isolados do código antes e depois da missão, sem usar partidas nem tetos de produção:
```sh
# No checkout anterior à missão:
CONVERSA_DADOS="$(mktemp -d)" CONVERSA_PORTA=4181 npm run servidor
# No checkout desta integração, em outro terminal:
CONVERSA_DADOS="$(mktemp -d)" CONVERSA_PORTA=4182 npm run servidor
# No checkout desta integração, em outro terminal:
node scripts/avaliar-conversa-qualidade.mjs \
  --antes-url http://127.0.0.1:4181 --depois-url http://127.0.0.1:4182 \
  --max-exemplos 5 --markdown qualidade-antes-depois.md --json qualidade-antes-depois.json
```

O veredito real tem de verificar relevância, novidade fiel à ficha, ensino contextual, não repetição e continuidade; a comparação mede também origem/custo/latência. É um teste que pode gastar crédito, não foi executado neste contêiner.

## Validação automatizada

| Comando | Resultado |
| --- | --- |
| `npx vitest run scripts/diagnostico-conversa.test.ts server/modelo.test.ts server/dublin-api.test.ts src/ui/conversa-livre.test.ts` | 4 arquivos, 46 testes verdes |
| `npx vitest run scripts/medir-conversa-mobile.test.ts scripts/avaliar-conversa-qualidade.test.ts` | 2 arquivos, 27 testes verdes |
| Testes direcionados das fichas nas seis cidades e motor (8 arquivos) | 302 verdes ([saída](../issue-968/testes-seis-cidades.txt)) |
| Testes do fallback final em seis cidades e motor (7 arquivos) | 282 verdes ([saída](../issue-968/testes-fallback-final.txt)) |
| `npx vitest run src/core/conversa/cairo-revisao.test.ts` | 18 verdes, inclui a distinção possessivo/localização ([saída](../issue-968/teste-arabe.txt)) |
| `npx vitest run scripts/avaliar-conversa-qualidade.test.ts` | 20 verdes ([saída](../issue-968/juiz-deterministico.txt)) |
| `npm run check && npm run build` | **Código 0** no estado final: typecheck, suíte Vitest, validação de peso, currículo, listas alvo, entrega e escala; build cliente e servidor concluídos ([fim da saída](../issue-968/check-build.txt)) |
| `node scripts/medir-conversa-mobile.mjs --dist dist --cenario maeve --so-mobile --json …` | **Código 0**, 15 invariantes, 0 erros, 0 capturas |
| `node scripts/diagnostico-conversa.mjs` | Código 1, caminho de produção inexistente; fixture e testes verdes |
| Avaliação de qualidade sem juiz contra servidor sem chaves | Código 1 intencional: reprova 26 turnos locais, custo 0 |

A checagem completa inicialmente detectou a expectativa antiga do teste egípcio (4480 testes passaram, um falhou, um esperado-falhar e um pulado; [achado](../issue-968/check-achado-arabe.txt)). Após corrigir o teste para distinguir localização de vocabulário, executei novamente a verificação completa e build: ambos concluíram com código 0. O build emitiu avisos existentes de tamanho de chunks, import dinâmico também estático e compatibilidade futura de configuração Vite, sem falha de compilação.

## O que observar jogando depois do merge

Preview previsto (a publicação é responsabilidade do orquestrador; link não verificado): https://idiomas.mnrs.com.br/jogo-preview/mission-819/ — produção: https://idiomas.mnrs.com.br/jogo/.

- [ ] **Rónán:** pergunte onde comer perto do parque, há quanto tempo trabalha ali e o que acha de Dublin (inclusive em português). Deve dizer algo novo e correto, não voltar aos patos sem motivo; um erro real de inglês deve receber correção, sem corrigir frases já certas.
- [ ] **Ciarán:** pergunte pela mala verde. Conferir que a resposta respeita o cânone da cena, ensina ao menos dois jeitos úteis de dizer com regra/exemplos e mantém diálogo vivo depois de resolver a mala.
- [ ] **Maeve:** no Safari do iPhone, em tamanho próximo de 390×844, leia a fala e os apartes; depois pergunte pelos monges. Conferir legibilidade, teclado e alvos de toque, visão da cena, chips no assunto; em caso de falha natural, pergunta preservada, aviso coerente e recuperação com uma pergunta, sem repetir os dois balões anteriores. Não provocar indisponibilidade em produção.
- [ ] **Eoin:** três perguntas sobre mala/estação/Merrion Square; com API deve trazer fatos úteis, sem repetir a pergunta da estação nem chips de apresentação. Se houver fallback natural, deve assumir a limitação e permitir retomada, sem fingir resposta.
- [ ] **Operação:** conferir SHA e valores efetivos de teto/esforço em `/saude` após publicação. Executar diagnóstico de produção acima, correlacionar 12:25 UTC e registrar números e motivo real; repetir a bateria com juiz em ambiente isolado autorizado.

## Limites da conclusão

A auditoria numérica não avalia estética nem substitui Safari nativo; o contêiner não tem GPU, portanto não apresenta FPS ou conclusão de desempenho gráfico. Sem logs e chave, a hipótese do teto compartilhado e a qualidade factual do modelo permanecem não verificadas em produção. O sistema local tem repertório limitado e três variantes de recusa; o propósito é não enganar o jogador. As sugestões contextuais são heurísticas, não um entendimento semântico geral. Tetos podem ser sobrescritos pelo ambiente de deploy; a voz padrão apropriada ao gênero é compartilhada quando não há voz dedicada, sem inventar IDs. As tentativas de retomada têm IDs e custos/contadores distintos por desenho para refletir chamadas reais; o histórico de fala é que permanece único. O vault não foi atualizado porque o ambiente não tem acesso, e não houve push, PR, merge ou deploy.
