# Evidência sem navegador — #734

A suíte `src/ui/conversa-ajudas-aceite.test.ts` usa HTTP real com armazém em memória, cookies por aparelho, o mesmo adaptador de ajudas instanciado pela conversa livre, Conta e Caderno. O DOM mínimo verifica HTML e navegação, não layout rasterizado nem hardware de áudio.

| Recorte | Elegíveis | Assistidos | % |
|---|---:|---:|---:|
| Mandarim A1 | 3 | 1 | 33,3 |
| Mandarim A2 | 1 | 1 | 100 |
| Alemão A1 | 1 | 1 | 100 |
| Total | 5 | 3 | 60 |

Antes e depois da nova Conta: 15 usos, 3 aberturas, 2 falhas, 4 consultas de intenção, 11 exposições de forma, 4 produções assistidas, 1 recuperação posterior. O exercício independente no Caderno eleva esta última medida para 2. A palavra tem 1 turno distinto / 5 = 20%. O ensaio deliberado tem 2 usos; o microfone negado não é gravação bem-sucedida. Uma segunda conta não recebe eventos da primeira.

- HTML/estado: três opções de começo, pinyin, original preservado, lacuna preenchida sem modificar o resto e cursor 7, aviso de microfone indisponível, lembrança atribuída a Lǎo Mǎ e nenhuma lembrança fabricada quando vazio.
- Transporte: perde-se uma resposta HTTP após o servidor processar o envio; retry devolve repetido, mas o cliente recebe as evidências idempotentemente. Fila offline e replay do lote duas vezes não alteram os totais.
- CSS: `conversa-livre.css` usa grade de duas colunas, alvos de 44 px, formulário não encolhível e media query de 640 px, altura de painel limitada a 38% da área visível. `conversa-livre.ts` usa eventos de `visualViewport` para respeitar teclado móvel; o efeito visual não foi medido.
- Sem browser, screenshot, FPS, serviços pagos, produção ou publicação.

## Revalidação após integração de t3 (#725)

- Os quatro arquivos de conflito foram reconciliados com o contrato canônico de t1/t3. A UI converte o resultado canônico ao seu modelo de apresentação, mantendo validação defensiva; o servidor não confia no metadado de lembrança produzido pelo modelo. O módulo duplicado foi removido.
- Testes direcionados: `npx vitest run src/ui/conversa-ajudas-aceite.test.ts server/assistente-api.test.ts src/core/conversa/assistente.test.ts src/ui/conversa-livre-ajudas.test.ts`: 4 arquivos, 67 testes aprovados.
- Aceite isolado após a integração: 1/1; os totais e percentuais permanecem iguais. A busca canônica encontra outra expressão registrada que tem recuperação posterior antes da prática (1 → 2); a ocorrência de palavra continua demonstrando recuperação independente após a prática.
- Verificação completa: 252 arquivos, 3.955 aprovados, 1 pulado; 526,50 s; builds 2,60 s e 1,19 s; código de saída 0.
