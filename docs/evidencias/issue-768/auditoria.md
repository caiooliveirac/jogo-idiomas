# Auditoria adversarial #768 (integração #627)

## Achados e correções
- **Ficha derivada (#715):** Omar e Amira tinham cenas, mas nenhum `role` ou `summary`; o motor novo cairia no texto genérico. Agora cada um tem ofício, local, trato e fatos próprios. A prova em `cairo-moradores-10.test.ts` usa o motor de verdade quando disponível, verificando identidade, fatos, saudação e separação da romanização da tradução.
- **Produções:** as 12 escolhas (4 nós × certa, incorreta, curiosidade) só registravam formas árabes. Acrescentadas variantes latinas simples, sem mexer no reconhecedor global. Sonda de 48 casos (4 nós × 4 intenções incluindo português × 3 níveis); o português não avança, não dá XP e registra falha. A reexecução sobre a main revelou a variante `عاوز قهوة` dependente do fuzzy; registrada explicitamente.
- **Coerência:** a Amira oferecia chá ou água, mas sempre servia chá, inclusive para quem aceitava água. A resposta agora acolhe ambas as bebidas (ou aceitação curta). Corrigidos tratamento feminino ao pedir café e tradução pragmática de `نورت الأوضة` ("Que bom que você veio", não iluminação literal).
- **Recompensa:** faltava `rewardOnce` nas duas saídas. Agora a flag própria impede duplicar XP/cultura na visita, conferida pelo motor com flag previamente preservada.
- **Geometria:** o teste original só sondava quatro eixos de 0,8 m; agora verifica folga exata aos sólidos dilatados pelo raio do herói e 32 ângulos. Não foi preciso mover personagens nem alterar mapa/elenco.
- **Integridade:** SHA-256 do núcleo dos oito anteriores, elenco, speakers e cenas preservado. Em integração com #715, apenas `role/summary` já adicionados a Zeinab/Hoda pela main são desconsiderados no hash (não foram modificados nesta missão); confirmado que a resolução local conserva essas duas linhas. Nenhum arquivo de cena anterior ou de elenco global foi alterado pela revisão.

## Limitação real confirmada (motor compartilhado)
No motor existente `src/core/game.ts`, a busca aproximada por `matchChoice` não distingue negação da afirmação. Sonda no A1 do Omar, após abrir o nó `omar_taksi` com `newGame`, posicionar no NPC e executar `step`:

```json
{"entrada":"مش عايز أروح المحطة","escolha":"عايز أروح المحطة، وتذكرة لو سمحت.","ok":true,"no":"omar_taksi_yom","evidencia":false}
```

A frase "não quero ir à estação" avança como se fosse pedido; não ganha evidência de produção própria (o motor exige igualdade para isso). O defeito é compartilhado, não uma variante cadastrada, e não se resolve com uma produção falsa ou resposta de comida para uma recusa. Propor tarefa da zona motor para tratamento contextual de negação sem rejeitar `مفيش مشكلة` e outras expressões legítimas.

## Contratos e limites
- `docs/pedagogia.md` e skills jogo-aprender/jogo-curso: 4 nós por 3 níveis, romanização A1, variantes próprias, erro reformulado e curiosidade; os dois alvos curriculares estão em "ouve e diz". A cena oferece prática de leitura/escrita e não promete certificação CEFR ou escuta real sem áudio.
- `docs/contratos/mundo-cidade.md`: pacote, memória e fichas derivadas validados na fotografia de integração com origin/main, não com stubs. A branch missão antecede esses arquivos, por isso a sonda do contrato é condicional nela. A meta conversa conta as seis fichas autorais e não as derivadas; missões (fios) seguem zero.
- Não há GitHub/vault/produção no ambiente autorizado. Sem acesso externo, sem gasto, navegador ou julgamento visual. A sala, o táxi e as passagens pertencem à situação de diálogo, não são novos interiores, veículos ou transações jogáveis.
