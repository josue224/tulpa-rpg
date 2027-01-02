"""Arte da praça da Vila do Perseus -> assets/vila/*.webp + meta.json

    python tools/vila/arte.py                 tudo (vários processos)
    python tools/vila/arte.py salao chao      só alguns (o meta.json é sempre regravado inteiro)

Projeção oblíqua: o ponto (x, altura, z) aparece na tela em (x, z − altura). O chão fica igual ao
mapa do jogo (nada é achatado), então posições, portas e colisões do js/60zq não mudam.
1 unidade do traçador = 100 px do mundo.
"""
import os, sys, json
import numpy as np
from multiprocessing import Pool
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from traco import Mat, Prim, Luz, rot, esf, eli, cx, cil, cone, tubo, render, _tapado, fbm  # noqa: E402
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
from scipy.spatial import cKDTree

SAIDA = os.path.join(AQUI, '..', '..', 'assets', 'vila')
ESC = 1.5          # pixels da imagem por px do mundo (objetos)
ESC_CHAO = 1.25    # idem, no chão
PI = np.pi
SOL = np.array([-.52, .74, .43])
SOL /= np.linalg.norm(SOL)
CONTORNO = (30, 20, 40)


class Obliqua:
    def __init__(self, x0, y0, w, h):
        self.x0, self.y0 = x0, y0
        self.W, self.H = int(round(w * ESC)), int(round(h * ESC))

    def raios(self, ss):
        W, H = int(self.W * ss), int(self.H * ss)
        x = (self.x0 + (np.arange(W) + .5) / ss / ESC) / 100
        y = (self.y0 + (np.arange(H) + .5) / ss / ESC) / 100
        X, Y = np.meshgrid(x.astype(np.float32), y.astype(np.float32))
        A = 14.0
        o = np.stack([X, np.full_like(X, A), Y + A], -1).reshape(-1, 3).astype(np.float32)
        d = np.repeat(np.array([[0, -.70710678, -.70710678]], np.float32), len(o), 0)
        return o, d, W, H


def U(x, y, z):
    return (x / 100, y / 100, z / 100)


def B(x, y, z, w, h, d, m, r=None, **k):
    """caixa pelo centro, medidas inteiras em px do mundo"""
    return cx(U(x, y, z), (w / 200, h / 200, d / 200), m, r, **k)


def E(x, y, z, rx, ry, rz, m, r=None, **k):
    return eli(U(x, y, z), (rx / 100, ry / 100, rz / 100), m, r, **k)


def C(x, y, z, r, h, m, rz=None, **k):
    return cil(U(x, y, z), r / 100, h / 100, m, rz=None if rz is None else rz / 100, **k)


def K(x, y, z, r, h, m, **k):
    return cone(U(x, y, z), r / 100, h / 100, m, **k)


def T(a, b, r, m, pontas=True):
    return tubo(U(*a), U(*b), r / 100, m, pontas)


def mat(cor, cor2=None, tex='ruido', esc=6, spec=.06, brilho=16, rug=.0, **k):
    return Mat(cor, spec=spec, brilho=brilho, tex=tex, esc=esc, rug=rug,
               cor2=cor2 or tuple(int(v * .74) for v in cor), **k)


def liso(cor, spec=.3, brilho=30, **k):
    return Mat(cor, spec=spec, brilho=brilho, **k)


MADEIRA = mat((142, 94, 54), (84, 52, 30), 'madeira', 7)
MADEIRA_E = mat((96, 60, 38), (54, 32, 20), 'madeira', 8)
PEDRA = mat((168, 162, 172), (106, 100, 118), 'ruido', 7, rug=.3)
PEDRA_C = mat((188, 176, 168), (130, 118, 122), 'ruido', 6, rug=.22)
OURO = Mat((236, 184, 74), spec=.8, brilho=40, metal=.7)
FERRO = mat((44, 38, 58), (22, 18, 30), 'ruido', 9, spec=.5, brilho=40)
CREME = mat((246, 232, 198), (214, 196, 158), 'reboco', 3)
BRANCO = mat((242, 244, 250), (208, 216, 232), 'ruido', 5, spec=.2)
FOLHA = mat((78, 140, 70), (38, 92, 52), 'ruido', 14, rug=.8)
VIDRO = liso((70, 96, 128), spec=.9, brilho=70, metal=.25)
TERRA = mat((108, 74, 52), (66, 44, 32), 'ruido', 9, rug=.4)

FLORES = [(240, 96, 128), (255, 208, 72), (178, 140, 255), (255, 250, 240), (255, 140, 70)]


def luz_janela(noite, cor=(255, 168, 48)):
    return Mat(cor, emis=.72) if noite else VIDRO


# ------------------------------------------------------------------ peças de casa
def pedras(x0, x1, z, y, alt, rng, m=PEDRA):
    l, x = [], x0
    while x < x1 - 6:
        w = min(x1 - x, rng.uniform(22, 40))
        l.append(E(x + w / 2, y, z, w / 2 * 1.04, alt / 2 * rng.uniform(.9, 1.15), 9, m))
        x += w
    return l


def folhagem(x, y, z, larg, rng, m=FOLHA, n=10, flores=True):
    l = []
    for i in range(n):
        px = x - larg / 2 + larg * (i + .5) / n + rng.uniform(-4, 4)
        l.append(E(px, y + rng.uniform(-2, 5), z + rng.uniform(-4, 4), 8, 7, 7, m))
        if flores:
            c = FLORES[rng.integers(len(FLORES))]
            l.append(E(px + rng.uniform(-5, 5), y + rng.uniform(5, 11), z + rng.uniform(2, 9), 3.6, 3.6, 3.6, liso(c, .2)))
    return l


def janela(x, y, z, w, h, noite, rng, moldura=MADEIRA_E, veneziana=None, floreira=True, arco=False):
    l = [B(x, y, z, w + 14, h + 14, 8, moldura), B(x, y, z + 3, w, h, 6, luz_janela(noite), sombra=False)]
    if arco:
        l += [C(x, y + h / 2, z, (w + 14) / 2, 8, moldura, rz=(w + 14) / 2) ]
    l += [B(x, y, z + 7, 5, h, 4, moldura), B(x, y, z + 7, w, 5, 4, moldura),
          B(x, y - h / 2 - 9, z + 7, w + 22, 7, 18, PEDRA_C), B(x, y + h / 2 + 9, z + 6, w + 20, 7, 14, moldura)]
    if veneziana:
        for s in (-1, 1):
            vx = x + s * (w / 2 + 17)
            l.append(B(vx, y, z + 5, 18, h + 8, 6, veneziana))
            l += [B(vx, y - h / 2 + 8 + i * 11, z + 9, 16, 4, 3, veneziana, rot(.5)) for i in range(int(h // 11))]
    if floreira:
        l += [B(x, y - h / 2 - 21, z + 14, w + 6, 15, 18, MADEIRA)]
        l += folhagem(x, y - h / 2 - 12, z + 15, w + 2, rng, n=6)
    return l


def porta(x, z, w, h, cor, noite, moldura=PEDRA_C):
    m = mat(cor, None, 'madeira', 9, spec=.15)
    r = w / 2
    l = [B(x, (h - r) / 2, z, w, h - r, 10, m), cil(U(x, h - r, z), r / 100, .10, m, r=rot(PI / 2)),
         B(x, 5, z + 12, w + 34, 10, 30, PEDRA_C), B(x, 13, z + 6, w + 14, 8, 18, PEDRA)]
    for i in range(13):
        a = PI * i / 12
        l.append(B(x + np.cos(a) * (r + 8), h - r + np.sin(a) * (r + 8), z + 5, 13, (r + 14) * PI / 12 * .88, 12, moldura, rot(0, 0, a)))
    for s in (-1, 1):
        l += [B(x + s * (r + 8), 12 + (i + .5) * (h - r - 12) / 4, z + 5, 13, (h - r - 12) / 4 * .88, 12, moldura) for i in range(4)]
    l += [B(x - w / 5 + i * w / 5, (h - r) / 2, z + 6, 3, h - r - 8, 2, MADEIRA_E) for i in range(3)]
    l += [B(x, (h - r) * .72, z + 7, w - 6, 5, 3, FERRO), B(x, (h - r) * .22, z + 7, w - 6, 5, 3, FERRO),
          E(x + w * .3, h * .4, z + 10, 4.5, 4.5, 4.5, OURO)]
    return l


def lanterna(x, y, z, noite, cor=(255, 190, 90)):
    return [B(x, y + 13, z, 18, 5, 18, FERRO), B(x, y, z, 13, 18, 13, Mat(cor, emis=1.5) if noite else liso((255, 226, 160), .6)),
            B(x, y - 11, z, 15, 4, 15, FERRO), B(x - 7, y, z + 7, 2.5, 22, 2.5, FERRO), B(x + 7, y, z + 7, 2.5, 22, 2.5, FERRO),
            E(x, y + 19, z, 4, 4, 4, FERRO)]


def telhado(cxm, w, zfrente, y0, zcume, y1, cor, rng, recuo=56, sobra=22, telha=28, escama=True):
    """água da frente em trapézio: fiadas de telhas arredondadas sobre um forro"""
    base = mat(tuple(int(v * .55) for v in cor), None, 'ruido', 5)
    tons = [mat(tuple(int(min(255, v * f)) for v in cor), None, 'ruido', 9, spec=.18, brilho=26) for f in (.76, .98, 1.16)]
    n = 9
    dz, dy = zcume - zfrente, y1 - y0
    comp = np.hypot(dz, dy)
    incl = rot(np.arctan2(dy, -dz))
    l = []
    for i in range(n):
        f = (i + .5) / n
        larg = w + 2 * sobra - 2 * (recuo + sobra) * f
        zz, yy = zfrente + dz * f, y0 + dy * f
        l.append(B(cxm, yy - 5, zz, larg, 8, comp / n * 1.3, base, incl))
        q = max(3, int(round(larg / telha)))
        passo = larg / q
        desl = (passo / 2) if i % 2 else 0
        for k in range(q + (0 if i % 2 else 0)):
            px = cxm - larg / 2 + passo * (k + .5) + desl * .5 - passo * .12
            m = tons[rng.integers(3)]
            alto = comp / n
            incl2 = rot(np.arctan2(dy, -dz) + .2)
            if escama:
                l += [B(px, yy + 1, zz, passo * .9, 5, alto * .8, m, incl2),
                      E(px, yy + 1 + alto * .3 * dy / comp * -1, zz - alto * .38 * dz / comp, passo * .45, 3.6, alto * .34, m, incl2)]
            else:
                l += [B(px, yy, zz, passo * .62, 5, alto * 1.16, m, incl), T((px - passo * .4, yy + dy / n * .5, zz + dz / n * .5),
                      (px - passo * .4, yy - dy / n * .5, zz - dz / n * .5), 3.4, m, False)[0]]
    topo = w - 2 * recuo
    l += T((cxm - topo / 2, y1 + 2, zcume), (cxm + topo / 2, y1 + 2, zcume), 9, tons[0])
    for s in (-1, 1):
        l += T((cxm + s * (w / 2 + sobra), y0, zfrente), (cxm + s * (topo / 2), y1 + 2, zcume), 7, tons[0])
    l += [B(cxm, y0 - 9, zfrente - 6, w + 2 * sobra - 6, 11, 14, MADEIRA_E)]
    return l


def corpo(a, w, zf, alt, m, rng, fundo=16, vigas=MADEIRA_E, base=True):
    mx = a + w / 2
    l = [B(mx, alt / 2, zf - fundo / 2, w, alt, fundo, m)]
    if vigas:
        for x in (a + 6, a + w - 6):
            l.append(B(x, alt / 2, zf + 2, 14, alt, 8, vigas))
        l.append(B(mx, alt - 44, zf + 2, w, 11, 8, vigas))
    if base:
        l += pedras(a - 4, a + w + 4, zf + 2, 13, 27, rng)
    return l


def casa(a, b, w, h, noite, rng, parede, cor_telha, cor_porta, vig=MADEIRA_E, vene=None, **tel):
    """casa padrão: mesma caixa da área sólida do js/60zq; porta no meio e janelas a ±0,3·w"""
    zf, mx = b + h, a + w / 2
    alt = h - 30
    l = corpo(a, w, zf, alt, parede, rng, vigas=vig)
    l += telhado(mx, w, zf + 24, h - 28, zf - 65, h - 65 + 70, cor_telha, rng, **tel)
    l += porta(mx, zf + 2, 68, 96, cor_porta, noite)
    for s in (-1, 1):
        l += janela(mx + s * w * .3, 68, zf + 1, 60, 48, noite, rng, veneziana=vene)
    l += lanterna(mx - 52, 78, zf + 16, noite) + lanterna(mx + 52, 78, zf + 16, noite)
    return l


def toldo(x, y, z, w, c1, c2, n=9):
    l = []
    passo = w / n
    for i in range(n):
        m = mat(c1 if i % 2 else c2, None, 'ruido', 12)
        px = x - w / 2 + passo * (i + .5)
        l += [B(px, y, z + 20, passo + 1, 6, 44, m, rot(.52)), E(px, y - 14, z + 39, passo / 2, 9, 4, m)]
    return l


# ------------------------------------------------------------------ os lugares
def salao(noite, rng):
    a, b, w, h = 890, 180, 420, 260
    mx, zf = a + w / 2, b + h
    par = mat((104, 88, 172), (72, 60, 128), 'tijolo', 2.3)
    l = casa(a, b, w, h, noite, rng, par, (64, 50, 128), (50, 36, 84), vig=mat((60, 46, 104), None, 'ruido', 6))
    neon = [Mat(c, emis=.95) for c in ((20, 220, 255), (255, 50, 200), (255, 196, 30))]
    for s in (-1, 1):
        x = mx + s * w * .3
        l += [B(x, 136, zf + 8, 96, 5, 5, neon[0 if s < 0 else 1], sombra=False),
              B(x - 46, 112, zf + 8, 5, 48, 5, neon[0 if s < 0 else 1], sombra=False),
              B(x + 46, 112, zf + 8, 5, 48, 5, neon[0 if s < 0 else 1], sombra=False)]
        for k, c in enumerate((0, 2, 1)):
            l += [E(x - 22 + k * 22, 112, zf + 10, 7, 7, 4, neon[c], sombra=False)]
    for x in (a + 16, a + w - 16):
        l += [B(x, 104, zf + 12, 10, 150, 10, FERRO)]
        l += [E(x, 44 + i * 26, zf + 18, 6, 8, 6, neon[i % 3], sombra=False) for i in range(6)]
    for i in range(15):
        l.append(E(a + 20 + i * 27.1, h - 40, zf + 30, 5.5, 5.5, 5.5, neon[2] if noite or i % 2 else liso((255, 244, 200), .7), sombra=False))
    # estrela no alto
    yc = h + 40
    l += [E(mx, yc, zf - 30, 24, 24, 10, OURO)]
    for i in range(5):
        an = PI / 2 + i * 2 * PI / 5
        l += T((mx, yc, zf - 28), (mx + np.cos(an) * 46, yc + np.sin(an) * 46, zf - 28), 8, OURO)
    return l


def cassino(noite, rng):
    a, b, w, h = 1560, 180, 420, 260
    mx, zf = a + w / 2, b + h
    par = mat((156, 48, 78), (110, 28, 56), 'reboco', 2.4)
    l = casa(a, b, w, h, noite, rng, par, (84, 28, 60), (52, 20, 34), vig=OURO)
    for s in (-1, 1):
        for dx in (64, 196):
            x = mx + s * dx
            l += [C(x, 108, zf + 12, 11, 190, CREME), C(x, 206, zf + 12, 16, 12, OURO), C(x, 16, zf + 12, 17, 22, OURO)]
    yc = h + 34
    l += [E(mx, yc, zf - 40, 58, 46, 40, mat((150, 40, 76), None, 'ruido', 8, spec=.5, brilho=40)),
          C(mx, yc - 34, zf - 40, 66, 12, OURO), E(mx, yc + 52, zf - 40, 9, 12, 9, OURO)]
    gema = Mat((255, 214, 110), emis=1.2)
    for dx, dy in ((0, 20), (-15, 0), (15, 0), (0, -20)):
        l.append(B(mx + dx * .9, yc + dy * .8, zf + 2, 15, 15, 8, gema, rot(0, 0, PI / 4), sombra=False))
    for s in (-1, 1):
        l += [B(mx + s * 47, 52, zf + 14, 14, 100, 10, mat((196, 40, 60), None, 'listra', 14, rug=.3)),
              E(mx + s * 47, 54, zf + 20, 11, 6, 8, OURO)]
    l += [B(mx, 2, zf + 40, 74, 4, 66, mat((176, 30, 54), None, 'ruido', 16, rug=.5))]
    return l


def dojo(noite, rng):
    a, b, w, h = 220, 180, 420, 260
    mx, zf = a + w / 2, b + h
    verm = mat((158, 48, 36), (108, 28, 22), 'madeira', 5, spec=.25, brilho=30)
    papel = Mat((255, 190, 90), emis=.78) if noite else mat((244, 236, 214), (222, 210, 184), 'ruido', 5)
    l = corpo(a, w, zf, h - 30, CREME, rng, vigas=verm, base=True)
    l += telhado(mx, w, zf + 30, h - 30, zf - 65, h + 5, (70, 72, 98), rng, recuo=70, sobra=36, telha=24, escama=False)
    for s in (-1, 1):
        l += T((mx + s * (w / 2 + 20), h - 38, zf + 30), (mx + s * (w / 2 + 62), h - 8, zf + 34), 9, mat((70, 72, 98)))
        x = mx + s * w * .3
        l += [B(x, 74, zf + 3, 92, 88, 8, verm), B(x, 74, zf + 6, 78, 74, 6, papel, sombra=False)]
        l += [B(x - 20 + k * 20, 74, zf + 10, 3.5, 74, 4, MADEIRA_E) for k in range(3)]
        l += [B(x, 50 + k * 24, zf + 10, 78, 3.5, 4, MADEIRA_E) for k in range(3)]
        for dx in (46, w / 2 - 14):
            l.append(C(mx + s * dx, (h - 30) / 2, zf + 14, 10, h - 30, verm))
        verm_luz = Mat((255, 110, 70), emis=1.35) if noite else liso((214, 60, 44), .4)
        lx = mx + s * 74
        l += [E(lx, 150, zf + 30, 16, 20, 16, verm_luz, sombra=False), C(lx, 171, zf + 30, 9, 5, FERRO),
              C(lx, 129, zf + 30, 9, 5, FERRO), B(lx, 118, zf + 30, 4, 16, 4, OURO)]
    l += porta(mx, zf + 2, 68, 96, (118, 44, 32), noite, moldura=verm)
    l += [B(mx, 6, zf + 30, 150, 12, 56, MADEIRA)]
    return l


def boutique(noite, rng):
    a, b, w, h = 1655, 690, 320, 210
    mx, zf = a + w / 2, b + h
    par = mat((188, 134, 96), (130, 84, 60), 'tijolo', 2.6)
    l = casa(a, b, w, h, noite, rng, par, (122, 82, 148), (88, 52, 110), vene=mat((92, 66, 124)))
    l += toldo(mx, 112, zf, 180, (150, 100, 180), (246, 236, 224))
    # manequim e carretel ao lado da porta
    for x in (a + 30,):
        l += [C(x, 12, zf + 30, 4, 26, FERRO), E(x, 40, zf + 30, 13, 20, 10, mat((226, 120, 150))),
              E(x, 64, zf + 30, 8, 9, 8, CREME)]
    l += [C(a + w - 28, 16, zf + 30, 13, 26, mat((80, 160, 150), None, 'listra', 20)),
          C(a + w - 28, 3, zf + 30, 18, 6, MADEIRA), C(a + w - 28, 31, zf + 30, 18, 6, MADEIRA)]
    return l


def chamine(x, z, topo, base, m):
    y1 = z - topo
    return [B(x, (y1 + base) / 2, z, 36, y1 - base, 36, m), B(x, y1 - 4, z, 46, 10, 46, PEDRA_C),
            B(x, y1 + 2, z, 24, 6, 24, FERRO)]


def padaria(noite, rng):
    a, b, w, h = 1360, 1060, 280, 200
    mx, zf = a + w / 2, b + h
    l = casa(a, b, w, h, noite, rng, CREME, (188, 82, 48), (126, 74, 40), vene=mat((72, 138, 118)))
    l += chamine(a + 220, zf - 62, b - 36, h - 40, mat((178, 96, 70), None, 'tijolo', 3))
    l += toldo(mx, 106, zf, 150, (220, 84, 70), (252, 240, 220), 8)
    pao = mat((214, 150, 74), (160, 100, 44), 'ruido', 10, spec=.25)
    l += [B(a + 34, 20, zf + 34, 54, 7, 34, MADEIRA), B(a + 14, 9, zf + 34, 5, 20, 24, MADEIRA_E), B(a + 54, 9, zf + 34, 5, 20, 24, MADEIRA_E)]
    l += [E(a + 20, 31, zf + 34, 11, 9, 12, pao), E(a + 40, 30, zf + 36, 13, 7, 9, pao), E(a + 55, 32, zf + 30, 6, 11, 6, pao)]
    l += [C(a + w - 24, 20, zf + 30, 19, 40, MADEIRA), C(a + w - 24, 10, zf + 30, 20, 4, FERRO), C(a + w - 24, 30, zf + 30, 20, 4, FERRO)]
    l += folhagem(a + w - 24, 44, zf + 30, 32, rng, n=5)
    return l


def spa(noite, rng):
    a, b, w, h = 1675, 1060, 280, 200
    mx, zf = a + w / 2, b + h
    par = mat((196, 232, 228), (160, 204, 204), 'reboco', 2.6)
    l = casa(a, b, w, h, noite, rng, par, (48, 136, 150), (44, 104, 118), vig=mat((92, 170, 174)), vene=None)
    l += chamine(a + 210, zf - 62, b - 30, h - 40, mat((110, 170, 180), None, 'ruido', 6))
    for s in (-1, 1):
        x = mx + s * (w / 2 - 22)
        l += [C(x, 13, zf + 34, 17, 24, mat((226, 190, 150))), C(x, 26, zf + 34, 20, 5, mat((200, 160, 122)))]
        for i in range(9):
            l.append(E(x + rng.uniform(-11, 11), 40 + rng.uniform(-8, 18), zf + 34 + rng.uniform(-9, 9), 5, 14, 4, FOLHA,
                       rot(rng.uniform(-.5, .5), 0, rng.uniform(-.6, .6))))
    bolha = liso((226, 250, 255), spec=1.0, brilho=80)
    for dx, dy, r in ((-36, 152, 9), (-22, 163, 5), (34, 156, 7), (46, 144, 4)):
        l.append(E(mx + dx, dy, zf + 26, r, r, r, bolha, sombra=False))
    return l


def iglu(noite, rng):
    cxm, zc, rx, ry, rz = 360, 922, 140, 152, 62
    neve = [mat(c, None, 'ruido', 7, spec=.25, brilho=30, rug=.12) for c in ((234, 244, 255), (218, 234, 252), (246, 250, 255))]
    junta = mat((140, 172, 214), (116, 148, 196), 'ruido', 8)
    linhas = 7
    l = []
    for j in range(linhas):
        f = j / linhas * (PI / 2)
        alto = ry / linhas * 1.5
        l.append(C(cxm, (j + .5) * ry / linhas * 1.05, zc, (rx - 12) * np.cos(f), ry / linhas * 1.1, junta, rz=(rz - 10) * np.cos(f)))
    for j in range(linhas):
        f0, f1 = j / linhas * (PI / 2), (j + 1) / linhas * (PI / 2)
        f = (f0 + f1) / 2
        q = max(5, int(round(18 * np.cos(f))))
        arco = np.hypot(rx * (np.cos(f0) - np.cos(f1)), ry * (np.sin(f1) - np.sin(f0)))
        for i in range(q):
            t = -PI + 2 * PI * (i + (.5 if j % 2 else 0)) / q
            if np.cos(t) < -.3:
                continue
            p = np.array((rx * np.cos(f) * np.sin(t), ry * np.sin(f), rz * np.cos(f) * np.cos(t)))
            nor = p / np.array((rx * rx, ry * ry, rz * rz))
            nor /= np.linalg.norm(nor)
            tg = np.array((rx * np.cos(t), 0, -rz * np.sin(t)))
            tg /= np.linalg.norm(tg)
            R = np.stack([tg, np.cross(nor, tg), nor], 1)
            larg = np.hypot(rx * np.cos(t), rz * np.sin(t)) * np.cos(f) * 2 * PI / q
            l.append(B(cxm + p[0], p[1], zc + p[2], larg * .93, arco * .91, 13, neve[rng.integers(3)], R))
    l.append(E(cxm, ry + 2, zc, 26, 10, 18, neve[2]))
    # entrada em arco
    zf = zc + rz + 6
    for k, zz in enumerate((zf - 22, zf - 2)):
        for i in range(9):
            a = PI * i / 8
            l.append(B(cxm + np.cos(a) * 60, 10 + np.sin(a) * 74, zz, 26, 27, 20, neve[(i + k) % 3], rot(0, 0, np.arctan2(np.sin(a) * 60, np.cos(a) * 74))))
    porta_m = Mat((255, 190, 110), emis=.9) if noite else mat((72, 44, 96), (44, 26, 64), 'ruido', 6)
    l += [B(cxm, 26, zf - 20, 92, 52, 10, porta_m, sombra=False), cil(U(cxm, 52, zf - 20), .46, .1, porta_m, r=rot(PI / 2), sombra=False)]
    l += [B(cxm, 3, zf + 12, 74, 6, 26, mat((196, 70, 90), None, 'listra', 12, rug=.4))]
    l += lanterna(cxm + 92, 34, zf + 12, noite, (140, 220, 255)) + [C(cxm + 92, 11, zf + 12, 4, 24, FERRO)]
    return l


def mural(noite, rng):
    l = [C(819, 36, 744, 8, 72, MADEIRA_E), C(921, 36, 744, 8, 72, MADEIRA_E),
         B(870, 76, 744, 150, 96, 10, mat((204, 158, 98), (160, 116, 66), 'ruido', 14, rug=.3))]
    for x, y, w, h in ((870, 128, 164, 11), (870, 24, 164, 11)):
        l.append(B(x, y, 747, w, h, 16, MADEIRA))
    for x in (793, 947):
        l.append(B(x, 76, 747, 11, 112, 16, MADEIRA))
    for i, (x, y, c) in enumerate(((825, 98, (255, 246, 220)), (872, 90, (255, 214, 228)), (916, 100, (214, 236, 255)),
                                   (842, 54, (224, 255, 216)), (902, 52, (255, 238, 158)))):
        l += [B(x, y, 751, 34, 32, 3, mat(c, None, 'ruido', 8), rot(0, 0, (-1) ** i * .08)),
              E(x, y + 13, 755, 4, 4, 4, liso(FLORES[i % 3], .6))]
    l += telhado(870, 160, 760, 134, 738, 152, (150, 72, 54), rng, recuo=20, sobra=10, telha=22)
    return l


def fonte(noite, rng):
    x0, z0 = 1100, 836
    agua = Mat((70, 176, 214), spec=1.0, brilho=90, metal=.35, tex='ruido', esc=3, cor2=(36, 120, 176), rug=.35)
    l = [C(x0, 5, z0, 104, 10, PEDRA, rz=54), C(x0, 14, z0, 88, 12, agua, rz=41)]
    n = 22
    for i in range(n):
        a = 2 * PI * i / n
        tx, tz = -np.sin(a) * 96, np.cos(a) * 48
        yaw = np.arctan2(-tz, tx)
        comp = np.hypot(tx, tz) * 2 * PI / n
        l.append(B(x0 + np.cos(a) * 96, 17, z0 + np.sin(a) * 48, comp * .92, 28, 17, PEDRA_C, rot(0, yaw, 0)))
        l.append(E(x0 + np.cos(a) * 96, 32, z0 + np.sin(a) * 48, comp * .52, 5, 10, PEDRA, rot(0, yaw, 0)))
    l += [C(x0, 30, z0, 26, 36, PEDRA), C(x0, 52, z0, 17, 30, PEDRA_C), C(x0, 66, z0, 45, 10, PEDRA_C, rz=28),
          C(x0, 58, z0, 30, 8, PEDRA, rz=20), C(x0, 72, z0, 38, 4, agua, rz=23), C(x0, 86, z0, 9, 30, PEDRA)]
    for i in range(12):
        a = 2 * PI * i / 12
        l.append(E(x0 + np.cos(a) * 42, 72, z0 + np.sin(a) * 26, 8, 5, 6, PEDRA_C))
    # o gatinho de pedra lá no alto
    gato = mat((196, 202, 220), (150, 156, 178), 'ruido', 9, spec=.4, brilho=30)
    l += [E(x0, 110, z0, 15, 17, 12, gato), E(x0, 135, z0 + 2, 15, 13, 12, gato),
          K(x0 - 10, 150, z0, 7, 16, gato), K(x0 + 10, 150, z0, 7, 16, gato),
          E(x0 - 6, 136, z0 + 13, 2.6, 3, 2, FERRO), E(x0 + 6, 136, z0 + 13, 2.6, 3, 2, FERRO),
          E(x0, 99, z0 + 8, 13, 5, 8, gato)]
    l += T((x0 + 14, 104, z0 - 4), (x0 + 24, 130, z0 - 6), 4.5, gato)
    return l


def poste(noite, rng):
    vidro = Mat((255, 206, 112), emis=1.5) if noite else liso((238, 226, 188), spec=.8, brilho=60)
    l = [C(0, 5, 0, 12, 10, PEDRA), C(0, 14, 0, 7, 10, FERRO), C(0, 55, 0, 4.2, 84, FERRO), C(0, 90, 0, 7, 5, FERRO),
         B(0, 104, 0, 17, 22, 17, vidro), B(0, 118, 0, 27, 5, 27, FERRO), K(0, 126, 0, 16, 13, FERRO), E(0, 135, 0, 4, 4, 4, OURO)]
    for sx in (-10, 10):
        for sz in (-9, 9):
            l.append(B(sx, 104, sz, 2.6, 26, 2.6, FERRO))
    l.append(B(0, 92, 0, 25, 4, 25, FERRO))
    return l


def tronco(k, rng):
    casca = mat((116, 78, 52), (66, 42, 30), 'ruido', 12, rug=.6)
    l = T((0, 2, 0), (-2, 34, 0), 10, casca) + T((-2, 34, 0), (1, 62, 0), 8, casca)
    l += T((0, 40, 0), (-20, 66, 2), 5, casca) + T((0, 46, 0), (20, 70, -2), 4.5, casca)
    for a in (0.3, 2.3, 3.9, 5.5):
        l += T((0, 10, 0), (np.cos(a) * 20, 1, np.sin(a) * 11), 4.5, casca)
    return l


COPAS = [((76, 140, 52), (30, 82, 44)), ((42, 122, 108), (18, 68, 78)), ((226, 112, 156), (158, 60, 112))]


def copa(k, rng):
    c1, c2 = COPAS[k]
    tons = [mat(tuple(int(min(255, v * f)) for v in c1), c2, 'ruido', 16, rug=.9) for f in (.7, 1.0, 1.34)]
    l = [E(0, 78, 0, 38, 28, 28, tons[0]), E(-2, 100, 0, 28, 24, 22, tons[1])]
    centros = [(-30, 72, 6, 24), (30, 74, 2, 23), (-16, 96, 12, 24), (18, 98, 8, 22), (0, 116, 2, 20), (2, 70, 22, 24), (-38, 88, -4, 17), (38, 92, -6, 16)]
    for cx_, cy, cz, r in centros:
        l.append(E(cx_, cy, cz, r * .82, r * .7, r * .66, tons[0]))
        for _ in range(46):
            v = rng.standard_normal(3)
            v /= np.linalg.norm(v)
            if v[2] < -.4 or v[1] < -.5:
                continue
            l.append(E(cx_ + v[0] * r, cy + v[1] * r * .86, cz + v[2] * r * .8, 6, 2.8, 4.4,
                       tons[2] if v[1] > .35 else tons[rng.integers(2)], rot(rng.uniform(-.8, .8), rng.uniform(0, 3), rng.uniform(-.8, .8))))
    if k == 0:
        l += [E(x, y, z, 5.5, 5.8, 5.5, liso((226, 62, 60), .6)) for x, y, z in ((-26, 66, 28), (20, 84, 29), (34, 66, 20), (-6, 104, 22))]
    return l


# objeto -> (função, caixa da imagem em px do mundo, tem camada de noite)
def _caixa(a, b, w, h, cima=110, lado=70, baixo=80):
    return (a - lado, b - cima, w + 2 * lado, h + cima + baixo)


OBJETOS = {
    'salao': (salao, _caixa(890, 180, 420, 260), True),
    'cassino': (cassino, _caixa(1560, 180, 420, 260, cima=140), True),
    'dojo': (dojo, _caixa(220, 180, 420, 260, lado=90), True),
    'boutique': (boutique, _caixa(1655, 690, 320, 210), True),
    'padaria': (padaria, _caixa(1360, 1060, 280, 200), True),
    'spa': (spa, _caixa(1675, 1060, 280, 200), True),
    'casa': (iglu, (190, 730, 340, 300), True),
    'mural': (mural, (770, 590, 200, 180), False),
    'fonte': (fonte, (976, 668, 248, 240), False),
    'poste': (poste, (-30, -148, 60, 166), True),
}
for _k in range(3):
    OBJETOS['tronco%d' % _k] = (lambda noite, rng, k=_k: tronco(k, rng), (-40, -92, 80, 108), False)
    OBJETOS['copa%d' % _k] = (lambda noite, rng, k=_k: copa(k, rng), (-78, -152, 156, 140), False)

SEM_CONTORNO = ()
ORDEM = list(OBJETOS)


def vivo(img, sat=1.3, gama=1.14):
    c = img[..., :3].astype(np.float32) / 255
    lum = (c * (.3, .59, .11)).sum(-1, keepdims=True)
    c = np.clip(lum + (c - lum) * sat, 0, 1) ** gama
    img[..., :3] = (c * 255 + .5).astype(np.uint8)
    return img


def sol(forca=1.5):
    return Luz(SOL * 300, (255, 240, 214), forca, raio=5, alcance=1e6)


def luzes():
    return [sol(1.22), Luz((60, 30, 80), (150, 176, 255), .22, raio=0, alcance=1e6)]


def contorno(img, r=2):
    a = img[..., 3].astype(np.float32) / 255
    d = ndimage.maximum_filter(a, footprint=np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r + .3)
    d = ndimage.gaussian_filter(d, .5)
    saida = np.zeros_like(img, np.float32)
    borda = d * .92 * (1 - a)
    out = a + borda
    cor = (img[..., :3].astype(np.float32) * a[..., None] + np.array(CONTORNO, np.float32) * borda[..., None]) / np.maximum(out, 1e-4)[..., None]
    saida[..., :3] = cor
    saida[..., 3] = out * 255
    return np.clip(saida, 0, 255).astype(np.uint8)


def recorta(img):
    ys, xs = np.nonzero(img[..., 3] > 6)
    if not len(ys):
        return img, (0, 0)
    y0, y1, x0, x1 = max(0, ys.min() - 2), ys.max() + 3, max(0, xs.min() - 2), xs.max() + 3
    return img[y0:y1, x0:x1], (x0, y0)


def objeto(nome):
    fn, (bx, by, bw, bh), tem_noite = OBJETOS[nome]
    cam = Obliqua(bx, by, bw, bh)
    sem = 100 + ORDEM.index(nome)
    cena = fn(False, np.random.default_rng(sem))
    img = render(cena, cam, luzes(), amb=(96, 92, 140), ss=1.6, ao=7, amostras=3, alfa=True, expo=.86)
    img = contorno(vivo(img))
    img, (ox, oy) = recorta(img)
    Image.fromarray(img, 'RGBA').save(os.path.join(SAIDA, nome + '.webp'), quality=86, method=6)
    meta = {nome: [round(bx + ox / ESC, 2), round(by + oy / ESC, 2), round(img.shape[1] / ESC, 2), round(img.shape[0] / ESC, 2)]}
    if tem_noite:
        cena = fn(True, np.random.default_rng(sem))
        n = render(cena, cam, [], amb=(0, 0, 0), ss=1.3, ao=0, alfa=True)
        brilho = n[..., :3].max(2).astype(np.float32) / 255
        n[..., 3] = np.where(brilho > .12, n[..., 3], 0)
        n, (ox, oy) = recorta(n)
        Image.fromarray(n, 'RGBA').save(os.path.join(SAIDA, nome + '_n.webp'), quality=84, method=6)
        meta[nome + '_n'] = [round(bx + ox / ESC, 2), round(by + oy / ESC, 2), round(n.shape[1] / ESC, 2), round(n.shape[0] / ESC, 2)]
    print(nome, img.shape[1], 'x', img.shape[0], flush=True)
    return meta


# ------------------------------------------------------------------ chão
MW, MH = 2200, 1500
POSTES = [(600, 640), (1330, 640), (760, 1080), (1440, 1080), (300, 640), (1950, 640), (1100, 1180)]
ARVORES = [(90, 230, 0), (720, 150, 1), (760, 330, 0), (1440, 150, 0), (1450, 380, 1), (2090, 210, 1), (2110, 520, 0), (110, 520, 1),
           (680, 1130, 0), (120, 1160, 1), (1180, 1210, 1), (1010, 1380, 0), (2100, 860, 0), (2110, 1380, 1), (1380, 800, 1),
           (560, 720, 1), (660, 900, 0), (90, 1400, 0)]
RUAS = [([(430, 470), (430, 590), (1770, 590), (1770, 470)], 88), ([(1100, 470), (1100, 860)], 100),
        ([(360, 1020), (360, 1100), (870, 1100), (1100, 900)], 78), ([(1100, 900), (1300, 990), (1300, 1330), (1960, 1330)], 78),
        ([(1300, 990), (1600, 975), (1815, 950)], 72), ([(1100, 590), (870, 800)], 58),
        ([(1815, 900), (1815, 950)], 60), ([(1500, 1262), (1500, 1330)], 56), ([(1815, 1262), (1815, 1330)], 56)]
S = ESC_CHAO


def campo(rng, esc, w, h):
    """ruído suave: grade grossa ampliada"""
    g = rng.random((int(h / esc) + 3, int(w / esc) + 3)).astype(np.float32)
    return ndimage.zoom(g, esc, order=3)[:h, :w]


def mistura(img, mascara, cor):
    m = mascara[..., None]
    img *= 1 - m
    img += np.array(cor, np.float32) * m


def voronoi(W, H, passo, rng, esticar=1.0):
    nx, ny = int(W / passo) + 3, int(H / (passo * esticar)) + 3
    gx, gy = np.meshgrid(np.arange(-1, nx - 1), np.arange(-1, ny - 1))
    sem = np.stack([(gx + (gy % 2) * .5 + rng.uniform(-.28, .28, gx.shape)) * passo,
                    (gy + rng.uniform(-.28, .28, gx.shape)) * passo * esticar], -1).reshape(-1, 2)
    yy, xx = np.mgrid[0:H, 0:W]
    d, i = cKDTree(sem).query(np.stack([xx, yy], -1).reshape(-1, 2), k=2)
    return (d[:, 1] - d[:, 0]).reshape(H, W).astype(np.float32), i[:, 0].reshape(H, W), len(sem)


def relevo(borda, largura):
    """altura arredondada da pedra -> luz vinda de cima à esquerda"""
    alt = np.sqrt(np.clip(borda / largura, 0, 1))
    alt = ndimage.gaussian_filter(alt, .8)
    gy, gx = np.gradient(alt)
    return np.clip((gx + gy) * 2.4, -.6, .6), alt


def chao_pintado():
    rng = np.random.default_rng(4021)
    W, H = int(MW * S), int(MH * S)
    img = np.empty((H, W, 3), np.float32)
    img[:] = (86, 142, 84)
    mistura(img, np.clip((campo(rng, 260, W, H) - .42) * 2.4, 0, 1), (118, 164, 80))
    mistura(img, np.clip((campo(rng, 150, W, H) - .5) * 2.6, 0, 1), (64, 120, 86))
    mistura(img, np.clip((campo(rng, 46, W, H) - .55) * 2, 0, 1), (132, 176, 92))
    img += (campo(rng, 5, W, H) - .5)[..., None] * 26

    # ---- terra batida e pedras das ruas ----
    m = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(m)
    for pts, larg in RUAS:
        q = [(x * S, y * S) for x, y in pts]
        d.line(q, 255, int(larg * S), joint='curve')
        for x, y in q:
            d.ellipse([x - larg * S / 2, y - larg * S / 2, x + larg * S / 2, y + larg * S / 2], 255)
    ruas = np.array(m, np.float32) / 255
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dx = (campo(rng, 24, W, H) - .5) * 16
    dy = (campo(rng, 24, W, H) - .5) * 16
    ruas = ndimage.map_coordinates(ruas, [yy + dy, xx + dx], order=1, mode='nearest')
    praca = np.hypot((xx / S - 1100) / 296, (yy / S - 850) / 202)
    dist = ndimage.distance_transform_edt(ruas < .5)
    mistura(img, np.clip(1 - dist / 20, 0, 1) * (ruas < .5) * .8, (150, 118, 82))
    terra = (ruas > .5).astype(np.float32)
    mistura(img, terra, (182, 148, 108))
    img += ((campo(rng, 9, W, H) - .5) * 30 + (campo(rng, 60, W, H) - .5) * 22)[..., None] * terra[..., None]

    borda, ids, n = voronoi(W, H, 27 * S, rng, .82)
    luz, alt = relevo(borda - 2.2 * S, 7 * S)
    tons = np.array([(214, 196, 162), (198, 180, 152), (226, 210, 180), (184, 170, 150), (206, 184, 150), (190, 178, 168)], np.float32)
    cor = tons[rng.integers(0, len(tons), n)][ids] * (1 + luz * .34)[..., None]
    cor += ((campo(rng, 4, W, H) - .5) * 20)[..., None]
    dentro = ndimage.distance_transform_edt(ruas > .5)
    falha = np.array(rng.random(n) < .05)[ids] | (np.array(rng.random(n) < .5)[ids] & (dentro < 12 * S))
    pedra = np.clip((borda - 2.4 * S) / 1.5, 0, 1) * terra * np.clip((dentro - 4 * S) / 3, 0, 1) * ~falha
    sombra = np.roll(pedra, (int(2.5 * S), int(2 * S)), (0, 1)) * (1 - pedra) * terra
    img *= (1 - sombra * .3)[..., None]
    img = img * (1 - pedra[..., None]) + cor * pedra[..., None]

    # ---- a praça: anéis de lajes ----
    rx, ry = (xx / S - 1100), (yy / S - 850) * (290 / 196)
    r = np.hypot(rx, ry)
    ang = np.arctan2(ry, rx)
    anel = np.floor(r / 37).astype(np.int64)
    qt = np.maximum(6, (anel * 2 + 1) * 4)
    u = (ang / (2 * PI) + .5) * qt + (anel % 2) * .5
    seg = np.floor(u).astype(np.int64)
    mr = np.minimum(r % 37, 37 - r % 37)
    ma = np.minimum(u % 1, 1 - u % 1) / qt * 2 * PI * np.maximum(r, 1)
    b2 = np.minimum(mr, ma) * S
    luz, _ = relevo(b2 - 1.5 * S, 5 * S)
    sorte = rng.random((9, 80)).astype(np.float32)
    v = sorte[np.clip(anel, 0, 8), seg % 80]
    claro, escuro = np.array((238, 220, 184), np.float32), np.array((204, 178, 146), np.float32)
    cor = escuro + (claro - escuro) * v[..., None]
    cor[anel % 3 == 2] = (cor[anel % 3 == 2] * np.array((.9, .9, 1.02), np.float32))
    cor = cor * (1 + luz * .26)[..., None] + ((campo(rng, 5, W, H) - .5) * 18)[..., None]
    cor *= np.clip(.62 + (b2 - 1 * S) / (2.4 * S) * .38, .62, 1)[..., None]
    na = (praca <= .985).astype(np.float32)
    img = img * (1 - na[..., None]) + cor * na[..., None]
    meio = np.clip(1 - np.abs(praca - 1.012) / .028, 0, 1)
    mistura(img, np.clip(meio * 2, 0, 1), (132, 108, 96))
    img *= (1 - np.clip(1 - np.abs(praca - 1.05) / .03, 0, 1) * .28)[..., None]
    # os cinco Elementos encravados na borda (Fé, Natureza, Inexistência, Ilusão, Verdade)
    for i, c in enumerate(((255, 206, 90), (110, 200, 110), (150, 110, 220), (240, 120, 180), (96, 170, 240))):
        a = -PI / 2 + i * 2 * PI / 5
        px, py = (1100 + np.cos(a) * 240) * S, (850 + np.sin(a) * 162) * S
        q = np.abs(xx - px) + np.abs(yy - py) * 1.25
        mistura(img, np.clip((19 * S - q) / 2, 0, 1), (112, 88, 80))
        mistura(img, np.clip((14 * S - q) / 2, 0, 1), c)
        mistura(img, np.clip((6 * S - np.abs(xx - px + 3 * S) - np.abs(yy - py + 3 * S)) / 2, 0, 1) * .6, (255, 255, 255))

    # ---- lago ----
    wob = (campo(rng, 55, W, H) - .5) * .16
    e = np.hypot((xx / S - 380) / 188, (yy / S - 1298) / 92) + wob
    mistura(img, np.clip((1.2 - e) * 14, 0, 1), (150, 128, 88))
    mistura(img, np.clip((1.1 - e) * 20, 0, 1), (88, 84, 74))
    agua = np.clip((1.02 - e) * 40, 0, 1)
    fundo = np.array((116, 196, 198), np.float32) + (np.array((30, 88, 128), np.float32) - (116, 196, 198)) * np.clip((1 - e) * 1.5, 0, 1)[..., None]
    fundo += ((campo(rng, 30, W, H) - .5) * 30)[..., None]
    img = img * (1 - agua[..., None]) + fundo * agua[..., None]
    mistura(img, np.clip(1 - np.abs(e - .985) / .02, 0, 1) * .55, (220, 244, 240))
    refl = np.clip(1 - np.hypot((xx / S - 320) / 70, (yy / S - 1265) / 18), 0, 1)
    mistura(img, refl * .45 * agua, (210, 236, 255))

    # ---- miudezas desenhadas ----
    base = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')
    cam = Image.new('RGBA', base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(cam)
    livre = (ruas < .5) & (praca > 1.1) & (e > 1.22)

    def pos(margem=0):
        while True:
            x, y = rng.uniform(0, MW - 1), rng.uniform(0, MH - 1)
            if livre[int(y * S), int(x * S)]:
                return x, y

    def el(x, y, rx, ry, cor):
        d.ellipse([(x - rx) * S, (y - ry) * S, (x + rx) * S, (y + ry) * S], cor)

    def folha(x, y, dx, dy, cor, lw):
        d.line([(x * S, y * S), ((x + dx * .4) * S, (y + dy * .7) * S), ((x + dx) * S, (y + dy) * S)], cor, max(1, int(lw * S)), joint='curve')

    for _ in range(5200):                                   # tufos de capim
        x, y = pos()
        esc, cla = (38, 92, 56, 150), (168, 208, 104, 190)
        for k in range(int(rng.integers(3, 6))):
            dx = rng.uniform(-6, 6)
            folha(x + k * 1.6 - 4, y, dx, -rng.uniform(5, 13), esc, 2)
        folha(x - 1, y - 1, rng.uniform(-3, 3), -rng.uniform(6, 12), cla, 1.2)
    for _ in range(170):                                    # canteiros de flores
        x, y = pos()
        c = FLORES[rng.integers(len(FLORES))]
        for _ in range(int(rng.integers(3, 9))):
            px, py = x + rng.uniform(-20, 20), y + rng.uniform(-11, 11)
            if not livre[int(np.clip(py, 0, MH - 1) * S), int(np.clip(px, 0, MW - 1) * S)]:
                continue
            el(px + 1.5, py + 2.5, 5, 2.4, (24, 56, 40, 90))
            folha(px, py + 3, -3, -2, (46, 106, 58, 220), 2)
            for k in range(5):
                a = k * 2 * PI / 5 + px
                el(px + np.cos(a) * 3.1, py + np.sin(a) * 2.7, 2.6, 2.4, c + (255,))
            el(px, py, 1.8, 1.7, (250, 196, 60, 255) if c != (255, 208, 72) else (196, 110, 40, 255))
    for _ in range(520):                                    # pedrinhas e trevos
        x, y = pos()
        if rng.random() < .35:
            r_ = rng.uniform(2.5, 6)
            el(x + 1, y + 1.5, r_, r_ * .6, (30, 50, 40, 110))
            el(x, y, r_, r_ * .62, (168, 164, 160, 255))
            el(x - r_ * .25, y - r_ * .2, r_ * .5, r_ * .28, (212, 208, 202, 255))
        else:
            for k in range(3):
                a = k * 2.1 + x
                el(x + np.cos(a) * 2.6, y + np.sin(a) * 2, 2.8, 2.4, (60, 128, 70, 220))
    # juncos, pedras da margem e vitórias-régias
    for k in range(52):
        a = k / 52 * 2 * PI + rng.uniform(-.05, .05)
        x, y = 380 + np.cos(a) * 198, 1298 + np.sin(a) * 100
        r_ = rng.uniform(6, 12)
        el(x + 2, y + 3, r_, r_ * .6, (20, 40, 40, 110))
        el(x, y, r_, r_ * .64, (136, 132, 140, 255))
        el(x - r_ * .25, y - r_ * .22, r_ * .55, r_ * .3, (188, 184, 190, 255))
    for bx, by in ((205, 1268), (222, 1336), (540, 1250), (556, 1318), (300, 1212), (470, 1388)):
        for _ in range(14):
            x = bx + rng.uniform(-18, 18)
            y = by + rng.uniform(-6, 6)
            alt = rng.uniform(18, 40)
            folha(x, y, rng.uniform(-9, 9), -alt, (46, 108, 62, 255), 2.4)
            if rng.random() < .25:
                el(x + rng.uniform(-3, 3), y - alt * .9, 2.6, 7, (122, 78, 44, 255))
    for x, y, rr, flor in ((296, 1282, 25, 1), (424, 1334, 22, 0), (474, 1270, 19, 1), (352, 1352, 14, 0)):
        el(x + 3, y + 5, rr, rr * .45, (12, 50, 70, 110))
        el(x, y, rr, rr * .45, (64, 146, 88, 255))
        el(x - 2, y - 1.5, rr * .72, rr * .3, (96, 176, 100, 255))
        d.pieslice([(x - rr - 1) * S, (y - rr * .45 - 1) * S, (x + rr + 1) * S, (y + rr * .45 + 1) * S], 300, 334, (44, 112, 140, 255))
        if flor:
            for k in range(6):
                a = k * PI / 3
                el(x - 5 + np.cos(a) * 5, y - 5 + np.sin(a) * 3, 4, 2.6, (255, 186, 214, 255))
            el(x - 5, y - 5.5, 3, 2.4, (255, 220, 90, 255))
    base = Image.alpha_composite(base, cam)
    return np.array(base.convert('RGB'), np.float32)


def moitas(img):
    """arbustos na borda do mapa: fecham a praça sem mexer nos caminhos"""
    rng = np.random.default_rng(77)
    cam = Obliqua(-30, -30, 150, 110)
    prontas = []
    for k in range(3):
        l = []
        for i in range(34):
            x = rng.uniform(-42, 42)
            l.append(E(x, rng.uniform(10, 30) - abs(x) * .25, rng.uniform(-14, 14), rng.uniform(11, 21), rng.uniform(9, 17), 14,
                       mat(((56, 118, 66), (74, 140, 74), (48, 104, 78))[k], None, 'ruido', 16, rug=.9)))
        s = render(l, Obliqua(-75, -60, 150, 90), luzes(), amb=(80, 88, 130), ss=1.4, ao=6, amostras=2, alfa=True, expo=.9)
        s = Image.fromarray(contorno(vivo(s), 1), 'RGBA').resize((int(150 * S), int(90 * S)), Image.LANCZOS)
        prontas.append(s)
    base = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).convert('RGBA')
    lugares = []
    for x in range(20, MW, 62):
        lugares += [(x + rng.uniform(-14, 14), rng.uniform(4, 26)), (x + rng.uniform(-14, 14), MH - rng.uniform(-4, 18))]
    for y in range(60, MH - 40, 54):
        lugares += [(rng.uniform(-8, 20), y + rng.uniform(-10, 10)), (MW - rng.uniform(-8, 20), y + rng.uniform(-10, 10))]
    for x, y in sorted(lugares, key=lambda p: p[1]):
        s = prontas[rng.integers(3)]
        base.alpha_composite(s, (int((x - 75) * S), int((y - 60) * S))) if x >= 75 and y >= 60 else base.paste(s, (int((x - 75) * S), int((y - 60) * S)), s)
    return np.array(base.convert('RGB'), np.float32)


def sombras(img):
    """sombra projetada pelo sol e escurecimento de contato de tudo que fica de pé"""
    H, W = img.shape[:2]
    mapa = np.zeros((H // 2 + 1, W // 2 + 1), np.float32)
    rng = np.random.default_rng(9)
    coisas = []
    for nome in ('salao', 'cassino', 'dojo', 'boutique', 'padaria', 'spa', 'casa', 'mural', 'fonte'):
        fn, (bx, by, bw, bh), _ = OBJETOS[nome]
        coisas.append((fn(False, np.random.default_rng(100 + ORDEM.index(nome))), (bx, by, bw, bh)))
    for x, y in POSTES:
        cena = poste(False, rng)
        for p in cena:
            p.c = p.c + np.array((x / 100, 0, y / 100))
        coisas.append((cena, (x - 40, y - 120, 80, 140)))
    for x, y, k in ARVORES:
        cena = tronco(k, np.random.default_rng(3)) + copa(k, np.random.default_rng(100 + ORDEM.index('copa%d' % k)))[:12]
        for p in cena:
            p.c = p.c + np.array((x / 100, 0, y / 100))
        coisas.append((cena, (x - 90, y - 90, 200, 140)))
    passo = 2 / S      # meia resolução
    for cena, (bx, by, bw, bh) in coisas:
        x0, x1 = max(0, bx - 10), min(MW, bx + bw + 150)
        y0, y1 = max(0, by), min(MH, by + bh + 20)
        xs = np.arange(int(x0 / passo), int(x1 / passo))
        ys = np.arange(int(y0 / passo), int(y1 / passo))
        if not len(xs) or not len(ys):
            continue
        X, Y = np.meshgrid(xs * passo / 100, ys * passo / 100)
        O = np.stack([X, np.full_like(X, .004), Y], -1).reshape(-1, 3).astype(np.float32)
        sd = np.zeros(len(O), np.float32)
        d = np.repeat(SOL.astype(np.float32)[None], len(O), 0)
        sd += _tapado(cena, O, d, np.full(len(O), 30, np.float32)) * .55
        ao = np.zeros(len(O), np.float32)
        for _ in range(8):
            v = rng.standard_normal((len(O), 3)).astype(np.float32)
            v[:, 1] = np.abs(v[:, 1])
            v /= np.linalg.norm(v, axis=1, keepdims=True)
            ao += _tapado(cena, O, v, np.full(len(O), .6, np.float32))
        sd += ao / 8 * .6
        bloco = np.clip(sd, 0, .8).reshape(len(ys), len(xs))
        alvo = mapa[ys[0]:ys[0] + len(ys), xs[0]:xs[0] + len(xs)]
        np.maximum(alvo, bloco[:alvo.shape[0], :alvo.shape[1]], out=alvo)
    mapa = ndimage.gaussian_filter(mapa, 2.2)
    mapa = np.array(Image.fromarray(mapa, 'F').resize((W + 2, H + 2), Image.BILINEAR))[:H, :W]
    tinta = np.array((30, 34, 74), np.float32)
    return img * (1 - mapa[..., None] * .82) + tinta * mapa[..., None] * .82


def chao(_=None):
    img = chao_pintado()
    img = moitas(img)
    img = sombras(img)
    H, W = img.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    v = np.clip(np.hypot((xx / W - .5) * 1.7, (yy / H - .5) * 1.7) - .72, 0, 1)
    img *= (1 - v * .28)[..., None]
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), 'RGB').save(os.path.join(SAIDA, 'chao.webp'), quality=80, method=6)
    print('chao', W, 'x', H, flush=True)
    return {}


def faz(nome):
    return chao() if nome == 'chao' else objeto(nome)


if __name__ == '__main__':
    os.makedirs(SAIDA, exist_ok=True)
    nomes = sys.argv[1:] or ['chao'] + ORDEM
    with Pool(min(10, len(nomes))) as p:
        metas = p.map(faz, nomes, chunksize=1)
    caminho = os.path.join(SAIDA, 'meta.json')
    meta = json.load(open(caminho, encoding='utf-8')) if os.path.exists(caminho) else {}
    for m in metas:
        meta.update(m)
    with open(caminho, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(meta, f, separators=(',', ':'), sort_keys=True)
