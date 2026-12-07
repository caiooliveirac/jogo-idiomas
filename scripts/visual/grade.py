#!/usr/bin/env python3
"""Motor visual · corta uma folha em grade (kit de casas, móveis de interior) em PNGs quadrados, um por peça.
Uso: python3 -I scripts/visual/grade.py <folha.png> <linhas>x<colunas> <saida_dir> <prefixo>"""
import sys
from pathlib import Path
from PIL import Image, ImageChops
src, rc, out, pre = sys.argv[1:]
R, C = map(int, rc.split('x'))
im = Image.open(src).convert('RGB'); W, H = im.size; fundo = im.getpixel((4, 4))
Path(out).mkdir(parents=True, exist_ok=True)
n = 0
for r in range(R):
    for c in range(C):
        cel = im.crop((c * W // C, r * H // R, (c + 1) * W // C, (r + 1) * H // R))
        m = ImageChops.difference(cel, Image.new('RGB', cel.size, fundo)).convert('L').point(lambda v: 255 if v > 28 else 0)
        bb = m.getbbox()
        if not bb: continue
        cel = cel.crop(bb); lado = int(max(cel.size) * 1.1)
        q = Image.new('RGB', (lado, lado), fundo); q.paste(cel, ((lado - cel.width) // 2, (lado - cel.height) // 2))
        n += 1; q.resize((1024, 1024), Image.LANCZOS).save(Path(out) / f'{pre}{n}.png')
print(n, 'peças')
