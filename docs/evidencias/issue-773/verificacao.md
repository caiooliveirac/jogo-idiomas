# Revisão numérica — #773 / missão #737

Base de comparação: `origin/main` (merge-base `8a589154`); integração t1–t4 `a6587407`.
Revisão `eb068735`, patch `11446325`, medição `a794cf6d`.

- Testes direcionados: `npx vitest run src/core/game.test.ts src/core/conversa/aprendizado.test.ts src/ui/hud.test.ts src/ui/conversa-livre.test.ts src/ui/conversa-ux-regua.test.ts`: 5 arquivos, 110 testes aprovados.
- `npx vitest run src/ui/missao.test.ts scripts/medir-conversa-mobile.test.ts src/ui/conversa-ux-regua.test.ts src/ui/cairo-rtl.test.ts src/ui/seguranca-paineis.test.ts src/ui/guia-integracao.test.ts`: 6 arquivos, 78 testes aprovados.
- após ajustar a execução headless: `npx vitest run scripts/medir-conversa-mobile.test.ts`: 6 testes aprovados.
- Primeira execução completa: só o teste de entrega falhou, pelo teto de 4 KiB do patch do vault (5376 B, base já com 4094 B). Preservados integralmente os handoffs anteriores em [arquivo de reconciliação](handoffs-vault-anteriores.md); patch final 4075/4096 B.
- `npm run check && npm run build` **exit 0**: 248/248 arquivos; 3938 testes aprovados e 1 ignorado (3939 no total); 0 falhas; 0 referências a API paga em src/ (536 arquivos); 43 links relativos válidos. [Check](check-final.txt) · [Build](build-final.txt).
- `npm run medir:conversa -- --json docs/evidencias/issue-773/medicao.json` **exit 0**, 50 invariantes aprovados. [JSON](medicao.json) · [Saída](medicao.txt). Primeira tentativa parcial, sem erro de console, teve timeout no WebGL por software: [JSON](medicao-primeira-tentativa.json) · [Saída](medicao-primeira-tentativa.txt).

| Viewport | Painel | Menor leitura/fala (px) | Alvo mínimo (L×A) | Textos/alvos | Máx. subpainéis/campos/mics | Respostas à vista | Campo visível (L×A) |
|---|---|---:|---:|---:|---:|---:|---:|
| 390×844 | Cena | 14/17 | 44×44 | 14/11 | 1/1/1 | 2/2 | sim (188×44) |
| 390×844 | Livre | 14/18 | 44×44 | 12/14 | 1/1/1 | 2/2 | sim (153,1×44) |
| 1440×900 | Cena | 14/17 | 44×44 | 14/11 | 1/1/1 | 2/2 | sim (458×44) |
| 1440×900 | Livre | 14/18 | 44×44 | 12/13 | 1/1/1 | 2/2 | sim (193,1×44) |

Entrada/proximidade: 0/0 painéis nos dois tamanhos. Erros de console/página: 0/0. Fala inicial integralmente visível, foco automático não observado. Escalas medidas na cena: 17/19,04/21,25 px. Folha mobile livre 506,4 px (60% de 844), margem superior 337,6 px; cena 466 px, margem superior 366 px. Desktop livre 430×876, margem esquerda 998 px.

Método: Freiburg/A1, Chromium headless, software SwiftShader, perfil gráfico leve nas duas dimensões CSS (sem GPU física); servidor estático local com API simulada vazia para usar motor local. Posição do jogador configurada na fixture pelo estado e convite da cena aceito pelo botão real; conversa livre aberta pelo estado de convite aceito. Cliques DOM em controles visíveis, aferição dos subpainéis após cada troca. Checagem geométrica da margem livre é proxy de área disponível do mundo, não de visibilidade do NPC 3D. Fonte/alvo medidos na apresentação inicial dos dois painéis; alternância aferida pelas contagens. A2/B1, demais escritas e RTL são cobertos pelos testes sem navegador. Nenhuma captura de tela, inspeção de imagem, FPS ou julgamento artístico.
