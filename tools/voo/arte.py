"""Voo Além do Véu -> assets/voo/*.webp (pintura própria)   python tools/voo/arte.py
Sete céus (índice 6 = Infinito): fundo, duas camadas que correm, colunas, capitéis e chão; asas e morcego."""
import os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'voo')
W, H, FL, PW = 480, 640, 600, 66
hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))
O = dict(borda=1.4, cborda='#0c0616')
#      céu, longe, perto, coluna clara, coluna escura, beirada
C = [(('#1c1044', '#5a2460', '#c8566a', '#ffb468'), '#7a3458', '#3a1434', '#a8566a', '#2a0e1c', '#ffc080'),
     (('#04070f', '#142234', '#36506a'), '#22354c', '#0e1826', '#5a7298', '#101826', '#9ad0ff'),
     (('#0c1428', '#34487c', '#9ab8e4', '#34487c'), '#6a86c0', '#2c3c6c', '#a8c4ee', '#28406c', '#e4f0ff'),
     (('#050309', '#140a22', '#2c1038', '#10061a'), '#2a1440', '#140822', '#6a4a8c', '#140a20', '#b080f0'),
     (('#2a1404', '#7a4410', '#d89a38', '#ffe4a0'), '#a86c24', '#5a3408', '#d8ac62', '#5a3c12', '#ffd36b'),
     (('#020104', '#0c0814', '#181022'), '#14101e', '#07050c', '#443262', '#0c0814', '#b48cff'),
     (('#06041a', '#1c1048', '#4a2270', '#1a0c30'), '#36205e', '#180c30', '#5c3c94', '#1a0e30', '#b48cff')]


def fundo(i):
    ceus, longe, perto, a, b, lip = C[i]
    T = Tela(W, H, 1)
    T.ceu(ceus)
    if i in (0, 4):
        x, y = (340, 430) if i == 0 else (240, 90)
        T.brilho(x, y, 220, '#fff0b8', .65)
        T.forma(lambda d, p: p.oval(x, y, 46), '#fffbe0', '#ffd080', relevo=10, grao=.06)
    if i in (2, 3, 5, 6):
        for _ in range([0, 0, 90, 20, 0, 30, 150][i]):
            T.brilho(RNG.uniform(0, W), RNG.uniform(0, H * .8), RNG.choice([1.4, 2, 3.4], p=[.6, .3, .1]), '#ffffff', RNG.uniform(.4, 1))
    if i in (2, 3, 6):
        x, y, r = {2: (370, 110, 36), 3: (100, 130, 30), 6: (370, 130, 34)}[i]
        T.brilho(x, y, r * 3.4, lip, .45)
        T.forma(lambda d, p: p.oval(x, y, r), '#fff8ff', hexa(P.mix('#ffffff', lip, .6)), relevo=r * .35, grao=.2, cel=10)
    T.nuvens(hexa(P.cor(ceus[-2]) * 1.35), 20, H * .75, .52 if i in (1, 3) else .47, .6 if i == 1 else .4, 200, ceus[0] if i == 1 else None)
    T.salva(PASTA, 'fundo%d' % i, 84)


def camada(i, n):
    ceus, longe, perto, a, b, lip = C[i]
    c = [longe, perto][n]
    c1, c2, cf = hexa(P.cor(c) * 1.2), hexa(P.cor(c) * .7), hexa(P.cor(c) * 1.5 + .03)
    T = Tela(W, H, 2, ciclo=True)
    chao = FL + 10
    base = [120, 70][n]
    if i == 0:      # telhados
        for k in range(9):
            x, w, h = (k + RNG.uniform(.2, .8)) * W / 9, RNG.uniform(18, 34), base + RNG.uniform(10, 100)
            T.forma(lambda d, p: p.ret(x - w, chao - h, 2 * w, h + 40), c1, c2, relevo=5, cel=16)
            T.forma(lambda d, p: p.poli([(x - w * 1.3, chao - h + 5), (x, chao - h - w * 1.3), (x + w * 1.3, chao - h + 5)]), cf, c2, relevo=4)
            for _ in range(int(h // 40)):
                wx, wy = x + RNG.uniform(-w * .6, w * .4), chao - h + RNG.uniform(14, h - 20)
                T.forma(lambda d, p: p.ret(wx, wy, 6, 9, 2), '#ffd27a' if n else hexa(P.mix('#ffd27a', c, .5)), relevo=0, grao=0)
    elif i in (1, 3):   # penhascos e estalactites
        xs = np.arange(-4, W + 12, 12)
        ys = chao - base - 40 * np.sin(xs / W * 6 * np.pi + n) - RNG.uniform(0, 40, len(xs))
        T.forma(lambda d, p: p.poli(list(zip(xs, ys)) + [(W + 12, H + 20), (-4, H + 20)]), c1, c2, relevo=7, grao=.2, cel=14)
        for k in range(8):
            x, h, w = (k + RNG.uniform(.1, .9)) * W / 8, RNG.uniform(30, [150, 100][n]), RNG.uniform(10, 24)
            T.forma(lambda d, p: p.poli([(x - w, -10), (x - w * .25, h * .6), (x + 2, h), (x + w * .4, h * .5), (x + w, -10)]), c1, c2, relevo=5, grao=.2, cel=10)
    elif i == 2:    # espelhos e cristais
        for k in range(6):
            x, w, h = (k + RNG.uniform(.2, .8)) * W / 6, RNG.uniform(14, 26), base + RNG.uniform(20, 120)
            T.forma(lambda d, p: p.poli([(x - w, chao + 20), (x - w * .7, chao - h * .75), (x, chao - h), (x + w * .1, chao + 20)]), cf, c1, relevo=2, luz=.4)
            T.forma(lambda d, p: p.poli([(x + w * .1, chao + 20), (x, chao - h), (x + w * .8, chao - h * .7), (x + w, chao + 20)]), c1, c2, relevo=2)
    elif i == 4:    # colunatas douradas
        for k in range(5):
            x, h, w = (k + .5) * W / 5 + RNG.uniform(-20, 20), base + RNG.uniform(50, 170), 10 + n * 4
            T.forma(lambda d, p: p.ret(x - w, chao - h, 2 * w, h + 30, 3), cf, c2, relevo=w * .7, luz=.3, sombra=.45)
            for dy, q in ((0, 1.7), (10, 1.35)):
                T.forma(lambda d, p: p.ret(x - w * q, chao - h - 12 + dy, 2 * w * q, 9, 2), cf, c2, relevo=3)
    else:           # torres e pinheiros na névoa
        for k in range(10):
            x, h = (k + RNG.uniform(.2, .8)) * W / 10, base + RNG.uniform(0, 110)
            for j in range(4):
                y, w = chao - h + j * h * .2, 10 + j * 7
                T.forma(lambda d, p: p.poli([(x - w, y + h * .3), (x, y), (x + w, y + h * .3)]), c1, c2, relevo=4, grao=.2, cel=8)
            T.forma(lambda d, p: p.ret(x - 3, chao - h * .25, 6, h * .3), c2, relevo=0)
    T.neblina(ceus[-1] if i != 2 else ceus[2], FL - 200, 0, [.45, .18][n])
    T.salva(PASTA, 'c%d_%d' % (i, n), 82)


def colunas(i):
    ceus, longe, perto, a, b, lip = C[i]
    for mv in (0, 1):
        beira = '#ff9ad5' if mv else lip
        T = Tela(PW, 640, 2)
        T.forma(lambda d, p: p.ret(-4, -4, PW + 8, 650), a, b, relevo=0, grao=.14, cel=10)
        for k, y in enumerate(range(0, 640, 30)):       # blocos
            corte = [(0, PW)] if k % 2 == 0 else [(0, 30), (30, 36)]
            for x, w in corte:
                T.forma(lambda d, p: p.ret(x + 1.5, y + 1.5, w - 3, 27, 5), a, b, relevo=4, luz=.24, sombra=.45, grao=.2, cel=7)
        x = np.linspace(-1, 1, T.W)[None, :, None]      # volume de cilindro
        T.rgb = T.rgb * (1.18 - .72 * (x + .25) ** 2).clip(.35, 1.2)
        for y in range(40, 640, 96):
            T.forma(lambda d, p: p.ret(0, y, PW, 10), hexa(P.mix(beira, b, .35)), hexa(P.mix(beira, '#000000', .6)), relevo=3, luz=.5)
        for y in range(88, 640, 96):
            cx = PW / 2
            T.brilho(cx, y, 20, beira, .45)
            if i == 0:
                T.forma(lambda d, p: (p.oval(cx, y - 6, 8), p.ret(cx - 8, y - 6, 16, 18)), '#ffe0a0', '#e88a30', relevo=3, **O)
            elif i == 3:
                for s in (-1, 1):
                    T.forma(lambda d, p: p.oval(cx + s * 8, y, 4.4, 3), '#ffd0d8', '#ff2a4a', relevo=1.5)
            else:
                T.forma(lambda d, p: p.poli([(cx, y - 16), (cx + 9, y), (cx, y + 16), (cx - 9, y)]), '#ffffff', beira, relevo=3, luz=.5, **O)
        if mv:
            for y in range(18, 640, 48):
                for x0, s in ((7, -1), (PW - 23, 1)):
                    T.forma(lambda d, p: p.linha([(x0, y - s * 3), (x0 + 8, y + s * 4), (x0 + 16, y - s * 3)], 2.6), '#ff9ad5', relevo=0)
        T.forma(lambda d, p: p.ret(-1, -2, 3.4, 644), beira, relevo=0, grao=0)
        T.forma(lambda d, p: p.ret(PW - 2.4, -2, 3.4, 644), beira, relevo=0, grao=0, alfa=.65)
        T.salva(PASTA, 'col%d_%d' % (i, mv), 86)
        T = Tela(PW + 16, 16, 4)
        T.forma(lambda d, p: p.ret(1, 1, PW + 14, 14, 4), hexa(P.mix(beira, '#ffffff', .5)), hexa(P.mix(beira, '#000000', .55)), relevo=4, luz=.5, sombra=.5, grao=.1, **O)
        for x in range(13, PW + 8, 13):
            T.forma(lambda d, p: p.ret(x, 7, 5, 4, 1), hexa(P.mix(beira, '#000000', .6)), relevo=1)
        T.salva(PASTA, 'cap%d_%d' % (i, mv), 90)
    T = Tela(480, 40, 3)
    T.forma(lambda d, p: p.ret(-6, 2, 492, 48), a, b, relevo=0, grao=.18, cel=8)
    for j, (y, h) in enumerate(((7, 16), (25, 18))):
        for k in range(11):
            x = k * 48 - 24 * j
            T.forma(lambda d, p: p.ret(x + 1.5, y, 45, h - 2, 4), a, b, relevo=3, grao=.2, cel=6)
    T.forma(lambda d, p: p.ret(-6, 0, 492, 6), hexa(P.mix(lip, '#ffffff', .3)), hexa(P.mix(lip, b, .6)), relevo=2, luz=.5, grao=.1)
    T.salva(PASTA, 'chao%d' % i, 86)


def bichos():
    for q in range(6):
        f = np.sin(q / 6 * 2 * np.pi)
        T = Tela(96, 64, 4)                              # asas do Perseus
        c, y = 48, 34
        for s in (-1, 1):
            tx, ty = c + s * 45, y - 6 - f * 20
            pts = [(c + s * 8, y - 6), (c + s * 26, y - 20 - f * 12), (tx, ty), (c + s * 38, ty + 14), (c + s * 30, ty + 15 + f * 3), (c + s * 24, y + 9), (c + s * 15, y + 6), (c + s * 8, y + 5)]
            T.forma(lambda d, p: p.poli(pts), '#a87ae0', '#3a1a68', relevo=4, luz=.4, grao=.12, cel=6, **O)
            for j in (2, 3, 4):
                T.forma(lambda d, p: p.linha([pts[0], pts[1], pts[j]], 1.6), '#e0c8ff', '#8a5ac0', relevo=0)
        T.salva(PASTA, 'asa%d' % q, 90)
        T = Tela(48, 34, 6)                              # morcego de sombra
        c, y = 24, 18
        for s in (-1, 1):
            pts = [(c + s * 4, y - 3), (c + s * 12, y - 8 - f * 6), (c + s * 23, y - 6 - f * 11), (c + s * 19, y + 1 - f * 5), (c + s * 14, y - f * 3), (c + s * 10, y + 6), (c + s * 4, y + 3)]
            T.forma(lambda d, p: p.poli(pts), '#6a3a9a', '#180828', relevo=2, **O)
        T.forma(lambda d, p: (p.oval(c, y + 1, 7.4, 9), p.poli([(c - 6, y - 4), (c - 6, y - 13), (c - 1, y - 7)]), p.poli([(c + 6, y - 4), (c + 6, y - 13), (c + 1, y - 7)])), '#6a408a', '#12061e', relevo=5, luz=.35, grao=.18, cel=4, **O)
        for s in (-1, 1):
            T.brilho(c + s * 3, y - 1, 5, '#ff4a5a', .85)
            T.forma(lambda d, p: p.oval(c + s * 3, y - 1, 2, 1.5), '#ffd0d4', '#ff3a4a', relevo=0)
        T.salva(PASTA, 'morcego%d' % q, 92)


if __name__ == '__main__':
    for i in range(7):
        RNG.bit_generator.state = np.random.default_rng(80 + i).bit_generator.state
        fundo(i)
        camada(i, 0)
        camada(i, 1)
        colunas(i)
        print('céu', i)
    bichos()
