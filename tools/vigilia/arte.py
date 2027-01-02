"""Cenários e bonecos originais da Vigília das Formas -> assets/vigilia/*.webp + meta.json

    python tools/vigilia/arte.py                 tudo (vários processos)
    python tools/vigilia/arte.py p_bento c01     só alguns
    python tools/vigilia/arte.py --folha         só monta a folha de conferência em tools/vigilia/_folha.png
"""
import os, sys, json
import numpy as np
from multiprocessing import Pool
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'estudio'))
from traco import (Mat, Prim, Luz, Camera, rot, esf, eli, cx, cil, cone, tubo, render, brilho_halo)  # noqa: E402
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, '..', '..', 'assets', 'vigilia')
PI = np.pi

# =============================== materiais ===============================
PRETO = Mat((14, 12, 16), spec=.25, brilho=30)
BOTAO = Mat((10, 9, 12), spec=.9, brilho=90)
BRANCO = Mat((232, 226, 212), spec=.35, brilho=40)
LUZOLHO = Mat((255, 238, 190), emis=1.6)
LUZFRIA = Mat((220, 240, 255), emis=1.5)
OURO = Mat((196, 150, 66), spec=.8, brilho=50, metal=.8)
LATAO = Mat((150, 118, 62), spec=.6, brilho=35, metal=.7, tex='ruido', esc=7, cor2=(82, 62, 36))
ACO = Mat((150, 155, 164), spec=.9, brilho=70, metal=.85, tex='ruido', esc=4, cor2=(96, 92, 94))
MADEIRA = Mat((126, 84, 48), spec=.12, tex='madeira', esc=3.2, cor2=(72, 44, 26))
ASSOALHO = Mat((112, 76, 46), spec=.22, brilho=30, tex='madeira', esc=2.4, cor2=(52, 32, 20))
LADRILHO = Mat((150, 138, 120), spec=.35, brilho=45, tex='ladrilho', esc=1.35, cor2=(46, 40, 46))
TIJOLO = Mat((126, 62, 48), spec=.05, tex='tijolo', esc=2.1, cor2=(66, 40, 36), rug=.25)
REBOCO = Mat((128, 132, 118), spec=.04, tex='reboco', esc=1.6, cor2=(74, 68, 58), rug=.12)
REBOCO_V = Mat((70, 100, 92), spec=.04, tex='reboco', esc=1.4, cor2=(40, 52, 46), rug=.12)
REBOCO_A = Mat((140, 108, 72), spec=.04, tex='reboco', esc=1.4, cor2=(76, 54, 40), rug=.12)
TETO = Mat((72, 68, 70), tex='reboco', esc=1.1, cor2=(36, 34, 38))
VELUDO = Mat((128, 26, 40), spec=.18, brilho=8, tex='ruido', esc=11, cor2=(74, 10, 24), rug=.2)
VELUDO_R = Mat((60, 34, 92), spec=.18, brilho=8, tex='ruido', esc=11, cor2=(30, 16, 50), rug=.2)
PAPEL = Mat((214, 200, 164), tex='ruido', esc=9, cor2=(168, 148, 112))
PAPELAO = Mat((150, 112, 72), tex='ruido', esc=5, cor2=(110, 80, 52), rug=.08)
VIDRO = Mat((70, 96, 110), spec=1.0, brilho=120, metal=.5)


def pano(cor, cor2=None, esc=22, rug=.55):
    return Mat(cor, spec=.04, brilho=6, tex='pelo', esc=esc, cor2=cor2 or tuple(int(v * .55) for v in cor), rug=rug)


def tinta(cor, spec=.4, brilho=40, esc=6):
    return Mat(cor, spec=spec, brilho=brilho, tex='ruido', esc=esc, cor2=tuple(int(v * .72) for v in cor))


# =============================== bonecos ===============================
# cada construtor devolve (primitivas, olhos[[x,y,z]], centro da cabeça). Pés em y=0, de frente para +z.
def olhos_botao(y, z, dx, r, brilho=.38):
    l = []
    o = []
    for s in (-1, 1):
        l += [esf((s * dx, y, z), r, BOTAO), esf((s * dx - .012, y + .016, z + r * .92), r * brilho, LUZOLHO)]
        o.append([s * dx, y, z + r])
    return l, o


def bento(boca=0.0):
    """urso de remendos, um olho de botão e costuras"""
    p, p2, p3 = pano((104, 116, 138)), pano((158, 132, 96)), pano((190, 170, 140))
    linha = Mat((30, 22, 20))
    l = []
    for s in (-1, 1):
        l += [eli((s * .28, .16, .08), (.2, .16, .27), p2), eli((s * .25, .48, 0), (.19, .36, .19), p)]
        l += tubo((s * .42, 1.28, 0), (s * .66, .82, .12), .13, p)
        l += [esf((s * .68, .72, .14), .16, p2 if s < 0 else p)]
        l += [esf((s * .36, 2.06 - .02 * s, -.02), .17, p), eli((s * .36, 2.06 - .02 * s, .1), (.095, .095, .07), p3)]
    l += [eli((0, 1.02, 0), (.46, .52, .36), p), eli((0, .96, .14), (.3, .36, .27), p3),
          esf((0, 1.74, 0), .38, p), eli((0, 1.66 - boca * .02, .3), (.2, .15, .18), p3),
          eli((0, 1.72, .47), (.075, .05, .05), BOTAO)]
    # remendos e costuras
    l += [eli((.2, 1.16, .3), (.13, .14, .07), p2, rot(0, .3, .4)), eli((-.18, 1.9, .3), (.12, .09, .06), p2, rot(0, -.4, .5))]
    for i in range(7):
        l.append(cx((-.005, .72 + i * .1, .42 - abs(i - 2.5) * .018), (.045, .007, .007), linha, rot(0, 0, .5 if i % 2 else -.5)))
    o = []
    l += [esf((-.145, 1.8, .33), .07, BOTAO), esf((-.157, 1.82, .395), .024, LUZOLHO)]
    o.append([-.145, 1.8, .41])
    # o outro olho caiu: só o buraco com uma luz no fundo
    l += [eli((.145, 1.8, .325), (.08, .075, .05), PRETO), esf((.145, 1.8, .38), .017, LUZFRIA)]
    o.append([.145, 1.8, .41])
    for s in (-1, 1):
        l.append(cx((.145, 1.8, .395), (.06, .008, .008), linha, rot(0, 0, s * .75)))
    if boca > 0:
        l += [eli((0, 1.53, .36), (.16, .11 * boca, .1), PRETO)]
        for i in range(-3, 4):
            l += [cone((i * .04, 1.6, .45), .022, .09, BRANCO, rot(PI, 0, 0)), cone((i * .04, 1.47, .44), .018, .07, BRANCO)]
    else:
        l.append(cx((0, 1.58, .45), (.09, .008, .008), linha))
    return l, o, [0, 1.72, 0]


def lila(boca=0.0):
    """coelha de pano claro, uma orelha dobrada, fita lilás"""
    p, dentro, fita = pano((206, 196, 190)), pano((168, 112, 140)), tinta((132, 92, 180), .5)
    linha = Mat((60, 30, 40))
    l = []
    for s in (-1, 1):
        l += [eli((s * .22, .12, .12), (.15, .12, .3), p), *tubo((s * .18, .16, 0), (s * .16, .78, 0), .11, p)]
        l += tubo((s * .3, 1.24, 0), (s * .52, .72, .16), .085, p)
        l += [esf((s * .54, .66, .18), .11, p)]
    l += [eli((0, 1.02, 0), (.33, .44, .27), p), eli((0, .98, .13), (.2, .3, .18), dentro),
          eli((0, 1.68, 0), (.33, .3, .3), p), eli((0, 1.58, .24), (.17, .11, .13), p),
          eli((0, 1.63, .365), (.04, .03, .03), dentro)]
    l += [eli((-.16, 2.24, -.03), (.1, .42, .07), p, rot(0, 0, .14)), eli((-.16, 2.24, .02), (.055, .33, .045), dentro, rot(0, 0, .14))]
    l += [eli((.17, 2.06, -.03), (.1, .26, .07), p, rot(0, 0, -.12)), eli((.33, 2.22, .04), (.22, .085, .07), p, rot(0, 0, -.55)),
          eli((.17, 2.05, .03), (.05, .19, .04), dentro, rot(0, 0, -.12))]
    for s in (-1, 1):
        l.append(cone((s * .13, 1.34, .25), .09, .2, fita, rot(0, 0, s * PI / 2)))
    l.append(esf((0, 1.34, .29), .055, fita))
    ol, o = olhos_botao(1.74, .27, .13, .062)
    l += ol
    if boca > 0:
        l += [eli((0, 1.47, .27), (.12, .1 * boca, .08), PRETO)]
        for i in range(-2, 3):
            l += [cone((i * .04, 1.53, .34), .018, .1, BRANCO, rot(PI, 0, 0)), cone((i * .04, 1.41, .33), .015, .07, BRANCO)]
    else:
        l.append(cx((0, 1.51, .35), (.006, .05, .006), linha))
    return l, o, [0, 1.66, 0]


def faisca(boca=0.0):
    """raposa marionete de madeira, juntas de latão e chave nas costas"""
    lar = Mat((196, 96, 34), spec=.35, brilho=35, tex='madeira', esc=5, cor2=(124, 52, 20))
    creme = tinta((224, 204, 168), .3)
    l = []
    for s in (-1, 1):
        l += [eli((s * .22, .09, .14), (.12, .09, .24), lar)]
        l += tubo((s * .2, .12, 0), (s * .27, .48, .1), .06, lar) + tubo((s * .27, .48, .1), (s * .16, .86, 0), .08, lar)
        l += [esf((s * .27, .48, .1), .095, LATAO)]
        l += tubo((s * .3, 1.34, 0), (s * .56, 1.06, .1), .06, lar) + tubo((s * .56, 1.06, .1), (s * .5, .74, .34), .052, lar)
        l += [esf((s * .3, 1.34, 0), .09, LATAO), esf((s * .56, 1.06, .1), .075, LATAO)]
        for k in (-1, 0, 1):
            l.append(cone((s * .5 + k * .045, .66, .39), .02, .16, ACO, rot(PI, 0, k * .25)))
        l += [cone((s * .22, 2.08, -.05), .15, .46, lar, rot(0, 0, -s * .3)), cone((s * .22, 2.04, .03), .085, .3, PRETO, rot(0, 0, -s * .3))]
    l += [eli((0, 1.14, 0), (.28, .36, .2), lar), eli((0, 1.1, .1), (.16, .27, .14), creme), eli((0, .86, 0), (.2, .14, .16), LATAO),
          eli((0, 1.72, 0), (.28, .25, .25), lar), eli((0, 1.62, .12), (.24, .14, .2), creme),
          cone((0, 1.66, .38), .13, .42, lar, rot(PI / 2 - .05, 0, 0)), esf((0, 1.675, .59), .05, BOTAO)]
    l += tubo((0, .9, -.18), (.48, .7, -.42), .1, lar) + tubo((.48, .7, -.42), (.72, 1.08, -.36), .13, lar) + [esf((.76, 1.16, -.34), .12, creme)]
    l += [cil((0, 1.22, -.3), .03, .22, OURO, rot(PI / 2, 0, 0)), cx((0, 1.22, -.43), (.17, .06, .018), OURO)]
    o = []
    for s in (-1, 1):
        l += [eli((s * .115, 1.79, .21), (.07, .045, .045), PRETO, rot(0, 0, s * .3)), esf((s * .11, 1.79, .25), .022, LUZOLHO)]
        o.append([s * .11, 1.79, .27])
    if boca > 0:
        l += [cone((0, 1.46 - boca * .05, .34), .1, .36, creme, rot(PI / 2 + .45, 0, 0)), eli((0, 1.55, .27), (.11, .09 * boca, .14), PRETO)]
        for i in range(-2, 3):
            l += [cone((i * .042, 1.6, .43 - abs(i) * .04), .017, .1, BRANCO, rot(PI, 0, 0)), cone((i * .042, 1.47 - boca * .04, .41 - abs(i) * .04), .015, .08, BRANCO)]
    else:
        l.append(cone((0, 1.57, .34), .09, .32, creme, rot(PI / 2 + .12, 0, 0)))
    return l, o, [0, 1.74, 0]


def estanho(boca=0.0):
    """soldado de estanho com barretina e chave de corda"""
    verm, azul, rosto = tinta((150, 36, 34), .7, 60), tinta((30, 46, 84), .7, 60), Mat((188, 190, 196), spec=.9, brilho=60, metal=.75, tex='ruido', esc=5, cor2=(122, 118, 122))
    l = []
    for s in (-1, 1):
        l += [cx((s * .17, .08, .07), (.12, .08, .2), PRETO), cil((s * .17, .5, 0), .11, .76, azul), cil((s * .17, .72, 0), .115, .05, OURO)]
        l += tubo((s * .38, 1.44, 0), (s * .45, .84, .02), .085, verm) + [esf((s * .45, .74, .02), .095, rosto), cil((s * .45, .88, .02), .095, .07, OURO)]
        l += [cil((s * .38, 1.53, 0), .14, .07, OURO), esf((s * .1, 1.9, .235), .052, PRETO)]
        for k in range(3):
            l.append(cil((s * .38 + s * .09 * np.cos(k), 1.45, .08 - k * .07), .016, .12, OURO))
    l += [cx((0, 1.2, 0), (.28, .36, .17), verm), cil((0, .84, 0), .29, .1, PRETO, rz=.18), cx((0, .84, .19), (.06, .05, .012), OURO),
          cil((0, 1.86, 0), .245, .46, rosto), eli((0, 1.62, 0), (.25, .1, .25), rosto), cil((0, 2.31, 0), .26, .48, PRETO),
          cil((0, 2.1, 0), .27, .06, OURO), esf((0, 2.34, .26), .075, OURO), eli((0, 2.7, 0), (.09, .17, .09), verm),
          cil((0, 1.52, 0), .12, .1, rosto)]
    for i in range(3):
        for s in (-1, 1):
            l.append(esf((s * .1, 1.4 - i * .16, .17), .03, OURO))
        l.append(cx((0, 1.4 - i * .16, .17), (.09, .012, .006), OURO))
    l.append(cx((0, 1.2, .175), (.01, .34, .004), OURO))
    o = []
    for s in (-1, 1):
        l.append(esf((s * .1, 1.9, .28), .018, LUZFRIA))
        o.append([s * .1, 1.9, .29])
        l.append(eli((s * .15, 1.77, .19), (.065, .065, .05), tinta((170, 60, 60))))
        l += tubo((0, 1.76, .25), (s * .16, 1.72, .23), .022, PRETO)
    if boca > 0:
        l += [cx((0, 1.64 - boca * .05, .2), (.14, .09 * boca, .08), PRETO)]
        for i in range(-3, 4):
            l += [cx((i * .037, 1.69, .285), (.015, .028, .006), BRANCO), cx((i * .037, 1.59 - boca * .05, .285), (.015, .026, .006), BRANCO)]
    else:
        l.append(cx((0, 1.66, .238), (.1, .022, .008), PRETO))
        for i in range(-2, 3):
            l.append(cx((i * .038, 1.66, .247), (.004, .022, .004), rosto))
    l += [cil((0, 1.25, -.28), .035, .22, ACO, rot(PI / 2, 0, 0)), cx((0, 1.25, -.4), (.2, .07, .02), ACO)]
    return l, o, [0, 1.86, 0]


def nina(boca=0.0):
    """boneca de porcelana rachada"""
    porc = Mat((236, 226, 216), spec=.75, brilho=80, tex='ruido', esc=3, cor2=(204, 188, 178))
    cab, vest, renda = pano((30, 22, 28), (10, 8, 12), 30, .3), pano((72, 110, 104), (38, 62, 62), 18, .18), tinta((220, 212, 196), .1)
    rosa = tinta((204, 104, 108), .5)
    racha = Mat((34, 20, 22))
    l = []
    for s in (-1, 1):
        l += [eli((s * .15, .08, .07), (.1, .075, .17), PRETO), cil((s * .15, .34, 0), .075, .46, porc)]
        l += tubo((s * .24, 1.2, 0), (s * .45, .84, .1), .062, porc) + [esf((s * .47, .78, .12), .075, porc), esf((s * .27, 1.23, 0), .14, vest)]
    l += [cone((0, .78, 0), .58, .74, vest), cil((0, .44, 0), .555, .045, renda), eli((0, 1.14, 0), (.24, .27, .18), vest),
          eli((0, 1.34, .08), (.19, .07, .14), renda), eli((0, 1.72, 0), (.33, .34, .3), porc),
          eli((0, 1.83, -.08), (.39, .35, .31), cab), eli((0, 2.0, .06), (.34, .16, .27), cab)]
    for s in (-1, 1):
        for k, y in enumerate((1.64, 1.46, 1.3)):
            l.append(esf((s * (.34 + k * .02), y, -.06), .13 - k * .015, cab))
        l.append(cone((s * .22, 2.12, .02), .11, .2, VELUDO, rot(0, 0, s * PI / 2)))
        l.append(eli((s * .19, 1.63, .22), (.07, .055, .04), rosa))
    o = []
    for s in (-1, 1):
        l += [eli((s * .125, 1.75, .265), (.085, .095, .05), BRANCO), esf((s * .12, 1.74, .305), .042, tinta((60, 130, 140), .9, 90)),
              esf((s * .12, 1.74, .34), .02, PRETO), esf((s * .11, 1.755, .36), .009, LUZFRIA), eli((s * .13, 1.86, .285), (.09, .014, .014), racha, rot(0, 0, s * .15))]
        o.append([s * .12, 1.74, .35])
    pts = [(.06, 2.0, .27), (.11, 1.9, .285), (.075, 1.85, .29), (.19, 1.76, .265), (.17, 1.66, .255), (.23, 1.58, .22)]
    for a, b in zip(pts, pts[1:]):
        l += tubo(a, b, .007, racha, False)
    l.append(eli((0, 1.665, .3), (.022, .03, .02), porc))
    if boca > 0:
        l += [eli((0, 1.53, .27), (.1, .12 * boca, .07), PRETO)]
        for i in range(-2, 3):
            l.append(cone((i * .033, 1.605, .315), .013, .07, BRANCO, rot(PI, 0, 0)))
    else:
        l += [eli((0, 1.565, .285), (.065, .026, .025), rosa)]
    return l, o, [0, 1.72, 0]


def riso(boca=0.0):
    """bobo de caixa de surpresa: guizos e xadrez"""
    a, b = tinta((132, 40, 118), .5), tinta((214, 158, 40), .5)
    rosto = tinta((226, 220, 206), .45)
    verm = tinta((180, 34, 40), .8, 70)
    l = []
    for s, m, n in ((-1, a, b), (1, b, a)):
        l += [eli((s * .2, .09, .16), (.11, .09, .26), n), esf((s * .2, .17, .43), .06, OURO)]
        l += tubo((s * .18, .14, 0), (s * .16, .78, 0), .1, m)
        l += tubo((s * .26, 1.22, 0), (s * .6, 1.28, .12), .08, n) + tubo((s * .6, 1.28, .12), (s * .64, 1.66, .24), .065, m)
        l += [esf((s * .64, 1.76, .25), .11, BRANCO)]
        for k in (-1, 0, 1):
            l += tubo((s * .64 + k * .05, 1.8, .27), (s * .64 + k * .12, 1.98, .3), .028, BRANCO, True)
    l += [eli((-.06, 1.04, 0), (.25, .38, .2), a), eli((.08, 1.04, .02), (.22, .36, .2), b), eli((0, 1.62, 0), (.31, .32, .28), rosto)]
    for i in range(9):
        t = i / 9 * 2 * PI
        l += [cone((.28 * np.cos(t), 1.34, .24 * np.sin(t)), .1, .22, b if i % 2 else a, rot(0, -t, PI / 2))]
    for base, ponta, m in (((-.16, 1.86, 0), (-.72, 2.02, .04), a), ((0, 1.92, 0), (.08, 2.5, -.05), b), ((.16, 1.86, 0), (.74, 1.98, .04), VELUDO)):
        meio = (np.array(base) + np.array(ponta)) / 2 + np.array([0, .14, 0])
        l += tubo(base, meio, .14, m) + tubo(meio, ponta, .08, m) + [esf(ponta, .085, OURO)]
    l += [esf((0, 1.61, .3), .068, verm), eli((0, 1.93, .17), (.26, .06, .12), OURO)]
    o = []
    for s in (-1, 1):
        l += [cx((s * .12, 1.72, .255), (.055, .085, .012), tinta((40, 24, 60)), rot(0, 0, PI / 4)),
              eli((s * .115, 1.72, .275), (.05, .055, .025), PRETO), esf((s * .11, 1.72, .3), .018, LUZOLHO)]
        o.append([s * .11, 1.72, .31])
    ab = .05 + .07 * boca
    l += [eli((0, 1.47, .235), (.19, ab, .07), verm), eli((0, 1.47, .285), (.155, ab * .68, .04), PRETO)]
    for i in range(-3, 4):
        l.append(cx((i * .04, 1.47 + ab * .45, .322), (.015, .022, .006), BRANCO))
    return l, o, [0, 1.65, 0]


def vitrine(boca=0.0):
    """manequim de vitrine sem rosto, juntas aparentes"""
    m = Mat((200, 170, 136), spec=.3, brilho=30, tex='madeira', esc=2, cor2=(150, 118, 90))
    j = Mat((84, 66, 52), spec=.35, brilho=30)
    l = []
    for s in (-1, 1):
        l += [eli((s * .15, .05, .07), (.08, .055, .18), m)] + tubo((s * .15, .1, 0), (s * .14, .56, .01), .058, m) + tubo((s * .14, .6, .01), (s * .13, 1.06, 0), .085, m)
        l += [esf((s * .15, .1, 0), .065, j), esf((s * .14, .58, .01), .085, j), esf((s * .13, 1.08, 0), .1, j)]
        ombro, cot, mao = (s * .33, 1.6, 0), (s * .47, 1.22, .06 if s < 0 else -.02), (s * .4 if s > 0 else -.34, .94 if s > 0 else 1.26, .14 if s > 0 else .36)
        l += [esf(ombro, .095, j), esf(cot, .066, j), eli(mao, (.055, .09, .04), m)] + tubo(ombro, cot, .055, m) + tubo(cot, mao, .045, m)
    l += [eli((0, 1.18, 0), (.2, .14, .15), m), esf((0, 1.31, 0), .1, j), eli((0, 1.5, 0), (.28, .24, .17), m),
          cil((0, 1.77, 0), .055, .16, j), eli((0, 2.02, .01), (.18, .24, .19), m, rot(0, .2, .16))]
    o = [[-.07, 2.06, .2], [.07, 2.04, .2]]
    if boca > 0:
        # no susto o rosto racha e abre
        l += [eli((0, 1.96, .17), (.085, .1 * boca, .05), PRETO)]
        for p in o:
            l += [esf((p[0], p[1], .17), .04, PRETO), esf((p[0], p[1], .2), .014, LUZFRIA)]
        for a, b in (((0, 2.24, .13), (.03, 2.14, .19)), ((.03, 2.14, .19), (-.02, 2.07, .2))):
            l += tubo(a, b, .008, PRETO, False)
    return l, o, [0, 2.0, 0]


def eco(boca=0.0):
    """o formato do vigia, escuro, olhos brancos"""
    s_ = Mat((16, 14, 24), spec=.5, brilho=10, tex='ruido', esc=5, cor2=(4, 3, 8), rug=.9)
    l = []
    for s in (-1, 1):
        l += tubo((s * .16, .1, 0), (s * .15, .9, 0), .11, s_) + tubo((s * .33, 1.48, 0), (s * .52, .86, .1), .095, s_)
        for k in (-1, 0, 1):
            l += tubo((s * .52, .84, .1), (s * .54 + k * .06, .62, .14 + .03 * k), .018, s_)
    l += [eli((0, 1.18, 0), (.35, .48, .22), s_), esf((0, 1.88, 0), .27, s_), cil((0, 2.12, 0), .3, .13, s_),
          eli((0, 2.06, .22), (.27, .035, .2), s_), esf((0, 2.14, .3), .035, LATAO)]
    for i in range(14):
        a = i * 2.4
        l.append(esf((.36 * np.cos(a), .5 + (i % 7) * .22, .2 * np.sin(a) - .05), .03 + .02 * (i % 3), s_))
    o = []
    for s in (-1, 1):
        l.append(eli((s * .1, 1.9, .255), (.045, .028 + .025 * boca, .02), LUZFRIA))
        o.append([s * .1, 1.9, .28])
    if boca > 0:
        l.append(eli((0, 1.74, .25), (.09, .11 * boca, .03), Mat((200, 220, 255), emis=.55)))
    return l, o, [0, 1.88, 0]


def forma(boca=0.0):
    """A Forma: massa escura que ainda não escolheu o que ser"""
    s_ = Mat((30, 18, 40), spec=.9, brilho=40, tex='ruido', esc=4, cor2=(6, 4, 12), rug=.6)
    rng = np.random.default_rng(13)
    l = []
    for i in range(34):
        y = rng.uniform(.1, 2.0)
        larg = .42 * (1 - abs(y - 1.1) / 1.7)
        l.append(eli((rng.uniform(-larg, larg), y, rng.uniform(-.18, .16)), tuple(rng.uniform(.1, .25, 3)), s_, rot(*rng.uniform(-1, 1, 3))))
    for s in (-1, 1):
        l += tubo((s * .3, 1.4, 0), (s * .72, 1.0, .2), .07, s_) + tubo((s * .72, 1.0, .2), (s * .6, .52, .4), .04, s_)
    l.append(eli((0, 1.86, .02), (.3, .34, .26), s_))
    o = []
    for x, y, r in ((-.12, 1.92, .055), (.12, 1.88, .042), (.02, 2.08, .025), (-.26, 1.3, .028), (.22, 1.08, .022)):
        l += [eli((x, y, .285 if y > 1.7 else .24), (r, r * .65, .02), LUZFRIA)]
        o.append([x, y, .31 if y > 1.7 else .27])
    if boca > 0:
        l += [eli((0, 1.7, .25), (.17, .14 * boca, .06), PRETO)]
        for i in range(-3, 4):
            l += [cone((i * .045, 1.8, .31), .016, .1, BRANCO, rot(PI, 0, i * .1)), cone((i * .045, 1.6, .3), .014, .08, BRANCO, rot(0, 0, -i * .1))]
    return l, o, [0, 1.86, 0]


def corda(boca=0.0):
    """Maestro Corda: marionete alta, máscara branca, fraque e cordas"""
    fraque = Mat((22, 18, 30), spec=.35, brilho=20, tex='ruido', esc=8, cor2=(8, 6, 14), rug=.15)
    masc = Mat((236, 232, 224), spec=.6, brilho=70)
    roxo = tinta((110, 56, 150), .5)
    fio = Mat((170, 170, 180), spec=.3)
    l = []
    for s in (-1, 1):
        l += tubo((s * .09, .06, .05), (s * .11, .7, 0), .04, fraque) + tubo((s * .11, .7, 0), (s * .12, 1.25, 0), .055, fraque)
        l += tubo((s * .22, 1.78, 0), (s * .58, 1.5, .08), .042, fraque) + tubo((s * .58, 1.5, .08), (s * .66, 1.96, .22), .034, fraque)
        l += [esf((s * .67, 2.0, .23), .06, masc), cil((s * .69, 2.45, .2), .004, .88, fio)]
        for k in (-1, 0, 1):
            l += tubo((s * .67, 2.02, .23), (s * .68 + k * .06, 1.84, .34), .012, masc)
        l.append(cone((s * .12, 1.2, -.04), .11, .6, fraque, rot(PI, 0, s * .12)))
        l.append(cone((s * .085, 1.86, .15), .07, .17, roxo, rot(0, 0, s * PI / 2)))
    l += [eli((0, 1.52, 0), (.22, .4, .15), fraque), cx((0, 1.62, .14), (.045, .19, .015), BRANCO), esf((0, 1.86, .17), .04, roxo),
          eli((0, 2.16, 0), (.24, .29, .2), masc), eli((0, 2.24, -.05), (.27, .25, .2), fraque), cil((0, 2.75, 0), .004, .6, fio)]
    o = []
    for s in (-1, 1):
        l += [eli((s * .09, 2.2, .18), (.055, .07, .035), PRETO), esf((s * .09, 2.2, .213), .014, LUZOLHO),
              cx((s * .093, 2.08, .188), (.011, .08, .004), roxo), eli((s * .14, 2.1, .16), (.035, .035, .02), tinta((190, 70, 80)))]
        o.append([s * .09, 2.2, .23])
    if boca > 0:
        l += [eli((0, 2.02, .17), (.1, .09 * boca, .05), PRETO)]
        for i in range(-3, 4):
            l += [cone((i * .028, 2.07, .215), .01, .06, BRANCO, rot(PI, 0, 0)), cone((i * .028, 1.975, .205), .01, .05, BRANCO)]
    else:
        pts = [(-.1, 2.06, .185), (-.05, 2.02, .196), (0, 2.01, .2), (.05, 2.02, .196), (.1, 2.06, .185)]
        for a, b in zip(pts, pts[1:]):
            l += tubo(a, b, .01, roxo, False)
    return l, o, [0, 2.16, 0]


BONECOS = {'corda': corda, 'bento': bento, 'lila': lila, 'faisca': faisca, 'estanho': estanho,
           'nina': nina, 'riso': riso, 'vitrine': vitrine, 'eco': eco, 'forma': forma}
PPU = 300            # pixels por unidade de mundo nos retratos de corpo inteiro
SPR_W, SPR_H = 520, 880
PE_Y = 860           # linha do chão dentro do retrato


def sprite(nome):
    prims, olhos, _ = BONECOS[nome](0)
    # câmera distante: quase sem perspectiva, para compor em qualquer sala
    dist = 12
    f = PPU * dist
    cam = Camera((0, (PE_Y - SPR_H / 2) / PPU, dist), (0, (PE_Y - SPR_H / 2) / PPU, 0), SPR_W, SPR_H, hfov=float(2 * np.degrees(np.arctan(SPR_W / 2 / f))))
    luzes = [Luz((-2.4, 3.4, 3.0), (255, 224, 184), 2.6, .35, alcance=14), Luz((2.6, 2.4, -1.6), (120, 160, 255), 2.4, .2, alcance=12),
             Luz((1.4, .4, 3.2), (150, 120, 170), .7, 0, alcance=12)]
    img = render(prims, cam, luzes, amb=(62, 58, 78), ss=1.5, ao=6, amostras=3, alfa=True)
    return brilho_halo(img, 225, 7, .55), {'olhos': [cam.projeta(o)[:2] for o in olhos]}


def susto(nome):
    prims, olhos, c = BONECOS[nome](1.0)
    alvo = np.array([0, c[1] - .17, 0], float)
    cam = Camera(alvo + [0.04, -.22, 2.1], alvo + [0, .02, 0], 820, 820, hfov=46)
    luzes = [Luz((-1.1, alvo[1] - .8, 1.5), (255, 206, 150), 2.4, .15, alcance=8), Luz((1.4, alvo[1] + 1, -.6), (255, 50, 60), 2.6, .1, alcance=8),
             Luz((.2, alvo[1] + 1.4, 1.4), (150, 180, 255), 1.0, .1, alcance=8)]
    img = render(prims, cam, luzes, amb=(34, 28, 40), ss=1.5, ao=6, amostras=3, alfa=True)
    return brilho_halo(img, 215, 10, .7), {'olhos': [cam.projeta(o)[:2] for o in olhos]}


# =============================== sala do vigia ===============================
OW, OH = 1600, 720


def cam_sala():
    # visão larga: o ponto de fuga fica um pouco acima do meio
    return Camera((0, 1.62, 1.2), (0, 1.62, -5), OW, OH, hfov=108, cy=338)


Z = -4.6                    # parede do fundo
PORTA_X, PORTA_W, PORTA_H = 4.3, 1.5, 2.55
VAO_W, VAO_H = 2.5, 2.42
DUTO = (-.62, .62, 2.62, 3.14)
LAT = .62                   # ângulo das paredes laterais das portas


def _lado(s):
    """parede diagonal com a porta: devolve a matriz e o centro no chão"""
    R = rot(0, -s * LAT, 0)
    c = np.array([s * PORTA_X, 0, Z + 1.1])
    return R, c


def _local(R, c, x, y, z):
    return c + R @ np.array([x, y, z], float)


def sala(luz=None, fechada=None, sem_mesa=True):
    l = [cx((0, -.1, -6), (10, .1, 9), LADRILHO), cx((0, 3.55, -6), (10, .1, 9), TETO)]
    # parede do fundo, com o vão do corredor e o duto
    mw = (3.25 - VAO_W / 2) / 2
    for s in (-1, 1):
        l.append(cx((s * (VAO_W / 2 + mw), 1.75, Z - .15), (mw, 1.75, .15), REBOCO_V))
        l.append(cx((s * (VAO_W / 2 + .07), VAO_H / 2, Z + .02), (.07, VAO_H / 2, .04), MADEIRA))
    l += [cx((0, VAO_H + .09, Z + .02), (VAO_W / 2 + .14, .09, .05), MADEIRA),
          cx((0, 3.4, Z - .15), (VAO_W / 2, .2, .15), REBOCO_V),
          cx((-(VAO_W / 2 + DUTO[1]) / 2 - .001, (VAO_H + 3.2) / 2, Z - .15), ((VAO_W / 2 - DUTO[1]) / 2, (3.2 - VAO_H) / 2, .15), REBOCO_V),
          cx(((VAO_W / 2 + DUTO[1]) / 2 + .001, (VAO_H + 3.2) / 2, Z - .15), ((VAO_W / 2 - DUTO[1]) / 2, (3.2 - VAO_H) / 2, .15), REBOCO_V),
          cx((0, (VAO_H + DUTO[2]) / 2, Z - .15), (DUTO[1], (DUTO[2] - VAO_H) / 2, .15), REBOCO_V)]
    # moldura e fundo do duto
    for x0, x1, y0, y1 in ((DUTO[0] - .07, DUTO[1] + .07, DUTO[3], DUTO[3] + .06), (DUTO[0] - .07, DUTO[1] + .07, DUTO[2] - .06, DUTO[2]),
                           (DUTO[0] - .07, DUTO[0], DUTO[2], DUTO[3]), (DUTO[1], DUTO[1] + .07, DUTO[2], DUTO[3])):
        l.append(cx(((x0 + x1) / 2, (y0 + y1) / 2, Z + .02), ((x1 - x0) / 2, (y1 - y0) / 2, .04), ACO))
    for s in (-1, 1):
        l.append(cx((s * (DUTO[1] + .04), 2.88, Z - .9), (.04, .3, .8), ACO))
    l += [cx((0, DUTO[2] - .04, Z - .9), (DUTO[1], .04, .8), ACO), cx((0, DUTO[3] + .04, Z - .9), (DUTO[1], .04, .8), ACO), cx((0, 2.88, Z - 1.75), (.7, .32, .04), PRETO)]
    # corredor comprido atrás do vão
    for s in (-1, 1):
        l.append(cx((s * (VAO_W / 2 + .35), 1.5, -9.6), (.15, 1.6, 4.9), REBOCO_A))
        for k, z in enumerate((-5.9, -8.2, -10.6)):
            l.append(cx((s * (VAO_W / 2 + .14), 1.9, z), (.05, .36, .3), MADEIRA))
            l.append(cx((s * (VAO_W / 2 + .1), 1.9, z), (.03, .29, .23), PAPEL if (k + s) % 2 else VIDRO))
        l.append(cx((s * (VAO_W / 2 + .16), .55, -9.6), (.04, .55, 4.9), MADEIRA))
    l += [cx((0, 2.62, -9.6), (1.7, .06, 4.9), TETO), cx((0, 1.5, -14.6), (1.7, 1.6, .1), REBOCO_V),
          cx((0, 1.05, -14.45), (.52, 1.05, .05), MADEIRA), esf((.34, 1.05, -14.38), .05, OURO)]
    for s in (-1, 1):
        R, c = _lado(s)
        pw, ph = PORTA_W / 2, PORTA_H / 2
        for t in (-1, 1):
            l.append(cx(_local(R, c, t * (pw + .42), 1.75, -.14), (.42, 1.75, .14), REBOCO_A if s < 0 else REBOCO_V, R))
            l.append(cx(_local(R, c, t * (pw + .08), ph, .02), (.08, ph + .08, .06), ACO, R))
        l += [cx(_local(R, c, 0, PORTA_H + .5, -.14), (pw, .5, .14), REBOCO_A if s < 0 else REBOCO_V, R),
              cx(_local(R, c, 0, PORTA_H + .09, .02), (pw + .16, .09, .07), ACO, R),
              # saleta escura do outro lado
              cx(_local(R, c, 0, 1.4, -2.4), (1.4, 1.6, .1), TIJOLO, R),
              cx(_local(R, c, -1.15, 1.4, -1.3), (.1, 1.6, 1.15), TIJOLO, R),
              cx(_local(R, c, 1.15, 1.4, -1.3), (.1, 1.6, 1.15), TIJOLO, R)]
        # botões ao lado da porta (o lado de dentro da sala)
        bx = _local(R, c, -s * (pw + .34), 1.35, .08)
        l.append(cx(bx, (.13, .26, .05), ACO, R))
        l.append(cil(_local(R, c, -s * (pw + .34), 1.47, .15), .065, .05, tinta((190, 40, 36)), R @ rot(PI / 2, 0, 0)))
        l.append(cil(_local(R, c, -s * (pw + .34), 1.24, .15), .065, .05, tinta((230, 226, 200)), R @ rot(PI / 2, 0, 0)))
        # parede que fecha a sala ao lado
        l.append(cx((s * 5.75, 1.75, -1.2), (.15, 1.75, 2.6), REBOCO_A if s < 0 else REBOCO_V))
        if fechada:
            l.append(cx(_local(R, c, 0, ph, -.1), (pw, ph, .05), ACO, R))
            for k in range(9):
                l.append(cx(_local(R, c, 0, .16 + k * .27, -.045), (pw - .02, .03, .025), ACO, R))
            for k in range(-4, 5):
                l.append(cx(_local(R, c, k * .17, .16, -.015), (.05, .12, .012), tinta((214, 170, 30)) if k % 2 else PRETO, R @ rot(0, 0, .6)))
    # cartazes e desenhos
    for x, y, a, m in ((-2.35, 2.05, .06, PAPEL), (-1.85, 1.62, -.09, tinta((180, 90, 70), .1)), (2.15, 2.2, -.05, tinta((90, 120, 150), .1)), (2.55, 1.55, .11, PAPEL), (1.7, 1.75, .03, PAPEL)):
        l.append(cx((x, y, Z + .03), (.24, .3, .008), m, rot(0, 0, a)))
        l.append(esf((x, y + .24, Z + .05), .025, tinta((180, 30, 30), .9)))
        for k in range(3):
            l.append(cil((x - .08 + k * .08, y - .05 - .03 * k, Z + .04), .055 - .01 * k, .004, PRETO if k == 1 else VELUDO, rot(PI / 2, 0, 0)))
    # lâmpadas pendentes
    l += [cil((0, 3.3, -2.3), .012, .45, PRETO), cone((0, 3.04, -2.3), .34, .2, ACO), esf((0, 2.94, -2.3), .07, LUZOLHO, sombra=False)]
    # cano e fios
    l += [cil((0, 3.38, Z + .18), .07, 9, LATAO, rot(0, 0, PI / 2)), cil((-2.95, 1.75, Z + .16), .05, 3.4, LATAO)]
    luzes = [Luz((0, 2.8, -2.3), (255, 206, 148), 2.3, .18, alcance=9), Luz((0, 2.4, 1.4), (110, 130, 190), .9, .4, alcance=9),
             Luz((0, 2.3, -13.2), (90, 110, 170), .8, 0, alcance=5)]
    if luz == 'corredor':
        luzes += [Luz((0, 1.6, -1.0), (255, 244, 214), 9, .03, alvo=(0, 1.1, -10), angulo=15, alcance=30)]
    elif luz in ('esq', 'dir'):
        s = -1 if luz == 'esq' else 1
        R, c = _lado(s)
        luzes += [Luz(_local(R, c, s * .2, 2.5, -.75), (255, 238, 196), 3.6, .08, alcance=9)]
    elif luz == 'duto':
        luzes += [Luz((0, 3.05, Z - .25), (210, 255, 220), 3.4, .05, alcance=6)]
    return l, luzes


def mesa_sala():
    l = [cx((0, .78, -1.15), (1.95, .05, .5), MADEIRA), cx((-1.8, .38, -1.15), (.08, .38, .42), MADEIRA), cx((1.8, .38, -1.15), (.08, .38, .42), MADEIRA),
         cx((0, .45, -1.52), (1.75, .3, .03), MADEIRA)]
    # monitor velho
    l += [cx((-.95, 1.1, -1.25), (.36, .27, .2), tinta((84, 80, 70), .3)), cx((-.95, 1.12, -1.035), (.29, .205, .012), Mat((36, 66, 58), spec=.8, brilho=90)),
          cx((-.95, .85, -1.2), (.16, .03, .14), PRETO)]
    # ventilador (as pás são desenhadas no jogo)
    l += [cil((.9, .87, -1.2), .2, .07, ACO), cil((.9, 1.05, -1.22), .03, .32, ACO), cil((.9, 1.28, -1.3), .09, .14, ACO, rot(PI / 2, 0, 0))]
    for k in range(24):
        a = k / 24 * 2 * PI
        b = (k + 1) / 24 * 2 * PI
        l += tubo((.9 + .3 * np.cos(a), 1.28 + .3 * np.sin(a), -1.14), (.9 + .3 * np.cos(b), 1.28 + .3 * np.sin(b), -1.14), .008, ACO, False)
    # caneca, papéis, boneco de enfeite, telefone
    l += [cil((.34, .92, -1.0), .075, .17, tinta((150, 44, 40), .7)), cil((.34, 1.008, -1.0), .063, .006, Mat((30, 18, 12), spec=.6)),
          cx((-.3, .84, -.95), (.22, .006, .16), PAPEL, rot(0, .25, 0)), cx((-.24, .85, -.92), (.2, .006, .15), PAPEL, rot(0, -.18, 0)),
          cx((1.45, .9, -1.1), (.17, .08, .13), tinta((36, 30, 34), .8)), cil((1.45, 1.01, -1.1), .045, .34, PRETO, rot(0, 0, PI / 2)),
          esf((1.29, 1.0, -1.1), .065, PRETO), esf((1.61, 1.0, -1.1), .065, PRETO),
          esf((-1.55, .93, -1.05), .1, pano((150, 110, 70))), esf((-1.55, 1.1, -1.03), .075, pano((150, 110, 70))),
          esf((-1.61, 1.17, -1.04), .03, pano((150, 110, 70))), esf((-1.49, 1.17, -1.04), .03, pano((150, 110, 70)))]
    return l


def render_sala(qual):
    cam = cam_sala()
    luz = {'o_base': None, 'o_corredor': 'corredor', 'o_esq': 'esq', 'o_dir': 'dir', 'o_duto': 'duto', 'o_portas': None}[qual]
    l, luzes = sala(luz, fechada=qual == 'o_portas')
    img = render(l + mesa_sala(), cam, luzes, amb=(38, 40, 58), ss=1.25, ao=5, amostras=2, nevoa=((6, 6, 12), .035))
    return brilho_halo(img, 235, 12, .45), meta_sala(cam)


def render_mesa(_):
    cam = cam_sala()
    _, luzes = sala()
    img = render(mesa_sala(), cam, luzes, amb=(38, 40, 58), ss=1.25, ao=5, amostras=2, alfa=True)
    return img, {'ventilador': cam.projeta((.9, 1.28, -1.17))[:2], 'vent_r': float(cam.f * .27 / 2.37)}


def meta_sala(cam):
    m = {}
    q = lambda pts: [[round(v, 1) for v in cam.projeta(p)[:2]] for p in pts]
    m['corredor'] = q([(-VAO_W / 2, 0, Z), (-VAO_W / 2, VAO_H, Z), (VAO_W / 2, VAO_H, Z), (VAO_W / 2, 0, Z)])
    m['duto'] = q([(DUTO[0], DUTO[2], Z), (DUTO[0], DUTO[3], Z), (DUTO[1], DUTO[3], Z), (DUTO[1], DUTO[2], Z)])
    for s, k in ((-1, 'esq'), (1, 'dir')):
        R, c = _lado(s)
        pw = PORTA_W / 2
        m[k] = q([_local(R, c, -pw, 0, 0), _local(R, c, -pw, PORTA_H, 0), _local(R, c, pw, PORTA_H, 0), _local(R, c, pw, 0, 0)])
        m['bot_' + k] = q([_local(R, c, -s * (pw + .34), 1.47, .18), _local(R, c, -s * (pw + .34), 1.24, .18)])
    ancora = lambda p: {'x': cam.projeta(p)[0], 'y': cam.projeta(p)[1], 'u': cam.f / cam.projeta(p)[2]}
    m['p_esq'] = ancora(_local(*_lado(-1), 0, 0, -.62))
    m['p_dir'] = ancora(_local(*_lado(1), 0, 0, -.62))
    m['corr_longe'] = ancora((0, 0, -11.2))
    m['corr_perto'] = ancora((.1, 0, -6.1))
    m['dentro'] = ancora((1.5, 0, -2.7))
    m['no_duto'] = ancora((0, 1.15, Z - .25))
    return m


# =============================== salas das câmeras ===============================
CW, CH = 800, 600


def casca(parede, piso, larg=4.2, fundo=-5.4):
    return [cx((0, -.1, -1), (larg + 1, .1, 8), piso), cx((0, 1.9, fundo - .15), (larg, 2.1, .15), parede),
            cx((-larg - .15, 1.9, -1), (.15, 2.1, 6), parede), cx((larg + .15, 1.9, -1), (.15, 2.1, 6), parede),
            cx((0, .45, fundo + .02), (larg, .45, .04), MADEIRA), cx((0, .93, fundo + .05), (larg, .04, .05), MADEIRA)]


def estante(x, z, rng, larg=.9, alt=2.6, ry=0):
    R = rot(0, ry, 0)
    c = np.array([x, 0, z], float)
    l = [cx(c + R @ [s * larg, alt / 2, 0], (.06, alt / 2, .3), MADEIRA, R) for s in (-1, 1)]
    for i in range(4):
        y = .08 + i * (alt - .2) / 3
        l.append(cx(c + R @ [0, y, 0], (larg, .04, .3), MADEIRA, R))
        if i == 3:
            break
        u = -larg + .22
        while u < larg - .18:
            t = rng.integers(0, 5)
            cor = tuple(int(v) for v in rng.integers(50, 190, 3))
            p = c + R @ [u, y + .05, 0]
            if t == 0:
                l.append(cx(p + [0, .18, 0], (.14, .18, .18), tinta(cor, .2), R))
            elif t == 1:
                l += [esf(p + [0, .15, 0], .15, pano(cor)), esf(p + [0, .39, .02], .11, pano(cor))]
                l += [esf(p + R @ [s * .08, .49, .02], .045, pano(cor)) for s in (-1, 1)]
                l += [esf(p + R @ [s * .04, .41, .12], .016, BOTAO) for s in (-1, 1)]
            elif t == 2:
                l += [cil(p + [0, .14, 0], .1, .28, tinta(cor, .8, 70)), cil(p + [0, .3, 0], .11, .04, LATAO)]
            elif t == 3:
                l += [eli(p + [0, .34, 0], (.1, .12, .1), tinta((216, 198, 180), .6)), cone(p + [0, .12, 0], .16, .26, pano(cor, rug=.2))]
                l += [esf(p + R @ [s * .035, .36, .095], .016, BOTAO) for s in (-1, 1)]
            else:
                l.append(cil(p + [0, .07, 0], .14, .14, tinta(cor, .6), R, rz=.14))
            u += .36 + rng.uniform(0, .12)
    return l


def bandeirinhas(z, y, n=13, x0=-3.6, x1=3.6):
    l = []
    cores = [(190, 50, 60), (220, 170, 50), (60, 140, 120), (130, 80, 170)]
    ant = None
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        yy = y - .22 * np.sin(PI * i / n)
        if ant:
            l += tubo(ant, (x, yy, z), .008, PRETO, False)
        ant = (x, yy, z)
        if i < n:
            l.append(cone((x + .25, yy - .17, z), .15, .3, tinta(cores[i % 4], .1), rot(PI, 0, 0)))
    return l


def caixas(x, z, rng, n=5):
    l = []
    y = 0
    for i in range(n):
        s = rng.uniform(.22, .45)
        l.append(cx((x + rng.uniform(-.25, .25) + (i % 2) * .5 - .25, (y if i % 2 == 0 else 0) + s * .8, z + rng.uniform(-.2, .2)), (s, s * .8, s), PAPELAO, rot(0, rng.uniform(-.4, .4), 0)))
        if i % 2 == 0:
            y += s * 1.6
    return l


def cortina(x0, x1, z, alt=3.0, mat=VELUDO, n=10):
    return [cil((x0 + (x1 - x0) * (i + .5) / n, alt / 2, z + .06 * (i % 2)), (x1 - x0) / n * .62, alt, mat, rz=.14) for i in range(n)]


# cada sala: (primitivas, luzes, âncoras no chão)
def sl_palco(rng, v):
    l = casca(VELUDO_R, ASSOALHO)
    l += [cx((0, .22, -3.9), (3.4, .22, 1.5), MADEIRA), cx((0, .45, -2.4), (3.4, .03, .03), OURO)]
    l += cortina(-4.1, -2.8, -3.1, 3.6) + cortina(2.8, 4.1, -3.1, 3.6) + [cx((0, 3.35, -3.0), (3.4, .22, .18), VELUDO)]
    l += bandeirinhas(-2.7, 3.15)
    for x in (-1.9, 0, 1.9):
        l += [cil((x, .47, -3.9), .55, .06, LATAO), esf((x - .5, .52, -2.48), .07, LUZOLHO, sombra=False), esf((x + .5, .52, -2.48), .07, LUZOLHO, sombra=False)]
    for x in (-3.0, 3.1):
        l += [cil((x, .35, .2), .35, .06, MADEIRA), cil((x, .18, .2), .06, .36, MADEIRA), cone((x, .52, .2), .12, .3, tinta((200, 60, 90), .3))]
    luz = [Luz((0, 3.5, -.8), (255, 220, 170), 3.4, .15, alvo=(0, .4, -3.8), angulo=42, alcance=11), Luz((-3, 2.6, -1), (150, 80, 200), 1.5, .1, alcance=8), Luz((3, 2.6, 1), (60, 110, 180), 1.3, .1, alcance=8)]
    return l, luz, [(-1.9, .5, -3.9), (1.9, .5, -3.9), (0, .5, -3.9)]


def sl_salao(rng, v):
    l = casca(REBOCO_A, LADRILHO)
    l += bandeirinhas(-4.6, 3.1) + bandeirinhas(-2.2, 3.3, 11)
    for x, z in ((-2.4, -2.2), (2.2, -2.8), (-1.6, -.1), (2.6, -.4)):
        l += [cil((x, .72, z), .72, .06, tinta((150, 60, 70), .25)), cil((x, .36, z), .07, .72, ACO), cil((x, .03, z), .4, .05, ACO)]
        for k in range(3):
            a = rng.uniform(0, 6.3)
            l += [cone((x + .4 * np.cos(a), .87, z + .4 * np.sin(a)), .09, .24, tinta(tuple(int(q) for q in rng.integers(60, 220, 3)), .3)),
                  cil((x + .25 * np.cos(a + 2), .77, z + .25 * np.sin(a + 2)), .16, .015, BRANCO)]
        l += [cx((x + .95, .45, z), (.22, .03, .22), MADEIRA), cx((x + 1.15, .8, z), (.03, .35, .22), MADEIRA), cil((x + .95, .22, z), .03, .45, MADEIRA)]
    for x in (-2.6, 0, 2.6):
        l += [cx((x, 2.1, -5.35), (.62, .72, .03), MADEIRA), cx((x, 2.1, -5.3), (.54, .64, .02), PAPEL), esf((x, 2.3, -5.28), .2, tinta((90, 70, 130), .1)), cone((x, 1.86, -5.27), .28, .5, tinta((190, 90, 60), .1))]
    luz = [Luz((0, 3.3, -1.6), (255, 214, 160), 2.6, .25, alcance=10), Luz((-3.6, 2.2, -4), (90, 150, 130), 1.4, .1, alcance=7), Luz((3.4, 2.5, 1.6), (150, 100, 190), 1.1, .2, alcance=8)]
    return l, luz, [(-.2, 0, -3.4), (.9, 0, -1.4), (-2.9, 0, -3.8)]


def sl_oficina(rng, v):
    l = casca(TIJOLO, ASSOALHO)
    l += [cx((-2.3, .9, -4.6), (1.5, .06, .6), MADEIRA)] + [cx((-2.3 + s * 1.4, .45, -4.6), (.07, .45, .5), MADEIRA) for s in (-1, 1)]
    for i in range(16):
        x = -3.6 + rng.uniform(0, 2.6)
        t = rng.integers(0, 3)
        if t == 0:
            l += tubo((x, .99, -4.6 + rng.uniform(-.4, .4)), (x + rng.uniform(-.4, .4), 1.0, -4.5), .045, tinta((214, 190, 170), .5))
        elif t == 1:
            z = -4.6 + rng.uniform(-.4, .4)
            l += [esf((x, 1.1, z), .14, tinta((220, 200, 184), .6)), esf((x - .05, 1.12, z + .12), .028, PRETO), esf((x + .05, 1.12, z + .12), .028, PRETO)]
        else:
            l.append(cil((x, 1.07, -4.8 + rng.uniform(-.2, .4)), .07, .2, tinta(tuple(int(q) for q in rng.integers(40, 180, 3)), .8)))
    for i in range(12):
        x = -3.5 + i * .22
        l += [cil((x, 2.0 + rng.uniform(-.1, .1), -5.3), .022, rng.uniform(.25, .7), ACO, rot(0, 0, rng.uniform(-.2, .2))), cx((x, 2.4, -5.34), (.07, .025, .02), ACO)]
    l += estante(2.3, -5.0, rng, 1.2, 2.8)
    for x in (.2, .8):
        l += [cil((x, 3.0, -3.6), .006, 1.6, PRETO), eli((x, 2.1, -3.6), (.13, .16, .12), tinta((218, 200, 184), .6)),
              esf((x - .05, 2.12, -3.49), .025, PRETO), esf((x + .05, 2.12, -3.49), .025, PRETO)] + tubo((x, 1.9, -3.6), (x + .05, 1.4, -3.6), .05, tinta((200, 180, 160)))
    l += caixas(3.2, -2.4, rng, 4)
    luz = [Luz((-1.6, 2.9, -2.8), (255, 190, 110), 2.8, .12, alvo=(-2.4, 0, -4.8), angulo=50, alcance=8), Luz((2.5, 3.2, .5), (120, 150, 200), 1.6, .2, alcance=8), Luz((.5, 3.4, -1.5), (200, 170, 140), 1.0, .1, alcance=8)]
    return l, luz, [(-.3, 0, -3.2), (1.5, 0, -2.2), (-2.2, 0, -2.4)]


def corredor(rng, s, parede, cor_luz):
    l = [cx((0, -.1, -6), (3, .1, 11), LADRILHO), cx((0, 3.4, -6), (3, .1, 11), TETO), cx((0, 1.7, -11.6), (1.9, 1.8, .1), TIJOLO)]
    for t in (-1, 1):
        l += [cx((t * 1.85, 1.7, -5), (.15, 1.8, 8), parede), cx((t * 1.66, .5, -5), (.05, .5, 8), MADEIRA)]
        for k, z in enumerate((-2.2, -4.6, -7.0, -9.4)):
            if (k + (t > 0)) % 2:
                l += [cx((t * 1.66, 1.9, z), (.05, .5, .42), MADEIRA), cx((t * 1.61, 1.9, z), (.02, .42, .34), PAPEL),
                      eli((t * 1.58, 1.95, z), (.01, .2, .15), tinta((70, 50, 90))), esf((t * 1.57, 2.02, z + .05), .03, PRETO), esf((t * 1.57, 2.02, z - .05), .03, PRETO)]
            else:
                l += [cx((t * 1.68, 1.15, z), (.04, 1.15, .55), MADEIRA), esf((t * 1.6, 1.15, z + .38), .06, OURO)]
    for z in (-3.5, -7.5):
        l += [cil((0, 3.15, z), .012, .4, PRETO), cone((0, 2.94, z), .28, .16, ACO), esf((0, 2.86, z), .065, LUZOLHO, sombra=False)]
    # placa pendurada
    l += [cx((s * 1.0, 2.75, -5.6), (.5, .18, .03), MADEIRA)] + [cx((s * 1.0 + k * .16 * s, 2.75, -5.55), (.05 - abs(k) * .012, .03, .01), OURO) for k in (-1, 0, 1)]
    for i in range(9):
        l.append(cx((rng.uniform(-1.4, 1.4), .02, rng.uniform(-8, 0)), (.13, .004, .17), PAPEL, rot(0, rng.uniform(0, 3), 0)))
    luz = [Luz((0, 2.75, -3.5), cor_luz, 1.8, .1, alcance=7), Luz((0, 2.75, -7.5), (130, 150, 200), 1.1, .1, alcance=6), Luz((s * 1.2, 2.4, 1.5), (100, 110, 160), 1.0, .2, alcance=8)]
    return l, luz, [(-.35, 0, -3.4), (.55, 0, -5.4), (-.4, 0, -7.6)]


def sl_corr_o(rng, v):
    return corredor(rng, -1, REBOCO_A, (255, 200, 130))


def sl_corr_l(rng, v):
    return corredor(rng, 1, REBOCO_V, (190, 230, 200))


def sl_deposito(rng, v):
    l = casca(REBOCO, ASSOALHO)
    l += estante(-2.9, -4.9, rng, .95, 2.9) + estante(-.7, -5.0, rng, .95, 2.5) + caixas(2.6, -4.4, rng, 7) + caixas(3.3, -2.0, rng, 5) + caixas(-3.4, -2.0, rng, 4)
    for x in (1.2, 1.9):
        l += [cil((x, .7, -5.0), .03, 1.4, ACO), eli((x, 1.5, -5.0), (.22, .34, .15), tinta((190, 165, 135), .2)), esf((x, 1.98, -5.0), .11, tinta((190, 165, 135), .2))]
    l += [cil((0, 3.05, -2.4), .012, 1.0, PRETO), esf((0, 2.52, -2.4), .075, LUZOLHO, sombra=False)]
    luz = [Luz((0, 2.4, -2.4), (255, 214, 150), 2.2, .05, alcance=8), Luz((-3, 3.0, 1.5), (90, 120, 190), 1.3, .2, alcance=9)]
    return l, luz, [(.7, 0, -3.3), (-1.6, 0, -2.6), (1.9, 0, -2.0)]


def sl_cortina(rng, v):
    """v: 0 fechada, 1 entreaberta, 2 aberta, 3 vazia"""
    l = casca(REBOCO_V, ASSOALHO)
    l += [cx((0, .15, -4.2), (2.2, .15, 1.1), MADEIRA), cx((0, 3.25, -3.1), (2.4, .2, .12), VELUDO)]
    for s in (-1, 1):
        l.append(cil((s * 2.35, 1.7, -3.15), .11, 3.4, OURO))
    ab = (0, .38, 1.15, 1.5)[v]
    if v == 0:
        l += cortina(-2.25, 2.25, -3.15, 3.1, VELUDO, 16)
    else:
        l += cortina(-2.25, -ab, -3.15, 3.1, VELUDO, 7) + cortina(ab, 2.25, -3.15, 3.1, VELUDO, 7)
        l.append(cx((0, 1.5, -5.2), (1.9, 1.5, .02), PRETO))
    l += [cx((-3.0, .75, -1.6), (.42, .5, .03), PAPEL, rot(0, .5, -.04)), cil((-3.0, .3, -1.65), .025, .6, MADEIRA)]
    for k in range(3):
        l.append(cx((-2.93, .95 - k * .2, -1.55), (.26 - k * .04, .035, .01), tinta((150, 30, 30)), rot(0, .5, -.04)))
    l += estante(3.2, -4.6, rng, .6, 2.2, -.4)
    luz = [Luz((1.6, 3.3, -.6), (255, 200, 150), 3.0, .15, alvo=(0, 1, -3.4), angulo=42, alcance=10), Luz((-3.4, 2.4, -.4), (110, 90, 200), 1.6, .15, alcance=8)]
    anc = [(0, .3, -3.75)]
    return l, luz, anc


def sl_caixa(rng, v):
    l = casca(VELUDO_R, LADRILHO, 3.4, -4.6)
    mx = tinta((120, 40, 56), .8, 70)
    l += [cx((0, .6, -3.2), (1.15, .6, .75), mx), cx((0, 1.22, -3.2), (1.2, .04, .8), OURO), cx((0, .02, -3.2), (1.2, .06, .8), OURO)]
    for x in (-1.1, -.55, 0, .55, 1.1):
        l.append(cx((x, .62, -2.43), (.03, .52, .02), OURO))
    l += [cil((0, .68, -2.4), .22, .03, LATAO, rot(PI / 2, 0, 0)), cil((1.22, .75, -3.2), .05, .25, ACO, rot(0, 0, PI / 2)), cil((1.4, .75, -3.2), .24, .04, OURO, rot(0, 0, PI / 2))]
    # tampa aberta para trás
    l.append(cx((0, 2.0, -4.15), (1.2, .78, .06), mx, rot(-.18, 0, 0)))
    for i in range(22):
        l.append(esf((rng.uniform(-3, 3), rng.uniform(1.6, 3.6), -4.55), rng.uniform(.012, .03), LUZOLHO, sombra=False))
    for x in (-2.4, 2.4):
        l += [cil((x, .45, -2.6), .16, .9, MADEIRA), cil((x, .93, -2.6), .3, .05, MADEIRA), cil((x, 1.14, -2.6), .055, .36, BRANCO), eli((x, 1.38, -2.6), (.03, .07, .03), LUZOLHO, sombra=False)]
    l += bandeirinhas(-3.6, 3.2, 10, -3.2, 3.2)
    luz = [Luz((0, 3.4, -1.2), (210, 190, 255), 2.6, .15, alvo=(0, .9, -3.3), angulo=40, alcance=9), Luz((-2.4, 1.5, -2.4), (255, 170, 80), 1.1, .06, alcance=5), Luz((2.4, 1.5, -2.4), (255, 170, 80), 1.1, .06, alcance=5), Luz((0, 2, 2), (80, 90, 150), .9, .3, alcance=8)]
    return l, luz, [(0, .55, -3.2)]


def sl_duto(rng, v):
    l = [cx((0, -.1, -6), (1.4, .1, 9), ACO), cx((0, 2.3, -6), (1.4, .1, 9), ACO), cx((0, 1.1, -10.5), (1.4, 1.3, .1), PRETO)]
    for s in (-1, 1):
        l.append(cx((s * 1.4, 1.1, -6), (.1, 1.3, 9), ACO))
    for k in range(9):
        z = -.6 - k * 1.15
        for s in (-1, 1):
            l.append(cx((s * 1.28, 1.1, z), (.03, 1.2, .07), LATAO))
        l += [cx((0, .03, z), (1.3, .03, .07), LATAO), cx((0, 2.17, z), (1.3, .03, .07), LATAO)]
        for s in (-1, 1):
            l.append(esf((s * 1.24, .35, z + .02), .04, ACO))
    for i in range(14):
        l.append(eli((rng.uniform(-1, 1), .06, rng.uniform(-6, -.4)), (.07, .035, .06), tinta(tuple(int(q) for q in rng.integers(60, 180, 3)), .6), rot(0, rng.uniform(0, 3), 0)))
    luz = [Luz((.7, 2.0, .6), (190, 255, 200), 2.0, .05, alcance=6), Luz((-.9, 1.9, -5.4), (255, 150, 90), 1.0, .05, alcance=4)]
    return l, luz, [(0, -.35, -2.6)]


def sl_saguao(rng, v):
    l = casca(REBOCO_V, LADRILHO)
    l += [cx((0, 1.3, -5.33), (1.0, 1.3, .06), MADEIRA), cx((0, 1.9, -5.24), (.7, .45, .02), VIDRO), esf((.75, 1.2, -5.2), .07, OURO),
          cx((0, 2.95, -5.28), (1.45, .24, .05), tinta((70, 30, 40)))]
    for i in range(9):
        l.append(cx((-1.12 + i * .28, 2.95, -5.2), (.08, .11 - .02 * (i % 3), .012), OURO))
    l += [cx((-2.7, .55, -3.6), (.9, .55, .45), MADEIRA), cx((-2.7, 1.13, -3.6), (1.0, .04, .52), tinta((60, 44, 40), .8)), cil((-2.4, 1.3, -3.5), .09, .28, tinta((200, 150, 60), .7))]
    for x in (2.4, 3.3):
        l += [cx((x, .42, -4.6), (.34, .05, .34), VELUDO), cx((x, .85, -4.95), (.34, .42, .05), VELUDO)] + [cil((x + a * .28, .2, -4.6 + b * .28), .03, .4, MADEIRA) for a in (-1, 1) for b in (-1, 1)]
    l += [cil((3.3, .3, -1.8), .26, .6, tinta((150, 90, 60)))]
    for i in range(8):
        a = i * .8
        l.append(eli((3.3 + .25 * np.cos(a), .95 + .08 * i % .4, -1.8 + .25 * np.sin(a)), (.07, .34, .02), tinta((50, 100, 60), .3), rot(.5 * np.sin(a), 0, -.5 * np.cos(a))))
    l += bandeirinhas(-4.5, 3.35, 12)
    luz = [Luz((0, 3.3, -2.8), (255, 220, 170), 2.4, .2, alcance=9), Luz((-2.4, 1.7, -3.2), (255, 160, 80), 1.0, .06, alcance=4), Luz((0, 2.2, -4.6), (100, 140, 220), 1.0, .1, alcance=4), Luz((3, 3, 1.5), (120, 110, 180), 1.0, .2, alcance=9)]
    return l, luz, [(.1, 0, -3.6), (1.5, 0, -2.2), (-1.2, 0, -2.0)]


SALAS = {'c01': (sl_palco, 0), 'c02': (sl_salao, 0), 'c03': (sl_oficina, 0), 'c04': (sl_corr_o, 0), 'c05': (sl_corr_l, 0),
         'c06': (sl_deposito, 0), 'c07': (sl_cortina, 0), 'c07b': (sl_cortina, 1), 'c07c': (sl_cortina, 2), 'c07d': (sl_cortina, 3),
         'c08': (sl_caixa, 0), 'c09': (sl_duto, 0), 'c10': (sl_saguao, 0)}


def render_camera(nome):
    fn, v = SALAS[nome]
    rng = np.random.default_rng(100 + int(nome[1:3]))
    l, luzes, anc = fn(rng, v)
    if nome == 'c09':
        cam = Camera((0, 1.5, 1.4), (0, .9, -3), CW, CH, hfov=66)
    elif nome in ('c04', 'c05'):
        cam = Camera((.7 if nome == 'c04' else -.7, 2.75, 1.6), (0, 1.0, -5), CW, CH, hfov=66)
    elif nome == 'c08':
        cam = Camera((0, 2.3, 1.2), (0, 1.15, -3.2), CW, CH, hfov=64)
    else:
        cam = Camera((0, 2.75, 3.1), (0, 1.05, -3), CW, CH, hfov=68)
    img = render(l, cam, luzes, amb=(46, 48, 68), ss=1.4, ao=6, amostras=2, nevoa=((5, 5, 10), .03), expo=1.05)
    ancs = [{'x': round(cam.projeta(a)[0], 1), 'y': round(cam.projeta(a)[1], 1), 'u': round(cam.f / cam.projeta(a)[2], 1)} for a in anc]
    return brilho_halo(img, 232, 9, .5), {'anc': ancs}


# =============================== execução ===============================
def tarefas():
    t = [('o_base', render_sala), ('o_corredor', render_sala), ('o_esq', render_sala), ('o_dir', render_sala), ('o_duto', render_sala),
         ('o_portas', render_sala), ('o_mesa', render_mesa)]
    t += [(n, render_camera) for n in SALAS]
    t += [('p_' + n, sprite) for n in BONECOS] + [('s_' + n, susto) for n in BONECOS]
    return t


def uma(nome):
    fn = dict(tarefas())[nome]
    arg = nome[2:] if nome[:2] in ('p_', 's_') else nome
    img, meta = fn(arg)
    Image.fromarray(img).save(os.path.join(SAIDA, nome + '.webp'), quality=84, method=6)
    return nome, meta


def folha():
    nomes = [n for n, _ in tarefas() if os.path.exists(os.path.join(SAIDA, n + '.webp'))]
    cel, col = (320, 260), 6
    f = Image.new('RGB', (cel[0] * col, cel[1] * ((len(nomes) + col - 1) // col)), (70, 20, 70))
    for i, n in enumerate(nomes):
        im = Image.open(os.path.join(SAIDA, n + '.webp')).convert('RGBA')
        im.thumbnail((cel[0] - 4, cel[1] - 4))
        f.paste(im, ((i % col) * cel[0] + 2, (i // col) * cel[1] + 2), im)
    f.save(os.path.join(AQUI, '_folha.png'))


def main():
    os.makedirs(SAIDA, exist_ok=True)
    if '--folha' in sys.argv:
        return folha()
    quero = sys.argv[1:] or [n for n, _ in tarefas()]
    mp = os.path.join(SAIDA, 'meta.json')
    meta = json.load(open(mp, encoding='utf-8')) if os.path.exists(mp) else {}
    with Pool(min(10, os.cpu_count() or 4)) as p:
        for nome, m in p.imap_unordered(uma, quero):
            meta[nome] = m
            print(nome, flush=True)
    # as variantes da sala compartilham a mesma geometria: uma entrada só
    for k in [k for k in meta if k.startswith('o_') and k not in ('o_base', 'o_mesa')]:
        meta['o_base'] = meta.pop(k)
    meta['ppu'] = PPU
    meta['spr'] = [SPR_W, SPR_H, PE_Y]
    json.dump(meta, open(mp, 'w', encoding='utf-8'), separators=(',', ':'))
    folha()


if __name__ == '__main__':
    os.environ.setdefault('OMP_NUM_THREADS', '1')
    main()
