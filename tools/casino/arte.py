"""Casa de Apostas -> assets/casino/*.webp (pintura própria)   python tools/casino/arte.py
Um pano por jogo (900x600, escuro no meio para o texto ler) e as pedras do Mines."""
import os, sys
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG as U  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'casino')
W, H = 900, 600
O = dict(borda=1.4, cborda='#0c0806')


def hexa(v):
    return '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))


def var(c, k=None):
    return hexa(P.cor(c) * (k or U.uniform(.82, 1.18)))


def pano(cor, claro):
    T = Tela(W, H, 1)
    T.ceu((cor, cor))
    r = np.random.default_rng(3)
    grao = r.random((T.H // 3, T.W // 3)).astype(np.float32)
    grao = np.asarray(Image.fromarray((grao * 255).astype(np.uint8)).resize((T.W, T.H), Image.BICUBIC), np.float32) / 255
    T.rgb *= (.82 + grao * .36)[..., None]
    T.brilho(W / 2, H * .45, 420, claro, .32)
    return T


def moldura(T, c='#d8ac50'):
    for m, a in ((12, .75), (22, .35)):
        T.forma(T.mascara(lambda d, p: (p.ret(m, m, W - 2 * m, H - 2 * m, 20), p.ret(m + 3, m + 3, W - 2 * m - 6, H - 2 * m - 6, 17, v=0))), c, relevo=0, grao=0, alfa=a)
    for x, y, i, j in ((30, 30, 1, 1), (W - 30, 30, -1, 1), (30, H - 30, 1, -1), (W - 30, H - 30, -1, -1)):
        T.forma(lambda d, p: p.linha([(x, y + j * 54), (x, y), (x + i * 54, y)], 4), '#f0cc70', '#7a5410', relevo=2.4, **O)
        T.forma(lambda d, p: p.poli([(x + i * 12, y + j * 2), (x + i * 22, y + j * 12), (x + i * 12, y + j * 22), (x + i * 2, y + j * 12)]), '#fff0b0', '#a87818', relevo=4, **O)


def fim(T, nome):
    yy = np.linspace(-1, 1, T.H)[:, None]
    xx = np.linspace(-1, 1, T.W)[None, :]
    T.rgb *= np.clip(1.08 - np.hypot(xx * .75, yy * .75) * .45, .35, 1)[..., None]
    os.makedirs(PASTA, exist_ok=True)
    T.salva(PASTA, nome, 74)


def estrela(T, x, y, r, c, a=1.0, n=4):
    pts = []
    for i in range(n * 2):
        an = i * np.pi / n - np.pi / 2
        q = r if i % 2 == 0 else r * .3
        pts.append((x + np.cos(an) * q, y + np.sin(an) * q))
    T.forma(lambda d, p: p.poli(pts), c, relevo=0, alfa=a)


def crash():
    T = Tela(W, H, 1)
    T.ceu(('#0c0a24', '#26184a', '#5a2456', '#1c1030'))
    T.nuvens('#8a48c0', 40, 460, .5, .35, 220)
    for _ in range(170):
        T.brilho(U.uniform(0, W), U.uniform(0, 420), U.uniform(1, 3), '#e8e0ff', U.uniform(.4, 1))
    x = -10
    while x < W:
        lw, lh = U.uniform(34, 90), U.uniform(40, 170)
        T.forma(lambda d, p: p.ret(x, H - lh, lw, lh + 10), '#181030', '#0a0618', relevo=3, grao=.3)
        for yy in np.arange(H - lh + 12, H - 10, 20):
            for xx in np.arange(x + 7, x + lw - 10, 15):
                if U.random() < .3:
                    T.forma(lambda d, p: p.ret(xx, yy, 5, 8), '#ffd873', relevo=0, alfa=.75)
        x += lw + 4
    T.brilho(760, 130, 120, '#ff70a0', .35)
    moldura(T, '#a880e0')
    fim(T, 'crash')


def mines():
    T = pano('#0e2a30', '#48b0b8')
    for _ in range(90):
        x, y = U.uniform(0, W), U.uniform(0, H)
        if 170 < x < 730 and 80 < y < 520:
            continue
        T.forma(lambda d, p: p.oval(x, y, U.uniform(14, 50), U.uniform(10, 36)), var('#183c42'), '#06161a', relevo=14, grao=.45, cel=8)
    for bx, by, s in ((70, 520, 1.3), (836, 500, 1.1), (80, 90, .8), (842, 110, .9)):
        for dx, dy, a in ((0, 0, 0), (-26, 14, -.5), (26, 10, .45)):
            h, w = 74 * s, 14 * s
            c, sn = np.cos(a), np.sin(a)
            rot = lambda u, v: (bx + dx * s + u * c - v * sn, by + dy * s + u * sn + v * c)
            T.brilho(*rot(0, -h * .5), 40 * s, '#60ffd8', .3)
            T.forma(lambda d, p: p.poli([rot(-w, 0), rot(-w, -h * .7), rot(0, -h), rot(w, -h * .7), rot(w, 0)]), '#b8fff0', '#1c8a88', relevo=7, **O)
    moldura(T, '#58c8b8')
    fim(T, 'mines')


def plinko():
    T = pano('#241640', '#8a60d0')
    for x in (44, 818):
        T.forma(lambda d, p: p.ret(x, 60, 38, 500), '#6a5098', '#221440', relevo=19, grao=.35, cel=8, **O)
        for y in (46, 548):
            T.forma(lambda d, p: p.ret(x - 9, y, 56, 22, 4), '#d8ac50', '#6a4a14', relevo=6, **O)
    for r, a in ((270, .3), (220, .2)):
        T.forma(T.mascara(lambda d, p: (p.oval(450, 300, r), p.oval(450, 300, r - 5, v=0))), '#c8a8ff', relevo=0, alfa=a)
    for i in range(24):
        an = i * np.pi / 12
        estrela(T, 450 + np.cos(an) * 244, 300 + np.sin(an) * 244, 9, '#e8d8ff', .4)
    moldura(T, '#c8a058')
    fim(T, 'plinko')


def dice():
    T = pano('#3c141e', '#c04050')
    for i in range(-2, 14):
        for j in range(-1, 9):
            x, y = i * 74 + (j % 2) * 37, j * 74
            estrela(T, x, y, 12, '#ff9aa0', .11)
    for x, y, a in ((96, 494, -.3), (172, 530, .25), (806, 104, .4), (752, 66, -.15)):
        c, s = np.cos(a), np.sin(a)
        q = lambda m, dx=0, dy=0: [(x + dx + u * c - v * s, y + dy + u * s + v * c) for u, v in ((-m, -m), (m, -m), (m, m), (-m, m))]
        T.forma(lambda d, p: p.poli(q(30, 8, 10)), '#000000', relevo=0, alfa=.4)
        T.forma(lambda d, p: p.poli(q(30)), '#fff6e4', '#c8b490', relevo=10, **O)
        for u, v in ((-13, -13), (0, 0), (13, 13), (13, -13), (-13, 13))[:int(U.integers(2, 6))]:
            T.forma(lambda d, p: p.oval(x + u * c - v * s, y + u * s + v * c, 5), '#8a1828', '#3a0810', relevo=2.4)
    moldura(T)
    fim(T, 'dice')


def keno():
    T = pano('#101f44', '#4878d8')
    pts = []
    for _ in range(46):
        x, y = U.uniform(40, W - 40), U.uniform(40, H - 40)
        if pts and U.random() < .65:
            a, b = min(pts, key=lambda q: (q[0] - x) ** 2 + (q[1] - y) ** 2)
            if (a - x) ** 2 + (b - y) ** 2 < 170 ** 2:
                T.forma(lambda d, p: p.linha([(a, b), (x, y)], 1.2), '#a8c8ff', relevo=0, alfa=.3)
        pts.append((x, y))
        T.brilho(x, y, U.uniform(5, 12), '#c8e0ff', .55)
        estrela(T, x, y, U.uniform(3, 9), '#f0f6ff', .8)
    for r in (150, 250):
        T.forma(T.mascara(lambda d, p: (p.oval(450, 300, r), p.oval(450, 300, r - 2, v=0))), '#90b0f0', relevo=0, alfa=.28)
    moldura(T, '#a8b8d8')
    fim(T, 'keno')


def roulette():
    T = pano('#0c3426', '#30a070')
    for x, y, cores in ((92, 486, ('#c8283c', '#2860c8')), (150, 520, ('#181820', '#c8283c')), (790, 102, ('#e0a830', '#181820')), (820, 150, ('#2860c8', '#e8e0d0'))):
        for k in range(6):
            c = cores[k % 2]
            T.forma(lambda d, p: p.oval(x + U.uniform(-2, 2), y - k * 8, 34, 14), c, var(c, .5), relevo=5, **O)
        T.forma(lambda d, p: p.oval(x, y - 40, 20, 8), '#f4ead6', '#c8b890', relevo=2, alfa=.85)
    T.forma(T.mascara(lambda d, p: (p.ret(60, 60, 780, 480, 230), p.ret(63, 63, 774, 474, 227, v=0))), '#e8c878', relevo=0, alfa=.35)
    moldura(T)
    fim(T, 'roulette')


def hilo():
    T = pano('#321436', '#b050a8')
    for x, y, a, c in ((100, 470, -.35, '#fff6e4'), (150, 492, -.08, '#fff6e4'), (196, 500, .22, '#6a2a78'), (760, 112, -.2, '#6a2a78'), (806, 128, .16, '#fff6e4')):
        co, s = np.cos(a), np.sin(a)
        q = lambda w, h, dx=0, dy=0: [(x + dx + u * co - v * s, y + dy + u * s + v * co) for u, v in ((-w, -h), (w, -h), (w, h), (-w, h))]
        T.forma(lambda d, p: p.poli(q(38, 56, 7, 9)), '#000000', relevo=0, alfa=.4)
        T.forma(lambda d, p: p.poli(q(38, 56)), c, var(c, .75), relevo=4, **O)
        T.forma(lambda d, p: p.poli(q(31, 49)), '#d8ac50', relevo=0, alfa=.35)
        T.forma(lambda d, p: p.poli(q(28, 46)), c, var(c, .82), relevo=1)
        estrela(T, x, y, 18, '#d8ac50', .95, 5)
    moldura(T)
    fim(T, 'hilo')


def pedra(nome, desenha):
    T = Tela(128, 128, 3)
    T.a[:] = 0
    desenha(T)
    os.makedirs(PASTA, exist_ok=True)
    T.salva(PASTA, nome, 88)


def gema(T):
    topo = [(34, 40), (52, 24), (78, 24), (96, 40)]
    T.forma(lambda d, p: p.poli(topo + [(65, 108)]), '#7affd0', '#0c7a6a', relevo=16, borda=3, cborda='#06483c')
    T.forma(lambda d, p: p.poli([(34, 40), (96, 40), (65, 54)]), '#d8fff0', '#48c8a8', relevo=5)
    T.forma(lambda d, p: p.poli([(52, 24), (78, 24), (65, 40)]), '#f4fffc', '#88e8d0', relevo=4)
    T.forma(lambda d, p: p.linha([(47, 46), (62, 94)], 4), '#ffffff', relevo=0, alfa=.6)


def bomba(T):
    T.forma(lambda d, p: p.oval(62, 74, 34), '#5a5468', '#120c18', relevo=20, borda=3, cborda='#08040c')
    T.forma(lambda d, p: p.ret(70, 30, 22, 20, 4), '#8a8496', '#3a3446', relevo=6, borda=2, cborda='#08040c')
    T.forma(lambda d, p: p.linha([(82, 32), (92, 18), (106, 22)], 5), '#c8a068', '#6a4420', relevo=2)
    T.forma(lambda d, p: p.oval(48, 60, 10, 7), '#ffffff', relevo=0, alfa=.35)
    pts = []
    for i in range(16):
        an = i * np.pi / 8
        q = 20 if i % 2 == 0 else 8
        pts.append((106 + np.cos(an) * q, 22 + np.sin(an) * q))
    T.forma(lambda d, p: p.poli(pts), '#fff0a0', '#ff7020', relevo=4)


if __name__ == '__main__':
    for n, f in enumerate((crash, mines, plinko, dice, keno, roulette, hilo)):
        U.bit_generator.state = np.random.default_rng(800 + n).bit_generator.state
        f()
        print(f.__name__)
    pedra('gema', gema)
    pedra('bomba', bomba)
