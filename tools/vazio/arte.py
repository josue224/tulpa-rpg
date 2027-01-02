"""Salto para o Vazio -> assets/vazio/*.webp (pintura própria)   python tools/vazio/arte.py
Por capítulo: fundo, camada do meio, atlas de ladrilhos (16 encaixes x 3). Mais as peças do mapa."""
import os, sys
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
import pintura as P  # noqa
from pintura import Tela, RNG  # noqa

PASTA = os.path.join(AQUI, '..', '..', 'assets', 'vazio')
W, H, T_ = 800, 450, 50
#      pedra clara, pedra escura, beirada, fundo (3), longe
C = [('#8c6636', '#3a2410', '#ffd980', ('#0c0804', '#24180a', '#4a3014'), '#3a2812'),
     ('#6e5a38', '#2e2414', '#8ae070', ('#03100a', '#0c2a16', '#1e4a28'), '#163822'),
     ('#5a46a0', '#221646', '#cbb8ff', ('#03020a', '#100a28', '#2a1c52'), '#281a50'),
     ('#6a4684', '#281438', '#f0a8ff', ('#0e0618', '#260e36', '#481a5a'), '#441848'),
     ('#55788e', '#1a2e3c', '#a8ecff', ('#02101a', '#0a2a3a', '#16485a'), '#14404e')]
hexa = lambda v: '#%02x%02x%02x' % tuple(int(k * 255) for k in np.clip(v, 0, 1))


def pilar(T, x, w, c1, c2, topo=-20, base=H + 20):
    T.forma(lambda d, p: p.ret(x - w, topo, 2 * w, base - topo), c1, c2, relevo=w * .6, luz=.18, sombra=.4, cel=20)
    for y in range(int(topo) + 60, int(base), 90):
        T.forma(lambda d, p: p.ret(x - w * 1.3, y, w * 2.6, 12, 3), c1, c2, relevo=4, luz=.3)


def fundo(i):
    a, b, lip, ceu, longe = C[i]
    T = Tela(W, H, 1)
    T.ceu(ceu)
    T.nuvens(longe, 0, H, .55, .55, 220)
    claro = hexa(P.cor(longe) * 1.5)
    if i == 0:      # salão de velas: janelas em arco
        for k in range(4):
            x = 100 + k * 200
            T.forma(lambda d, p: (p.oval(x, 150, 46), p.ret(x - 46, 150, 92, 170)), claro, longe, relevo=8, luz=.25)
            T.forma(lambda d, p: (p.oval(x, 154, 34), p.ret(x - 34, 154, 68, 150)), '#6a4218', ceu[1], relevo=4, grao=.2)
            T.brilho(x, 190, 100, '#ffb040', .35)
            T.forma(lambda d, p: (p.linha([(x, 122), (x, 304)], 5), p.linha([(x - 34, 190), (x + 34, 190)], 5)), longe, relevo=1)
    elif i == 1:    # mata fechada: luz entre os troncos
        for k in range(6):
            x = RNG.uniform(0, W)
            T.forma(lambda d, p: p.poli([(x, -10), (x + 40, -10), (x - 80, H), (x - 170, H)]), '#b8f0a0', relevo=0, grao=0, alfa=.06)
        for _ in range(60):
            x, y, r = RNG.uniform(0, W), RNG.uniform(-10, 110), RNG.uniform(24, 56)
            T.forma(lambda d, p: p.oval(x, y, r, r * .7), longe, ceu[0], relevo=10, grao=.3, cel=10, alfa=.9)
    elif i == 2:    # caverna de cristais
        for _ in range(110):
            T.brilho(RNG.uniform(0, W), RNG.uniform(0, H), RNG.uniform(1.5, 3), '#d9cfff', RNG.uniform(.3, .9))
        for _ in range(5):
            T.brilho(RNG.uniform(80, W - 80), RNG.uniform(80, H - 80), RNG.uniform(80, 150), '#8a5ae0', .22)
    elif i == 3:    # salão das máquinas: engrenagens
        for _ in range(7):
            x, y, r = RNG.uniform(0, W), RNG.uniform(40, H - 40), RNG.uniform(46, 100)
            def roda(d, p, x=x, y=y, r=r):
                for k in range(14):
                    an = k * np.pi / 7
                    p.linha([(x + np.cos(an) * r * .8, y + np.sin(an) * r * .8), (x + np.cos(an) * r * 1.16, y + np.sin(an) * r * 1.16)], r * .2)
                p.oval(x, y, r)
                p.oval(x, y, r * .62, v=0)
                for k in range(4):
                    an = k * np.pi / 4
                    p.linha([(x - np.cos(an) * r * .65, y - np.sin(an) * r * .65), (x + np.cos(an) * r * .65, y + np.sin(an) * r * .65)], r * .12)
                p.oval(x, y, r * .18)
            T.forma(roda, claro, longe, relevo=6, luz=.2, alfa=.6)
    else:           # torre de latão sob o mar
        for k in range(5):
            x, y = 90 + k * 165, RNG.uniform(120, 300)
            anel = T.mascara(lambda d, p: (p.oval(x, y, 56), p.oval(x, y, 44, v=0)))
            T.forma(anel, claro, longe, relevo=6)
            T.brilho(x, y, 48, '#a8ecff', .22)
        for _ in range(6):
            x = RNG.uniform(0, W)
            T.forma(lambda d, p: p.poli([(x, -10), (x + 30, -10), (x + 100, H), (x + 30, H)]), '#a8ecff', relevo=0, grao=0, alfa=.05)
    T.neblina(ceu[2], 260, 0, .35)
    T.salva(PASTA, 'fundo%d' % i, 82)


def meio(i):
    a, b, lip, ceu, longe = C[i]
    T = Tela(W, H, 2, ciclo=True)
    c1, c2 = hexa(P.cor(longe) * 1.15), hexa(P.cor(ceu[0]) * 1.3)
    if i in (0, 4):
        for k in range(4):
            pilar(T, 80 + k * 200 + RNG.uniform(-30, 30), RNG.uniform(14, 24), c1, c2, RNG.uniform(-20, 140))
    elif i == 1:
        for k in range(7):
            x = (k + RNG.uniform(.2, .8)) * W / 7
            T.forma(lambda d, p: p.poli([(x - 20, H + 10), (x - 9, -10), (x + 9, -10), (x + 24, H + 10)]), c1, c2, relevo=7, grao=.2, cel=8)
            for _ in range(3):
                y = RNG.uniform(60, 330)
                s = RNG.choice([-1, 1])
                T.forma(lambda d, p: p.linha([(x, y + 30), (x + s * 30, y), (x + s * 58, y - 8)], 6), c1, c2, relevo=2)
                for _ in range(8):
                    lx, ly = x + s * 55 + RNG.uniform(-22, 22), y - 10 + RNG.uniform(-14, 12)
                    T.forma(lambda d, p: p.oval(lx, ly, 13, 8), c1, c2, relevo=5, grao=.2, cel=6)
    elif i == 2:
        for k in range(10):
            x = (k + RNG.uniform(.1, .9)) * W / 10
            h, w, cima = RNG.uniform(50, 170), RNG.uniform(10, 24), k % 2
            y0, s = (-10, 1) if cima else (H + 10, -1)
            T.forma(lambda d, p: p.poli([(x - w, y0), (x - w * .5, y0 + s * h * .75), (x, y0 + s * h), (x + w * .1, y0)]), hexa(P.cor(c1) * 1.4), c1, relevo=2, luz=.4)
            T.forma(lambda d, p: p.poli([(x + w * .1, y0), (x, y0 + s * h), (x + w * .6, y0 + s * h * .65), (x + w, y0)]), c1, c2, relevo=2)
    else:
        for k in range(5):
            x = (k + .5) * W / 5 + RNG.uniform(-30, 30)
            pilar(T, x, 11, c1, c2)
            T.forma(lambda d, p: p.linha([(x, 100 + k * 40), (x + 80, 100 + k * 40), (x + 80, H + 10)], 14), c1, c2, relevo=6, alfa=.85)
    T.neblina(ceu[2], 150, 0, .4)
    T.salva(PASTA, 'meio%d' % i, 80)


def ladrilhos(i):
    """16 encaixes (bits: 1 livre em cima, 2 embaixo, 4 esquerda, 8 direita) x 3 variações, cada um 50px"""
    a, b, lip, ceu, longe = C[i]
    atlas = Image.new('RGBA', (T_ * 16, T_ * 3), (0, 0, 0, 0))
    for v in range(3):
        for m in range(16):
            RNG.bit_generator.state = np.random.default_rng(900 * i + 31 * v + 7).bit_generator.state
            T = Tela(T_, T_, 3)
            T.forma(lambda d, p: p.ret(-6, -6, 62, 62), a, b, relevo=0, grao=.16, cel=9)
            cheio = not m
            if i in (0, 3, 4):   # blocos talhados
                cortes = [((0, 0, 50, 25), (0, 25, 26, 25), (26, 25, 24, 25)), ((0, 0, 24, 25), (24, 0, 26, 25), (0, 25, 50, 25)), ((0, 0, 50, 50),)][v]
                for x, y, w, h in cortes:
                    T.forma(lambda d, p: p.ret(x + 1.5, y + 1.5, w - 3, h - 3, 4), a, b, relevo=4, luz=.28, sombra=.5, grao=.2, cel=7)
                if i == 3 and v == 2:
                    for dx, dy in ((8, 8), (42, 8), (8, 42), (42, 42)):
                        T.forma(lambda d, p: p.oval(dx, dy, 3), lip, b, relevo=2)
            else:                # pedras soltas / cristais
                for _ in range(8):
                    x, y, r = RNG.uniform(6, 44), RNG.uniform(6, 44), RNG.uniform(6, 13)
                    if i == 2:
                        T.forma(lambda d, p: p.poli([(x, y - r * 1.3), (x + r * .8, y), (x, y + r), (x - r * .7, y)]), a, b, relevo=3, luz=.4, sombra=.5)
                    else:
                        T.forma(lambda d, p: p.oval(x, y, r, r * .8), a, b, relevo=5, sombra=.5, grao=.25, cel=6)
            if cheio:
                T.rgb *= .55
            escuro = hexa(P.cor(b) * .45)
            if m & 2:
                T.forma(lambda d, p: p.ret(-4, 45, 58, 10), escuro, relevo=0, alfa=.75, grao=0)
                T.forma(lambda d, p: p.ret(-4, 47.5, 58, 2), lip, relevo=0, alfa=.35, grao=0)
            if m & 4:
                T.forma(lambda d, p: p.ret(-4, -4, 8, 58), lip, b, relevo=2, alfa=.8)
            if m & 8:
                T.forma(lambda d, p: p.ret(46, -4, 8, 58), hexa(P.mix(lip, b, .35)), escuro, relevo=2, alfa=.8)
            if m & 1:
                T.forma(lambda d, p: p.ret(-6, -6, 62, 18, 4), lip, hexa(P.mix(lip, b, .65)), relevo=4, luz=.55, grao=.14, cel=5)
                if i == 1:
                    for _ in range(12):
                        x, l = RNG.uniform(2, 48), RNG.uniform(6, 16)
                        T.forma(lambda d, p: p.linha([(x, 9), (x + RNG.uniform(-3, 3), 9 + l)], 3), lip, '#2e6a30', relevo=1)
                elif i == 0:
                    for _ in range(3):
                        x = RNG.uniform(6, 44)
                        T.forma(lambda d, p: p.poli([(x - 4, 11), (x + 4, 11), (x, 11 + RNG.uniform(5, 11))]), hexa(P.mix(lip, b, .5)), b, relevo=1)
            atlas.paste(T.imagem(), (m * T_, v * T_))
    atlas.save(os.path.join(PASTA, 'bloco%d.webp' % i), 'WEBP', quality=88, method=5)


def pecas():
    O = dict(borda=1.4, cborda='#12081a')
    T = Tela(50, 50, 4)                                  # espinhos
    for k in range(3):
        x0 = k * 50 / 3
        T.forma(lambda d, p: p.poli([(x0 + 1, 52), (x0 + 8.3, 13), (x0 + 15.6, 52)]), '#ffffff', '#f0305c', relevo=3, luz=.6, sombra=.35, **O)
    T.forma(lambda d, p: p.ret(0, 44, 50, 8, 2), '#a85a70', '#4a1a2c', relevo=3)
    T.salva(PASTA, 'espinho', 92)
    T = Tela(50, 50, 4)                                  # mola
    T.forma(lambda d, p: p.ret(7, 42, 36, 9, 3), '#b8863a', '#4a2e0c', relevo=3, **O)
    T.forma(lambda d, p: p.linha([(13, 40), (37, 35), (13, 30), (37, 25), (13, 20)], 5), '#f0f4ff', '#6a7088', relevo=2, **O)
    T.forma(lambda d, p: p.ret(5, 9, 40, 12, 5), '#fff0b0', '#c8801c', relevo=5, luz=.5, **O)
    T.salva(PASTA, 'mola', 92)
    T = Tela(50, 50, 4)                                  # bloco que desmorona
    T.forma(lambda d, p: p.ret(2, 2, 46, 46, 6), '#c89a62', '#52321a', relevo=7, luz=.35, sombra=.5, grao=.25, cel=6, **O)
    for pts in ([(4, 14), (18, 20), (22, 32), (12, 46)], [(46, 10), (32, 18), (30, 30), (44, 40)], [(22, 4), (26, 16), (38, 8)]):
        T.forma(lambda d, p: p.linha(pts, 2.6), '#2a160a', relevo=0, alfa=.85)
    T.salva(PASTA, 'bloco_cai', 90)
    T = Tela(54, 54, 4)                                  # chave
    T.brilho(27, 27, 27, '#ffd36b', .55)
    an = T.mascara(lambda d, p: (p.oval(18, 18, 13), p.oval(18, 18, 6, v=0), p.linha([(25, 25), (45, 45)], 8), p.linha([(35, 35), (42, 28)], 6), p.linha([(43, 43), (49, 37)], 6)))
    T.forma(an, '#fff4b0', '#c87e10', relevo=3, luz=.6, **O)
    T.salva(PASTA, 'chave', 92)
    T = Tela(60, 60, 4)                                  # serra
    def dentes(d, p):
        pts = []
        for k in range(24):
            an = k * np.pi / 12
            r = 29 if k % 2 == 0 else 21
            pts.append((30 + np.cos(an) * r, 30 + np.sin(an) * r))
        p.poli(pts)
    T.forma(dentes, '#ffffff', '#6a6e84', relevo=4, luz=.6, sombra=.5, **O)
    T.forma(lambda d, p: p.oval(30, 30, 14), '#a8acc0', '#3e4254', relevo=5, **O)
    T.forma(lambda d, p: p.oval(30, 30, 6), '#ff8090', '#a81438', relevo=3, **O)
    T.salva(PASTA, 'serra', 92)
    for aberto in (0, 1):                                # porta (34x40 no jogo)
        T = Tela(68, 80, 4)
        T.forma(lambda d, p: (p.oval(34, 30, 31), p.ret(3, 30, 62, 50)), '#b0a0c8' if aberto else '#6a5a80', '#2a1e3c', relevo=6, grao=.2, cel=8, **O)
        T.forma(lambda d, p: (p.oval(34, 33, 22), p.ret(12, 33, 44, 47)), '#ffffff' if aberto else '#241832', '#ffb040' if aberto else '#0e0818', relevo=3 if aberto else 5, grao=.1)
        if aberto:
            T.brilho(34, 44, 30, '#fff4d0', .8)
        else:
            T.forma(lambda d, p: (p.linha([(23, 22), (23, 78)], 4), p.linha([(34, 14), (34, 78)], 4), p.linha([(45, 22), (45, 78)], 4), p.linha([(12, 46), (56, 46)], 4)), '#8a80a0', '#3a3050', relevo=2, **O)
            T.forma(lambda d, p: p.ret(27, 40, 14, 14, 3), '#ffd880', '#a86a10', relevo=3, **O)
        T.salva(PASTA, 'porta%d' % aberto, 92)


if __name__ == '__main__':
    for i in range(5):
        RNG.bit_generator.state = np.random.default_rng(40 + i).bit_generator.state
        fundo(i)
        meio(i)
        ladrilhos(i)
        print('cap', i)
    pecas()
