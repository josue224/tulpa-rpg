"""Labirinto do Abismo -> assets/abismo/sala*.webp (pintura própria)   python tools/abismo/arte.py
Salas 800x450 (chão, paredes e tocheiros), duas variações por andar."""
import os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'abismo')
W, H, WL = 800, 450, 34
hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))
O = dict(borda=1.4, cborda='#0a0608')
#     destaque, chão claro, chão escuro, parede clara, parede escura, fundo
T_ = [('#e8a860', '#6a4636', '#2a1610', '#9a7078', '#2a161c', '#120a0a'),
      ('#c8c4e8', '#55516a', '#221f2c', '#908cae', '#26222e', '#0e0c12'),
      ('#b9a6ff', '#34285e', '#120c28', '#7a5cc4', '#1c1044', '#06040e'),
      ('#ff6a8a', '#57203a', '#240a16', '#a8386a', '#300818', '#10040a')]


def sala(fl, v):
    acc, a, b, wa, wb, mo = T_[fl]
    T = Tela(W, H, 2)
    T.ceu((mo, mo))
    ix, iy, iw, ih = WL, WL, W - WL * 2, H - WL * 2
    if fl == 0:      # tábuas
        y = iy
        while y < iy + ih:
            x = ix - RNG.uniform(0, 120)
            while x < ix + iw:
                w = RNG.uniform(90, 190)
                k = RNG.uniform(.82, 1.15)
                T.forma(lambda d, p: p.ret(x + 1, y + 1, w - 2, 29, 2), hexa(P.cor(a) * k), hexa(P.cor(b) * k), relevo=2.5, grao=.2, cel=4)
                for _ in range(3):
                    gx, gy = x + RNG.uniform(6, w - 40), y + RNG.uniform(5, 24)
                    T.forma(lambda d, p: p.linha([(gx, gy), (gx + RNG.uniform(14, 40), gy + RNG.uniform(-2, 2))], 1), b, relevo=0, alfa=.55)
                for gx in (x + 7, x + w - 7):
                    T.forma(lambda d, p: p.oval(gx, y + 15, 1.6), '#1a0e0a', relevo=0)
                x += w
            y += 31
    else:            # lajes
        tam = [0, 76, 82, 70][fl]
        for j in range(-1, int(ih / (tam * .75)) + 2):
            for i in range(-1, int(iw / tam) + 2):
                x = ix + i * tam + (j % 2) * tam / 2 + RNG.uniform(-4, 4)
                y = iy + j * tam * .75 + RNG.uniform(-3, 3)
                k = RNG.uniform(.8, 1.18)
                pts = [(x + 2 + RNG.uniform(0, 7), y + 2 + RNG.uniform(0, 6)), (x + tam - 2 - RNG.uniform(0, 7), y + 2 + RNG.uniform(0, 5)),
                       (x + tam - 2 - RNG.uniform(0, 5), y + tam * .75 - 2 - RNG.uniform(0, 6)), (x + 2 + RNG.uniform(0, 6), y + tam * .75 - 2 - RNG.uniform(0, 5))]
                T.forma(lambda d, p: p.poli(pts), hexa(P.cor(a) * k), hexa(P.cor(b) * k), relevo=5, luz=.16, sombra=.35, grao=.26, cel=7)
                if fl >= 2 and RNG.random() < .14:
                    cx, cy = x + tam / 2, y + tam * .37
                    T.brilho(cx, cy, 22, acc, .3)
                    if fl == 2:
                        T.forma(lambda d, p: (p.linha([(cx - 9, cy + 7), (cx, cy - 10), (cx + 9, cy + 7), (cx - 9, cy - 2), (cx + 9, cy - 2), (cx - 9, cy + 7)], 1.4),), acc, relevo=0, alfa=.6)
                    else:
                        pts2 = [(cx - 18, cy - 6), (cx - 6, cy + 2), (cx + 2, cy - 4), (cx + 18, cy + 8)]
                        T.forma(lambda d, p: p.linha(pts2, 2.4), '#ff9ab0', relevo=0, alfa=.8)
    for _ in range(14):      # manchas e poças de luz
        x, y = RNG.uniform(ix + 30, ix + iw - 30), RNG.uniform(iy + 30, iy + ih - 30)
        if RNG.random() < .65:
            T.brilho(x, y, RNG.uniform(30, 90), '#000000', .35)
        else:
            T.brilho(x, y, RNG.uniform(40, 90), acc, .09)
    # detritos encostados nas paredes
    for _ in range(34):
        x, y = (RNG.uniform(ix, ix + iw), RNG.choice([iy + RNG.uniform(6, 22), iy + ih - RNG.uniform(6, 20)])) if RNG.random() < .6 else (RNG.choice([ix + RNG.uniform(6, 20), ix + iw - RNG.uniform(6, 20)]), RNG.uniform(iy, iy + ih))
        r = RNG.uniform(2.5, 7)
        T.forma(lambda d, p: p.oval(x, y, r, r * .7), wa, wb, relevo=3, grao=.25, cel=3, alfa=.9)
    # sombra junto às paredes
    yy = np.linspace(0, H, T.H)[:, None]
    xx = np.linspace(0, W, T.W)[None, :]
    dist = np.minimum(np.minimum(yy - iy, iy + ih - yy), np.minimum(xx - ix, ix + iw - xx))
    T.rgb = T.rgb * (1 - .62 * np.clip(1 - dist / 40, 0, 1))[..., None]

    def tijolo(x, y, w, h):
        k = RNG.uniform(.8, 1.18)
        T.forma(lambda d, p: p.ret(x + 1, y + 1, w - 2, h - 2, 4), hexa(P.cor(wa) * k), hexa(P.cor(wb) * k), relevo=4, luz=.3, sombra=.5, grao=.24, cel=5)

    T.forma(lambda d, p: (p.ret(-2, -2, W + 4, WL + 2), p.ret(-2, H - WL, W + 4, WL + 2), p.ret(-2, 0, WL + 2, H), p.ret(W - WL, 0, WL + 2, H)), mo, relevo=0, grao=0)
    for x in range(0, W + 40, 40):
        tijolo(x, 0, 40, WL / 2)
        tijolo(x - 20, WL / 2, 40, WL / 2)
        tijolo(x, H - WL / 2, 40, WL / 2)
        tijolo(x - 20, H - WL, 40, WL / 2)
    for y in range(WL, H - WL, 32):
        h = min(32, H - WL - y)
        tijolo(0, y, WL, h)
        tijolo(W - WL, y, WL, h)
    an = T.mascara(lambda d, p: (p.ret(ix - 3, iy - 3, iw + 6, ih + 6), p.ret(ix, iy, iw, ih, v=0)))
    T.forma(an, hexa(P.mix(wa, '#ffffff', .25)), wb, relevo=2)
    for x, y in ((0, 0), (W - WL, 0), (0, H - WL), (W - WL, H - WL)):
        T.forma(lambda d, p: p.ret(x + 1, y + 1, WL - 2, WL - 2, 5), hexa(P.mix(wa, '#ffffff', .15)), wb, relevo=6, grao=.2, **O)
        T.forma(lambda d, p: p.poli([(x + WL / 2, y + 7), (x + WL - 7, y + WL / 2), (x + WL / 2, y + WL - 7), (x + 7, y + WL / 2)]), '#ffffff', acc, relevo=4, luz=.5)
    for x, y in ((WL + 10, WL + 10), (W - WL - 10, WL + 10), (WL + 10, H - WL - 10), (W - WL - 10, H - WL - 10)):
        T.forma(lambda d, p: p.oval(x, y + 4, 12, 9), '#000000', relevo=0, alfa=.5)
        T.forma(lambda d, p: p.oval(x, y, 10), '#8a7a62', '#1c1410', relevo=4, **O)
        T.forma(lambda d, p: p.oval(x, y, 5), '#6a3a14', '#1c0c04', relevo=2)
    T.salva(PASTA, 'sala%d_%d' % (fl, v), 82)


if __name__ == '__main__':
    for fl in range(4):
        for v in range(2):
            RNG.bit_generator.state = np.random.default_rng(210 + fl * 7 + v).bit_generator.state
            sala(fl, v)
        print('andar', fl)
