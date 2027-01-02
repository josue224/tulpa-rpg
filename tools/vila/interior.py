"""Interiores da Vila -> assets/vila (gabinetes, balcão, móveis, piso, parede e telas dos jogos)

    python tools/vila/interior.py            tudo
    python tools/vila/interior.py telas      só alguns
Usa a mesma projeção e os mesmos materiais do arte.py; o meta.json é acrescentado, nunca refeito.
"""
import os, sys, json
import numpy as np
from multiprocessing import Pool
from PIL import Image, ImageDraw
import arte
from arte import B, E, C, T, K, U, mat, liso, Mat, OURO, FERRO, MADEIRA, MADEIRA_E, CREME, SAIDA

CORES = [(190, 60, 104), (62, 104, 190), (56, 140, 112), (132, 82, 184), (200, 112, 52), (52, 132, 160)]


def neon(c, f=.9):
    return Mat(c, emis=f)


def D(x, y, z, r, h, m, **k):
    """disco de frente (cilindro deitado)"""
    return arte.cil(U(x, y, z), r / 100, h / 100, m, r=arte.rot(arte.PI / 2), **k)


def gabinete(k):
    def f(noite, rng):
        c = CORES[k]
        corpo = mat(c, tuple(int(v * .8) for v in c), 'ruido', 5, spec=.35, brilho=30)
        escuro = mat(tuple(int(v * .45) for v in c), None, 'ruido', 7, spec=.2)
        luz = neon(tuple(min(255, int(v * 1.25) + 40) for v in c))
        l = [B(0, 27, -4, 94, 54, 34, corpo), B(0, 3, -2, 98, 8, 40, FERRO)]
        # laterais que abraçam a tela
        for s in (-1, 1):
            l += [B(s * 42, 92, -6, 12, 80, 30, corpo), *T((s * 44, 56, 12), (s * 44, 128, 8), 2.6, luz)]
            l += [E(s * 30, 26, 14, 5, 12, 2, luz, sombra=False)]
        l += [B(0, 86, -14, 74, 62, 10, FERRO)]
        # painel de controle
        l += [B(0, 54, 8, 96, 9, 30, escuro), *T((-24, 56, 14), (-24, 68, 12), 2, FERRO),
              E(-24, 70, 12, 6.5, 6.5, 6.5, liso((240, 70, 90), .7, 40))]
        for x, cor in ((2, (255, 206, 80)), (18, (90, 220, 150)), (33, (100, 170, 255))):
            l += [C(x, 59, 16, 5.5, 5, liso(cor, .6, 40))]
        # letreiro aceso e topo
        l += [B(0, 128, -2, 96, 24, 26, escuro), B(0, 128, 12, 78, 15, 2, luz, sombra=False),
              B(0, 142, -2, 100, 7, 30, corpo)]
        # fenda de fichas
        l += [B(0, 24, 14, 20, 22, 2, FERRO), B(0, 27, 16, 3, 9, 1, OURO, sombra=False)]
        return l
    return f


def balcao(noite, rng):
    t = mat((122, 66, 148), (88, 46, 110), 'madeira', 7, spec=.2)
    l = [B(0, 30, 0, 220, 60, 44, t), B(0, 64, 2, 236, 10, 54, MADEIRA), B(0, 4, 2, 226, 9, 50, FERRO)]
    for i in range(-2, 3):
        l += [B(i * 42, 32, 23, 30, 36, 3, mat((92, 48, 118), None, 'ruido', 6)),
              E(i * 42, 32, 26, 5, 5, 2, neon((255, 212, 110)), sombra=False)]
    l += [C(-78, 80, 0, 13, 22, liso((210, 230, 250), .9, 60, metal=.2)), E(-78, 96, 0, 13, 9, 13, OURO)]
    l += [E(64, 78, 4, 17, 9, 12, OURO), E(64, 90, 4, 4, 4, 4, FERRO)]
    l += [B(8, 86, -8, 46, 34, 8, FERRO), B(8, 86, -3, 38, 26, 2, neon((110, 230, 255), .7), sombra=False)]
    return l


def refri(noite, rng):
    v = mat((186, 52, 66), (140, 36, 52), 'ruido', 4, spec=.4, brilho=40)
    l = [B(0, 62, 0, 72, 124, 36, v), B(-8, 74, 19, 44, 72, 2, neon((190, 236, 255), .62), sombra=False)]
    for lin in range(3):
        for col in range(3):
            c = arte.FLORES[(lin + col * 2) % 5]
            l += [C(-22 + col * 14, 52 + lin * 22, 21, 4.5, 14, liso(c, .6, 40))]
    l += [B(25, 82, 19, 10, 30, 3, FERRO), B(0, 20, 19, 48, 14, 3, FERRO), B(0, 118, 19, 60, 8, 3, neon((255, 220, 120)), sombra=False)]
    return l


def jukebox(noite, rng):
    m = mat((150, 92, 52), (100, 58, 34), 'madeira', 6, spec=.3)
    l = [B(0, 36, 0, 70, 72, 34, m), D(0, 72, -2, 35, 30, m)]
    for i, c in enumerate(((255, 80, 140), (255, 200, 60), (80, 230, 190))):
        l += [D(0, 72, 16 + i, 29 - i * 8, 2, neon(c, .8), sombra=False)]
    l += [B(0, 30, 18, 46, 30, 2, OURO)] + [B(0, 20 + i * 7, 20, 40, 2.4, 2, FERRO) for i in range(4)]
    return l


def planta(noite, rng):
    l = [C(0, 16, 0, 19, 32, mat((176, 96, 72), None, 'ruido', 7)), C(0, 33, 0, 22, 6, mat((200, 120, 90)))]
    for i in range(22):
        a, h = rng.uniform(0, 6.28), rng.uniform(42, 92)
        r = rng.uniform(4, 24) * (1 - (h - 42) / 80)
        l += [E(np.cos(a) * r, h, np.sin(a) * r * .7, 11, 13, 8, arte.FOLHA)]
    return l


# ------------------------------------------------------------------ cassino
def tampo(x, y, z, rx, rz, m, h=5):
    return arte.cil(U(x, y, z), rx / 100, h / 100, m, rz=rz / 100)


def mesa(feltro):
    def f(noite, rng):
        pano = mat(feltro, tuple(int(v * .82) for v in feltro), 'ruido', 18)
        couro = mat((92, 46, 34), (64, 30, 24), 'ruido', 8, spec=.3, brilho=30)
        l = [tampo(0, 36, 26, 92, 50, couro, 10), tampo(0, 42, 26, 76, 38, pano, 5), tampo(0, 30, 26, 80, 40, MADEIRA, 6),
             C(0, 15, 26, 15, 30, MADEIRA_E), tampo(0, 3, 26, 40, 22, MADEIRA, 6)]
        # painel de pé com a tela do jogo
        for s in (-1, 1):
            l += [C(s * 36, 62, -10, 3, 48, OURO)]
        l += [B(0, 85, -14, 76, 52, 6, FERRO), B(0, 114, -12, 82, 7, 10, OURO)]
        # fichas e cartas
        for px, pz, cor, n in ((-52, 30, (235, 70, 90), 5), (-38, 42, (70, 130, 240), 3), (50, 22, (250, 200, 70), 6), (38, 40, (80, 210, 130), 2)):
            l += [C(px, 45 + i * 3.4, pz, 7.5, 3, liso(cor if i % 2 == 0 else (245, 240, 230), .4)) for i in range(n)]
        l += [B(px, 45.5 + k * .4, 38, 14, 1, 20, liso((250, 248, 240), .2)) for k, px in enumerate((-18, 0, 18))]
        return l
    return f


def casa_apostas(noite, rng):
    v = mat((92, 36, 110), (64, 22, 80), 'madeira', 6, spec=.3)
    l = [B(0, 30, -18, 262, 60, 40, v), B(0, 63, -16, 276, 9, 52, OURO), B(0, 4, -16, 270, 9, 48, FERRO)]
    for i in range(-2, 3):
        l += [D(i * 50, 32, 3, 15, 3, OURO), D(i * 50, 32, 5, 11, 2, neon(arte.FLORES[(i + 2) % 5], .7), sombra=False)]
    for s in (-1, 1):
        l += [C(s * 122, 104, -30, 9, 84, OURO), E(s * 122, 152, -30, 13, 13, 13, neon((255, 210, 110), .8), sombra=False)]
    # roleta de pé
    l += [D(0, 108, -30, 46, 8, OURO), D(0, 108, -24, 39, 4, FERRO)]
    for i in range(16):
        a = i * arte.PI / 8
        l += [E(np.cos(a) * 31, 108 + np.sin(a) * 31, -20, 6, 6, 4, liso((220, 50, 70) if i % 2 else (30, 26, 40), .5))]
    l += [D(0, 108, -19, 14, 4, OURO), E(0, 108, -15, 5, 5, 5, neon((255, 240, 200), .7), sombra=False)]
    for px, n in ((-96, 6), (-80, 4), (82, 5), (98, 7)):
        l += [C(px, 69 + i * 4, -4, 8, 3.6, liso((235, 70, 90) if i % 2 else (245, 240, 230), .4)) for i in range(n)]
    for px, ry in ((-50, .5), (52, -.4)):
        l += [B(px, 79, 0, 22, 22, 22, liso((246, 244, 250), .5, 40))]
        l += [E(px + dx, 79 + dy, 12, 2.6, 2.6, 2, FERRO) for dx, dy in ((-5, 5), (0, 0), (5, -5))]
    return l


def coluna(noite, rng):
    m = mat((150, 40, 64), (110, 26, 48), 'reboco', 4, spec=.3)
    return [B(0, 6, 0, 52, 12, 40, OURO), C(0, 76, 0, 17, 132, m), B(0, 146, 0, 50, 10, 38, OURO),
            E(0, 164, 0, 13, 15, 13, neon((255, 214, 120), .75), sombra=False)]


def caca_niquel(noite, rng):
    m = mat((196, 56, 70), (140, 34, 52), 'ruido', 4, spec=.45, brilho=40)
    l = [B(0, 48, 0, 72, 96, 36, m), D(0, 96, 0, 36, 32, m), B(0, 74, 19, 56, 30, 3, CREME)]
    for k, c in enumerate(((236, 70, 90), (250, 196, 60), (84, 200, 130))):
        l += [E(-18 + k * 18, 74, 22, 7, 9, 3, liso(c, .5))]
    l += [B(0, 40, 20, 60, 14, 8, OURO), C(44, 66, 6, 3, 42, OURO), E(44, 90, 6, 8, 8, 8, liso((240, 60, 70), .7, 40))]
    l += [E(-24 + i * 12, 118 - abs(i - 2) * 4, 16, 4, 4, 3, neon((255, 226, 140), .8), sombra=False) for i in range(5)]
    return l


# ------------------------------------------------------------------ dojo
def mesa_dojo(noite, rng):
    l = [B(0, 30, 24, 168, 9, 76, MADEIRA), B(0, 36, 24, 150, 3, 62, mat((180, 46, 40), (140, 32, 30), 'ruido', 16))]
    for s in (-1, 1):
        l += [B(s * 66, 14, 24, 14, 26, 58, MADEIRA_E), E(s * 108, 8, 30, 27, 9, 24, mat((60, 64, 130), None, 'ruido', 14))]
        l += [C(s * 34, 62, -14, 3, 48, MADEIRA_E)]
    l += [B(0, 85, -16, 76, 52, 6, MADEIRA_E), B(0, 115, -14, 92, 8, 12, mat((176, 44, 40), None, 'madeira', 8))]
    return l


def almofada(noite, rng):
    return [tampo(0, 5, 0, 104, 36, mat((150, 40, 38), (116, 28, 30), 'ruido', 12), 10), tampo(0, 12, 0, 84, 28, mat((196, 66, 52), None, 'ruido', 14), 7),
            *[E(s * 92, 14, 6, 9, 11, 9, OURO) for s in (-1, 1)]]


def faixas(noite, rng):
    l = [B(0, 50, -8, 212, 88, 8, MADEIRA), B(0, 50, -3, 196, 74, 2, CREME), B(0, 100, -6, 232, 12, 18, MADEIRA_E)]
    for s in (-1, 1):
        l += [B(s * 106, 46, -6, 12, 100, 14, MADEIRA_E)]
    return l


def armas(noite, rng):
    l = [B(0, 10, 0, 108, 14, 28, MADEIRA_E), *[B(s * 48, 60, -4, 10, 110, 12, MADEIRA_E) for s in (-1, 1)], B(0, 98, -2, 108, 9, 14, MADEIRA_E)]
    for i in range(4):
        x = -30 + i * 20
        l += [C(x, 66, 6, 2.8, 104, MADEIRA), C(x, 34, 6, 3.6, 24, mat((40, 36, 60), None, 'listra', 30)), B(x, 47, 6, 11, 3, 8, OURO)]
    return l


def bonsai(noite, rng):
    l = [B(0, 12, 0, 66, 24, 34, mat((70, 96, 150), None, 'ruido', 6, spec=.4)), *T((0, 22, 0), (-10, 52, 0), 7, MADEIRA_E), *T((-10, 52, 0), (12, 74, 0), 5, MADEIRA_E)]
    for px, py in ((-24, 62), (14, 84), (28, 62), (-4, 74)):
        l += [E(px + rng.uniform(-6, 6), py + rng.uniform(-5, 5), rng.uniform(-6, 8), 15, 10, 13, arte.FOLHA) for _ in range(4)]
    return l


def lampiao(noite, rng):
    return [tampo(0, 3, 0, 22, 14, arte.PEDRA, 6), C(0, 28, 0, 7, 48, arte.PEDRA), B(0, 55, 0, 34, 8, 28, arte.PEDRA_C),
            B(0, 72, 0, 24, 24, 20, neon((255, 190, 90), .75), sombra=False), *[B(s * 13, 72, 11, 3, 26, 3, FERRO) for s in (-1, 1)],
            K(0, 85, 0, 30, 22, arte.PEDRA)]


OBJ = {'gab%d' % k: (gabinete(k), (-62, -164, 124, 192), False) for k in range(6)}
OBJ.update({'balcao': (balcao, (-135, -125, 270, 165), False), 'refri': (refri, (-50, -150, 100, 180), False),
            'jukebox': (jukebox, (-50, -130, 100, 160), False), 'planta': (planta, (-50, -120, 100, 150), False)})
OBJ.update({'mesa0': (mesa((30, 128, 88)), (-105, -130, 210, 220), False), 'mesa1': (mesa((142, 36, 66)), (-105, -130, 210, 220), False),
            'casa_apostas': (casa_apostas, (-160, -190, 320, 230), False), 'coluna': (coluna, (-40, -195, 80, 225), False),
            'niquel': (caca_niquel, (-55, -145, 120, 175), False), 'mesa_dojo': (mesa_dojo, (-150, -140, 300, 230), False),
            'almofada': (almofada, (-120, -55, 240, 110), False), 'faixas': (faixas, (-130, -125, 260, 150), False),
            'armas': (armas, (-70, -135, 140, 165), False), 'bonsai': (bonsai, (-60, -115, 120, 145), False),
            'lampiao': (lampiao, (-40, -125, 80, 150), False)})
arte.OBJETOS.update(OBJ)
arte.ORDEM.extend(n for n in OBJ if n not in arte.ORDEM)


# ------------------------------------------------------------------ piso e parede (ladrilhos pintados)
def _salva(img, nome, w, h):
    img.save(os.path.join(SAIDA, nome + '.webp'), quality=86, method=6)
    return {nome: [0, 0, w, h]}


def piso_salao():
    rng, S = np.random.default_rng(5), 640
    base = rng.normal(0, 7, (S, S, 1)) + np.array((38, 30, 66), np.float32)
    img = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), 'RGB')
    d = ImageDraw.Draw(img)
    cores = [(232, 84, 160), (70, 200, 220), (240, 190, 70), (140, 110, 230)]
    passo = S / 5
    for i in range(5):
        for j in range(5):
            x, y = (i + .5) * passo + rng.uniform(-26, 26), (j + .5) * passo + rng.uniform(-26, 26)
            c, k = tuple(int(v * .62) for v in cores[(i * 2 + j) % 4]), (i + j * 3) % 4
            for dx in (-S, 0, S):
                for dy in (-S, 0, S):
                    a, b = x + dx, y + dy
                    if k == 0:
                        d.line([(a - 22, b), (a - 8, b - 15), (a + 8, b + 15), (a + 22, b)], c, 8, 'curve')
                    elif k == 1:
                        d.polygon([(a, b - 20), (a + 17, b + 12), (a - 17, b + 12)], outline=c, width=7)
                    elif k == 2:
                        d.ellipse([a - 14, b - 14, a + 14, b + 14], outline=c, width=7)
                    else:
                        d.line([(a - 14, b - 14), (a + 14, b + 14)], c, 8)
                        d.line([(a + 14, b - 14), (a - 14, b + 14)], c, 8)
    for _ in range(260):
        x, y = rng.uniform(4, S - 4), rng.uniform(4, S - 4)
        d.ellipse([x - 2, y - 2, x + 2, y + 2], tuple(int(v * .5) for v in cores[rng.integers(4)]))
    return _salva(img, 'piso_salao', 320, 320)


def parede_salao():
    rng, W, H = np.random.default_rng(7), 640, 284
    img = Image.new('RGB', (W, H), (26, 18, 46))
    d = ImageDraw.Draw(img)
    for j in range(8):
        for i in range(-1, 9):
            x, y = i * 80 + (j % 2) * 40, j * 28
            t = rng.uniform(.86, 1.14)
            c = tuple(int(v * t) for v in (66, 48, 104))
            d.rounded_rectangle([x + 3, y + 3, x + 77, y + 25], 5, c)
            d.line([(x + 6, y + 5), (x + 74, y + 5)], tuple(int(v * 1.3) for v in c), 3)
    a = np.array(img, np.float32) * np.linspace(.6, 1.05, H)[:, None, None]
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    d.rectangle([0, H - 60, W, H], (44, 28, 60))                      # lambri
    for x in range(0, W, 40):
        d.rectangle([x + 4, H - 50, x + 36, H - 10], (60, 38, 80), outline=(28, 16, 40), width=3)
    d.rectangle([0, H - 66, W, H - 56], (206, 156, 70))
    return _salva(img, 'parede_salao', 320, 142)


# ------------------------------------------------------------------ telas dos gabinetes (pixel art)
W, H = 64, 44
IDS = ('agar arena battletabs blackjack blast buckshot card_jitsu clicker codenames coleta corrida dama diner doom '
       'eco elemental_duo frequencia fuga gartic ice_breaker julgamento pacman poco rhythm rinha ritmo runner salto '
       'santuario sinal slither stop sudoku tank_boom termo torneio trono uno vazio velha vigilia vinteum volley voo _').split()
BR, PR, VM, AM, VD, AZ, RX, CI, RS, LJ, CZ, MR = ((245, 245, 255), (12, 10, 24), (236, 70, 90), (255, 210, 70),
    (84, 214, 120), (76, 130, 240), (156, 100, 230), (90, 226, 240), (255, 130, 190), (250, 140, 50), (120, 122, 150), (150, 92, 58))


def tela(g, f):
    """um dos dois quadros da demonstração do jogo g"""
    im = Image.new('RGB', (W, H), PR)
    d = ImageDraw.Draw(im)
    R = lambda x, y, w, h, c: d.rectangle([x, y, x + w - 1, y + h - 1], c)
    O = lambda x, y, r, c: d.ellipse([x - r, y - r, x + r, y + r], c)
    L = lambda p, c, w=1: d.line(p, c, w)
    P = lambda p, c: d.polygon(p, c)
    fundo = lambda c: R(0, 0, W, H, c)
    gato = lambda x, y, c=(140, 190, 255): (R(x, y + 3, 11, 9, c), P([(x, y + 3), (x + 1, y - 1), (x + 4, y + 3)], c),
        P([(x + 7, y + 3), (x + 10, y - 1), (x + 10, y + 3)], c), R(x + 2, y + 6, 2, 2, PR), R(x + 7, y + 6, 2, 2, PR))
    carta = lambda x, y, c, m=BR: (R(x, y, 13, 19, m), R(x + 3, y + 5, 7, 9, c))
    estrelas = lambda n=16: [R((i * 37 + f * (1 + i % 2) * 2) % W, (i * 23) % H, 1, 1, CZ) for i in range(n)]
    if g == 'agar':
        fundo((16, 28, 44)); estrelas(30); O(24, 22, 11 + f, VD); O(46, 14, 6, RS); O(49, 33, 4 - f, AM)
    elif g == 'arena':
        fundo((60, 40, 52)); d.ellipse([6, 14, 58, 42], (120, 96, 90)); gato(12, 18, VM); gato(40, 20, AZ); O(30 + f * 5, 25, 3, AM)
    elif g == 'battletabs':
        fundo((20, 50, 100)); [L([(i * 8, 0), (i * 8, H)], (46, 90, 150)) for i in range(9)]; [L([(0, i * 8), (W, i * 8)], (46, 90, 150)) for i in range(6)]
        R(9, 9, 22, 6, CZ); R(33, 25, 6, 14, CZ); O(44, 12, 3 + f * 2, VM if f else LJ)
    elif g in ('blackjack', 'vinteum'):
        fundo((20, 96, 70) if g == 'blackjack' else (70, 24, 60)); carta(16, 10, VM); carta(31, 12 - f * 2, PR); O(52, 34, 6, AM); O(52, 34, 3, VM)
    elif g == 'blast':
        cs = [VM, AM, VD, AZ, RX]
        [R(12 + i * 8, 36 - j * 8, 7, 7, cs[(i + j * 2) % 5]) for j in range(3) for i in range(5) if (i + j) % 4 != 3]
        [R(28 + i * 8, 2 + f * 5, 7, 7, CI) for i in range(2)]
    elif g == 'buckshot':
        fundo((44, 24, 20)); R(8, 20, 40, 5, CZ); R(36, 25, 14, 8, MR); [R(10 + i * 8, 34, 5, 8, VM if i % 2 else AZ) for i in range(4)]
        if f: P([(2, 14), (8, 21), (2, 28), (4, 21)], AM)
    elif g == 'card_jitsu':
        fundo((96, 40, 30)); carta(8, 12 + f * 2, VM); carta(43, 12 - f * 2 + 2, AZ); O(32, 20, 4 + f, AM); R(0, 38, W, 6, MR)
    elif g == 'clicker':
        fundo((38, 24, 60)); R(14, 14, 18, 24, BR); R(32, 14, 18, 24, (220, 220, 240)); L([(32, 14), (32, 38)], RX, 2)
        [L([(17, 20 + i * 5), (29, 20 + i * 5)], CZ) for i in range(3)]; [R(20 + i * 9, 8 - f * 3 - i % 2 * 2, 3, 3, AM) for i in range(3)]
    elif g == 'codenames':
        cs = [VM, AZ, (220, 200, 160), PR, VM, AZ]
        [R(4 + i * 12, 5 + j * 12, 10, 10, cs[(i * 3 + j) % 6] if (i + j * 5) % 4 == f else (210, 196, 170)) for i in range(5) for j in range(3)]
    elif g == 'coleta':
        fundo((24, 20, 44)); estrelas(); P([(22, 42), (42, 42), (38, 30), (26, 30)], VD); R(27, 27, 10, 3, CZ); [O(12 + i * 19, 6 + (i * 9 + f * 7) % 22, 3, [CI, RS, AM][i]) for i in range(3)]
    elif g == 'corrida':
        fundo((54, 130, 70)); P([(24, 0), (40, 0), (58, 44), (6, 44)], (74, 74, 92)); [R(31, (i * 12 + f * 6) % 48, 2, 6, BR) for i in range(4)]
        R(25, 28, 13, 11, VM); R(28, 24, 7, 5, CI); R(23, 30, 2, 8, PR); R(38, 30, 2, 8, PR)
    elif g == 'dama':
        [R(10 + i * 6, -2 + j * 6, 6, 6, (210, 170, 120) if (i + j) % 2 else (110, 66, 40)) for i in range(8) for j in range(8)]
        O(19, 13, 2, BR); O(31, 25 - f * 6, 2, VM); O(43, 31, 2, BR); O(25, 37, 2, VM)
    elif g == 'diner':
        fundo((130, 80, 50)); R(0, 30, W, 14, (90, 52, 34)); O(18, 30, 9, BR); O(18, 28, 5, LJ); gato(38, 18 + f, (250, 190, 120)); R(16, 10 + f * 2, 1, 7, BR); R(21, 12 - f * 2, 1, 7, BR)
    elif g == 'doom':
        fundo((80, 20, 26)); R(0, 26, W, 18, (60, 40, 40)); P([(0, 0), (16, 10), (16, 32), (0, 44)], (120, 34, 40)); P([(64, 0), (48, 10), (48, 32), (64, 44)], (120, 34, 40))
        gato(26, 14 + f, RX); R(29, 34 - f * 2, 6, 12, CZ); R(30, 31, 4, 3, AM if f else CZ)
    elif g == 'eco':
        for i, (x, y, c) in enumerate(((22, 13, VM), (42, 13, AZ), (22, 31, VD), (42, 31, AM))):
            O(x, y, 8, c if i == (f * 2) else tuple(v // 3 for v in c))
    elif g == 'elemental_duo':
        fundo((40, 32, 48)); R(0, 36, W, 8, CZ); R(12, 36, 12, 4, LJ); R(40, 36, 12, 4, AZ); gato(12, 22 - f * 3, LJ); gato(40, 19 + f * 3, CI); P([(30, 14), (34, 18), (30, 22), (26, 18)], AM)
    elif g in ('frequencia', 'sinal'):
        c = VD if g == 'frequencia' else RS
        [R(x, 22 - int(abs(np.sin(x * .3 + f * 1.7) * np.cos(x * .11)) * 17), 1, 1 + 2 * int(abs(np.sin(x * .3 + f * 1.7) * np.cos(x * .11)) * 17), c) for x in range(2, 62, 2)]
        if g == 'sinal': [R(0, (7 + f * 13 + i * 17) % H, W, 1, BR) for i in range(2)]
    elif g == 'fuga':
        fundo((50, 20, 50)); [R((i * 20 - f * 8) % 72 - 8, 34, 16, 10, CZ) for i in range(4)]; gato(28, 20 - f * 4); O(6, 22, 10, VM); R(2, 18, 3, 3, AM); R(9, 18, 3, 3, AM)
    elif g == 'gartic':
        fundo((235, 232, 224)); L([(10, 32), (18, 16), (28, 28), (38, 12)], AZ, 2)
        if f: L([(38, 12), (46, 26), (52, 20)], AZ, 2)
        P([(46 + f * 6, 20 + f * 2), (56 + f * 4, 6), (60 + f * 4, 10)], LJ); [R(4 + i * 8, 37, 6, 5, [VM, AM, VD, AZ, RX, PR][i]) for i in range(6)]
    elif g == 'ice_breaker':
        fundo((200, 236, 250)); [R(4 + i * 11, 4 + j * 12, 9, 9, (100, 180, 240)) for i in range(5) for j in range(3) if (i * 2 + j) % 3 == 0]; gato(24, 16, (90, 90, 200)); O(43 + f * 5, 23, 3, VM)
    elif g == 'julgamento':
        R(18, 6, 28, 30, (60, 40, 80)); gato(26, 12, CZ); [O((i * 17 + f * 6) % 60 + 2, (i * 13 + f * 9) % 42 + 1, 2, BR) for i in range(9)]; P([(29, 38), (32, 35), (35, 38), (32, 42)], VM)
    elif g == 'pacman':
        [R(x, y, w, h, AZ) for x, y, w, h in ((3, 3, 58, 2), (3, 39, 58, 2), (3, 3, 2, 38), (59, 3, 2, 38), (14, 13, 14, 4), (36, 13, 14, 4), (14, 29, 36, 2))]
        d.pieslice([12, 17, 22, 27], 35 if f else 5, 325 if f else 355, AM); [R(27 + i * 6, 21, 2, 2, BR) for i in range(3)]; O(50, 22, 5, RS); R(45, 22, 11, 6, RS); R(47, 20, 2, 2, BR); R(52, 20, 2, 2, BR)
    elif g == 'poco':
        fundo((18, 24, 52)); [O(8 + i * 10 + (j % 2) * 5, 14 + j * 8, 2, RS if (i + j + f) % 5 == 0 else AZ) for i in range(6) for j in range(3)]; O(22 + f * 16, 6 + f * 4, 3, BR); R(18 + f * 12, 39, 18, 4, MR)
    elif g in ('rhythm', 'ritmo'):
        cs = [VM, AM, VD, AZ]
        for i in range(4):
            R(10 + i * 12, 0, 1, H, CZ); R(7 + i * 12, (i * 13 + f * 9) % 32, 8, 4, cs[i]); R(6 + i * 12, 36, 10, 5, cs[i] if (i + f) % 3 == 0 else (60, 58, 80))
        if g == 'ritmo': O(57, 8, 4 + f, RX)
    elif g == 'rinha':
        fundo((70, 30, 70)); R(0, 34, W, 10, (130, 90, 60)); gato(12 + f * 5, 22, VM); gato(40 - f * 5, 22, CI); R(4, 4, 24, 4, VD); R(36, 4, 24 - f * 8, 4, VD)
        if f: O(32, 25, 4, AM)
    elif g in ('runner', 'vazio'):
        fundo((20, 14, 44) if g == 'runner' else (10, 34, 40)); estrelas(); R(0, 36, 22 + f * 3, 8, RX if g == 'runner' else CI); R(40, 36, 24, 8, RX if g == 'runner' else CI)
        gato(16 + f * 10, 22 - f * 12); (P([(48, 36), (52, 26), (56, 36)], VM) if g == 'runner' else O(52, 14, 4, AM))
    elif g in ('salto', 'voo'):
        fundo((70, 130, 220) if g == 'voo' else (30, 24, 70)); estrelas(8)
        if g == 'salto':
            [R(x, y + f * 4, 16, 3, VD) for x, y in ((6, 34), (38, 24), (14, 12))]; gato(40, 8 + f * 4)
        else:
            [(R(x - f * 6, 0, 9, y, VD), R(x - f * 6, y + 18, 9, 30, VD)) for x, y in ((30, 10), (56, 18))]; gato(10, 16 - f * 4, BR)
    elif g == 'santuario':
        fundo((70, 110, 60)); L([(0, 30), (22, 30), (22, 12), (64, 12)], (190, 160, 110), 7); R(30, 20, 7, 13, CZ); P([(29, 20), (33, 14), (38, 20)], VM); O(4 + f * 5, 30, 3, RX); L([(33, 17), (12 + f * 5, 28)], AM)
    elif g == 'slither':
        fundo((12, 30, 40)); estrelas(20); [O(8 + i * 5, 22 + int(np.sin(i * .8 + f * 1.6) * 9), 4, VD if i % 2 else CI) for i in range(9)]; R(47, 19, 2, 2, PR); O(57, 10, 2, AM)
    elif g == 'stop':
        fundo((200, 50, 60)); P([(22, 4), (42, 4), (54, 16), (54, 28), (42, 40), (22, 40), (10, 28), (10, 16)], BR); P([(24, 8), (40, 8), (50, 18), (50, 26), (40, 36), (24, 36), (14, 26), (14, 18)], VM)
        R(18, 20 - f, 28, 5 + f * 2, BR)
    elif g == 'sudoku':
        fundo((235, 228, 210)); [(L([(14 + i * 4, 4), (14 + i * 4, 40)], PR if i % 3 == 0 else (190, 180, 165)), L([(14, 4 + i * 4), (50, 4 + i * 4)], PR if i % 3 == 0 else (190, 180, 165))) for i in range(10)]
        [R(16 + (i * 5 % 9) * 4, 6 + (i * 2 % 9) * 4, 1, 2, AZ) for i in range(14)]; R(27 + f * 8, 17, 3, 3, LJ)
    elif g == 'tank_boom':
        fundo((110, 140, 80)); [R(x, y, 7, 7, MR) for x, y in ((28, 6), (28, 13), (28, 30), (44, 20))]
        for x, y, c, s in ((6, 18, AZ, 1), (50, 30, VM, -1)):
            R(x, y, 10, 9, c); R(x + (9 if s > 0 else -8), y + 3, 9, 3, PR)
        O(22 + f * 8, 22, 2, AM)
    elif g == 'termo':
        for j, cs in enumerate(((CZ, AM, CZ, VD, CZ), (VD, CZ, AM, VD, CZ), (VD,) * 5)):
            [R(8 + i * 10, 6 + j * 11, 9, 9, c) for i, c in enumerate(cs) if j < 2 or i < 2 + f * 3]
    elif g == 'torneio':
        fundo((40, 20, 70)); P([(22, 8), (42, 8), (38, 24), (26, 24)], AM); R(30, 24, 4, 8, AM); R(22, 32, 20, 5, MR); L([(20, 10), (14, 14), (24, 20)], AM, 2); L([(44, 10), (50, 14), (40, 20)], AM, 2)
        [R(8 + i * 12, 2 + (i * 7 + f * 5) % 38, 2, 2, [VM, CI, VD, RS, BR][i]) for i in range(5)]
    elif g == 'trono':
        fundo((52, 20, 36)); R(22, 10, 20, 30, MR); P([(20, 10), (26, 16), (32, 4), (38, 16), (44, 10), (42, 20), (22, 20)], AM); gato(26, 20 + f)
        [R(4 + i * 52, 14 - f * i * 4, 5, 26, [VD, AZ][i]) for i in range(2)]
    elif g == 'uno':
        fundo((20, 60, 100)); [carta(8 + i * 12, 16 - (i % 2 == f) * 5, c) for i, c in enumerate((VM, AM, VD, AZ))]
    elif g == 'velha':
        fundo((44, 34, 66)); [(R(x, 4, 2, 36, BR)) for x in (26, 38)]; [R(15, y, 34, 2, BR) for y in (15, 27)]
        L([(17, 6), (23, 12)], VM, 2); L([(23, 6), (17, 12)], VM, 2); d.ellipse([29, 18, 35, 25], None, CI, 2)
        if f: L([(41, 30), (47, 37)], VM, 2); L([(47, 30), (41, 37)], VM, 2)
    elif g == 'vigilia':
        fundo((8, 12, 16)); R(6, 6, 20, 38, (26, 34, 40)); R(44, 12, 16, 22, (22, 44, 40))
        if f: O(16, 20, 5, (60, 60, 70)); R(13, 18, 2, 2, BR); R(18, 18, 2, 2, BR)
        [R(0, y, W, 1, (0, 0, 0)) for y in range(1, H, 3)]; R(48, 4, 3, 3, VM if f else PR)
    elif g == 'volley':
        fundo((90, 180, 235)); R(0, 34, W, 10, (230, 200, 130)); R(31, 18, 2, 17, BR); gato(8, 23 - f * 6, VM); gato(46, 23, AZ); O(18 + f * 22, 9 + f * 3, 4, BR)
    else:
        fundo((30, 30, 60)); gato(26, 14 + f)
    return im


def telas():
    n, col = len(IDS), 8
    folha = Image.new('RGB', (W * 2 * col, H * ((n + col - 1) // col)), PR)
    for i, g in enumerate(IDS):
        for f in (0, 1):
            folha.paste(tela(g, f), ((i % col * 2 + f) * W, i // col * H))
    folha.save(os.path.join(SAIDA, 'telas.webp'), lossless=True, method=6)
    print('telas', folha.size, ' '.join(IDS))
    return {'telas': [0, 0, folha.width, folha.height]}


def piso_cassino():
    rng, S = np.random.default_rng(11), 640
    base = rng.normal(0, 6, (S, S, 1)) + np.array((96, 24, 48), np.float32)
    img = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), 'RGB')
    d = ImageDraw.Draw(img)
    p = S / 4
    for i in range(-1, 5):
        for j in range(-1, 9):
            x, y = i * p + (j % 2) * p / 2, j * p / 2
            d.polygon([(x, y - p / 2), (x + p / 2, y), (x, y + p / 2), (x - p / 2, y)], outline=(140, 62, 64), width=5)
            for a in range(4):
                dx, dy = ((0, -1), (1, 0), (0, 1), (-1, 0))[a]
                d.ellipse([x + dx * 22 - 11, y + dy * 22 - 11, x + dx * 22 + 11, y + dy * 22 + 11], (132, 34, 62))
            d.ellipse([x - 9, y - 9, x + 9, y + 9], (196, 146, 72))
    return _salva(img, 'piso_cassino', 320, 320)


def parede_cassino():
    W, H = 640, 284
    x = np.arange(W)
    dobra = .72 + .28 * np.sin(x / 40 * np.pi * 2) ** 2 + .12 * np.sin(x / 16 * np.pi * 2)
    a = np.array((112, 22, 50), np.float32)[None, None] * dobra[None, :, None] * np.linspace(.55, 1.05, H)[:, None, None]
    img = Image.fromarray(np.clip(np.repeat(a, 1, 0), 0, 255).astype(np.uint8), 'RGB')
    d = ImageDraw.Draw(img)
    for i in range(0, W, 80):
        d.pieslice([i, -44, i + 80, 40], 0, 180, (70, 12, 34), outline=(214, 166, 80), width=5)
    d.rectangle([0, H - 60, W, H], (58, 30, 28))
    for i in range(0, W, 80):
        d.rectangle([i + 8, H - 48, i + 72, H - 10], (80, 42, 36), outline=(190, 142, 66), width=3)
    d.rectangle([0, H - 66, W, H - 56], (214, 166, 80))
    return _salva(img, 'parede_cassino', 320, 142)


def piso_dojo():
    rng, S = np.random.default_rng(13), 640
    img = Image.new('RGB', (S, S))
    for i in range(2):
        for j in range(2):
            h = (i + j) % 2
            w = 320
            y, x = np.mgrid[0:w, 0:w]
            v = x if h else y
            fibra = np.sin(v / 5 * np.pi * 2) * 7 + rng.normal(0, 5, (w, w)) + rng.normal(0, 7, w)[v]
            a = np.array((196, 176, 118), np.float32) * (1.0 if h else .94) + fibra[..., None]
            t = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGB')
            d = ImageDraw.Draw(t)
            for b in ((0, 0, 14, w), (w - 14, 0, w, w)) if not h else ((0, 0, w, 14), (0, w - 14, w, w)):
                d.rectangle(b, (74, 66, 52))
            d.rectangle([0, 0, w - 1, w - 1], outline=(52, 44, 34), width=4)
            img.paste(t, (i * w, j * w))
    return _salva(img, 'piso_dojo', 320, 320)


def parede_dojo():
    rng, W, H = np.random.default_rng(17), 640, 284
    a = rng.normal(0, 4, (H, W, 1)) + np.array((240, 228, 200), np.float32)
    a = a * np.linspace(.74, 1.02, H)[:, None, None]
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGB')
    d = ImageDraw.Draw(img)
    m = (86, 48, 30)
    for i in range(0, W, 40):
        d.line([(i, 0), (i, H - 60)], (124, 84, 56), 5)
    for j in range(30, H - 60, 52):
        d.line([(0, j), (W, j)], (124, 84, 56), 5)
    for i in range(0, W, 160):
        d.rectangle([i - 10, 0, i + 10, H], m)
    d.rectangle([0, 0, W, 16], m)
    d.rectangle([0, H - 60, W, H], (112, 66, 40))
    for i in range(0, W, 20):
        d.line([(i, H - 56), (i, H)], (82, 48, 30), 3)
    d.rectangle([0, H - 66, W, H - 54], m)
    return _salva(img, 'parede_dojo', 320, 142)


PINTADOS = {'piso_cassino': piso_cassino, 'parede_cassino': parede_cassino, 'piso_dojo': piso_dojo, 'parede_dojo': parede_dojo, 'piso_salao': piso_salao, 'parede_salao': parede_salao, 'telas': telas}


def faz(nome):
    return PINTADOS[nome]() if nome in PINTADOS else arte.objeto(nome)


if __name__ == '__main__':
    nomes = sys.argv[1:] or list(PINTADOS) + list(OBJ)
    with Pool(min(10, len(nomes))) as p:
        metas = p.map(faz, nomes, chunksize=1)
    caminho = os.path.join(SAIDA, 'meta.json')
    meta = json.load(open(caminho, encoding='utf-8'))
    for m in metas:
        meta.update(m)
    with open(caminho, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(meta, f, separators=(',', ':'), sort_keys=True)
