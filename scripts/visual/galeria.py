#!/usr/bin/env python3
"""Motor visual · galeria incremental: junta o que existe de cada cidade (pranchas, conceitos, Tripo, antes/depois)
numa pasta publicável (index.html + galeria.json + img/). Roda a cada peça nova; o que não existe ainda some sozinho.
Uso: python3 -I scripts/visual/galeria.py <vault> <saida> [cidade ...]
Por cidade: arte/cidades/<c>/rua.json, pranchas/<peca>.jpg, conceitos/<peca>/*.png, tripo/<peca>-*.png, jogo/*.png"""
import json, sys, shutil
from pathlib import Path
from PIL import Image

vault, saida, *cidades = sys.argv[1:]
V, S = Path(vault) / 'arte/cidades', Path(saida)
(S / 'img').mkdir(parents=True, exist_ok=True)
cidades = cidades or sorted(p.name for p in V.iterdir() if (p / 'rua.json').exists())
ETAPAS = [('pranchas', 'Referências'), ('conceitos', 'Conceito'), ('tripo', 'Tripo × referência'), ('jogo', 'No jogo: antes × depois')]

def copia(src: Path, nome: str):
    dst = S / 'img' / (nome + '.jpg')
    if not dst.exists() or dst.stat().st_mtime < src.stat().st_mtime:
        im = Image.open(src).convert('RGB'); im.thumbnail((1600, 1600)); im.save(dst, quality=84)
    return 'img/' + dst.name

dados = []
for c in cidades:
    rua = json.loads((V / c / 'rua.json').read_text())
    itens = []
    for peca in rua['pecas']:
        fotos = []
        for pasta, rotulo in ETAPAS:
            d = V / c / pasta
            cands = sorted(d.glob(f'{peca["id"]}.jpg')) + sorted((d / peca['id']).glob('*.png')) + sorted(d.glob(f'{peca["id"]}-*.png'))
            for f in cands:
                leg = f.stem
                meta = f.with_suffix('.json')
                if meta.exists():
                    try: leg = json.loads(meta.read_text()).get('legenda', leg)
                    except Exception: pass
                fotos.append({'etapa': rotulo, 'src': copia(f, f'{c}-{pasta}-{peca["id"]}-{f.stem}'), 'legenda': leg})
        if fotos:
            fontes = []
            esc = V / c / 'refs' / peca['id'] / 'escolha.json'
            if esc.exists():
                fontes = [{'arquivo': x['arquivo'], 'pagina': x['pagina'], 'autor': x['autor'], 'licenca': x['licenca']} for x in json.loads(esc.read_text())]
            itens.append({'id': peca['id'], 'nome': peca['nome'], 'tipo': peca['tipo'], 'tracos': peca.get('tracos', []), 'fotos': fotos, 'fontes': fontes})
    dados.append({'cidade': c, 'pais': rua['pais'], 'rua': rua['rua']['nome'], 'porque': rua['rua']['porque'], 'itens': itens})
(S / 'galeria.json').write_text(json.dumps(dados, ensure_ascii=False))
shutil.copy(Path(__file__).with_name('galeria.html'), S / 'index.html')
print(S, sum(len(i['fotos']) for d in dados for i in d['itens']), 'imagens')
