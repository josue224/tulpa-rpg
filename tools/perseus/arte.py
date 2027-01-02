"""Pintura do Perseus a partir do traço original (tools/perseus/base/) — nada é redesenhado: a
silhueta, o contorno e o rosto são os mesmos; entram volume, luz, pelo, orelhas e brilho nos olhos.
Por isso todas as coordenadas de pelagens, chapéus e expressões continuam valendo.

    python tools/perseus/arte.py            grava assets/perseus-*.webp e o PERSEUS_IMG do js/15
    python tools/perseus/arte.py --folha x  só monta uma folha de conferência em x

Precisa de numpy, scipy e Pillow. O traço tem de continuar quase preto (soma RGB < 180) e a pintura
sempre mais clara que isso: é assim que o ink20 (js/33) separa o contorno para a roupa não apagá-lo.
"""
import base64, io, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd, sparse
from scipy.sparse.linalg import spsolve

AQUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(AQUI))
ESC = 8  # ampliação de trabalho

INK = np.array((15, 11, 28), float)
# rampa: sombra funda -> sombra -> base (o azul de sempre) -> luz -> brilho
RAMPA_X = (0.0, .34, .74, .92, 1.0)
RAMPA = np.array([(96, 110, 190), (126, 152, 228), (176, 208, 254), (198, 226, 255), (224, 242, 255)], float)
ROSA = np.array((246, 164, 196), float)

# em fração da arte: orelhas por dentro (polígonos), barriga (cx, cy, rx, ry), olhos redondos, bochechas, rosto
POSES = {
    'jogo': dict(orelhas=[[(.165, .245), (.168, .175), (.255, .228)], [(.575, .228), (.662, .172), (.672, .243)]],
                 barriga=(.445, .74, .22, .20), olhos=[], bochechas=[(.225, .385), (.655, .375)], rosto=(.44, .34)),
    'frente': dict(orelhas=[[(.205, .185), (.215, .085), (.315, .165)], [(.685, .165), (.785, .085), (.795, .185)]],
                   barriga=(.50, .72, .25, .22), olhos=[(.35, .32), (.64, .32)], bochechas=[(.27, .40), (.73, .40)], rosto=(.5, .34)),
    'costas': dict(orelhas=[[(.205, .185), (.215, .085), (.315, .165)], [(.685, .165), (.785, .085), (.795, .185)]],
                   barriga=None, olhos=[], bochechas=[], rosto=(.5, .22)),
    'lado': dict(orelhas=[[(.40, .15), (.47, .075), (.54, .16)]],
                 barriga=(.34, .72, .20, .20), olhos=[(.28, .36), (.47, .39)], bochechas=[(.22, .43)], rosto=(.36, .36)),
}


def suave(m, s):
    return nd.gaussian_filter(m.astype(np.float32), s)


def borda(g, k=3.2):
    """máscara com contorno liso e antisserrilhado a partir de uma máscara borrada"""
    return np.clip((g - .5) * k + .5, 0, 1)


def poligono(w, h, pts, s):
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).polygon([(u * w, v * h) for u, v in pts], fill=255)
    return suave(np.asarray(m) / 255, s)


def elipse(w, h, cx, cy, rx, ry):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    return np.sqrt(((x / w - cx) / rx) ** 2 + ((y / h - cy) / ry) ** 2)


def infla(mascara, passo=4):
    """domo liso dentro da máscara (equação de Poisson): sem os vincos que a distância deixa"""
    m = mascara[passo // 2::passo, passo // 2::passo]
    idx = -np.ones(m.shape, np.int64)
    n = int(m.sum())
    idx[m] = np.arange(n)
    li, co, va = [np.arange(n)], [np.arange(n)], [np.full(n, 4.0)]
    for eixo in (0, 1):
        for d in (1, -1):
            viz = np.roll(idx, d, eixo)
            ok = m & (viz >= 0)
            li.append(idx[ok])
            co.append(viz[ok])
            va.append(np.full(int(ok.sum()), -1.0))
    A = sparse.csc_matrix((np.concatenate(va), (np.concatenate(li), np.concatenate(co))), (n, n))
    z = np.zeros(m.shape, np.float32)
    z[m] = np.sqrt(np.maximum(spsolve(A, np.ones(n)), 0)) * 2 * passo
    alto = np.asarray(Image.fromarray(z, 'F').resize((mascara.shape[1], mascara.shape[0]), Image.BILINEAR))
    return alto * suave(mascara, passo)


def pelos(w, h, P, dentro, rng, esc):
    """fios curtos que escorrem do rosto para fora e para baixo: claros e escuros, bem de leve"""
    camadas = []
    cx, cy = P['rosto'][0] * w, P['rosto'][1] * h
    ys, xs = np.nonzero(dentro)
    for claro in (False, True):
        m = Image.new('L', (w, h), 0)
        d = ImageDraw.Draw(m)
        for i in rng.choice(len(xs), 1500 if claro else 1900):
            x, y = float(xs[i]), float(ys[i])
            a = np.arctan2(y - cy + h * .16, (x - cx) * .8) + rng.normal(0, .18)
            L = rng.uniform(1.6, 4.6) * esc
            mx, my = x + np.cos(a) * L * .55, y + np.sin(a) * L * .55
            ex, ey = mx + np.cos(a + .35) * L * .45, my + np.sin(a + .35) * L * .45
            d.line([(x, y), (mx, my), (ex, ey)], fill=int(rng.uniform(110, 255)), width=max(1, int(esc * .34)), joint='curve')
        camadas.append(suave(np.asarray(m) / 255, esc * .16))
    return camadas


def pinta(nome, fonte, escala_saida=2):
    rng = np.random.default_rng(11)
    P = POSES[nome]
    w0, h0 = fonte.size
    w, h = w0 * ESC, h0 * ESC
    a = np.asarray(fonte.convert('RGBA'), np.float32) / 255
    pm = np.dstack([a[..., :3] * a[..., 3:], a[..., 3]])
    big = np.dstack([np.asarray(Image.fromarray(pm[..., i], 'F').resize((w, h), Image.BICUBIC)) for i in range(4)])
    alfa = np.clip(big[..., 3], 0, 1)
    lum = (big[..., :3] @ np.array((.3, .59, .11), np.float32)) / np.maximum(alfa, 1e-3)

    # silhueta e traço lisos (o original tem degraus de poucos pixels)
    sil = borda(suave(alfa > .5, ESC * .75), 5)
    ink = borda((suave((alfa > .5) & (lum < .46), ESC * .58) - .03), 4.2)
    # um pouco mais de peso embaixo do traço
    ink = np.maximum(ink, nd.shift(ink, (ESC * .35, 0), order=1) * (sil > .6))
    dentro = sil > .5
    cheio = dentro & (ink < .5)

    # ---------- volume: o corpo inflado a partir da silhueta, braços e pés a partir do traço ----------
    larg = min(w, h)
    ds = nd.distance_transform_edt(dentro).astype(np.float32)
    di = nd.distance_transform_edt(cheio).astype(np.float32)
    alto = infla(dentro) * .92 + infla(cheio) * .55
    alto = suave(alto, ESC * 1.6)
    gy, gx = np.gradient(alto)
    n = np.dstack([-gx * .95, -gy * .95, np.ones_like(gx)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    L = np.array((-.46, -.62, .64), np.float32)
    L /= np.linalg.norm(L)
    luz = np.clip((n @ L + .55) / 1.55, 0, 1)

    # oclusão: junto do traço, no chão e debaixo dos braços
    ao = 1 - .16 * np.exp(-di / (larg * .024))
    yy = np.linspace(0, 1, h, dtype=np.float32)[:, None]
    ao = ao * (1 - .15 * np.clip((yy - .80) / .2, 0, 1))
    luz = np.clip(.04 + luz * ao * 1.02 - .02 * np.clip((yy - .35) * 2, 0, 1), 0, 1)
    cor = np.dstack([np.interp(luz, RAMPA_X, RAMPA[:, i]) for i in range(3)]).astype(np.float32)

    def mistura(m, rgb):
        nonlocal cor
        cor = cor * (1 - m[..., None]) + np.array(rgb, np.float32) * m[..., None]

    # barriga mais clara
    if P['barriga']:
        e = elipse(w, h, *P['barriga'])
        mistura(np.clip((1.15 - e) / .45, 0, 1) * .5 * cheio, (214, 235, 255))
    # pelo
    esc, cla = pelos(w, h, P, cheio & (di > ESC * 2.2), rng, ESC)
    cor = cor - (esc * cheio)[..., None] * np.array((30, 30, 22), np.float32) * .8
    mistura(cla * cheio * .42 * np.clip(luz * 1.3, 0, 1), (244, 251, 255))
    # orelhas por dentro
    for tri in P['orelhas']:
        m = poligono(w, h, tri, ESC * 1.5) * cheio
        mistura(m * .82, ROSA)
        cor -= (poligono(w, h, tri, ESC * 3.4) * cheio * (1 - m))[..., None] * 8
    # bochechas
    for bx, by in P['bochechas']:
        mistura(np.clip(1 - elipse(w, h, bx, by, .075, .045), 0, 1) ** 1.3 * cheio * .55, ROSA)
    # luz de recorte lilás do lado de baixo à direita e brilho no alto da cabeça
    rim = np.exp(-ds / (larg * .045)) * np.clip(n[..., 0] * .9 + n[..., 1] * .35, 0, 1)
    mistura(np.clip(rim * 1.25, 0, .7) * cheio, (226, 196, 255))
    e = elipse(w, h, P['rosto'][0] - .12, P['rosto'][1] - .15, .15, .075)
    mistura(np.clip(1 - e, 0, 1) ** 1.5 * .38 * cheio, (255, 255, 255))
    # grão finíssimo para não ficar plástico
    g = suave(rng.standard_normal((h, w)), ESC * .35)
    cor = cor + (g / g.std() * 2.2)[..., None]
    cor = np.clip(cor, 0, 255)
    cor[..., 2] = np.maximum(cor[..., 2], 150)

    # traço por cima
    out = cor * (1 - ink[..., None]) + INK * ink[..., None]

    # brilho nos olhos redondos
    rot, _ = nd.label(ink > .5)
    for u, v in P['olhos']:
        x, y = int(u * w), int(v * h)
        jan = rot[max(0, y - 8 * ESC):y + 8 * ESC, max(0, x - 8 * ESC):x + 8 * ESC]
        ids = [i for i in np.unique(jan) if i]
        if not ids:
            continue
        cand = min(ids, key=lambda i: (rot == i).sum())
        oy, ox = np.nonzero(rot == cand)
        if len(ox) > (14 * ESC) ** 2:
            continue
        cx, cy, raio = ox.mean(), oy.mean(), np.sqrt(len(ox) / np.pi)
        for dx, dy, k, f in ((-.28, -.32, .36, 1.0), (.3, .34, .17, .75)):
            d = np.hypot(*np.meshgrid(np.arange(w) - (cx + dx * raio), np.arange(h) - (cy + dy * raio)))
            m = np.clip((raio * k - d) / (ESC * .6) + .5, 0, 1) * f
            out = out * (1 - m[..., None]) + 255 * m[..., None]

    # redução com alfa pré-multiplicado
    sw, sh = w0 * escala_saida, h0 * escala_saida
    canais = [out[..., i] * sil for i in range(3)] + [sil * 255]
    peq = np.dstack([np.asarray(Image.fromarray(c.astype(np.float32), 'F').resize((sw, sh), Image.LANCZOS)) for c in canais])
    al = np.clip(peq[..., 3], 0, 255)
    rgb = np.clip(peq[..., :3] / np.maximum(al / 255, 1e-3)[..., None], 0, 255)
    rgb[al < 2] = 0
    return Image.fromarray((np.dstack([rgb, al]) + .5).astype(np.uint8), 'RGBA')


def base(nome):
    return Image.open(os.path.join(AQUI, 'base', nome + ('.png' if nome == 'jogo' else '.webp')))


def webp(img):
    b = io.BytesIO()
    img.save(b, 'WEBP', quality=92, method=6, alpha_quality=100)
    return b.getvalue()


if __name__ == '__main__':
    arte = {n: pinta(n, base(n)) for n in POSES}
    if '--folha' in sys.argv:
        tela = Image.new('RGBA', (sum(a.width + 40 for a in arte.values()), 520), (74, 58, 99, 255))
        x = 20
        for a_ in arte.values():
            tela.alpha_composite(a_, (x, 20))
            x += a_.width + 40
        tela.save(sys.argv[sys.argv.index('--folha') + 1])
        sys.exit()
    for n in ('frente', 'lado', 'costas'):
        open(os.path.join(REPO, 'assets', 'perseus-%s.webp' % n), 'wb').write(webp(arte[n]))
    p = os.path.join(REPO, 'js', '15-assets-perseus-img.js')
    s = open(p, encoding='utf-8', newline='').read()
    uri = 'data:image/webp;base64,' + base64.b64encode(webp(arte['jogo'])).decode()
    s, q = re.subn(r"PERSEUS_IMG='[^']*'", "PERSEUS_IMG='%s'" % uri, s)
    assert q == 1
    open(p, 'w', encoding='utf-8', newline='').write(s)
    print({n: len(webp(a_)) for n, a_ in arte.items()}, len(s))
