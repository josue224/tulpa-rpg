"""Defesa do Santuário -> assets/defesa/*.webp (pintura própria)   python tools/defesa/arte.py
Por mapa: terreno 800x800 (usa a faixa de cima deitado, a da esquerda em pé) e calçamento 128x128;
enfeites 48x48 e o templo."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG, ruido  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'defesa')
hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))
O = dict(borda=1, cborda='#100a10')
#     base, claro, escuro, pedra do caminho, argamassa
MAPA = [('#323820', '#6e6a34', '#1a1e10', '#b89a6c', '#5a4028'), ('#173a26', '#3e7a38', '#0a2014', '#98805a', '#4a3a26'),
        ('#181030', '#3a2a6a', '#0a0618', '#6a5a96', '#241a40'), ('#123044', '#2a6a82', '#081a28', '#86a8bc', '#28485c')]


def var(c, k=None):
    return hexa(P.cor(c) * (k or RNG.uniform(.84, 1.16)))


def tom(c, al):
    return tuple(int(v * 255) for v in np.clip(P.cor(c), 0, 1)) + (al,)


def terreno(i):
    base, claro, escuro, _, _ = MAPA[i]
    n = 800
    a, b, g = ruido(n, n, 200, 5)[..., None], ruido(n, n, 56, 4)[..., None], ruido(n, n, 5, 2)[..., None]
    rgb = P.cor(base) + np.zeros((n, n, 3), np.float32)
    rgb = rgb + (P.cor(claro) - rgb) * np.clip((a - .52) * 3.2, 0, 1) * .7
    rgb = rgb + (P.cor(escuro) - rgb) * np.clip((.47 - b) * 3.5, 0, 1) * .7
    rgb *= 1 + (g - .5) * .4
    gy, gx = np.gradient(a[..., 0] + b[..., 0] * .35)
    rgb *= np.clip(1 + (gy + gx)[..., None] * 8, .75, 1.3)
    im = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8))
    d = ImageDraw.Draw(im, 'RGBA')
    if i < 2:
        for _ in range(4200):
            x, y = RNG.uniform(0, n), RNG.uniform(0, n)
            c = tom(claro if RNG.random() < .55 else escuro, 160)
            for k in (-2, 0, 2):
                d.line([(x + k * .5, y), (x + k, y - RNG.uniform(3, 7))], fill=c)
        for _ in range(260):
            x, y = RNG.uniform(0, n), RNG.uniform(0, n)
            d.ellipse([x, y, x + 2.4, y + 2.4], fill=tom(['#ffe89a', '#e8fff0'][i], 190))
    elif i == 2:
        for _ in range(900):
            x, y = RNG.uniform(0, n), RNG.uniform(0, n)
            d.ellipse([x, y, x + 2, y + 2], fill=tom('#d8c0ff', int(RNG.uniform(60, 220))))
        for _ in range(60):
            x, y, r = RNG.uniform(0, n), RNG.uniform(0, n), RNG.uniform(8, 18)
            d.ellipse([x - r, y - r, x + r, y + r], outline=tom('#9a78e0', 60))
            d.line([(x - r * .8, y + r * .5), (x, y - r), (x + r * .8, y + r * .5)], fill=tom('#9a78e0', 70))
    else:
        for _ in range(520):
            x, y, s = RNG.uniform(0, n), RNG.uniform(0, n), RNG.uniform(3, 12)
            d.polygon([(x, y - s), (x + s * .4, y), (x, y + s * .5), (x - s * .4, y)], fill=tom('#bff0ff', int(RNG.uniform(30, 120))))
        for _ in range(1400):
            x, y = RNG.uniform(0, n), RNG.uniform(0, n)
            d.ellipse([x, y, x + 1.8, y + 1.8], fill=(255, 255, 255, 190))
    os.makedirs(PASTA, exist_ok=True)
    im.save(os.path.join(PASTA, 'chao%d.webp' % i), 'WEBP', quality=72, method=5)


def calcamento(i):
    _, _, _, pedra, junta = MAPA[i]
    T = Tela(128, 128, 2)
    T.ceu((junta, junta))
    pedras = []
    for j in range(6):
        for k in range(6):
            x, y = k * 128 / 6 + (j % 2) * 10 + RNG.uniform(-3, 3), j * 128 / 6 + RNG.uniform(-3, 3)
            pedras.append((x + 10, y + 10, RNG.uniform(9, 12), RNG.uniform(7.5, 10.5), RNG.uniform(.82, 1.18)))
    for x, y, rx, ry, k in pedras:
        for dx in (-128, 0, 128):
            for dy in (-128, 0, 128):
                if -16 < x + dx < 144 and -16 < y + dy < 144:
                    T.forma(lambda d, p: p.oval(x + dx, y + dy, rx, ry), var(pedra, k * 1.06), var(pedra, k * .8), relevo=3.2, luz=.3, sombra=.45, grao=0)
    g = ruido(T.W, T.H, 12, 3)[..., None] - .5
    T.rgb = np.clip(T.rgb * (1 + g * .35), 0, 1)
    T.salva(PASTA, 'rua%d' % i, 80)


def enfeite(nome):
    T = Tela(48, 48, 5)
    c, b = 24, 34   # centro e base (o jogo desenha com o ponto em 24,30)
    T.forma(lambda d, p: p.oval(c + 3, b + 2, 13, 5), '#000000', relevo=0, grao=0, alfa=.38)
    if nome == 'pedra':
        pts = [(12, b + 3), (15, 24), (24, 20), (33, 26), (37, b + 3)]
        T.forma(lambda d, p: p.poli(pts), '#b0a48c', '#48402e', relevo=6, grao=.3, cel=3, **O)
        T.forma(lambda d, p: p.poli([(15, 24), (24, 20), (27, 27), (18, 29)]), '#d8ccb0', '#a09478', relevo=2)
    elif nome == 'tufo':
        for k in range(13):
            x = 12 + k * 2
            T.forma(lambda d, p: p.poli([(x - 2, b + 2), (x + RNG.uniform(-4, 4), RNG.uniform(18, 29)), (x + 2, b + 2)]), var('#8ac858'), var('#1e4a20'), relevo=1.2, grao=.2, cel=3)
    elif nome == 'vela':
        T.brilho(22, 22, 18, '#ffb040', .6)
        for x, y, w, h in ((19, 22, 6, 14), (28, 27, 5, 9), (14, 29, 4, 7)):
            T.forma(lambda d, p: p.ret(x, y, w, h, 2), '#fff4d8', '#b09a70', relevo=2, **O)
            T.forma(lambda d, p: p.poli([(x + w / 2, y - 7), (x + w / 2 + 2.6, y - 2), (x + w / 2, y + 1), (x + w / 2 - 2.6, y - 2)]), '#fff8c0', '#ff8a1a', relevo=1)
    elif nome == 'cogumelo':
        for x, y, r in ((20, 25, 9), (31, 31, 6)):
            T.forma(lambda d, p: p.ret(x - r * .3, y, r * .6, b + 1 - y, 2), '#f0e4c8', '#a09070', relevo=2, **O)
            T.forma(lambda d, p: p.poli([(x - r, y + 1), (x - r * .7, y - r * .6), (x, y - r), (x + r * .7, y - r * .6), (x + r, y + 1)]), '#f06858', '#7a141c', relevo=r * .45, **O)
            for dx, dy in ((-r * .4, -r * .35), (r * .3, -r * .55), (r * .5, -r * .15)):
                T.forma(lambda d, p: p.oval(x + dx, y + dy, r * .14), '#fff0e0', relevo=0)
    elif nome == 'raiz':
        for pts, e in (([(8, b + 1), (18, 27), (26, b), (40, 25)], 5), ([(18, 27), (15, 18)], 3), ([(26, b), (33, b + 5)], 3)):
            T.forma(lambda d, p: p.linha(pts, e), '#8a6640', '#2e1e0c', relevo=2.2, grao=.3, cel=3, **O)
    elif nome == 'cristal':
        T.brilho(c, 24, 20, '#9a80ff', .5)
        for x, h, w in ((17, 17, 5), (25, 25, 6), (33, 13, 4)):
            T.forma(lambda d, p: p.poli([(x - w, b - 1), (x - w * .5, b - h * .75), (x, b - h), (x + 1, b + 2)]), '#f0e0ff', '#6a48d0', relevo=2, luz=.5, **O)
            T.forma(lambda d, p: p.poli([(x + 1, b + 2), (x, b - h), (x + w * .8, b - h * .65), (x + w, b - 1)]), '#9a7ae8', '#241060', relevo=1.6, **O)
    elif nome == 'obelisco':
        T.forma(lambda d, p: p.poli([(18, b + 3), (20, 14), (24, 8), (28, 14), (30, b + 3)]), '#5a4a8a', '#140c30', relevo=3, **O)
        T.forma(lambda d, p: p.poli([(24, 8), (28, 14), (30, b + 3), (24, b + 3)]), '#2c2050', '#0c0620', relevo=1.5)
        T.brilho(24, 22, 9, '#c8a0ff', .9)
        T.forma(lambda d, p: p.poli([(24, 17), (27, 22), (24, 27), (21, 22)]), '#f8e8ff', '#a868e8', relevo=1.4)
    elif nome == 'lapide':
        T.forma(lambda d, p: (p.oval(c, 20, 9, 9), p.ret(15, 20, 18, b - 17)), '#a89880', '#4a3c30', relevo=3.5, grao=.3, cel=3, **O)
        T.forma(lambda d, p: (p.ret(22.6, 17, 2.8, 13), p.ret(19, 20, 10, 2.8)), '#2c2018', relevo=0)
    elif nome == 'espelho':
        T.forma(lambda d, p: p.oval(c, 21, 10, 15), '#ffe0a0', '#8a5a20', relevo=2.5, **O)
        T.forma(lambda d, p: p.oval(c, 21, 7, 12), '#e0fcff', '#2a5a80', relevo=3, sombra=.55, grao=0)
        T.forma(lambda d, p: p.poli([(19, 27), (26, 12), (28, 13), (21, 30)]), '#ffffff', relevo=0, alfa=.55)
    T.salva(PASTA, 'e_' + nome, 90)


def templo():
    T = Tela(70, 76, 5)
    T.forma(lambda d, p: p.oval(37, 69, 33, 7), '#000000', relevo=0, grao=0, alfa=.42)
    T.brilho(35, 40, 34, '#ffd880', .4)
    T.forma(lambda d, p: p.ret(6, 60, 58, 9, 3), '#b8a888', '#5a4c38', relevo=3, grao=.25, cel=3, **O)
    T.forma(lambda d, p: p.ret(10, 53, 50, 8, 2), '#d0c4a8', '#8a7a60', relevo=2.5, grao=.2, cel=3, **O)
    T.forma(lambda d, p: p.ret(15, 29, 40, 25), '#8a6a4a', '#3a2614', relevo=2, grao=.25, cel=3)
    T.forma(lambda d, p: (p.oval(35, 40, 8, 8), p.ret(27, 40, 16, 14)), '#2a1408', relevo=0)
    T.brilho(35, 44, 14, '#ffe890', .95)
    for x in (13, 49):
        T.forma(lambda d, p: p.ret(x, 29, 8, 25, 2), '#f8f0dc', '#9a8c70', relevo=3.4, **O)
        for y in (29, 51):
            T.forma(lambda d, p: p.ret(x - 2, y, 12, 4, 1), '#fff8e8', '#b0a080', relevo=1.5)
    T.forma(lambda d, p: p.ret(10, 25, 50, 6, 2), '#ffe490', '#a8781c', relevo=2.4, **O)
    T.forma(lambda d, p: p.poli([(10, 26), (35, 7), (60, 26)]), '#f8c850', '#8a5a0c', relevo=3, **O)
    T.forma(lambda d, p: p.poli([(35, 7), (60, 26), (35, 26)]), '#c8901c', '#6a4408', relevo=1.5)
    T.forma(lambda d, p: p.oval(35, 19, 4), '#ffffff', '#ffd860', relevo=2, **O)
    T.brilho(35, 7, 8, '#fff4c0', .9)
    T.forma(lambda d, p: p.oval(35, 6, 3), '#fffbe0', '#e8a820', relevo=1.5)
    T.salva(PASTA, 'templo', 92)


if __name__ == '__main__':
    for i in range(4):
        RNG.bit_generator.state = np.random.default_rng(340 + i).bit_generator.state
        terreno(i)
        calcamento(i)
        print('mapa', i)
    for n in ('pedra', 'tufo', 'vela', 'cogumelo', 'raiz', 'cristal', 'obelisco', 'lapide', 'espelho'):
        enfeite(n)
    templo()
