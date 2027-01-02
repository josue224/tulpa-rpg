"""Salto Astral -> assets/astral/*.webp (pintura própria)   python tools/astral/arte.py
Seis céus (cinco torres e o Infinito), camadas que sobem, plataformas, inimigos e itens."""
import os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'astral')
W, H = 480, 640
hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))
O = dict(borda=1.4, cborda='#0c0616')
#      céu, nuvem, ilha clara, ilha escura, destaque
C = [(('#040920', '#13275a', '#2f6e6a'), '#3a8a8a', '#4a9a72', '#12342e', '#7dffa8'),
     (('#030a1a', '#113a66', '#66a4cc'), '#a8d8f8', '#c4e8ff', '#2a5a86', '#bfeaff'),
     (('#061319', '#13424a', '#6e9e8a'), '#b8dcc8', '#6aa08a', '#17403a', '#9ff0d8'),
     (('#161340', '#584288', '#ec988a'), '#ffd0c8', '#c88ab0', '#4a2a62', '#ffd2a8'),
     (('#020106', '#170a28', '#3a1250'), '#6a2a90', '#52346e', '#12081e', '#d08cff'),
     (('#020208', '#0e1038', '#301c56'), '#4a4aa0', '#6a62a8', '#1a1640', '#ffd36b')]


def ceu(i):
    ceus, nuvem, a, b, acc = C[i]
    T = Tela(W, H, 1)
    T.ceu(ceus)
    T.nuvens(nuvem, 100, H + 100, .5, .3, 240)
    for _ in range([90, 100, 40, 40, 30, 190][i]):
        T.brilho(RNG.uniform(0, W), RNG.uniform(0, H * .8), RNG.choice([1.4, 2, 3.4], p=[.6, .3, .1]), '#ffffff', RNG.uniform(.4, 1))
    if i == 1:   # aurora
        for k, c in enumerate(('#4affc8', '#6ab8ff', '#b48cff')):
            y0 = 90 + k * 70
            xs = np.arange(-10, W + 20, 10)
            ys = y0 + 26 * np.sin(xs / 70 + k * 2) + 12 * np.sin(xs / 31)
            m = T.mascara(lambda d, p: p.linha(list(zip(xs, ys)), 34))
            T.poe(T._borra(m, 16), P.cor(c), .4)
    x, y, r = [(390, 100, 30), (96, 120, 26), (360, 150, 22), (120, 110, 44), (380, 90, 34), (250, 130, 20)][i]
    if i == 4:
        T.brilho(x, y, r * 3, acc, .5)
        T.forma(lambda d, p: p.oval(x, y, r), '#000000', relevo=0, grao=0)
        an = T.mascara(lambda d, p: (p.oval(x, y, r + 3), p.oval(x, y, r, v=0)))
        T.poe(an, P.cor('#f0c8ff'))
    else:
        T.brilho(x, y, r * 3.4, acc if i != 3 else '#ffe0a0', .45)
        T.forma(lambda d, p: p.oval(x, y, r), '#fffaf0', hexa(P.mix('#fffaf0', acc, .6)), relevo=r * .35, grao=.18, cel=9)
    T.salva(PASTA, 'ceu%d' % i, 84)


def ilha(T, x, y, s, a, b, acc, i):
    pts = [(x - s, y)] + [(x - s + s * .25 * k + RNG.uniform(-3, 3), y + np.sin(np.pi * k / 8) * s * RNG.uniform(.6, 1.15)) for k in range(1, 8)] + [(x + s, y)]
    T.forma(lambda d, p: p.poli(pts), hexa(P.mix(a, b, .45)), b, relevo=7, grao=.24, cel=9)
    T.forma(lambda d, p: p.oval(x, y, s, s * .18), a, hexa(P.mix(a, b, .5)), relevo=3, grao=.16)
    if i == 0:
        for dx in (-.4, .35):
            tx = x + dx * s
            T.forma(lambda d, p: p.linha([(tx, y), (tx, y - s * .4)], 3), b, relevo=1)
            for _ in range(5):
                bx, by, br = tx + RNG.uniform(-9, 9), y - s * .5 + RNG.uniform(-9, 7), s * .17
                T.forma(lambda d, p: p.oval(bx, by, br, br * .8), a, b, relevo=4, grao=.2, cel=5)
    elif i in (1, 4, 5):
        for dx in (-.45, .05, .5):
            cx, h = x + dx * s, s * RNG.uniform(.35, .9)
            T.forma(lambda d, p: p.poli([(cx - s * .09, y), (cx, y - h), (cx + s * .09, y)]), acc if i != 4 else a, b, relevo=2, luz=.5, alfa=.9)
    elif i == 2:
        T.forma(lambda d, p: p.linha([(x, y), (x, y - s * .9)], 4), b, relevo=1)
        for k in range(4):
            an = k * np.pi / 2 + .5
            T.forma(lambda d, p: p.linha([(x, y - s * .9), (x + np.cos(an) * s * .5, y - s * .9 + np.sin(an) * s * .5)], 5), acc, b, relevo=1)
    elif i == 3:
        for dx, q in ((-.9, .34), (-.3, .46), (.35, .4), (.9, .3)):
            cx = x + dx * s
            T.forma(lambda d, p: p.oval(cx, y + s * .75, s * q, s * q * .6), '#ffe4e0', '#c89ac8', relevo=8, grao=.1, alfa=.85)


def meio(i):
    ceus, nuvem, a, b, acc = C[i]
    T = Tela(W, H, 2)
    n = 5
    for k in range(n):
        x = (70 + (k % 2) * 300 + RNG.uniform(-30, 50))
        y = (k + .4) * H / n + RNG.uniform(-10, 10)
        ilha(T, x, y, RNG.uniform(24, 46), a, b, acc, i)
    T.rgb = T.rgb * .72 + P.cor(ceus[1]) * .28      # afunda no céu para não competir com as plataformas
    T.a *= .92
    T.salva(PASTA, 'meio%d' % i, 82)


def plataformas(i):
    """5 tipos num sprite de 94x50, topo em y=12, corpo de x=10 a 84"""
    ceus, nuvem, a, b, acc = C[i]
    for tipo in 'nbmcs':
        T = Tela(94, 50, 4)
        if tipo == 'c':
            for x, y, r in ((20, 23, 10), (34, 19, 13), (52, 18, 14), (68, 21, 12), (77, 25, 8)):
                T.forma(lambda d, p: p.oval(x, y, r, r * .85), '#ffffff', '#b8c4ea', relevo=7, sombra=.25, grao=.06, **dict(borda=.8, cborda='#5a6496'))
        elif tipo == 'b':
            for x, y, w in ((10, 12, 24), (35, 13, 23), (59, 12, 25)):
                T.forma(lambda d, p: p.ret(x, y, w - 1, 13, 3), '#c49668', '#553620', relevo=4, grao=.28, cel=5, **O)
            for pts in ([(30, 12), (36, 17), (32, 20), (37, 26)], [(58, 12), (55, 17), (61, 20), (57, 25)]):
                T.forma(lambda d, p: p.linha(pts, 2), '#1c0e06', relevo=0)
        elif tipo == 'm':
            for x in (26, 68):
                T.brilho(x, 30, 13, '#5ad0ff', .9)
            T.forma(lambda d, p: p.ret(10, 12, 74, 13, 6), '#e8f8ff', '#3a6a96', relevo=5, luz=.5, **O)
            for s, x in ((-1, 30), (1, 64)):
                T.forma(lambda d, p: p.linha([(x - s * 3, 15), (x + s * 3, 18.5), (x - s * 3, 22)], 2.4), '#0a4a7a', relevo=0)
        else:
            mola = tipo == 's'
            base = [('pedra',), ('gelo',), ('madeira',), ('nuvem',), ('rocha',), ('latao',)][i][0]
            topo, fundo = {'pedra': ('#8a9a8a', '#33453c'), 'gelo': ('#e8fbff', '#4a8ac0'), 'madeira': ('#d0a068', '#523420'),
                           'nuvem': ('#fff0ec', '#a87ab0'), 'rocha': ('#7a5a98', '#1e0e30'), 'latao': ('#e8c878', '#5a3e14')}[base]
            if i == 0:
                for x, l in ((22, 12), (41, 17), (58, 10), (73, 14)):
                    T.forma(lambda d, p: p.linha([(x, 23), (x + RNG.uniform(-4, 4), 23 + l)], 2.4), '#5aa850', '#1e4a28', relevo=1)
            if i in (1, 4):
                for x, l in ((18, 9), (29, 15), (41, 8), (54, 17), (66, 11), (76, 13)):
                    T.forma(lambda d, p: p.poli([(x - 4, 22), (x + 4, 22), (x, 23 + l)]), topo, fundo, relevo=2, luz=.5)
            if i == 3:
                for x, y, r in ((24, 27, 8), (40, 29, 10), (58, 28, 9), (72, 26, 7)):
                    T.forma(lambda d, p: p.oval(x, y, r, r * .8), '#ffe8e0', '#b88ab8', relevo=6, grao=.08)
            if i == 5:
                T.brilho(47, 28, 24, '#ffd36b', .35)
                T.forma(lambda d, p: p.poli([(24, 24), (70, 24), (57, 35), (37, 35)]), '#a8863c', '#3a2808', relevo=4, **O)
            T.forma(lambda d, p: p.ret(10, 12, 74, 13, 6), topo, fundo, relevo=5, luz=.35, sombra=.45, grao=.22, cel=5, **O)
            if i == 2:
                for x in (28, 47, 66):
                    T.forma(lambda d, p: p.linha([(x, 15), (x, 24)], 1.6), '#3a2414', relevo=0)
            T.forma(lambda d, p: p.ret(11, 11.5, 72, 5, 2.5), hexa(P.mix(acc, '#ffffff', .35)), acc, relevo=2, luz=.6, grao=.12, cel=4)
            if i == 0:
                for _ in range(40):
                    x = RNG.uniform(13, 81)
                    T.forma(lambda d, p: p.linha([(x, 13), (x + RNG.uniform(-2, 2), 13 - RNG.uniform(1, 5))], 1.4), '#c8ff9a', '#4aa050', relevo=0)
            if mola:
                T.brilho(47, 12, 18, '#ffd36b', .5)
        T.salva(PASTA, 'plat%d_%s' % (i, 'n' if tipo == 's' else tipo), 92) if tipo != 's' else None


def pecas():
    for q in range(4):   # voador 64x44
        k = (-1, -.25, .8, .2)[q]
        T = Tela(64, 44, 5)
        cx, cy = 32, 22
        for s in (-1, 1):
            pts = [(cx + s * x, y) for x, y in ((7, cy - 5), (19, cy + k * 11 - 9), (31, cy + k * 16), (24, cy + k * 9 + 4), (19, cy + k * 7 + 1), (15, cy + k * 3 + 8), (8, cy + 5))]
            T.forma(lambda d, p: p.poli(pts), '#8a4ac0', '#2a0c48', relevo=2.5, **O)
        T.forma(lambda d, p: (p.poli([(cx - 10, cy - 4), (cx - 9, cy - 17), (cx - 1, cy - 8)]), p.poli([(cx + 10, cy - 4), (cx + 9, cy - 17), (cx + 1, cy - 8)])), '#7a3aa8', '#2a0c48', relevo=2, **O)
        T.forma(lambda d, p: p.oval(cx, cy, 12, 11), '#9a5ad0', '#240a3c', relevo=8, luz=.4, sombra=.5, grao=.16, cel=5, **O)
        for s in (-1, 1):
            T.brilho(cx + s * 5, cy - 2, 7, '#ff3a6a', .8)
            T.forma(lambda d, p: p.oval(cx + s * 5, cy - 2, 3.2, 2.5), '#ffe0ea', '#ff2a5a', relevo=1)
            T.forma(lambda d, p: p.poli([(cx + s * 4, cy + 4), (cx + s * 2, cy + 9), (cx + s * 1, cy + 4)]), '#ffffff', relevo=0)
        T.salva(PASTA, 'voa%d' % q, 92)
    for q in range(4):   # olho 48x62, centro em y=22
        k = (-1, 0, 1, 0)[q]
        T = Tela(48, 62, 5)
        for n in range(5):
            x = 12 + n * 6
            pts = [(x, 34), (x + k * 4 * (1 if n % 2 else -1), 46), (x - k * 3, 58 - abs(n - 2) * 3)]
            T.forma(lambda d, p: p.linha(pts, 3.4), '#7a2a9a', '#2a0a3a', relevo=1.5, **O)
        T.forma(lambda d, p: p.oval(24, 22, 19), '#8a3ab0', '#22083a', relevo=10, luz=.4, grao=.18, cel=5, **O)
        T.forma(lambda d, p: p.oval(24, 22, 14.5), '#fff8fc', '#c894c8', relevo=8, luz=.3, grao=.05)
        for x0, y0, x1, y1 in ((11, 17, 17, 20), (37, 27, 31, 24), (14, 31, 19, 27)):
            T.forma(lambda d, p: p.linha([(x0, y0), (x1, y1)], .9), '#c03060', relevo=0)
        T.salva(PASTA, 'olho%d' % q, 92)
    T = Tela(16, 16, 10)
    T.forma(lambda d, p: p.oval(8, 8, 7.4), '#ff6a9a', '#5a0a8a', relevo=3)
    T.forma(lambda d, p: p.oval(8, 8, 2, 4.6), '#0c0212', relevo=0)
    T.forma(lambda d, p: p.oval(5.8, 5.6, 1.5), '#ffffff', relevo=0)
    T.salva(PASTA, 'iris', 92)
    T = Tela(44, 44, 5)  # armadilha
    T.brilho(22, 22, 21, '#c04aff', .6)
    T.forma(lambda d, p: p.poli([(22 + np.cos(k * np.pi / 8) * (20 if k % 2 == 0 else 10), 22 + np.sin(k * np.pi / 8) * (20 if k % 2 == 0 else 10)) for k in range(16)]), '#d88aff', '#320a52', relevo=3, luz=.5, sombra=.5, **O)
    T.forma(lambda d, p: p.oval(22, 22, 8), '#3a1050', '#050108', relevo=4, **O)
    T.forma(lambda d, p: p.oval(22, 22, 3), '#ff5ab0', relevo=1)
    T.salva(PASTA, 'armadilha', 92)
    T = Tela(26, 26, 8)  # orbe
    T.forma(lambda d, p: p.poli([(13, 0), (16.5, 9.5), (26, 13), (16.5, 16.5), (13, 26), (9.5, 16.5), (0, 13), (9.5, 9.5)]), '#fff6c0', '#ffa820', relevo=2.5, luz=.6, borda=.7, cborda='#7a4a00')
    T.forma(lambda d, p: p.oval(13, 13, 3.6), '#ffffff', relevo=1)
    T.salva(PASTA, 'orbe', 92)


if __name__ == '__main__':
    for i in range(6):
        RNG.bit_generator.state = np.random.default_rng(60 + i).bit_generator.state
        ceu(i)
        meio(i)
        plataformas(i)
        print('tema', i)
    pecas()
