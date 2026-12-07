# Evidências — Issue #207 (Freiburg A1/A2/B1: `rev:`, novidades da Hug, placas e ecos diários)

Data: 06/12/2026 · Branch: `agente/207-adicionar-falas-rev-novidades-da-hug-pla`

## 1. Mapa lexical: antes × depois (`npm run lexico -- --mapa freiburg`)

| Nível | Em uso | Semente (1–2) | Broto (3–7) | Firme (8+) | Uma voz só (2+) | Prontas p/ pedir | Nunca ditas | Voltam (`rev:`) | Cobertura faixa |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **A1** (antes) | 78 | 36 | 32 | 10 | 6 | 14 | 27 | 7 | 99,8% |
| **A1** (depois) | 78 | **0** | 39 | **39** | **0** | **0** | **0** | **78/78** | 99,9% |
| **A2** (antes) | 85 | 35 | 36 | 14 | 7 | 16 | 29 | 7 | 99,9% |
| **A2** (depois) | 85 | **0** | 38 | **47** | **0** | **0** | **0** | **85/85** | 99,9% |
| **B1** (antes) | 86 | 29 | 38 | 19 | 11 | 18 | 28 | 7 | 99,7% |
| **B1** (depois) | 86 | **0** | 39 | **47** | **0** | **0** | **0** | **86/86** | 99,8% |

- **Cobertura global de `rev:` em `freiburg.lexicon`**: **90 / 90** entradas (`revEscritas(freiburg).length === 90`, `revSemPalavra === []`, zero falas ou respostas `rev:` fora do regex `w.re`).
- **Fidelidade por nível**: nenhuma palavra exclusiva de A2/B1 foi vazada para A1 (em uso permaneceu 78 em A1, 85 em A2 e 86 em B1).
- **Duplicação**: zero frases `de` repetidas entre moradores, dias ou nós no conteúdo novo.
- **Saída completa do mapa**: [mapa-lexico-depois.txt](mapa-lexico-depois.txt).

## 2. Densidade por visita (sem paredão de texto)

Varredura sobre todas as combinações de relógio (4 semanas × 7 dias × 3 períodos, sem `rev:` ativo):

| Nó | Máx. falas (sem flags) | Máx. falas (todas as flags de história) |
|---|---:|---:|
| `hug_dia` | 4 | 10 (base já tinha 8; acréscimo de no máx. +1 novidade +1 eco) |
| `yilmaz_dia` | 3 | 3 |
| `meier_dia` | 3 | 5 |
| `hoffmann_dia` | 3 | 4 |
| `selin_dia` | 4 | 4 |
| `nico_dia` | 4 | 4 |
| `sommer_auftrag` | 3 | 4 |
| `seidel_abend` | 3 | 5 |
| `seidel_qui` | 4 | 4 |
| `lenz_sonntag` | 4 | 4 |
| `passant_dia` | 2 | 3 |
| `placa_markt` | 2 | 2 |
| `placa_kornhaus` | 2 | 2 |
| `placa_archiv` | 3 | 3 |
| `placa_kaufhaus` | 3 | 3 |

## 3. Placas da praça (`src/content/freiburg-placas.ts`)

Todas as 4 placas usam `kind: 'placa'`, `speaker: 'schild'`, `if: 'padaria'` e ficam em chão livre, distantes de NPCs, portas, mosaicos, travessia de teste e rotas dos 6 interiores:

| ID | Coordenada | Bloqueada | Dist. mín. NPC | Dist. mín. rotas interiores | Dist. travessia `moradores.test` |
|---|---|---|---:|---:|---:|
| `tafel-markt` | `{ x: 26, z: -26 }` | `false` | 24,2 m | 22,1 m | 22,2 m |
| `tafel-kornhaus` | `{ x: -10, z: -34.5 }` | `false` | 8,7 m | 28,9 m | 42,1 m |
| `tafel-archiv` | `{ x: -31, z: -34.5 }` | `false` | 19,6 m | 7,9 m | 49,0 m |
| `tafel-kaufhaus` | `{ x: -37.5, z: 20.2 }` | `false` | 7,3 m | 10,9 m | 25,1 m |
