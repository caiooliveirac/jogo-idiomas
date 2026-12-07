# issue #356 — revisão adversarial (t2) do ambiente por cidade (t1 #350 / PR #355)

Data: 2026-12-07 · branch `agente/356-revisar-ambiente-por-cidade-procedencia` · IA: qwen
Método: auditoria do diff real `46756bc..HEAD` por código + testes sem navegador + números. Sem captura de tela, sem análise de imagem (julgamento visual é do dono).

## Parecer ponto a ponto (pedido da issue)

1. **Persistência da luz no ciclo de hora — APROVADO.** `tempo()` chama `luzDaHora(h, perfil)` com `perfil = resolverAmbiente(ambiente).luz` (`src/render/ambiente.ts`); o relógio não apaga o perfil. O perfil pesa por `1 - noite` (`src/core/luz.ts` → `aplicarPerfil`): noite plena idêntica ao ciclo comum em qualquer cidade. Transição suave minuto a minuto provada para Freiburg, para um segundo perfil distinto e para um perfil forte (peso 1, elevação +8°, azimute +20°, escalas 1.4/0.6/1.1): `|ΔintensidadeSol| < 0.05`, `|ΔdensidadeNevoa| < 0.001`, `|Δexposição| < 0.02`, `|Δelevação| < 0.5°` em 1440 minutos. Névoa de Freiburg discreta de dia (teste de opacidade a 40 m < 0.1).
2. **Céu, IBL, fundo e AO — APROVADO.** `ceu2` (PMREM) recebe os mesmos uniforms do `Sky` visível na montagem; o PMREM é refeito quando o sol anda > 2° e a direção do IBL nunca fica mais de 2° atrás do Sky visível (teste novo). `streetBg` nasce de `ceu.fundoDia` (`scene.ts`), `streetFog` é sobrescrito pela luz das 15h com perfil na montagem e a cada `tempo()`, `environmentIntensity` e `ao.configuration` (cor/intensidade) vêm do ambiente da cidade. `info()` e os passes (N8AO → Bloom → Output → SMAA) intactos para `scripts/nitidez.mjs` (contrato `largura/desenhos/triangulos` inalterado).
3. **Chão CC0 e procedência — APROVADO.** `public/texturas/chao_freiburg.jpg`: JPEG progressivo completo (SOI `ffd8`, EOI `ffd9`, SOF2), 1024×1024, 220 977 B (216 KB). `sha256sum` = `4a32404b365d4fea5c4cfe18aefc1fb2cc6b94899489c36c4f8837729f9d7a49`, idêntico à linha de `public/texturas/CREDITOS.md` (Poly Haven `cobblestone_floor_08`, Rob Tuytel, URL oficial + URL de download + md5 do original + nota de recompressão + CC0 1.0). `chao_paralelepipedo.jpg` intacto (fallback). `texturaChao` preserva `SRGBColorSpace`, `RepeatWrapping`, `anisotropy = min(8, capacidade)`, `repeat = lado/2.4` — agora com teste.
4. **Rigor do teste entre duas cidades — APROVADO COM REFORÇO.** O teste monta o `montarAmbiente` real (só PMREM/composer/passes/TextureLoader são dublês; Sky, luzes, névoa e cores reais) e compara Freiburg × padrão × segunda cidade com ambiente próprio, antes e depois de `tempo()` às 10h/15h/23h — não é tautológico (objetos independentes, valores concretos). O caminho `createView` é provado em `scene-interiores.test.ts`: Freiburg repassa o mesmo objeto `freiburgMapa.ambiente` e `'chao_freiburg.jpg'`; Xi'an (cidade real sem ambiente) repassa `undefined`/`undefined` e fundo padrão — acrescentado nesta revisão. Brechas fechadas: ver achados F2–F8.
5. **Escopo, pureza, zero regressão — APROVADO.** Diff real do t1 toca só: `map.ts`, `luz.ts`, `ambiente.ts`, `scene.ts`, `freiburg-mapa.ts` (+11 linhas, só o campo `ambiente`), testes, textura e CREDITOS. Nenhum outro mapa, prédio, prop, NPC ou âncora mudou. `src/core/` sem DOM/rede; `src/content/` só dados + `import type`. **Nota:** `origin/main` avançou 2 commits (#353, #351) depois da base da branch; as "remoções" de `strasbourg-mapa.ts`/`xian-mapa.ts` no diff contra `origin/main` são só a main à frente. `git merge-tree --write-tree origin/main HEAD` sai 0 (merge limpo, arquivos disjuntos).
6. **Aceite — VERDE.** `npm run metas -- freiburg --eixo ambiente --minimo 3` exit 0 (`3 / 3 ✓`); `npm run metas -- freiburg` mostra `✓ céu, luz e chão próprios 3 / 3`; Strasbourg, Kyoto e Xi'an seguem `0 / 3`. `npm run check` exit 0: 81 arquivos, **927 testes** (919 do t1 + 8 desta revisão), peso/currículo/validar-entrega/escala ok. `npm run build` exit 0. `dist/` não commitado.

## Achados corrigidos nesta revisão

- **F1 (hazard latente, código):** a montagem duplicava constantes das 15h (`renderer.toneMappingExposure = 0.88 * exposicao` e `sun.color = SOL.cor`), que divergiriam silenciosamente de `luzDaHora(15)` se as chaves de `luz.ts` mudassem. Agora tudo sai de `l15 = luzDaHora(15, perfil)` (exposição e cor do sol incluídas). Comportamento idêntico hoje; teste novo "a montagem inicial é exatamente a luz das 15h" trava o invariante.
- **F2 (brecha de teste):** propriedades de `texturaChao` não eram verificadas → teste novo: SRGB, RepeatWrapping, anisotropy (1 em GPU fraca, teto 8 em GPU forte), repeat `/2.4`, fallback sem `chao`.
- **F3 (brecha de teste):** JPEG validado só pelos 3 primeiros bytes → agora EOI (`ffd9`, arquivo não truncado) + dimensões ≤ 1024×1024 por parse puro do marcador SOF (`dimensoesJpeg`).
- **F4 (brecha de teste):** IBL inspecionado só na montagem → teste novo: `tempo()` refaz o PMREM (≥ 2 gerações), uniforms da cidade sobrevivem ao relógio e direção do IBL ≤ 2° do Sky visível, nas três cidades.
- **F5 (brecha de teste):** noite comparada só em sol/névoa → agora hemisfério e exposição iguais ao padrão às 23h; lampiões (`emissiveIntensity` 4.0 à noite / 0.6 de dia, iguais em toda cidade); bloom (0.67 / 0.12); ouvintes de luz (horizonte/estrelas) recebem a luz da cidade de dia e a comum à noite (`noite = 1`).
- **F6 (brecha de teste):** suavidade minuto a minuto só com o perfil de Freiburg → agora também com o segundo perfil e com um perfil forte (blindagem do contrato para as próximas cidades).
- **F7 (brecha de teste):** caminho padrão do `createView` não provado → Xi'an sem ambiente: `undefined` repassado, fundo `b8d4dc`; Freiburg: fundo `c6d8da` (= `ceu.fundoDia`).
- **F8 (guarda de contrato):** teste novo percorre `world.cities`: toda cidade com `ambiente` deve declarar cores `#rrggbb` (cor inválida vira NaN silencioso em `mix()`), números finitos, `peso` 0–1 e chão existente com sha256 + CC0 (Poly Haven/ambientCG) em CREDITOS.md. Strasbourg/Kyoto/Xi'an entram automaticamente quando declararem ambiente.
- **F9 (menor):** `urlChao('')` cai no fallback (teste).

## Não corrigido de propósito (julgamento visual do dono)

- **Repeat do chão 2.4 m × textura que cobre 2 m:** pedras ~20% maiores que o real. Proposta documentada do t1, mantida para não decidir arte sem o dono. Se o Caio preferir escala física, trocar o divisor para 2.0 só para texturas com cobertura declarada (decisão futura, por cidade).
- Valores do perfil de Freiburg (Art Bible §4) e `fundoNoite`/`intensidadeAmbiente` próprios: proposta não validada a olho; à noite o IBL fica levemente mais claro que o padrão (0.102 vs 0.09) por desenho (`ceu` é da cidade).
- Sem normal/roughness map no chão novo (peso mobile): só Diffuse, como o t1 documentou.

## Comandos (saídas completas nos arquivos ao lado)

| Comando | Resultado |
|---|---|
| `npm run metas -- freiburg --eixo ambiente --minimo 3` | exit 0 · `3 / 3 ✓` ([metas.txt](metas.txt)) |
| `npm run metas` | Freiburg ✓ 3/3; Strasbourg/Kyoto/Xi'an 0/3 ([metas.txt](metas.txt)) |
| `sha256sum` + `identify` do chão | confere com CREDITOS.md · 1024×1024 · 216 KB ([textura.txt](textura.txt)) |
| `npx vitest run src/core/luz.test.ts src/render/ambiente.test.ts src/render/scene-interiores.test.ts` | 26/26 (18 baseline + 8 novos) |
| `npm run check` | exit 0 · 81 arquivos · 927 testes ([check.txt](check.txt)) |
| `npm run build` | exit 0 ([build.txt](build.txt)) |
| `git merge-tree --write-tree origin/main HEAD` | exit 0 · merge limpo ([escopo-merge.txt](escopo-merge.txt)) |
