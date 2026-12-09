# Evidência executável — revisão de Xi’an #772

Base da integração: 02b2579; origin/main disponível: fca4858. Nenhum navegador, API paga ou publicação.

## Regressões reproduzidas

- A primeira execução da suíte independente: 20 falhas / 58 testes. As 18 combinações nó × nível continham produção copiada da opção exibida; a intenção de data do Liú Shīfu caía na curiosidade e a intenção de conta/embrulho da Fāng Lì B1 não era reconhecida.
- Foram substituídas as variantes copiadas, sem flexibilizar a evidência pedagógica do motor. Todas as três variantes de cada escolha certa agora exigem produção autoral direta e após a errada (54 × 2).
- Todas as opções digitadas isoladamente retornam a própria escolha. Foram exercitadas duas formas naturais certas e duas erradas por nó × nível, além das variantes explícitas. Segunda rodada (sobre a main): uma recusa de QR em B1, 手机坏了，不扫码, acionava a saída de pagamento. O distrator agora diz explicitamente 不扫码, e a regressão passou.

## Testes direcionados
~~~text
 Test Files  3 passed (3)
      Tests  132 passed | 1 skipped (133)
   Start at  17:31:49
   Duration  3.61s (import 40%, tests 40%, transform 19%, worker 1%)

    Isolate  3 workers spawned · ~141ms startup each (spawn + environment, per file)
             at least ~281ms faster with isolate: false — reuses workers across files instead of one per file

 RUN  v5.1.2 /work/repo


 Test Files  2 passed (2)
      Tests  64 passed (64)
   Start at  17:33:55
   Duration  3.16s (import 38%, tests 37%, transform 24%, worker 1%)

~~~

Teste adversarial final local:

~~~text
RUN  v5.1.2 /work/repo


 Test Files  2 passed (2)
      Tests  118 passed | 1 skipped (119)
   Start at  17:35:27
   Duration  4.72s (tests 44%, import 33%, transform 23%)

    Isolate  2 workers spawned · ~292ms startup each (spawn + environment, per file)
             at least ~292ms faster with isolate: false — reuses workers across files instead of one per file
~~~

## Motor portável — prova sobre a main local

A integração precede #613/#620 (não contém src/core/pacote-cidade.ts). A suíte usa import.meta.glob com skip explícito somente nessa base. Em /tmp/772-portavel extraí src, scripts, server e configs de origin/main, reutilizei dependências locais e apliquei apenas conteúdo dos dois fios e o teste. Uma resolução local de três vias em xian.ts preservou metadados pacote/role/summary da main e acrescentou capítulos, flags, fios, diálogo e léxico de t1. Sem commits ou alterações na main. Config Vitest mínima sem preparação de assets, pois a suíte é core puro. O reset executado nesta cópia utiliza preservarEmNovaVisita real.
~~~text
npx vitest run --config audit.config.mjs

 RUN  v5.1.2 /tmp/772-portavel


 Test Files  1 passed (1)
      Tests  87 passed (87)
   Start at  17:35:39
   Duration  1.81s (tests 38%, transform 35%, import 26%)

~~~

## Metas, léxico e currículo
~~~text

> metas
> node scripts/metas.mjs xian --eixo missoes --minimo 6

Xi'an · Beiyuanmen · missões (fios do caderno): 6 / 6 ✓ bateu, pare aqui

> lexico
> node scripts/lexico.mjs xian

Nada a corrigir em xian.

> curriculo
> node scripts/curriculo.mjs --checar

matriz do currículo em dia
~~~

## Zonas
~~~text

> zonas
> node scripts/zonas.mjs --base origin/main --zona cidade:xian

dentro da zona cidade:xian (15 arquivos)
M	docs/curriculo/matriz-zh.md
A	docs/evidencias/issue-631/verificacao.md
M	public/voz/manifest/xian.json
A	src/content/xian-ditu.ts
A	src/content/xian-lazi.ts
M	src/content/xian.ts
M	src/core/xian-bangmang.test.ts
A	src/core/xian-ditu.test.ts
M	src/core/xian-fios-4-revisao.test.ts
A	src/core/xian-fios-6-revisao.test.ts
M	src/core/xian-fios-revisao.test.ts
M	src/core/xian-jiaren.test.ts
A	src/core/xian-lazi.test.ts
M	src/core/xian-meitian.test.ts
R095	src/core/zhonglou.test.ts	src/core/xian-zhonglou.test.ts
~~~
A única exceção prevista no enunciado já foi eliminada por t1: rename R095 de src/core/zhonglou.test.ts para src/core/xian-zhonglou.test.ts. O diff de t1 nesse teste trocou at(-1) por findIndex > 0, filtrou os dois percursos pelos quatro fios originais e substituiu lista/contagem exatas por arrayContaining e mínimo 4. Esta revisão não o alterou. Nenhum manifesto de outra cidade, matriz global ou motor foi alterado.

## Verificação completa

Comando: `npm run check && npm run build` — código de saída 0.
A auditoria direcionada final e o typecheck foram repetidos separadamente depois da última correção de conteúdo (achada enquanto o check completo rodava).
Trechos observados:

~~~text
Test Files  196 passed (196)
Tests  3325 passed | 1 skipped (3326)
Duration 369.92s
matriz do currículo em dia
=== VALIDAÇÃO DE ENTREGA: PASS ===
Cidades validadas: 5 · Quests: 13 · Desafios: 14
[PASS] xian (zh) — densidade: 10 NPCs úteis · 31 locais nomeados / 23 placas · áudio: 0/812 MP3
Custos / fronteira: 0 referências a APIs pagas em src/ (432 arquivos)
Constituição: 42 links relativos verificados (0 quebrados)
vite v8.4.1 building client environment for production...
✓ 258 modules transformed.
✓ built in 1.28s
vite v8.4.1 building ssr environment for production...
✓ 379 modules transformed.
✓ built in 238ms
~~~

O skip é precisamente o teste de pacote ausente da base da integração (87/87 na cópia da main). Avisos não bloqueantes de chunk >900 kB, import dinâmico ineficaz do modelo e futura configuração Vite nativa são do build global. Nenhum FPS foi medido.
