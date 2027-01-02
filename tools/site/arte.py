"""Site -> assets/site/*.webp (pintura própria)   python tools/site/arte.py
Faixa da lista de campanhas, tela de carregamento e camadas da cena viva do portal.
Faixa das fichas e mesa de pistas da Bancada."""
import json, os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG as U  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'site')
O = dict(borda=1.4, cborda='#0c0806')


def hexa(v):
    return '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))


def var(c, k=None):
    return hexa(P.cor(c) * (k or U.uniform(.82, 1.18)))


def salva(T, nome, q=76):
    os.makedirs(PASTA, exist_ok=True)
    T.salva(PASTA, nome, q)


def estrelas(T, n, ymax):
    for _ in range(n):
        T.brilho(U.uniform(0, T.W / T.ss), U.uniform(0, ymax), U.uniform(1, 3), '#f0e8ff', U.uniform(.4, 1))


def cidade(T, W, H, base, alt, c, janelas=.25):
    x = -10.0
    while x < W:
        lw, lh = U.uniform(30, 84), U.uniform(alt * .35, alt)
        T.forma(lambda d, p: p.ret(x, base - lh, lw, H - base + lh + 10), c, var(c, .55), relevo=3, grao=.3)
        if U.random() < .45:
            T.forma(lambda d, p: p.poli([(x, base - lh), (x + lw / 2, base - lh - U.uniform(14, 40)), (x + lw, base - lh)]), c, var(c, .6), relevo=4)
        for yy in np.arange(base - lh + 10, base - 6, 17):
            for xx in np.arange(x + 7, x + lw - 9, 13):
                if U.random() < janelas:
                    T.forma(lambda d, p: p.ret(xx, yy, 4, 7), '#ffd873', relevo=0, alfa=.8)
        x += lw + U.uniform(0, 8)


def capa():
    W, H = 1600, 420
    T = Tela(W, H, 1)
    T.ceu(('#0d0b26', '#27184e', '#6a2a5e', '#c86a58'))
    T.nuvens('#a060c8', 10, 300, .48, .4, 240)
    T.nuvens('#ffb080', 220, 380, .46, .25, 160)
    estrelas(T, 190, 220)
    T.brilho(1230, 120, 150, '#ffe0b0', .5)
    T.forma(lambda d, p: p.oval(1230, 120, 52), '#fff6dc', '#e8b890', relevo=26, grao=.35, cel=16)
    cidade(T, W, H, 380, 150, '#3a2458', .12)
    T.neblina('#8a4a78', 260, 0, .35)
    cidade(T, W, H, 430, 120, '#170f2c', .24)
    # o vigia no telhado: gato de costas
    x, y = 1040, 300
    T.forma(lambda d, p: p.ret(x - 90, y + 20, 180, 200), '#0e0a1c', '#06040e', relevo=4)
    T.forma(lambda d, p: p.ret(x - 100, y + 14, 200, 14, 3), '#2a1c44', '#100a20', relevo=4)
    T.forma(lambda d, p: (p.oval(x, y - 8, 28, 30), p.oval(x, y - 46, 22, 20), p.poli([(x - 21, y - 52), (x - 20, y - 78), (x - 5, y - 62)]), p.poli([(x + 21, y - 52), (x + 20, y - 78), (x + 5, y - 62)])), '#0a0614', relevo=8)
    T.forma(lambda d, p: p.linha([(x + 22, y + 10), (x + 56, y + 14), (x + 66, y - 12), (x + 56, y - 30)], 9), '#0a0614', relevo=3)
    salva(T, 'capa', 74)


def fichas():
    W, H = 1600, 260
    T = Tela(W, H, 1)
    T.ceu(('#3a2416', '#2a180e'))
    for y in range(0, H, 52):
        x = -U.uniform(0, 200)
        while x < W:
            lw = U.uniform(220, 460)
            T.forma(lambda d, p: p.ret(x + 1, y + 1, lw - 2, 50, 2), var('#5a3a22'), var('#2c1a0e'), relevo=3, grao=.4, cel=5)
            x += lw
    for cx, cy, a in ((260, 140, -.14), (520, 120, .09), (1040, 150, -.06), (1330, 118, .16)):
        c, s = np.cos(a), np.sin(a)
        q = lambda w, h, dx=0, dy=0: [(cx + dx + u * c - v * s, cy + dy + u * s + v * c) for u, v in ((-w, -h), (w, -h), (w, h), (-w, h))]
        T.forma(lambda d, p: p.poli(q(96, 112, 8, 10)), '#000000', relevo=0, alfa=.45)
        T.forma(lambda d, p: p.poli(q(96, 112)), '#e4d4ac', '#b8a074', relevo=2, grao=.35, cel=14, **O)
        T.forma(lambda d, p: p.poli([(cx + u * c - v * s, cy + u * s + v * c) for u, v in ((-78, -92), (-18, -92), (-18, -24), (-78, -24))]), '#6a5a70', '#3a2c44', relevo=3, **O)
        for k in range(10):
            v = -84 + k * 17
            u0 = -2 if k < 4 else -78
            u1 = U.uniform(40, 78)
            T.forma(lambda d, p: p.linha([(cx + u0 * c - v * s, cy + u0 * s + v * c), (cx + u1 * c - v * s, cy + u1 * s + v * c)], 2.4), '#5a4636', relevo=0, alfa=.55)
    for x, y in ((760, 130), (840, 176)):
        T.forma(lambda d, p: p.poli([(x + np.cos(i * np.pi / 3) * 34, y + np.sin(i * np.pi / 3) * 34) for i in range(6)]), '#7a3aa8', '#2a1048', relevo=14, **O)
        T.forma(lambda d, p: p.poli([(x, y - 22), (x + 20, y + 13), (x - 20, y + 13)]), '#b878e0', '#5a2888', relevo=5, **O)
    T.brilho(800, 40, 520, '#ffc070', .28)
    xx = np.linspace(-1, 1, T.W)[None, :, None]
    T.rgb *= np.clip(1.05 - np.abs(xx) ** 2 * .5, .45, 1)
    salva(T, 'fichas', 74)


def carga():
    W, H = 1200, 800
    T = Tela(W, H, 1)
    T.ceu(('#0c0818', '#1c1234', '#0a0612'))
    T.nuvens('#6a3a9a', 0, H, .5, .3, 260)
    estrelas(T, 220, H)
    cx, cy = 600, 400
    T.brilho(cx, cy, 420, '#8a58d0', .32)
    for r, a in ((350, .42), (332, .25), (250, .3)):
        T.forma(T.mascara(lambda d, p: (p.oval(cx, cy, r), p.oval(cx, cy, r - 3, v=0))), '#d8b8ff', relevo=0, alfa=a)
    pts = [(cx + np.cos(-np.pi / 2 + i * 2 * np.pi / 5) * 332, cy + np.sin(-np.pi / 2 + i * 2 * np.pi / 5) * 332) for i in range(5)]
    T.forma(lambda d, p: p.linha([pts[i] for i in (0, 2, 4, 1, 3, 0)], 1.6), '#c8a0f0', relevo=0, alfa=.22)
    # os cinco pontos do Ciclo são desenhados pela própria tela, acendendo com o progresso
    for i in range(60):
        an = i * np.pi / 30
        x, y = cx + np.cos(an) * 292, cy + np.sin(an) * 292
        T.forma(lambda d, p: p.linha([(x - 4, y - 5), (x + U.uniform(-4, 4), y + U.uniform(-2, 2)), (x + 4, y + 5)], 1.8), '#e0ccff', relevo=0, alfa=.38)
    yy = np.linspace(-1, 1, T.H)[:, None]
    xx = np.linspace(-1, 1, T.W)[None, :]
    T.rgb *= np.clip(1.1 - np.hypot(xx * .7, yy * .7) * .6, .25, 1)[..., None]
    salva(T, 'carga', 70)


def pista():
    W, H = 720, 360
    T = Tela(W, H, 2)
    T.ceu(('#7a5a3c', '#5a4028'))
    for _ in range(900):
        T.forma(lambda d, p: p.oval(U.uniform(0, W), U.uniform(0, H), U.uniform(1, 3)), '#3a2616' if U.random() < .6 else '#a8845a', relevo=0, alfa=.6)
    pos = [(150, 120, -.12), (360, 200, .07), (570, 110, .13)]
    for i, (cx, cy, a) in enumerate(pos):
        c, s = np.cos(a), np.sin(a)
        q = lambda w, h, dx=0, dy=0: [(cx + dx + u * c - v * s, cy + dy + u * s + v * c) for u, v in ((-w, -h), (w, -h), (w, h), (-w, h))]
        T.forma(lambda d, p: p.poli(q(70, 82, 6, 9)), '#000000', relevo=0, alfa=.4)
        T.forma(lambda d, p: p.poli(q(70, 82)), '#f0e4c4', '#c8b488', relevo=2, grao=.3, cel=12, **O)
        T.forma(lambda d, p: p.poli([(cx + u * c - v * s, cy + u * s + v * c) for u, v in ((-56, -66), (56, -66), (56, 14), (-56, 14))]), '#4a4458', '#1c1828', relevo=3)
        if i == 0:
            T.forma(lambda d, p: (p.oval(cx, cy - 34, 16), p.poli([(cx - 28, cy + 12), (cx - 14, cy - 18), (cx + 14, cy - 18), (cx + 28, cy + 12)])), '#8a8498', '#3a3448', relevo=6)
        elif i == 1:
            T.forma(lambda d, p: p.poli([(cx - 40, cy + 8), (cx - 40, cy - 30), (cx, cy - 58), (cx + 40, cy - 30), (cx + 40, cy + 8)]), '#8a8498', '#3a3448', relevo=6)
            T.forma(lambda d, p: p.ret(cx - 9, cy - 18, 18, 26), '#ffd873', relevo=1)
        else:
            T.forma(T.mascara(lambda d, p: (p.oval(cx, cy - 28, 30), p.oval(cx, cy - 28, 22, v=0))), '#c8a8e8', relevo=2)
            T.forma(lambda d, p: p.oval(cx, cy - 28, 9), '#c8a8e8', relevo=3)
        for k in range(3):
            v = 30 + k * 15
            T.forma(lambda d, p: p.linha([(cx - 54 * c - v * s, cy - 54 * s + v * c), (cx + U.uniform(10, 54) * c - v * s, cy + 40 * s + v * c)], 2.4), '#5a4636', relevo=0, alfa=.6)
    pins = [(cx + 80 * np.sin(a), cy - 80 * np.cos(a)) for cx, cy, a in pos]
    T.forma(lambda d, p: p.linha([pins[0], pins[1], pins[2]], 2.6), '#c8283c', relevo=0)
    for x, y in pins:
        T.forma(lambda d, p: p.oval(x + 3, y + 5, 9), '#000000', relevo=0, alfa=.4)
        T.forma(lambda d, p: p.oval(x, y, 9), '#ff6070', '#901828', relevo=7, **O)
    T.forma(T.mascara(lambda d, p: (p.oval(540, 270, 52), p.oval(540, 270, 42, v=0))), '#e8c060', '#7a5410', relevo=5, **O)
    T.forma(lambda d, p: p.oval(540, 270, 42), '#c8e8ff', relevo=0, alfa=.28)
    T.forma(lambda d, p: p.linha([(576, 306), (634, 348)], 18), '#5a3420', '#24120a', relevo=8, **O)
    T.brilho(360, 60, 380, '#ffe0a0', .25)
    salva(T, 'pista', 76)


# ---------- cena viva do portal (camadas soltas, animadas por js/60zzz-portal-vivo.js) ----------
PW, PH = 1600, 1000


def predios(T, base, alt, c, c2, sombra, janelas, aceso, guarda=None):
    x = -20.0
    while x < PW:
        lw, lh = U.uniform(46, 118), U.uniform(alt * .4, alt)
        y = base - lh
        T.forma(lambda d, p: p.ret(x, y, lw, PH - y + 10), c, var(c2, 1), relevo=4, grao=.3)
        k = U.random()
        if k < .4:
            T.forma(lambda d, p: p.poli([(x - 4, y), (x + lw / 2, y - U.uniform(20, 58)), (x + lw + 4, y)]), sombra, var(sombra, .7), relevo=5)
        elif k < .6:
            cx = x + U.uniform(10, lw - 10)
            T.forma(lambda d, p: p.linha([(cx, y), (cx, y - U.uniform(26, 60))], 3), sombra, relevo=1)
        elif k < .75:
            T.forma(lambda d, p: (p.ret(x + 10, y - 24, 30, 22, 4), p.linha([(x + 14, y), (x + 14, y - 10)], 3), p.linha([(x + 36, y), (x + 36, y - 10)], 3)), sombra, var(sombra, .6), relevo=4)
        else:
            T.forma(lambda d, p: p.ret(x - 3, y - 7, lw + 6, 9, 2), c, sombra, relevo=2)
        for yy in np.arange(y + 16, min(base + 10, PH - 30), 28):
            for xx in np.arange(x + 11, x + lw - 17, 21):
                if U.random() > janelas:
                    continue
                if U.random() < aceso:
                    T.forma(lambda d, p: p.ret(xx, yy, 8, 13, 1), '#ffd873', '#e89440', relevo=0, alfa=.9)
                else:
                    T.forma(lambda d, p: p.ret(xx, yy, 8, 13, 1), var(sombra, .7), relevo=0, alfa=.85)
                    if guarda is not None:
                        guarda.append([round(float(xx)), round(float(yy))])
        x += lw + U.uniform(-4, 10)


def ceu():
    T = Tela(PW, PH, 1)
    T.ceu(('#070617', '#15103a', '#33195a', '#7a2f62', '#d97a58', '#e89a60'))
    T.nuvens('#8a52b8', 40, 480, .5, .36, 300)
    T.nuvens('#e88a90', 420, 700, .48, .3, 230)
    T.nuvens('#ffb880', 600, 820, .46, .3, 170)
    estrelas(T, 420, 480)
    T.brilho(1150, 190, 260, '#ffd8b0', .45)
    T.forma(lambda d, p: p.oval(1150, 190, 66), '#fff8e0', '#eab890', relevo=34, grao=.4, cel=18)
    for x, y, r in ((1128, 170, 14), (1172, 208, 20), (1160, 160, 8), (1126, 214, 9)):
        T.forma(lambda d, p: p.oval(x, y, r), '#c89878', relevo=3, alfa=.32)
    salva(T, 'ceu', 72)


def longe():
    T = Tela(PW, PH, 1)
    predios(T, 800, 230, '#4a2a68', '#6a3468', '#382052', .6, .16)
    # a torre da igreja
    x = 560
    T.forma(lambda d, p: (p.ret(x - 30, 520, 60, 300), p.poli([(x - 38, 522), (x, 400), (x + 38, 522)]), p.linha([(x, 402), (x, 372)], 4), p.linha([(x - 9, 382), (x + 9, 382)], 4)), '#4e2c6c', '#5a3064', relevo=6, grao=.3)
    T.forma(lambda d, p: p.oval(x, 562, 17), '#ffe6a8', '#d89850', relevo=3)
    T.forma(lambda d, p: (p.linha([(x, 562), (x, 550)], 2.4), p.linha([(x, 562), (x + 9, 566)], 2.4)), '#3a2040', relevo=0)
    T.neblina('#a85a78', 620, 0, .6)
    salva(T, 'longe', 78)


def perto():
    T = Tela(PW, PH, 1)
    jan = []
    predios(T, 900, 220, '#221640', '#140e2a', '#0e0a20', .75, .1, jan)
    T.neblina('#090612', 800, 0, .75)
    salva(T, 'perto', 78)
    # só janelas que ficam à vista, em ordem sorteada: é a ordem em que elas acendem
    jan = [j for j in jan if j[1] < 930]
    U.shuffle(jan)
    json.dump({'w': PW, 'h': PH, 'lua': [1150, 190], 'janelas': jan[:90]}, open(os.path.join(PASTA, 'cena.json'), 'w'), separators=(',', ':'))


def telhado():
    T = Tela(360, 220, 2)
    # chaminé
    T.forma(lambda d, p: p.ret(250, 20, 58, 100, 3), '#5a3448', '#2a1830', relevo=5, **O)
    for yy in range(26, 112, 14):
        for xx in range(252 + (yy % 28 and 12), 300, 24):
            T.forma(lambda d, p: p.ret(xx, yy, 20, 11, 2), var('#6a3c50'), var('#3a2238'), relevo=2)
    T.forma(lambda d, p: p.ret(242, 12, 74, 14, 3), '#6a5478', '#342646', relevo=4, **O)
    # telhas
    T.forma(lambda d, p: p.poli([(14, 112), (346, 112), (360, 220), (0, 220)]), '#2c1c44', '#120b20', relevo=4, **O)
    for i, yy in enumerate(range(116, 220, 22)):
        for xx in range(-20 + (i % 2) * 17, 380, 34):
            T.forma(lambda d, p: (p.ret(xx, yy, 31, 16), p.oval(xx + 15.5, yy + 16, 15.5, 11)), var('#4a2c60'), var('#1c1030'), relevo=4, alfa=1 if 16 - (yy - 116) * .1 < xx < 344 + (yy - 116) * .1 else 0)
    # cumeeira onde o Perseus senta
    T.forma(lambda d, p: p.ret(6, 100, 348, 18, 8), '#8a6a98', '#3a2850', relevo=7, **O)
    T.forma(lambda d, p: p.linha([(20, 103), (340, 103)], 2), '#ffd0b0', relevo=0, alfa=.5)
    salva(T, 'telhado', 86)


def portal():
    for f in (ceu, longe, perto, telhado):
        f()


if __name__ == '__main__':
    for n, f in enumerate((capa, carga, portal, fichas, pista)):
        U.bit_generator.state = np.random.default_rng(900 + n).bit_generator.state
        f()
        print(f.__name__)
