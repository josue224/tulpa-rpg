"""Ritual Rhythm -> assets/rhythm/palco_<k>.webp (pintura própria)   python tools/rhythm/arte.py
Um santuário por Semana (800x450; o chão começa em 362). A música do jogo é a de js/60zzz."""
import os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'rhythm')
W, H, FY = 800, 450, 362
hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))
O = dict(borda=1.4, cborda='#0a0610')
U = RNG


def var(c, k=None):
    return hexa(P.cor(c) * (k or U.uniform(.84, 1.16)))


def arco(x, y, w, h):
    return lambda d, p: (p.poli([(x - w / 2, y + w * .6), (x - w * .36, y + w * .22), (x, y), (x + w * .36, y + w * .22), (x + w / 2, y + w * .6)]), p.ret(x - w / 2, y + w * .58, w, h - w * .58))


def anel(T, x, y, r, e, c1, c2=None, sy=1.0, alfa=1):
    m = T.mascara(lambda d, p: (p.oval(x, y, r, r * sy), p.oval(x, y, r - e, (r - e) * sy, v=0)))
    T.forma(m, c1, c2 or c1, relevo=min(3, e / 2), grao=.1, alfa=alfa)


def vela(T, x, h):
    T.brilho(x, FY - h - 6, 28, '#ffb03a', .8)
    T.forma(lambda d, p: p.ret(x - 3.5, FY - h, 7, h + 2, 2), '#fff4d8', '#8a6a3a', relevo=2.5, **O)
    T.forma(lambda d, p: p.poli([(x, FY - h - 12), (x + 3.4, FY - h - 5), (x, FY - h), (x - 3.4, FY - h - 5)]), '#fffbe0', '#ff8a1a', relevo=1)


def coluna(T, x, topo, larg, c1, c2, cap):
    T.forma(lambda d, p: p.ret(x - larg / 2, topo, larg, FY - topo + 4, 3), c1, c2, relevo=larg * .45, grao=.3, cel=6, **O)
    for dx in (-.18, .18):
        T.forma(lambda d, p: p.ret(x + dx * larg - 1, topo + 12, 2, FY - topo - 22), c2, relevo=0, alfa=.55)
    for y in (topo - 8, FY - 10):
        T.forma(lambda d, p: p.ret(x - larg * .7, y, larg * 1.4, 12, 2), cap, c2, relevo=4, grao=.2, **O)


def fe(T):
    T.ceu(('#1c0e04', '#5a3410', '#3a1e0a'))
    for j in range(12):
        for i in range(-1, 11):
            x, y = i * 84 + (j % 2) * 42, j * 31
            T.forma(lambda d, p: p.ret(x + 2, y + 2, 80, 27, 3), var('#8a6030'), var('#3c220c'), relevo=4, grao=.35, cel=7)
    T.rgb *= np.linspace(.5, .95, T.H)[:, None, None]
    cores = ['#d8453a', '#f0b040', '#6a48b0', '#ffe080', '#3a9078', '#e88430']
    for x in (26, 132, 668, 774):
        T.forma(arco(x, 34, 74, 330), '#c09048', '#4a2c0c', relevo=8, grao=.3, cel=5, **O)
        v = T.mascara(arco(x, 50, 52, 296))
        T.poe(v, P.cor('#140a04'))
        for k in range(9):
            for s in (-1, 1):
                T.forma(T.mascara(lambda d, p: p.poli([(x, 70 + k * 30), (x + s * 26, 86 + k * 30), (x, 102 + k * 30)])) * v, var(cores[(k + s) % 6], 1), var(cores[(k + s) % 6], .45), relevo=3, grao=.2, cel=4)
        T.brilho(x, 150, 60, '#ffd890', .35)
    cx, cy, R = 400, 224, 104
    T.brilho(cx, cy, 220, '#ffc860', .55)
    T.forma(lambda d, p: p.oval(cx, cy, R + 16), '#caa050', '#3a2408', relevo=8, grao=.25, **O)
    T.forma(lambda d, p: p.oval(cx, cy, R + 2), '#1b1004', relevo=0)
    for i in range(12):
        a0, a1 = i * np.pi / 6, (i + 1) * np.pi / 6
        pts = [(cx, cy)] + [(cx + np.cos(a) * R, cy + np.sin(a) * R) for a in np.linspace(a0 + .02, a1 - .02, 8)]
        T.forma(lambda d, p: p.poli(pts), var(cores[i % 6], 1.15), var(cores[i % 6], .55), relevo=7, grao=.3, cel=5)
        a = a0 + np.pi / 12
        T.forma(lambda d, p: p.oval(cx + np.cos(a) * R * .72, cy + np.sin(a) * R * .72, 13), var(cores[(i + 3) % 6], 1.3), var(cores[(i + 3) % 6], .7), relevo=5, borda=2.4, cborda='#2a1a08')
        T.forma(lambda d, p: p.linha([(cx, cy), (cx + np.cos(a0) * R, cy + np.sin(a0) * R)], 3.4), '#3a2608', relevo=1.4)
    anel(T, cx, cy, R * .45, 5, '#b8903c', '#4a3008')
    T.forma(lambda d, p: p.oval(cx, cy, 18), '#fff4c0', '#d89828', relevo=8, **O)
    for x, h in ((308, 38), (322, 56), (336, 26), (464, 26), (478, 56), (492, 38)):
        vela(T, x, h)
    return ('#6a4418', '#1c1006')


def nat(T):
    T.ceu(('#06180e', '#16442a', '#0a2014'))
    T.brilho(400, 150, 260, '#8affb0', .3)
    T.nuvens('#6ad898', 120, 360, .45, .3, 220)
    for x in range(20, 800, 58):
        if 300 < x < 500:
            continue
        w = U.uniform(9, 22)
        T.forma(lambda d, p: p.linha([(x, FY + 4), (x + U.uniform(-16, 16), 200), (x + U.uniform(-26, 26), 40)], w), '#3a3a24', '#0e140a', relevo=w * .4, grao=.35, cel=4, alfa=.85)
    for _ in range(420):
        x, y = U.uniform(0, W), abs(U.normal(0, 62))
        T.forma(lambda d, p: p.oval(x, y, U.uniform(12, 30), U.uniform(9, 22)), var('#2a7a44', U.uniform(.55, 1.2)), '#062010', relevo=7, grao=.35, cel=4)
    T.forma(lambda d, p: p.poli([(334, FY + 8), (372, 320), (378, 220), (370, 150), (392, 104), (410, 150), (424, 104), (434, 160), (420, 230), (428, 320), (468, FY + 8)]), '#6a5230', '#140c04', relevo=16, grao=.5, cel=5, **O)
    for i in range(9):
        x = 378 + i * 5.5
        T.forma(lambda d, p: p.linha([(x, 130 + U.uniform(0, 60)), (x + U.uniform(-9, 9), 250), (x + U.uniform(-12, 12), FY)], 1.4), '#a8ffc8' if i % 3 == 0 else '#241808', relevo=0, alfa=.7)
    for _ in range(170):
        a, r = U.uniform(0, 7), U.uniform(0, 95)
        x, y = 400 + np.cos(a) * r * 1.7, 84 + np.sin(a) * r * .65
        T.forma(lambda d, p: p.oval(x, y, U.uniform(9, 22), U.uniform(7, 16)), var('#4aa860', U.uniform(.6, 1.25)), '#0c3418', relevo=6, grao=.35, cel=3)
    T.brilho(400, 226, 74, '#a0ffb8', .6)
    anel(T, 400, 226, 40, 4, '#c8ffd8', '#3aa060', alfa=.85)
    anel(T, 400, 226, 24, 7, '#8affb0', alfa=.35)
    for s in (-1, 1):
        for i in range(4):
            T.forma(lambda d, p: p.linha([(400 + s * 30, FY - 30), (400 + s * (74 + i * 40), FY - 6 + i * 5), (400 + s * (134 + i * 62), FY + 18 + i * 16)], 10 - i * 1.6), '#5a4426', '#140c04', relevo=4, grao=.4, cel=3)
    for x in (306, 322, 486, 502, 40, 756, 96, 700):
        h = U.uniform(10, 26)
        T.brilho(x, FY - h, 22, '#7dffa8', .7)
        T.forma(lambda d, p: p.ret(x - 2.4, FY - h, 5, h + 2, 2), '#f0e4c0', '#8a7a50', relevo=2)
        T.forma(lambda d, p: p.poli([(x - 11, FY - h + 2), (x - 7, FY - h - 7), (x, FY - h - 10), (x + 7, FY - h - 7), (x + 11, FY - h + 2)]), '#c8ffd0', '#2a9a58', relevo=5, **O)
    return ('#1c3a20', '#06120a')


def ine(T):
    T.ceu(('#04020c', '#140c34', '#241a52'))
    T.nuvens('#6a48c8', 20, 340, .46, .6, 240)
    T.nuvens('#2a3a90', 60, 362, .5, .5, 150)
    for _ in range(240):
        T.brilho(U.uniform(0, W), U.uniform(0, 340), U.choice([1.3, 2, 3.4], p=[.65, .28, .07]), '#e4daff', U.uniform(.3, 1))
    cx, cy = 400, 220
    T.brilho(cx, cy, 200, '#9a78e0', .75)
    for i in range(4, 0, -1):
        anel(T, cx, cy, 82 + i * 30, 3.4 - i * .4, '#c8b4ff', '#5a48a0', sy=.3 + i * .05, alfa=.75 - i * .1)
    T.forma(lambda d, p: p.oval(cx, cy, 70), '#0a0614', '#000002', relevo=6, grao=0)
    anel(T, cx, cy, 74, 4, '#f0e8ff', '#8a68e0')
    for _ in range(40):
        x, y, s = U.uniform(0, W), U.uniform(50, 330), U.uniform(5, 18)
        if np.hypot(x - cx, y - cy) < 104:
            continue
        pts = [(x - s, y + s * .2), (x - s * .3, y - s * .8), (x + s * .8, y - s * .4), (x + s, y + s * .4), (x, y + s)]
        T.forma(lambda d, p: p.poli(pts), '#7a68b0', '#140c30', relevo=s * .35, grao=.35, cel=3, borda=1, cborda='#b8a0ff')
    for x in (60, 740, 150, 650):
        topo = 190 if x in (60, 740) else 260
        T.forma(lambda d, p: p.poli([(x - 22, FY + 4), (x - 14, topo + 24), (x, topo), (x + 14, topo + 24), (x + 22, FY + 4)]), '#5a4a90', '#0c0822', relevo=8, grao=.35, cel=4, **O)
        T.brilho(x, topo + 50, 30, '#c8a8ff', .7)
        T.forma(lambda d, p: p.poli([(x, topo + 36), (x + 6, topo + 50), (x, topo + 64), (x - 6, topo + 50)]), '#f8f0ff', '#a878f0', relevo=2)
    return ('#221850', '#080416')


def ilu(T):
    T.ceu(('#240a2c', '#5a1c5a', '#3a1040'))
    T.nuvens('#ff78c8', 30, 340, .48, .4, 200)
    for _ in range(90):
        T.brilho(U.uniform(0, W), U.uniform(20, 340), U.uniform(1.4, 4), '#ffc0f0', U.uniform(.25, .9))
    cx, cy = 400, 216
    T.brilho(cx, cy, 210, '#ff80d0', .55)
    T.forma(lambda d, p: p.oval(cx, cy, 92, 128), '#e0b060', '#5a3008', relevo=10, grao=.2, **O)
    T.forma(lambda d, p: p.oval(cx, cy, 77, 111), '#c868c0', '#1c0830', relevo=30, luz=.25, sombra=.5, grao=.12)
    m = T.mascara(lambda d, p: p.oval(cx, cy, 76, 110))
    pts = [(cx + np.cos(a) * a * 6.2, cy + np.sin(a) * a * 8.8) for a in np.linspace(0, 12.6, 160)]
    T.forma(T.mascara(lambda d, p: p.linha(pts, 5)) * m, '#ffd0f4', relevo=0, alfa=.5)
    T.forma(T.mascara(lambda d, p: p.poli([(cx - 70, cy - 40), (cx - 30, cy - 84), (cx - 62, cy + 34), (cx - 84, cy + 18)])) * m, '#ffffff', relevo=0, alfa=.3)
    for a in np.linspace(0, 2 * np.pi, 16, endpoint=False):
        T.forma(lambda d, p: p.oval(cx + np.cos(a) * 85, cy + np.sin(a) * 120, 6), '#fff0b0', '#b07818', relevo=3, **O)
    for s, x0 in ((1, 0), (-1, W)):
        for i in range(6):
            x = x0 + s * (i * 27 - 8)
            T.forma(lambda d, p: p.poli([(x, -5), (x + s * 40, -5), (x + s * (34 - i * 3), 180), (x + s * (48 - i * 5), FY + 6), (x + s * 2, FY + 6), (x + s * 14, 180)]), var('#a02468', 1 if i % 2 else .78), '#2a041c', relevo=10, grao=.2, cel=5)
        T.forma(lambda d, p: p.linha([(x0 + s * 20, 200), (x0 + s * 130, 232)], 9), '#f0c860', '#7a5010', relevo=4, **O)
    T.forma(lambda d, p: p.ret(-5, -5, W + 10, 28), '#7a1a52', '#3a0828', relevo=4)
    for i in range(16):
        x = i * 53 + 26
        T.forma(lambda d, p: p.oval(x, 22, 27, 25), var('#8a2060', 1), '#2a0620', relevo=12, grao=.15)
        T.forma(lambda d, p: p.oval(x, 47, 4), '#ffe8a0', '#a87818', relevo=2)
    return ('#5a1448', '#180414')


def ver(T):
    T.ceu(('#04141c', '#0e3a4c', '#081e2a'))
    T.nuvens('#6ac8e8', 0, 320, .5, .3, 220)
    cx = 400
    T.brilho(cx, 190, 220, '#90e8ff', .6)
    for a in np.linspace(-1.15, 1.15, 9):
        T.forma(lambda d, p: p.poli([(cx - 5, 60), (cx + 5, 60), (cx + np.sin(a) * 460 + 24, FY + 20), (cx + np.sin(a) * 460 - 24, FY + 20)]), '#c0f4ff', relevo=0, grao=0, alfa=.07)
    for x in (24, 128, 672, 776, 296, 504):
        coluna(T, x, 96 if abs(x - cx) > 150 else 36, 40, '#5aa8c0', '#0a2430', '#c8a850')
    T.forma(lambda d, p: p.linha([(cx, -5), (cx, 142)], 2.6), '#e8c860', relevo=1)
    T.forma(lambda d, p: p.poli([(cx - 38, 170), (cx, 138), (cx + 38, 170)]), '#f8d870', '#7a5c10', relevo=6, **O)
    corpo = [(cx - 30, 170), (cx + 30, 170), (cx + 38, 240), (cx, 266), (cx - 38, 240)]
    T.forma(lambda d, p: p.poli(corpo), '#e8fcff', '#3a90b0', relevo=16, luz=.5, grao=.08, borda=3, cborda='#c9a640')
    T.brilho(cx, 206, 60, '#ffffff', .8)
    T.forma(lambda d, p: p.poli([(cx, 184), (cx + 22, 206), (cx, 228), (cx - 22, 206)]), '#ffffff', '#78d8f0', relevo=6, borda=1.6, cborda='#1c5266')
    T.forma(lambda d, p: p.oval(cx, 206, 7), '#0e3a4c', relevo=3)
    for f in ([(cx - 90, 290), (cx + 90, 290)], [(cx, 264), (cx, FY)]):
        T.forma(lambda d, p: p.linha(f, 5), '#e8c860', '#7a5c10', relevo=2.4)
    for s in (-1, 1):
        x = cx + s * 88
        T.forma(lambda d, p: p.linha([(x, 290), (x, 308)], 2), '#c9a640', relevo=1)
        T.forma(lambda d, p: p.poli([(x - 24, 308), (x + 24, 308), (x + 12, 324), (x - 12, 324)]), '#f8d870', '#7a5c10', relevo=5, **O)
    for x in (70, 730, 200, 600):
        vela(T, x, U.uniform(20, 40))
    return ('#123c4c', '#041016')


def chao(T, cores):
    T.forma(lambda d, p: p.ret(-8, FY, W + 16, H - FY + 10), cores[0], cores[1], relevo=0, grao=.3, cel=8)
    ys = [FY, FY + 13, FY + 33, FY + 60, H + 4]
    for j in range(4):
        for i in range(-10, 10):
            a, b = i * 40 + (j % 2) * 20, (i + 1) * 40 + (j % 2) * 20
            esc = lambda y: 1 + (y - FY) / 60
            pts = [(400 + a * esc(ys[j]) + 1.5, ys[j] + 1.5), (400 + b * esc(ys[j]) - 1.5, ys[j] + 1.5), (400 + b * esc(ys[j + 1]) - 1.5, ys[j + 1] - 1), (400 + a * esc(ys[j + 1]) + 1.5, ys[j + 1] - 1)]
            T.forma(lambda d, p: p.poli(pts), var(cores[0], U.uniform(.8, 1.2)), hexa(P.mix(cores[0], cores[1], .7)), relevo=3, grao=.3, cel=5)
    T.neblina('#000000', FY, .05, .55)
    T.brilho(400, FY + 10, 200, hexa(np.clip(P.cor(cores[0]) * 2.6, 0, 1)), .3)


if __name__ == '__main__':
    for n, (k, f) in enumerate((('fe', fe), ('nat', nat), ('ine', ine), ('ilu', ilu), ('ver', ver))):
        U.bit_generator.state = np.random.default_rng(500 + n).bit_generator.state
        T = Tela(W, H, 2)
        chao(T, f(T))
        # o meio e a base um pouco mais escuros: as notas precisam saltar
        T.rgb *= np.linspace(.9, .72, T.H)[:, None, None]
        T.salva(PASTA, 'palco_' + k, 82)
        print(k)
