# Números observados — issue #481 (Cairo · céu, luz e chão próprios)

Gerado por código (sem navegador): `luzDaHora` de `src/core/luz.ts` com os perfis reais de `src/content/*-mapa.ts`.

Reverificado em 07/12/2026 após rebase na `main` (`c7e1425`, #558): todas as tabelas abaixo foram
regeneradas do código real e conferem dígito a dígito com os valores originais — `luz.ts`,
`render/ambiente.ts` e os perfis `ambiente` das cinco cidades não mudaram na base nova (só rótulos
de mapa em Freiburg/Strasbourg). sha256 de `chao_cairo.jpg` inalterado
(`435f6c86ad1b987b0cb824ad2034d17be8a7fb9d313014066f5778f2cae06614`).

## Perfil declarado do Cairo (`cairoMapa.ambiente`)

```json
{
  "ceu": {
    "turbidity": 9,
    "rayleigh": 1.15,
    "mieCoefficient": 0.013,
    "mieDirectionalG": 0.88,
    "fundoDia": "#d6d8ca",
    "fundoNoite": "#1f1b34",
    "intensidadeAmbiente": 0.38
  },
  "luz": {
    "corSol": "#ffe6b8",
    "intensidadeSol": 1.18,
    "ceuHemi": "#c3d2d6",
    "chaoHemi": "#b08a5e",
    "intensidadeHemi": 0.9,
    "corNevoa": "#dcc49a",
    "densidadeNevoa": 1.15,
    "exposicao": 0.99,
    "peso": 0.52,
    "corAO": "#362a20",
    "intensidadeAO": 2.8,
    "elevacao": 16,
    "azimute": -14
  },
  "chao": "chao_cairo.jpg"
}
```

## luzDaHora por cidade (elevação °, azimute °, sol, intensidade do sol, hemisfério céu/chão, intensidade hemi, névoa cor/densidade, exposição, noite)

### 10h

| cidade | elev | azim | corSol | intSol | ceuHemi | chaoHemi | intHemi | corNevoa | densNevoa | exposicao | noite |
|---|---|---|---|---|---|---|---|---|---|---|---|
| padrão | 15.00 | 150.0 | #ffe2bd | 2.100 | #bfd8e8 | #8a6a50 | 0.550 | #e4dccd | 0.00500 | 0.8800 | 0.00 |
| Freiburg | 15.00 | 150.0 | #ffd6a4 | 2.268 | #c4daea | #926f53 | 0.578 | #e8d8c0 | 0.00450 | 0.9064 | 0.00 |
| Strasbourg | 15.00 | 144.0 | #ffdbb8 | 1.995 | #c7d9e6 | #96705b | 0.616 | #e3d8ce | 0.00650 | 0.8536 | 0.00 |
| Kyoto | 23.00 | 158.0 | #ffe8c8 | 2.184 | #c1d8e5 | #85715e | 0.594 | #dfded2 | 0.00560 | 0.8888 | 0.00 |
| Xi'an | 25.00 | 162.0 | #ffdfb4 | 2.352 | #cad6d9 | #96795a | 0.528 | #e4d9c2 | 0.00600 | 0.9240 | 0.00 |
| Cairo | 31.00 | 136.0 | #ffe4ba | 2.478 | #c1d5df | #9e7b57 | 0.495 | #e0d0b2 | 0.00575 | 0.8712 | 0.00 |

### 12.5h

| cidade | elev | azim | corSol | intSol | ceuHemi | chaoHemi | intHemi | corNevoa | densNevoa | exposicao | noite |
|---|---|---|---|---|---|---|---|---|---|---|---|
| padrão | 21.00 | 180.0 | #fff1db | 2.200 | #c6dcec | #8a6a50 | 0.500 | #e6e0d4 | 0.00450 | 0.8600 | 0.00 |
| Freiburg | 21.00 | 180.0 | #ffdeb5 | 2.376 | #c7dcec | #926f53 | 0.525 | #e9dac4 | 0.00405 | 0.8858 | 0.00 |
| Strasbourg | 21.00 | 174.0 | #ffe4ca | 2.090 | #cbdce9 | #96705b | 0.560 | #e4dbd2 | 0.00585 | 0.8342 | 0.00 |
| Kyoto | 29.00 | 188.0 | #fff1da | 2.288 | #c5dae8 | #85715e | 0.540 | #e1e0d7 | 0.00504 | 0.8686 | 0.00 |
| Xi'an | 31.00 | 192.0 | #ffe7c3 | 2.464 | #ced8db | #96795a | 0.480 | #e5dbc6 | 0.00540 | 0.9030 | 0.00 |
| Cairo | 37.00 | 166.0 | #ffebc9 | 2.596 | #c4d7e1 | #9e7b57 | 0.450 | #e1d1b6 | 0.00517 | 0.8514 | 0.00 |

### 15h

| cidade | elev | azim | corSol | intSol | ceuHemi | chaoHemi | intHemi | corNevoa | densNevoa | exposicao | noite |
|---|---|---|---|---|---|---|---|---|---|---|---|
| padrão | 14.00 | 215.0 | #ffd9a0 | 2.300 | #bfd8e8 | #8a6a50 | 0.550 | #e6d6bd | 0.00500 | 0.8800 | 0.00 |
| Freiburg | 14.00 | 215.0 | #ffd194 | 2.484 | #c4daea | #926f53 | 0.578 | #e9d5b7 | 0.00450 | 0.9064 | 0.00 |
| Strasbourg | 14.00 | 209.0 | #ffd5a6 | 2.185 | #c7d9e6 | #96705b | 0.616 | #e4d5c4 | 0.00650 | 0.8536 | 0.00 |
| Kyoto | 22.00 | 223.0 | #ffe3b8 | 2.392 | #c1d8e5 | #85715e | 0.594 | #e1dac9 | 0.00560 | 0.8888 | 0.00 |
| Xi'an | 24.00 | 227.0 | #ffdaa5 | 2.576 | #cad6d9 | #96795a | 0.528 | #e5d6ba | 0.00600 | 0.9240 | 0.00 |
| Cairo | 30.00 | 201.0 | #ffe0ac | 2.714 | #c1d5df | #9e7b57 | 0.495 | #e1cdab | 0.00575 | 0.8712 | 0.00 |

### 23h

| cidade | elev | azim | corSol | intSol | ceuHemi | chaoHemi | intHemi | corNevoa | densNevoa | exposicao | noite |
|---|---|---|---|---|---|---|---|---|---|---|---|
| padrão | -23.96 | 27.0 | #a9bcff | 2.000 | #6a84c0 | #3a3446 | 4.000 | #26304a | 0.01000 | 1.2500 | 1.00 |
| Freiburg | -23.96 | 27.0 | #a9bcff | 2.000 | #6a84c0 | #3a3446 | 4.000 | #26304a | 0.01000 | 1.2500 | 1.00 |
| Strasbourg | -23.96 | 27.0 | #a9bcff | 2.000 | #6a84c0 | #3a3446 | 4.000 | #26304a | 0.01000 | 1.2500 | 1.00 |
| Kyoto | -23.96 | 27.0 | #a9bcff | 2.000 | #6a84c0 | #3a3446 | 4.000 | #26304a | 0.01000 | 1.2500 | 1.00 |
| Xi'an | -23.96 | 27.0 | #a9bcff | 2.000 | #6a84c0 | #3a3446 | 4.000 | #26304a | 0.01000 | 1.2500 | 1.00 |
| Cairo | -23.96 | 27.0 | #a9bcff | 2.000 | #6a84c0 | #3a3446 | 4.000 | #26304a | 0.01000 | 1.2500 | 1.00 |

Às 23h (noite plena) o Cairo é idêntico ao padrão em todos os campos: `true`; às 0h: `true`.

## Passagem suave minuto a minuto (24 h, perfil do Cairo)

| grandeza | máx Δ/minuto | teto do teste |
|---|---|---|
| intensidadeSol | 0.01547 | < 0.05 |
| densidadeNevoa | 0.0000415 | < 0.001 |
| exposicao | 0.00584 | < 0.02 |
| elevacao | 0.37986 | < 0.5 |

## Névoa de dia (FogExp2: cobertura = 1 − exp(−(40·dens)²) a 40 m)

| hora | densidade Cairo | densidade padrão | cobertura a 40 m |
|---|---|---|---|
| 10h | 0.00575 | 0.00500 | 5.15% |
| 12.5h | 0.00517 | 0.00450 | 4.19% |
| 13h | 0.00523 | 0.00455 | 4.29% |
| 15h | 0.00575 | 0.00500 | 5.15% |

## Chão (`public/texturas/chao_cairo.jpg`)

- Origem: Poly Haven `sandstone_blocks_08` (Sandstone Blocks 08, Rob Tuytel), Diffuse 1K JPEG, CC0 1.0 — https://polyhaven.com/a/sandstone_blocks_08
- Original: 242776 bytes, md5 `9b74a03abb0ff86619c4b6bf21f4fbf3` (confere com a API do Poly Haven), sha256 `0cac65461ba33003b8a27b03c2b87f3393a824a9a98036c4c8de6182a1449369`
- Recompressão: ImageMagick `-strip -interlace JPEG -sampling-factor 4:2:0 -quality 80`
- Commitado: 67062 bytes, 1024×1024 (identify), cabeçalho `ffd8ff`, fim `ffd9`
- sha256 do commitado: `435f6c86ad1b987b0cb824ad2034d17be8a7fb9d313014066f5778f2cae06614`
- sha256 das outras texturas de chão (todas distintas):
  - chao_paralelepipedo.jpg: `0278fb5a15d235bf029bd526cb10ecb7cdfaeb249e13fc5a35b3d0217350e0f7`
  - chao_freiburg.jpg: `4a32404b365d4fea5c4cfe18aefc1fb2cc6b94899489c36c4f8837729f9d7a49`
  - chao_strasbourg.jpg: `10761b2b379fd25bc852d68c7c37accd21065608e4315b209e8b1f835288823f`
  - chao_kyoto.jpg: `c923391e83d005aa1f2406e2cfe67e1894cf7f19d59ac50aac21df53bc98db5a`
  - chao_xian.jpg: `91d75cdc809502a4c213f2f3d59b960b186dd300d748812e69eaacff3cfa3ffc`

## Céu resolvido (resolverAmbiente) — Cairo × padrão

| campo | padrão | Cairo |
|---|---|---|
| ceu.turbidity | 6 | 9 |
| ceu.rayleigh | 1.6 | 1.15 |
| ceu.mieCoefficient | 0.006 | 0.013 |
| ceu.mieDirectionalG | 0.82 | 0.88 |
| ceu.fundoDia | #b8d4dc | #d6d8ca |
| ceu.fundoNoite | #1d2c4e | #1f1b34 |
| ceu.intensidadeAmbiente | 0.3 | 0.38 |
| ao.cor | #3b2e40 | #362a20 |
| ao.intensidade | 2.4 | 2.8 |
| chao | chao_paralelepipedo.jpg | chao_cairo.jpg |

