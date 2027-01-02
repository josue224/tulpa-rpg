"""Cartas e mesa -> assets/mesas/*.webp (pintura própria)   python tools/mesas/mesa.py
Materiais que repetem (madeira, feltros, tatame) e cenas: mesa do UNO (800x450), mesa da
Frota, palco do Torneio, sala da Roleta e parede do Dojo."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
sys.path.insert(0, os.path.join(AQUI, '..', 'arenas'))
import pintura as P  # noqa
from pintura import Tela, RNG as U  # noqa
from arte import perio, base, volta, rgba  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'mesas')
hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))
O = dict(borda=1.4, cborda='#0c0806')


def var(c, k=None):
    return hexa(P.cor(c) * (k or U.uniform(.84, 1.16)))


def salva(im, nome, q=78):
    os.makedirs(PASTA, exist_ok=True)
    im.save(os.path.join(PASTA, nome + '.webp'), 'WEBP', quality=q, method=5)


def estica(a, w, h):
    return np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255


def madeira(n=512, claro='#6a4026', escuro='#27140a'):
    """tábuas horizontais com veios; repete nos dois sentidos"""
    rgb = np.zeros((n, n, 3), np.float32)
    nt, alt = 8, n // 8
    torto = perio(n, 128)
    fino = perio(n, 8)
    for t in range(nt):
        y0 = t * alt
        tom = U.uniform(.8, 1.2)
        veio = estica(U.random((alt * 2, 12)).astype(np.float32), n + n // 6, alt)[:, :n]
        y = np.arange(alt)[:, None] / alt
        faixas = np.sin((y * 9 + torto[y0:y0 + alt] * 5 + veio * 3.2) * np.pi)
        k = np.clip(.5 + faixas * .34 + (fino[y0:y0 + alt] - .5) * .5, 0, 1)[..., None]
        cor = (P.cor(escuro) + (P.cor(claro) - P.cor(escuro)) * k) * tom
        borda = np.clip(np.minimum(y * alt / 5, (1 - y) * alt / 3), 0, 1)[..., None]
        cor *= .42 + .58 * borda
        cor[1:3] *= 1.25
        corte = int(U.uniform(0, n))
        cor[:, corte:corte + 3] *= .4
        rgb[y0:y0 + alt] = cor
    return Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8))


def feltro(c):
    n = 256
    rgb = P.cor(c) + np.zeros((n, n, 3), np.float32)
    rgb *= 1 + (perio(n, 64) - .5)[..., None] * .22 + (perio(n, 3) - .5)[..., None] * .5
    im = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8))
    for _ in range(900):
        x, y, a = U.uniform(0, n), U.uniform(0, n), U.uniform(0, 7)
        cor = rgba(hexa(np.clip(P.cor(c) * U.choice([.55, 1.7]), 0, 1)), 80)
        volta(im, lambda d, dx, dy: d.line([(x + dx, y + dy), (x + np.cos(a) * 4 + dx, y + np.sin(a) * 4 + dy)], fill=cor))
    return im


def tatame():
    n = 256
    im = base(n, '#7c7a44', (('#a09a5a', 90, .52, .6), ('#585a30', 60, .54, .6)), .2)
    for y in range(0, n, 4):
        cor = rgba('#3c3c1c' if y % 8 else '#b8b074', 70)
        volta(im, lambda d, dx, dy: d.line([(dx, y + dy), (n + dx, y + dy)], fill=cor))
    for x in range(0, n, 128):
        volta(im, lambda d, dx, dy: d.rectangle([x + dx, dy, x + 7 + dx, n + dy], fill=(34, 24, 20, 235)))
        for y in range(6, n, 14):
            volta(im, lambda d, dx, dy: d.line([(x + 2 + dx, y + dy), (x + 5 + dx, y + 6 + dy)], fill=(200, 160, 90, 200), width=1))
    return im


def vinheta(im, forca=.55, cx=.5, cy=.45):
    w, h = im.size
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.clip(np.hypot((xx / w - cx) * 1.5, (yy / h - cy) * 1.5) - .25, 0, 1)
    a = np.asarray(im.convert('RGB'), np.float32) * (1 - d[..., None] * forca)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def luz(im, x, y, r, c, a):
    m = Image.new('L', im.size, 0)
    ImageDraw.Draw(m).ellipse([x - r, y - r, x + r, y + r], fill=int(255 * a))
    m = m.filter(ImageFilter.GaussianBlur(r * .5))
    return Image.composite(Image.new('RGB', im.size, tuple(int(v * 255) for v in P.cor(c))), im, m)


def ladrilhado(w, h, tile):
    im = Image.new('RGB', (w, h))
    for y in range(0, h, tile.height):
        for x in range(0, w, tile.width):
            im.paste(tile, (x, y))
    return im


def uno():
    W, H, cx, cy = 800, 450, 400, 214
    fundo = vinheta(ladrilhado(W, H, madeira(512, '#4a2c1a', '#160a05')), .6)

    def oval(rx, ry):
        m = Image.new('L', (W * 2, H * 2), 0)
        ImageDraw.Draw(m).ellipse([(cx - rx) * 2, (cy - ry) * 2, (cx + rx) * 2, (cy + ry) * 2], fill=255)
        return m.resize((W, H), Image.LANCZOS)
    sombra = oval(434, 258).filter(ImageFilter.GaussianBlur(9))
    fundo.paste(Image.new('RGB', (W, H), (0, 0, 0)), (0, 0), sombra.point(lambda v: int(v * .6)))

    def anel(rx, ry, tile, k=1.0, relevo=0):
        m = oval(rx, ry)
        tex = ladrilhado(W, H, tile)
        a = np.asarray(tex, np.float32) * k
        if relevo:
            b = np.asarray(m.filter(ImageFilter.GaussianBlur(relevo)), np.float32) / 255
            gy, gx = np.gradient(b)
            a *= np.clip(1 + (gx + gy) * relevo * 2.4, .4, 1.8)[..., None]
        fundo.paste(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), (0, 0), m)
    anel(424, 246, madeira(256, '#a06a3a', '#3a1e0c'), 1.05, 7)
    anel(410, 233, feltro('#c8a050'), 1.0, 3)
    anel(405, 228, feltro('#2a140a'), 1.0, 2)
    anel(400, 223, feltro('#16624a'), 1.0, 5)
    a = np.asarray(fundo, np.float32)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dentro = np.asarray(oval(398, 221), np.float32)[..., None] / 255
    d = np.clip(np.hypot((xx - cx) / 400, (yy - 182) / 223), 0, 1)[..., None]
    a = a * (1 - dentro * (d ** 2.2) * .62) + dentro * np.clip(1 - d * 1.7, 0, 1) * np.array([30, 80, 55], np.float32)
    fundo = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    T = Tela(W, H, 2)
    T.a[:] = 1
    T.rgb = np.asarray(fundo.resize((T.W, T.H), Image.LANCZOS), np.float32) / 255
    T.forma(T.mascara(lambda d_, p: (p.oval(cx, cy, 385, 209), p.oval(cx, cy, 382.6, 206.6, v=0))), '#e8c070', relevo=0, grao=0, alfa=.5)
    for px, py, i, j in ((22, 22, 1, 1), (W - 22, 22, -1, 1), (22, H - 22, 1, -1), (W - 22, H - 22, -1, -1)):
        T.forma(lambda d_, p: p.linha([(px, py + j * 30), (px, py), (px + i * 30, py)], 4), '#f0c860', '#7a5410', relevo=2.4, **O)
        T.forma(lambda d_, p: p.oval(px + i * 8, py + j * 8, 4.6), '#fff0b0', '#a87818', relevo=2.4, **O)
    T.forma(lambda d_, p: p.ret(6, 346, W - 12, 100, 16), '#3a2214', '#140a06', relevo=5, grao=.35, cel=5, alfa=.72)
    for x in range(18, W - 14, 13):
        for y in (352, 439):
            T.forma(lambda d_, p: p.ret(x, y, 7, 1.6, 1), '#c8a058', relevo=0, alfa=.6)
    T.salva(PASTA, 'uno', 82)


def frota():
    n = 900
    im = ladrilhado(n, n, madeira(512, '#3e4c58', '#101a22'))
    im = luz(im, 450, 360, 420, '#2a7090', .32)
    d = ImageDraw.Draw(im, 'RGBA')
    for x in range(0, n, 90):
        d.line([(x, 0), (x, n)], fill=(160, 220, 240, 16))
        d.line([(0, x), (n, x)], fill=(160, 220, 240, 16))
    for x, y, r in ((110, 780, 74), (800, 130, 56)):
        for k in (1, .82, .3):
            d.ellipse([x - r * k, y - r * k, x + r * k, y + r * k], outline=(230, 200, 130, 60), width=2)
        for i in range(8):
            a = i * np.pi / 4
            q = r * (1.1 if i % 2 == 0 else .66)
            d.polygon([(x + np.cos(a) * q, y + np.sin(a) * q), (x + np.cos(a + .4) * r * .2, y + np.sin(a + .4) * r * .2), (x, y)], fill=(230, 200, 130, 70))
    salva(vinheta(im, .55), 'frota', 72)


def palco():
    W, H = 900, 900
    T = Tela(W, H, 1)
    T.ceu(('#120c26', '#3a2a6a', '#221844'))
    T.nuvens('#8a60d0', 40, 620, .48, .35, 260)
    for s, x0 in ((1, 0), (-1, W)):
        for i in range(5):
            x = x0 + s * (i * 44 - 20)
            T.forma(lambda d, p: p.poli([(x, -10), (x + s * 74, -10), (x + s * (56 - i * 5), 420), (x + s * (88 - i * 9), 760), (x, 760)]), var('#7a2458', 1 - i * .09), '#1c0616', relevo=18, grao=.2, cel=8)
    for x in (230, 450, 670):
        T.forma(lambda d, p: p.poli([(x - 16, -5), (x + 16, -5), (x + 150, 720), (x - 150, 720)]), '#fff0c0', relevo=0, grao=0, alfa=.07)
        T.brilho(x, 14, 46, '#ffe8a0', .9)
    T.forma(lambda d, p: p.ret(-10, -10, W + 20, 60), '#5a1a42', '#24081a', relevo=8)
    for i in range(16):
        T.forma(lambda d, p: p.oval(i * 60 + 30, 48, 31, 26), var('#6a1e4c', 1), '#1c0616', relevo=14)
        T.forma(lambda d, p: p.oval(i * 60 + 30, 76, 5), '#ffe8a0', '#a87818', relevo=2)
    T.forma(lambda d, p: p.ret(-10, 720, W + 20, 200), '#6a4430', '#1c100c', relevo=0, grao=.35, cel=8)
    for j, (y, h) in enumerate(((722, 22), (746, 30), (778, 40), (820, 56), (878, 30))):
        x = -j * 37
        while x < W:
            lw = U.uniform(120, 240)
            T.forma(lambda d, p: p.ret(x + 1.5, y + 1.5, lw - 3, h - 2, 3), var('#6a4430'), var('#2c1a10'), relevo=3, grao=.35, cel=5)
            x += lw
    T.neblina('#000000', 720, 0, .55)
    for x in range(40, W, 68):
        T.brilho(x, 716, 26, '#ffc860', .85)
        T.forma(lambda d, p: p.oval(x, 720, 9, 6), '#fff4c8', '#d89020', relevo=3, **O)
    T.salva(PASTA, 'palco', 76)


def sala():
    """parede da sala da Roleta: papel listrado gasto, quadros, lâmpada e lambri"""
    W, H = 900, 260
    T = Tela(W, H, 2)
    T.ceu(('#1c1218', '#3a262c', '#2c1c22'))
    for i in range(0, W, 46):
        T.forma(lambda d, p: p.ret(i, -10, 22, H + 20), '#4a2c32', '#2e1c22', relevo=1.6, grao=.3, cel=40, alfa=.75)
        for y in range(18, 190, 58):
            T.forma(lambda d, p: p.poli([(i + 34, y), (i + 40, y + 10), (i + 34, y + 20), (i + 28, y + 10)]), '#6a4434', relevo=0, alfa=.36)
    for _ in range(22):
        x, y, r = U.uniform(0, W), U.uniform(0, 180), U.uniform(14, 60)
        T.forma(lambda d, p: p.oval(x, y, r, r * U.uniform(.4, .9)), '#0c0608', relevo=0, grao=.5, cel=20, alfa=U.uniform(.1, .26))
    for x in (250, 670):
        T.forma(lambda d, p: p.ret(x - 46, 44, 92, 112, 4), '#8a6a34', '#34220a', relevo=7, **O)
        T.forma(lambda d, p: p.ret(x - 35, 55, 70, 90, 2), '#2a1c20', '#100a0c', relevo=3, grao=.4, cel=30)
        T.forma(lambda d, p: p.oval(x, 88, 15, 18), '#6a4c44', '#2a1c1c', relevo=7)
        T.forma(lambda d, p: p.poli([(x - 28, 144), (x - 16, 110), (x + 16, 110), (x + 28, 144)]), '#4a3438', '#1c1214', relevo=7)
    T.forma(lambda d, p: p.ret(-10, 188, W + 20, 90), '#3c2016', '#180c06', relevo=0, grao=.3, cel=8)
    for i in range(0, W, 90):
        T.forma(lambda d, p: p.ret(i + 8, 206, 74, 66, 3), var('#3c2016'), '#1c0e06', relevo=7, grao=.35, cel=5)
    T.forma(lambda d, p: p.ret(-10, 182, W + 20, 14), '#8a5a34', '#3a200c', relevo=5, grao=.3, **O)
    T.forma(lambda d, p: p.ret(448, -10, 4, 40), '#0c0808', relevo=0)
    T.brilho(450, 56, 220, '#ffbe78', .6)
    T.forma(lambda d, p: p.poli([(416, 46), (436, 22), (464, 22), (484, 46)]), '#5a6a62', '#141c18', relevo=7, **O)
    T.forma(lambda d, p: p.oval(450, 49, 11, 8), '#fffbe0', '#ffc860', relevo=5)
    T.brilho(450, 52, 50, '#fff0c0', .9)
    xx = np.linspace(-1, 1, T.W)[None, :, None]
    T.rgb *= np.clip(1.08 - np.abs(xx) * .45, .4, 1)
    T.salva(PASTA, 'sala', 76)


def dojo():
    """janela redonda para a montanha, biombo de papel e lanternas"""
    W, H = 584, 300
    T = Tela(W, H, 2)
    n = base(T.W, '#e0cfa8', (('#b89c68', 220, .52, .6), ('#f4ead0', 140, .55, .5)), .16)
    T.rgb = np.asarray(n.crop((0, 0, T.W, T.H)), np.float32) / 255
    cx, cy, r = 292, 150, 128
    fora = T.mascara(lambda d, p: p.oval(cx, cy, r))
    T.poe(fora, P.cor('#f0c890'), 1)
    T.forma(lambda d, p: p.oval(cx + 44, 98, 30), '#e0583c', '#b83424', relevo=2, grao=.25, cel=12)
    for base_, pico, c in ((220, 110, '#8a8290'), (262, 120, '#54505e'), (300, 90, '#2c2a36')):
        pts = []
        x = cx - r - 10
        while x < cx + r + 40:
            pts.append((x, base_ - U.uniform(0, 26)))
            pts.append((x + 44, base_ - U.uniform(pico * .45, pico)))
            x += U.uniform(84, 112)
        m = T.mascara(lambda d, p: p.poli(pts + [(cx + r + 40, H), (cx - r - 10, H)])) * fora
        T.forma(m, c, c, relevo=4, grao=.5, cel=14)
    T.forma(T.mascara(lambda d, p: (p.oval(cx, cy, r + 10), p.oval(cx, cy, r, v=0))), '#7a4a2c', '#2c160a', relevo=5, grao=.35, cel=4, **O)
    galho = [(cx - r, 60), (cx - 76, 82), (cx - 34, 76), (cx + 6, 104)]
    T.forma(lambda d, p: p.linha(galho, 7), '#2c1c14', relevo=2, grao=.4)
    for _ in range(60):
        k = U.integers(1, 4)
        x, y = galho[k][0] + U.uniform(-30, 22), galho[k][1] + U.uniform(-24, 28)
        T.forma(lambda d, p: p.oval(x, y, U.uniform(3, 5.6)), var('#e07890'), '#a83c58', relevo=2, alfa=.94)
    for x0 in (8, 456):
        for i in range(3):
            for j in range(6):
                T.forma(lambda d, p: p.ret(x0 + i * 40 + 3, 18 + j * 45, 34, 39, 1), '#f4ead0', '#dcc896', relevo=1.4, grao=.2, cel=10, borda=1.6, cborda='#6a4028')
    for y in (4, H - 10):
        T.forma(lambda d, p: p.ret(-5, y - 4, W + 10, 14), '#6a4028', '#24120a', relevo=4, grao=.35, cel=4, **O)
    for x in (144, 440):
        T.brilho(x, 74, 50, '#ffb060', .7)
        T.forma(lambda d, p: p.ret(x - 1, 8, 2, 44), '#24120a', relevo=0)
        T.forma(lambda d, p: p.oval(x, 74, 17, 22), '#ff7048', '#8a1c14', relevo=10, grao=.15, **O)
        for y in (54, 94):
            T.forma(lambda d, p: p.ret(x - 10, y - 3, 20, 6, 2), '#2c1a10', relevo=2)
    T.rgb *= .62
    T.brilho(144, 74, 90, '#ff9048', .25)
    T.brilho(440, 74, 90, '#ff9048', .25)
    T.salva(PASTA, 'dojo', 80)


if __name__ == '__main__':
    def semente(n):
        U.bit_generator.state = np.random.default_rng(n).bit_generator.state
    semente(600)
    salva(madeira(), 'madeira', 76)
    salva(madeira(512, '#3c3028', '#120c0a'), 'madeira_e', 76)
    for nome, c in (('feltro_roxo', '#46205a'), ('feltro_verde', '#14503c'), ('feltro_vinho', '#4a1c2a'), ('feltro_azul', '#1c3458')):
        salva(feltro(c), nome, 72)
    salva(tatame(), 'tatame', 76)
    for n, f in enumerate((uno, frota, palco, sala, dojo)):
        semente(610 + n)
        f()
        print(f.__name__)
