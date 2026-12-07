# #272 — arquitetura greybox do Cairo: números (sem navegador)

Malhas (chamadas de desenho, sem contar sombra) e instâncias por peça, medidas em `THREE.Group` no vitest
(as paredes e o recuo da porta vêm de `buildingSolids`, como em toda cidade; não entram aqui):

| peça | malhas | instâncias |
|---|---|---|
| casaCairo (8×8 m, 3 pav.) | 1 | 79 |
| mesquita (12×10 m, h 8) | 8 | 47 |
| arcoCairo (vão 7 m, h 6,5) | 4 | 0 |

- Casa: platibanda, cornija, moldura da porta, janelas e muxarabis numa só `InstancedMesh`.
- Mesquita: 1 instanciada (parapeito ameado + moldura) + tambor + cúpula + 5 peças do minarete.
- Arco: 2 pilares (os mesmos sólidos da colisão) + painel extrudado com arco pontudo de dois centros + cornija.

Verificação final: `npm run check && npm run build` → saída 0 (74 arquivos de teste, 815 testes; build sem erro de tipo).
