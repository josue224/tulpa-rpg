"""DOOM: Colapso Mental -> assets/doom/*.webp (pintura própria)   python tools/doom/arte.py
Paredes p<tema>_<tipo> (1..3), portas porta4/porta5 (256x256) e chão/teto c<tema>_<0|1> (128x128)."""
import os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'doom')
S = 128
hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))
O = dict(borda=1, cborda='#0c0610')


def var(c, k=None):
    return hexa(P.cor(c) * (k or RNG.uniform(.82, 1.18)))


def blocos(T, cor, junta, lin, col, relevo=3.4):
    T.ceu((junta, junta))
    h, w = S / lin, S / col
    for j in range(lin):
        for i in range(-1, col + 1):
            x, y, k = i * w + (j % 2) * w / 2, j * h, RNG.uniform(.82, 1.16)
            if x > S or x + w < 0:
                continue
            T.forma(lambda d, p: p.ret(x + 1.2, y + 1.2, w - 2.4, h - 2.4, 3), var(cor, k * 1.08), var(cor, k * .78), relevo=relevo, luz=.28, sombra=.5, grao=.28, cel=5)
    for _ in range(90):
        x, y, r = RNG.uniform(0, S), RNG.uniform(0, S), RNG.uniform(.5, 1.6)
        T.forma(lambda d, p: p.oval(x, y, r), junta if RNG.random() < .6 else var(cor, 1.35), relevo=0, grao=0, alfa=.45)


def fenda(T, x, y, n, c='#0a0008'):
    pts = [(x, y)]
    for _ in range(n):
        x, y = x + RNG.uniform(-8, 8), y + RNG.uniform(4, 12)
        pts.append((x, y))
    T.forma(lambda d, p: p.linha(pts, 1.5), c, relevo=0, grao=0, alfa=.85)


def barras(T, c):
    for y, h in ((-2, 9), (S - 10, 12)):
        T.forma(lambda d, p: p.ret(-4, y, S + 8, h), var(c, 1.3), var(c, .6), relevo=2.5, grao=.18, cel=6)


def parede(th, tipo):
    T = Tela(S, S, 2)
    if th == 0:
        if tipo == 1:
            blocos(T, '#6e5a78', '#1c1220', 4, 2)
            fenda(T, 30, 6, 8)
            T.brilho(88, 52, 26, '#ff4a70', .45)
            T.forma(lambda d, p: p.poli([(68, 52), (78, 43), (88, 40), (98, 43), (108, 52), (98, 61), (88, 64), (78, 61)]), '#f0d0d8', '#8a4a5a', relevo=3, **O)
            T.forma(lambda d, p: p.oval(88, 52, 7), '#ff5a7a', '#6a0a24', relevo=2.5)
            T.forma(lambda d, p: p.oval(88, 52, 2, 6), '#10000a', relevo=0)
        elif tipo == 2:
            T.ceu(('#63348a', '#43205f'))
            for i in range(8):
                T.forma(lambda d, p: p.ret(i * 16, -4, 7, S + 8), '#7a46a8', '#4c2a6e', relevo=1.6, grao=.2, cel=5)
            for j in range(4):
                for i in range(4):
                    x, y = 16 + i * 32 + (j % 2) * 16, 16 + j * 30
                    T.forma(lambda d, p: p.poli([(x, y - 7), (x + 5, y), (x, y + 7), (x - 5, y)]), '#d8a8ff', '#7a4aa8', relevo=1.5, alfa=.7)
            for x, y in ((18, 14), (76, 58), (92, 8)):
                pts = [(x, y), (x + 26, y + 6), (x + 17, y + 36), (x + 4, y + 24)]
                T.forma(lambda d, p: p.poli(pts), '#4a3438', '#1a1014', relevo=2.5, grao=.3, cel=4, **O)
                T.forma(lambda d, p: p.poli([(x, y), (x + 26, y + 6), (x + 15, y + 12)]), '#d8c0b0', '#8a7068', relevo=1.5)
            T.forma(lambda d, p: p.ret(-4, 112, S + 8, 20), '#4a2a1c', '#180c08', relevo=3, grao=.25, cel=6)
        else:
            blocos(T, '#a8463e', '#2a1010', 6, 3)
            fenda(T, 98, 24, 6)
            T.brilho(35, 44, 40, '#ffa028', .6)
            T.forma(lambda d, p: (p.oval(35, 44, 14), p.ret(21, 44, 28, 22)), '#2a1210', '#0a0404', relevo=2, **O)
            T.forma(lambda d, p: p.ret(32, 48, 6, 14, 1.5), '#fff0cc', '#a89468', relevo=2)
            T.forma(lambda d, p: p.poli([(35, 36), (39, 44), (35, 49), (31, 44)]), '#fff8c0', '#ff8a1a', relevo=1.5)
    elif th == 1:
        if tipo == 1:
            blocos(T, '#bc9c64', '#3a2a12', 3, 2, 4)
            T.brilho(64, 64, 36, '#ffd868', .5)
            for i in range(12):
                a = i * np.pi / 6
                T.forma(lambda d, p: p.poli([(64 + np.cos(a - .12) * 20, 64 + np.sin(a - .12) * 20), (64 + np.cos(a) * 34, 64 + np.sin(a) * 34), (64 + np.cos(a + .12) * 20, 64 + np.sin(a + .12) * 20)]), '#ffe8a0', '#a87a1c', relevo=1.5, **O)
            T.forma(lambda d, p: p.oval(64, 64, 17), '#fff4c0', '#c89028', relevo=7, **O)
        elif tipo == 2:
            blocos(T, '#8e724a', '#2a1c0a', 4, 2)
            T.forma(lambda d, p: (p.oval(64, 48, 36, 36), p.ret(28, 48, 72, 68)), '#b89a68', '#4a3414', relevo=4, **O)
            v = T.mascara(lambda d, p: (p.oval(64, 49, 29, 31), p.ret(35, 49, 58, 60)))
            T.forma(v, '#1c1408', relevo=0)
            cs = ('#ffd36b', '#ff8a3a', '#e0455a', '#5ab0ff', '#ffe9a0', '#c870ff')
            for j in range(8):
                for i in range(5):
                    x, y = 37 + i * 14 + (j % 2) * 7, 20 + j * 13
                    c = cs[RNG.integers(6)]
                    T.forma(T.mascara(lambda d, p: p.poli([(x, y - 7), (x + 7, y), (x, y + 7), (x - 7, y)])) * v, var(c, 1.25), var(c, .6), relevo=2, luz=.45)
            T.brilho(64, 48, 40, '#fff0b0', .45)
            T.forma(lambda d, p: p.oval(64, 48, 12), '#fffbe0', '#ffb830', relevo=5, **O)
            T.forma(lambda d, p: (p.linha([(64, 60), (64, 110)], 3), p.linha([(35, 80), (93, 80)], 3)), '#1c1408', relevo=0)
            barras(T, '#a8842c')
        else:
            blocos(T, '#94704a', '#241606', 6, 3)
            for x in (26, 102):
                T.brilho(x, 36, 30, '#ffb840', .55)
                T.forma(lambda d, p: (p.oval(x, 39, 15), p.ret(x - 15, 39, 30, 30)), '#3a2408', '#140c02', relevo=2.5, **O)
                T.forma(lambda d, p: p.ret(x - 3.5, 48, 7, 20, 1.5), '#fff4d4', '#b09a70', relevo=2.5)
                T.forma(lambda d, p: p.poli([(x, 32), (x + 5, 43), (x, 48), (x - 5, 43)]), '#fff8c0', '#ff9a1a', relevo=1.5)
            T.forma(lambda d, p: p.poli([(54, 16), (74, 16), (74, 118), (64, 104), (54, 118)]), '#c83a34', '#5a1010', relevo=3.5, **O)
            T.forma(lambda d, p: (p.ret(62, 36, 4.5, 34), p.ret(54, 46, 20, 4.5)), '#ffe490', '#b8861c', relevo=1.5)
            barras(T, '#a8842c')
    elif th == 2:
        if tipo == 1:
            blocos(T, '#587a66', '#0e2016', 4, 2)
            for _ in range(130):
                x, y = RNG.uniform(0, S), RNG.random() ** 2 * 62
                T.forma(lambda d, p: p.oval(x, y, RNG.uniform(1.6, 5), RNG.uniform(1.4, 4)), var('#8ac860'), var('#1e5428'), relevo=1.6, grao=.25, cel=3)
            fenda(T, 70, 50, 6, '#041008')
        elif tipo == 2:
            blocos(T, '#3c6e54', '#0a1a12', 3, 2)
            for i in range(6):
                x, y, ln = 8 + i * 22 + RNG.uniform(0, 8), -4, RNG.uniform(50, 126)
                pts = [(x, y)]
                while y < ln:
                    x, y = x + RNG.uniform(-7, 7), y + 9
                    pts.append((x, y))
                T.forma(lambda d, p: p.linha(pts, 3.4), '#3a8a44', '#123a1c', relevo=1.6, **O)
                for px, py in pts[1::2]:
                    T.forma(lambda d, p: p.oval(px + RNG.uniform(-5, 5), py, 5, 3), '#8ad868', '#1c5a2a', relevo=1.6)
            for _ in range(7):
                x, y = RNG.uniform(10, 118), RNG.uniform(14, 110)
                T.brilho(x, y, 13, '#dcffa0', .85)
                T.forma(lambda d, p: p.oval(x, y, 2.4), '#f8ffd0', relevo=0)
        else:
            T.ceu(('#30220e', '#1e1408'))
            for i in range(11):
                x = i * 12 + RNG.uniform(0, 6)
                pts = [(x + RNG.uniform(-4, 4), y) for y in range(-8, S + 16, 16)]
                T.forma(lambda d, p: p.linha(pts, RNG.uniform(7, 12)), var('#6a4e28'), var('#2c1e0c'), relevo=4, luz=.3, sombra=.55, grao=.35, cel=4)
            T.forma(lambda d, p: p.oval(70, 58, 18, 26), '#5a4220', '#1c1206', relevo=6, grao=.3, cel=3, **O)
            T.forma(lambda d, p: p.oval(70, 58, 10, 16), '#0a0502', relevo=0)
            for x in (66, 76):
                T.brilho(x, 53, 7, '#b8ff6a', .9)
                T.forma(lambda d, p: p.oval(x, 53, 2.2), '#e8ffb0', relevo=0)
    else:
        if tipo == 1:
            T.ceu(('#140a2c', '#140a2c'))
            for j in range(2):
                for i in range(2):
                    x, y = i * 64 + 2, j * 64 + 2
                    T.forma(lambda d, p: p.ret(x, y, 60, 60, 4), '#543a92', '#221446', relevo=6, luz=.3, sombra=.5, grao=.3, cel=8)
                    cx, cy, k = x + 30, y + 30, RNG.integers(6)
                    T.brilho(cx, cy, 24, '#c58bff', .45)
                    an = T.mascara(lambda d, p: (p.oval(cx, cy, 16), p.oval(cx, cy, 13.6, v=0)))
                    T.poe(an, P.cor('#d8b0ff'), .9)
                    pts = [(cx + np.cos((k + s * 2) * np.pi / 3) * 14, cy + np.sin((k + s * 2) * np.pi / 3) * 14) for s in range(5)]
                    T.forma(lambda d, p: p.linha(pts, 1.6), '#e8d0ff', relevo=0, grao=0)
        elif tipo == 2:
            T.ceu(('#34125a', '#1c0834'))
            for i in range(16):
                x, y, w, h = RNG.uniform(0, S), RNG.uniform(30, 145), RNG.uniform(8, 20), RNG.uniform(34, 92)
                c = hexa(P.mix('#6a2ab0', '#e878ff', RNG.random()))
                T.forma(lambda d, p: p.poli([(x - w, y), (x - w * .5, y - h * .72), (x, y - h), (x + w * .1, y)]), var(c, 1.25), var(c, .6), relevo=2, luz=.5, **O)
                T.forma(lambda d, p: p.poli([(x + w * .1, y), (x, y - h), (x + w * .6, y - h * .66), (x + w, y)]), var(c, .7), var(c, .35), relevo=2)
                T.brilho(x, y - h, 9, '#f0c8ff', .5)
        else:
            T.ceu(('#52205e', '#30103c'))
            for _ in range(26):
                x, y = RNG.uniform(0, S), RNG.uniform(0, S)
                T.forma(lambda d, p: p.oval(x, y, RNG.uniform(10, 24), RNG.uniform(8, 18)), var('#8a3c8c'), var('#30104a'), relevo=8, luz=.3, sombra=.5, grao=.2, cel=6)
            for _ in range(6):
                x, y = RNG.uniform(0, S), -4
                pts = [(x, y)]
                while y < S:
                    x, y = x + RNG.uniform(-12, 12), y + 12
                    pts.append((x, y))
                T.forma(lambda d, p: p.linha(pts, 3.2), '#f070d8', '#8a1a80', relevo=1.5, **O)
            for x, y, s in ((38, 42, 13), (92, 88, 9)):
                T.forma(lambda d, p: p.oval(x, y, s * 1.25, s * .9), '#fff0fa', '#b880a8', relevo=4, **O)
                T.forma(lambda d, p: p.oval(x, y, s * .55), '#e0309a', '#4a0430', relevo=3)
                T.forma(lambda d, p: p.oval(x, y, s * .14, s * .5), '#10000a', relevo=0)
    T.salva(PASTA, 'p%d_%d' % (th, tipo), 86)


def porta(tipo):
    c, dk = ('#e8b830', '#3a2606') if tipo == 4 else ('#4a9af0', '#06203a')
    T = Tela(S, S, 2)
    T.ceu((dk, dk))
    for i in range(6):
        x = 8 + i * 19
        T.forma(lambda d, p: p.ret(x, 8, 17, S - 10, 3), var(c, .85), var(c, .45), relevo=4, grao=.25, cel=4)
    for y in (24, 98):
        T.forma(lambda d, p: p.ret(3, y, S - 6, 12, 3), '#6a6270', '#1c1822', relevo=3.5, **O)
        for i in range(7):
            T.forma(lambda d, p: p.oval(12 + i * 17, y + 6, 2.8), '#e8e0f0', '#5a5268', relevo=1.4)
    for x in (-3, S - 5):
        T.forma(lambda d, p: p.ret(x, -3, 8, S + 6), var(c, 1.25), var(c, .6), relevo=3)
    T.forma(lambda d, p: p.ret(-3, -3, S + 6, 10), var(c, 1.35), var(c, .7), relevo=3)
    T.brilho(64, 63, 38, c, .6)
    T.forma(lambda d, p: p.oval(64, 63, 22), '#3a323e', '#0c0810', relevo=3, **O)
    T.forma(lambda d, p: p.oval(64, 63, 18), var(c, 1.3), var(c, .7), relevo=8)
    T.forma(lambda d, p: (p.oval(64, 58, 8), p.ret(54, 60, 20, 15, 3)), '#2a1a10', relevo=1.5)
    T.forma(lambda d, p: p.oval(64, 59, 4.4), var(c, 1.1), relevo=1)
    T.forma(lambda d, p: p.ret(62.4, 63, 3.2, 8, 1), var(c, 1.1), relevo=0)
    T.salva(PASTA, 'porta%d' % tipo, 88)


def chao(th, k):
    T = Tela(64, 64, 4)
    base = [('#5a3a34', '#3a1c28'), ('#8a744a', '#5a4018'), ('#2a5a34', '#0c2414'), ('#3a2260', '#180a34')][th][k]
    T.ceu((base, base))
    if th == 0 and k == 0:
        for j in range(4):
            x = -RNG.uniform(0, 30)
            while x < 64:
                w = RNG.uniform(24, 46)
                T.forma(lambda d, p: p.ret(x + .6, j * 16 + .6, w - 1.2, 14.8, 1), var(base), var(base, .75), relevo=1.2, grao=.3, cel=3)
                x += w
    elif th == 1 and k == 0:
        for j in range(2):
            for i in range(2):
                c = '#a48a58' if (i + j) % 2 else '#5e482a'
                T.forma(lambda d, p: p.ret(i * 32 + .7, j * 32 + .7, 30.6, 30.6, 2), var(c), var(c, .8), relevo=2.2, grao=.3, cel=8)
    elif th == 2:
        for _ in range(60):
            x, y = RNG.uniform(0, 64), RNG.uniform(0, 64)
            T.forma(lambda d, p: p.oval(x, y, RNG.uniform(3, 8), RNG.uniform(2, 5)), var('#4a9a50' if k == 0 else '#1e4a28'), var('#123a1c' if k == 0 else '#06140a'), relevo=1.6, grao=.2, cel=3)
        for _ in range(5 if k == 0 else 7):
            x, y = RNG.uniform(6, 58), RNG.uniform(6, 58)
            T.brilho(x, y, 5, '#c8ff9a', .6)
    else:
        for j in range(2):
            for i in range(2):
                T.forma(lambda d, p: p.ret(i * 32 + 1, j * 32 + 1, 30, 30, 3), var(base, 1.15), var(base, .75), relevo=2.6, grao=.35, cel=8)
        if k == 0 and th == 3:
            an = T.mascara(lambda d, p: (p.oval(32, 32, 14), p.oval(32, 32, 12.4, v=0)))
            T.brilho(32, 32, 20, '#b080ff', .4)
            T.poe(an, P.cor('#c8a0ff'), .8)
        if th == 1:
            an = T.mascara(lambda d, p: (p.oval(32, 32, 22), p.oval(32, 32, 18, v=0)))
            T.forma(an, '#e0b848', '#7a5418', relevo=1.6)
        if th == 3 and k == 1:
            for _ in range(9):
                T.brilho(RNG.uniform(0, 64), RNG.uniform(0, 64), RNG.uniform(3, 12), '#8a50e0', .55)
        if th == 0:
            T.forma(lambda d, p: p.ret(-4, 0, 72, 9), '#6a3448', '#2a1018', relevo=2, grao=.25, cel=4)
    T.salva(PASTA, 'c%d_%d' % (th, k), 90)


if __name__ == '__main__':
    for th in range(4):
        RNG.bit_generator.state = np.random.default_rng(250 + th).bit_generator.state
        for tipo in (1, 2, 3):
            parede(th, tipo)
        chao(th, 0)
        chao(th, 1)
        print('tema', th)
    porta(4)
    porta(5)
