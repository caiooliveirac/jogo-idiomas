#!/usr/bin/env python3
"""Motor visual · corta a folha de vistas (frente | lado esquerdo | costas, lado a lado em fundo liso) em PNGs separados,
quadrados e com margem, prontos para o multivista do Tripo. Acha as colunas pelo fundo (cor do canto).
Uso: python3 -I scripts/visual/vistas.py <sheet.png> <saida_dir> [nomes=frente,esquerda,costas]"""
import sys
from pathlib import Path
from PIL import Image, ImageChops

src, out, *rest = sys.argv[1:]
nomes = (rest[0] if rest else 'frente,esquerda,costas').split(',')
im = Image.open(src).convert('RGB'); W, H = im.size
bg = Image.new('RGB', im.size, im.getpixel((4, 4)))
mask = ImageChops.difference(im, bg).convert('L').point(lambda v: 255 if v > 28 else 0)
col = [sum(1 for y in range(0, H, 4) if mask.getpixel((x, y))) for x in range(W)]
cheia = [c > 3 for c in col]
blocos, ini = [], None
for x, c in enumerate(cheia + [False]):
    if c and ini is None: ini = x
    if not c and ini is not None:
        if x - ini > W * 0.06: blocos.append((ini, x))
        ini = None
# junta blocos separados por frestas pequenas (pináculos, mastros)
fund = []
for b in blocos:
    if fund and b[0] - fund[-1][1] < W * 0.006: fund[-1] = (fund[-1][0], b[1])
    else: fund.append(b)
if len(fund) != len(nomes):
    sys.exit(f'achei {len(fund)} vistas, esperava {len(nomes)}: {fund}')
Path(out).mkdir(parents=True, exist_ok=True)
for (a, b), n in zip(fund, nomes):
    corte = im.crop((a, 0, b, H)); bb = mask.crop((a, 0, b, H)).getbbox(); corte = corte.crop(bb)
    lado = int(max(corte.size) * 1.12)
    q = Image.new('RGB', (lado, lado), im.getpixel((4, 4))); q.paste(corte, ((lado - corte.width) // 2, (lado - corte.height) // 2))
    q.resize((1024, 1024), Image.LANCZOS).save(Path(out) / f'{n}.png')
    print(n, (a, b))
