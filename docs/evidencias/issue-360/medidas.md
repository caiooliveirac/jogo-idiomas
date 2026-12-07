# Strasbourg · área caminhável 8260 → 12390 m² (issue 360)

- bounds antes: x −40…30, z −84…34 → 70 × 118 = 8260 m²
- bounds depois: x −40…65, z −84…34 → 105 × 118 = 12390 m² (lote ≥ 12260; meta final 15000 fica para o próximo lote)
- caixas: 18 → 23 (5 casas comuns novas, todas no fim de `boxes`; as 18 antigas intactas, mesma ordem)
- vagas do casario: 24 → 50 (26 novas, só `strasbourg-casa1..6`)

| caixa nova | x | z | frente | vagas |
|---|---|---|---|---|
| costas com costas do flanco leste | 27…35 | −50…−32 | +x | 3 × 6,0 m |
| fileira leste norte | 42…65 | −84…−48 | −x | 6 × 6,0 m |
| fileira leste sul | 42…65 | −48…−6 | −x | 7 × 6,0 m |
| Rua do Cais, fileira norte | 42…65 | −6…3 | +z | 4 × 5,75 m |
| quarteirão sudeste (Ill) | 31…65 | 13…34 | −z | 6 × 5,67 m |

Vãos entre paredes (nominal; o teste mede com raio de colisão e exige ≥ 6,5 m):
- rua nova norte-sul x 35–42: 7 m
- Rua do Cais no trecho leste z 3–13: 10 m
- descida ao Quai de l'Ill x 24–31: 7 m
- largo leste da Kammerzell (x 21–42, z −32…3): aberto; casa nova mais próxima da Kammerzell a 7,2 m

Alturas das 26 vagas novas (mesma conta de `casaNaVaga`, herói 1,74 m): 10,0 m a 16,1 m = 5,8 a 9,2 alturas de gente
(as antigas da cidade: 10,6 a 19,3 m = 6,1 a 11,1). Teste: `src/render/proporcao.test.ts`, faixa 5,5–12.
