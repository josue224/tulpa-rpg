"""Folha de conferência: junta capturas numa imagem só, para olhar muitas telas de uma vez.

    python tools/estudio/folha.py saida.png largura colunas imagem1 imagem2 ...
"""
import os, sys
from PIL import Image, ImageDraw

sai, larg, cols, nomes = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
ims = [Image.open(n).convert('RGBA') for n in nomes]
ims = [i.resize((larg, max(1, round(i.height * larg / i.width)))) for i in ims]
alt = max(i.height for i in ims)
f = Image.new('RGB', (larg * cols, alt * ((len(ims) + cols - 1) // cols)), (40, 40, 48))
for k, (im, n) in enumerate(zip(ims, nomes)):
    x, y = (k % cols) * larg, (k // cols) * alt
    f.paste(im, (x, y), im)
    ImageDraw.Draw(f).text((x + 4, y + 4), os.path.basename(n), fill=(0, 255, 0))
f.save(sai)
print(sai, f.size)
