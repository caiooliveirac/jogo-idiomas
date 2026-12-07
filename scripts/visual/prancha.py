#!/usr/bin/env python3
"""Motor visual · prancha de referências: as fotos escolhidas de uma peça, com nome do lugar, autor e licença.
Uso: python3 -I scripts/visual/prancha.py <vault> <cidade> <peca> <img1> [img2 ...]   (imgs = nomes em refs/<peca>/)
Saída: arte/cidades/<cidade>/pranchas/<peca>.jpg e a escolha gravada em refs/<peca>/escolha.json."""
import json, sys, textwrap
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

vault, cidade, peca, *imgs = sys.argv[1:]
base = Path(vault) / 'arte/cidades' / cidade
rua = json.loads((base / 'rua.json').read_text())
p = next(x for x in rua['pecas'] if x['id'] == peca)
fontes = {f['img']: f for f in json.loads((base / 'refs' / peca / 'fontes.json').read_text())}
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans'
fb, fr, fs = ImageFont.truetype(F + '-Bold.ttf', 34), ImageFont.truetype(F + '.ttf', 19), ImageFont.truetype(F + '.ttf', 15)
G = 20
cols = min(3 if len(imgs) <= 6 else 4, len(imgs)); W = 1800 if cols <= 3 else 2400
CW = (W - G * (cols + 1)) // cols; CH = int(CW * 0.74); rows = (len(imgs) + cols - 1) // cols
tracos = p.get('tracos', [])
H = 120 + rows * (CH + 92) + 40 + 30 * len(tracos)
im = Image.new('RGB', (W, H), '#efe9e1'); d = ImageDraw.Draw(im)
d.text((G, 22), p['nome'], font=fb, fill='#2b2420')
d.text((G, 70), f"{rua['rua']['nome']} · {rua['pais']}", font=fr, fill='#6b5d52')
for i, nome in enumerate(imgs):
    f = fontes[nome]; x = G + (i % cols) * (CW + G); y = 120 + (i // cols) * (CH + 92)
    ph = Image.open(base / 'refs' / peca / nome).convert('RGB'); ph.thumbnail((CW, CH))
    im.paste(ph, (x + (CW - ph.width) // 2, y + (CH - ph.height) // 2))
    leg = f"{f['arquivo'].replace('File:', '')}"
    d.text((x, y + CH + 6), textwrap.shorten(leg, 62), font=fs, fill='#2b2420')
    d.text((x, y + CH + 28), textwrap.shorten(f"{f['autor'] or 'autor não informado'} · {f['licenca']}", 70), font=fs, fill='#6b5d52')
    d.text((x, y + CH + 50), textwrap.shorten(f['pagina'].replace('https://', ''), 72), font=fs, fill='#8a7a6c')
y = 120 + rows * (CH + 92) + 10
d.text((G, y), 'Três traços que sobrevivem à estilização:', font=fr, fill='#2b2420')
for j, t in enumerate(tracos): d.text((G + 10, y + 30 + 30 * j), f'{j+1}. {t}', font=fr, fill='#4a3f37')
(base / 'pranchas').mkdir(exist_ok=True)
im.save(base / 'pranchas' / f'{peca}.jpg', quality=86)
(base / 'refs' / peca / 'escolha.json').write_text(json.dumps([fontes[n] for n in imgs], ensure_ascii=False, indent=1))
total = sum(len(json.loads(f.read_text())) for f in (base / 'refs').glob('*/escolha.json'))
minimo = rua.get('minimoReferencias', 12)
print(base / 'pranchas' / f'{peca}.jpg', f'· cidade: {total} referências escolhidas (mínimo {minimo})' + ('' if total >= minimo else ' ABAIXO DO MÍNIMO'))
