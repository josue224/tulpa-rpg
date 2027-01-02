"""Quebra-cabeças e palavras -> assets/mesas/*.webp   ·   python tools/mesas/cenas.py
Observatório, salão do trono, biblioteca, câmara do eco, portal do véu, mesa de papéis,
cortiça, ateliê, bunker e oficina de rádio."""
import numpy as np
from mesa import P, Tela, U, PASTA, var, salva, base, feltro, luz, vinheta, O  # noqa


def escurece(T, f=.5, lado=.0):
    yy = np.linspace(-1, 1, T.H)[:, None]
    xx = np.linspace(-1, 1, T.W)[None, :]
    T.rgb *= np.clip(1.05 - np.hypot(xx * .8, yy * .6) * f, .25, 1)[..., None]


def pedras(T, x0, y0, x1, y1, cor, lw=64, lh=34):
    j = 0
    y = y0
    while y < y1:
        x = x0 - (j % 2) * lw / 2
        while x < x1:
            w = lw * U.uniform(.8, 1.25)
            T.forma(lambda d, p: p.ret(x + 1.5, y + 1.5, w - 3, lh - 3, 5), var(cor), var(cor, .55), relevo=4, grao=.4, cel=7)
            x += w
        y += lh
        j += 1


def coluna(T, x, w, y0, y1, cor):
    T.forma(lambda d, p: p.ret(x, y0, w, y1 - y0), cor, var(cor, .45), relevo=w / 2, grao=.35, cel=8, **O)
    for k in (.25, .5, .75):
        T.forma(lambda d, p: p.ret(x + w * k, y0 + 12, 2.4, y1 - y0 - 24, 1), '#0a060e', relevo=0, alfa=.35)
    for y in (y0 - 2, y1 - 14):
        T.forma(lambda d, p: p.ret(x - 5, y, w + 10, 16, 3), '#c89a48', '#6a4a14', relevo=5, **O)


def observatorio():
    W, H = 480, 720
    T = Tela(W, H, 2)
    T.ceu(('#0a0820', '#241648', '#3a1c58', '#140c28'))
    T.nuvens('#7a50c8', 60, 500, .5, .35, 180)
    T.nuvens('#c85a90', 300, 640, .42, .18, 140)
    for _ in range(170):
        x, y = U.uniform(0, W), U.uniform(0, 620)
        T.brilho(x, y, U.uniform(1.2, 3.4), '#e8e0ff', U.uniform(.5, 1))
    T.brilho(392, 74, 80, '#c8b8ff', .45)
    T.forma(lambda d, p: p.oval(392, 74, 26), '#fff8e0', '#c8b890', relevo=14, grao=.35, cel=10)
    for base_, alt, c in ((640, 110, '#241a40'), (680, 80, '#160f2a')):
        pts = [(-10, H)]
        x = -10
        while x < W + 60:
            pts.append((x, base_ - U.uniform(0, alt)))
            x += U.uniform(40, 90)
        T.forma(lambda d, p: p.poli(pts + [(W + 10, H)]), c, var(c, .6), relevo=8, grao=.4, cel=10)
    pedras(T, -10, 668, W + 10, H + 20, '#30244a')
    for x, s in ((-16, 1), (W - 22, -1)):
        coluna(T, x, 38, 60, 690, '#4a3c6a')
    T.forma(T.mascara(lambda d, p: (p.oval(W / 2, 90, 262, 150), p.oval(W / 2, 90, 246, 134, v=0), p.ret(-10, 90, W + 20, 300, v=0))), '#6a5890', '#241a40', relevo=6, grao=.35, cel=6, **O)
    for x in (24, W - 24):
        T.brilho(x, 636, 46, '#ffb860', .8)
        T.forma(lambda d, p: p.oval(x, 640, 7, 11), '#fff4c8', '#e89028', relevo=4)
    escurece(T, .42)
    T.salva(PASTA, 'observatorio', 74)


def salao():
    W, H = 480, 548
    T = Tela(W, H, 2)
    T.ceu(('#14080e', '#3a121c', '#240c12'))
    pedras(T, -10, -6, W + 10, H, '#46202a', 74, 38)
    for x in (52, 428):
        T.forma(lambda d, p: (p.ret(x - 22, 210, 44, 120), p.oval(x, 212, 22)), '#1c1020', '#0a060c', relevo=2)
        T.forma(lambda d, p: (p.ret(x - 16, 214, 32, 110), p.oval(x, 214, 16)), '#5a6ab0', '#241a48', relevo=3, grao=.3, cel=9)
        T.forma(lambda d, p: (p.ret(x - 1.5, 196, 3, 128), p.ret(x - 16, 262, 32, 3)), '#0a060c', relevo=0)
        T.brilho(x, 262, 44, '#8a9aff', .25)
    for x in (100, 380):
        T.brilho(x, 330, 110, '#ff9a40', .5)
        T.forma(lambda d, p: p.poli([(x - 9, 346), (x + 9, 346), (x + 4, 392), (x - 4, 392)]), '#c89a48', '#5a3c10', relevo=4, **O)
        T.forma(lambda d, p: p.poli([(x - 11, 344), (x - 5, 318), (x, 332), (x + 4, 302), (x + 12, 344)]), '#ffe070', '#e05818', relevo=4)
    escurece(T, .5)
    T.salva(PASTA, 'salao', 74)


def biblioteca():
    W, H = 800, 450
    T = Tela(W, H, 2)
    T.ceu(('#1c1008', '#2c1a0e', '#140a06'))
    for linha in range(5):
        y = 20 + linha * 88
        x = 2.0
        while x < W:
            bw, bh = U.uniform(9, 22), U.uniform(46, 70)
            if U.random() < .08:
                x += 20
                continue
            if U.random() < .06:
                T.forma(lambda d, p: p.poli([(x, y + 70), (x + 16, y + 70 - bh), (x + 28, y + 73 - bh), (x + 12, y + 70)]), var('#5a3050'), '#1c0c18', relevo=5, grao=.3)
                x += 30
                continue
            c = ['#7a2e28', '#2e5a44', '#2e3a68', '#7a5622', '#54286a', '#665a50'][int(U.integers(6))]
            T.forma(lambda d, p: p.ret(x, y + 70 - bh, bw, bh, 2), var(c), var(c, .4), relevo=bw / 2.4, grao=.3, cel=5, borda=1, cborda='#0c0604')
            for yy in (y + 76 - bh, y + 60):
                T.forma(lambda d, p: p.ret(x + 1.5, yy, bw - 3, 2, 1), '#e8c070', relevo=0, alfa=.65)
            if U.random() < .35:
                T.forma(lambda d, p: p.oval(x + bw / 2, y + 70 - bh * .55, 2.4), '#f0d080', relevo=1.5)
            x += bw + 1
        T.forma(lambda d, p: p.ret(-5, y + 70, W + 10, 10), '#8a5a34', '#2a160a', relevo=4, grao=.35, cel=4, borda=1.2, cborda='#100804')
        T.neblina('#000000', y + 80, .5, 0) if False else None
    T.rgb *= .5
    T.brilho(145, 236, 240, '#ffb860', .3)
    for x in (281, 590):
        T.brilho(x, 30, 70, '#ffc060', .55)
        T.forma(lambda d, p: p.oval(x, 30, 4, 8), '#fff4c8', '#e89028', relevo=3)
    escurece(T, .35)
    T.salva(PASTA, 'biblioteca', 74)


def camara():
    W, H = 480, 560
    T = Tela(W, H, 2)
    T.ceu(('#1c1830', '#2c2444', '#120e1c'))
    pedras(T, -10, -6, W + 10, 430, '#453a62', 70, 36)
    cx, cy = 240, 300
    for r, a in ((236, .5), (196, .35)):
        T.forma(T.mascara(lambda d, p: (p.oval(cx, cy, r + 9), p.oval(cx, cy, r - 9, v=0))), '#6a5a92', '#2a2044', relevo=6, grao=.4, cel=6, alfa=a * 1.6, **O)
        for i in range(36):
            an = i * np.pi / 18
            x, y = cx + np.cos(an) * r, cy + np.sin(an) * r
            T.forma(lambda d, p: p.linha([(x - 3, y - 4), (x + U.uniform(-3, 3), y), (x + 3, y + 4)], 1.6), '#c8a8ff', relevo=0, alfa=a)
    pedras(T, -10, 480, W + 10, H + 20, '#322846', 96, 28)
    for x in (-14, W - 24):
        coluna(T, x, 38, 40, 500, '#54467a')
    T.brilho(cx, cy, 190, '#9a70e0', .22)
    escurece(T, .6)
    T.salva(PASTA, 'camara', 74)


def veu():
    W, H = 600, 800
    T = Tela(W, H, 1)
    T.ceu(('#1c1238', '#2a1a48', '#100c20', '#0a0812'))
    T.nuvens('#8a5ac8', 0, 520, .5, .3, 220)
    for _ in range(120):
        T.brilho(U.uniform(0, W), U.uniform(0, 620), U.uniform(1, 3), '#e0d4ff', U.uniform(.3, .9))
    for s, x0 in ((1, 0), (-1, W)):
        for i in range(4):
            x = x0 + s * (i * 26 - 16)
            T.forma(lambda d, p: p.poli([(x - s * 20, -10), (x + s * 58, -10), (x + s * (20 - i * 3), 400), (x + s * (74 - i * 12), H + 10), (x - s * 20, H + 10)]), var('#4a2470', 1 - i * .11), '#120820', relevo=16, grao=.25, cel=9, alfa=.93)
    pedras(T, -10, 736, W + 10, H + 20, '#241a38', 84, 30)
    T.brilho(W / 2, 40, 240, '#e8b83c', .16)
    escurece(T, .45)
    T.salva(PASTA, 'veu', 72)


def papeis():
    W, H = 900, 700
    T = Tela(W, H, 1)
    n = base(W, '#3a2418', (('#5a3a24', 160, .52, .6), ('#1c100a', 120, .54, .6)), .2)
    T.rgb = np.asarray(n.crop((0, 0, W, H)), np.float32) / 255
    for y in range(0, H, 100):
        T.forma(lambda d, p: p.ret(-5, y, W + 10, 3), '#120804', relevo=0, alfa=.7)
    for _ in range(90):
        x, y = U.uniform(0, W), U.uniform(0, H)
        T.forma(lambda d, p: p.linha([(x, y), (x + U.uniform(30, 130), y + U.uniform(-4, 4))], 1.4), '#8a5c36', relevo=0, alfa=.3)
    for x, y, a in ((70, 90, -.22), (820, 120, .26), (90, 590, .18), (810, 600, -.3), (470, 660, .06), (430, 30, -.08)):
        c, s = np.cos(a), np.sin(a)
        pts = lambda dx=0, dy=0: [(x + dx + u * c - v * s, y + dy + u * s + v * c) for u, v in ((-46, -60), (46, -60), (46, 60), (-46, 60))]
        T.forma(lambda d, p: p.poli(pts(9, 12)), '#000000', relevo=0, alfa=.45)
        T.forma(lambda d, p: p.poli(pts()), '#d8c8a0', '#a8926a', relevo=2, grao=.35, cel=14)
        for k in range(8):
            v = -42 + k * 12
            ww = U.uniform(34, 72)
            T.forma(lambda d, p: p.linha([(x - 36 * c - v * s, y - 36 * s + v * c), (x + (ww - 36) * c - v * s, y + (ww - 36) * s + v * c)], 1.5), '#5a4a3a', relevo=0, alfa=.55)
    T.forma(T.mascara(lambda d, p: (p.oval(742, 330, 46), p.oval(742, 330, 38, v=0))), '#3a1a0c', relevo=0, alfa=.4)
    for x, y, c in ((160, 360, '#c8423a'), (180, 392, '#e8b83c')):
        T.forma(lambda d, p: p.linha([(x - 60, y + 30), (x + 62, y - 28)], 11), c, var(c, .5), relevo=5, **O)
        T.forma(lambda d, p: p.poli([(x + 58, y - 32), (x + 84, y - 38), (x + 66, y - 20)]), '#e8c89a', '#a87848', relevo=3, **O)
    T.brilho(450, 300, 380, '#ffd890', .22)
    escurece(T, .62)
    T.salva(PASTA, 'papeis', 72)


def cortica():
    im = base(256, '#5a4030', (('#7a5a40', 16, .52, 1.0), ('#30201a', 10, .55, .9), ('#8a6a4a', 4, .6, .9)), .3)
    salva(im, 'cortica', 74)


def atelie():
    W, H = 640, 480
    T = Tela(W, H, 1)
    T.ceu(('#2a2248', '#241c3c', '#141024'))
    pedras(T, -10, -6, W + 10, H, '#342a54', 96, 44)
    for _ in range(60):
        x, y = U.uniform(0, W), U.uniform(0, H)
        c = ['#e0586a', '#58b0e0', '#e8c048', '#68c878', '#b078e0'][int(U.integers(5))]
        T.forma(lambda d, p: p.oval(x, y, U.uniform(4, 22), U.uniform(3, 16)), c, relevo=1, alfa=.34)
        for _ in range(5):
            T.forma(lambda d, p: p.oval(x + U.uniform(-30, 30), y + U.uniform(-24, 24), U.uniform(1.4, 4)), c, relevo=0, alfa=.4)
    escurece(T, .6)
    T.salva(PASTA, 'atelie', 74)


def bunker():
    W, H = 900, 700
    T = Tela(W, H, 1)
    T.ceu(('#1c2622', '#222c28', '#141a18'))
    pedras(T, -10, -6, W + 10, H, '#2e3a34', 130, 56)
    for _ in range(30):
        x, y = U.uniform(0, W), U.uniform(0, H)
        T.forma(lambda d, p: p.oval(x, y, U.uniform(20, 70), U.uniform(14, 50)), '#0a0e0c', relevo=0, grao=.5, cel=20, alfa=.28)
    for y, c in ((40, '#5a4a32'), (78, '#3a4a4a'), (652, '#5a4a32')):
        T.forma(lambda d, p: p.ret(-5, y, W + 10, 22, 11), c, var(c, .35), relevo=11, grao=.4, cel=6, **O)
        for x in range(60, W, 190):
            T.forma(lambda d, p: p.ret(x, y - 4, 18, 30, 3), '#6a6a62', '#22221e', relevo=5, **O)
    for x, c in ((96, '#ff5040'), (812, '#50e080')):
        T.brilho(x, 150, 60, c, .6)
        T.forma(lambda d, p: p.oval(x, 150, 9), c, var(c, .5), relevo=6, **O)
    escurece(T, .6)
    T.salva(PASTA, 'bunker', 72)


def oficina():
    W, H = 900, 700
    T = Tela(W, H, 1)
    T.ceu(('#2a1a10', '#3a2616', '#1c1008'))
    for x in range(0, W, 90):
        T.forma(lambda d, p: p.ret(x + 2, -5, 86, H + 10, 3), var('#5a3a22'), var('#2a180c'), relevo=5, grao=.4, cel=5)
    for y in (96, 590):
        T.forma(lambda d, p: p.ret(-5, y, W + 10, 16), '#8a5a34', '#3a200c', relevo=6, grao=.35, cel=4, **O)
        x = 20.0
        while x < W - 60:
            w, h = U.uniform(44, 110), U.uniform(38, 80)
            c = ['#6a4a30', '#3a4a48', '#5a3030', '#6a6048'][int(U.integers(4))]
            T.forma(lambda d, p: p.ret(x, y - h, w, h, 10), var(c), var(c, .45), relevo=9, grao=.35, cel=5, **O)
            T.forma(lambda d, p: p.oval(x + w * .32, y - h * .52, min(w, h) * .22), '#1c1410', '#0a0806', relevo=4)
            for k in range(3):
                T.forma(lambda d, p: p.ret(x + w * .6, y - h * (.75 - k * .16), w * .28, 3, 1), '#d8b870', relevo=0, alfa=.7)
            x += w + U.uniform(14, 60)
    T.brilho(450, 60, 260, '#ffb860', .35)
    escurece(T, .62)
    T.salva(PASTA, 'oficina', 72)


if __name__ == '__main__':
    import sys
    for n, f in enumerate((observatorio, salao, biblioteca, camara, veu, papeis, cortica, atelie, bunker, oficina)):
        if len(sys.argv) > 1 and f.__name__ not in sys.argv[1:]:
            continue
        U.bit_generator.state = np.random.default_rng(700 + n).bit_generator.state
        f()
        print(f.__name__)
