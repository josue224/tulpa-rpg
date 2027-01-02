"""Julgamento da Essência -> assets/julgamento/palco_*.webp (pintura própria)   python tools/julgamento/arte.py
Quatro tribunais 600x450; o réu fica em (300,131) e a caixa das balas cobre a parte de baixo."""
import os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'julgamento')
hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))
O = dict(borda=1.4, cborda='#0c0610')
VELAS = [(70, 128), (96, 136), (124, 126), (476, 126), (504, 136), (530, 128)]
COR = {'cult': '#ffd36b', 'nat': '#7dffa8', 'void': '#c58bff', 'juiz': '#f4e2b8'}


def coluna(T, x, w, a, b, topo=-6, base=152):
    T.forma(lambda d, p: p.ret(x - w, topo, 2 * w, base - topo), a, b, relevo=w * .8, luz=.25, sombra=.55, grao=.14, cel=10)
    for dx in (-w * .45, 0, w * .45):
        T.forma(lambda d, p: p.linha([(x + dx, topo + 18), (x + dx, base - 18)], 2.2), b, relevo=0, alfa=.6)
    for y, h, q in ((12, 7, 1.35), (base - 16, 8, 1.3), (base - 9, 12, 1.6)):
        T.forma(lambda d, p: p.ret(x - w * q, y, 2 * w * q, h, 3), a, b, relevo=3, luz=.4)


def tablado(T, claro, escuro, acc):
    T.forma(lambda d, p: p.oval(300, 141, 152, 21), '#000000', relevo=0, grao=0, alfa=.5)
    T.forma(lambda d, p: p.oval(300, 136, 130, 17), claro, escuro, relevo=6, grao=.2, cel=10, **O)
    T.forma(lambda d, p: p.oval(300, 131, 122, 13), hexa(P.mix(claro, '#ffffff', .18)), claro, relevo=3, grao=.25, cel=9)
    an = T.mascara(lambda d, p: (p.oval(300, 131, 106, 10), p.oval(300, 131, 102, 8, v=0)))
    T.poe(an, P.cor(acc), .8)


def palco(bk):
    acc = COR[bk]
    T = Tela(600, 450, 2)
    if bk == 'cult':
        T.ceu(('#241014', '#3a2018', '#120a0c', '#08040a'))
        for j in range(9):
            for i in range(-1, 12):
                x = i * 52 + (j % 2) * 26
                T.forma(lambda d, p: p.ret(x + 1.5, j * 18 + 1.5, 49, 15, 3), '#5a362c', '#22100e', relevo=3, grao=.22, cel=6)
        T.brilho(300, 66, 240, '#ffb040', .5)
        T.forma(lambda d, p: (p.oval(300, 74, 86, 72), p.ret(214, 74, 172, 80)), '#8a6248', '#241210', relevo=8, **O)
        T.forma(lambda d, p: (p.oval(300, 72, 70, 60), p.ret(230, 72, 140, 76)), '#140a08', relevo=0)
        v = T.mascara(lambda d, p: (p.oval(300, 72, 66, 56), p.ret(234, 72, 132, 72)))
        cores = ('#e89028', '#b83a42', '#ffd058', '#7a3a8a', '#e86428', '#3a64a0')
        for j in range(10):
            for i in range(7):
                x, y = 232 + i * 20 + (j % 2) * 10, 16 + j * 14
                cor = cores[RNG.integers(len(cores))]
                T.forma(T.mascara(lambda d, p: p.poli([(x, y - 8), (x + 10, y), (x, y + 8), (x - 10, y)])) * v, hexa(P.mix(cor, '#ffffff', .3)), hexa(P.cor(cor) * .55), relevo=3, luz=.4)
        T.brilho(300, 66, 80, '#fff0b0', .6)
        an = T.mascara(lambda d, p: (p.oval(300, 66, 42), p.oval(300, 66, 37, v=0)))
        T.forma(an, '#3a2414', '#0c0604', relevo=2)
        for i in range(8):
            a = i * np.pi / 4
            T.forma(lambda d, p: p.linha([(300, 66), (300 + np.cos(a) * 40, 66 + np.sin(a) * 40)], 3), '#1a0c06', relevo=0)
        T.forma(lambda d, p: p.oval(300, 66, 11), '#fff4c0', '#e89a20', relevo=5, **O)
        for x in (24, 170, 430, 576):
            coluna(T, x, 17, '#7a5242', '#1c0e0c')
        for x, y in VELAS:
            T.forma(lambda d, p: p.ret(x - 4, y, 8, 156 - y, 2), '#fff4d4', '#a89468', relevo=3.5, **O)
            T.brilho(x, y - 7, 36, '#ffb040', .45)
        tablado(T, '#6a3424', '#240e0a', acc)
    elif bk == 'nat':
        T.ceu(('#04140e', '#175038', '#06180e', '#040c08'))
        T.brilho(470, 34, 110, '#d8ffe0', .6)
        T.forma(lambda d, p: p.oval(470, 34, 22), '#f8fff0', '#b8e8c0', relevo=8, grao=.2, cel=7)
        for _ in range(60):
            T.brilho(RNG.uniform(0, 600), RNG.uniform(0, 80), RNG.uniform(1.2, 2.4), '#dcffe6', .8)
        for x in range(-10, 620, 34):
            h = RNG.uniform(60, 120)
            for j in range(4):
                y, w = 150 - h + j * h * .2, 9 + j * 8
                T.forma(lambda d, p: p.poli([(x - w, y + h * .3), (x, y), (x + w, y + h * .3)]), '#1e5a3c', '#0a2418', relevo=4, grao=.3, cel=7)
        T.neblina('#5ab88a', 150, 80, .3)
        T.forma(lambda d, p: p.poli([(-10, 150), (150, 143), (300, 150), (470, 142), (610, 148), (610, 190), (-10, 190)]), '#1c4a2c', '#06140c', relevo=8, grao=.3, cel=9)
        for x, s, w in ((30, 1, 20), (570, -1, 22), (150, 1, 10), (452, -1, 11)):
            T.forma(lambda d, p: p.poli([(x - w * 1.8, 158), (x - w * .6, 110), (x - w * .9, -10), (x + w * .7, -10), (x + w * .5, 100), (x + w * 2, 158)]), '#5a4428', '#140c06', relevo=10, grao=.35, cel=5, **O)
            for i in range(3):
                y = 20 + i * 30
                T.forma(lambda d, p: p.linha([(x, y + 20), (x + s * (26 + i * 6), y), (x + s * (40 + i * 8), y - 6)], 5), '#5a4428', '#140c06', relevo=2)
        for x0 in (40, 140, 470, 565):
            for _ in range(34):
                x, y = x0 + RNG.uniform(-60, 60), RNG.uniform(-14, 44)
                T.forma(lambda d, p: p.oval(x, y, RNG.uniform(9, 17), RNG.uniform(6, 11)), '#6ab45a', '#0e321a', relevo=5, grao=.25, cel=4)
        for _ in range(150):
            x, y = RNG.uniform(0, 600), RNG.uniform(146, 166)
            T.forma(lambda d, p: p.linha([(x, y), (x + RNG.uniform(-4, 4), y - RNG.uniform(6, 15))], 1.6), '#5ab868', relevo=0, alfa=.85)
        for x, y in ((92, 146), (108, 150), (500, 147), (205, 152)):
            T.brilho(x, y - 5, 16, '#b8ffd0', .7)
            T.forma(lambda d, p: p.ret(x - 1.6, y - 5, 3.2, 9), '#e0f0d0', relevo=1)
            T.forma(lambda d, p: p.oval(x, y - 6, 7, 4), '#b8ffd8', '#3a9a6a', relevo=3)
        tablado(T, '#2a5a36', '#0a2012', acc)
    elif bk == 'void':
        T.ceu(('#030108', '#1a0c3a', '#080414', '#030108'))
        T.nuvens('#6a32aa', 20, 140, .52, .7, 170)
        for _ in range(150):
            T.brilho(RNG.uniform(0, 600), RNG.uniform(0, 165), RNG.choice([1.2, 2, 3], p=[.6, .3, .1]), '#e4d4ff', RNG.uniform(.3, 1))
        T.brilho(300, 74, 130, '#7a38e0', .55)
        T.forma(lambda d, p: p.oval(300, 74, 50), '#000000', relevo=0, grao=0)
        for i in range(4):
            rx, ry = 78 + i * 46, 28 + i * 14
            an = T.mascara(lambda d, p: (p.oval(300, 74, rx, ry), p.oval(300, 74, rx - 2.6 + i * .4, ry - 2.6 + i * .4, v=0)))
            T.poe(an, P.cor('#d0a0ff'), .6 - i * .12)
        for i in range(16):
            x = RNG.uniform(0, 180) if i < 8 else RNG.uniform(420, 600)
            y, s = RNG.uniform(14, 128), RNG.uniform(7, 22)
            T.forma(lambda d, p: p.poli([(x - s, y), (x - s * .2, y - s * .9), (x + s, y - s * .2), (x + s * .3, y + s * 1.1)]), '#8a6ac0', '#1a0c36', relevo=4, luz=.4, grao=.2, cel=6, **O)
            if i % 3 == 0:
                T.brilho(x, y, s * 1.5, '#c58bff', .35)
        tablado(T, '#342058', '#0c0620', acc)
    else:
        T.ceu(('#1a1016', '#30202a', '#0c080a', '#08050a'))
        for i in range(12):
            x = i * 50
            c1, c2 = ('#8a1e34', '#2a0610') if i % 2 else ('#701628', '#22040c')
            T.forma(lambda d, p: p.ret(x, -6, 52, 160), c1, c2, relevo=22, luz=.22, sombra=.4, grao=.2, cel=5)
        for i in range(10):
            x = i * 66 + 10
            T.forma(lambda d, p: p.oval(x, -6, 40), '#5a1020', '#24040c', relevo=12)
            T.forma(lambda d, p: p.linha([(x - 38, 2), (x, 36), (x + 38, 2)], 3), '#f0c050', '#8a6018', relevo=1)
        T.brilho(300, 62, 200, '#ffe9b0', .4)
        for x in (40, 136, 464, 560):
            coluna(T, x, 15, '#f4ecdc', '#6a6050', 18)
        T.forma(lambda d, p: p.ret(298, -6, 4, 34), '#d8a83c', '#6a4a10', relevo=1.5)
        T.forma(lambda d, p: p.ret(194, 28, 212, 6, 3), '#ffd870', '#8a6018', relevo=2.5, **O)
        T.forma(lambda d, p: p.oval(300, 31, 10), '#fff0b0', '#b8861c', relevo=5, **O)
        for x in (200, 400):
            T.forma(lambda d, p: (p.linha([(x, 32), (x - 18, 66)], 1.4), p.linha([(x, 32), (x + 18, 66)], 1.4)), '#d8a83c', relevo=0)
            T.forma(lambda d, p: p.poli([(x - 24, 66), (x + 24, 66), (x + 14, 78), (x - 14, 78)]), '#ffd870', '#7a5414', relevo=4, **O)
        tablado(T, '#7a4c28', '#2a160a', acc)
    # parte de baixo: salão escuro com lajes na cor do chefe
    yy = np.linspace(0, T.h, T.H)[:, None, None]                       # escurece até o salão
    k = np.clip((yy - 134) / 44, 0, 1) * .95
    T.rgb = T.rgb * (1 - k) + P.cor('#04020a') * k
    T.forma(lambda d, p: p.ret(-4, 176, 608, 280), '#06040c', relevo=0, grao=.06)
    for j in range(2):
        for i in range(11):
            x = i * 60 - 30 * j
            T.forma(lambda d, p: p.ret(x + 2, 338 + j * 58, 56, 54, 5), hexa(P.mix('#0e0a16', acc, .14)), '#06040c', relevo=4, grao=.18, cel=8)
    T.forma(lambda d, p: p.ret(8, 333, 584, 2), acc, relevo=0, grao=0, alfa=.5)
    T.neblina('#000000', 340, 0, .5)
    T.salva(PASTA, 'palco_' + bk, 86)


if __name__ == '__main__':
    for bk in sys.argv[1:] or COR:
        RNG.bit_generator.state = np.random.default_rng(170 + list(COR).index(bk)).bit_generator.state
        palco(bk)
        print('palco', bk)
