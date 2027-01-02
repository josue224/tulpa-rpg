"""Arenas -> assets/arenas/*.webp (pintura própria)   python tools/arenas/arte.py
Chãos que repetem nos dois sentidos (Serpente, Essência.io, Tank e os 5 biomas da Arena),
paredes e caixas do Tank e o pilar de cada bioma."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG as U  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'arenas')
hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))
O = dict(borda=1.3, cborda='#0a0608')
BIO = [('#17241c', '#1f3226', '#2c4a35'), ('#2a2114', '#3a2d1a', '#5a4526'), ('#191a2c', '#22243d', '#343862'), ('#2a1626', '#3a1e35', '#5a2f52'), ('#14262c', '#1b343d', '#2a525f')]


def var(c, k=None):
    return hexa(P.cor(c) * (k or U.uniform(.84, 1.16)))


def rgba(c, a):
    return tuple(int(v * 255) for v in np.clip(P.cor(c), 0, 1)) + (int(a),)


def perio(n, cel):
    """ruído de valor que repete nos dois sentidos"""
    out, amp, tot = np.zeros((n, n), np.float32), 1.0, 0.0
    while cel >= 3:
        g = max(2, n // cel)
        v = U.random((g, g)).astype(np.float32)
        x = np.linspace(0, g, n, endpoint=False)
        i, f = x.astype(int), x - x.astype(int)
        f = (f * f * (3 - 2 * f)).astype(np.float32)
        a = v[i] * (1 - f)[:, None] + v[(i + 1) % g] * f[:, None]
        out += (a[:, i] * (1 - f)[None, :] + a[:, (i + 1) % g] * f[None, :]) * amp
        tot, amp, cel = tot + amp, amp * .55, cel // 2
    return out / tot


def base(n, c, manchas, grao=.25):
    rgb = P.cor(c) + np.zeros((n, n, 3), np.float32)
    for cor, cel, limite, forca in manchas:
        k = np.clip((perio(n, cel) - limite) * 3.5, 0, 1)[..., None] * forca
        rgb = rgb + (P.cor(cor) - rgb) * k
    rgb *= 1 + (perio(n, 8) - .5)[..., None] * grao
    return Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).convert('RGB')


def volta(im, f):
    """chama f(dx, dy) nas nove cópias, para o desenho fechar nas bordas"""
    d, n = ImageDraw.Draw(im, 'RGBA'), im.width
    for dx in (-n, 0, n):
        for dy in (-n, 0, n):
            f(d, dx, dy)


def salva(im, nome, q=74):
    os.makedirs(PASTA, exist_ok=True)
    im.save(os.path.join(PASTA, nome + '.webp'), 'WEBP', quality=q, method=5)


def serpente():
    n = 640
    im = base(n, '#0c0a1e', (('#2a1c66', 220, .5, .8), ('#0e3a5a', 160, .52, .7), ('#4a1c5c', 110, .58, .55)), .18)
    for _ in range(620):
        x, y, r, a = U.uniform(0, n), U.uniform(0, n), U.choice([.7, 1.2, 2], p=[.72, .22, .06]), U.uniform(70, 230)
        volta(im, lambda d, dx, dy: d.ellipse([x - r + dx, y - r + dy, x + r + dx, y + r + dy], fill=(230, 222, 255, int(a))))
    for _ in range(14):
        x, y = U.uniform(0, n), U.uniform(0, n)
        pts = [(x, y)]
        for _ in range(int(U.integers(2, 5))):
            pts.append((pts[-1][0] + U.uniform(-70, 70), pts[-1][1] + U.uniform(-70, 70)))

        def c(d, dx, dy):
            d.line([(a + dx, b + dy) for a, b in pts], fill=(170, 160, 255, 46), width=1)
            for a, b in pts:
                d.ellipse([a - 2.4 + dx, b - 2.4 + dy, a + 2.4 + dx, b + 2.4 + dy], fill=(240, 236, 255, 190))
        volta(im, c)
    salva(im, 'chao_slither')


def essencia():
    n = 640
    im = base(n, '#0e0b22', (('#241a58', 190, .5, .75), ('#123248', 130, .53, .65), ('#3a1650', 90, .58, .5)), .16)
    for _ in range(46):
        x, y, r = U.uniform(0, n), U.uniform(0, n), U.uniform(14, 46)
        a = int(U.uniform(22, 55))

        def c(d, dx, dy):
            d.ellipse([x - r + dx, y - r + dy, x + r + dx, y + r + dy], outline=(160, 140, 255, a), width=2, fill=(110, 90, 220, a // 3))
            d.ellipse([x - r * .28 + dx, y - r * .2 + dy, x + r * .18 + dx, y + r * .24 + dy], fill=(190, 150, 255, a))
            d.arc([x - r * .72 + dx, y - r * .72 + dy, x + r * .72 + dx, y + r * .72 + dy], 196, 262, fill=(240, 240, 255, a + 30), width=2)
        volta(im, c)
    for _ in range(420):
        x, y, r = U.uniform(0, n), U.uniform(0, n), U.uniform(.6, 1.7)
        a = int(U.uniform(40, 170))
        volta(im, lambda d, dx, dy: d.ellipse([x - r + dx, y - r + dy, x + r + dx, y + r + dy], fill=(210, 225, 255, a)))
    salva(im, 'chao_agar')


def tanque():
    n = 480
    im = base(n, '#33281f', (('#4a3a28', 150, .52, .8), ('#1e1712', 90, .54, .7), ('#3c4430', 120, .6, .45)), .42)
    for _ in range(700):
        x, y, r = U.uniform(0, n), U.uniform(0, n), U.uniform(.8, 3.2)
        cor = rgba(['#6a5844', '#15100c', '#7a6a54'][U.integers(3)], U.uniform(90, 200))
        volta(im, lambda d, dx, dy: d.ellipse([x - r + dx, y - r * .7 + dy, x + r + dx, y + r * .7 + dy], fill=cor))
    for _ in range(26):
        x, y = U.uniform(0, n), U.uniform(0, n)
        pts = [(x, y)]
        for _ in range(3):
            pts.append((pts[-1][0] + U.uniform(-22, 22), pts[-1][1] + U.uniform(-22, 22)))
        volta(im, lambda d, dx, dy: d.line([(a + dx, b + dy) for a, b in pts], fill=(12, 8, 6, 90), width=2))
    salva(im, 'chao_tank')


def bloco(tipo):
    T = Tela(40, 40, 6)
    if tipo == 9:
        T.forma(lambda d, p: p.ret(0, 0, 40, 40, 4), '#8a84a8', '#2b2840', relevo=7, grao=.4, cel=4, borda=1.4, cborda='#100c1c')
        for y, x0, w in ((2, 2, 17), (2, 21, 17), (15, 2, 7), (15, 11, 18), (15, 31, 7), (28, 2, 17), (28, 21, 17)):
            T.forma(lambda d, p: p.ret(x0, y, w, 10, 2), var('#746e94'), var('#3a3656'), relevo=3, grao=.4, cel=3)
    else:
        c1, c2 = ('#c08a50', '#5a3418') if tipo == 2 else ('#9a6a40', '#3a2010')
        T.forma(lambda d, p: p.ret(2, 2, 36, 36, 3), c1, c2, relevo=5, grao=.35, cel=4, **O)
        for x in (5, 15, 25):
            T.forma(lambda d, p: p.ret(x, 5, 9.4, 30, 1), var(c1, .88), var(c2, 1.05), relevo=2.4, grao=.45, cel=3)
        for f in (lambda d, p: p.ret(3, 3, 34, 5, 1), lambda d, p: p.ret(3, 32, 34, 5, 1), lambda d, p: p.linha([(6, 33), (34, 7)], 4.6)):
            T.forma(f, var(c1, 1.05), var(c2, 1.1), relevo=2.2, grao=.3, cel=3)
        for x, y in ((6, 5.5), (34, 5.5), (6, 34.5), (34, 34.5)):
            T.forma(lambda d, p: p.oval(x, y, 1.7), '#d8c8b0', '#4a3828', relevo=1)
        if tipo == 1:
            for pts in ([(20, 2), (17, 12), (24, 19), (19, 28), (23, 38)], [(17, 12), (8, 17)], [(24, 19), (34, 23)]):
                T.forma(lambda d, p: p.linha(pts, 2), '#140a04', relevo=0)
    T.salva(PASTA, 'bloco%d' % tipo, 92)


def bioma(i):
    a, b, c = BIO[i]
    n = 240
    im = base(n, hexa(P.cor(a) * .6), (), .2)
    for lin in range(4):
        for col in range(4):
            x, y = col * 60 + (lin % 2) * 30, lin * 60
            T = Tela(60, 60, 4)
            cor = var(a if (lin + col) % 2 else b, U.uniform(.9, 1.14))
            pts = [(2 + U.uniform(0, 4), 2 + U.uniform(0, 4)), (58 - U.uniform(0, 4), 2 + U.uniform(0, 3)), (58 - U.uniform(0, 3), 58 - U.uniform(0, 4)), (2 + U.uniform(0, 3), 58 - U.uniform(0, 3))]
            T.forma(lambda d, p: p.poli(pts), hexa(P.cor(cor) * 1.22), hexa(P.cor(cor) * .8), relevo=4, luz=.2, sombra=.3, grao=.45, cel=9)
            if U.random() < .45:
                x0, y0 = U.uniform(10, 40), U.uniform(10, 40)
                T.forma(lambda d, p: p.linha([(x0, y0), (x0 + 12, y0 + 7), (x0 + 9, y0 + 20)], 1.4), hexa(P.cor(a) * .45), relevo=0, alfa=.8)
            peca = Image.fromarray(np.dstack([(np.clip(T.rgb, 0, 1) * 255).astype(np.uint8), (np.clip(T.a, 0, 1) * 255).astype(np.uint8)]), 'RGBA').resize((60, 60), Image.LANCZOS)
            for dx in (-n, 0, n):
                im.paste(peca, (x + dx, y), peca)
    for _ in range(26):
        x, y = U.uniform(0, n), U.uniform(0, n)

        def det(d, dx, dy):
            if i == 0:
                d.ellipse([x - 5 + dx, y - 2.4 + dy, x + 5 + dx, y + 2.4 + dy], fill=rgba('#6aa850', 150))
            elif i == 1:
                d.line([(x + dx, y + dy), (x + 5 + dx, y - 3 + dy), (x + 9 + dx, y + dy)], fill=rgba('#c8a860', 140), width=2)
            elif i == 2:
                d.polygon([(x + dx, y - 5 + dy), (x + 3 + dx, y + dy), (x + dx, y + 5 + dy), (x - 3 + dx, y + dy)], fill=rgba('#8a90e0', 130))
            elif i == 3:
                d.ellipse([x - 3 + dx, y - 3 + dy, x + 3 + dx, y + 3 + dy], outline=rgba('#e06aa0', 130), width=2)
            else:
                d.ellipse([x - 2 + dx, y - 2 + dy, x + 2 + dx, y + 2 + dy], fill=rgba('#8ae8f0', 160))
        volta(im, det)
    salva(im, 'bio%d' % i, 80)
    T = Tela(60, 90, 5)
    T.forma(lambda d, p: p.oval(33, 78, 28, 9), '#000000', relevo=0, grao=0, alfa=.4)
    T.forma(lambda d, p: p.ret(8, 68, 44, 11, 3), hexa(P.cor(c) * 1.2), hexa(P.cor(c) * .45), relevo=4, grao=.4, cel=4, **O)
    T.forma(lambda d, p: p.ret(13, 22, 34, 49, 3), hexa(P.cor(c) * 1.5), hexa(P.cor(c) * .5), relevo=14, grao=.45, cel=5, **O)
    for x in (22, 30, 38):
        T.forma(lambda d, p: p.ret(x - 1, 30, 2, 36, 1), hexa(P.cor(c) * .55), relevo=0, alfa=.8)
    T.forma(lambda d, p: p.ret(8, 14, 44, 13, 4), hexa(P.cor(c) * 1.75), hexa(P.cor(c) * .7), relevo=5, grao=.35, cel=4, **O)
    brilho = ['#8affa0', '#ffc860', '#a8a0ff', '#ff70b0', '#80f0ff'][i]
    T.brilho(30, 44, 16, brilho, .85)
    T.forma(lambda d, p: p.poli([(30, 36), (35, 44), (30, 53), (25, 44)]), '#ffffff', brilho, relevo=2)
    T.salva(PASTA, 'pilar%d' % i, 90)


if __name__ == '__main__':
    for n, f in enumerate((serpente, essencia, tanque)):
        U.bit_generator.state = np.random.default_rng(560 + n).bit_generator.state
        f()
        print(f.__name__)
    for t in (1, 2, 9):
        bloco(t)
    for i in range(5):
        U.bit_generator.state = np.random.default_rng(570 + i).bit_generator.state
        bioma(i)
        print('bioma', i)
