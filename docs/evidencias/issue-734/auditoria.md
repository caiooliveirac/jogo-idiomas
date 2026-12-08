# Evidência sem navegador — #734

A suíte `src/ui/conversa-ajudas-aceite.test.ts` usa HTTP real com armazém em memória, cookies por aparelho, o mesmo adaptador de ajudas instanciado pela conversa livre, Conta e Caderno. O DOM mínimo verifica HTML e navegação, não layout rasterizado nem hardware de áudio.

| Recorte | Elegíveis | Assistidos | % |
|---|---:|---:|---:|
| Mandarim A1 | 3 | 1 | 33,3 |
| Mandarim A2 | 1 | 1 | 100 |
| Alemão A1 | 1 | 1 | 100 |
| Total | 5 | 3 | 60 |

Antes e depois da nova Conta: 15 usos, 3 aberturas, 2 falhas, 4 consultas de intenção, 11 exposições de forma, 4 produções assistidas, 0 recuperações posteriores. O exercício independente no Caderno eleva esta última medida para 1. A palavra tem 1 turno distinto / 5 = 20%. O ensaio deliberado tem 2 usos; o microfone negado não é gravação bem-sucedida. Uma segunda conta não recebe eventos da primeira.

- HTML/estado: três opções de começo, pinyin, original preservado, lacuna preenchida sem modificar o resto e cursor 7, aviso de microfone indisponível, lembrança atribuída a Lǎo Mǎ e nenhuma lembrança fabricada quando vazio.
- Transporte: perde-se uma resposta HTTP após o servidor processar o envio; retry devolve repetido, mas o cliente recebe as evidências idempotentemente. Fila offline e replay do lote duas vezes não alteram os totais.
- CSS: `conversa-livre.css` usa grade de duas colunas, alvos de 44 px, formulário não encolhível e media query de 640 px, altura de painel limitada a 38% da área visível. `conversa-livre.ts` usa eventos de `visualViewport` para respeitar teclado móvel; o efeito visual não foi medido.
- Sem browser, screenshot, FPS, serviços pagos, produção ou publicação.
