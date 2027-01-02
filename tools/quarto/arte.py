"""Quarto do Perseus -> assets/quarto: cenários (bg_*), móveis (it_*), tapetes e papéis de parede

    python tools/quarto/arte.py            tudo
    python tools/quarto/arte.py it_bau     só alguns
Mesma projeção oblíqua da Vila (tools/vila/arte.py): o ponto (x, altura, z) cai em (x, z - altura) nas
coordenadas do quarto (480 x 420). Fundo: parede em z 305 e chão até 420, linha do chão em y = 311.
"""
import os, sys, json
import numpy as np
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFilter

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(RAIZ, 'tools', 'vila'))
import arte as A
from arte import B, E, C, T, K, mat, liso, Mat, OURO, FERRO, MADEIRA, MADEIRA_E, CREME, BRANCO, PEDRA, PEDRA_C, FOLHA

SAIDA = os.path.join(RAIZ, 'assets', 'quarto')
H0, PAREDE = 311, 306


def neon(c, f=.9):
    return Mat(c, emis=f)


def D(x, y, z, r, h, m, **k):
    """disco de frente (cilindro deitado no eixo z)"""
    return A.cil(A.U(x, y, z), r / 100, h / 100, m, r=A.rot(A.PI / 2), **k)


def W(x, sy, dz=0):
    """ponto na parede que aparece em (x, sy): devolve (x, altura, z)"""
    return x, PAREDE + dz - sy, PAREDE + dz


# ====================================================================== cenários
def sala(parede, chao, rodape=None, z0=PAREDE):
    l = [B(240, H0 / 2 + 20, 298, 540, H0 + 70, 14, parede), B(240, -6, 370, 540, 10, 150, chao)]
    if rodape:
        l += [B(240, 7, 307, 540, 14, 8, rodape)]
    return l


def tabuas(m, junta, passo=40):
    return [B(240 + 0, -.6, 370, 540, 1, 1.6, junta)] + [B(x, -.6, 370, 1.6, 1, 130, junta) for x in range(8, 480, passo)]


def janela(x, sy, w, h, ceu, moldura=MADEIRA, lua=True):
    cx, y, z = W(x + w / 2, sy + h / 2)
    l = [B(cx, y, z + 1, w, h, 3, neon(ceu, .7))]
    if lua:
        l += [E(cx + w * .17, y + h * .16, z + 4, 12, 12, 2, neon((255, 244, 200), .95), sombra=False),
              E(cx + w * .22, y + h * .2, z + 6, 10.5, 10.5, 1.5, neon(ceu, .7), sombra=False)]
        l += [E(cx - w * .3 + i * 13, y + h * (.28 - (i % 3) * .17), z + 4, 1.4, 1.4, 1, neon((255, 255, 255), .9), sombra=False) for i in range(4)]
    for s in (-1, 1):
        l += [B(cx + s * (w / 2 + 3), y, z + 5, 7, h + 10, 9, moldura), B(cx, y + s * (h / 2 + 2), z + 5, w + 12, 7, 9, moldura)]
    l += [B(cx, y, z + 4, 4, h, 4, moldura), B(cx, y, z + 4, w, 4, 4, moldura), B(cx, y - h / 2 - 8, z + 8, w + 26, 7, 18, moldura)]
    return l


def bg_quarto(noite, rng):
    l = sala(mat((112, 70, 118), (96, 58, 104), 'listra', 12), mat((140, 88, 62), (100, 60, 42), 'madeira', 5), MADEIRA_E)
    l += tabuas(None, mat((70, 40, 28)), 48) + janela(300, 40, 120, 96, (46, 66, 128))
    cort = mat((190, 70, 110), (140, 44, 80), 'listra', 30)
    for x in (286, 434):
        for i in range(3):
            l += [C(x + (i - 1) * 7, 305 - 98, 316, 6, 132, cort)]
        l += [B(x, 305 - 128, 322, 26, 8, 8, OURO)]
    l += [B(360, 305 - 26, 318, 190, 5, 5, OURO)]
    l += [C(214, 1, 361, 150, 3, mat((150, 58, 104), (120, 40, 84), 'ruido', 14), rz=27), C(214, 2.6, 361, 130, 2, mat((184, 96, 140)), rz=21),
          C(214, 3.6, 361, 122, 2, mat((142, 54, 100), (118, 42, 86), 'ruido', 14), rz=18)]
    return l


def livros(x0, x1, sy, rng, prof=14):
    cores = ((158, 50, 50), (48, 86, 142), (52, 118, 70), (160, 124, 48), (108, 50, 124), (170, 92, 52), (60, 62, 74))
    l, x = [], x0
    while x < x1:
        w, h = rng.uniform(8, 15), rng.uniform(34, 52)
        if rng.random() < .07:
            x += 14
            continue
        c = cores[int(rng.integers(len(cores)))]
        cx, y, z = W(x + w / 2, sy - h / 2, 6)
        l += [B(cx, y, z, w - 1, h, prof, mat(c, None, 'ruido', 10)), B(cx, y + h * .24, z + prof / 2, w - 3, 3, 1, OURO, sombra=False)]
        x += w
    return l


def bg_biblioteca(noite, rng):
    fundo = mat((74, 44, 30), (52, 30, 20), 'madeira', 7)
    l = sala(fundo, mat((110, 62, 44), (80, 44, 30), 'madeira', 5), MADEIRA_E) + tabuas(None, mat((52, 28, 18)), 44)
    for s in range(4):
        sy = 78 + s * 72
        x, y, z = W(240, sy + 5, 10)
        l += [B(x, y, z, 500, 10, 30, MADEIRA)] + livros(6, 474, sy, rng)
    for x in (2, 240, 478):
        l += [B(x, 150, 318, 14, 320, 26, MADEIRA_E)]
    l += [B(45, 20, 333, 14, 40, 14, CREME), C(45, 2, 333, 13, 4, OURO)]
    l += [C(214, 1.5, 361, 140, 3, mat((120, 36, 40), (90, 24, 30), 'ruido', 14), rz=26), C(214, 3, 361, 112, 2, mat((168, 122, 60), None, 'ruido', 14), rz=19),
          C(214, 4, 361, 104, 2, mat((100, 30, 38), (80, 20, 28), 'ruido', 14), rz=16)]
    return l


def bg_laboratorio(noite, rng):
    az = mat((44, 88, 78), (36, 74, 66), 'ruido', 4, spec=.3)
    l = sala(az, mat((64, 88, 82), (48, 70, 66), 'ruido', 6), FERRO)
    l += [B(x, 180, 305.4, 1.4, 300, 1, mat((30, 60, 54))) for x in range(0, 481, 32)]
    l += [B(240, H0 - sy, 305.4, 500, 1.4, 1, mat((30, 60, 54))) for sy in range(20, 300, 32)]
    l += [B(x, -.6, 370, 1.6, 1, 130, mat((36, 54, 50))) for x in range(20, 480, 56)] + [B(240, -.6, 364, 540, 1, 1.6, mat((36, 54, 50)))]
    # bancada e vidraria
    l += [B(92, 36, 322, 150, 8, 34, mat((150, 160, 170), (120, 130, 142), 'ruido', 8, spec=.4)), B(30, 17, 322, 8, 34, 26, FERRO), B(154, 17, 322, 8, 34, 26, FERRO)]
    for x, c in ((50, (95, 214, 255)), (92, (255, 90, 158)), (130, (155, 255, 107))):
        l += [E(x, 55, 326, 17, 15, 17, neon(c, .55)), C(x, 76, 326, 6, 28, liso((200, 232, 240), .9, 80)), C(x, 91, 326, 8, 4, BRANCO)]
    # canos e painel
    for a, b in (((470, 300), (470, 130)), ((470, 130), (420, 100)), ((420, 100), (250, 100)), ((250, 100), (250, -10))):
        l += T((a[0], H0 - a[1], 314), (b[0], H0 - b[1], 314), 6, mat((176, 120, 70), None, 'ruido', 6, spec=.6))
    x, y, z = W(180, 88)
    l += [B(x, y, z + 5, 96, 62, 10, mat((70, 78, 92), None, 'ruido', 7)), B(x - 8, y + 6, z + 11, 60, 34, 2, neon((60, 220, 160), .6), sombra=False)]
    l += [E(x + 34, y + 14 - i * 16, z + 11, 5, 5, 3, neon(c, .9), sombra=False) for i, c in enumerate(((255, 80, 90), (255, 200, 60), (90, 220, 120)))]
    return l


def bg_astral(noite, rng):
    rocha = mat((104, 82, 150), (70, 52, 108), 'ruido', 10, rug=.6)
    l = [C(226, -8, 372, 196, 16, mat((128, 104, 178), (100, 78, 146), 'ruido', 8, rug=.3), rz=52)]
    for i in range(46):
        u = rng.random()
        r = 186 * (1 - u * .82)
        a = rng.uniform(0, 6.28)
        s = rng.uniform(16, 36) * (1 - u * .4)
        l += [E(226 + np.cos(a) * r * rng.random() ** .3, -20 - u * 82, 372 + np.sin(a) * 40 * (1 - u), s * 1.3, s * .7, s * .8, rocha)]
    l += [C(226, 1.4, 361, 158, 2, mat((168, 148, 214), None, 'ruido', 8), rz=30), C(226, 2.4, 361, 118, 2, mat((116, 94, 164)), rz=21)]
    for x, h, z, c in ((60, 40, 372, (127, 227, 255)), (82, 24, 384, (197, 139, 255)), (390, 34, 366, (255, 143, 177)), (372, 18, 388, (127, 227, 255))):
        l += [K(x, 2, z, 11, h, neon(c, .65))]
    return l


def bg_dojo(noite, rng):
    l = sala(mat((238, 220, 180), (222, 202, 160), 'reboco', 3), mat((196, 168, 102), (168, 140, 82), 'listra', 46), MADEIRA_E)
    l += [B(x, 160, 310, 9, 330, 8, MADEIRA_E) for x in range(0, 481, 80)] + [B(240, H0 - sy, 309, 500, 5, 6, MADEIRA_E) for sy in range(20, 230, 70)]
    x, y, z = W(372, 86)
    l += [D(x, y, z + 5, 36, 2, mat((190, 48, 42), None, 'ruido', 5))]
    l += [B(x, -.4, 370, 4, 1.4, 130, mat((84, 62, 34))) for x in range(0, 481, 96)] + [B(240, -.4, 365, 540, 1.4, 3, mat((84, 62, 34)))]
    for x in (26, 456):
        l += [C(x, 14, 340, 12, 28, mat((60, 70, 110))), *T((x, 24, 340), (x - 8, 74, 340), 2.4, MADEIRA_E), *T((x, 24, 340), (x + 9, 62, 340), 2, MADEIRA_E)]
        l += [E(x - 8 + rng.uniform(-9, 9), 74 + rng.uniform(-8, 10), 342, 5, 5, 5, liso((250, 170, 190), .2)) for _ in range(9)]
    return l


def bg_navio(noite, rng):
    ceu = mat((110, 178, 226), (150, 204, 240), 'ruido', 1.2)
    l = sala(neon((104, 172, 224), .72), mat((150, 94, 56), (104, 62, 36), 'madeira', 5))
    l += [B(240, -.4, 311 + i * 18, 540, 1.6, 2, mat((70, 40, 24))) for i in range(7)]
    # mar e nuvens ao fundo
    l += [B(240, 30, 306, 540, 86, 2, neon((34, 92, 150), .85))]
    for cx, sy in ((320, 70), (420, 116), (34, 40)):
        x, y, z = W(cx, sy)
        l += [E(x + d, y + h, z + 2, r, r * .62, 3, neon((238, 246, 255), .8), sombra=False) for d, h, r in ((-18, 0, 16), (2, 7, 22), (24, 0, 15))]
    # mastro, verga e vela
    l += [C(66, 160, 314, 7, 320, MADEIRA_E), *T(W(20, 36, 12), W(216, 36, 12), 5, MADEIRA)]
    pano = mat((244, 234, 210), (222, 208, 180), 'ruido', 5)
    for i in range(11):
        sy = 44 + i * 10
        larg = 132 * (1 - i / 12)
        x, y, z = W(74 + larg / 2, sy)
        l += [B(x, y, z + 8 + np.sin(i / 11 * 3.14) * 4, larg, 10.6, 3, pano)]
    # amurada
    l += [B(240, 40, 318, 540, 10, 16, MADEIRA)] + [C(x, 18, 318, 5, 36, MADEIRA_E) for x in range(12, 480, 40)]
    x, y, z = W(66, 18)
    l += [B(x + 24, y, z + 10, 42, 22, 2, mat((26, 22, 34))), E(x + 24, y + 2, z + 13, 6, 6, 2, BRANCO)]
    return l


def bg_observatorio(noite, rng):
    l = sala(mat((44, 48, 82), (32, 36, 64), 'ruido', 6), mat((60, 48, 78), (44, 34, 58), 'madeira', 5), OURO)
    x, y, z = W(240, 150)
    l += [E(x, y, z + 2, 216, 146, 3, neon((18, 26, 66), .95))]
    for i in range(90):
        a, r = rng.uniform(0, 6.28), rng.random() ** .5
        l += [E(x + np.cos(a) * r * 200, y + np.sin(a) * r * 134, z + 6, *[rng.uniform(.8, 2.2)] * 2, 1,
                neon((255, 255, 255) if i % 6 else (255, 211, 107), .95), sombra=False)]
    px, py, pz = W(120, 80)
    l += [E(px, py, pz + 8, 19, 19, 6, liso((200, 176, 255), .3)), E(px, py, pz + 10, 33, 5, 3, neon((255, 211, 107), .6), r=A.rot(0, 0, .4))]
    ouro = mat((150, 126, 70), (112, 92, 50), 'ruido', 6, spec=.6)
    ang = np.linspace(0, 6.28, 49)
    for a, b in zip(ang, ang[1:]):
        l += T((x + np.cos(a) * 220, y + np.sin(a) * 150, z + 8), (x + np.cos(b) * 220, y + np.sin(b) * 150, z + 8), 6, ouro)
    l += T((240, H0 + 4, z + 9), (240, 10, z + 9), 2.6, ouro)
    l += [C(214, 1.4, 361, 130, 3, mat((90, 70, 130), None, 'ruido', 10), rz=24), C(214, 3, 361, 108, 2, mat((62, 48, 100)), rz=18)]
    return l


def bg_cafeteria(noite, rng):
    l = sala(mat((96, 60, 50), (80, 48, 40), 'ruido', 6), mat((112, 70, 48), (80, 48, 32), 'madeira', 5))
    for j in range(0, 16):
        sy = j * 22 + 10
        for i in range((j % 2) * -24, 500, 48):
            c = (148, 88, 70) if (i + j * 7) % 5 else (132, 76, 60)
            x, y, z = W(i + 23, sy)
            l += [B(x, y, z + 1.5, 44, 19, 3, mat(c, None, 'ruido', 12, rug=.2))]
    x, y, z = W(365, 94)
    l += [B(x, y, z + 6, 134, 104, 5, mat((30, 48, 38), (24, 40, 32), 'ruido', 5))]
    for s in (-1, 1):
        l += [B(x + s * 69, y, z + 8, 8, 112, 10, MADEIRA), B(x, y + s * 54, z + 8, 146, 8, 10, MADEIRA)]
    for lx in (60, 150):
        l += [C(lx, H0 - 20, 330, 1.6, 66, FERRO), K(lx, H0 - 72, 330, 24, 20, mat((236, 170, 70), None, 'ruido', 6, spec=.5)),
              E(lx, H0 - 74, 330, 9, 8, 9, neon((255, 230, 160), 1.0), sombra=False)]
    l += [B(240, -.5, 365, 540, 1.2, 2, mat((60, 36, 24)))] + [B(x, -.5, 370, 1.6, 1.2, 130, mat((60, 36, 24))) for x in range(8, 480, 44)]
    l += [B(240, 12, 312, 540, 24, 12, mat((90, 56, 36), (64, 38, 24), 'madeira', 6)), B(240, 26, 314, 540, 7, 18, mat((186, 138, 92), None, 'madeira', 6, spec=.4))]
    return l


def bg_telhado(noite, rng):
    telha = mat((104, 74, 96), (78, 52, 72), 'ruido', 8, spec=.25)
    l = [B(240, 180, 292, 540, 420, 8, neon((30, 28, 66), 1.0)), B(240, -6, 370, 540, 10, 150, mat((60, 42, 54), None, 'ruido', 8))]
    x, y, z = 86, H0 - 70 + 0, 299
    l += [E(x, y, z, 30, 30, 3, neon((244, 236, 208), .95), sombra=False), E(x + 12, y + 8, z + 5, 26, 26, 2, neon((30, 28, 66), 1.0), sombra=False)]
    for i in range(9):
        bx, bh = i * 56 - 10, 90 + (i * 67) % 130
        l += [B(bx + 24, bh / 2, 301, 48, bh, 6, neon((22, 20, 46) if i % 2 else (28, 24, 56), 1.0))]
        for r in range(0, int(bh) - 20, 22):
            for c in range(2):
                if (i + r + c) % 5 == 0:
                    l += [B(bx + 13 + c * 18, bh - 16 - r, 305, 8, 10, 1, neon((255, 211, 107), .95), sombra=False)]
    for j in range(8):
        for i in range((j % 2) * -15, 500, 30):
            l += [C(i + 15, j * .4, 316 + j * 14, 15.5, 4, telha, rz=11)]
    l += [B(420, 30, 322, 34, 60, 22, mat((150, 74, 60), (112, 52, 44), 'ruido', 10)), B(420, 63, 322, 42, 8, 30, PEDRA)]
    return l


CENARIOS = ['quarto', 'biblioteca', 'laboratorio', 'astral', 'dojo', 'navio', 'observatorio', 'cafeteria', 'telhado']
# luz de cada cenário: (ambiente, sol)
CLIMA = {'quarto': ((96, 78, 132), 1.05), 'biblioteca': ((112, 82, 96), .95), 'laboratorio': ((82, 120, 130), 1.0), 'astral': ((110, 90, 170), 1.15),
         'dojo': ((112, 104, 130), 1.1), 'navio': ((110, 120, 160), 1.2), 'observatorio': ((84, 88, 150), .95), 'cafeteria': ((116, 84, 96), 1.0), 'telhado': ((90, 92, 160), .85)}


# ====================================================================== móveis (coordenadas do quarto)
def vaso(x, sy, c=(168, 82, 44), r=16):
    m = mat(c, None, 'ruido', 8)
    return [C(x, 10, sy, r * .82, 20, m), C(x, 22, sy, r, 6, m), C(x, 25, sy, r * .82, 2, A.TERRA)]


def it_poltrona(n, r):
    v = mat((150, 38, 70), (112, 24, 52), 'ruido', 14)
    v2 = mat((178, 58, 92), (140, 40, 70), 'ruido', 14)
    z = 338
    return [B(49, 44, z - 16, 60, 58, 14, v), E(49, 72, z - 16, 30, 12, 8, v), B(49, 20, z, 58, 20, 34, v), B(49, 34, z + 2, 48, 12, 32, v2),
            *[C(x, 30, z + 2, 10, 36, v2) for x in (17, 81)], *[E(x, 49, z + 2, 11, 8, 18, v2) for x in (17, 81)],
            *[C(x, 4, z + 10, 4, 9, MADEIRA_E) for x in (24, 74)], E(49, 56, z - 8, 3, 3, 3, OURO)]


def it_lareira(n, r):
    p = mat((132, 114, 112), (98, 82, 84), 'ruido', 9, rug=.3)
    z = 334
    l = []
    for j in range(5):
        for i, x in enumerate((20, 84)):
            l += [B(x + (j % 2) * (1 if i else -1), 9 + j * 17, z, 22, 16, 28, p)]
    l += [B(52, 46, z - 13, 52, 92, 6, mat((30, 16, 14))), B(52, 92, z + 2, 92, 16, 32, p), B(52, 104, z + 4, 102, 9, 38, PEDRA_C),
          B(52, 4, z + 10, 98, 8, 30, PEDRA)]
    for a, b in (((30, 10), (72, 22)), ((30, 22), (72, 10))):
        l += T((a[0], a[1], z + 4), (b[0], b[1], z + 4), 5, MADEIRA_E)
    l += [C(26, 118, z + 4, 4, 18, OURO), C(82, 115, z + 4, 6, 12, mat((70, 110, 160)))]
    return l


def it_escrivaninha(n, r):
    z = 396
    return [B(416, 40, z, 110, 9, 44, MADEIRA), *[B(x, 18, z + dz, 8, 38, 8, MADEIRA_E) for x in (367, 465) for dz in (-15, 15)],
            B(448, 30, z + 6, 32, 14, 30, MADEIRA), E(448, 30, z + 23, 3, 3, 3, OURO),
            B(394, 46, z + 4, 40, 2, 28, mat((238, 226, 190), (214, 196, 150), 'ruido', 8), r=A.rot(0, .2)),
            D(434, 48, z + 10, 11, 3, OURO), D(434, 48, z + 12, 8, 2, neon((176, 224, 255), .5)), *T((440, 46, z + 14), (452, 46, z + 20), 2.6, MADEIRA_E),
            C(456, 53, z - 8, 7, 16, BRANCO), C(456, 61, z - 8, 5.6, 2, mat((86, 52, 30)))]


def it_bau(n, r):
    z = 402
    m = mat((140, 88, 40), (100, 60, 26), 'madeira', 6)
    return [B(441, 13, z, 60, 26, 30, m), A.cil(A.U(441, 26, z), .15, .6, m, r=A.rot(0, 0, A.PI / 2)),
            *[B(x, 14, z + .6, 7, 30, 31, OURO) for x in (421, 461)], *[A.cil(A.U(x, 26, z), .158, .07, OURO, r=A.rot(0, 0, A.PI / 2)) for x in (421, 461)],
            B(441, 22, z + 16, 12, 12, 3, OURO), E(441, 20, z + 18, 2.4, 3.4, 2, FERRO)]


def it_pocoes(n, r):
    x, y, z = W(424, 192, 12)
    l = [B(x, y, z, 98, 8, 22, MADEIRA), *[B(x + s * 38, y - 10, z - 5, 6, 16, 12, MADEIRA_E) for s in (-1, 1)]]
    for i, (c, px) in enumerate((((95, 214, 255), 388), ((255, 90, 158), 414), ((155, 255, 107), 440), ((197, 139, 255), 462))):
        h = (i % 2) * 5
        l += [E(px, y + 15, z + 1, 11, 11 + h * .6, 11, neon(c, .5)), C(px, y + 31 + h, z + 1, 4, 12, liso((214, 234, 244), .9, 80)),
              C(px, y + 39 + h, z + 1, 5.4, 5, MADEIRA)]
    return l


def it_pendulo(n, r):
    x, y, z = W(28, 236, 8)
    m = mat((108, 62, 34), (70, 38, 22), 'madeira', 7, spec=.3)
    return [B(x, y, z, 36, 96, 16, m), B(x, y + 52, z + 2, 44, 9, 22, m), K(x, y + 56, z + 2, 16, 14, m), B(x, y - 52, z + 2, 42, 9, 22, m),
            D(x, y + 28, z + 9, 14, 3, OURO), D(x, y + 28, z + 11, 11.5, 2, CREME), B(x, y + 32, z + 13, 1.8, 9, 1, FERRO), B(x + 3.5, y + 28, z + 13, 8, 1.8, 1, FERRO),
            B(x, y - 16, z + 8, 22, 52, 2, mat((34, 18, 10)))]


def it_mesaritual(n, r):
    z = 396
    pano = mat((76, 44, 100), (52, 28, 72), 'ruido', 12)
    l = [C(106, 20, z, 40, 6, pano, rz=20), C(106, 12, z, 42, 12, pano, rz=21), C(106, 4, z, 6, 10, MADEIRA_E), C(106, 2, z, 22, 4, MADEIRA_E, rz=12)]
    for i, x in enumerate((82, 106, 130)):
        h = 22 - (i % 2) * 5
        l += [C(x, 24 + h / 2, z, 4.6, h, CREME), C(x, 24, z, 7, 2.4, OURO)]
    l += [E(106, 24, z + 14, 8, 2, 5, neon((197, 139, 255), .8), sombra=False)]
    return l


def it_luaprata(n, r):
    x, y, z = W(448, 120, 8)
    m = liso((232, 238, 255), .7, 40, emis=.45)
    ang = np.linspace(1.0, 5.3, 16)
    l = []
    for i, a in enumerate(ang):
        g = np.sin(i / 15 * 3.14159)
        l += [E(x + np.cos(a) * 14, y + np.sin(a) * 14, z, 3 + g * 5, 3 + g * 5, 4, m)]
    return l + [E(470, y + 20, z, 4, 4, 2, neon((255, 211, 107), .9), sombra=False)]


def it_cacto(n, r):
    v = mat((62, 150, 86), (34, 108, 60), 'listra', 34)
    z = 402
    return [*vaso(356, z), C(356, 44, z, 9, 40, v), E(356, 64, z, 9, 9, 9, v), *T((356, 38, z), (343, 40, z), 5.4, v), *T((343, 40, z), (343, 55, z), 5.4, v),
            *T((356, 32, z), (370, 34, z), 5.4, v), *T((370, 34, z), (370, 46, z), 5.4, v), E(356, 74, z, 6, 5, 6, liso((255, 122, 182), .3))]


def folhas(cx, cy, cz, rx, ry, n, r, m=FOLHA, t=7):
    return [E(cx + r.uniform(-rx, rx), cy + r.uniform(-ry, ry), cz + r.uniform(-6, 8), t, t * .7, t * .8, m, r=A.rot(0, 0, r.uniform(-1, 1))) for _ in range(n)]


def it_samambaia(n, r):
    x, y, z = W(450, 40, 18)
    l = [*T((450, y + 40, z), (438, y, z), 1, OURO), *T((450, y + 40, z), (462, y, z), 1, OURO),  C(x, y - 6, z, 14, 18, mat((122, 74, 138))), C(x, y + 4, z, 16, 4, mat((150, 96, 166)))]
    for i in range(-4, 5):
        px, py = x + i * 2, y + 6
        ex, ey = x + i * 7.6, y - 22 - (i * i) % 23
        mx, my = x + i * 7, y + 16 - abs(i) * 1.5
        pts = [(px, py), ((px + mx) / 2, my), (mx, my - 2), ((mx + ex) / 2, (my + ey) / 2), (ex, ey)]
        for a, b in zip(pts, pts[1:]):
            l += T((a[0], a[1], z + 4 + abs(i)), (b[0], b[1], z + 4 + abs(i)), 1.6, FOLHA)
        for a in pts[1:]:
            l += [E(a[0] + s * 4, a[1], z + 5 + abs(i), 5, 2.4, 3, FOLHA, r=A.rot(0, 0, s * .6)) for s in (-1, 1)]
    return l


def it_bonsai(n, r):
    x, y, z = W(424, 200, 14)
    l = [B(x, y - 6, z, 72, 6, 24, MADEIRA), *[B(x + s * 26, y - 14, z - 6, 5, 12, 12, MADEIRA_E) for s in (-1, 1)],
         B(x, y + 3, z + 2, 52, 11, 18, mat((52, 88, 150), None, 'ruido', 8, spec=.5)),
         *T((x, y + 8, z + 2), (x - 5, y + 22, z + 2), 4.6, MADEIRA_E), *T((x - 5, y + 22, z + 2), (x + 8, y + 32, z + 2), 3.4, MADEIRA_E),
         *T((x + 8, y + 32, z + 2), (x + 1, y + 40, z + 2), 2.4, MADEIRA_E)]
    for cx, cy, rx in ((x - 16, y + 30, 13), (x + 17, y + 36, 14), (x, y + 46, 12)):
        l += folhas(cx, cy, z + 3, rx, 4, 20, r, t=5)
    return l


def it_girassol(n, r):
    z = 404
    l = [*vaso(30, z), *T((30, 24, z), (33, 70, z), 3, mat((62, 138, 58))), E(40, 46, z + 4, 11, 5, 4, FOLHA, r=A.rot(0, 0, .5)),
         E(22, 58, z + 4, 10, 4.6, 4, FOLHA, r=A.rot(0, 0, -.5))]
    for i in range(14):
        a = i * 6.28 / 14
        l += [E(33 + np.cos(a) * 16, 76 + np.sin(a) * 16, z + 5, 9, 4, 2.4, liso((255, 196, 52), .25), r=A.rot(0, 0, a))]
    l += [D(33, 76, z + 7, 11, 6, mat((96, 56, 26), (60, 34, 14), 'ruido', 18))]
    return l


def it_cogumelos(n, r):
    z = 408
    l = [E(302, 2, z, 36, 5, 14, mat((60, 100, 60), None, 'ruido', 10, rug=.5))]
    for x, h, rad, c in ((282, 14, 13, (127, 227, 255)), (302, 24, 17, (197, 139, 255)), (322, 10, 10, (125, 255, 168))):
        l += [C(x, h / 2 + 2, z, rad * .34, h + 4, CREME), E(x, h + 5, z, rad, rad * .62, rad, neon(c, .6)),
              *[E(x + d * rad, h + 5 + rad * .5, z + rad * .55, 2.4, 2, 2, BRANCO) for d in (-.4, .25)]]
    return l


def it_carnivora(n, r):
    z = 372
    v = mat((88, 186, 70), (56, 138, 50), 'ruido', 10)
    l = [*vaso(120, z), *T((120, 22, z), (112, 40, z), 3.6, mat((62, 138, 58))), *T((112, 40, z), (122, 52, z), 3.6, mat((62, 138, 58))),
         E(122, 68, z, 19, 10, 12, v), E(122, 50, z, 17, 8, 11, v), E(123, 59, z + 2, 15, 8, 11, liso((196, 52, 78), .3))]
    for i in range(-2, 3):
        l += [K(122 + i * 6.4, 57, z + 11, 2.4, 7, BRANCO), E(122 + i * 6.4, 60, z + 12, 1.8, 4, 1.8, BRANCO)]
    l += [E(106, 24, z + 6, 10, 3.6, 5, FOLHA, r=A.rot(0, 0, -.4)), E(134, 24, z + 6, 10, 3.6, 5, FOLHA, r=A.rot(0, 0, .4))]
    return l


# ---------- itens antigos da loja de Óbolos (eram emoji) ----------
def it_poster(n, r):
    x, y, z = W(58, 96, 4)
    l = [B(x, y, z, 54, 66, 3, mat((232, 214, 170), (206, 182, 136), 'ruido', 7))]
    for i in range(16):
        l += [E(x + r.uniform(-19, 19), y + r.uniform(-24, 20), z + 2, r.uniform(3, 10), r.uniform(2, 6), 1, mat((112, 150, 130)))]
    l += [*T((x - 16, y - 20, z + 4), (x + 2, y - 2, z + 4), 1, mat((170, 50, 50))), *T((x + 2, y - 2, z + 4), (x + 14, y + 18, z + 4), 1, mat((170, 50, 50))),
          E(x + 14, y + 18, z + 4, 4, 4, 2, liso((200, 40, 50), .5))]
    l += [B(x + s * 24, y + t * 30, z + 3, 16, 6, 1, mat((240, 240, 226)), r=A.rot(0, 0, s * t * .7)) for s in (-1, 1) for t in (-1, 1)]
    return l


def it_neon(n, r):
    x, y, z = W(232, 44, 6)
    rosa = neon((255, 79, 216), .95)
    l = [B(x, y, z - 2, 88, 34, 5, mat((34, 24, 52)))]
    for s in (-1, 1):
        l += [*T((x - 42, y + s * 15, z + 4), (x + 42, y + s * 15, z + 4), 2, rosa), *T((x + s * 43, y - 13, z + 4), (x + s * 43, y + 13, z + 4), 2, rosa)]
    return l


def it_globo(n, r):
    x, y, z = W(334, 96, 14)
    return [C(x, y - 20, z, 15, 5, OURO), C(x, y - 16, z, 6, 9, OURO), E(x, y + 2, z, 19, 19, 19, liso((110, 90, 220), .95, 90, emis=.3)),
            *[E(x + r.uniform(-13, 13), y + 2 + r.uniform(-13, 13), z + 17, 1.5, 1.5, 1.5, neon((255, 255, 255)), sombra=False) for _ in range(11)],
            B(x, y - 27, z - 2, 40, 5, 22, MADEIRA)]


def it_estante(n, r):
    x, y, z = W(46, 214, 12)
    l = [B(x, y, z - 8, 62, 66, 4, MADEIRA_E), *[B(x + s * 32, y, z, 6, 70, 20, MADEIRA) for s in (-1, 1)], *[B(x, y + h, z, 68, 5, 20, MADEIRA) for h in (-33, 0, 34)]]
    cores = ((158, 50, 50), (48, 86, 142), (52, 118, 70), (160, 124, 48), (108, 50, 124))
    for base in (-31, 2):
        px = x - 28
        while px < x + 27:
            w, h = r.uniform(5, 9), r.uniform(20, 29)
            l += [B(px + w / 2, y + base + h / 2 + 1, z + 1, w - 1, h, 13, mat(cores[int(r.integers(5))]))]
            px += w
    return l


def it_aquario(n, r):
    x, y, z = W(432, 150, 16)
    vidro = liso((120, 196, 232), .95, 90, emis=.34)
    return [E(x, y, z, 24, 21, 18, vidro), C(x, y + 20, z, 15, 5, liso((210, 236, 250), .9, 80)), B(x, y - 23, z, 44, 6, 26, MADEIRA),
            *[E(x - 14 + i * 5, y - 15, z + 13, 3.4, 2.6, 3, liso(c, .5)) for i, c in enumerate(((240, 190, 90), (200, 200, 210), (226, 110, 130), (150, 200, 120), (240, 190, 90), (190, 130, 230)))],
            *T((x + 12, y - 14, z + 14), (x + 15, y + 6, z + 14), 1.6, FOLHA), *T((x - 15, y - 14, z + 14), (x - 12, y - 1, z + 14), 1.6, FOLHA)]


def it_fliperama(n, r):
    z = 352
    c = mat((70, 60, 170), (50, 40, 130), 'ruido', 6, spec=.35)
    return [B(46, 22, z, 46, 44, 26, c), *[B(46 + s * 21, 66, z - 4, 6, 46, 20, c) for s in (-1, 1)], B(46, 64, z - 10, 38, 36, 6, FERRO),
            B(46, 45, z + 9, 50, 7, 20, mat((44, 36, 100))), E(34, 54, z + 12, 4.4, 4.4, 4.4, liso((240, 70, 90), .7, 40)), C(34, 50, z + 12, 1.6, 8, FERRO),
            E(52, 50, z + 14, 3.4, 2.4, 3.4, liso((255, 206, 80), .6)), E(61, 50, z + 14, 3.4, 2.4, 3.4, liso((90, 220, 150), .6)),
            B(46, 92, z - 4, 50, 14, 22, mat((236, 90, 150))), B(46, 92, z + 8, 38, 8, 2, neon((255, 236, 150), .85), sombra=False),
            B(46, 16, z + 14, 12, 16, 2, FERRO)]


def it_planta(n, r):
    z = 380
    return [*vaso(446, z, (176, 96, 72), 17), *folhas(446, 40, z, 15, 12, 26, r, t=9), *folhas(446, 56, z, 8, 8, 8, r, t=8)]


def it_vitrola(n, r):
    z = 392
    m = mat((150, 92, 52), (100, 58, 34), 'madeira', 6, spec=.3)
    l = [B(378, 11, z, 52, 22, 34, m), *[E(378 + i * 7, 11, z + 18, 2, 5, 1.4, FERRO) for i in range(-3, 4)],
         C(370, 24, z, 17, 3, FERRO), C(370, 26, z, 5, 2, liso((230, 90, 110), .4)), *T((392, 26, z - 8), (378, 30, z + 4), 1.8, OURO),
         *T((394, 24, z - 10), (398, 40, z - 10), 2.6, OURO)]
    for i in range(6):
        t = i / 5
        l += [E(398 - t * 16, 42 + t * 14, z - 10 + t * 6, 4 + t * 12, 4 + t * 12, 3 + t * 3, OURO)]
    l += [D(382, 56, z + 1, 10, 3, mat((140, 100, 30)))]
    return l


def it_discos(n, r):
    z = 404
    l = [B(336, 5, z + 6, 38, 8, 14, MADEIRA)]
    for i, c in enumerate(((236, 70, 100), (250, 190, 60), (70, 190, 160))):
        l += [D(324 + i * 12, 18, z - i * 2, 14, 2.4, mat((28, 24, 34), None, 'ruido', 20, spec=.5)), D(324 + i * 12, 18, z - i * 2 + 2, 5, 1.4, liso(c, .4))]
    return l


def it_telescopio(n, r):
    z = 396
    latao = mat((196, 150, 70), (150, 108, 46), 'ruido', 6, spec=.8, brilho=40)
    l = []
    for a in ((126, z + 8), (156, z + 8), (142, z - 14)):
        l += T((142, 30, z), (a[0], 0, a[1]), 2.2, MADEIRA_E)
    l += [*T((130, 34, z + 4), (158, 48, z - 2), 6.4, latao), *T((154, 46, z - 1), (168, 53, z - 4), 8.4, latao), *T((122, 30, z + 6), (132, 35, z + 4), 3.6, FERRO),
          E(142, 32, z, 5, 5, 5, FERRO), E(169, 54, z - 4, 4, 6, 6, neon((170, 220, 255), .6))]
    return l


def taca(cor, cx=0, base=0, z=380):
    m = Mat(cor, spec=.85, brilho=44, metal=.6)
    l = [B(cx, base + 4, z, 20, 8, 14, MADEIRA_E), C(cx, base + 12, z, 3, 9, m), C(cx, base + 17, z, 7, 4, m),
         E(cx, base + 27, z, 11, 11, 11, m), C(cx, base + 34, z, 12.4, 5, m), C(cx, base + 37, z, 9.6, 1.4, mat(tuple(int(v * .45) for v in cor)))]
    for s in (-1, 1):
        l += [*T((cx + s * 10, base + 33, z), (cx + s * 18, base + 31, z), 1.8, m), *T((cx + s * 18, base + 31, z), (cx + s * 15, base + 23, z), 1.8, m),
              *T((cx + s * 15, base + 23, z), (cx + s * 9, base + 21, z), 1.8, m)]
    return l


def it_trofeu(n, r):
    x, y, z = W(130, 112, 8)
    return [B(x, y - 3, z + 2, 40, 5, 18, MADEIRA), *taca((236, 184, 74), x, y - 1, z + 2)]


TACAS = {'tf_classico': (216, 168, 60), 'tf_veu': (168, 120, 255), 'tf_bestiario': (106, 192, 122), 'tf_arqueo': (208, 144, 80),
         'tf_retro': (90, 200, 224), 'tf_selos': (224, 104, 122), 'tf_memorias': (255, 176, 208)}


def it_lampada(n, r):
    z = 362
    return [B(420, 62, z, 68, 9, 36, MADEIRA), *[B(x, 29, z + dz, 7, 58, 7, MADEIRA_E) for x in (392, 448) for dz in (-11, 11)],
            B(420, 20, z, 58, 4, 26, MADEIRA_E), C(420, 69, z, 17, 5, OURO), C(420, 88, z, 4, 36, OURO), E(420, 76, z, 8, 8, 8, OURO)]


def it_cupula(aceso):
    def f(n, r):
        pano = mat((255, 222, 150), (240, 200, 120), 'listra', 22, emis=.62) if aceso else mat((116, 96, 66), (96, 78, 52), 'listra', 22)
        z = 362
        l = []
        for i in range(8):
            t = i / 7
            l += [C(420, 99 + i * 3.6, z, 37 - t * 21, 3.9, pano)]
        l += [C(420, 97, z, 38.5, 3, OURO), C(420, 128, z, 17, 3, mat((120, 84, 40))), E(420, 134, z, 4, 4, 4, OURO)]
        if aceso:
            l += [E(420, 96, z, 10, 6, 10, neon((255, 244, 200), 1.0), sombra=False)]
        return l
    return f


ITENS = ['poltrona', 'lareira', 'escrivaninha', 'bau', 'pocoes', 'pendulo', 'mesaritual', 'luaprata', 'cacto', 'samambaia', 'bonsai', 'girassol',
         'cogumelos', 'carnivora', 'poster', 'neon', 'globo', 'estante', 'aquario', 'fliperama', 'planta', 'vitrola', 'discos', 'telescopio', 'trofeu', 'lampada']
OBJ = {'it_' + n: globals()['it_' + n] for n in ITENS}
def it_janela(n, r):
    return janela(300, 40, 120, 96, (46, 66, 128))


OBJ['it_janela'] = it_janela
OBJ.update({'it_cupula': it_cupula(True), 'it_cupula_off': it_cupula(False)})
for _k, _i in zip(TACAS, range(7)):
    _px, _py = [334, 366, 334, 366, 100, 132, 66][_i], [190, 190, 152, 152, 150, 128, 104][_i]
    OBJ['it_' + _k] = (lambda noite, rng, k=_k, px=_px, py=_py: [B(px, W(px, py + 12, 8)[1] - 3, 316, 30, 4, 16, MADEIRA),
                                                           *taca(TACAS[k], px, W(px, py + 12, 8)[1] - 1, 316)])


# ====================================================================== pintados (tapetes e papéis de parede)
def tecido(img, rng, forca=14):
    a = np.asarray(img).astype(np.float32)
    ru = rng.normal(0, 1, a.shape[:2]).astype(np.float32)
    ru = np.asarray(Image.fromarray(((ru * 40) + 128).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.9))).astype(np.float32) - 128
    a[..., :3] = (a[..., :3] + ru[..., None] * forca / 20).clip(0, 255)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


S = 4  # pintados em 4x e reduzidos


def tapete(nome, w, h, desenha, cx=214, cy=361, franja=None):
    rng = np.random.default_rng(len(nome) * 7)
    W_, H_ = int(w * S), int(h * S)
    m = 12 * S
    img = Image.new('RGBA', (W_ + 2 * m, H_ + 2 * m), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([m, m, m + W_, m + H_], fill=(0, 0, 0, 255))
    sombra = img.filter(ImageFilter.GaussianBlur(5 * S))
    base = Image.new('RGBA', img.size, (0, 0, 0, 0))
    base.paste((10, 4, 20, 110), (0, int(3 * S)), sombra)
    t = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(t)
    if franja:
        for i in range(0, 360, 4):
            a = np.radians(i)
            px, py = m + W_ / 2 + np.cos(a) * W_ / 2, m + H_ / 2 + np.sin(a) * H_ / 2
            d.line([(px, py), (px + np.cos(a) * 7 * S, py + np.sin(a) * 3 * S)], fill=franja + (255,), width=int(1.4 * S))
    desenha(d, m, m, W_, H_)
    base.alpha_composite(tecido(t, rng, 26))
    out = base.resize((int(img.width / S * 2), int(img.height / S * 2)), Image.LANCZOS)
    out.save(os.path.join(SAIDA, nome + '.webp'), quality=88, method=6)
    return {nome: [cx - w / 2 - 12, cy - h / 2 - 12, w + 24, h + 24]}


def anel(d, x, y, w, h, k, fill=None, outline=None, larg=0):
    dx, dy = w * (1 - k) / 2, h * (1 - k) / 2
    d.ellipse([x + dx, y + dy, x + w - dx, y + h - dy], fill=fill, outline=outline, width=int(larg))


def estrela(d, cx, cy, rx, ry, n, cor, giro=-1.5708, k=.45):
    d.polygon([(cx + np.cos(giro + i * np.pi / n) * (rx if i % 2 == 0 else rx * k), cy + np.sin(giro + i * np.pi / n) * (ry if i % 2 == 0 else ry * k)) for i in range(2 * n)], fill=cor)


def r_persa():
    def f(d, x, y, w, h):
        anel(d, x, y, w, h, 1, (138, 28, 44))
        anel(d, x, y, w, h, .96, None, (255, 211, 107), 2.4 * S)
        anel(d, x, y, w, h, .82, (28, 58, 106))
        anel(d, x, y, w, h, .8, None, (239, 226, 188), 1.4 * S)
        cx, cy = x + w / 2, y + h / 2
        for i in range(-5, 6):
            px = cx + i * 20 * S
            d.polygon([(px, cy - 8 * S), (px + 7 * S, cy), (px, cy + 8 * S), (px - 7 * S, cy)], fill=(255, 211, 107) if i % 2 else (208, 69, 90))
            d.ellipse([px - 2 * S, cy - 1.4 * S, px + 2 * S, cy + 1.4 * S], fill=(239, 226, 188))
        for i in range(0, 360, 12):
            a = np.radians(i)
            px, py = cx + np.cos(a) * w * .445, cy + np.sin(a) * h * .445
            d.ellipse([px - 2.4 * S, py - 1.5 * S, px + 2.4 * S, py + 1.5 * S], fill=(232, 190, 120))
    return tapete('rpersa', 304, 58, f, franja=(226, 204, 160))


def r_penta():
    def f(d, x, y, w, h):
        anel(d, x, y, w, h, 1, (30, 12, 52))
        anel(d, x, y, w, h, .97, None, (197, 139, 255), 2.4 * S)
        anel(d, x, y, w, h, .84, None, (197, 139, 255), 1 * S)
        cx, cy = x + w / 2, y + h / 2
        P = [(cx + np.cos(-np.pi / 2 + i * 2 * np.pi / 5) * w * .4, cy + np.sin(-np.pi / 2 + i * 2 * np.pi / 5) * h * .39) for i in range(5)]
        d.line([P[i] for i in (0, 2, 4, 1, 3, 0)], fill=(255, 211, 107), width=int(1.8 * S))
        for p, c in zip(P, ((125, 255, 168), (197, 139, 255), (127, 227, 255), (255, 143, 177), (255, 211, 107))):
            d.ellipse([p[0] - 6 * S, p[1] - 4 * S, p[0] + 6 * S, p[1] + 4 * S], fill=c)
    return tapete('rpenta', 300, 60, f)


def patinha(d, cx, cy, k, cor):
    d.ellipse([cx - 7 * k, cy - 3 * k, cx + 7 * k, cy + 6 * k], fill=cor)
    for o, a in ((-7, -6), (0, -9), (7, -6)):
        d.ellipse([cx + o * k - 2.8 * k, cy + a * k - 2.4 * k, cx + o * k + 2.8 * k, cy + a * k + 2.4 * k], fill=cor)


def r_patas():
    def f(d, x, y, w, h):
        anel(d, x, y, w, h, 1, (232, 176, 200))
        anel(d, x, y, w, h, .93, None, (138, 58, 90), 2 * S)
        for i in range(-4, 5):
            patinha(d, x + w / 2 + i * 29 * S, y + h / 2 + (8 if i % 2 else -6) * S, S, (150, 62, 98))
    return tapete('rpatas', 300, 56, f)


def r_nuvem():
    def f(d, x, y, w, h):
        cx, cy = x + w / 2, y + h / 2
        for a, b, r in ((-110, 4, 46), (-62, -6, 54), (-8, 2, 60), (52, -5, 56), (108, 4, 44)):
            d.ellipse([cx + (a - r) * S, cy + (b - r * .36) * S, cx + (a + r) * S, cy + (b + r * .36) * S], fill=(232, 240, 255))
        d.ellipse([cx - 138 * S, cy - 10 * S, cx + 138 * S, cy + 20 * S], fill=(214, 226, 250))
    return tapete('rnuvem', 316, 62, f)


def r_xadrez():
    def f(d, x, y, w, h):
        anel(d, x, y, w, h, 1, (239, 230, 207))
        mask = Image.new('L', (x * 2 + w, y * 2 + h), 0)
        ImageDraw.Draw(mask).ellipse([x, y, x + w, y + h], fill=255)
        px = mask.load()
        for i in range(12):
            for j in range(4):
                if (i + j) % 2:
                    x0, y0 = int(x + i * w / 12), int(y + j * h / 4)
                    for u in range(x0, int(x0 + w / 12)):
                        for v in range(y0, int(y0 + h / 4)):
                            if px[u, v]:
                                d.point((u, v), fill=(58, 48, 72))
        anel(d, x, y, w, h, 1, None, (42, 36, 48), 2.6 * S)
    return tapete('rxadrez', 300, 56, f)


def r_runico():
    def f(d, x, y, w, h):
        anel(d, x, y, w, h, 1, (88, 50, 140))
        anel(d, x, y, w, h, .9, None, (197, 139, 255), 1.6 * S)
        anel(d, x, y, w, h, .55, None, (197, 139, 255), 1 * S)
        cx, cy = x + w / 2, y + h / 2
        for i in range(10):
            a = i * np.pi / 5
            px, py = cx + np.cos(a) * w * .36, cy + np.sin(a) * h * .34
            d.line([(px - 2 * S, py + 3 * S), (px, py - 3 * S), (px + 2.5 * S, py + 1 * S)], fill=(255, 226, 140), width=int(1.2 * S))
        estrela(d, cx, cy, w * .14, h * .22, 5, (255, 211, 107))
    return tapete('tapete', 132, 30, f, cx=214, cy=404)


def papel(nome, base, desenha, rng_s=3):
    rng = np.random.default_rng(rng_s)
    w, h = 480 * S, 311 * S
    img = Image.new('RGBA', (w, h), base + (255,))
    desenha(ImageDraw.Draw(img), rng)
    img = img.resize((960, 622), Image.LANCZOS)
    a = np.asarray(tecido(img, rng, 12)).astype(np.float32)
    # luz: clara no meio, sombra nas bordas e junto do rodapé
    yy, xx = np.mgrid[0:622, 0:960]
    luz = 1.08 - .22 * (((xx - 480) / 560) ** 2 + ((yy - 220) / 520) ** 2)
    luz *= 1 - .22 * np.clip((yy - 590) / 32, 0, 1) - .14 * np.clip((18 - yy) / 18, 0, 1)
    a[..., :3] = (a[..., :3] * luz[..., None]).clip(0, 255)
    img = Image.fromarray(a.astype(np.uint8), 'RGBA')
    d = ImageDraw.Draw(img)
    d.rectangle([0, 598, 960, 622], fill=(74, 46, 32, 255))
    d.rectangle([0, 598, 960, 603], fill=(150, 106, 70, 255))
    img.convert('RGB').save(os.path.join(SAIDA, nome + '.webp'), quality=84, method=6)
    return {nome: [0, 0, 480, 311]}


def s(*v):
    return [i * S for i in v]


def p_listras():
    def f(d, r):
        for i in range(0, 480, 34):
            d.rectangle(s(i, 0, i + 15, 311), fill=(60, 94, 72))
            d.rectangle(s(i + 19, 0, i + 21, 311), fill=(176, 160, 100))
            d.rectangle(s(i + 15, 0, i + 16, 311), fill=(34, 56, 42))
    return papel('plistras', (46, 76, 60), f)


def p_estrelas():
    def f(d, r):
        for i in range(74):
            a, b = (i * 89 + 13) % 476, (i * 53 + 9) % 300
            if i % 3:
                d.ellipse(s(a - 1.6, b - 1.6, a + 1.6, b + 1.6), fill=(255, 255, 255))
            else:
                estrela(d, a * S, b * S, (5 + i % 4) * S, (5 + i % 4) * S, 5, (255, 211, 107))
    return papel('pestrelas', (30, 36, 84), f)


def p_tijolos():
    def f(d, r):
        for j in range(0, 311, 24):
            for i in range((j // 24 % 2) * -26, 480, 52):
                v = int(r.integers(-9, 10))
                d.rounded_rectangle(s(i + 1, j + 1, i + 50, j + 22), 3 * S, fill=(140 + v, 78 + v, 60 + v))
                d.line(s(i + 3, j + 3, i + 48, j + 3), fill=(178 + v, 116 + v, 92 + v), width=2 * S)
                d.line(s(i + 3, j + 21, i + 49, j + 21), fill=(100 + v, 52 + v, 42 + v), width=2 * S)
    return papel('ptijolos', (80, 50, 44), f)


def p_damasco():
    def f(d, r):
        for j in range(24, 320, 54):
            for i in range(((j - 24) // 54 % 2) * 32 + 18, 500, 64):
                c = (98, 52, 100)
                d.ellipse(s(i - 7, j - 16, i + 7, j + 16), fill=c)
                for sg in (-1, 1):
                    d.ellipse(s(i + sg * 12 - 9, j - 2, i + sg * 12 + 9, j + 9), fill=c)
                    d.arc(s(i + sg * 8 - 12, j - 24, i + sg * 8 + 12, j), 0 if sg < 0 else 90, 90 if sg < 0 else 180, fill=c, width=2 * S)
                d.ellipse(s(i - 3, j - 23, i + 3, j - 17), fill=(146, 94, 148))
                d.ellipse(s(i - 2, j - 8, i + 2, j + 8), fill=(70, 34, 74))
                d.ellipse(s(i + 30, j + 24, i + 34, j + 28), fill=(120, 74, 122))
    return papel('pdamasco', (62, 30, 66), f)


def p_patas():
    def f(d, r):
        for j in range(30, 300, 50):
            for i in range(((j - 30) // 50 % 2) * 30 + 22, 480, 60):
                patinha(d, i * S, j * S, S * 1.1, (196, 142, 94))
    return papel('ppatas', (240, 216, 176), f)


def p_runas():
    def f(d, r):
        tracos = (((0, -8), (0, 8), (6, -3), (0, 2)), ((-5, -8), (5, -2), (-5, 4), (5, 8)), ((-5, 8), (0, -8), (5, 8), (-3, 2)),
                  ((-4, -8), (-4, 8), (5, 0), (-4, -2)), ((5, -8), (-4, 0), (5, 8), (0, 0)))
        for j in range(22, 300, 44):
            for i in range(22, 480, 46):
                cor = (150, 118, 240) if (i + j) % 5 == 0 else (70, 56, 112)
                d.line([((i + a) * S, (j + b) * S) for a, b in tracos[(i * 7 + j) % 5]], fill=cor, width=int(2.2 * S), joint='curve')
    return papel('prunas', (22, 18, 36), f)


PINTADOS = {'rpersa': r_persa, 'rpenta': r_penta, 'rpatas': r_patas, 'rnuvem': r_nuvem, 'rxadrez': r_xadrez, 'tapete': r_runico,
            'plistras': p_listras, 'pestrelas': p_estrelas, 'ptijolos': p_tijolos, 'pdamasco': p_damasco, 'ppatas': p_patas, 'prunas': p_runas}


# ====================================================================== saída
def fundo(nome):
    amb, sol = CLIMA[nome]
    cam = A.Obliqua(0, 0, 480, 420)
    cena = globals()['bg_' + nome](False, np.random.default_rng(50 + CENARIOS.index(nome)))
    img = A.render(cena, cam, [A.sol(sol)], amb=amb, ss=1.5, ao=8, amostras=3, alfa=True, expo=.86)
    img = A.vivo(img, 1.22, 1.08)
    Image.fromarray(img, 'RGBA').save(os.path.join(SAIDA, 'bg_' + nome + '.webp'), quality=82, method=6)
    return {'bg_' + nome: [0, 0, 480, 420]}


def movel(nome):
    A.OBJETOS[nome] = (OBJ[nome], (-12, -20, 504, 460), False)
    A.SAIDA = SAIDA
    if nome not in A.ORDEM:
        A.ORDEM.extend(sorted(OBJ))
    return A.objeto(nome)


def faz(nome):
    if nome in PINTADOS:
        return PINTADOS[nome]()
    if nome.startswith('bg_'):
        return fundo(nome[3:])
    return movel(nome)


TUDO = ['bg_' + n for n in CENARIOS] + list(OBJ) + list(PINTADOS)

if __name__ == '__main__':
    os.makedirs(SAIDA, exist_ok=True)
    nomes = sys.argv[1:] or TUDO
    with Pool(min(12, len(nomes))) as p:
        metas = p.map(faz, nomes, chunksize=1)
    caminho = os.path.join(SAIDA, 'meta.json')
    meta = json.load(open(caminho, encoding='utf-8')) if os.path.exists(caminho) else {}
    for m in metas:
        meta.update(m)
    with open(caminho, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(meta, f, separators=(',', ':'), sort_keys=True)
