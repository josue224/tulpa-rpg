"""Taverna do Perseus -> assets/taverna: o salão com a cozinha e a porta, as mesas, os fregueses e os pratos.

    OMP_NUM_THREADS=1 python tools/taverna/arte.py
Mesma projeção da Vila: (x, altura, z) cai em (x, z - altura). Tudo em dobro da tela do jogo (480x640).
"""
import os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(RAIZ, 'tools', 'vila'))
import arte as A
from arte import B, E, C, K, T, mat, liso, Mat

SAIDA = os.path.join(RAIZ, 'assets', 'taverna')
madeira = lambda c, e=None: mat(c, e or tuple(int(v * .68) for v in c), 'ruido', 7, rug=.15)
OURO = mat((255, 204, 80), (188, 136, 28), 'ruido', 4, spec=1.0, brilho=50)
PRETO = mat((26, 12, 30), spec=.6, brilho=50)
BRANCO = liso((255, 255, 255), .5, 40)
TINTA = mat((44, 24, 30))


def salva(nome, img, q=88, gama=1.3):
    img = img.copy()
    img[..., :3] = ((img[..., :3] / 255.0) ** gama * 255).astype(np.uint8)
    Image.fromarray(img, 'RGBA' if img.shape[2] == 4 else 'RGB').save(os.path.join(SAIDA, nome + '.webp'), quality=q, method=6)


def varios(a, b, r, m):
    return T(a, b, r, m)


def bg():
    r = np.random.default_rng(7)
    W, H = 960, 1280
    l = [B(W / 2, -10, H / 2, W + 60, 12, H + 60, madeira((60, 36, 24)))]
    tabuas = [madeira(c) for c in ((116, 74, 46), (104, 64, 40), (126, 82, 50), (96, 58, 38))]
    # assoalho: tábuas compridas com juntas alternadas
    for n, z in enumerate(range(292, 1092, 50)):
        x = -((n * 137) % 240)
        while x < W:
            comp = r.uniform(230, 380)
            l.append(B(x + comp / 2, -3, z + 25, comp - 4, 5, 46, tabuas[r.integers(4)], r=None))
            x += comp
    # parede de tijolos da cozinha
    tij = [mat((128, 78, 84), (92, 52, 62), 'ruido', 9), mat((112, 66, 78), (80, 44, 58), 'ruido', 9), mat((140, 90, 88), (104, 62, 66), 'ruido', 9)]
    l.append(B(W / 2, 0, 40, W, 20, 80, mat((48, 30, 42))))
    for n in range(7):
        for x in range(-(n % 2) * 40, W + 40, 80):
            l.append(B(x + 40, 180 - n * 26 - 12, 170, 74, 22, 12, tij[r.integers(3)]))
    l.append(B(W / 2, 90, 152, W, 190, 14, mat((56, 36, 48))))
    # forno no meio
    pedra = mat((150, 132, 128), (108, 92, 94), 'ruido', 10)
    fogo = [Mat((255, 120, 30), emis=1.0), Mat((255, 208, 90), emis=1.0)]
    l += [B(480, 52, 180, 170, 104, 24, pedra), E(480, 104, 180, 85, 40, 14, pedra), B(480, 36, 194, 110, 66, 4, mat((22, 8, 12))), E(480, 70, 193, 55, 26, 4, mat((22, 8, 12)))]
    for x, a, c in ((-30, 34, 0), (-10, 52, 0), (12, 44, 0), (32, 30, 0), (-8, 30, 1), (14, 24, 1)):
        l.append(K(480 + x, 48, 198 + c * 4, 13 - c * 3, a, fogo[c]))
    l += [*T((426, 8, 200), (534, 8, 200), 7, madeira((70, 42, 26))), B(480, 116, 192, 190, 12, 30, madeira((100, 62, 36)))]
    # prateleiras com frascos e panelas penduradas
    cores = [(125, 255, 168), (255, 93, 115), (185, 166, 255), (127, 227, 255), (255, 211, 107), (255, 155, 224)]
    for lado, x0 in enumerate((80, 720)):
        l.append(B(x0 + 80, 72, 188, 250, 9, 26, madeira((122, 80, 50))))
        for i in range(3):
            x = x0 + i * 80
            c = cores[lado * 3 + i]
            vidro = Mat(c, spec=1.4, brilho=80)
            l += [E(x, 100, 192, 22, 22, 18, vidro), C(x, 116, 192, 8, 16, vidro), C(x, 130, 192, 10, 9, madeira((150, 110, 70)))]
    ferro = mat((84, 76, 100), (52, 46, 66), 'ruido', 6, spec=.8, brilho=40)
    for x in (200, 300, 660, 760):
        l += [*T((x, 62, 204), (x, 40, 204), 2.5, ferro), E(x, 24, 204, 24, 20, 14, ferro), B(x, 42, 204, 44, 5, 22, ferro)]
    # balcão com seis tábuas de servir (centros: 58+i*73, 96 na tela do jogo)
    l += [B(W / 2, 22, 250, W - 24, 44, 70, madeira((140, 90, 54))), B(W / 2, 48, 248, W - 8, 10, 82, madeira((190, 134, 82)))]
    for i in range(6):
        x = (58 + i * 73) * 2
        l += [C(x, 53, 261, 52, 5, madeira((110, 68, 42)))]
    for x in range(40, W, 110):
        l.append(B(x, 22, 286, 6, 36, 4, madeira((96, 58, 36))))
    # porta e tapete da fila (embaixo)
    l += [B(W / 2, -2, 1186, W - 20, 6, 180, mat((112, 36, 62), (86, 24, 48), 'ruido', 8)), B(W / 2, 1, 1106, W - 40, 5, 8, OURO), B(W / 2, 1, 1264, W - 40, 5, 8, OURO)]
    for x in (24, W - 24):
        l.append(B(x, 1, 1186, 8, 5, 164, OURO))
    l += [B(W / 2, 8, 1092, W, 16, 12, madeira((74, 44, 28)))]
    # lampiões nas paredes e barris nos cantos
    luz = Mat((255, 200, 100), emis=1.0)
    for z in (420, 690, 960):
        for x in (20, W - 20):
            l += [B(x, 30, z, 16, 6, 20, ferro), E(x, 50, z, 13, 18, 13, luz), B(x, 70, z, 22, 6, 22, ferro)]
    cam = A.Obliqua(0, 0, W, H)
    img = A.render(l, cam, A.luzes(), amb=(112, 92, 118), ss=1.05, ao=8, amostras=2, expo=.74)
    salva('bg', np.asarray(Image.fromarray(img, 'RGB').resize((960, 1280), Image.LANCZOS)), 82, gama=1.75)


def peca(nome, l, w, h, pe, amb=(96, 86, 118), expo=.8, cont=True):
    """caixa w x h com o chão da peça em (w/2, pe)"""
    cam = A.Obliqua(-w / 2, -pe, w, h)
    img = A.render(l, cam, A.luzes(), amb=amb, ss=1.7, ao=7, amostras=3, alfa=True, expo=expo)
    salva(nome, A.contorno(img) if cont else img, 90)


def mesa(lv):
    def f():
        tampo = madeira((186, 124, 72))
        pe = madeira((110, 68, 40))
        enc = [(96, 58, 38), (150, 48, 90), (88, 60, 172)][lv]
        l = [E(0, 40, -50, 40, 30, 10, mat(enc, None, 'ruido', 6)), C(0, 0, -50, 8, 40, pe)]                      # encosto do banco
        l += [C(s * 56, 0, t * 22, 9, 30, pe) for s in (-1, 1) for t in (-1, 1)]
        l += [E(0, 30, 0, 100, 9, 54, pe), E(0, 38, 0, 98, 8, 52, tampo)]
        if lv:
            pano = mat((244, 226, 200) if lv == 1 else (226, 212, 255), None, 'ruido', 4)
            l += [E(0, 45, 0, 58, 3, 31, pano), E(0, 47.5, 0, 46, 2, 24, mat(enc))]
        l += [C(-62, 44, -12, 6, 20, mat((238, 226, 200))), E(-62, 68, -12, 4, 7, 4, Mat((255, 200, 90), emis=1.0))]   # vela
        peca('mesa%d' % lv, l, 224, 180, 124, cont=False)
    return f


def olhos(y, z, dx=11, m=None, r=6.4):
    l = []
    for s in (-1, 1):
        l += [E(s * dx, y, z, r, r * 1.15, 3, BRANCO), E(s * dx, y - 1, z + 2.6, r * .52, r * .62, 2, m or PRETO), E(s * dx - 1.6, y + 1.6, z + 4.4, 1.5, 1.5, 1, BRANCO)]
    return l


def fregues(i, q):
    def f():
        dy = 3 if q else 0
        if i == 0:      # fantasma
            m = Mat((214, 232, 255), spec=.8, brilho=40)
            l = [E(0, 66 + dy, 0, 34, 34, 28, m), C(0, 28 + dy, 0, 33, 40, m)]
            l += [E(x, 22 + dy + (5 if (j + q) % 2 else 0), 10, 10, 13, 12, m) for j, x in enumerate((-23, -8, 8, 23))]
            l += [E(s * 38, 48 + dy, 6, 11, 8, 9, m) for s in (-1, 1)]
            l += olhos(72 + dy, 27, 13, r=7.4) + [E(0, 52 + dy, 28, 6, 8, 3, mat((52, 60, 110)))]
        elif i == 1:    # vampiro
            capa, dentro = mat((46, 18, 52), spec=.3), mat((176, 22, 52), spec=.4)
            pele = mat((226, 214, 236), (204, 190, 220), 'ruido', 5)
            cabelo = mat((30, 14, 40), spec=.9, brilho=40)
            l = [E(0, 28, -6, 44, 34, 22, capa), E(0, 30, 6, 26, 28, 16, mat((60, 24, 44))), K(-30, 44, -2, 13, 40, dentro), K(30, 44, -2, 13, 40, dentro)]
            l += [E(0, 72 + dy, 4, 27, 29, 23, pele), E(0, 90 + dy, -2, 30, 16, 25, cabelo), K(0, 72 + dy, 20, 7, -0 + 24, cabelo) if False else E(0, 92 + dy, 18, 8, 9, 7, cabelo)]
            l += olhos(73 + dy, 26, 10, mat((200, 20, 40)), 5.6)
            l += [E(0, 58 + dy, 26, 9, 3.6, 2, mat((120, 20, 44)))] + [K(s * 4.4, 52 + dy, 27.6, 2.2, 6, BRANCO) for s in (-1, 1)] + [E(s * 5, 40, 22, 5, 5, 3, OURO) for s in (0,)]
        elif i == 2:    # lobisomem
            pelo = mat((150, 100, 62), (104, 66, 40), 'ruido', 5)
            claro = mat((222, 190, 146), (196, 160, 118), 'ruido', 5)
            l = [E(0, 28, 0, 36, 32, 22, pelo), E(0, 26, 14, 20, 20, 12, claro), E(0, 70 + dy, 0, 33, 30, 26, pelo)]
            l += [K(s * 24, 88 + dy, -4, 13, 30, pelo) for s in (-1, 1)] + [K(s * 24, 90 + dy, 4, 6, 18, mat((226, 120, 130))) for s in (-1, 1)]
            l += [E(0, 60 + dy, 23, 17, 13, 12, claro), E(0, 66 + dy, 35, 7, 5, 4, PRETO)] + olhos(78 + dy, 24, 12, mat((200, 130, 10)), 5.8)
            l += [E(s * 33, 40, 10, 11, 10, 10, pelo) for s in (-1, 1)] + [K(s * 5, 50 + dy, 32, 2.2, 6, BRANCO) for s in (-1, 1)]
        elif i == 3:    # bruxa
            veste = mat((94, 52, 150), (64, 32, 108), 'ruido', 7)
            pele = mat((170, 222, 130), (138, 190, 102), 'ruido', 5)
            l = [K(0, 0, 0, 38, 72, veste), E(0, 62 + dy, 6, 25, 24, 21, pele), K(0, 56 + dy, 26, 4.5, 10, pele)]
            l += [E(s * 26, 52 + dy, -2, 10, 22, 10, mat((200, 96, 40), (150, 62, 24), 'ruido', 5)) for s in (-1, 1)]
            l += [E(0, 82 + dy, 0, 46, 5, 30, veste), K(0, 84 + dy, -4, 24, 40, veste), B(0, 90 + dy, 12, 34, 8, 20, mat((40, 20, 60))), B(0, 90 + dy, 23, 11, 10, 3, OURO)]
            l += olhos(66 + dy, 24, 9, mat((60, 20, 90)), 5.4) + [E(0, 50 + dy, 24, 7, 2.6, 2, mat((70, 100, 40)))]
        elif i == 4:    # múmia
            fx = mat((232, 216, 170), (196, 176, 128), 'ruido', 4)
            sombra = mat((150, 130, 90))
            l = [E(0, 28, 0, 31, 34, 22, fx), E(0, 70 + dy, 0, 28, 31, 25, fx)]
            for y, a in ((14, 31), (26, 32), (38, 30), (52 + dy, 24), (88 + dy, 22), (96 + dy, 14)):
                l += T((-a, y, 16), (a, y + 5, 20), 1.6, sombra)
            l += [E(0, 72 + dy, 20, 22, 9, 8, mat((44, 24, 38)))] + [E(s * 9, 72 + dy, 29, 4.4, 5, 2, Mat((255, 214, 90), emis=.9)) for s in (-1, 1)]
            l += [E(s * 32, 38 + (dy if s > 0 else 0), 8, 10, 9, 9, fx) for s in (-1, 1)] + T((30, 60, 10), (42, 40 - dy, 14), 3.5, fx)
        else:           # diabrete
            pele = mat((232, 62, 74), (184, 32, 52), 'ruido', 6, spec=.3)
            chifre = mat((250, 230, 190), (210, 180, 130), 'ruido', 4)
            l = [E(0, 26, 0, 28, 30, 20, pele), E(0, 66 + dy, 0, 31, 28, 25, pele)]
            l += sum((T((s * 16, 86 + dy, 0), (s * 30, 104 + dy, 0), 6, chifre) + [K(s * 30, 102 + dy, 0, 5, 14, chifre)] for s in (-1, 1)), [])
            l += [K(s * 36, 60 + dy, -4, 8, 24, pele) for s in (-1, 1)]
            l += [E(s * 32, 40, -16, 22, 26 - (6 if q else 0), 4, mat((120, 16, 40))) for s in (-1, 1)]
            l += olhos(70 + dy, 23, 12, mat((60, 0, 10)), 6.4) + [E(0, 54 + dy, 23, 12, 5, 3, PRETO)] + [K(s * 6, 52 + dy, 26, 2.4, 6, BRANCO) for s in (-1, 1)]
        peca('freg%d_%d' % (i, q), l, 112, 140, 116, expo=.7)
    return f


def prato(i):
    def f():
        louca = mat((240, 232, 220), (214, 200, 184), 'ruido', 4, spec=.8, brilho=50)
        l = [E(0, 3, 0, 36, 4, 24, louca)]
        if i == 0:
            sopa = Mat((110, 240, 150), spec=.6)
            l += [E(0, 17, 0, 27, 15, 20, madeira((150, 100, 62))), E(0, 29, 0, 24, 4, 17, sopa)] + [E(x, 34, z, a, a, a, sopa) for x, z, a in ((-9, 2, 4), (6, -4, 5), (10, 6, 3))]
        elif i == 1:
            v = Mat((244, 44, 78), spec=1.4, brilho=80)
            l += [E(0, 22, 0, 22, 19, 17, v), C(0, 38, 0, 8, 14, v), C(0, 51, 0, 10, 9, madeira((180, 134, 84))), E(-9, 28, 15, 4, 6, 2, BRANCO)]
        elif i == 2:
            massa = mat((224, 154, 74), (180, 112, 44), 'ruido', 6)
            l += [C(0, 5, 0, 28, 14, massa), E(0, 19, 0, 25, 7, 20, mat((255, 212, 96), (236, 178, 52), 'ruido', 5))]
            l += [E(np.cos(a) * 25, 20, np.sin(a) * 20, 5, 4, 4, massa) for a in np.linspace(0, 2 * np.pi, 13)[:-1]]
            l += [E(-4, 26, 0, 7, 2, 6, Mat((255, 246, 200), spec=.6)), E(0, 27, -1, 5, 2, 5, mat((255, 212, 96)))]
        elif i == 3:
            x = mat((172, 150, 255), (128, 104, 220), 'ruido', 4, spec=1.0, brilho=60)
            l += [C(0, 7, 0, 18, 28, x), E(0, 35, 0, 16, 3, 12, mat((96, 56, 40), spec=.9))]
            l += [E(22 + np.cos(a) * 8, 20 + np.sin(a) * 9, 0, 3, 3, 3, x) for a in np.linspace(-1.5, 1.5, 7)]
            vapor = Mat((236, 232, 255), emis=.8)
            l += [E(x_, y, 0, a, a, a, vapor) for x_, y, a in ((-6, 46, 3), (0, 54, 3.6), (7, 61, 2.6))]
        else:
            p = Mat((120, 220, 250), spec=1.2, brilho=60)
            l += [E(0, 14, 0, 27, 24, 20, p), E(0, 40, 0, 7, 7, 7, Mat((240, 60, 92), spec=1.2, brilho=60))]
            l += [E(x_, y, 19, 2.6, 2.6, 1, BRANCO) for x_, y in ((-12, 20), (9, 25), (14, 12), (-3, 11))]
        peca('prato%d' % i, l, 80, 80, 52, expo=.72)
    return f


PECAS = {'bg': bg, **{'mesa%d' % i: mesa(i) for i in range(3)}, **{'freg%d_%d' % (i, q): fregues(i, q) for i in range(6) for q in (0, 1)},
         **{'prato%d' % i: prato(i) for i in range(5)}}


def faz(n):
    PECAS[n]()
    return n


if __name__ == '__main__':
    os.makedirs(SAIDA, exist_ok=True)
    nomes = sys.argv[1:] or list(PECAS)
    with Pool(min(10, len(nomes))) as p:
        for n in p.imap_unordered(faz, nomes):
            print('ok', n, flush=True)
