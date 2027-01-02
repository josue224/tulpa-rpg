"""Corredor do Vazio -> assets/corredor/*.webp   (pintura própria)   python tools/corredor/arte.py
Cinco biomas: céu (dia/noite), três camadas que repetem na horizontal, chão, totem, cristal e voador."""
import os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'corredor')
W, H, GY = 800, 320, 262
# céu dia, céu noite, longe, meio, perto (dia, noite), chão (topo, fundo), beirada, detalhe
B = [
    (('#5a6fb8', '#e8835a', '#ffd9a0'), ('#0b0a24', '#2b1846', '#8a3f58'), ('#b0748a', '#2c1c48'), ('#85485c', '#1e1234'), ('#54293c', '#130a20'), ('#8a5a44', '#2c1618'), '#ffcf6a', '#ffb347'),
    (('#3f8fb0', '#93d4b8', '#e6f4cc'), ('#02090e', '#0a2a2a', '#26604a'), ('#6aa890', '#123a34'), ('#357a54', '#0b281c'), ('#1c4a30', '#05160e'), ('#6a4c36', '#1c120c'), '#8be070', '#d8ff9a'),
    (('#585098', '#a292c8', '#e0d6ec'), ('#02010a', '#140a2c', '#42286c'), ('#8a7cb4', '#241a48'), ('#5a4a8c', '#170f32'), ('#30265a', '#0a0718'), ('#4a3a74', '#0e0a1e'), '#c4b2ff', '#b48cff'),
    (('#8a58c0', '#e89ad8', '#ffe2e8'), ('#12051e', '#451252', '#a23e84'), ('#c484cc', '#461c5c'), ('#934ea4', '#2e0f42'), ('#5a2462', '#18071f'), ('#7a4288', '#1e0a28'), '#ffb0e6', '#ff6ac8'),
    (('#2f7fae', '#8ccadc', '#ecfafa'), ('#010c14', '#0a2a40', '#226478'), ('#7cb4c8', '#12384e'), ('#3f8098', '#0a2636'), ('#1f4e64', '#04141e'), ('#86a8b4', '#203844'), '#ffe9a8', '#7ff0ff'),
]
MEDE = dict(grao=.07, cel=18)


def torre(T, x, base, h, w, c1, c2, telhado, jan):
    """casa/pagode com telhados curvos e janelas acesas"""
    T.forma(lambda d, p: p.ret(x - w / 2, base - h, w, h + 40), c1, c2, relevo=4, **MEDE)
    n = max(1, int(h // 34))
    for i in range(n):
        y = base - h + i * 34
        lw = w * (.95 - .06 * (n - 1 - i))
        T.forma(lambda d, p: p.poli([(x - lw, y + 9), (x - lw * .62, y + 4), (x - lw * .2, y - 11), (x + lw * .2, y - 11), (x + lw * .62, y + 4), (x + lw, y + 9), (x, y + 5)]), telhado, c2, relevo=3, **MEDE)
        for dx in (-w * .24, w * .1):
            if RNG.random() < .6:
                T.forma(lambda d, p: p.ret(x + dx, y + 13, w * .14, 9, 2), jan, jan, relevo=0, grao=0)
                T.brilho(x + dx + w * .07, y + 17, 13, jan, .38)
    T.forma(lambda d, p: p.linha([(x, base - h - 11), (x, base - h - 24)], 3), telhado, relevo=1)


def arvore(T, x, base, h, c1, c2, folha):
    T.forma(lambda d, p: p.poli([(x - h * .07, base + 30), (x - h * .025, base - h * .6), (x + h * .025, base - h * .6), (x + h * .08, base + 30)]), c2, c2, relevo=3)
    blobs = [(x + RNG.uniform(-.3, .3) * h, base - h * .68 + RNG.uniform(-.24, .2) * h, RNG.uniform(.11, .21) * h) for _ in range(11)]
    for bx, by, r in sorted(blobs, key=lambda b: -b[1]):
        T.forma(lambda d, p: [p.oval(bx, by, r, r * .82)] + [p.oval(bx + RNG.uniform(-1, 1) * r, by + RNG.uniform(-.8, .8) * r, r * .28) for _ in range(9)], folha, c1, relevo=7, luz=.28, sombra=.4, grao=.18, cel=8)


def cristal(T, x, base, h, w, c1, c2):
    T.forma(lambda d, p: p.poli([(x - w, base + 20), (x - w * .62, base - h * .72), (x, base - h), (x + w * .1, base + 20)]), c1, c2, relevo=2, luz=.5, **MEDE)
    T.forma(lambda d, p: p.poli([(x + w * .1, base + 20), (x, base - h), (x + w * .72, base - h * .66), (x + w, base + 20)]), c2, c2, relevo=2, **MEDE)


def ilha(T, x, y, r, c1, c2, grama):
    pts = [(x - r, y)] + [(x - r + r * .25 * i + RNG.uniform(-4, 4), y + np.sin(np.pi * i / 8) * r * RNG.uniform(.55, .95)) for i in range(1, 8)] + [(x + r, y)]
    T.forma(lambda d, p: p.poli(pts), c1, c2, relevo=6, grao=.2, cel=10)
    T.forma(lambda d, p: p.oval(x, y, r, r * .16), grama, c1, relevo=3, grao=.12)


def colina(T, base, amp, c1, c2, k=(2, 3, 5), relevo=10):
    xs = np.arange(-4, W + 8, 4)
    f = RNG.uniform(0, 6, 3)
    ys = base - amp * sum(np.sin(2 * np.pi * n * xs / W + p) / (i + 1.4) for i, (n, p) in enumerate(zip(k, f)))
    T.forma(lambda d, p: p.poli(list(zip(xs, ys)) + [(W + 8, H + 20), (-4, H + 20)]), c1, c2, relevo=relevo, luz=.22, grao=.1, cel=30)
    return lambda x: float(np.interp(x % W, xs, ys))


def camada(bio, nivel, noite):
    b = B[bio]
    n = int(noite)
    T = Tela(W, H, 2, ciclo=True)
    c = P.cor(b[2 + nivel][n])
    hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))
    c1, c2, cf = hexa(c * 1.14), hexa(c * .72), hexa(c * 1.32 + .02)
    jan = b[7] if (noite or nivel == 2) else hexa(P.mix(b[7], c, .45))
    base = [214, 238, 262][nivel]
    if bio == 0:      # cidade ao entardecer
        colina(T, base + 6, 20 - nivel * 5, c1, c2)
        qt, hs, ws = [(9, (40, 110), (30, 54)), (6, (60, 135), (36, 58)), (4, (44, 82), (34, 46))][nivel]
        for i in range(qt):
            torre(T, (i + RNG.uniform(.2, .8)) * W / qt, base, RNG.uniform(*hs), RNG.uniform(*ws), c1, c2, hexa(c * .82), jan)
        if nivel == 2:
            for i in range(6):
                x = (i + .5) * W / 6 + RNG.uniform(-30, 30)
                T.forma(lambda d, p: p.linha([(x, base + 20), (x, base - 40)], 4), c2, relevo=2)
                T.brilho(x, base - 44, 26, b[7], .55)
                T.forma(lambda d, p: p.oval(x, base - 44, 7, 9), '#fff2b8', b[7], relevo=3)
    elif bio == 1:    # floresta
        colina(T, base, 22, c1, c2)
        qt, hs = [(16, (60, 110)), (9, (100, 170)), (6, (60, 110))][nivel]
        for i in range(qt):
            arvore(T, (i + RNG.uniform(.15, .85)) * W / qt, base + 8, RNG.uniform(*hs), c1, c2, cf)
        if nivel == 2:
            colina(T, base + 16, 8, c1, c2, k=(5, 9, 13), relevo=7)
            for _ in range(26):
                x, y = RNG.uniform(0, W), RNG.uniform(190, 250)
                T.brilho(x, y, RNG.uniform(5, 10), b[7], .9 if noite else .45)
    elif bio == 2:    # vazio: rochas flutuando e anéis
        if nivel == 0:
            for i in range(3):
                x, y, r = (i + .5) * W / 3 + RNG.uniform(-40, 40), RNG.uniform(70, 150), RNG.uniform(30, 60)
                an = T.mascara(lambda d, p: (p.oval(x, y, r, r), p.oval(x, y, r - 6, r - 6, 0)))
                T.forma(an, cf, c2, relevo=2, luz=.5)
                T.brilho(x, y, r * 1.5, b[7], .22 if noite else .1)
        for i in range([7, 5, 4][nivel]):
            q = [7, 5, 4][nivel]
            ilha(T, (i + RNG.uniform(.2, .8)) * W / q, RNG.uniform(*[(90, 190), (130, 220), (222, 250)][nivel]), RNG.uniform(*[(18, 40), (30, 60), (26, 48)][nivel]), c1, c2, cf)
        for i in range([8, 7, 12][nivel]):
            q = [8, 7, 12][nivel]
            cristal(T, (i + RNG.uniform(.1, .9)) * W / q, base + 20, RNG.uniform(30, [120, 90, 56][nivel]), RNG.uniform(6, 14), c1, c2)
    elif bio == 3:    # espelhos: arcos e cristais rosados
        colina(T, base + 4, 14, c1, c2)
        qt = [6, 4, 3][nivel]
        for i in range(qt):
            x = (i + RNG.uniform(.25, .75)) * W / qt
            h = RNG.uniform(*[(70, 120), (90, 150), (56, 92)][nivel])
            w = h * RNG.uniform(.24, .34)
            T.forma(lambda d, p: (p.oval(x, base - h + w, w, w), p.ret(x - w, base - h + w, 2 * w, h)), cf, c2, relevo=5, **MEDE)
            vidro = T.mascara(lambda d, p: (p.oval(x, base - h + w, w * .68, w * .68), p.ret(x - w * .68, base - h + w, w * 1.36, h * .72)))
            T.forma(vidro, b[0][2] if not noite else hexa(P.mix(b[7], c, .6)), c1, relevo=3, sombra=.6, grao=0)
            T.forma(T.mascara(lambda d, p: p.poli([(x - w * .5, base - h * .3), (x + w * .25, base - h * .85), (x + w * .5, base - h * .85), (x - w * .25, base - h * .3)])) * vidro, '#ffffff', relevo=0, grao=0, alfa=.28)
        for i in range([9, 8, 10][nivel]):
            q = [9, 8, 10][nivel]
            cristal(T, (i + RNG.uniform(.1, .9)) * W / q, base + 8, RNG.uniform(16, [70, 56, 40][nivel]), RNG.uniform(5, 11), cf, c2)
    else:             # águas: colunas de um templo afundado e ondas
        qt = [8, 5, 3][nivel]
        for i in range(qt):
            x = (i + RNG.uniform(.25, .75)) * W / qt
            h = RNG.uniform(*[(50, 130), (70, 160), (50, 110)][nivel])
            w = RNG.uniform(9, 16) + nivel * 2
            T.forma(lambda d, p: p.ret(x - w, base - h, 2 * w, h + 30, 3), c1, c2, relevo=8, luz=.3, sombra=.45, **MEDE)
            for dy, k in ((0, 1.5), (9, 1.25)):
                T.forma(lambda d, p: p.ret(x - w * k, base - h - 10 + dy, 2 * w * k, 8, 2), cf, c2, relevo=3)
            for sx in (-w * .5, 0, w * .5):
                T.forma(lambda d, p: p.linha([(x + sx, base - h + 12), (x + sx, base)], 2.4), c2, relevo=0, alfa=.55)
        colina(T, base + 4, 7, c1, c2, k=(6, 11, 17), relevo=5)
        y = colina(T, base + 18, 5, cf, c1, k=(9, 14, 23), relevo=4)
        for _ in range(40):
            x = RNG.uniform(0, W)
            T.forma(lambda d, p: p.linha([(x, y(x) + 5), (x + RNG.uniform(6, 20), y(x) + 5)], 1.6), '#e8ffff', relevo=0, alfa=.4)
    # névoa da cor do horizonte: o que está longe se dissolve e o perto contrasta
    T.neblina(b[int(noite)][2], 110, 0, [.5, .3, .1][nivel])
    T.salva(PASTA, 'c%d_%d_%s' % (bio, nivel, 'n' if noite else 'd'), 82)


def ceu(bio, noite):
    b = B[bio]
    T = Tela(W, H, 1)
    T.ceu(b[int(noite)])
    if noite:
        T.nuvens(b[1][2], 40, 230, .5, .28, 190)
        for _ in range(170):
            x, y = RNG.uniform(0, W), RNG.uniform(0, 190) ** 1.0
            T.brilho(x, y, RNG.choice([1.4, 1.8, 2.4, 4], p=[.5, .3, .15, .05]), '#ffffff', RNG.uniform(.5, 1))
        x, y = 640, 66
        T.brilho(x, y, 86, b[7], .45)
        T.forma(lambda d, p: p.oval(x, y, 24), '#fff8e0', '#d8c8e8', relevo=8, grao=.22, cel=8)
    else:
        T.brilho(650, 72, 150, '#fff2c0', .75)
        T.forma(lambda d, p: p.oval(650, 72, 27), '#fffbe8', '#ffe39a', relevo=6, grao=0)
        T.nuvens('#fff4ea', 20, 150, .5, .75, 150, b[0][1])
        T.nuvens('#ffffff', 110, 210, .42, .4, 90)
    T.salva(PASTA, 'ceu%d_%s' % (bio, 'n' if noite else 'd'), 82)


def chao(bio):
    b = B[bio]
    T = Tela(256, 64, 3, ciclo=True)
    a, f = b[5]
    T.forma(lambda d, p: p.ret(-8, 6, 272, 66), a, f, relevo=0, grao=.18, cel=8)
    if bio in (0, 4):
        for j, (y, h) in enumerate(((11, 14), (27, 17), (46, 20))):
            for i in range(5):
                x = i * 51.2 + j * 21
                T.forma(lambda d, p: p.ret(x + 1.5, y, 48, h, 5), a, f, relevo=3, grao=.2, cel=6)
    else:
        for _ in range(46):
            x, y, r = RNG.uniform(0, 256), RNG.uniform(16, 62), RNG.uniform(2, 8)
            T.forma(lambda d, p: p.oval(x, y, r, r * .7), a, f, relevo=2.5, grao=.15, cel=5)
    T.forma(lambda d, p: p.ret(-8, 5, 272, 7), b[6], a, relevo=2.5, luz=.6, grao=.1, cel=5)
    if bio == 1:
        for _ in range(110):
            x = RNG.uniform(0, 256)
            T.forma(lambda d, p: p.linha([(x, 8), (x + RNG.uniform(-3, 3), 8 - RNG.uniform(2, 7))], 1.6), '#a8ee80', '#3a8a3a', relevo=1)
    T.salva(PASTA, 'chao%d' % bio, 88)


def totem(bio):
    """44x76 no jogo; o pé fica em y=74"""
    b = B[bio]
    T = Tela(88, 152, 3)
    K = lambda f: lambda d, p: f(_D(p))
    pedra = P.mix('#5a4660', b[3][0], .35)
    hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))
    m, e, c = hexa(pedra * 1.15), hexa(pedra * .45), hexa(pedra * 1.5)
    o = dict(borda=1.4, cborda='#160818')
    T.forma(lambda d, p: p.ret(14, 18, 60, 130, 10), m, e, relevo=11, luz=.4, sombra=.55, grao=.2, cel=10, **o)
    for y in (66, 108):
        T.forma(lambda d, p: p.ret(8, y, 72, 13, 4), c, e, relevo=4, grao=.15, cel=6, **o)
    T.forma(lambda d, p: p.ret(6, 134, 76, 15, 4), c, e, relevo=5, grao=.15, cel=6, **o)
    for s in (-1, 1):
        x = 44 + s * 15
        T.brilho(x, 45, 15, '#ff3a5a', .85)
        T.forma(lambda d, p: p.poli([(x + s * 11, 35), (x - s * 7, 43), (x - s * 5, 52), (x + s * 9, 46)]), '#ffd0d8', '#ff2a52', relevo=2, **o)
    T.forma(lambda d, p: p.linha([(30, 59), (38, 55), (44, 61), (50, 55), (58, 59)], 3.4), b[7], relevo=1)
    T.brilho(44, 93, 20, b[7], .7)
    T.forma(lambda d, p: p.poli([(44, 82), (56, 93), (44, 104), (32, 93)]), '#ffffff', b[7], relevo=5, **o)
    T.forma(lambda d, p: (p.linha([(27, 124), (61, 124)], 3), p.linha([(35, 130), (53, 130)], 2.4)), b[7], relevo=1)
    if bio == 0:
        T.forma(lambda d, p: p.ret(40, 7, 8, 14, 2), '#fff0d0', '#c8a878', relevo=2, **o)
        T.brilho(44, 6, 15, '#ffb347', .9)
        T.forma(lambda d, p: p.poli([(44, -1), (49, 7), (44, 11), (39, 7)]), '#fff6c0', '#ff9a2c', relevo=2)
    elif bio == 1:
        for x, y, r in ((30, 17, 13), (58, 16, 14), (45, 11, 10)):
            T.forma(lambda d, p: p.oval(x, y, r, r * .52), '#a8ee80', '#2e7a34', relevo=4, **o)
    elif bio == 2:
        an = T.mascara(lambda d, p: (p.oval(44, 10, 21, 8), p.oval(44, 10, 14, 3.6, 0)))
        T.forma(an, '#ffffff', b[7], relevo=2, **o)
    elif bio == 3:
        T.forma(lambda d, p: p.poli([(16, 22), (23, 2), (33, 17), (44, 0), (55, 17), (65, 2), (72, 22)]), '#ffe0f6', b[7], relevo=3, **o)
    else:
        T.forma(lambda d, p: (p.ret(42, 2, 4, 18), p.ret(24, 6, 40, 4), p.oval(25, 14, 6), p.oval(63, 14, 6)), '#fff4c0', '#c8a050', relevo=2, **o)
    T.salva(PASTA, 'totem%d' % bio, 90)


def cris(bio):
    """um cristal de 23x? no jogo: 46x128, a base no pé da imagem"""
    b = B[bio]
    T = Tela(46, 128, 4)
    claro, cheio = b[6], b[7]
    esc = '#%02x%02x%02x' % tuple(int(k * 255) for k in P.mix(cheio, '#160818', .55))
    o = dict(borda=1.2, cborda='#160818')
    T.forma(lambda d, p: p.poli([(3, 132), (6, 30), (23, 2), (40, 34), (43, 132)]), cheio, esc, relevo=2, luz=.4, grao=.1, cel=10, **o)
    T.forma(lambda d, p: p.poli([(6, 30), (23, 2), (22, 132), (3, 132)]), claro, cheio, relevo=2, luz=.6, grao=.08)
    T.forma(lambda d, p: p.poli([(23, 2), (40, 34), (27, 44)]), '#ffffff', claro, relevo=1, alfa=.75)
    T.forma(lambda d, p: p.linha([(12, 38), (10, 106)], 3), '#ffffff', relevo=0, alfa=.55)
    T.salva(PASTA, 'cris%d' % bio, 90)


def voador(bio, q):
    """68x52 no jogo, corpo no centro"""
    b = B[bio]
    T = Tela(136, 104, 3)
    k = (-1, -.3, .75, .15)[q]
    cx, cy = 68, 52
    corpo = '#%02x%02x%02x' % tuple(int(v * 255) for v in P.mix('#241036', b[7], .22))
    alto = '#%02x%02x%02x' % tuple(int(v * 255) for v in P.mix('#5a3a78', b[7], .35))
    o = dict(borda=1.6, cborda='#0c0414')
    for s in (-1, 1):
        pts = [(cx + s * x, y) for x, y in ((14, cy - 10), (38, cy + k * 24 - 18), (66, cy + k * 34), (52, cy + k * 20 + 6), (42, cy + k * 16 + 2), (34, cy + k * 8 + 14), (16, cy + 10))]
        T.forma(lambda d, p: p.poli(pts), alto, corpo, relevo=4, **o)
        for i in (2, 4):
            T.forma(lambda d, p: p.linha([(cx + s * 14, cy - 8), pts[1], pts[i]], 2), corpo, relevo=1)
    T.forma(lambda d, p: (p.poli([(cx - 20, cy - 8), (cx - 17, cy - 32), (cx - 3, cy - 16)]), p.poli([(cx + 20, cy - 8), (cx + 17, cy - 32), (cx + 3, cy - 16)])), alto, corpo, relevo=4, **o)
    T.forma(lambda d, p: p.oval(cx, cy, 25, 21), alto, corpo, relevo=14, luz=.4, sombra=.5, grao=.18, cel=7, **o)
    for s in (-1, 1):
        T.brilho(cx + s * 10, cy - 4, 13, '#ff3a5a', .75)
        T.forma(lambda d, p: p.oval(cx + s * 10, cy - 4, 6, 4.6), '#ffd8de', '#ff2a52', relevo=2)
        T.forma(lambda d, p: p.oval(cx + s * 10 - 1.6, cy - 5.6, 1.7), '#ffffff', relevo=0, grao=0)
        T.forma(lambda d, p: p.poli([(cx + s * 8, cy + 8), (cx + s * 4, cy + 17), (cx + s * 2, cy + 9)]), '#ffffff', '#d0c0e0', relevo=1)
    T.salva(PASTA, 'voa%d_%d' % (bio, q), 90)


if __name__ == '__main__':
    so = [int(a) for a in sys.argv[1:]] or range(5)
    for bio in so:
        for noite in (False, True):
            ceu(bio, noite)
            for nivel in range(3):
                RNG.bit_generator.state = np.random.default_rng(100 * bio + nivel).bit_generator.state
                camada(bio, nivel, noite)
        chao(bio)
        totem(bio)
        cris(bio)
        for q in range(4):
            voador(bio, q)
        print('bioma', bio)
