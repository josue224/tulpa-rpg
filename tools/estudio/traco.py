"""Traçador de raios em numpy para a arte da Vigília das Formas.

Toda primitiva é um sólido unitário (esfera, caixa, cilindro, cone) levado ao mundo por uma matriz;
o raio é levado ao espaço local e a interseção é analítica, então o custo é um passe por primitiva.
Luz de ponto com sombra suave, oclusão de ambiente, brilho, materiais com textura por ruído e névoa.
"""
import numpy as np

F = np.float32


# ---------------- ruído ----------------
def _hash(ix, iy, iz):
    h = (ix * 374761393 + iy * 668265263 + iz * 2147483647) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFF).astype(F) / 65535


def ruido(p, esc=1.0):
    q = p * esc
    i = np.floor(q).astype(np.int64)
    f = (q - i).astype(F)
    f = f * f * (3 - 2 * f)
    r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[:, 0] if dx else 1 - f[:, 0]) * (f[:, 1] if dy else 1 - f[:, 1]) * (f[:, 2] if dz else 1 - f[:, 2])
                r = r + w * _hash(i[:, 0] + dx, i[:, 1] + dy, i[:, 2] + dz)
    return r


def fbm(p, esc=1.0, n=3):
    s, a = 0, .5
    for k in range(n):
        s = s + a * ruido(p, esc * 2 ** k)
        a *= .5
    return s / (1 - .5 ** n)


# ---------------- materiais ----------------
class Mat:
    def __init__(self, cor, spec=.08, brilho=20, emis=0.0, tex=None, esc=1.0, cor2=None, rug=0.0, metal=0.0):
        self.cor = np.array(cor, F) / 255
        self.cor2 = self.cor * .6 if cor2 is None else np.array(cor2, F) / 255
        self.spec, self.brilho, self.emis, self.tex, self.esc, self.rug, self.metal = spec, brilho, emis, tex, esc, rug, metal

    def albedo(self, p):
        n = len(p)
        c = np.repeat(self.cor[None], n, 0)
        t, e = self.tex, self.esc
        if t is None:
            return c
        if t == 'ruido':
            m = fbm(p, e)
        elif t == 'pelo':
            m = np.clip((fbm(p, e, 2) - .5) * 2.2 + .5, 0, 1) * .7
        elif t == 'madeira':
            tab = np.floor(p[:, 0] * e)
            veio = ruido(p * np.array([9, 9, .7], F), e)
            m = np.clip(veio * .8 + _hash(tab.astype(np.int64), tab.astype(np.int64) * 0, tab.astype(np.int64) * 0) * .5 - .2, 0, 1)
            junta = np.abs(p[:, 0] * e - tab - .5) > .47
            m = np.where(junta, 1.6, m)
        elif t == 'ladrilho':
            a = (np.floor(p[:, 0] * e) + np.floor(p[:, 2] * e)).astype(np.int64) & 1
            m = a.astype(F) * .9 + fbm(p, e * 5) * .35 - .1
            junta = (np.abs((p[:, 0] * e) % 1 - .5) > .485) | (np.abs((p[:, 2] * e) % 1 - .5) > .485)
            m = np.where(junta, 1.3, m)
        elif t == 'tijolo':
            lin = np.floor(p[:, 1] * e * 2)
            u = (p[:, 0] + p[:, 2]) * e + (lin % 2) * .5
            junta = (np.abs((p[:, 1] * e * 2) % 1 - .5) > .43) | (np.abs(u % 1 - .5) > .46)
            m = np.where(junta, 1.5, fbm(p, e * 4))
        elif t == 'listra':
            m = ((np.floor((p[:, 0] + p[:, 2]) * e).astype(np.int64) & 1)).astype(F)
        elif t == 'reboco':
            m = np.clip(fbm(p, e, 4) * 1.4 - .25, 0, 1)
            m = m + np.clip((fbm(p, e * .35, 2) - .55) * 4, 0, 1) * .5
        else:
            m = np.zeros(n, F)
        m = m[:, None]
        return np.clip(c * (1 - m) + self.cor2[None] * m, 0, 1)


# ---------------- primitivas ----------------
def rot(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = np.cos(rx), np.sin(rx), np.cos(ry), np.sin(ry), np.cos(rz), np.sin(rz)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Y @ X @ Z


class Prim:
    def __init__(self, tipo, c, s, mat, r=None, sombra=True):
        self.tipo, self.mat, self.sombra = tipo, mat, sombra
        self.c = np.array(c, float)
        R = np.eye(3) if r is None else r
        self.M = R @ np.diag(s)
        self.Mi = np.linalg.inv(self.M)
        self.raio = float(np.linalg.norm(s)) if tipo != 'e' else float(max(s))

    def girar(self, R, pivo, desl):
        """gira em torno de um pivô e desloca (para montar personagens em qualquer lugar)"""
        self.c = R @ (self.c - pivo) + pivo + desl
        self.M = R @ self.M
        self.Mi = np.linalg.inv(self.M)
        return self

    def corta(self, o, d):
        """o, d: (N,3) float32. devolve (t, normal local) com t=inf onde não bate"""
        Mi = self.Mi.astype(F)
        lo = (o - self.c.astype(F)) @ Mi.T
        ld = d @ Mi.T
        n = len(o)
        inf = np.full(n, np.inf, F)
        if self.tipo == 'e':
            a = np.einsum('ij,ij->i', ld, ld)
            b = np.einsum('ij,ij->i', lo, ld)
            cc = np.einsum('ij,ij->i', lo, lo) - 1
            disc = b * b - a * cc
            ok = disc > 0
            sq = np.sqrt(np.where(ok, disc, 0))
            t0 = (-b - sq) / a
            t1 = (-b + sq) / a
            t = np.where(ok & (t0 > 1e-3), t0, np.where(ok & (t1 > 1e-3), t1, inf))
            hp = lo + ld * np.where(np.isfinite(t), t, 0)[:, None]
            return t, hp
        if self.tipo == 'b':
            with np.errstate(divide='ignore'):
                inv = 1 / np.where(np.abs(ld) < 1e-9, 1e-9, ld)
            a = (-1 - lo) * inv
            b = (1 - lo) * inv
            tn = np.minimum(a, b)
            tf = np.maximum(a, b)
            e, s = tn.max(1), tf.min(1)
            ok = s > np.maximum(e, 1e-3)
            t = np.where(ok, np.where(e > 1e-3, e, s), inf)
            hp = lo + ld * np.where(np.isfinite(t), t, 0)[:, None]
            ax = np.argmax(np.abs(hp), 1)
            nl = np.zeros_like(hp)
            i = np.arange(n)
            nl[i, ax] = np.sign(hp[i, ax])
            return t, nl
        # cilindro (topo = base) e cone (topo 0.0 no y=+1)
        cone = self.tipo == 'k'
        ox, oy, oz = lo[:, 0], lo[:, 1], lo[:, 2]
        dx, dy, dz = ld[:, 0], ld[:, 1], ld[:, 2]
        if cone:
            # raio = (1-y)/2
            h = (1 - oy) * .5
            dh = -dy * .5
            a = dx * dx + dz * dz - dh * dh
            b = ox * dx + oz * dz - h * dh
            cc = ox * ox + oz * oz - h * h
        else:
            a = dx * dx + dz * dz
            b = ox * dx + oz * dz
            cc = ox * ox + oz * oz - 1
        a = np.where(np.abs(a) < 1e-9, 1e-9, a)
        disc = b * b - a * cc
        t = inf.copy()
        nl = np.zeros_like(lo)
        ok = disc > 0
        sq = np.sqrt(np.where(ok, disc, 0))
        for tt in ((-b - sq) / a, (-b + sq) / a):
            y = oy + dy * tt
            v = ok & (tt > 1e-3) & (tt < t) & (np.abs(y) <= 1)
            if v.any():
                t = np.where(v, tt, t)
                px, pz = ox + dx * tt, oz + dz * tt
                ny = ((1 - y) * .25) if cone else np.zeros(n, F)
                nl[v] = np.stack([px, ny, pz], 1)[v]
        for ys in ((-1,) if cone else (-1, 1)):
            with np.errstate(divide='ignore', invalid='ignore'):
                tt = (ys - oy) / np.where(np.abs(dy) < 1e-9, 1e-9, dy)
            px, pz = ox + dx * tt, oz + dz * tt
            v = (tt > 1e-3) & (tt < t) & (px * px + pz * pz <= 1)
            if v.any():
                t = np.where(v, tt, t)
                nl[v] = (0, ys, 0)
        return t, nl


def esf(c, r, m, **k):
    return Prim('e', c, (r, r, r), m, **k)


def eli(c, s, m, r=None, **k):
    return Prim('e', c, s, m, r, **k)


def cx(c, s, m, r=None, **k):
    return Prim('b', c, s, m, r, **k)


def cil(c, rx, h, m, r=None, rz=None, **k):
    return Prim('c', c, (rx, h / 2, rx if rz is None else rz), m, r, **k)


def cone(c, rx, h, m, r=None, **k):
    return Prim('k', c, (rx, h / 2, rx), m, r, **k)


def tubo(a, b, r, m, pontas=True):
    """segmento redondo de a até b (cilindro orientado com esferas nas pontas)"""
    a, b = np.array(a, float), np.array(b, float)
    v = b - a
    L = np.linalg.norm(v)
    y = v / L
    x = np.cross([0, 0, 1] if abs(y[2]) < .9 else [1, 0, 0], y)
    x /= np.linalg.norm(x)
    z = np.cross(x, y)
    R = np.stack([x, y, z], 1)
    l = [Prim('c', (a + b) / 2, (r, L / 2, r), m, R)]
    if pontas:
        l += [esf(a, r, m), esf(b, r, m)]
    return l


# ---------------- luz, câmera, render ----------------
class Luz:
    def __init__(self, p, cor, forca, raio=.15, alvo=None, angulo=None, alcance=30):
        self.p = np.array(p, float)
        self.cor = np.array(cor, F) / 255
        self.forca, self.raio, self.alcance = forca, raio, alcance
        self.dir = None
        if alvo is not None:
            d = np.array(alvo, float) - self.p
            self.dir = (d / np.linalg.norm(d)).astype(F)
            self.cos = np.cos(np.radians(angulo or 35))


class Camera:
    def __init__(self, pos, alvo, larg, alt, hfov=70, cy=None):
        self.pos = np.array(pos, float)
        fw = np.array(alvo, float) - self.pos
        fw /= np.linalg.norm(fw)
        rt = np.cross(fw, [0, 1, 0])
        rt /= np.linalg.norm(rt)
        up = np.cross(rt, fw)
        self.fw, self.rt, self.up = fw, rt, up
        self.W, self.H = larg, alt
        self.f = (larg / 2) / np.tan(np.radians(hfov) / 2)
        self.cx, self.cy = larg / 2, alt / 2 if cy is None else cy

    def projeta(self, p):
        v = np.array(p, float) - self.pos
        z = v @ self.fw
        return [float(self.cx + self.f * (v @ self.rt) / z), float(self.cy - self.f * (v @ self.up) / z), float(z)]

    def raios(self, ss):
        W, H = int(self.W * ss), int(self.H * ss)
        x = (np.arange(W) + .5) / ss - self.cx
        y = self.cy - (np.arange(H) + .5) / ss
        X, Y = np.meshgrid(x.astype(F), y.astype(F))
        d = (self.fw.astype(F) * self.f + self.rt.astype(F) * X[..., None] + self.up.astype(F) * Y[..., None]).reshape(-1, 3).astype(F)
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        o = np.repeat(self.pos.astype(F)[None], len(d), 0)
        return o, d, W, H


def _perto(cena, o, d):
    n = len(o)
    t = np.full(n, np.inf, F)
    idx = np.full(n, -1, np.int32)
    nl = np.zeros((n, 3), F)
    for k, p in enumerate(cena):
        # descarta pelo volume envolvente antes da conta cara
        oc = p.c.astype(F) - o
        b = np.einsum('ij,ij->i', oc, d)
        d2 = np.einsum('ij,ij->i', oc, oc) - b * b
        r = p.raio * 1.01
        cand = np.nonzero((d2 <= r * r) & (b > -r) & (b - r < t))[0]
        if not len(cand):
            continue
        tt, nn = p.corta(o[cand], d[cand])
        m = tt < t[cand]
        if m.any():
            j = cand[m]
            t[j] = tt[m]
            idx[j] = k
            nl[j] = nn[m]
    return t, idx, nl


def _tapado(cena, o, d, dist):
    n = len(o)
    livre = np.ones(n, bool)
    for p in cena:
        if not p.sombra or p.mat.emis > 0:
            continue
        v = np.nonzero(livre)[0]
        if not len(v):
            break
        oc = p.c.astype(F) - o[v]
        b = np.einsum('ij,ij->i', oc, d[v])
        d2 = np.einsum('ij,ij->i', oc, oc) - b * b
        r = p.raio * 1.01
        cand = v[(d2 <= r * r) & (b > -r) & (b - r < dist[v])]
        if not len(cand):
            continue
        tt, _ = p.corta(o[cand], d[cand])
        livre[cand[tt < dist[cand]]] = False
    return ~livre


def render(cena, cam, luzes, amb=(40, 42, 55), fundo=(0, 0, 0), ss=1.5, ao=6, amostras=3, nevoa=(None, 0), alfa=False, semente=1, expo=1.0):
    """devolve uint8 (H,W,3) ou (H,W,4) quando alfa=True"""
    rng = np.random.default_rng(semente)
    o, d, W, H = cam.raios(ss)
    N = len(o)
    cor = np.repeat((np.array(fundo, F) / 255)[None], N, 0)
    t, idx, nl = _perto(cena, o, d)
    hit = np.nonzero(idx >= 0)[0]
    if len(hit):
        P = o[hit] + d[hit] * t[hit, None]
        Nw = np.zeros_like(P)
        alb = np.zeros_like(P)
        spec = np.zeros(len(hit), F)
        bri = np.ones(len(hit), F)
        emis = np.zeros(len(hit), F)
        metal = np.zeros(len(hit), F)
        for k, p in enumerate(cena):
            m = np.nonzero(idx[hit] == k)[0]
            if not len(m):
                continue
            nn = nl[hit[m]] @ p.Mi.astype(F)
            nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9
            mat = p.mat
            if mat.rug:
                q = P[m]
                nn = nn + mat.rug * np.stack([ruido(q + o_, mat.esc * 6) - .5 for o_ in (0, 17.3, 41.7)], 1)
                nn /= np.linalg.norm(nn, axis=1, keepdims=True)
            Nw[m] = nn
            alb[m] = mat.albedo(P[m])
            spec[m], bri[m], emis[m], metal[m] = mat.spec, mat.brilho, mat.emis, mat.metal
        V = -d[hit]
        vira = np.einsum('ij,ij->i', Nw, V) < 0
        Nw[vira] *= -1
        S = P + Nw * 2e-3
        # oclusão de ambiente
        oc = np.zeros(len(hit), F)
        for _ in range(ao):
            r = rng.standard_normal((len(hit), 3)).astype(F)
            r /= np.linalg.norm(r, axis=1, keepdims=True)
            r = r + Nw
            r /= np.linalg.norm(r, axis=1, keepdims=True) + 1e-9
            oc += _tapado(cena, S, r, np.full(len(hit), .55, F))
        ao_f = 1 - (oc / max(1, ao)) * .85
        ceu = .75 + .25 * Nw[:, 1]
        luz_d = (np.array(amb, F) / 255)[None] * (ao_f * ceu)[:, None]
        luz_s = np.zeros_like(P)
        for L in luzes:
            vl = L.p.astype(F) - S
            dist = np.linalg.norm(vl, axis=1)
            l = vl / dist[:, None]
            ndl = np.einsum('ij,ij->i', Nw, l)
            att = L.forca / (1 + (dist * 3.2 / L.alcance * 3) ** 2)
            if L.dir is not None:
                c = -(l @ L.dir)
                att = att * np.clip((c - L.cos) / (1 - L.cos) * 2.5, 0, 1)
            m = np.nonzero((ndl > 0) & (att > .004))[0]
            if not len(m):
                continue
            vis = np.zeros(len(m), F)
            na = amostras if L.raio else 1
            for _ in range(na):
                j = rng.standard_normal((len(m), 3)).astype(F) * L.raio * .6
                v2 = vl[m] + j
                d2 = np.linalg.norm(v2, axis=1)
                vis += ~_tapado(cena, S[m], v2 / d2[:, None], d2)
            vis /= na
            e = (att[m] * vis)[:, None] * L.cor[None]
            luz_d[m] += e * ndl[m, None]
            h = l[m] + V[m]
            h /= np.linalg.norm(h, axis=1, keepdims=True) + 1e-9
            luz_s[m] += e * (spec[m] * np.clip(np.einsum('ij,ij->i', Nw[m], h), 0, 1) ** bri[m])[:, None]
        c = alb * luz_d * (1 - metal[:, None] * .55) + luz_s * (1 - metal[:, None] + metal[:, None] * alb * 3)
        c = np.where(emis[:, None] > 0, alb * emis[:, None], c)
        if nevoa[0] is not None:
            f = (1 - np.exp(-t[hit] * nevoa[1]))[:, None]
            c = c * (1 - f) + (np.array(nevoa[0], F) / 255)[None] * f
        cor[hit] = c
    # tom de filme
    cor = cor * expo
    cor = np.clip(cor * (2.51 * cor + .03) / (cor * (2.43 * cor + .59) + .14), 0, 1) ** (1 / 1.9)
    img = cor.reshape(H, W, 3)
    if alfa:
        a = (idx >= 0).reshape(H, W).astype(F)
        img = np.dstack([img * a[..., None], a])
    # reduz a amostragem
    from PIL import Image
    canais = [np.array(Image.fromarray(img[..., i].astype(F), 'F').resize((cam.W, cam.H), Image.BOX)) for i in range(img.shape[2])]
    out = np.stack(canais, 2)
    if alfa:
        a = np.clip(out[..., 3:], 0, 1)
        out = np.dstack([np.clip(out[..., :3] / np.maximum(a, 1e-4), 0, 1), a[..., 0]])
    return (np.clip(out, 0, 1) * 255 + .5).astype(np.uint8)


def brilho_halo(img, limiar=200, raio=9, forca=.6):
    """espalha a luz dos pontos muito claros (lâmpadas e olhos)"""
    from PIL import Image, ImageFilter
    rgb = img[..., :3].astype(F)
    q = np.where(rgb.max(2, keepdims=True) > limiar, rgb, 0)
    g = np.array(Image.fromarray(q.astype(np.uint8)).filter(ImageFilter.GaussianBlur(raio))).astype(F)
    out = img.copy()
    out[..., :3] = np.clip(rgb + g * forca * 2, 0, 255)
    if img.shape[2] == 4:
        out[..., 3] = np.maximum(img[..., 3], np.clip(g.max(2) * forca * 3, 0, 255)).astype(np.uint8)
    return out
