"""Rinha de Tulpas -> assets/rinha/*.webp (pintura própria)   python tools/rinha/arte.py
Seis arenas: fundo, arquitetura do meio (880x450, desliza com a luta) e piso."""
import os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'rinha')
W, H, FL, LM = 800, 450, 380, 880
hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))
O = dict(borda=1.4, cborda='#0c0610')
#        céu, pedra clara, pedra escura, destaque
C = {'fe': (('#1a0c14', '#6a2a22', '#d8803a', '#ffd890'), '#c09060', '#4a2614', '#ffd36b'),
     'nat': (('#03140e', '#0e3a2a', '#4a8a5a', '#d0f0a8'), '#6a8a5a', '#142a18', '#7dffa8'),
     'ine': (('#010005', '#0c0620', '#2a1450', '#5a2a80'), '#54427a', '#10081e', '#c58bff'),
     'ilu': (('#0a0418', '#2a1458', '#5a4aa8', '#a8d8f0'), '#8a7ac8', '#20124a', '#7fe3ff'),
     'ver': (('#02101a', '#0a3446', '#3a7088', '#f0c0c8'), '#7aa0b0', '#142e3a', '#ff8fb1'),
     'boss': (('#08040c', '#241034', '#6a2a48', '#e0a860'), '#8a6a90', '#1e1026', '#ffe9b0')}


def coluna(T, x, topo, w, a, b, base=FL + 20):
    T.forma(lambda d, p: p.ret(x - w, topo, 2 * w, base - topo), a, b, relevo=w * .7, luz=.25, sombra=.55, grao=.14, cel=14)
    for dx in (-w * .45, 0, w * .45):
        T.forma(lambda d, p: p.linha([(x + dx, topo + 16), (x + dx, base - 26)], 2.6), b, relevo=0, alfa=.55)
    for y, h, q in ((topo - 14, 12, 1.7), (topo - 2, 10, 1.35), (base - 30, 14, 1.35), (base - 18, 22, 1.7)):
        T.forma(lambda d, p: p.ret(x - w * q, y, 2 * w * q, h, 3), a, b, relevo=4, luz=.4, grao=.14)


def fundo(k):
    ceu, a, b, acc = C[k]
    T = Tela(W, H, 1)
    T.ceu(ceu)
    x, y, r = {'fe': (400, 250, 70), 'nat': (620, 110, 44), 'ine': (400, 170, 88), 'ilu': (180, 120, 36), 'ver': (400, 150, 96), 'boss': (400, 160, 62)}[k]
    T.brilho(x, y, r * 3.2, acc, .5)
    if k == 'ine':
        T.forma(lambda d, p: p.oval(x, y, r), '#000000', relevo=0, grao=0)
        for q, al in ((1.05, .9), (1.3, .45), (1.65, .2)):
            an = T.mascara(lambda d, p: (p.oval(x, y, r * q + 3), p.oval(x, y, r * q, v=0)))
            T.poe(an, P.cor('#d8a8ff'), al)
    else:
        T.forma(lambda d, p: p.oval(x, y, r), '#fffaf0', hexa(P.mix('#ffffff', acc, .65)), relevo=r * .3, grao=.14, cel=12)
    if k == 'ver':   # aro do observatório
        an = T.mascara(lambda d, p: (p.oval(x, y, r + 30), p.oval(x, y, r + 20, v=0)))
        T.forma(an, a, b, relevo=4)
        T.forma(lambda d, p: (p.oval(x, y, 44, 26),), '#ffffff', '#e0b8c8', relevo=5)
        T.forma(lambda d, p: p.oval(x, y, 18), '#ff6a9a', '#6a1440', relevo=7)
        T.forma(lambda d, p: p.oval(x, y, 7), '#14040c', relevo=0)
    if k in ('ine', 'ilu', 'boss', 'ver'):
        for _ in range(110):
            T.brilho(RNG.uniform(0, W), RNG.uniform(0, 260), RNG.choice([1.4, 2, 3], p=[.6, .3, .1]), '#ffffff', RNG.uniform(.3, .9))
    T.nuvens(hexa(P.cor(ceu[2]) * 1.25), 40, 330, .5, .45, 220, ceu[1])
    T.salva(PASTA, 'fundo_' + k, 84)


def meio(k):
    ceu, a, b, acc = C[k]
    T = Tela(LM, H, 2)
    ar = hexa(P.mix(a, ceu[2], .55))
    arb = hexa(P.mix(b, ceu[2], .45))
    m = LM / 2
    # plano de longe
    if k in ('fe', 'boss', 'ver'):
        for i in range(8):
            x = 40 + i * 114
            if abs(x - m) < 120:
                continue
            coluna(T, x, 170 + RNG.uniform(-20, 20), 11, ar, arb)
    elif k == 'nat':
        for i in range(16):
            x, r = i * 60 + RNG.uniform(-20, 20), RNG.uniform(44, 80)
            T.forma(lambda d, p: p.oval(x, 300 - r, r, r * 1.3), ar, arb, relevo=12, grao=.3, cel=8)
    else:
        for i in range(12):
            x, h, w = i * 80 + RNG.uniform(-25, 25), RNG.uniform(70, 190), RNG.uniform(10, 22)
            T.forma(lambda d, p: p.poli([(x - w, FL), (x - w * .4, FL - h), (x + w * .3, FL - h - 18), (x + w, FL)]), ar, arb, relevo=3, luz=.4)
    T.neblina(ceu[2], 220, .05, .35)
    # plano de perto, nas laterais
    for s, x in ((1, 78), (-1, LM - 78)):
        if k == 'fe':
            coluna(T, x, 120, 27, a, b)
            T.brilho(x + s * 66, 262, 60, '#ffb347', .8)
            T.forma(lambda d, p: p.poli([(x + s * 48, 292), (x + s * 84, 292), (x + s * 76, 310), (x + s * 56, 310)]), '#c89048', '#4a2c0c', relevo=4, **O)
            T.forma(lambda d, p: p.poli([(x + s * 52, 292), (x + s * 58, 262), (x + s * 65, 274), (x + s * 70, 246), (x + s * 80, 292)]), '#fff0a0', '#ff6a1a', relevo=2)
            T.forma(lambda d, p: p.ret(x + s * 62, 308, 8, 72), '#8a6030', '#2e1c08', relevo=3)
            T.forma(lambda d, p: p.poli([(x - 20, 132), (x + 20, 132), (x + 20, 238), (x, 222), (x - 20, 238)]), '#c83a30', '#5a1010', relevo=3, **O)
            T.forma(lambda d, p: p.poli([(x, 152), (x + 10, 172), (x, 192), (x - 10, 172)]), '#fff0b0', '#c8901c', relevo=3)
        elif k == 'nat':
            T.forma(lambda d, p: p.poli([(x - 46, FL + 20), (x - 20, 250), (x - 30, -10), (x + 24, -10), (x + 14, 240), (x + 52, FL + 20)]), '#5a4028', '#1c1008', relevo=14, grao=.3, cel=7, **O)
            for i in range(4):
                y, dx = 60 + i * 52, RNG.uniform(70, 120)
                T.forma(lambda d, p: p.linha([(x, y + 26), (x + s * dx * .6, y), (x + s * dx, y - 6)], 9), '#5a4028', '#1c1008', relevo=3)
            for _ in range(80):
                lx, ly = x + s * RNG.uniform(-50, 150), RNG.uniform(-10, 120)
                T.forma(lambda d, p: p.oval(lx, ly, RNG.uniform(12, 24), RNG.uniform(8, 15)), '#7ac860', '#12401c', relevo=6, grao=.2, cel=5)
            for _ in range(9):
                fx, fy = x + RNG.uniform(-60, 60), RNG.uniform(300, 370)
                T.brilho(fx, fy, 9, '#d8ff9a', .9)
        elif k in ('ine', 'ilu'):
            for i in range(4):
                xx, h, w = x + s * i * 30 - s * 30, 250 - i * 48 + RNG.uniform(-14, 14), 20 - i * 3
                if k == 'ine':
                    T.forma(lambda d, p: p.poli([(xx - w, FL + 16), (xx - w * .7, FL - h * .7), (xx, FL - h), (xx + w * .2, FL + 16)]), a, b, relevo=3, luz=.45, **O)
                    T.forma(lambda d, p: p.poli([(xx + w * .2, FL + 16), (xx, FL - h), (xx + w * .8, FL - h * .68), (xx + w, FL + 16)]), hexa(P.cor(a) * .7), b, relevo=2, **O)
                    T.brilho(xx, FL - h, 16, acc, .55)
                else:
                    T.forma(lambda d, p: (p.oval(xx, FL - h + w, w + 5), p.ret(xx - w - 5, FL - h + w, 2 * w + 10, h)), '#e0d0ff', '#4a2a8a', relevo=5, **O)
                    v = T.mascara(lambda d, p: (p.oval(xx, FL - h + w, w - 1), p.ret(xx - w + 1, FL - h + w, 2 * w - 2, h - w - 14)))
                    T.forma(v, '#d8f8ff', '#2a2a7a', relevo=3, sombra=.6, grao=0)
                    T.forma(T.mascara(lambda d, p: p.poli([(xx - w, FL - h * .4), (xx + w * .3, FL - h), (xx + w, FL - h), (xx - w * .3, FL - h * .4)])) * v, '#ffffff', relevo=0, grao=0, alfa=.35)
        elif k == 'ver':
            coluna(T, x, 150, 22, a, b)
            T.brilho(x, 120, 50, acc, .7)
            T.forma(lambda d, p: p.poli([(x, 94), (x + 17, 118), (x, 142), (x - 17, 118)]), '#ffffff', acc, relevo=4, luz=.6, **O)
            for i in range(3):
                y = 200 + i * 44
                T.forma(lambda d, p: p.ret(x - 30, y, 60, 5, 2), '#e8c878', '#6a4a14', relevo=2)
        else:
            coluna(T, x, 110, 26, a, b)
            T.forma(lambda d, p: p.poli([(x - 22, 124), (x + 22, 124), (x + 22, 260), (x, 240), (x - 22, 260)]), '#9a1a4a', '#3a0620', relevo=3, **O)
            T.forma(lambda d, p: p.poli([(x - 12, 180), (x - 14, 160), (x - 6, 170), (x, 154), (x + 6, 170), (x + 14, 160), (x + 12, 180)]), '#fff0b0', '#c8901c', relevo=3)
            T.brilho(x + s * 60, 230, 44, '#b048ff', .8)
            T.forma(lambda d, p: p.poli([(x + s * 60, 200), (x + s * 72, 232), (x + s * 60, 262), (x + s * 48, 232)]), '#f0d0ff', '#6a1aa0', relevo=4, **O)
    if k == 'boss':   # o trono ao centro
        T.brilho(m, 240, 150, acc, .35)
        T.forma(lambda d, p: (p.poli([(m - 60, FL), (m - 66, 210), (m - 40, 176), (m - 30, 220), (m, 150), (m + 30, 220), (m + 40, 176), (m + 66, 210), (m + 60, FL)]),), '#a8804a', '#2a1420', relevo=8, grao=.2, **O)
        T.forma(lambda d, p: p.ret(m - 34, 236, 68, 130, 14), '#8a1a3a', '#30061a', relevo=10)
        for dx, q in ((-90, 20), (90, 20), (-120, 44), (120, 44)):
            T.forma(lambda d, p: p.ret(m + dx - 16, FL - q, 32, q + 12, 3), a, b, relevo=4)
    T.salva(PASTA, 'meio_' + k, 82)


def piso(k):
    ceu, a, b, acc = C[k]
    T = Tela(840, 76, 2)
    T.forma(lambda d, p: p.ret(-8, 6, 856, 80), a, b, relevo=0, grao=.2, cel=12)
    ys = [8, 20, 36, 56, 80]
    for j in range(4):
        y0, y1 = ys[j], ys[j + 1]
        for i in range(-12, 13):
            cx0, cx1 = 420 + (i + j % 2 * .5) * (56 + j * 14), 420 + (i + 1 + j % 2 * .5) * (56 + j * 14)
            if cx1 < -10 or cx0 > 850:
                continue
            T.forma(lambda d, p: p.ret(cx0 + 1.2, y0 + 1, cx1 - cx0 - 2.4, y1 - y0 - 2, 3), a, b, relevo=3.5, luz=.24, sombra=.4, grao=.24, cel=6)
    T.neblina('#000000', 20, 0, .45)
    an = T.mascara(lambda d, p: (p.oval(420, 40, 170, 25), p.oval(420, 40, 163, 21, v=0)))
    T.poe(an, P.cor(acc), .55)
    T.forma(lambda d, p: p.ret(-8, 1, 856, 8), hexa(P.mix(a, '#ffffff', .35)), hexa(P.mix(a, b, .5)), relevo=2, luz=.5, grao=.12)
    T.forma(lambda d, p: p.ret(-8, 8, 856, 2.4), acc, relevo=0, grao=0)
    T.salva(PASTA, 'piso_' + k, 86)


if __name__ == '__main__':
    for n, k in enumerate(sys.argv[1:] or C):
        RNG.bit_generator.state = np.random.default_rng(120 + list(C).index(k)).bit_generator.state
        fundo(k)
        meio(k)
        piso(k)
        print('arena', k)
