"""Tulpa Volley -> assets/volley/*.webp (pintura própria)   python tools/volley/arte.py
Quatro quadras (fundo 800x404 e piso 800x50) e três bolas."""
import os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'volley')
W, H, GY, NX = 800, 404, 404, 400
hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))
O = dict(borda=1.4, cborda='#100818')


def var(c, k=None):
    return hexa(P.cor(c) * (k or RNG.uniform(.84, 1.16)))


def arquibancada(T, c1, c2, friso):
    for x0 in (0, 500):
        for k in range(3):
            y = 300 + k * 26
            T.forma(lambda d, p: p.ret(x0, y, 300, 28, 3), var(c1 if k % 2 else c2, 1.1), var(c1 if k % 2 else c2, .75), relevo=3, grao=.18, cel=6)
            T.forma(lambda d, p: p.ret(x0, y, 300, 3), friso, relevo=0, grao=0, alfa=.7)


def estrelas(T, n, y1):
    for _ in range(n):
        T.brilho(RNG.uniform(0, W), RNG.uniform(0, y1), RNG.choice([1.4, 2, 3.2], p=[.6, .3, .1]), '#ffffff', RNG.uniform(.3, 1))


def dorso(T, base, amp, c1, c2, borda=None):
    xs = np.linspace(-20, W + 20, 60)
    ys = base - np.abs(np.sin(xs / 97 + RNG.uniform(0, 6))) * amp - RNG.uniform(0, amp * .35, len(xs))
    T.forma(lambda d, p: p.poli(list(zip(xs, ys)) + [(W + 20, H + 30), (-20, H + 30)]), c1, c2, relevo=5, grao=.25, cel=10)


def normal():
    T = Tela(W, H, 2)
    T.ceu(('#1c1244', '#6a2a68', '#d8606a', '#ffc878'))
    estrelas(T, 46, 110)
    T.brilho(236, 240, 180, '#ffd890', .8)
    T.forma(lambda d, p: p.oval(236, 250, 52), '#fff4c8', '#ff9a58', relevo=6, grao=.08, cel=14)
    T.nuvens('#ffb0a0', 60, 210, .46, .55, 160, '#7a3070')
    T.forma(lambda d, p: p.ret(-5, 272, W + 10, 140), '#c0546e', '#1c1236', relevo=0, grao=.08)
    for _ in range(150):
        y = 276 + RNG.random() ** 1.6 * 110
        x, w = (236 + RNG.normal(0, 40 + (y - 276) * .7), RNG.uniform(8, 30)) if RNG.random() < .55 else (RNG.uniform(0, W), RNG.uniform(6, 20))
        T.forma(lambda d, p: p.ret(x - w / 2, y, w, 1.8, 1), '#ffe0a0' if abs(x - 236) < 110 else '#d87a90', relevo=0, grao=0, alfa=RNG.uniform(.35, .8))
    for x, s, k in ((34, 1, 0), (766, -1, 1), (96, 1, 2)):
        topo = 150 + k * 28
        T.forma(lambda d, p: p.linha([(x, 330), (x + s * 10, 260), (x + s * 30, topo)], 11 - k * 2), '#5a3040', '#180814', relevo=3, grao=.3, cel=3)
        cx, cy = x + s * 30, topo
        for a in (-2.7, -2.1, -1.5, -.9, -.3, .3, 3.3):
            ex, ey = cx + np.cos(a) * (62 - k * 8), cy + np.sin(a) * 34 + 20
            mx, my = (cx + ex) / 2, (cy + ey) / 2 - 20
            T.forma(lambda d, p: p.poli([(cx, cy), (mx, my - 5), (ex, ey), (mx, my + 9)]), '#3a4a3a', '#101a18', relevo=2.5, grao=.2, cel=3)
    arquibancada(T, '#5a2a54', '#3c1a3c', '#ffc890')
    T.salva(PASTA, 'fundo_normal', 84)


def vento_():
    T = Tela(W, H, 2)
    T.ceu(('#0a1830', '#24445e', '#6a8a98', '#88a4a8'))
    T.nuvens('#a8c4d4', 10, 220, .56, .75, 180, '#182c44')
    T.forma(lambda d, p: p.ret(-5, 262, W + 10, 150), '#2a6080', '#08202e', relevo=0, grao=.12, cel=8)
    for _ in range(170):
        x, y = RNG.uniform(0, W), 266 + RNG.random() ** 1.4 * 112
        w = RNG.uniform(6, 22)
        T.forma(lambda d, p: p.linha([(x, y), (x + w / 2, y - 2.4), (x + w, y)], 1.4), '#c8e8f8', relevo=0, grao=0, alfa=RNG.uniform(.25, .6))
    T.forma(lambda d, p: p.poli([(590, 272), (640, 234), (700, 244), (760, 206), (810, 222), (810, 284), (590, 284)]), '#28465a', '#0a1a26', relevo=8, grao=.35, cel=5)
    T.forma(lambda d, p: p.poli([(718, 222), (722, 130), (740, 130), (744, 222)]), '#f4ecdc', '#8a8078', relevo=8, **O)
    for y in (150, 178):
        T.forma(lambda d, p: p.ret(719, y, 24, 12), '#d04a5c', '#7a1c2c', relevo=5)
    T.brilho(731, 118, 46, '#fff0b0', .9)
    T.forma(lambda d, p: p.ret(722, 110, 18, 20, 3), '#fffbe0', '#ffc850', relevo=3, **O)
    T.forma(lambda d, p: p.poli([(716, 111), (731, 96), (746, 111)]), '#8a3040', '#401018', relevo=3, **O)
    for x in (40, 130, 250, 560, 650):
        T.forma(lambda d, p: p.ret(x - 7, 290 + RNG.uniform(-8, 12), 14, 90, 4), '#6a5040', '#1c120c', relevo=5, grao=.3, cel=3, **O)
    arquibancada(T, '#28405a', '#1a2c40', '#b4dcff')
    T.salva(PASTA, 'fundo_vento', 84)


def lua():
    T = Tela(W, H, 2)
    T.ceu(('#020207', '#0a0a22', '#221e44', '#2a2450'))
    T.nuvens('#3a2a72', 20, 250, .45, .45, 220)
    estrelas(T, 190, 300)
    T.brilho(640, 92, 110, '#6ac0ff', .45)
    m = T.forma(lambda d, p: p.oval(640, 92, 48), '#a8e0ff', '#0c2460', relevo=16, luz=.45, sombra=.6, grao=0)
    for _ in range(26):
        x, y = 640 + RNG.uniform(-40, 40), 92 + RNG.uniform(-40, 40)
        T.forma(T.mascara(lambda d, p: p.oval(x, y, RNG.uniform(5, 16), RNG.uniform(3, 9))) * m, '#5ac080', '#1c5a48', relevo=2, grao=.35, cel=4, alfa=.9)
    dorso(T, 300, 70, '#7a76a0', '#2c2a48')
    for x, y, r in ((120, 300, 50), (210, 314, 30), (620, 310, 42)):
        T.brilho(x, y - r * .4, r * .8, '#c0e8ff', .45)
        T.forma(lambda d, p: p.poli([(x + np.cos(a) * r, y - np.sin(a) * r) for a in np.linspace(0, np.pi, 24)]), '#8a88c0', '#1c1a38', relevo=8, **O)
        for a in (np.pi * .3, np.pi * .5, np.pi * .7):
            T.forma(lambda d, p: p.linha([(x, y), (x + np.cos(a) * r, y - np.sin(a) * r)], 1.4), '#c8c4f0', relevo=0, alfa=.6)
    dorso(T, 352, 26, '#4a4668', '#1c1a30')
    arquibancada(T, '#2c2a50', '#1e1c3a', '#d8d0ff')
    T.salva(PASTA, 'fundo_lua', 84)


def pesada():
    T = Tela(W, H, 2)
    T.ceu(('#120806', '#2a120c', '#4a1e10', '#3a160c'))
    for j in range(13):
        for i in range(-1, 11):
            x, y = i * 80 + (j % 2) * 40, j * 30
            T.forma(lambda d, p: p.ret(x + 2, y + 2, 76, 26, 3), var('#6a3024'), var('#2a100a'), relevo=4, grao=.3, cel=6)
    T.rgb *= np.linspace(.45, 1.0, T.H)[:, None, None]
    for x in (150, 650):
        T.brilho(x, 250, 150, '#ff8c28', .7)
        T.forma(lambda d, p: (p.oval(x, 240, 52, 52), p.ret(x - 52, 240, 104, 82)), '#8a6a5a', '#241410', relevo=8, **O)
        v = T.mascara(lambda d, p: (p.oval(x, 244, 40, 40), p.ret(x - 40, 244, 80, 74)))
        T.forma(v, '#ffe480', '#8a1c04', relevo=0, grao=.5, cel=12)
        for _ in range(16):
            fx, fy, fh = x + RNG.uniform(-32, 32), 316, RNG.uniform(20, 60)
            T.forma(T.mascara(lambda d, p: p.poli([(fx - 9, fy), (fx - 3, fy - fh * .6), (fx + 2, fy - fh), (fx + 9, fy)])) * v, '#fff8c0', '#ff6a10', relevo=2, alfa=.85)
        for dx in (-24, 0, 24):
            T.forma(lambda d, p: p.ret(x + dx - 2.5, 206, 5, 112), '#4a3a36', '#140c0a', relevo=2)
    for i, x in enumerate((60, 270, 530, 740)):
        for k in range(int((94 + (i % 2) * 60) / 13)):
            y = -2 + k * 13
            an = T.mascara(lambda d, p: (p.oval(x, y, 5 if k % 2 else 3, 9), p.oval(x, y, 2 if k % 2 else .8, 5.4, v=0)))
            T.forma(an, '#d0bcb0', '#4a3c36', relevo=1.6)
    arquibancada(T, '#3a1c14', '#28120c', '#ffb070')
    T.salva(PASTA, 'fundo_pesada', 84)


PISO = {'normal': ('#f0c480', '#8a5a30', '#fff6e0'), 'vento': ('#7a6c5c', '#241a14', '#d8ecff'), 'lua': ('#b4b2c8', '#4a485c', '#f0ecff'), 'pesada': ('#7a6258', '#1c120e', '#ffd0a0')}


def piso(ar):
    a, b, linha = PISO[ar]
    T = Tela(800, 50, 2)
    T.forma(lambda d, p: p.ret(-8, 4, 816, 60), a, b, relevo=0, grao=.2, cel=10)
    if ar == 'vento':
        for j, (y, h) in enumerate(((9, 13), (22, 13), (35, 16))):
            x = -j * 37
            while x < 800:
                w = RNG.uniform(90, 170)
                T.forma(lambda d, p: p.ret(x + 1, y, w - 2, h - 1.5, 2), var(a), var(b, 1.6), relevo=2, grao=.35, cel=3)
                x += w
    elif ar == 'pesada':
        for x in range(0, 800, 80):
            T.forma(lambda d, p: p.ret(x + 1.5, 10, 77, 40, 4), var(a), var(b, 1.4), relevo=4, grao=.25, cel=5)
            for dx, dy in ((10, 16), (68, 16), (10, 42), (68, 42)):
                T.forma(lambda d, p: p.oval(x + dx, dy, 2.6), '#d8c0b0', '#4a3428', relevo=1.4)
    else:
        for _ in range(900):
            x, y = RNG.uniform(0, 800), RNG.uniform(10, 50)
            T.forma(lambda d, p: p.oval(x, y, RNG.uniform(.8, 2.4), RNG.uniform(.6, 1.6)), var(a, RNG.uniform(.6, 1.35)), relevo=0, grao=0, alfa=.7)
        if ar == 'lua':
            for x, y, r in ((70, 26, 30), (230, 36, 18), (560, 24, 24), (720, 34, 34)):
                T.forma(lambda d, p: p.oval(x, y, r, r * .24), '#3a3850', '#8a88a0', relevo=3)
    T.neblina('#000000', 24, 0, .45)
    T.forma(lambda d, p: p.ret(-8, 1.5, 816, 6, 2), linha, hexa(P.mix(linha, b, .45)), relevo=2, grao=.05)
    for x, c in ((14, '#5aa7e8'), (716, '#e0455a'), (NX - 84, '#5aa7e8'), (NX + 14, '#e0455a')):
        T.forma(lambda d, p: p.ret(x, 2.5, 70, 4, 2), c, relevo=1.2)
    T.salva(PASTA, 'piso_' + ar, 88)


def bola(k):
    base, gomo, friso = {'n': ('#ffffff', '#2f8ae0', '#ffd36b'), 'fire': ('#ffd36b', '#e0501a', '#fff4c0'), 'heavy': ('#b8b0a8', '#4a4450', '#d8903a')}[k]
    T = Tela(44, 44, 8)
    c, R = 22, 20
    m = T.mascara(lambda d, p: p.oval(c, c, R))
    T.forma(m, base, hexa(P.mix(base, '#606070', .35)), relevo=0, grao=.05)
    for i in range(3):
        a = i * 2 * np.pi / 3
        def pt(x, y):
            return (c + x * np.cos(a) - y * np.sin(a), c + x * np.sin(a) + y * np.cos(a))
        gom = [pt(1, -1), pt(9, -8), pt(19, -10), pt(24, -4), pt(22, 7), pt(12, 5), pt(5, 2)]
        T.forma(T.mascara(lambda d, p: p.poli(gom)) * m, gomo, hexa(P.cor(gomo) * .65), relevo=1.6, grao=.1)
        T.forma(T.mascara(lambda d, p: p.linha([pt(0, 0), pt(6, 7), pt(12, 17)], 2.2)) * m, friso, relevo=0, grao=0)
    if k == 'heavy':
        for x, y in ((12, 14), (30, 12), (28, 31), (13, 29)):
            T.forma(lambda d, p: p.oval(x, y, 2.6), '#d8d0c8', '#2a2630', relevo=1.4, **O)
    yy, xx = np.mgrid[0:T.H, 0:T.W].astype(np.float32) / T.ss
    luz = np.clip(np.hypot(xx - 15, yy - 14) / 30, 0, 1)
    T.rgb = np.clip(T.rgb * (1.14 - .62 * luz ** 1.6)[..., None], 0, 1)
    T.forma(T.mascara(lambda d, p: (p.oval(c, c, R + .3), p.oval(c, c, R - 1.1, v=0))), '#160c20', relevo=0, grao=0)
    T.forma(lambda d, p: p.oval(15, 13, 5, 3), '#ffffff', relevo=0, grao=0, alfa=.8)
    T.salva(PASTA, 'bola_' + k, 94)


if __name__ == '__main__':
    for n, f in enumerate((normal, vento_, lua, pesada)):
        RNG.bit_generator.state = np.random.default_rng(380 + n).bit_generator.state
        f()
        piso(('normal', 'vento', 'lua', 'pesada')[n])
        print('quadra', n)
    for k in ('n', 'fire', 'heavy'):
        bola(k)
