"""Coleta de Essência -> assets/coleta/fundo_{v,o}.webp (pintura própria)   python tools/coleta/arte.py
Oficina alquímica 480x640: normal (verde, noite) e dourada."""
import os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'coleta')
W, H, BY = 480, 640, 588
hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))
O = dict(borda=1.4, cborda='#08100c')


def var(c, k=None):
    return hexa(P.cor(c) * (k or RNG.uniform(.84, 1.16)))


def oficina(ouro):
    T = Tela(W, H, 2)
    pa, junta = ('#6a5020', '#1c1204') if ouro else ('#2a4e46', '#081412')
    T.ceu((junta, junta))
    for j in range(15):
        for i in range(-1, 8):
            x, y, k = i * 74 + (j % 2) * 37 + RNG.uniform(-3, 3), j * 43, RNG.uniform(.78, 1.16)
            T.forma(lambda d, p: p.ret(x + 2, y + 2, 70, 39, 6), var(pa, k * 1.05), var(pa, k * .72), relevo=5, luz=.22, sombra=.45, grao=.3, cel=7)

    # janela em arco com a lua
    def arco(p, baixo=0):
        return lambda d, pz: (pz.oval(240, 210, p, p), pz.ret(240 - p, 210, 2 * p, 210 + baixo))
    T.forma(arco(134, 6), '#b08a48' if ouro else '#4a6a5e', '#3a2a10' if ouro else '#16261f', relevo=8, grao=.25, cel=5, **O)
    v = T.mascara(arco(118))
    t = np.linspace(0, 1, T.H)
    cores = ('#3a2808', '#a07820', '#6a4818') if ouro else ('#040a1c', '#163458', '#1c5a58')
    ys = (t * H - 90) / 330
    grad = np.stack([np.interp(ys, (0, .55, 1), [P.cor(c)[i] for c in cores]) for i in range(3)], -1)[:, None, :].astype(np.float32)
    T.poe(v, np.broadcast_to(grad, (T.H, T.W, 3)))
    dentro = lambda f: T.mascara(f) * v
    for _ in range(70):
        x, y, r = RNG.uniform(126, 354), RNG.uniform(96, 310), RNG.uniform(.5, 1.4)
        T.poe(dentro(lambda d, p: p.oval(x, y, r)), P.cor('#ffffff'), RNG.uniform(.3, .9))
    T.brilho(292, 172, 84, '#ffdc80' if ouro else '#bee0ff', .5)
    T.forma(lambda d, p: p.oval(292, 172, 30), '#fffbe8', '#f0c050' if ouro else '#b0cce0', relevo=10, grao=.16, cel=8)
    for base, cor1, cor2 in ((340, '#6a4a18' if ouro else '#1c4448', '#2c1c08' if ouro else '#0a1e22'), (372, '#4a3210' if ouro else '#123034', '#1c1204' if ouro else '#061214')):
        xs = np.linspace(110, 370, 30)
        ys2 = base - np.abs(np.sin(xs / 41 + base)) * 30 - RNG.uniform(0, 12, 30)
        T.forma(dentro(lambda d, p: p.poli(list(zip(xs, ys2)) + [(370, 430), (110, 430)])), cor1, cor2, relevo=4, grao=.25, cel=5)
    for i in range(14):
        x, h = 118 + i * 19 + RNG.uniform(-5, 5), RNG.uniform(30, 66)
        T.forma(dentro(lambda d, p: p.poli([(x - 11, 420), (x, 420 - h), (x + 11, 420)])), '#241808' if ouro else '#082022', '#0c0804' if ouro else '#020a0c', relevo=3)
    cx = '#7a5a20' if ouro else '#2a4a3e'
    for f in (lambda d, p: p.ret(237, 92, 6, 330), lambda d, p: p.ret(120, 219, 240, 6), lambda d, p: p.ret(120, 319, 240, 6)):
        T.forma(T.mascara(f) * v, hexa(P.cor(cx) * 1.5), cx, relevo=2)
    T.forma(lambda d, p: p.ret(94, 418, 292, 18, 4), '#8a6238', '#341f10', relevo=4, grao=.3, cel=4, **O)

    # prateleiras com frascos
    cols = ['#3fae5a', '#6b4fa0', '#c056d6', '#e8b83c', '#5aa7e8']
    for side, X in enumerate((0, W - 86)):
        for j, Y in enumerate((200, 292, 384, 476)):
            T.forma(lambda d, p: p.ret(X - 2, Y, 90, 10, 3), '#9a6a40', '#3a2412', relevo=3, grao=.3, cel=3, **O)
            T.forma(lambda d, p: p.poli([(X + (64 if side else 10), Y + 9), (X + (74 if side else 22), Y + 9), (X + (74 if side else 10), Y + 26)]), '#4a2e18', '#1c100a', relevo=2)
            for k in range(4):
                bx, bh, c, kind = X + 8 + k * 20 + RNG.uniform(0, 4), RNG.uniform(20, 38), cols[(k + j * 2 + side) % 5], RNG.random()
                if kind < .4:
                    T.forma(lambda d, p: p.ret(bx + 3, Y - 25, 6, 10, 1), '#6a7a78', '#2a3432', relevo=2)
                    T.forma(lambda d, p: p.oval(bx + 6, Y - 9, 9.4), hexa(P.cor(c) * .85), hexa(P.cor(c) * .35), relevo=6, luz=.45, **O)
                    T.forma(lambda d, p: p.oval(bx + 3, Y - 12, 2, 3.6), '#ffffff', relevo=0, alfa=.5)
                elif kind < .78:
                    T.forma(lambda d, p: p.ret(bx + 3, Y - bh - 6, 6, 8, 1), '#a07848', '#4a3018', relevo=1.6)
                    T.forma(lambda d, p: p.ret(bx, Y - bh, 12, bh, 4), hexa(P.cor(c) * .8), hexa(P.cor(c) * .3), relevo=5, luz=.45, **O)
                    T.forma(lambda d, p: p.ret(bx + 2, Y - bh + 3, 2, bh - 8, 1), '#ffffff', relevo=0, alfa=.35)
                else:
                    T.forma(lambda d, p: p.ret(bx - 1, Y - bh * .7, 7, bh * .7, 1), hexa(P.cor(c) * .7), hexa(P.cor(c) * .3), relevo=2.5, **O)
                    T.forma(lambda d, p: p.ret(bx + 7, Y - bh * .85, 8, bh * .85, 1), '#8a4234', '#3a1810', relevo=2.5, **O)
                    T.forma(lambda d, p: p.ret(bx + 8, Y - bh * .75, 6, 2.4), '#f0d080', relevo=0)
    # ervas penduradas e lanternas
    for X, L in ((96, 34), (140, 18), (338, 22), (386, 36)):
        T.forma(lambda d, p: p.linha([(X, -4), (X, L)], 1.6), '#6a5a32', relevo=0)
        for _ in range(16):
            x, y = X + RNG.uniform(-10, 10), L + RNG.uniform(0, 26)
            T.forma(lambda d, p: p.oval(x, y, 2.6, 6), var('#6a8a42'), var('#28421c'), relevo=1.6, grao=.2, cel=2)
    for X in (44, W - 44):
        for k in range(9):
            an = T.mascara(lambda d, p: (p.oval(X, k * 11 + 3, 2 if k % 2 else 4.6, 7), p.oval(X, k * 11 + 3, .6 if k % 2 else 2.4, 4.4, v=0)))
            T.forma(an, '#c0ac80', '#4a3c28', relevo=1.2)
        T.brilho(X, 126, 92, '#ffb050', .55)
        T.forma(lambda d, p: p.ret(X - 12, 112, 24, 30, 4), '#fff4c0', '#ff8a2a', relevo=6, grao=.1)
        T.forma(lambda d, p: p.poli([(X - 16, 113), (X, 97), (X + 16, 113)]), '#6a5030', '#1c140a', relevo=3, **O)
        T.forma(lambda d, p: (p.ret(X - 1.2, 112, 2.4, 30), p.ret(X - 14, 140, 28, 5, 2)), '#4a3822', '#1c140a', relevo=1.4)
    # escurece o meio: os itens precisam saltar
    yy = np.linspace(0, H, T.H)
    T.rgb *= (1 - np.interp(yy, (0, 120, BY * .5, BY, BY + 30, H), (.34, .16, .14, .4, 0, 0)))[:, None, None]
    # frascos ao fundo da bancada e piso de madeira
    for x, r in ((70, 24), (132, 16), (352, 20), (414, 28)):
        T.forma(lambda d, p: (p.oval(x, BY + 26 - r, r), p.ret(x - 4, BY + 26 - r * 2 - 16, 8, 20)), '#1c3830', '#081410', relevo=7, luz=.25, alfa=.75)
    tabua = '#8a6028' if ouro else '#6a4628'
    for j, (y, h) in enumerate(((BY + 26, 13), (BY + 39, 13))):
        x = -j * 43
        while x < W:
            w = RNG.uniform(80, 150)
            T.forma(lambda d, p: p.ret(x + 1, y + .5, w - 2, h - .5, 2), var(tabua), var(tabua, .5), relevo=2.4, grao=.35, cel=3)
            x += w
    T.neblina('#000000', BY + 26, 0, .55)
    T.forma(lambda d, p: p.ret(-4, BY + 23, W + 8, 5), '#ffe080' if ouro else '#c09a6a', '#7a5a20' if ouro else '#4a3018', relevo=1.6)
    T.salva(PASTA, 'fundo_' + ('o' if ouro else 'v'), 84)


if __name__ == '__main__':
    for n, ouro in enumerate((False, True)):
        RNG.bit_generator.state = np.random.default_rng(420).bit_generator.state
        oficina(ouro)
        print('ok', n)
