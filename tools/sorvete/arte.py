"""Sorvete Quebrado -> assets/sorvete: a arena de neve, o gelo, as pedras, as frutas, os sorvetes e os bichos.

    OMP_NUM_THREADS=1 python tools/sorvete/arte.py          tudo
    OMP_NUM_THREADS=1 python tools/sorvete/arte.py bg gelo  só alguns
Mesma projeção da Vila (tools/vila/arte.py): o ponto (x, altura, z) cai em (x, z - altura) na tela.
A arena é 13x11 casas de 48 px com 24 px de borda (672 x 576).
"""
import os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(RAIZ, 'tools', 'vila'))
import arte as A
from arte import B, E, C, K, T, mat, liso, Mat

SAIDA = os.path.join(RAIZ, 'assets', 'sorvete')
S, O = 48, 24
NEVE = mat((232, 244, 255), (196, 220, 244), 'ruido', 9, spec=.2)
PRETO = mat((24, 12, 34), None, 'ruido', 4, spec=.6, brilho=50)
BRANCO = liso((255, 255, 255), .5, 40)


def salva(nome, img, q=88):
    Image.fromarray(img, 'RGBA' if img.shape[2] == 4 else 'RGB').save(os.path.join(SAIDA, nome + '.webp'), quality=q, method=6)


def sprite(nome, cena, w=64, h=76, cont=True, expo=.7):
    """caixa (w x h) com o chão da peça em (w/2, h-14)"""
    cam = A.Obliqua(-w / 2, -(h - 14), w, h)
    img = A.render(cena, cam, A.luzes(), amb=(66, 66, 102), ss=1.8, ao=7, amostras=3, alfa=True, expo=expo)
    if cont:
        img = A.contorno(img)
    salva(nome, img, 90)


# ====================================================================== arena
def bg():
    r = np.random.default_rng(5)
    w, h = 13 * S + 2 * O, 11 * S + 2 * O
    chao = [mat((170, 214, 248), (140, 190, 236), 'ruido', 7, spec=.3), mat((148, 196, 240), (122, 172, 226), 'ruido', 7, spec=.3)]
    l = [B(w / 2, -12, h / 2, w + 40, 20, h + 40, mat((70, 110, 150)))]
    for y in range(11):
        for x in range(13):
            l.append(B(O + x * S + S / 2, -3, O + y * S + S / 2, S - 1.4, 5, S - 1.4, chao[(x + y) % 2], r=None))
    for _ in range(46):      # montinhos rentes ao chão
        l.append(E(O + r.uniform(0, 13 * S), -1.5, O + r.uniform(0, 11 * S), r.uniform(4, 11), 2.2, r.uniform(3, 7), NEVE))
    rocha = [mat((72, 108, 150), (44, 70, 108), 'ruido', 8), mat((92, 130, 172), (58, 88, 128), 'ruido', 8)]
    borda = [(x, 10) for x in range(12, w, 22)] + [(x, h - 10) for x in range(12, w, 22)] + [(10, y) for y in range(32, h - 20, 22)] + [(w - 10, y) for y in range(32, h - 20, 22)]
    for x, z in borda:
        a, alt = r.uniform(11, 15), r.uniform(8, 16)
        l += [E(x + r.uniform(-2, 2), 2, z, a, alt, a * .9, rocha[r.integers(2)]), E(x + r.uniform(-3, 3), alt + 1, z - 1, a * .72, 4.5, a * .66, NEVE)]
    cam = A.Obliqua(0, 0, w, h)
    img = A.render(l, cam, A.luzes(), amb=(92, 108, 160), ss=1.15, ao=5, amostras=2, expo=.74)
    salva('bg', img, 82)


# ====================================================================== blocos
def grad(w, h, a, b, diag=False):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    k = ((x / w + y / h) / 2 if diag else y / h)[..., None]
    return Image.fromarray((np.array(a, np.float32) * (1 - k) + np.array(b, np.float32) * k).astype(np.uint8), 'RGBA')


def pintor(w=56, h=72, z=8):
    """tela ampliada z vezes; cola(forma, cores) pinta um polígono ou retângulo arredondado"""
    img = Image.new('RGBA', (w * z, h * z), (0, 0, 0, 0))

    def cola(forma, a, b=None, diag=False, raio=0, borda=None, larg=1.6):
        m = Image.new('L', img.size, 0)
        d = ImageDraw.Draw(m)
        if raio:
            d.rounded_rectangle([v * z for v in forma], raio * z, fill=255)
        else:
            d.polygon([(px * z, py * z) for px, py in forma], fill=255)
        pts = np.nonzero(np.asarray(m))
        if not len(pts[0]):
            return
        x0, y0, x1, y1 = pts[1].min(), pts[0].min(), pts[1].max() + 1, pts[0].max() + 1
        cam = Image.new('RGBA', img.size, (0, 0, 0, 0))
        cam.paste(grad(x1 - x0, y1 - y0, a, b or a, diag), (x0, y0))
        cam.putalpha(Image.fromarray((np.asarray(cam)[..., 3].astype(np.float32) * np.asarray(m) / 255).astype(np.uint8)))
        img.alpha_composite(cam)
        if borda:
            o = Image.new('RGBA', img.size, (0, 0, 0, 0))
            d = ImageDraw.Draw(o)
            if raio:
                d.rounded_rectangle([v * z for v in forma], raio * z, outline=borda, width=int(larg * z))
            else:
                d.line([(px * z, py * z) for px, py in list(forma) + [forma[0]]], fill=borda, width=int(larg * z), joint='curve')
            img.alpha_composite(o)

    def fim(nome):
        salva(nome, np.asarray(img.resize((w * 2, h * 2), Image.LANCZOS)), 92)
    return cola, fim


def pedra():
    r = np.random.default_rng(9)
    cola, fim = pintor()
    tinta = (22, 40, 68, 255)
    cola((5, 12, 51, 63), (86, 122, 168, 255), (36, 58, 98, 255), raio=11, borda=tinta, larg=2)
    for p, c in (([(7, 44), (19, 36), (26, 51), (17, 61), (9, 58)], (104, 140, 184, 255)), ([(26, 51), (38, 40), (49, 47), (47, 60), (33, 61)], (80, 114, 158, 255)),
                 ([(19, 36), (38, 40), (26, 51)], (62, 92, 136, 255))):
        cola(p, c, tuple(int(v * .7) for v in c[:3]) + (255,))
    neve = [(6, 20), (8, 11), (18, 6), (28, 9), (38, 5), (49, 11), (50, 24), (48, 32), (44, 28), (40, 37), (35, 31), (29, 34), (24, 29), (19, 39), (14, 30), (9, 33), (6, 27)]
    cola(neve, (255, 255, 255, 255), (178, 208, 240, 255), borda=tinta, larg=1.5)
    cola((12, 10, 30, 17), (255, 255, 255, 235), raio=3.5)
    for _ in range(9):
        x, y = r.uniform(10, 45), r.uniform(12, 27)
        cola((x, y, x + 1.6, y + 1.6), (150, 196, 240, 255), raio=.8)
    fim('pedra')


def gelo():
    cola, fim = pintor()
    tinta = (10, 72, 128, 255)
    cola((5, 10, 51, 63), (86, 190, 244, 250), (20, 110, 190, 250), raio=10, borda=tinta, larg=2)          # frente
    cola((7, 11, 49, 47), (226, 250, 255, 252), (108, 206, 248, 245), diag=True, raio=8)                    # tampo
    cola([(11, 43), (45, 15), (45, 43)], (96, 196, 244, 110), (150, 224, 252, 60))                          # face interna
    cola((11, 15, 45, 43), (255, 255, 255, 0), raio=6, borda=(255, 255, 255, 150), larg=1.2)
    cola([(12, 27), (12, 16), (26, 16), (22, 19), (16, 20), (15, 30)], (255, 255, 255, 255))
    cola([(36, 22), (39, 22), (27, 37), (25, 36)], (255, 255, 255, 190))
    cola([(42, 28), (44, 29), (38, 37), (36, 36)], (255, 255, 255, 140))
    for x, w, a in ((11, 4, 130), (19, 2, 90), (38, 6, 70)):
        cola((x, 49, x + w, 60), (220, 246, 255, a), raio=1)
    fim('gelo')


# ====================================================================== frutas
def folha(x, y, z, giro=0):
    return E(x + np.cos(giro) * 5, y, z + np.sin(giro) * 3, 7, 2.4, 3.6, mat((70, 176, 84), (34, 112, 50), 'ruido', 12))


def fruta(k):
    def f():
        if k == 0:
            m = mat((236, 52, 80), (176, 22, 52), 'ruido', 6, spec=.5, brilho=40)
            l = [E(0, 16, 0, 13, 13, 12, m), E(0, 9, 2, 8, 9, 8, m), folha(0, 29, 2, .4), folha(0, 29, 2, 2.8), folha(0, 29, 2, -1.4)]
            l += [E(x, y, z, 1.2, 1.5, 1, liso((255, 224, 130), .4)) for x, y, z in ((-7, 19, 9.6), (5, 22, 10), (0, 15, 12), (-5, 10, 9), (8, 14, 9), (2, 7, 9.6))]
        elif k == 1:
            m = mat((142, 82, 220), (88, 40, 160), 'ruido', 6, spec=.8, brilho=44)
            l = [E(x, y, z, 6.6, 6.6, 6.6, m) for x, y, z in ((-7, 20, 0), (7, 20, 0), (0, 21, 5), (-4, 12, 5), (5, 12, 4), (0, 5, 5), (0, 15, -3))]
            l += [folha(-2, 30, 0, .2), *T((0, 25, 0), (1, 34, 0), 1.4, mat((110, 74, 40)))]
        elif k == 2:
            l = [E(0, 15, 0, 14, 13, 12, mat((150, 102, 56), (104, 66, 32), 'ruido', 26)), E(0, 16, 6, 12, 11.6, 7.4, mat((150, 226, 80), (104, 184, 50), 'ruido', 5)),
                 E(0, 16, 12.4, 4, 3.8, 1.8, liso((244, 255, 226), .3))]
            l += [E(np.cos(a) * 7, 16 + np.sin(a) * 6.6, 12.4, 1.1, 1.5, 1, PRETO) for a in np.linspace(0, 2 * np.pi, 9)[:-1]]
        elif k == 3:
            l = [E(0, 15, 0, 14, 14, 13, mat((255, 156, 34), (224, 112, 8), 'ruido', 20, spec=.4, brilho=30)), C(0, 30, 0, 1.6, 5, mat((120, 80, 40))), folha(2, 31, 1, .1)]
        elif k == 4:
            m = mat((222, 30, 92), (150, 8, 58), 'ruido', 6, spec=.9, brilho=50)
            g = mat((60, 130, 60))
            l = [E(-8, 10, 2, 8.4, 8.4, 8, m), E(9, 8, 5, 8.4, 8.4, 8, m), *T((-8, 16, 2), (3, 31, 0), 1.3, g), *T((9, 14, 4), (3, 31, 0), 1.3, g), folha(3, 31, 0, .5)]
        else:
            m = mat((255, 228, 58), (230, 188, 20), 'ruido', 18, spec=.5, brilho=32)
            l = [E(0, 14, 0, 15, 11, 11, m), E(14, 16, 0, 3.4, 3, 3, m), E(-14, 12, 0, 3.4, 3, 3, m)]
        l += [E(-5, 22, 12, 2.6, 2, 1, BRANCO)]
        sprite('fruta%d' % k, l, 48, 56)
    return f


# ====================================================================== sorvetes (os jogadores) e bichos
def rosto(y, z, olhar, boca=True, bravo=False):
    """olhar: -1 esquerda, 0 frente, 1 direita"""
    l = []
    dx = olhar * 5.5
    for s in (-1, 1):
        x = s * 6 + dx
        l += [E(x, y, z, 4.2, 5, 2.4, BRANCO), E(x + olhar * 1.4, y - .6, z + 2.2, 2.4, 3, 1.4, PRETO), E(x + olhar * 1.4 - .9, y + .8, z + 3.4, .9, .9, .6, BRANCO)]
        if bravo:
            l += T((x - s * 4.5, y + 4.6, z + 3), (x + s * 4.5, y + 8, z + 3), 1.2, PRETO)
    if boca:
        l += [E(dx, y - 7, z + 1.4, 2.8, 2.2, 1.4, mat((110, 24, 50)))]
    return l


def sorvete(i, vista, q):
    """vista: f frente, c costas, e esquerda (a direita é espelhada no jogo); q: quadro do passo"""
    def f():
        cor = [(250, 74, 148), (14, 190, 166)][i]
        bola = mat(cor, tuple(int(v * .82) for v in cor), 'ruido', 6, spec=.4, brilho=30)
        casca = mat((228, 166, 82), (190, 128, 52), 'ruido', 14)
        risco = mat((150, 96, 38))
        pula = 2.5 if q else 0
        l = []
        for s in (-1, 1):
            l.append(E(s * 7, 3 + (3 if q and s > 0 else 0), 4 if (q == 1) == (s > 0) else -1, 5.4, 3.6, 7, mat((96, 58, 40))))
        for j in range(8):      # casquinha: cone de discos
            t = j / 7
            l.append(C(0, 7 + pula + t * 15, 0, 5 + t * 9, 2.4, casca if j % 3 else risco))
        y = 34 + pula
        l += [E(0, y, 0, 16.5, 15, 14.5, bola)]
        l += [E(np.cos(a) * 14, y - 11.5, np.sin(a) * 12, 4.4, 4.6, 4, bola) for a in np.linspace(0, 2 * np.pi, 10)[:-1]]
        for s in (-1, 1):
            l += [E(s * 18, y - 8 + (2 if q and s < 0 else 0), 2, 4.4, 4, 4.4, bola)]
        if i == 0:
            l += [E(0, y + 17, 0, 5.4, 5.4, 5.4, liso((226, 32, 60), .8, 50)), *T((1, y + 21, 0), (5, y + 27, -1), .9, mat((70, 130, 60)))]
        else:
            ouro = mat((255, 214, 90), (200, 150, 30), 'ruido', 6, spec=.9, brilho=50)
            l += [C(0, y + 15, 0, 8, 4, ouro)] + [K(s * 6, y + 16, 0, 2.6, 8, ouro) for s in (-1, 0, 1)]
        if vista == 'f':
            l += rosto(y + 7, 13.4, 0) + [E(s * 10.5, y + 2, 11.5, 2.6, 1.8, 1, mat((236, 92, 130))) for s in (-1, 1)]
        elif vista == 'e':
            l += rosto(y + 7, 13, -1)
        sprite('heroi%d_%s%d' % (i, vista, q), l)
    return f


def bicho(k, q):
    def f():
        dy = 3 if q else 0
        if k == 'p':      # vagante: gota de geleia roxa
            m = mat((168, 108, 255), (120, 62, 210), 'ruido', 6, spec=.6, brilho=36)
            l = [E(0, 17 + dy, 0, 16, 17 - dy, 14, m)] + [E(x, 5, z, 6, 6 + (2 if (j + q) % 2 else 0), 6, m) for j, (x, z) in enumerate(((-11, 4), (0, 8), (11, 4), (0, -8)))]
            l += rosto(22 + dy, 12.6, 0, False) + [E(0, 13 + dy, 13.4, 3.4, 3.4, 1.4, PRETO)]
        elif k == 'c':    # caçador: diabrete vermelho
            m = mat((255, 76, 92), (196, 34, 58), 'ruido', 7, spec=.35)
            l = [E(0, 19 + dy, 0, 15, 15, 13, m), *[K(s * 10, 28 + dy, 0, 5, 12, m) for s in (-1, 1)], *[E(s * 8, 3 + (3 if q and s > 0 else 0), 3, 5, 3.4, 7, mat((110, 16, 34))) for s in (-1, 1)]]
            l += rosto(22 + dy, 11.6, 0, False, True) + [E(0, 14 + dy, 12.2, 6.5, 3.4, 1.6, PRETO)] + [K(s * 3, 14.4 + dy, 13.8, 1.5, 3, BRANCO) for s in (-1, 1)]
        elif k == 'b':    # quebrador: robô picareta laranja
            m = mat((255, 158, 46), (204, 106, 10), 'ruido', 8, spec=.55, brilho=30)
            ferro = mat((110, 104, 124), (64, 58, 78), 'ruido', 9, spec=.7, brilho=40)
            l = [B(0, 19 + dy, 0, 30, 26, 22, m), B(0, 35 + dy, 0, 14, 6, 12, ferro), E(0, 40 + dy, 0, 3.4, 3.4, 3.4, Mat((255, 230, 120), emis=1.0)),
                 *[B(s * 19, 17 + dy - (4 if q and s > 0 else 0), 2, 8, 14, 10, ferro) for s in (-1, 1)], *[B(s * 8, 3, 3, 9, 6, 12, ferro) for s in (-1, 1)],
                 B(0, 11 + dy, 11.4, 16, 3, 1.4, PRETO)]
            l += rosto(23 + dy, 11.4, 0, False, True)
        else:             # fantasma de geada
            m = Mat((228, 242, 255), spec=.9, brilho=50, emis=.0)
            l = [E(0, 27 + dy, 0, 15, 15, 13, m), C(0, 17 + dy, 0, 14.6, 20, m)] + [E(x, 7 + dy + (3 if (j + q) % 2 else 0), 3, 5, 7, 6, m) for j, x in enumerate((-10, 0, 10))]
            l += [E(s * 6, 28 + dy, 12.4, 3.6, 5, 2, mat((34, 52, 96))) for s in (-1, 1)] + [E(0, 18 + dy, 14, 3, 4, 1.4, mat((34, 52, 96)))]
        sprite('bicho_%s%d' % (k, q), l)
    return f


PECAS = {'bg': bg, 'pedra': pedra, 'gelo': gelo}
PECAS.update({'fruta%d' % k: fruta(k) for k in range(6)})
PECAS.update({'heroi%d_%s%d' % (i, v, q): sorvete(i, v, q) for i in (0, 1) for v in 'fce' for q in (0, 1)})
PECAS.update({'bicho_%s%d' % (k, q): bicho(k, q) for k in 'pcbg' for q in (0, 1)})


def faz(n):
    PECAS[n]()
    return n


if __name__ == '__main__':
    os.makedirs(SAIDA, exist_ok=True)
    nomes = sys.argv[1:] or list(PECAS)
    with Pool(min(10, len(nomes))) as p:
        for n in p.imap_unordered(faz, nomes):
            print('ok', n, flush=True)
