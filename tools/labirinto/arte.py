"""Labirinto do Véu -> assets/labirinto: os quatro labirintos, os Espectros, o Selo e as Relíquias.

    OMP_NUM_THREADS=1 python tools/labirinto/arte.py            tudo
    OMP_NUM_THREADS=1 python tools/labirinto/arte.py maze_0     só um
Mesma projeção da Vila: (x, altura, z) cai em (x, z - altura). Tudo em dobro da tela do jogo (casa de 48).
"""
import os, re, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(RAIZ, 'tools', 'vila'))
import arte as A
from arte import B, E, C, K, T, mat, liso, Mat

SAIDA = os.path.join(RAIZ, 'assets', 'labirinto')
COLS, ROWS, S = 19, 21, 48


def salva(nome, img, q=86):
    Image.fromarray(img, 'RGBA' if img.shape[2] == 4 else 'RGB').save(os.path.join(SAIDA, nome + '.webp'), quality=q, method=6)


def mapas():
    js = open(os.path.join(RAIZ, 'js', '60t-arcade-lote10.js'), encoding='utf-8').read()
    lista = lambda s: re.findall(r"'([^']*)'", s)
    mid = lista(re.search(r"const MID=\[(.*?)\];", js).group(1))
    out = []
    for top, bot in re.findall(r"top:\[(.*?)\],\s*bot:\[(.*?)\]", js, re.S):
        g = ['#' * 10, *lista(top), *mid, *lista(bot), '#' * 10]
        g = [h + h[:9][::-1] for h in g]
        assert len(g) == ROWS and all(len(h) == COLS for h in g), [len(h) for h in g]
        out.append(g)
    assert len(out) == 4
    return out


TEMAS = [  # parede, luz do contorno, chão, enfeite
    ((62, 48, 116), (134, 92, 255), (18, 12, 34), 'vela'),
    ((26, 82, 68), (36, 232, 150), (6, 24, 26), 'cranio'),
    ((30, 66, 118), (44, 164, 255), (8, 18, 34), 'livros'),
    ((96, 42, 52), (255, 112, 52), (28, 11, 15), 'coroa'),
]


def escuro(c, f):
    return tuple(int(v * f) for v in c)


def enfeite(k, x, z, h, r):
    osso = mat((226, 214, 190), (180, 166, 140), 'ruido', 6)
    ouro = mat((236, 190, 70), (170, 124, 24), 'ruido', 5, spec=.8, brilho=40)
    fogo = Mat((255, 206, 110), emis=1.0)
    if k == 'vela':
        return [C(x + d, h, z + e, 3.4, a, osso) for d, e, a in ((-6, 2, 12), (5, -2, 17))] + [E(x + d, h + a + 3, z + e, 2.4, 4, 2.4, fogo) for d, e, a in ((-6, 2, 12), (5, -2, 17))]
    if k == 'cranio':
        return [E(x, h + 7, z, 8, 7.5, 7, osso), B(x, h + 2, z + 3, 9, 4, 7, osso), *[E(x + s * 3.2, h + 7, z + 6.4, 2.2, 2.4, 1.4, mat((30, 20, 30))) for s in (-1, 1)]]
    if k == 'livros':
        cores = [(176, 62, 70), (70, 120, 70), (190, 148, 60), (90, 72, 150)]
        l, y = [], h
        for i in range(3):
            a = 5
            l.append(B(x + r.uniform(-3, 3), y + a / 2, z + r.uniform(-2, 2), r.uniform(18, 24), a, r.uniform(12, 16), mat(cores[r.integers(4)])))
            y += a
        return l
    return [C(x, h, z, 8, 5, ouro), *[K(x + s * 6, h + 5, z, 2.8, 9, ouro) for s in (-1, 0, 1)], E(x, h + 5, z + 8, 2, 2, 2, Mat((230, 60, 90), emis=.5))]


def contraste(img, luz):
    """escurece paredes e chão e acende o contorno: o caminho se lê de relance"""
    x = img[..., :3].astype(np.float32) / 255
    k = np.clip((x.mean(-1, keepdims=True) - .46) / .16, 0, 1)
    return (((x ** 1.55) * (1 - k) + np.clip(x * .55 + np.array(luz, np.float32) / 255 * .62, 0, 1) * k) * 255).astype(np.uint8)


def maze(i):
    def f():
        g = mapas()[i]
        parede, luz, chao, ef = TEMAS[i]
        r = np.random.default_rng(31 + i)
        w, h = COLS * S, ROWS * S
        piso = [mat(chao, escuro(chao, .7), 'ruido', 6), mat(escuro(chao, 1.25), chao, 'ruido', 6)]
        topo = [mat(escuro(parede, k), escuro(parede, k * .66), 'ruido', 10, rug=.25) for k in (1.0, .9, 1.08)]
        neon = Mat(luz, emis=.95)
        l = [B(w / 2, -8, h / 2, w + 60, 10, h + 60, mat(escuro(chao, .8)))]
        parede_em = lambda c, y: 0 <= c < COLS and 0 <= y < ROWS and g[y][c] == '#'
        H = 12
        for y in range(ROWS):
            for c in range(COLS):
                cx, cz = c * S + S / 2, y * S + S / 2
                if not parede_em(c, y):
                    l.append(B(cx, -2, cz, S - 2, 3, S - 2, piso[(c + y) % 2], r=None))
                    continue
                l.append(B(cx, H / 2, cz + 3, S, H, S - 2, topo[r.integers(3)], r=None))
                livre = lambda dc, dy: 0 <= c + dc < COLS and 0 <= y + dy < ROWS and g[y + dy][c + dc] != '#'
                x0, x1, z0, z1 = c * S, c * S + S, y * S + 4, y * S + S + 2
                if livre(0, -1): l += T((x0 + 2, H, z0), (x1 - 2, H, z0), 2.2, neon)
                if livre(0, 1): l += T((x0 + 2, H, z1 - 3), (x1 - 2, H, z1 - 3), 2.2, neon)
                if livre(-1, 0): l += T((x0 + 3, H, z0), (x0 + 3, H, z1 - 2), 2.2, neon)
                if livre(1, 0): l += T((x1 - 3, H, z0), (x1 - 3, H, z1 - 2), 2.2, neon)
                # enfeite só no miolo das paredes grossas, longe dos corredores
                if all(parede_em(c + a, y + b) or not (0 <= c + a < COLS and 0 <= y + b < ROWS) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))) and r.random() < .22 and 0 < c < COLS - 1 and 0 < y < ROWS - 1:
                    l += enfeite(ef, cx, cz, H, r)
                elif r.random() < .12:
                    l.append(E(cx + r.uniform(-12, 12), H, cz + r.uniform(-10, 10), r.uniform(5, 10), 2, r.uniform(4, 8), topo[1]))
        # portão da cripta
        l += T((9 * S, 10, 8 * S + S / 2), (10 * S, 10, 8 * S + S / 2), 4.5, Mat((255, 150, 225), emis=.9))
        cam = A.Obliqua(0, 0, w, h)
        img = A.render(l, cam, A.luzes(), amb=(70, 66, 108), ss=1.1, ao=7, amostras=2, expo=.66)
        salva('maze_%d' % i, contraste(img, luz), 80)
    return f


CORPOS = {'brasa': (255, 83, 72), 'agouro': (255, 134, 220), 'delirio': (255, 177, 61), 'vigia': (94, 224, 122), 'medo': (47, 85, 232), 'pisca': (236, 232, 255)}


def curva(p0, pontos):
    """caminho como o do canvas: ('L', p), ('Q', c, p) ou ('C', c1, c2, p)"""
    out, a = [p0], np.array(p0, float)
    for tipo, *pts in pontos:
        pts = [np.array(v, float) for v in pts]
        if tipo == 'L':
            out.append(tuple(pts[0]))
        else:
            for t in np.linspace(0, 1, 16)[1:]:
                u = 1 - t
                v = u * u * a + 2 * u * t * pts[0] + t * t * pts[1] if tipo == 'Q' else u ** 3 * a + 3 * u * u * t * pts[0] + 3 * u * t * t * pts[1] + t ** 3 * pts[2]
                out.append(tuple(v))
        a = pts[-1]
    return out


def fantasma(k, q):
    """pintado em 2D: silhueta nítida, volume por sombra e luz, cada um com a própria coroa"""
    def f():
        from PIL import ImageDraw, ImageFilter
        z, w, h = 16, 32, 39
        cor = np.array(CORPOS[k], float)
        tom = lambda f_: tuple(int(v) for v in (cor + (255 - cor) * f_ if f_ > 0 else cor * (1 + f_)))
        topo = {'brasa': [('Q', (3, 9), (7, 4)), ('Q', (9, 9), (12, 8)), ('Q', (14, 4), (16, 2)), ('Q', (19, 8), (21, 8)), ('Q', (24, 6), (25, 4)), ('Q', (29, 10), (29, 18))],
                'agouro': [('Q', (4, 10), (14, 7)), ('L', (25, 1)), ('L', (22, 8)), ('Q', (29, 11), (29, 18))],
                'delirio': [('C', (1, 3), (20, -1), (22, 6)), ('C', (30, 6), (30, 12), (29, 18))],
                'vigia': [('L', (3, 11)), ('Q', (16, 0), (29, 11)), ('L', (29, 18))]}.get(k, [('C', (3, 0), (29, 0), (29, 18))])
        cam = [('L', (3, 18)), *topo, ('L', (29, 32))]
        for n in range(4):
            a = 29 - n * 6.5
            cam.append(('Q', (a - 3.25, 27 if (n + q) % 2 else 38), (a - 6.5, 32)))
        pts = [(x * z, (y + 1) * z) for x, y in curva((3, 32), cam)]
        m = Image.new('L', (w * z, h * z), 0)
        ImageDraw.Draw(m).polygon(pts, fill=255)
        mk = np.asarray(m).astype(float) / 255
        yy, xx = np.mgrid[0:h * z, 0:w * z] / z
        v = np.clip((yy - 4) / 30, 0, 1)[..., None]
        rgb = np.array(tom(.3), float) * (1 - v) + np.array(tom(-.3), float) * v
        luz = np.clip(1 - np.hypot((xx - 11) / 11, (yy - 10) / 12), 0, 1)[..., None] ** 1.4
        rgb = rgb + (255 - rgb) * luz * .6
        # borda: sombra à direita e embaixo, fio de luz à esquerda
        mole = np.asarray(m.filter(ImageFilter.GaussianBlur(2.2 * z))).astype(float) / 255
        borda = np.clip((mk - mole) * 2.2, 0, 1)[..., None]
        lado = np.clip((xx - 13) / 14, 0, 1)[..., None]
        rgb = rgb * (1 - borda * lado * .5)
        rgb = rgb + (255 - rgb) * borda * (1 - lado) * .35
        img = Image.fromarray(np.dstack([rgb, mk * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
        d = ImageDraw.Draw(img)
        d.line(pts + [pts[0]], fill=(18, 6, 28, 255), width=int(1.5 * z), joint='curve')
        d.ellipse([5.5 * z, 9.5 * z, 26.5 * z, 24.5 * z], fill=(22, 6, 34, 215))
        d.arc([5.5 * z, 9.5 * z, 26.5 * z, 24.5 * z], 200, 340, fill=tom(-.5) + (255,), width=int(1.2 * z))
        if k == 'brasa':
            d.polygon([(16 * z, 3 * z), (18 * z, 8 * z), (16 * z, 10 * z), (14 * z, 8 * z)], fill=(255, 226, 120, 255))
        elif k == 'agouro':
            d.ellipse([23 * z, 1.5 * z, 27.5 * z, 6 * z], fill=(255, 232, 250, 255), outline=(18, 6, 28, 255), width=z)
        elif k == 'vigia':
            d.polygon([(5 * z, 9 * z), (16 * z, 5 * z), (27 * z, 9 * z), (27 * z, 11 * z), (16 * z, 8 * z), (5 * z, 11 * z)], fill=tom(-.5) + (255,))
            d.ellipse([14 * z, 2 * z, 18 * z, 6 * z], fill=(214, 255, 224, 255), outline=(18, 6, 28, 255), width=z // 2)
        salva('esp_%s%d' % (k, q), np.asarray(img.resize((w * 4, h * 4), Image.LANCZOS)), 92)
    return f


def peca(nome, l, expo=.86, w=48, h=52):
    cam = A.Obliqua(-w / 2, -(h - 10), w, h)
    img = A.render(l, cam, A.luzes(), amb=(100, 96, 130), ss=1.8, ao=5, amostras=3, alfa=True, expo=expo)
    salva(nome, A.contorno(img), 90)


OURO = mat((255, 206, 78), (196, 142, 26), 'ruido', 4, spec=1.0, brilho=50)


def selo():
    l = [E(0, 20, 0, 12, 12, 10, Mat((255, 224, 120), spec=1.0, brilho=50))]
    l += [K(np.cos(a) * 14, 17 + np.sin(a) * 14, 0, 3, 7, OURO) for a in (np.pi / 2,)]
    l += [E(np.cos(a) * 16, 20 + np.sin(a) * 16, 0, 3.2, 3.2, 3.2, OURO) for a in np.linspace(0, 2 * np.pi, 9)[:-1]]
    l += [*T((-6, 20, 10.5), (6, 20, 10.5), 1.6, Mat((120, 70, 10))), *T((0, 14, 10.5), (0, 26, 10.5), 1.6, Mat((120, 70, 10)))]
    peca('selo', l)


def lanterna():
    ferro = mat((92, 72, 110), (60, 44, 76), 'ruido', 6, spec=.6, brilho=30)
    l = [B(0, 4, 0, 22, 6, 16, ferro), E(0, 19, 0, 9, 12, 8, Mat((255, 214, 100), emis=.95)), B(0, 34, 0, 22, 5, 16, ferro)]
    l += sum((T((s * 10, 6, 6), (s * 10, 32, 6), 1.8, ferro) for s in (-1, 1)), []) + [*T((-6, 37, 0), (0, 43, 0), 1.6, OURO), *T((0, 43, 0), (6, 37, 0), 1.6, OURO)]
    peca('reliq_0', l)


def ampulheta():
    vidro = Mat((170, 232, 255), spec=1.4, brilho=80)
    l = [B(0, 4, 0, 24, 6, 16, OURO), B(0, 36, 0, 24, 6, 16, OURO), E(0, 13, 0, 9, 8, 7, vidro), E(0, 27, 0, 9, 8, 7, vidro), E(0, 20, 0, 3, 4, 3, vidro),
         E(0, 11, 5, 6, 4, 3, Mat((255, 206, 90), emis=.6))]
    l += sum((T((s * 10, 6, 5), (s * 10, 34, 5), 1.8, OURO) for s in (-1, 1)), [])
    peca('reliq_1', l)


def chave():
    prata = mat((214, 222, 238), (156, 166, 190), 'ruido', 4, spec=1.2, brilho=60)
    l = [E(np.cos(a) * 8 - 8, 26 + np.sin(a) * 8, 0, 3.4, 3.4, 3.4, prata) for a in np.linspace(0, 2 * np.pi, 15)[:-1]]
    l += [*T((0, 24, 0), (17, 10, 0), 3.2, prata), *T((11, 15, 0), (16, 21, 0), 2.6, prata), *T((16, 11, 0), (21, 17, 0), 2.6, prata)]
    peca('reliq_2', l)


def caldeirao():
    ferro = mat((74, 66, 92), (42, 36, 58), 'ruido', 6, spec=.8, brilho=40)
    sopa = Mat((120, 255, 150), emis=.85)
    l = [E(0, 16, 0, 17, 15, 14, ferro), C(0, 27, 0, 14, 4, ferro), E(0, 31.5, 0, 12.5, 2.4, 10, sopa)]
    l += [E(x, y, 2, a, a, a, sopa) for x, y, a in ((-4, 36, 4), (5, 39, 2.8), (1, 44, 2))]
    l += [E(s * 11, 2, 4, 4, 4, 4, ferro) for s in (-1, 1)]
    peca('reliq_3', l)


def coroa():
    rosa = Mat((255, 150, 220), spec=1.2, brilho=60)
    l = [C(0, 6, 0, 16, 12, OURO), *[K(s * 11, 18, 2, 5, 15, OURO) for s in (-1, 0, 1)], *[E(s * 11, 33, 2, 3, 3, 3, rosa) for s in (-1, 0, 1)],
         E(0, 12, 15.5, 4, 4, 2, rosa), *[E(s * 10, 12, 12.5, 2.6, 2.6, 2, Mat((120, 220, 255), spec=1.2)) for s in (-1, 1)]]
    peca('reliq_4', l)


PECAS = {'maze_%d' % i: maze(i) for i in range(4)}
PECAS.update({'esp_%s%d' % (k, q): fantasma(k, q) for k in CORPOS for q in (0, 1)})
PECAS.update({'selo': selo, 'reliq_0': lanterna, 'reliq_1': ampulheta, 'reliq_2': chave, 'reliq_3': caldeirao, 'reliq_4': coroa})


def faz(n):
    PECAS[n]()
    return n


if __name__ == '__main__':
    os.makedirs(SAIDA, exist_ok=True)
    nomes = sys.argv[1:] or list(PECAS)
    with Pool(min(10, len(nomes))) as p:
        for n in p.imap_unordered(faz, nomes):
            print('ok', n, flush=True)
