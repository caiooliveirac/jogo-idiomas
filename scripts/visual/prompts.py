#!/usr/bin/env python3
"""Motor visual · escreve os pedidos de conceito de cada peça a partir do rua.json (mesmo padrão de Freiburg).
Referências de estilo fixas: arte/marcos/kaufhaus/beauty.png (marco), arte/casas/kitA.png (kit), arte/interiores/weinstube.png (interior).
Uso: python3 -I scripts/visual/prompts.py <vault> <cidade>  → arte/cidades/<c>/prompts/<peca>-<tipo>.txt + pedidos.json"""
import json, sys
from pathlib import Path
vault, cidade = sys.argv[1:]
V = Path(vault); base = V / 'arte/cidades' / cidade
rua = json.loads((base / 'rua.json').read_text()); (base / 'prompts').mkdir(exist_ok=True)
ESTILO = ("Hand-painted diorama miniature style, exactly like the style reference image: matte painted textures with visible brush strokes, "
          "flat warm colours, soft studio light, slightly chunky toy-like proportions but faithful architecture, no photorealism, no text, no people. "
          f"Regional palette: {rua['paleta']}.")
FUNDO = "Plain flat light grey-beige background (#E9E4DE), no shadow on the background, nothing else in the image."
REF_ESTILO = {'marco': 'arte/marcos/kaufhaus/beauty.png', 'loja': 'arte/casas/kitA.png', 'kit': 'arte/casas/kitA.png', 'interior': 'arte/interiores/weinstube.png'}
pedidos = []
def escreve(peca, sufixo, texto, refs):
    f = base / 'prompts' / f"{peca['id']}-{sufixo}.txt"; f.write_text(texto)
    pedidos.append({'peca': peca['id'], 'tipo': sufixo, 'prompt': str(f.relative_to(V)), 'saida': f"arte/cidades/{cidade}/conceitos/{peca['id']}/{sufixo}.png", 'refs': refs})
for p in rua['pecas']:
    if p['tipo'] not in REF_ESTILO: continue
    tr = '; '.join(p.get('tracos', []))
    fotos = [f"arte/cidades/{cidade}/refs/{p['id']}/{x['img']}" for x in json.loads((base / 'refs' / p['id'] / 'escolha.json').read_text())] if (base / 'refs' / p['id'] / 'escolha.json').exists() else p.get('fotos', [])
    estilo = REF_ESTILO[p['tipo']]
    if p['tipo'] in ('marco', 'loja'):
        ident = (f"The building is the real {p['nome']} ({rua['rua']['nome']}), shown in the attached photos. Keep its real proportions, asymmetries, materials and roof profile. "
                 f"These three traits must survive the stylisation: {tr}.")
        escreve(p, 'beauty', f"{ident}\nPaint it as a single 3/4 view diorama model standing on a thin cobblestone base. {ESTILO}\n{FUNDO}", [estilo] + fotos)
        escreve(p, 'sheet', f"{ident}\nOrthographic turnaround sheet of this same model: three views side by side, left to right: FRONT (main facade), LEFT SIDE, BACK. "
                f"Same scale and same ground line in all three views, each on its own thin cobblestone base, clear empty gap between the views, no labels. {ESTILO}\n{FUNDO}",
                [estilo, f"arte/cidades/{cidade}/conceitos/{p['id']}/beauty.png"] + fotos[:2])
    elif p['tipo'] == 'kit':
        n = p.get('variacoes', 6)
        escreve(p, 'kit', f"A modular kit of {n} different townhouses typical of {rua['rua']['nome']} ({rua['pais']}), based on the attached photos (these are references, not copies). "
                f"Arrange them in a 2 x {n // 2} grid, each house alone, in 3/4 view showing the front facade and the right side, each on a thin base. "
                f"Vary width, height, colour, number of floors, roof dormers and ground-floor shops so a street of them never looks repeated. Traits: {tr}. {ESTILO}\n{FUNDO}",
                [estilo] + fotos)
    elif p['tipo'] == 'interior':
        escreve(p, 'moveis', f"Six separate furniture and prop pieces for the interior of {p['nome']} ({rua['pais']}), based on the attached photos. "
                f"Arrange them in a 2 x 3 grid, each piece alone in 3/4 view. Every sign, board or label must be BLANK (the game writes the text). Traits: {tr}. {ESTILO}\n{FUNDO}",
                [estilo] + fotos)
(base / 'prompts' / 'pedidos.json').write_text(json.dumps(pedidos, ensure_ascii=False, indent=1))
print(len(pedidos), 'pedidos')
