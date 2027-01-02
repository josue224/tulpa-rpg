"""Corrida do Véu -> assets/corrida/*.webp (pintura própria)   python tools/corrida/arte.py
Terreno inteiro de cada circuito (1600x1050) e quatro enfeites vistos de cima por circuito."""
import os, sys
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG, ruido  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'corrida')
hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))
O = dict(borda=1.2, cborda='#100a10')
#        base, claro, escuro
CHAO = [('#34421e', '#7a7a34', '#1c260f'), ('#15351d', '#3f7a34', '#081c10'), ('#8aa2c8', '#dcecff', '#46608c'), ('#2a1238', '#5a2c70', '#12061c')]


def var(c, k=None):
    return hexa(P.cor(c) * (k or RNG.uniform(.85, 1.15)))


def terreno(i):
    base, claro, escuro = CHAO[i]
    w, h = 1600, 1050
    a = ruido(w, h, 260, 5)[..., None]
    b = ruido(w, h, 70, 4)[..., None]
    g = ruido(w, h, 6, 2)[..., None]
    rgb = P.cor(base) + np.zeros((h, w, 3), np.float32)
    rgb = rgb + (P.cor(claro) - rgb) * np.clip((a - .52) * 3.2, 0, 1) * .75
    rgb = rgb + (P.cor(escuro) - rgb) * np.clip((.47 - b) * 3.5, 0, 1) * .7
    rgb *= 1 + (g - .5) * .42
    # relevo suave do terreno
    gy, gx = np.gradient(a[..., 0] * 1.0 + b[..., 0] * .35)
    rgb *= np.clip(1 + (gy + gx)[..., None] * 9, .75, 1.3)
    rgb = np.clip(rgb, 0, 1)
    im = Image.fromarray((rgb * 255).astype(np.uint8))
    from PIL import ImageDraw
    d = ImageDraw.Draw(im, 'RGBA')
    def tom(c, al):
        return tuple(int(v * 255) for v in np.clip(P.cor(c), 0, 1)) + (al,)
    if i < 2:      # tufos de capim e florzinhas
        for _ in range(9000):
            x, y = RNG.uniform(0, w), RNG.uniform(0, h)
            c = tom(claro if RNG.random() < .55 else escuro, 150)
            for k in (-3, 0, 3):
                d.line([(x + k * .6, y), (x + k, y - RNG.uniform(4, 8))], fill=c, width=1)
        for _ in range(700):
            x, y = RNG.uniform(0, w), RNG.uniform(0, h)
            d.ellipse([x, y, x + 3, y + 3], fill=tom(['#ffe89a', '#e8fff0'][i], 190))
    elif i == 2:   # neve: brilhos e sulcos
        for _ in range(2600):
            x, y = RNG.uniform(0, w), RNG.uniform(0, h)
            d.ellipse([x, y, x + 2, y + 2], fill=(255, 255, 255, 210))
        for _ in range(240):
            x, y, r = RNG.uniform(0, w), RNG.uniform(0, h), RNG.uniform(16, 46)
            d.arc([x - r, y - r * .5, x + r, y + r * .5], 20, 160, fill=tom(escuro, 90), width=2)
    else:          # piso de espelhos: losangos e poeira de cristal
        for gy0 in range(-40, h + 80, 80):
            for gx0 in range(-40, w + 80, 80):
                d.line([(gx0, gy0 - 40), (gx0 + 40, gy0), (gx0, gy0 + 40), (gx0 - 40, gy0), (gx0, gy0 - 40)], fill=tom('#a860c8', 46), width=2)
        for _ in range(1800):
            x, y = RNG.uniform(0, w), RNG.uniform(0, h)
            d.ellipse([x, y, x + 2, y + 2], fill=tom('#ffc8f4', int(RNG.uniform(80, 220))))
    os.makedirs(PASTA, exist_ok=True)
    im.save(os.path.join(PASTA, 'chao%d.webp' % i), 'WEBP', quality=68, method=5)


def pedra(T, x, y, r, c1, c2):
    ang = np.linspace(0, 2 * np.pi, 9)[:-1]
    pts = [(x + np.cos(a) * r * RNG.uniform(.75, 1.15), y + np.sin(a) * r * .8 * RNG.uniform(.75, 1.15)) for a in ang]
    T.forma(lambda d, p: p.poli(pts), c1, c2, relevo=r * .45, luz=.35, sombra=.5, grao=.3, cel=4, **O)


def sombra(T, x, y, rx, ry):
    T.forma(lambda d, p: p.oval(x + rx * .35, y + ry * .45, rx, ry), '#000000', relevo=0, grao=0, alfa=.35)


def enfeite(i, k):
    T = Tela(72, 72, 4)
    c = 36
    if i == 0:      # Fé: banco, velas, flores, pedra
        if k == 0:
            sombra(T, c, c, 24, 12)
            for y in (26, 34, 42):
                T.forma(lambda d, p: p.ret(12, y, 48, 7, 2), '#d0a468', '#6a4620', relevo=2.4, grao=.25, cel=4, **O)
        elif k == 1:
            for _ in range(6):
                x, y = c + RNG.uniform(-22, 22), c + RNG.uniform(-18, 18)
                T.brilho(x, y - 5, 13, '#ffc050', .75)
                T.forma(lambda d, p: p.ret(x - 2.5, y - 3, 5, 11, 1.5), '#fff4d8', '#b09a70', relevo=2)
                T.forma(lambda d, p: p.poli([(x, y - 11), (x + 2.6, y - 5), (x, y - 2), (x - 2.6, y - 5)]), '#fff8c0', '#ff9a1a', relevo=1)
        elif k == 2:
            for _ in range(11):
                x, y = c + RNG.uniform(-24, 24), c + RNG.uniform(-20, 20)
                for a in range(5):
                    T.forma(lambda d, p: p.oval(x + np.cos(a * 1.256) * 4, y + np.sin(a * 1.256) * 4, 3.2), '#ffe884' if _ % 2 else '#fff4e0', '#d8a830', relevo=1.5)
                T.forma(lambda d, p: p.oval(x, y, 2.2), '#c87818', relevo=1)
        else:
            sombra(T, c, c, 18, 13)
            pedra(T, c, c, 18, '#b8a478', '#4a3c22')
    elif i == 1:    # Bosque: árvore, moitas, cogumelos, raiz
        if k == 0:
            sombra(T, c, c, 28, 26)
            T.forma(lambda d, p: p.oval(c, c, 29), '#1e5a2c', '#082414', relevo=10, grao=.35, cel=5, **O)
            for _ in range(26):
                a, r = RNG.uniform(0, 2 * np.pi), RNG.uniform(0, 21)
                x, y = c + np.cos(a) * r, c + np.sin(a) * r
                T.forma(lambda d, p: p.oval(x, y, RNG.uniform(6, 11)), var('#4a9a48'), var('#123c1c'), relevo=5, grao=.35, cel=3)
        elif k == 1:
            for _ in range(5):
                x, y, r = c + RNG.uniform(-18, 18), c + RNG.uniform(-16, 16), RNG.uniform(7, 12)
                sombra(T, x, y, r, r * .8)
                T.forma(lambda d, p: p.oval(x, y, r), var('#5aaa50'), var('#14401e'), relevo=r * .6, grao=.35, cel=3, **O)
        elif k == 2:
            for x, y, r in ((24, 30, 11), (46, 42, 9), (38, 20, 6), (22, 50, 5)):
                sombra(T, x, y, r, r)
                T.forma(lambda d, p: p.oval(x, y, r), '#f06050', '#7a1418', relevo=r * .65, **O)
                for _ in range(4):
                    T.forma(lambda d, p: p.oval(x + RNG.uniform(-r * .6, r * .6), y + RNG.uniform(-r * .6, r * .6), r * .16), '#fff0e0', relevo=0)
        else:
            sombra(T, c, c, 22, 14)
            for _ in range(5):
                a = RNG.uniform(0, 2 * np.pi)
                pts = [(c, c), (c + np.cos(a + .4) * 16, c + np.sin(a + .4) * 16), (c + np.cos(a) * 31, c + np.sin(a) * 31)]
                T.forma(lambda d, p: p.linha(pts, 5), '#7a5a32', '#2c1c0a', relevo=2.4, grao=.3, cel=3)
            T.forma(lambda d, p: p.oval(c, c, 11), '#c8a468', '#5a3c18', relevo=3, **O)
            for r in (7, 4):
                an = T.mascara(lambda d, p: (p.oval(c, c, r), p.oval(c, c, r - 1.2, v=0)))
                T.poe(an, P.cor('#6a4a1c'), .8)
    elif i == 2:    # Gelo: pinheiro nevado, pedra nevada, poça congelada, cristais
        if k == 0:
            sombra(T, c, c, 26, 24)
            for j, r in enumerate((30, 22, 14)):
                pts = []
                for q in range(16):
                    a = q * np.pi / 8 + j * .2
                    rr = r if q % 2 == 0 else r * .6
                    pts.append((c + np.cos(a) * rr, c + np.sin(a) * rr - j * 2))
                T.forma(lambda d, p: p.poli(pts), '#4a8a7a' if j < 2 else '#e8f6ff', '#103438' if j < 2 else '#a8c8e8', relevo=6, grao=.25, cel=3, **O)
        elif k == 1:
            sombra(T, c, c, 20, 14)
            pedra(T, c, c + 2, 20, '#7a8ab0', '#28344e')
            T.forma(lambda d, p: (p.oval(c - 4, c - 7, 14, 7), p.oval(c + 7, c - 3, 8, 5)), '#ffffff', '#c4daf4', relevo=4)
        elif k == 2:
            T.forma(lambda d, p: p.oval(c, c, 33, 25), '#f0f8ff', '#a8c4e8', relevo=4)
            T.forma(lambda d, p: p.oval(c, c, 27, 19), '#8ac0e8', '#2a5a94', relevo=5, luz=.2, sombra=.5)
            T.forma(lambda d, p: (p.linha([(22, 38), (34, 32), (46, 40)], 1.4), p.linha([(34, 32), (38, 24)], 1.2)), '#ffffff', relevo=0, alfa=.8)
        else:
            sombra(T, c, c + 6, 18, 9)
            for x, h, w in ((24, 24, 7), (36, 36, 9), (49, 20, 6)):
                T.forma(lambda d, p: p.poli([(x - w, 48), (x - w * .6, 48 - h * .7), (x, 48 - h), (x + 1, 52)]), '#ffffff', '#6ab0e8', relevo=2.5, luz=.5, **O)
                T.forma(lambda d, p: p.poli([(x + 1, 52), (x, 48 - h), (x + w * .8, 48 - h * .65), (x + w, 48)]), '#a8d8ff', '#28609c', relevo=2, **O)
    else:           # Espelhos: cristais, espelho oval, lâmpada, cacos
        if k == 0:
            T.brilho(c, c, 34, '#e070ff', .45)
            for x, h, w in ((22, 26, 8), (38, 40, 10), (52, 22, 7)):
                T.forma(lambda d, p: p.poli([(x - w, 50), (x - w * .5, 50 - h * .75), (x, 50 - h), (x + 1, 54)]), '#ffd0ff', '#7a28b0', relevo=2.5, luz=.5, **O)
                T.forma(lambda d, p: p.poli([(x + 1, 54), (x, 50 - h), (x + w * .8, 50 - h * .65), (x + w, 50)]), '#b060e0', '#2c0a50', relevo=2, **O)
        elif k == 1:
            sombra(T, c, c, 19, 27)
            T.forma(lambda d, p: p.oval(c, c, 21, 30), '#ffe0a0', '#8a5a20', relevo=4, **O)
            T.forma(lambda d, p: p.oval(c, c, 15, 24), '#e0f8ff', '#3a2a80', relevo=5, sombra=.55, grao=0)
            T.forma(lambda d, p: p.poli([(25, 40), (40, 15), (45, 17), (29, 45)]), '#ffffff', relevo=0, alfa=.5)
        elif k == 2:
            T.brilho(c, c, 34, '#ff8ad8', .75)
            sombra(T, c, c, 12, 12)
            T.forma(lambda d, p: p.oval(c, c, 13), '#3a2050', '#140820', relevo=5, **O)
            T.forma(lambda d, p: p.oval(c, c, 7.5), '#fff0fc', '#ff60c0', relevo=4)
        else:
            for _ in range(9):
                x, y, r = c + RNG.uniform(-24, 24), c + RNG.uniform(-22, 22), RNG.uniform(4, 10)
                a = RNG.uniform(0, 6.3)
                pts = [(x + np.cos(a + q) * r * RNG.uniform(.5, 1.3), y + np.sin(a + q) * r * RNG.uniform(.5, 1.3)) for q in (0, 2.1, 4.2)]
                T.forma(lambda d, p: p.poli(pts), '#f8d8ff', '#6a3a9a', relevo=2, luz=.5, **O)
    T.salva(PASTA, 'e%d_%d' % (i, k), 88)


if __name__ == '__main__':
    for i in range(4):
        RNG.bit_generator.state = np.random.default_rng(300 + i).bit_generator.state
        terreno(i)
        for k in range(4):
            enfeite(i, k)
        print('circuito', i)
