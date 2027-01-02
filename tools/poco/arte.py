"""Poço das Almas -> assets/poco/*.webp (pintura própria)   python tools/poco/arte.py
O poço visto de dentro (normal e febre, 480x640), pinos 28x28 e rebatedores."""
import os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'poco')
W, H = 480, 640
hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))
O = dict(borda=1.2, cborda='#06080e')


def var(c, k=None):
    return hexa(P.cor(c) * (k or RNG.uniform(.84, 1.16)))


def poco(febre):
    T = Tela(W, H, 2)
    pedra, junta, agua = ('#5c3466', '#140620', '#ff9bf0') if febre else ('#2e4e5c', '#06101a', '#8fe8ff')
    T.ceu((junta, junta))
    # parede cilíndrica: fiadas curvas, mais estreitas nas bordas
    for j in range(-1, 19):
        y0 = j * 38
        x = -RNG.uniform(0, 40)
        while x < W:
            cx = x + 30
            q = 1 - min(1, abs(cx - 240) / 260) ** 2 * .75
            w = 70 * (.35 + .65 * q)
            dy = lambda px: ((px - 240) / 240) ** 2 * -26 + 13
            pts = [(x + 2, y0 + dy(x) + 2), (x + w - 2, y0 + dy(x + w) + 2), (x + w - 2, y0 + dy(x + w) + 35), (x + 2, y0 + dy(x) + 35)]
            k = RNG.uniform(.75, 1.18) * (.45 + .6 * q)
            T.forma(lambda d, p: p.poli(pts), var(pedra, k * 1.08), var(pedra, k * .68), relevo=5, luz=.24, sombra=.45, grao=.34, cel=7)
            x += w
    yy = np.linspace(0, 1, T.H)[:, None]
    xx = np.linspace(-1, 1, T.W)[None, :]
    T.rgb *= np.clip(1.12 - yy * .72, 0, 1.2)[..., None]
    T.rgb *= np.clip(1 - np.abs(xx) ** 3 * .35, 0, 1)[..., None]
    T.brilho(240, 20, 300, agua, .3)
    T.nuvens(agua, 360, 640, .42, .3, 190)
    # musgo escorrendo do topo e raízes
    for i in range(60):
        x = RNG.uniform(0, W)
        if abs(x - 240) < 46:
            continue
        y0, L = max(0, abs(x - 240) / 240 * 30 - 6), RNG.uniform(10, 56)
        dx = RNG.uniform(-7, 7)
        T.forma(lambda d, p: p.linha([(x, y0), (x + dx * .4, y0 + L * .6), (x + dx, y0 + L)], RNG.uniform(1.4, 3)), '#a05ac0' if febre else '#3f9a6a', '#2a0c3a' if febre else '#0c3428', relevo=1.4, grao=.2, cel=2)
    # arco do topo
    arco = [(0, 0), (W, 0), (W, 46), (420, 20), (350, 10), (240, 5), (130, 10), (60, 20), (0, 46)]
    T.forma(lambda d, p: p.poli(arco), '#3a1c48' if febre else '#1c3440', '#0a0410' if febre else '#04080e', relevo=6, grao=.3, cel=5, **O)
    # bordas de pedra com runas (finas: a esfera quica na borda da tela)
    for X, s in ((0, 1), (W, -1)):
        for j in range(21):
            T.forma(lambda d, p: p.ret(X - 9 if s < 0 else X, j * 31 + 1, 9, 29, 2), var('#9a6aa6' if febre else '#5a828e'), var('#3a1c44' if febre else '#1c3038'), relevo=2.4, grao=.3, cel=3)
        for y in range(430, H - 60, 46):
            T.brilho(X + s * 5, y + 9, 12, agua, .5)
            T.forma(lambda d, p: (p.linha([(X + s * 3, y), (X + s * 6, y + 6), (X + s * 3, y + 12)], 1.3), p.linha([(X + s * 3, y + 18), (X + s * 7, y + 18)], 1.3)), '#e0faff', relevo=0, alfa=RNG.uniform(.4, .8))
    for _ in range(130):
        x, y = RNG.uniform(14, W - 14), RNG.uniform(30, H)
        T.brilho(x, y, RNG.uniform(1.2, 3), agua, RNG.uniform(.15, .55))
    T.neblina(junta, H - 90, 0, .8)
    T.salva(PASTA, 'fundo_%d' % febre, 84)


COL = {'b': '#3a8bff', 'o': '#ff8a2a', 'p': '#c070ff', 'g': '#3fd46a'}


def pino(k, aceso):
    col = COL[k]
    c = P.cor(col)
    T = Tela(28, 28, 10)
    T.forma(lambda d, p: p.oval(15, 17, 8.6), '#000000', relevo=0, grao=0, alfa=.42)
    T.forma(lambda d, p: p.oval(14, 14, 9), hexa(c * .42), hexa(c * .2), relevo=2)
    if aceso:
        T.forma(lambda d, p: p.oval(14, 14, 7.8), '#ffffff', hexa(P.mix(col, '#ffffff', .45)), relevo=5, luz=.3, grao=.08)
    else:
        T.forma(lambda d, p: p.oval(14, 14, 7.8), hexa(P.mix(col, '#ffffff', .35)), hexa(c * .5), relevo=7, luz=.5, sombra=.45, grao=.1, cel=2)
    tinta = col if aceso else None
    if k == 'o':
        T.forma(lambda d, p: p.poli([(14, 8.4), (17.6, 12), (18.4, 15), (17, 18.2), (14, 19.4), (11, 18.2), (9.6, 15), (11, 12.4), (12.2, 14)]), tinta or '#fff6c8', tinta or '#ffc860', relevo=1.2)
        T.forma(lambda d, p: p.oval(14, 16.4, 1.8, 2.4), '#fff3b0' if aceso else '#ff7a1a', relevo=.6)
    elif k == 'p':
        T.forma(lambda d, p: p.poli([(14, 8.2), (18.8, 14), (14, 19.8), (9.2, 14)]), tinta or '#fbeaff', tinta or '#c89ae8', relevo=1.8)
        T.forma(lambda d, p: p.poli([(14, 8.2), (18.8, 14), (14, 14)]), '#ffffff', relevo=0, alfa=.5)
    elif k == 'g':
        pts = [(14 + np.cos(-np.pi / 2 + i * np.pi / 5) * (2.6 if i % 2 else 6), 14.4 + np.sin(-np.pi / 2 + i * np.pi / 5) * (2.6 if i % 2 else 6)) for i in range(10)]
        T.forma(lambda d, p: p.poli(pts), tinta or '#f4ffd8', tinta or '#b8e890', relevo=1.6)
    else:
        T.forma(lambda d, p: (p.linha([(10.8, 15), (11.4, 11.6), (14, 10.4), (16.6, 11.6), (17.2, 15), (15.6, 17.4)], 1.5), p.oval(14, 15, 1.3)), tinta or '#e8f4ff', relevo=0, alfa=.9)
    if not aceso:
        T.forma(lambda d, p: p.oval(10.8, 10, 2.4, 1.4), '#ffffff', relevo=0, alfa=.75)
    else:
        T.forma(T.mascara(lambda d, p: (p.oval(14, 14, 9.2), p.oval(14, 14, 7.4, v=0))), col, relevo=0, grao=0)
    T.salva(PASTA, 'pino_%s%d' % (k, aceso), 94)


if __name__ == '__main__':
    for f in (0, 1):
        RNG.bit_generator.state = np.random.default_rng(440).bit_generator.state
        poco(f)
        print('poco', f)
    for k in COL:
        for a in (0, 1):
            pino(k, a)
