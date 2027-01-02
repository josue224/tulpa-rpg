"""Chama & Abismo -> assets/chama: os seis templos em 3D (fundo e blocos juntos), portas, gemas e peças.

    OMP_NUM_THREADS=1 python tools/chama/arte.py             tudo
    OMP_NUM_THREADS=1 python tools/chama/arte.py bg_0 porta_0
O mapa de cada templo é lido do próprio js/60s-arcade-lote9.js: os blocos caem exatamente na grade
(a face da frente fica em z = 0; a câmera olha um pouco de cima, então o topo das pedras aparece).
"""
import os, re, sys, json
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageFilter

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(RAIZ, 'tools', 'estudio'))
from traco import Mat, Luz, esf, eli, cx, cil, cone, tubo, render, rot

SAIDA = os.path.join(RAIZ, 'assets', 'chama')
T, COLS, ROWS = 32, 24, 18
W, H = T * COLS, T * ROWS
S = .2          # quanto a câmera olha de cima
ESC = 1.25      # pixels da imagem por pixel do mundo


class Cam:
    def __init__(self, x0, y0, w, h, esc=ESC):
        self.x0, self.y0, self.esc = x0, y0, esc
        self.W, self.H = int(round(w * esc)), int(round(h * esc))

    def raios(self, ss):
        W_, H_ = int(self.W * ss), int(self.H * ss)
        x = (self.x0 + (np.arange(W_) + .5) / ss / self.esc) / 100
        y = -(self.y0 + (np.arange(H_) + .5) / ss / self.esc) / 100
        X, Y = np.meshgrid(x.astype(np.float32), y.astype(np.float32))
        A = 6.0
        o = np.stack([X, Y + S * A, np.full_like(X, A)], -1).reshape(-1, 3).astype(np.float32)
        d = np.array([0, -S, -1], np.float32) / np.sqrt(1 + S * S)
        return o, np.repeat(d[None], len(o), 0), W_, H_


# coordenadas do mundo: x para a direita, y para BAIXO (como na tela), z para o fundo negativo
def P(x, y, z=0):
    return (x / 100, -y / 100, z / 100)


def B(x, y, z, w, h, d, m, r=None, **k):
    return cx(P(x, y, z), (w / 200, h / 200, d / 200), m, r=r, **k)


def E(x, y, z, rx, ry, rz, m, r=None):
    return eli(P(x, y, z), (rx / 100, ry / 100, rz / 100), m, r=r)


def C(x, y, z, rx, h, m, r=None, rz=None):
    return cil(P(x, y, z), rx / 100, h / 100, m, r=r, rz=None if rz is None else rz / 100)


def K(x, y, z, rx, h, m, r=None):
    return cone(P(x, y, z), rx / 100, h / 100, m, r=r)


def Tb(a, b, r, m):
    return tubo(P(*a), P(*b), r / 100, m)


def mat(c, c2=None, tex='ruido', esc=6, spec=.06, brilho=16, **k):
    return Mat(c, spec=spec, brilho=brilho, tex=tex, esc=esc, cor2=c2 or tuple(int(v * .68) for v in c), **k)


def luz(x, y, z, cor, f, raio=.06, alc=4):
    return Luz(P(x, y, z), cor, f, raio=raio, alcance=alc)


def salva(nome, img, q=82):
    Image.fromarray(img, 'RGBA' if img.shape[2] == 4 else 'RGB').save(os.path.join(SAIDA, nome + '.webp'), quality=q, method=6)


# ====================================================================== templos
def mapas():
    s = open(os.path.join(RAIZ, 'js', '60s-arcade-lote9.js'), encoding='utf-8').read()
    out = []
    for bloco in s.split("LEVELS.push({id:'")[1:7]:
        corpo = bloco[bloco.index('map:['):bloco.index(']}')]
        linhas = [l.replace('\\\\', '\\') for l in re.findall(r"'([^']*)'", corpo)][:ROWS]
        assert len(linhas) == ROWS and all(len(l) == COLS for l in linhas), (len(linhas), [len(l) for l in linhas])
        out.append(linhas)
    return out


# pedra, pedra clara da borda, parede do fundo, luz do lugar, enfeite
TEMAS = [
    dict(pedra=(150, 108, 78), borda=(214, 172, 112), fundo=(96, 58, 66), luz=(255, 176, 96), enf='sol'),
    dict(pedra=(86, 118, 90), borda=(146, 190, 126), fundo=(34, 66, 56), luz=(140, 255, 170), enf='musgo'),
    dict(pedra=(122, 88, 138), borda=(200, 150, 210), fundo=(62, 38, 80), luz=(255, 150, 220), enf='espelho'),
    dict(pedra=(84, 122, 146), borda=(160, 212, 226), fundo=(32, 62, 84), luz=(140, 220, 255), enf='corrente'),
    dict(pedra=(100, 92, 158), borda=(184, 172, 240), fundo=(40, 34, 86), luz=(170, 150, 255), enf='cristal'),
    dict(pedra=(100, 90, 108), borda=(196, 174, 134), fundo=(40, 30, 54), luz=(255, 206, 120), enf='caveira'),
]
SOLIDO = '#FWT'


def templo(li, rng):
    t = TEMAS[li]
    g = mapas()[li]
    at = lambda c, r: g[r][c] if 0 <= c < COLS and 0 <= r < ROWS else '#'
    var = lambda c, f: tuple(int(max(0, min(255, v * f))) for v in c)
    pedras = [mat(var(t['pedra'], f * .82), var(t['pedra'], f * .5), 'ruido', 9, rug=.35) for f in (.82, .92, 1.0, 1.1)]
    borda = mat(var(t['borda'], .86), var(t['borda'], .58), 'ruido', 10, rug=.2)
    parede = [mat(var(t['fundo'], f * .6), var(t['fundo'], f * .4), 'ruido', 7, rug=.3) for f in (.9, 1.0, 1.12)]
    sombra = mat(var(t['fundo'], .28), None, 'ruido', 5)
    l = [B(W / 2, H / 2, -62, W + 80, H + 80, 8, sombra)]
    # parede do fundo: tijolos grandes
    for r in range(0, H // 40 + 1):
        x = -(r % 2) * 40
        while x < W:
            l.append(B(x + 40, r * 40 + 20, -56 + rng.uniform(-1.4, 1.4), 77, 37, 6, parede[rng.integers(3)]))
            x += 80
    # colunas e arcos ao fundo
    for x in (96, 288, 480, 672):
        l += [C(x, H / 2, -50, 15, H + 40, parede[2]), B(x, 20, -46, 46, 18, 20, parede[2]), B(x, H - 20, -46, 46, 18, 20, parede[2])]
        for y in range(96, H, 160):
            l.append(B(x, y, -48, 36, 7, 22, sombra))
    # blocos
    livre = lambda c, r: at(c, r) in './\\' or at(c, r) not in SOLIDO
    for r in range(ROWS):
        c = 0
        while c < COLS:
            k = at(c, r)
            if k in SOLIDO:
                n = 1
                if at(c + 1, r) in SOLIDO and c + 1 < COLS and rng.random() < .62:
                    n = 2
                dz = rng.uniform(-1.6, 1.2)
                l.append(B(c * T + n * T / 2, r * T + T / 2, -20 + dz, n * T - 1.6, T - 1.4, 40, pedras[rng.integers(4)]))
                l.append(B(c * T + n * T / 2, r * T + T / 2, -24, n * T, T, 30, sombra))
                for i in range(c, c + n):
                    if r > 0 and livre(i, r - 1):      # beirada de cima
                        l.append(B(i * T + T / 2, r * T + 3, -19, T, 6, 42.6, borda))
                        if t['enf'] == 'musgo' and rng.random() < .55:
                            for _ in range(4):
                                x = i * T + rng.uniform(3, 29)
                                l.append(E(x, r * T + rng.uniform(3, 8), 2, rng.uniform(3, 7), rng.uniform(2, 5), 2.6, mat((70, 150, 70), (36, 92, 44), 'ruido', 22)))
                c += n
            elif k in '/\\':
                up = k == '/'
                for i in range(8):
                    h = (i + .5) * T / 8 if up else (8 - i - .5) * T / 8
                    l.append(B(c * T + i * T / 8 + T / 16, (r + 1) * T - h / 2, -20, T / 8, h, 40, pedras[2]))
                a = (c * T, (r + 1) * T - 2 if up else r * T + 2, 0)
                b = ((c + 1) * T, r * T + 2 if up else (r + 1) * T - 2, 0)
                l += Tb(a, b, 3.4, borda)
                c += 1
            else:
                c += 1
    # enfeites na parede do fundo, só onde há bastante espaço vazio
    vagos = [(c, r) for r in range(1, ROWS - 2) for c in range(1, COLS - 1)
             if all(at(c + i, r + j) == '.' for i in (-1, 0, 1) for j in (0, 1))]
    rng.shuffle(vagos)
    usados, luzes = [], []
    for c, r in vagos:
        if len(usados) >= 6 or any(abs(c - a) + abs(r - b) < 7 for a, b in usados):
            continue
        usados.append((c, r))
        x, y = c * T + 16, r * T + 20
        ferro = mat((52, 44, 56), None, 'ruido', 8, spec=.5, brilho=30)
        cor = t['luz']
        fogo = Mat(cor, emis=1.0)
        if len(usados) % 2:
            l += [B(x, y + 6, -46, 7, 22, 10, ferro), C(x, y - 7, -38, 9, 8, ferro), E(x, y - 17, -38, 6, 10, 6, fogo), E(x, y - 24, -38, 3, 7, 3, fogo)]
            luzes.append(luz(x, y - 18, -20, cor, .75, alc=1.6))
        elif t['enf'] == 'sol':
            ouro = mat((230, 180, 80), (160, 112, 40), 'ruido', 9, spec=.8, brilho=40)
            l += [C(x, y, -50, 20, 5, ouro, r=rot(np.pi / 2)), C(x, y, -46, 11, 6, mat((180, 60, 40)), r=rot(np.pi / 2))]
            l += [E(x + np.cos(a) * 28, y + np.sin(a) * 28, -50, 4, 4, 3, ouro) for a in np.linspace(0, 2 * np.pi, 9)[:-1]]
        elif t['enf'] == 'espelho':
            l += [E(x, y, -50, 20, 27, 5, mat((214, 172, 90), None, 'ruido', 9, spec=.8)), E(x, y, -46, 15, 22, 4, Mat((120, 150, 220), spec=1.0, brilho=70, metal=.7))]
        elif t['enf'] == 'corrente':
            for i in range(7):
                l.append(E(x, r * T + i * 11, -44, 3.4 if i % 2 else 6, 7, 6 if i % 2 else 3.4, ferro))
            l.append(B(x, r * T + 84, -44, 20, 12, 14, ferro))
        elif t['enf'] == 'cristal':
            for dx, h, a in ((-10, 24, -.4), (0, 40, 0), (11, 28, .45)):
                l.append(K(x + dx, y + 18 - h / 2, -46, 6.5, h, Mat((170, 150, 255), spec=1.0, brilho=60, emis=.5), r=rot(0, 0, a)))
            luzes.append(luz(x, y, -20, (170, 150, 255), .5, alc=1.2))
        elif t['enf'] == 'caveira':
            osso = mat((226, 214, 190), (168, 154, 128), 'ruido', 12)
            preto = mat((20, 12, 26))
            l += [E(x, y - 4, -46, 13, 12, 10, osso), B(x, y + 8, -46, 14, 9, 12, osso), E(x - 5, y - 3, -36, 3.6, 4, 3, preto), E(x + 5, y - 3, -36, 3.6, 4, 3, preto),
                  B(x, y + 9, -40, 2, 7, 2, preto)]
        else:
            m = mat((60, 130, 64), (30, 80, 40), 'ruido', 18)
            for dx in (-12, 0, 13):
                comp = rng.uniform(34, 76)
                for i in range(int(comp // 7)):
                    l.append(E(x + dx + np.sin(i * .9) * 3, r * T + i * 7, -44, 5, 4.4, 4, m))
    luzes += [Luz((-3, 2.5, 6), (255, 236, 214), .92, raio=.14, alcance=1e6), Luz((9, -2, 3), t['luz'], .36, raio=0, alcance=1e6),
              luz(W * .5, H * .1, 60, t['luz'], .5, alc=6)]
    return l, luzes


def assenta(img, li):
    """escurece o que não é bloco: o caminho e os dois personagens saltam aos olhos"""
    g = mapas()[li]
    m = Image.new('L', (COLS, ROWS), 0)
    m.putdata([255 if ch in SOLIDO else 0 for l in g for ch in l])
    m = m.resize((img.shape[1], img.shape[0]), Image.NEAREST)
    k = np.asarray(m.filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)[..., None] / 255
    f = k + (1 - k) * np.array([.56, .54, .66], np.float32)
    return (img * f).clip(0, 255).astype(np.uint8)


def bg(li):
    rng = np.random.default_rng(31 + li)
    cena, luzes = templo(li, rng)
    img = render(cena, Cam(0, 0, W, H), luzes, amb=(66, 64, 94), ss=1.35, ao=8, amostras=3, expo=.8)
    salva('bg_%d' % li, assenta(img, li), 80)


# ====================================================================== peças (com transparência)
def peca(nome, cena, x0, y0, w, h, esc=3.0, amb=(84, 78, 112), luzes=None, expo=.8):
    luzes = luzes or [Luz((-2, 2.5, 5), (255, 240, 220), 1.0, raio=.2, alcance=1e6), Luz((3, -.5, 2), (150, 170, 255), .35, raio=0, alcance=1e6)]
    img = render(cena, Cam(x0, y0, w, h, esc), luzes, amb=amb, ss=1.5, ao=6, amostras=3, alfa=True, expo=expo)
    salva(nome, img, 90)


COR = [((236, 110, 44), (255, 208, 90)), ((112, 76, 200), (186, 160, 255))]


def porta(i, aberta):
    base, clara = COR[i]
    pedra = mat((150, 132, 120), (96, 82, 78), 'ruido', 12, rug=.3)
    ouro = mat(clara, base, 'ruido', 8, spec=.8, brilho=40)
    # porta de 32 x 64: o topo fica em y=0, o chão em y=64
    l = [B(-1, 40, -6, 7, 48, 18, pedra), B(33, 40, -6, 7, 48, 18, pedra)]
    for a in np.linspace(np.pi, 2 * np.pi, 9):
        l.append(B(16 + np.cos(a) * 17, 20 + np.sin(a) * 17, -6, 9, 10, 18, pedra, r=rot(0, 0, -a + np.pi / 2)))
    if aberta:
        luzinha = Mat(clara, emis=.72)
        l += [B(16, 42, -16, 28, 46, 2, luzinha), C(16, 20, -16, 14, 2, luzinha, r=rot(np.pi / 2))]
        l += [E(16 + dx, 58 - dy, -13, 3.5, 12 + dy * .3, 1.5, Mat((255, 246, 214), emis=.86)) for dx, dy in ((-7, 0), (2, 12), (9, 3))]
    else:
        madeira = mat(tuple(int(v * .55) for v in base), tuple(int(v * .32) for v in base), 'madeira', 14)
        l += [C(16, 20, -12, 14, 6, madeira, r=rot(np.pi / 2))]
        l += [B(16 + dx, 42, -12, 6.4, 46, 6, madeira) for dx in (-10.5, -3.5, 3.5, 10.5)]
        l += [B(16, y, -8, 28, 3.4, 3, ouro) for y in (28, 52)]
        l += [E(16 + dx, y, -6, 1.4, 1.4, 1.4, ouro) for dx in (-11, 11) for y in (28, 52)]
    # medalhão do elemento
    l += [C(16, 5, 4, 7.6, 4, ouro, r=rot(np.pi / 2))]
    if i == 0:
        l += [E(16, 7, 8, 3, 3.4, 2, Mat((255, 120, 40), emis=1.0)), K(16, 2.6, 8, 2.6, 5, Mat((255, 200, 80), emis=1.0))]
    else:
        l += [E(16, 7, 8, 3, 3, 2, Mat((150, 190, 255), emis=1.0)), K(16, 2.8, 8, 2.8, 4.6, Mat((200, 220, 255), emis=1.0))]
    peca('porta_%d%s' % (i, '_on' if aberta else ''), l, -8, -8, 48, 74)


def gema(i):
    base, clara = COR[i]
    m = Mat(clara, spec=1.4, brilho=50, emis=.0, metal=.35)
    n = Mat(base, spec=1.4, brilho=50, metal=.3)
    l = []
    for k in range(8):
        a = k * np.pi / 4
        l.append(B(np.cos(a) * 3.4, np.sin(a) * 3.4, 0, 8.4, 8.4, 8.4, m if k % 2 else n, r=rot(.6, .6, a)))
    l.append(E(-2.2, -2.6, 8, 2, 2, 1, Mat((255, 255, 255), emis=1.0)))
    peca('gema_%d' % i, l, -12, -12, 24, 24, esc=3.0, amb=(190, 180, 210), expo=1.0)


def laje():
    """plataforma móvel: pedra clara com aro de ferro, 96 x 14 (o jogo estica pelo meio)"""
    ferro = mat((92, 84, 104), (52, 46, 64), 'ruido', 10, spec=.6, brilho=34)
    pedra = mat((188, 176, 170), (132, 122, 124), 'ruido', 12, rug=.3)
    l = [B(48, 7.5, -16, 94, 13, 34, pedra), B(48, 13, -14, 96, 3.4, 37, ferro)]
    for x in (4, 92):
        l += [B(x, 7, -14, 8, 14.6, 37, ferro), E(x, 7, 6, 2.2, 2.2, 2, Mat((230, 220, 200), spec=1, metal=.6))]
    peca('laje', l, 0, -8, 96, 24, esc=2.5)


def grade():
    """portão: uma fatia de 32 x 32 que se repete na vertical"""
    ferro = mat((126, 118, 140), (74, 66, 90), 'ruido', 10, spec=.7, brilho=36)
    l = [C(x, 16, -14, 3, 34, ferro) for x in (5, 16, 27)]
    l += [B(16, 16, -14, 31, 4.6, 8, ferro)] + [E(x, 16, -9, 2.4, 2.4, 2, Mat((230, 220, 200), spec=1, metal=.6)) for x in (5, 27)]
    peca('grade', l, 0, 0, 32, 32, esc=2.5)


def base():
    """soquete de botão e alavanca"""
    ferro = mat((110, 100, 124), (62, 54, 78), 'ruido', 10, spec=.6, brilho=34)
    l = [B(16, 12, -12, 30, 7, 26, ferro), B(16, 8, -12, 22, 3, 20, mat((40, 32, 52))), E(4, 12, 2, 1.8, 1.8, 1.6, Mat((230, 220, 200), spec=1, metal=.6)),
         E(28, 12, 2, 1.8, 1.8, 1.6, Mat((230, 220, 200), spec=1, metal=.6))]
    peca('base', l, 0, 0, 32, 18, esc=3.0)


TUDO = ['bg_%d' % i for i in range(6)] + ['porta_0', 'porta_0_on', 'porta_1', 'porta_1_on', 'gema_0', 'gema_1', 'laje', 'grade', 'base']


def faz(n):
    if n.startswith('bg_'):
        bg(int(n[3]))
    elif n.startswith('porta_'):
        porta(int(n[6]), n.endswith('_on'))
    elif n.startswith('gema_'):
        gema(int(n[5]))
    else:
        {'laje': laje, 'grade': grade, 'base': base}[n]()
    return n


if __name__ == '__main__':
    os.makedirs(SAIDA, exist_ok=True)
    nomes = sys.argv[1:] or TUDO
    with Pool(min(8, len(nomes))) as p:
        for n in p.imap_unordered(faz, nomes):
            print('ok', n, flush=True)
