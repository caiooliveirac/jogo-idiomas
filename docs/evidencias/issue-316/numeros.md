# #316 — arquitetura greybox do Cairo, horizonte e placas RTL: números (sem navegador)

Malhas (chamadas de desenho, sem sombra) e instâncias por peça egípcia, medidas em `THREE.Group` no vitest.
As paredes e o recuo da porta vêm de `buildingSolids` (como em toda cidade) e não entram aqui.

| peça | malhas | instâncias |
|---|---|---|
| casaCairo (8×8 m, 3 pav.) | 1 | 79 |
| mesquita monumental (14×12 m, h 9) | 8 | 77 |
| sabil-kuttab (6×5 m, h 7) | 1 | 55 |
| arcoCairo (vão 7 m, h 6,5) | 4 | 0 |

- Casa: platibanda, cornija, moldura da porta, janelas e muxarabis numa só `InstancedMesh`; sem telhado de duas águas.
- Mesquita monumental (Qalawun): 1 instanciada (parapeito ameado, moldura, ablaq e tiraz) + tambor + cúpula + 5 peças do minarete.
- Sabil-kuttab (lado menor < 7 m): 1 instanciada (ablaq, tiraz, grades de bronze do sabil, loggia de madeira do kuttab); sem cúpula nem minarete.
- Arco: 2 pilares (os mesmos sólidos da colisão) + painel extrudado com arco pontudo de dois centros + cornija.

Horizonte: em `estilo: 'egito'` nenhum casario europeu; campo `#c4a777` e cristas em ocre/areia
(`#a8875c`, `#c2a57c`, `#d9c7a4`). Freiburg, Strasbourg e Kyoto continuam com campo `#7d8a5c` e cristas verdes (teste).

Verificação final: `npm run check` → saída 0 (Test Files 75 passed (75), Tests 826 passed (826)); `npm run build` → saída 0.
