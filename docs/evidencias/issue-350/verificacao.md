# Evidências — issue 350

## npm run metas -- freiburg --eixo ambiente --minimo 3
```
Freiburg · Münsterplatz · céu, luz e chão próprios: 3 / 3 ✓ bateu, pare aqui
exit=0
```

## npm run metas -- freiburg (linha do eixo)
```
Freiburg · Münsterplatz (freiburg): 8/11 metas batidas
  ✓ céu, luz e chão próprios                              3 / 3
```

## testes do ambiente
```
 ✓ src/render/scene-interiores.test.ts > createView mantém elenco definitivo e GLTF tardio da ronda sob streetRoot; só monta interiores ao entrar 322ms
 ✓ src/render/scene-interiores.test.ts > createView não instancia bicicleta dentro de interior e só a cria sob streetRoot ao voltar para a praça 180ms
 ✓ src/render/scene-interiores.test.ts > createView monta Xi'an sem nada europeu e só monta o interior paomo-laoma ao entrar 82ms
 ✓ src/core/luz.test.ts > luz pela hora > dia claro sem lampião, noite com lampião e sol abaixo do horizonte 3ms
 ✓ src/core/luz.test.ts > luz pela hora > passa sem salto: nenhum minuto muda a intensidade do sol mais que 0,05 53ms
 ✓ src/core/luz.test.ts > luz pela hora > névoa sempre discreta (some a ~30% só depois de 60 m ou mais, de dia) 0ms
 ✓ src/core/luz.test.ts > luz pela hora > ?hora= força a hora para ver noite ou manhã 1ms
 ✓ src/core/luz.test.ts > luz com perfil da cidade (MapData.ambiente.luz) > sem perfil (ou perfil vazio), a luz é exatamente a de sempre 14ms
 ✓ src/core/luz.test.ts > luz com perfil da cidade (MapData.ambiente.luz) > dois perfis dão luzes diferentes de dia 1ms
 ✓ src/core/luz.test.ts > luz com perfil da cidade (MapData.ambiente.luz) > a noite e os lampiões são os mesmos em toda cidade 0ms
 ✓ src/core/luz.test.ts > luz com perfil da cidade (MapData.ambiente.luz) > com o perfil de Freiburg passa sem salto minuto a minuto 74ms
 ✓ src/core/luz.test.ts > luz com perfil da cidade (MapData.ambiente.luz) > névoa de Freiburg continua discreta de dia 0ms
 ✓ src/render/ambiente.test.ts > ambiente por cidade (MapData.ambiente) > Freiburg declara céu, luz e chão próprios 3ms
 ✓ src/render/ambiente.test.ts > ambiente por cidade (MapData.ambiente) > sem ambiente, monta exatamente o padrão de sempre 8ms
 ✓ src/render/ambiente.test.ts > ambiente por cidade (MapData.ambiente) > duas cidades montam céu, IBL, sol, hemisfério, névoa, fundo, exposição, AO e chão diferentes 8ms
 ✓ src/render/ambiente.test.ts > ambiente por cidade (MapData.ambiente) > o relógio (tempo) não apaga o perfil da cidade, de dia; a noite segue o ciclo comum 12ms
 ✓ src/render/ambiente.test.ts > ambiente por cidade (MapData.ambiente) > resolverAmbiente e urlChao: padrão quando falta, barra inicial normalizada 3ms
 ✓ src/render/ambiente.test.ts > ambiente por cidade (MapData.ambiente) > o chão de Freiburg existe, é JPEG e está em CREDITOS.md com CC0 e sha256 real 2ms
 Test Files  3 passed (3)
      Tests  18 passed (18)
```

## npm run check && npm run build
```
check exit=0 · Tests  919 passed (919)
build exit=0
```

## textura
```
public/texturas/chao_freiburg.jpg JPEG 1024x1024 1024x1024+0+0 8-bit sRGB 220977B 0.000u 0:00.000
4a32404b365d4fea5c4cfe18aefc1fb2cc6b94899489c36c4f8837729f9d7a49  public/texturas/chao_freiburg.jpg
```
