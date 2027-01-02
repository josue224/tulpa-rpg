"""Fuga Além do Véu -> assets/fuga/longe_<n>.webp (pintura própria)   python tools/fuga/arte.py
Um cenário distante por fase (6 + Infinito), 800x450, que repete na horizontal. Chão em 380, teto em 70."""
import os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG as U  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'fuga')
W, H, CE, FL = 800, 450, 70, 380
hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))


def var(c, k=None):
    return hexa(P.cor(c) * (k or U.uniform(.84, 1.16)))


def halo(T, x, y, r, c, a):
    for dx in (-W, 0, W):
        if -r < x + dx < W + r:
            T.brilho(x + dx, y, r, c, a)


def serra(T, base, alt, c1, c2, n=16):
    """cordilheira que fecha nas bordas"""
    ys = base - U.uniform(.2, 1, n) * alt
    xs = np.linspace(0, W, n + 1)
    pts = [(x, ys[i % n]) for i, x in enumerate(xs)]
    pts = [(pts[-2][0] - W, pts[-2][1])] + pts + [(pts[1][0] + W, pts[1][1])]
    T.forma(lambda d, p: p.poli(pts + [(W + 60, H + 10), (-60, H + 10)]), c1, c2, relevo=7, grao=.3, cel=8)


def limiar(T):
    T.ceu(('#1b1206', '#5a3c10', '#2a1c08'))
    halo(T, 400, 250, 300, '#ffd36b', .35)
    for x in (100, 300, 500, 700):
        w, t = U.uniform(104, 126), U.uniform(104, 140)
        T.forma(lambda d, p: p.poli([(x - w / 2, FL + 8), (x - w / 2, t + 60), (x - w * .3, t + 20), (x, t), (x + w * .3, t + 20), (x + w / 2, t + 60), (x + w / 2, FL + 8)]), '#6a4a1a', '#241606', relevo=9, grao=.35, cel=6)
        T.forma(lambda d, p: p.poli([(x - w * .33, FL + 8), (x - w * .33, t + 66), (x, t + 24), (x + w * .33, t + 66), (x + w * .33, FL + 8)]), '#b07a28', '#3a2408', relevo=4, grao=.2)
        halo(T, x, t + 100, 70, '#ffd890', .6)
        for d_ in (-20, 0, 20):
            y = FL - 58 - abs(d_) * .8
            T.forma(lambda d, p: p.ret(x + d_ - 2.5, y, 5, FL - y + 8, 1), '#c89a50', '#4a3010', relevo=2)
            halo(T, x + d_, y - 6, 17, '#ffb03a', .95)
    for x in (0, 200, 400, 600):
        T.forma(lambda d, p: p.ret(x - 22, 40, 44, FL - 30, 4), '#5a3c16', '#1c1004', relevo=20, grao=.35, cel=5)
        T.forma(lambda d, p: p.ret(x - 30, 96, 60, 14, 3), '#b08a40', '#3a2408', relevo=5)


def floresta(T):
    T.ceu(('#06170c', '#1c5a34', '#0c2416'))
    halo(T, 400, 190, 330, '#8affb0', .3)
    for base, alt, c, n in ((300, 90, '#1c5232', 22), (350, 60, '#113a22', 26)):
        serra(T, base, alt, c, '#06170c', n)
        for i in range(n):
            x = i * W / n + U.uniform(-12, 12)
            h = U.uniform(60, 150)
            T.forma(lambda d, p: p.poli([(x - 24, base), (x - 8, base - h * .55), (x - 15, base - h * .55), (x, base - h), (x + 15, base - h * .55), (x + 8, base - h * .55), (x + 24, base)]), var(c, 1.15), var(c, .55), relevo=7, grao=.35, cel=4)
    for x in (60, 250, 470, 660):
        w = U.uniform(30, 44)
        T.forma(lambda d, p: p.linha([(x, FL + 14), (x + U.uniform(-14, 14), 220), (x + U.uniform(-20, 20), 40)], w), '#3c3018', '#0c0804', relevo=w * .45, grao=.45, cel=5)
        for s in (-1, 1):
            T.forma(lambda d, p: p.linha([(x, FL - 30), (x + s * 30, FL - 6), (x + s * 66, FL + 10)], 9), '#33280f', '#0c0804', relevo=4, grao=.4, cel=3)
    T.nuvens('#8affb8', 250, 400, .46, .28, 170)
    for _ in range(46):
        halo(T, U.uniform(0, W), U.uniform(100, 370), U.uniform(3, 8), '#d8ff8a', U.uniform(.4, .95))


def espiral(T):
    T.ceu(('#150a24', '#4a1e66', '#24103a'))
    T.nuvens('#a050d0', 40, 400, .46, .45, 200)
    for x, y, r in ((130, 190, 88), (430, 250, 120), (690, 170, 70)):
        halo(T, x, y, r * 1.4, '#c39bff', .4)
        a = np.linspace(0, 15, 240)
        pts = [(x + np.cos(t) * t * r / 15, y + np.sin(t) * t * r / 15) for t in a]
        T.forma(lambda d, p: p.linha(pts, 7), '#a070e0', '#3a1c68', relevo=3, grao=.2, alfa=.8)
        T.forma(lambda d, p: p.oval(x, y, 9), '#f4e8ff', '#a878e8', relevo=4)
    for i in range(22):
        x, y, s = i * W / 22 + U.uniform(-14, 14), U.uniform(110, 360), U.uniform(6, 17)
        T.forma(lambda d, p: p.poli([(x, y - s * 2), (x + s * .8, y), (x, y + s * 2), (x - s * .8, y)]), '#d0a8ff', '#3a1660', relevo=s * .4, grao=.15, alfa=.85)
    serra(T, 400, 70, '#3a1a58', '#10061c', 18)


def tribunal(T):
    T.ceu(('#061a22', '#14607a', '#0a2c3a'))
    halo(T, 400, 150, 320, '#7fe3ff', .35)
    for x in range(0, 800, 200):
        cx = x + 100
        T.forma(lambda d, p: (p.oval(cx, 158, 66, 66), p.ret(cx - 66, 158, 132, FL - 148)), '#1c5a70', '#061c26', relevo=8, grao=.3, cel=6)
        T.forma(lambda d, p: (p.oval(cx, 162, 46, 46), p.ret(cx - 46, 162, 92, FL - 152)), '#8ad8ec', '#124254', relevo=2, grao=.15, cel=8)
        halo(T, cx, 168, 70, '#d8fbff', .45)
        for k in (-23, 0, 23):
            T.forma(lambda d, p: p.ret(cx + k - 2, 118, 4, FL - 108), '#12404e', '#061c24', relevo=1.6)
        T.forma(lambda d, p: p.poli([(cx - 30, 160), (cx, 138), (cx + 30, 160), (cx, 182)]), '#e8c860', '#6a5010', relevo=6)
        T.forma(lambda d, p: p.oval(cx, 160, 9), '#0a2c3a', relevo=3)
    for x in range(0, 800, 200):
        T.forma(lambda d, p: p.ret(x - 26, 70, 52, FL - 60, 3), '#5a9ab0', '#0a2430', relevo=22, grao=.3, cel=6)
        for y in (74, FL - 22):
            T.forma(lambda d, p: p.ret(x - 36, y, 72, 16, 3), '#c8a850', '#4a3808', relevo=5)
        for k in (-12, 0, 12):
            T.forma(lambda d, p: p.ret(x + k - 1.5, 100, 3, FL - 130), '#0c3040', relevo=0, alfa=.6)


def vazio_(T):
    T.ceu(('#05040a', '#1c1838', '#0c0a18'))
    T.nuvens('#4a3a90', 60, 380, .48, .55, 220)
    T.nuvens('#8a2a90', 100, 330, .58, .35, 150)
    for _ in range(190):
        halo(T, U.uniform(0, W), U.uniform(76, 370), U.choice([1.4, 2.2, 4], p=[.7, .23, .07]), '#e4daff', U.uniform(.3, 1))
    halo(T, 560, 170, 150, '#9a80e0', .6)
    T.forma(lambda d, p: p.oval(560, 170, 52), '#0a0812', '#000002', relevo=6, grao=0)
    T.forma(T.mascara(lambda d, p: (p.oval(560, 170, 56), p.oval(560, 170, 52, v=0))), '#f0e8ff', relevo=0)
    for i in range(12):
        x, y, s = i * W / 12 + U.uniform(-20, 20), U.uniform(130, 340), U.uniform(12, 38)
        pts = [(x - s, y), (x - s * .4, y - s * .6), (x + s * .5, y - s * .45), (x + s, y + s * .15), (x + s * .15, y + s * .9), (x - s * .4, y + s * .5)]
        T.forma(lambda d, p: p.poli(pts), '#5a4e88', '#100c26', relevo=s * .3, grao=.4, cel=4, borda=1, cborda='#a890f0')
    serra(T, 398, 55, '#241e40', '#07060d', 20)


def coracao(T):
    T.ceu(('#1a0610', '#6a1438', '#2a0a18'))
    halo(T, 400, 220, 300, '#ff5a90', .35)
    T.nuvens('#ff5a80', 60, 400, .5, .3, 200)
    for x0 in (0, 400):
        for s in (-1, 1):
            for i in range(4):
                y = 110 + i * 62
                pts = [(x0 + s * (196 - i * 6), y + 60), (x0 + s * 150, y - 14), (x0 + s * 90, y - 22), (x0 + s * 44, y + 10)]
                T.forma(lambda d, p: p.linha(pts, 20 - i * 2), '#8a2a48', '#24040e', relevo=8, grao=.35, cel=4)
        T.forma(lambda d, p: p.ret(x0 - 13, 40, 26, FL - 20, 10), '#a03a58', '#2a0612', relevo=11, grao=.35, cel=5)
    for x in (200, 600):
        halo(T, x, 226, 100, '#ff7aa8', .75)
        cor = [(x, 276), (x - 50, 226), (x - 46, 192), (x - 22, 182), (x, 204), (x + 22, 182), (x + 46, 192), (x + 50, 226)]
        T.forma(lambda d, p: p.poli(cor), '#ff7898', '#6a0820', relevo=18, luz=.45, grao=.2, cel=5)
        T.forma(lambda d, p: p.linha([(x - 6, 206), (x + 8, 232), (x - 6, 246), (x + 2, 266)], 2.6), '#ffd8e0', relevo=0, alfa=.8)
    serra(T, 402, 60, '#4a0f28', '#14040a', 22)


def infinito(T):
    T.ceu(('#120a24', '#3a1660', '#1c0c34'))
    T.nuvens('#7a48c0', 40, 400, .46, .5, 240)
    T.nuvens('#b0348a', 120, 360, .56, .35, 160)
    for _ in range(150):
        halo(T, U.uniform(0, W), U.uniform(76, 360), U.choice([1.4, 2.4, 4], p=[.68, .25, .07]), '#e0d0ff', U.uniform(.3, 1))
    for x in (180, 580):
        halo(T, x, 220, 130, '#c39bff', .45)
        for k, r in enumerate((104, 78, 54)):
            T.forma(T.mascara(lambda d, p: (p.oval(x, 220, r * .7, r), p.oval(x, 220, r * .7 - 7, r - 9, v=0))), '#c8a8f8', '#3a1c68', relevo=3, grao=.25, alfa=.9 - k * .18)
    serra(T, 392, 90, '#2e1450', '#0c0418', 14)


FASES = (limiar, floresta, espiral, tribunal, vazio_, coracao, infinito)

if __name__ == '__main__':
    for n, f in enumerate(FASES):
        U.bit_generator.state = np.random.default_rng(520 + n).bit_generator.state
        T = Tela(W, H, 2, ciclo=True)
        f(T)
        # um pouco recuado: os obstáculos do jogo precisam vir na frente
        T.rgb = T.rgb * .82 + P.cor(('#140c04', '#06140a', '#120820', '#051820', '#07060d', '#16040c', '#0e0620')[n]) * .1
        T.salva(PASTA, 'longe_%d' % n, 82)
        print(f.__name__)
