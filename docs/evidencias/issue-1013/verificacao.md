# Evidências sem navegador — issue 1013

- `npm run check && npm run build` — saída 0, 320 arquivos de testes aprovados; 5635 testes aprovados, 1 falha esperada, 1 pulado (5637 no total). Validação de entrega PASS. Build web 1,68 s e servidor 479 ms.
- A primeira tentativa detectou duas violações do filtro de referências a SDK pago em `src/` pelo tipo importado exclusivamente no teste. Removido o import; os três arquivos afetados passaram (39 testes), e a verificação completa acima passou na repetição.
- `npm run test -- src/cliente2d/ --silent=false` após o build final — saída 0, 5 arquivos / 36 testes aprovados; inclusive inspeção do grafo real, jornada e cálculo de custo.
- `npm run zonas -- --checar` — saída 0, sem sobreposições de cidade.
- Preview Vite temporário em localhost:14170: `GET /jogo/2d/` HTTP 200 e `GET /jogo/assets/cliente2d-DLWuyfHb.js` HTTP 200. Processo encerrado. Não é publicação.
- Busca textual por nomes de franquia no código e entrada 2D: nenhuma ocorrência. Inventário CC0 validado pelo teste; não houve abertura de arquivos de imagem.
- `bundle.json`: grafo transitivo do build final, bytes brutos/gzip e tamanho de Three.js.
- `custo.json`: bytes exatos dos prompts reais, hipótese de tokens de entrada de 4 bytes/token, saída simulada de 1200 tokens; cálculo real e agregação do servidor. Sem API, sem cobrança, sem tokenizer oficial. Não são tokens exatos nem custo observado em produção.

Não houve uso de navegador, FPS medido, screenshots, publicação ou chamadas a serviços pagos. A inspeção visual fica para teste humano.
