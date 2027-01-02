"""Ritmo da Ressonância -> assets/ritmo/<musica>_{h,v}.webp (pintura própria)   python tools/ritmo/arte.py
Um palco por música, deitado (820x560) e em pé (480x770). A música é a do próprio jogo."""
import os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG as U  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'ritmo')
hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))
O = dict(borda=1.4, cborda='#0a0610')


def var(c, k=None):
    return hexa(P.cor(c) * (k or U.uniform(.84, 1.16)))


def lados(w):
    """centro das janelas e colunas: as das pontas primeiro, o meio fica para a pista"""
    n = max(3, round(w / 150))
    return [(i + .5) * w / n for i in range(n)]


def tabuado(T, w, h, y0, c1, c2):
    T.forma(lambda d, p: p.ret(-8, y0, w + 16, h - y0 + 16), c1, c2, relevo=0, grao=.3, cel=8)
    y, alt = y0, 10
    while y < h:
        x = -U.uniform(0, 90)
        while x < w:
            lw = U.uniform(90, 190)
            T.forma(lambda d, p: p.ret(x + 1, y + 1, lw - 2, alt - 1.5, 2), var(c1), var(c2), relevo=2.4, grao=.35, cel=4)
            x += lw
        y += alt
        alt *= 1.22
    T.neblina('#000000', y0, .1, .55)


def jazz(T, w, h):
    y0 = h * .62
    T.ceu(('#1c1420', '#4a2c3a', '#2a1a24'))
    for j in range(int(y0 / 26) + 1):
        for i in range(-1, int(w / 62) + 2):
            x, y = i * 62 + (j % 2) * 31, j * 26
            T.forma(lambda d, p: p.ret(x + 1.5, y + 1.5, 59, 23, 2), var('#6a3430'), var('#2c1218'), relevo=3, grao=.35, cel=5)
    T.rgb *= np.linspace(.45, .85, T.H)[:, None, None]
    for x in lados(w):
        T.forma(lambda d, p: p.ret(x - 40, 52, 80, 156, 30), '#8a6238', '#2a180c', relevo=7, grao=.3, cel=4, **O)
        T.forma(lambda d, p: p.ret(x - 31, 61, 62, 138, 24), '#3a5a90', '#101c3c', relevo=2, grao=.15, cel=10)
        for _ in range(9):
            T.brilho(x + U.uniform(-26, 26), U.uniform(74, 190), U.uniform(2, 6), ['#ffd890', '#ffe8c0', '#a0c8ff'][U.integers(3)], U.uniform(.5, 1))
        for f in (lambda d, p: p.ret(x - 2.5, 60, 5, 140), lambda d, p: p.ret(x - 32, 126, 64, 5)):
            T.forma(f, '#7a5430', '#2a180c', relevo=2)
    for x in (w * .14, w * .86, w * .5):
        T.forma(lambda d, p: p.ret(x - 1, -4, 2, 40), '#3a2a20', relevo=0)
        T.brilho(x, 52, 110, '#ffb860', .6)
        T.forma(lambda d, p: p.poli([(x - 22, 48), (x - 9, 32), (x + 9, 32), (x + 22, 48)]), '#e8b05a', '#6a4018', relevo=5, **O)
        T.forma(lambda d, p: p.oval(x, 50, 8, 5), '#fff6d8', '#ffc860', relevo=3)
    for s, x0 in ((1, 0), (-1, w)):
        for i in range(3):
            x = x0 + s * (i * 22 - 10)
            T.forma(lambda d, p: p.poli([(x, -5), (x + s * 34, -5), (x + s * (24 - i * 3), y0 * .5), (x + s * (40 - i * 5), y0 + 6), (x, y0 + 6)]), var('#8a2434', 1 - i * .12), '#260610', relevo=9, grao=.2, cel=5)
    tabuado(T, w, h, y0, '#7a4428', '#321408')
    T.brilho(w / 2, y0 + 30, w * .5, '#ffb860', .22)


def valsa(T, w, h):
    y0 = h * .62
    T.ceu(('#0e1428', '#2c407a', '#1a2546'))
    for x in lados(w):
        T.forma(lambda d, p: (p.oval(x, 150, 58, 70), p.ret(x - 58, 150, 116, y0 - 140)), '#8aa0d0', '#28386a', relevo=7, grao=.25, cel=6, **O)
        T.forma(lambda d, p: (p.oval(x, 154, 46, 58), p.ret(x - 46, 154, 92, y0 - 144)), '#243c74', '#080e24', relevo=2, grao=.1)
        for _ in range(12):
            T.brilho(x + U.uniform(-40, 40), U.uniform(110, y0 - 30), U.uniform(1.2, 2.8), '#e8f0ff', U.uniform(.4, 1))
        for f in (lambda d, p: p.ret(x - 2, 98, 4, y0 - 88), lambda d, p: p.ret(x - 46, 190, 92, 4)):
            T.forma(f, '#a8b8e0', '#384878', relevo=1.6)
    T.brilho(w * .24, 150, 60, '#e8f0ff', .7)
    T.forma(lambda d, p: p.oval(w * .24, 150, 18), '#ffffff', '#b8c8f0', relevo=7, grao=.15, cel=6)
    n = len(lados(w))
    for i in range(n + 1):
        x = i * w / n
        T.forma(lambda d, p: p.ret(x - 11, 70, 22, y0 - 66, 3), '#b8c8f0', '#2c3c70', relevo=10, grao=.2, cel=6)
        for y in (70, y0 - 16):
            T.forma(lambda d, p: p.ret(x - 18, y, 36, 12, 3), '#e8d9a8', '#7a6420', relevo=4, **O)
    T.forma(lambda d, p: p.ret(-5, -5, w + 10, 66), '#33488a', '#141e40', relevo=6, grao=.25)
    T.forma(lambda d, p: p.ret(-5, 58, w + 10, 7), '#f0dca0', '#7a6420', relevo=3)
    # lustre
    T.forma(lambda d, p: p.ret(w / 2 - 1.5, -4, 3, 54), '#e8d9a8', relevo=1)
    T.brilho(w / 2, 66, 150, '#fff0c0', .55)
    for i in range(-3, 4):
        x, y = w / 2 + i * 27, 70 - abs(i) * 7
        T.forma(lambda d, p: p.linha([(w / 2, 44), (x, y + 6)], 2.4), '#e8c870', relevo=1)
        T.brilho(x, y - 8, 18, '#ffd878', .95)
        T.forma(lambda d, p: p.ret(x - 2.5, y - 5, 5, 11, 1), '#fff8e8', '#c0a870', relevo=2)
    for j, (a, b) in enumerate(zip([0, .07, .18, .34, .56, .84], [.07, .18, .34, .56, .84, 1.2])):
        ya, yb = y0 + (h - y0) * a, y0 + (h - y0) * b
        ea, eb = 1 + a * 2.2, 1 + b * 2.2
        for i in range(-9, 9):
            cl = (i + j) % 2
            pts = [(w / 2 + i * 44 * ea, ya), (w / 2 + (i + 1) * 44 * ea, ya), (w / 2 + (i + 1) * 44 * eb, yb), (w / 2 + i * 44 * eb, yb)]
            T.forma(lambda d, p: p.poli(pts), var('#8aa0d8' if cl else '#26346a', 1), var('#5a6ca8' if cl else '#101a3c', 1), relevo=2.4, grao=.25, cel=6)
    T.neblina('#000000', y0, 0, .45)
    T.brilho(w / 2, y0 + 24, w * .45, '#c0d4ff', .25)


def colapso(T, w, h):
    y0 = h * .7
    T.ceu(('#1c0d16', '#6a1c34', '#2c0c18'))
    T.nuvens('#ff5a78', 20, y0, .46, .55, 190)
    T.nuvens('#180810', 10, h * .45, .52, .8, 150)
    T.brilho(w / 2, h * .32, w * .42, '#ff8a9a', .6)
    pts = [(w / 2, 0), (w / 2 - 18, h * .14), (w / 2 + 10, h * .22), (w / 2 - 12, h * .34), (w / 2 + 6, h * .46), (w / 2, h * .56)]
    T.forma(lambda d, p: p.linha(pts, 7), '#ffe8ec', relevo=0, alfa=.85)
    for a, b in ((1, -70), (2, 60), (3, -48), (4, 40)):
        T.forma(lambda d, p: p.linha([pts[a], (pts[a][0] + b, pts[a][1] + U.uniform(16, 34))], 2.6), '#ffc0cc', relevo=0, alfa=.65)
    for x in (w * .15, w * .85):
        top = 66
        for s in (-1, 1):
            T.forma(lambda d, p: p.linha([(x + s * 50, y0), (x + s * 5, top)], 7), '#a84a68', '#240a14', relevo=3, grao=.3, cel=3, **O)
        for i in range(1, 8):
            k = i / 8
            y = top + (y0 - top) * k
            T.forma(lambda d, p: p.linha([(x - 50 * k, y), (x + 50 * k, y)], 3), '#8a3a54', '#240a14', relevo=1.4)
            T.forma(lambda d, p: p.linha([(x - 50 * k, y), (x + 50 * (k + .12), y + (y0 - top) / 8)], 2.2), '#6a2a40', relevo=1)
        T.brilho(x, top, 40, '#ff6a80', .9)
        T.forma(lambda d, p: p.oval(x, top, 6), '#fff0f2', '#ff5a70', relevo=3)
    for _ in range(46):
        x, y, s = U.uniform(0, w), U.uniform(20, y0 - 20), U.uniform(3, 14)
        pts2 = [(x - s, y), (x, y - s * .7), (x + s * .8, y + s * .2), (x - s * .1, y + s * .8)]
        T.forma(lambda d, p: p.poli(pts2), '#8a4458', '#1c080e', relevo=s * .35, grao=.3, cel=3, borda=.8, cborda='#ff8a9a')
    xs = np.linspace(-20, w + 20, 40)
    ys = y0 - U.uniform(0, 44, len(xs))
    T.forma(lambda d, p: p.poli(list(zip(xs, ys)) + [(w + 20, h + 20), (-20, h + 20)]), '#4a1c2a', '#12060a', relevo=8, grao=.45, cel=7)
    for _ in range(26):
        x, y = U.uniform(0, w), U.uniform(y0 + 8, h)
        T.forma(lambda d, p: p.linha([(x, y), (x + U.uniform(-30, 30), y + U.uniform(4, 22)), (x + U.uniform(-46, 46), y + U.uniform(16, 44))], U.uniform(1, 2.6)), '#ff6a78', relevo=0, alfa=.55)
    T.neblina('#000000', y0, 0, .5)


if __name__ == '__main__':
    for n, f in enumerate((jazz, valsa, colapso)):
        for s, (w, h) in (('h', (820, 560)), ('v', (480, 770))):
            U.bit_generator.state = np.random.default_rng(540 + n).bit_generator.state
            T = Tela(w, h, 2)
            f(T, w, h)
            T.salva(PASTA, f.__name__ + '_' + s, 82)
        print(f.__name__)
