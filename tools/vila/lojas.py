"""Lojas da Vila -> assets/vila: cenário de dentro (loja_*) e ícones do que se compra (ic_*)

    python tools/vila/lojas.py            tudo
    python tools/vila/lojas.py ic_peixe   só alguns
Mesma projeção e materiais do arte.py; o meta.json é acrescentado, nunca refeito.
Cenário: 640 x 300, com o chão em y = 0 (o boneco fica no meio, à frente do balcão).
"""
import os, sys, json
import numpy as np
from multiprocessing import Pool
import arte
from arte import B, E, C, T, K, mat, liso, OURO, FERRO, MADEIRA, MADEIRA_E, CREME, BRANCO, PEDRA, PEDRA_C, FOLHA, VIDRO, SAIDA
from interior import D, neon, planta

LARG, ALT, CHAO = 640, 380, 326      # caixa da cena em px: x -320..320, y -326..54


def parede(cor, cor2, rodape=MADEIRA_E, tex='reboco', esc=4):
    m = mat(cor, cor2, tex, esc)
    return [B(0, 115, -110, 700, 250, 8, m), B(0, 14, -104, 700, 28, 8, rodape)]


def chao(m, junta=None):
    l = [B(0, -6, -20, 700, 10, 200, m)]
    if junta:
        l += [B(x, -.8, -20, 2, 1, 200, junta) for x in range(-300, 320, 60)]
        l += [B(0, -.8, z, 700, 1, 2, junta) for z in (-70, -30, 10, 50)]
    return l


def prateleira(x, y, larg):
    return [B(x, y, -96, larg, 6, 22, MADEIRA), *[B(x + s * (larg / 2 - 10), y - 12, -100, 6, 20, 14, MADEIRA_E) for s in (-1, 1)]]


def janela_loja(x, y, w, h, ceu=(150, 205, 255)):
    l = [B(x, y, -105, w, h, 3, neon(ceu, .55)), B(x, y + h / 2 + 4, -100, w + 14, 8, 10, MADEIRA),
         B(x, y - h / 2 - 4, -98, w + 20, 8, 16, MADEIRA), B(x, y, -102, 4, h, 3, MADEIRA), B(x, y, -102, w, 4, 3, MADEIRA)]
    l += [B(x + s * (w / 2 + 3), y, -101, 7, h + 8, 6, MADEIRA) for s in (-1, 1)]
    return l


def lampada(x, y=190):
    return [C(x, y + 30, -40, 1.5, 44, FERRO), K(x, y, -40, 22, 18, mat((196, 72, 62))), E(x, y - 2, -40, 8, 7, 8, neon((255, 226, 150), .95), sombra=False)]


# ------------------------------------------------------------------ padaria
def pao(x, y, z, rx=16):
    casca = mat((214, 146, 72), (166, 100, 46), 'ruido', 12)
    return [E(x, y, z, rx, rx * .6, rx * .75, casca), *[B(x + d, y + rx * .55, z + 2, 2.4, 3, rx * .8, CREME) for d in (-rx * .35, rx * .35)]]


def loja_padaria(noite, rng):
    l = parede((224, 170, 112), (196, 140, 90)) + chao(mat((170, 112, 68), (118, 74, 44), 'madeira', 5))
    # forno de tijolo aceso
    tij = mat((184, 88, 62), (136, 58, 42), 'ruido', 9, rug=.2)
    l += [B(-232, 58, -76, 130, 116, 50, tij), D(-232, 116, -76, 65, 50, tij), D(-232, 66, -50, 36, 6, FERRO), B(-232, 46, -48, 72, 44, 6, FERRO),
          B(-232, 40, -45, 60, 26, 3, neon((255, 138, 44), .95), sombra=False), B(-232, 210, -96, 40, 80, 30, tij)]
    l += [E(-232 + d, 36, -42, 9, 7, 5, neon((255, 214, 90), .9), sombra=False) for d in (-16, 2, 18)]
    # prateleiras com pães, potes
    for y in (120, 172):
        l += prateleira(186, y, 210)
    for i in range(5):
        l += pao(104 + i * 42, 132, -90)
    for i, c in enumerate(((236, 96, 110), (250, 200, 80), (130, 190, 110), (176, 130, 230), (240, 140, 70))):
        l += [C(104 + i * 42, 188, -92, 12, 24, liso(c, .6, 40)), C(104 + i * 42, 202, -92, 13, 5, MADEIRA)]
    l += janela_loja(-66, 150, 104, 84) + lampada(-150) + lampada(70)
    # balcão com vitrine de bolos
    l += [B(214, 34, -28, 180, 68, 44, mat((184, 92, 66), (144, 66, 48), 'madeira', 6)), B(214, 71, -26, 196, 8, 54, MADEIRA)]
    for i, c in enumerate(((250, 150, 170), (255, 236, 200), (150, 100, 70))):
        x = 158 + i * 56
        l += [C(x, 79, -22, 22, 6, BRANCO), C(x, 91, -22, 16, 18, mat(c)), E(x, 102, -22, 5, 5, 5, liso((226, 50, 76), .7, 40))]
    # lousa e sacos
    l += [B(-118, 96, -102, 2, 2, 2, FERRO), B(-272, 20, -10, 44, 40, 30, mat((214, 190, 146), (184, 158, 116), 'ruido', 10)),
          E(-272, 44, -10, 18, 10, 13, CREME)]
    return l


# ------------------------------------------------------------------ spa
def loja_spa(noite, rng):
    azul = mat((170, 222, 220), (140, 196, 200), 'ruido', 5)
    l = parede((140, 204, 206), (112, 178, 186), mat((60, 130, 140))) + chao(mat((170, 196, 208), (146, 172, 190), 'ruido', 6), mat((110, 140, 156)))
    # banheira de madeira com água e espuma
    l += [C(-216, 34, -46, 66, 68, mat((168, 108, 62), (114, 70, 40), 'listra', 16), rz=44),
          C(-216, 69, -46, 60, 3, liso((92, 196, 222), .9, 80), rz=39)]
    for y in (16, 54):
        l += [C(-216, y, -46, 67.5, 6, FERRO, rz=45)]
    for _ in range(26):
        a = rng.uniform(0, 6.28)
        r = rng.uniform(0, 44)
        l += [E(-216 + np.cos(a) * r, 72 + rng.uniform(0, 8), -46 + np.sin(a) * r * .55, 9, 9, 9, liso((248, 252, 255), .5, 30))]
    # prateleira de frascos e toalhas
    l += prateleira(196, 158, 200)
    for i, c in enumerate(((240, 120, 170), (120, 200, 250), (150, 220, 140), (250, 210, 100), (186, 140, 240))):
        x = 120 + i * 38
        l += [C(x, 176, -92, 10, 28, liso(c, .8, 60)), C(x, 194, -92, 4, 10, OURO)]
    for i, c in enumerate(((250, 250, 250), (240, 150, 160), (140, 190, 230))):
        l += [D(232 + i * 34 - 34, 20 + (i % 2) * 2, -40, 16, 46, mat(c, None, 'ruido', 14))]
    l += [B(232, 40, -40, 104, 6, 48, MADEIRA)]
    l += [D(232, 58, -40, 14, 46, mat((250, 224, 150), None, 'ruido', 14)), D(206, 56, -40, 13, 46, BRANCO)]
    # biombo, velas e pedras
    for i in range(3):
        l += [B(-40 + i * 44, 84, -92 + (i % 2) * 12, 40, 150, 4, mat((246, 236, 210), (228, 214, 184), 'reboco', 3)),
              B(-40 + i * 44, 162, -92 + (i % 2) * 12, 44, 6, 8, MADEIRA_E), B(-40 + i * 44, 10, -92 + (i % 2) * 12, 44, 6, 8, MADEIRA_E)]
    for x, h in ((-122, 30), (-104, 20), (126, 24), (298, 34)):
        l += [C(x, h / 2, -18, 7, h, CREME), E(x, h + 6, -18, 3.5, 7, 3.5, neon((255, 196, 90), 1.0), sombra=False)]
    for i, r in enumerate((20, 15, 10)):
        l += [E(146, 8 + i * 13, -8, r, r * .45, r * .8, PEDRA)]
    for p in planta(noite, rng):
        l += [p]
    l += janela_loja(96, 118, 60, 92, (170, 230, 255))
    return l


# ------------------------------------------------------------------ boutique
def manequim(x, c, z=-60):
    tec = mat(c, tuple(int(v * .7) for v in c), 'ruido', 8)
    return [C(x, 24, z, 4, 48, MADEIRA_E), C(x, 3, z, 22, 5, MADEIRA_E), C(x, 60, z, 25, 34, tec, rz=18), E(x, 44, z, 27, 9, 20, tec),
            E(x, 88, z, 22, 26, 15, tec), *[E(x + s * 20, 100, z, 8, 7, 8, tec) for s in (-1, 1)], C(x, 64, z, 26, 7, OURO, rz=19),
            C(x, 117, z, 5, 12, MADEIRA_E), E(x, 127, z, 7, 7, 7, OURO)]


def loja_boutique(noite, rng):
    l = parede((124, 82, 156), (102, 66, 134), mat((92, 58, 40)), 'listra', 14) + chao(mat((164, 108, 66), (116, 72, 44), 'madeira', 5))
    l += manequim(-250, (220, 70, 110)) + manequim(-178, (60, 150, 170), -80)
    # rolos de tecido
    l += prateleira(180, 176, 220) + prateleira(180, 130, 220)
    cores = ((226, 70, 90), (250, 184, 60), (90, 180, 120), (80, 140, 220), (170, 110, 220), (240, 130, 70), (240, 240, 236))
    for lin, y in enumerate((191, 145)):
        for i in range(7):
            c = cores[(i * 3 + lin) % 7]
            l += [D(90 + i * 30, y, -92, 12, 26, mat(c, None, 'ruido', 12)), D(90 + i * 30, y, -78, 4, 3, MADEIRA)]
    # espelho oval e chapéus
    l += [E(-66, 124, -102, 44, 76, 5, OURO), E(-66, 124, -99, 37, 68, 5, liso((168, 208, 232), .95, 90, metal=.3))]
    for x, c in ((34, (60, 44, 90)), (-140, (190, 60, 70))):
        l += [C(x, 196, -96, 26, 5, mat(c)), C(x, 210, -96, 15, 24, mat(c)), C(x, 202, -96, 15.6, 6, OURO)]
    # bancada de marcenaria
    l += [B(222, 52, -34, 176, 12, 50, MADEIRA), *[B(222 + s * 74, 23, -34, 12, 46, 40, MADEIRA_E) for s in (-1, 1)]]
    l += [B(172, 66, -30, 40, 14, 24, mat((200, 150, 90), (160, 112, 64), 'madeira', 9)), C(236, 74, -30, 11, 32, mat((230, 90, 110))),
          C(236, 92, -30, 13, 4, MADEIRA), C(236, 58, -30, 13, 4, MADEIRA), B(280, 62, -24, 30, 5, 10, FERRO), C(266, 70, -24, 4, 18, MADEIRA)]
    l += lampada(-6, 196)
    return l


# ------------------------------------------------------------------ ícones (caixa 96 x 96, base no y = 0)
def ic_racao(n, r):
    return [C(0, 10, 0, 26, 20, mat((90, 130, 220)), rz=22), C(0, 21, 0, 29, 5, mat((130, 170, 250)), rz=25),
            *[E(r.uniform(-16, 16), 24 + r.uniform(0, 7), r.uniform(-9, 9), 7, 5, 6, mat((186, 122, 64), None, 'ruido', 14)) for _ in range(18)]]


def ic_peixe(n, r):
    c = liso((110, 190, 245), .8, 50)
    return [E(-6, 30, 0, 27, 17, 10, c), E(27, 39, 0, 14, 7, 4, c, r=arte.rot(0, 0, .75)), E(27, 21, 0, 14, 7, 4, c, r=arte.rot(0, 0, -.75)),
            E(-19, 35, 10, 4.5, 4.5, 3, BRANCO), E(-18, 35, 13, 2.4, 2.4, 2, FERRO), E(-4, 28, 10, 3, 10, 3, liso((200, 235, 255), .5))]


def ic_cafe(n, r):
    x = mat((214, 70, 80))
    return [C(0, 6, 0, 30, 5, BRANCO), C(0, 26, 0, 20, 36, x), C(0, 44, 0, 18, 3, mat((92, 56, 32))),
            *T((20, 34, 0), (30, 28, 0), 3.4, x), *T((30, 28, 0), (20, 16, 0), 3.4, x),
            *[E(-6 + i * 6, 56 + i * 7, 0, 4, 5, 3, liso((235, 240, 250), .1)) for i in range(3)]]


def ic_bolo(n, r):
    return [C(0, 5, 0, 34, 5, BRANCO), C(0, 20, 0, 26, 24, mat((250, 156, 180))), C(0, 34, 0, 27, 6, CREME),
            C(0, 44, 0, 18, 16, mat((255, 226, 190))), C(0, 53, 0, 19, 4, mat((250, 156, 180))), E(0, 61, 0, 7, 7, 7, liso((220, 40, 70), .8, 50)),
            *[E(np.cos(a) * 25, 36, np.sin(a) * 25, 3.5, 3.5, 3.5, liso((220, 40, 70), .6)) for a in np.linspace(0, 6.28, 9)]]


def ic_leite(n, r):
    v = liso((226, 240, 255), .9, 70)
    return [C(0, 28, 0, 18, 52, v), E(0, 54, 0, 18, 10, 18, v), C(0, 66, 0, 9, 16, v), C(0, 76, 0, 11, 7, liso((90, 140, 220), .7)),
            C(0, 26, 0, 18.6, 22, mat((90, 140, 220))), E(2, 28, 19, 8, 8, 2, neon((255, 244, 190), .6), sombra=False)]


def ic_escova(n, r):
    return [D(-6, 44, 0, 26, 14, MADEIRA), *T((14, 30, 0), (34, 8, 0), 6, MADEIRA_E),
            *[E(-6 + np.cos(a) * d, 44 + np.sin(a) * d, 10, 2.4, 2.4, 6, CREME) for d in (7, 14, 20) for a in np.linspace(0, 6.28, int(d))]]


def bolhas(r, n, y=30):
    return [E(r.uniform(-28, 28), y + r.uniform(0, 26), r.uniform(0, 14), s, s, s, liso((236, 248, 255), .9, 80))
            for s in r.uniform(5, 11, n)]


def ic_espuma(n, r):
    return [B(0, 20, 0, 66, 26, 34, BRANCO), E(-33, 20, 0, 10, 13, 17, BRANCO), E(33, 20, 0, 10, 13, 17, BRANCO),
            *[E(s * 24, 5, 10, 5, 6, 5, OURO) for s in (-1, 1)], *bolhas(r, 14, 32)]


def ic_spa(n, r):
    pet = liso((250, 150, 200), .4)
    return [*[E(np.cos(a) * 17, 44 + np.sin(a) * 17, 0, 12, 12, 5, pet) for a in np.linspace(0, 6.28, 7)[:-1]],
            E(0, 44, 5, 9, 9, 6, neon((255, 214, 90), .6)), E(-16, 16, 0, 18, 7, 6, FOLHA), E(16, 16, 0, 18, 7, 6, FOLHA),
            E(0, 6, 0, 30, 6, 16, liso((110, 190, 240), .9, 60))]


def ic_rede(n, r):
    pano = mat((90, 180, 150), (60, 140, 120), 'listra', 20)
    l = [C(s * 36, 34, -6, 3.5, 68, MADEIRA_E) for s in (-1, 1)]
    pts = [(-34, 50), (-22, 30), (-8, 22), (8, 22), (22, 30), (34, 50)]
    for a, b in zip(pts, pts[1:]):
        l += T((a[0], a[1], 0), (b[0], b[1], 0), 7, pano)
    return l + [E(22, 70, 0, 9, 9, 4, neon((255, 236, 160), .85), sombra=False), E(27, 73, 3, 8, 8, 4, FERRO, sombra=False)]


def ic_futon(n, r):
    return [B(0, 14, 0, 76, 20, 44, mat((90, 100, 190), None, 'ruido', 9)), B(8, 27, 2, 60, 9, 42, mat((230, 90, 110), None, 'ruido', 12)),
            E(-26, 30, 0, 13, 9, 18, BRANCO), *[E(8 + i * 17, 32, 24, 3.5, 3.5, 2, neon((255, 222, 120)), sombra=False) for i in (-1, 0, 1)]]


def ic_novelo(n, r):
    c = mat((230, 80, 110), (186, 48, 80), 'listra', 22)
    l = [E(-4, 36, 0, 28, 28, 28, c)]
    for k, ang in enumerate((-.8, 0, .9)):
        pts = [(-4 + np.cos(t) * 29, 36 + np.sin(t) * 29 * np.cos(ang + 1.1), np.sin(t) * 29 * np.sin(ang + 1.1)) for t in np.linspace(0, 6.28, 13)]
        for a, b in zip(pts, pts[1:]):
            l += T(a, b, 2.6, liso((248, 130, 154), .2))
    return l + [*T((20, 18, 10), (36, 8, 14), 2.6, c), *T((36, 8, 14), (26, 5, 22), 2.6, c)]


def ic_pena(n, r):
    l = [*T((-34, 8, 0), (8, 44, 0), 3, MADEIRA), *T((8, 44, 0), (18, 54, 0), 1.2, FERRO)]
    for i, c in enumerate(((120, 220, 230), (150, 140, 250), (250, 130, 190))):
        l += [E(20 + i * 7, 56 + i * 7, i, 13 - i * 2, 6, 3, liso(c, .4), r=arte.rot(0, 0, .8))]
    return l + [E(18, 54, 4, 4, 4, 4, OURO)]


def ic_wear(n, r):
    t = mat((216, 70, 120), (170, 44, 90), 'ruido', 8)
    return [K(0, 6, 0, 30, 56, t), E(0, 56, 0, 14, 14, 9, t), *[E(s * 14, 60, 0, 8, 6, 7, t) for s in (-1, 1)],
            C(0, 72, 0, 2, 10, OURO), E(0, 80, 0, 6, 5, 2, OURO), C(0, 42, 0, 14.5, 6, OURO)]


def ic_shop(n, r):
    m = mat((56, 42, 100), (38, 28, 74), 'ruido', 9)
    return [C(0, 14, 0, 40, 6, m), C(0, 40, 0, 23, 48, m), C(0, 24, 0, 24, 10, mat((220, 60, 90))), E(12, 24, 24, 5, 6, 3, OURO)]


def ic_deco(n, r):
    t = mat((60, 150, 140), (40, 116, 108), 'ruido', 10)
    return [B(0, 24, 0, 48, 16, 40, t), B(0, 50, -18, 48, 46, 10, t), *[E(s * 28, 34, 0, 9, 9, 22, t) for s in (-1, 1)],
            *[C(s * 20, 7, 14, 3.5, 16, MADEIRA) for s in (-1, 1)]]


def ic_pack(n, r):
    p = mat((98, 84, 200), (70, 58, 160), 'ruido', 6)
    return [B(0, 30, 0, 56, 54, 32, p), B(0, 30, 1, 12, 56, 34, OURO), B(0, 59, 0, 62, 8, 38, p), B(0, 59, 1, 14, 10, 40, OURO),
            *[E(s * 12, 70, 0, 11, 7, 5, OURO) for s in (-1, 1)]]


def ic_alb(n, r):
    capa = mat((170, 66, 62), (124, 44, 44), 'ruido', 7)
    return [B(0, 40, -2, 54, 70, 14, capa), B(3, 40, 2, 48, 64, 10, CREME), B(-1, 40, 9, 52, 70, 4, capa), B(-22, 40, 12, 6, 70, 3, OURO),
            E(4, 44, 12, 13, 13, 3, OURO), E(4, 44, 15, 7, 7, 2, neon((120, 220, 255), .7), sombra=False)]


def ic_cos(n, r):
    d = liso((150, 100, 240), .7, 50)
    return [B(0, 36, 0, 46, 46, 46, d, r=arte.rot(.5, .62)), *[E(x, y, 30, 4, 4, 3, BRANCO) for x, y in ((-8, 44), (2, 34), (12, 24))],
            *[E(x, y, 10, 5, 5, 3, neon((255, 226, 120)), sombra=False) for x, y in ((-34, 66), (32, 60), (36, 14))]]


ICONES = ['racao', 'peixe', 'cafe', 'bolo', 'leite', 'escova', 'espuma', 'spa', 'rede', 'futon', 'novelo', 'pena',
          'wear', 'shop', 'deco', 'pack', 'alb', 'cos']
OBJ = {'loja_' + n: (globals()['loja_' + n], (-LARG / 2, -CHAO, LARG, ALT), False) for n in ('padaria', 'spa', 'boutique')}
OBJ.update({'ic_' + n: (globals()['ic_' + n], (-48, -88, 96, 100), False) for n in ICONES})
arte.OBJETOS.update(OBJ)
arte.ORDEM.extend(n for n in OBJ if n not in arte.ORDEM)


def faz(nome):
    return arte.objeto(nome)


if __name__ == '__main__':
    nomes = sys.argv[1:] or list(OBJ)
    with Pool(min(10, len(nomes))) as p:
        metas = p.map(faz, nomes, chunksize=1)
    caminho = os.path.join(SAIDA, 'meta.json')
    meta = json.load(open(caminho, encoding='utf-8'))
    for m in metas:
        meta.update(m)
    with open(caminho, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(meta, f, separators=(',', ':'), sort_keys=True)
