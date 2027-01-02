"""Pintura 2D com volume (numpy + PIL), para cenários em camadas e peças pequenas.

Uma Tela é RGBA em float, desenhada em SS vezes o tamanho final. Cada forma é
uma máscara pintada com luz de cima-esquerda (relevo tirado da própria máscara),
sombra embaixo e grão. Com `ciclo=True` a tela repete na horizontal sem emenda.
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RNG = np.random.default_rng(7)


def cor(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def mix(a, b, k):
    a = cor(a) if isinstance(a, str) else a
    b = cor(b) if isinstance(b, str) else b
    return a * (1 - k) + b * k


def ruido(w, h, cel, oit=4):
    """ruído de valor 0..1 que repete na horizontal"""
    out = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(oit):
        c = max(2, cel >> o)
        nx, ny = max(2, w // c), max(2, h // c + 2)
        g = RNG.random((ny, nx)).astype(np.float32)
        g = np.concatenate([g, g[:, :1]], 1)
        xs, ys = np.linspace(0, nx, w, endpoint=False), np.linspace(0, ny - 1.001, h)
        x0, y0 = xs.astype(int), ys.astype(int)
        fx, fy = (xs - x0)[None, :], (ys - y0)[:, None]
        fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
        a, b = g[y0][:, x0], g[y0][:, x0 + 1]
        c_, d = g[y0 + 1][:, x0], g[y0 + 1][:, x0 + 1]
        out += ((a * (1 - fx) + b * fx) * (1 - fy) + (c_ * (1 - fx) + d * fx) * fy).astype(np.float32) * amp
        tot += amp
        amp *= .55
    return out / tot


class Tela:
    def __init__(self, w, h, ss=2, ciclo=False):
        self.w, self.h, self.ss, self.ciclo = w, h, ss, ciclo
        self.W, self.H = w * ss, h * ss
        self.rgb = np.zeros((self.H, self.W, 3), np.float32)
        self.a = np.zeros((self.H, self.W), np.float32)

    # ---------- máscaras (coordenadas finais) ----------
    def mascara(self, f):
        """f(d, s): desenha com ImageDraw; s = fator de escala"""
        s = self.ss
        im = Image.new('L', (self.W, self.H), 0)
        d = ImageDraw.Draw(im)
        if not self.ciclo:
            f(d, _Pincel(d, s, 0))
        else:
            for dx in (-self.w, 0, self.w):
                f(d, _Pincel(d, s, dx))
        return np.asarray(im, np.float32) / 255

    def _borra(self, m, r):
        r = max(.5, r * self.ss)
        if self.ciclo:
            p = int(r * 3) + 1
            m = np.concatenate([m[:, -p:], m, m[:, :p]], 1)
        im = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))
        out = np.asarray(im, np.float32) / 255
        return out[:, p:-p] if self.ciclo else out

    def _caixa(self, m, folga=0):
        """recorte onde a máscara existe (a tela inteira custa caro a cada forma)"""
        ys = np.where(m.max(1) > .002)[0]
        if not len(ys):
            return None
        xs = np.where(m.max(0) > .002)[0]
        return (slice(max(0, ys[0] - folga), min(self.H, ys[-1] + 1 + folga)),
                slice(max(0, xs[0] - folga), min(self.W, xs[-1] + 1 + folga)))

    def _poe(self, cx, m, rgb, alfa):
        a = (m * alfa)[..., None]
        atras = self.a[cx]
        na = a[..., 0] + atras * (1 - a[..., 0])
        self.rgb[cx] = (rgb * a + self.rgb[cx] * atras[..., None] * (1 - a)) / np.maximum(na, 1e-5)[..., None]
        self.a[cx] = na

    def poe(self, m, rgb, alfa=1.0):
        """compõe uma cor (ou imagem) sobre a tela pela máscara"""
        cx = self._caixa(m)
        if cx is None:
            return
        rgb = np.asarray(rgb, np.float32)
        self._poe(cx, m[cx], rgb[cx] if rgb.shape[:2] == m.shape else rgb, alfa)

    # ---------- pintura ----------
    def forma(self, f, c1, c2=None, relevo=3.0, luz=.35, sombra=.35, grao=.08, cel=24, alfa=1.0, borda=0.0, cborda='#000000'):
        """forma com volume: c1 em cima, c2 embaixo; relevo = largura do chanfro em px"""
        m = self.mascara(f) if callable(f) else f
        ys = np.where(m.max(1) > .02)[0]
        if not len(ys):
            return m
        y0, y1 = ys[0], ys[-1] + 1
        folga = int(max(relevo, borda) * self.ss * 4) + 3
        cx = self._caixa(m, folga)
        if self.ciclo and (cx[1].start == 0 or cx[1].stop == self.W):
            cx = (cx[0], slice(0, self.W))          # dá a volta: o borrão precisa da largura toda
        rec = m[cx]
        alt, lar = rec.shape
        t = np.clip((np.arange(cx[0].start, cx[0].stop) - y0) / max(1, y1 - y0), 0, 1)[:, None, None]
        rgb = cor(c1) * (1 - t) + cor(c2 or c1) * t
        rgb = np.broadcast_to(rgb, (alt, lar, 3)).copy()
        if relevo:
            b = self._borra(rec, relevo)
            gy, gx = np.gradient(b)
            k = np.clip((gy * .8 + gx * .6) * relevo * self.ss * 2.2, -1, 1) * rec
            rgb += (np.clip(k, 0, 1) * luz)[..., None] * (1 - rgb)
            rgb *= 1 - (np.clip(-k, 0, 1) * sombra)[..., None]
        if grao:
            n = ruido(self.W, self.H, cel * self.ss)[cx] - .5
            rgb *= 1 + n[..., None] * grao * 2
        if borda:
            anel = np.clip(self._borra(rec, borda) * 2.2, 0, 1)
            self._poe(cx, anel, cor(cborda), alfa)
        self._poe(cx, rec, np.clip(rgb, 0, 1), alfa)
        return m

    def brilho(self, x, y, r, c, a=.8, rx=1.0, ry=1.0):
        s = self.ss
        Y, X = np.mgrid[0:self.H, 0:self.W].astype(np.float32)
        d = None
        for dx in ((-self.w, 0, self.w) if self.ciclo else (0,)):
            v = np.hypot((X - (x + dx) * s) / rx, (Y - y * s) / ry) / (r * s)
            d = v if d is None else np.minimum(d, v)
        self.poe(np.clip(1 - d, 0, 1) ** 2, cor(c), a)

    def ceu(self, cores):
        t = np.linspace(0, 1, self.H)
        p = np.linspace(0, 1, len(cores))
        g = np.stack([np.interp(t, p, [cor(c)[i] for c in cores]) for i in range(3)], -1)
        self.rgb = np.broadcast_to(g[:, None, :], (self.H, self.W, 3)).astype(np.float32).copy()
        self.a[:] = 1

    def nuvens(self, c, y0, y1, dens=.5, a=.8, cel=160, sombra=None):
        n = ruido(self.W, self.H, cel * self.ss, 5)
        n2 = np.roll(n, -6 * self.ss, 0)
        yy = np.linspace(0, self.h, self.H)[:, None]
        faixa = np.clip(1 - np.abs(yy - (y0 + y1) / 2) / ((y1 - y0) / 2), 0, 1)
        m = np.clip((n - (1 - dens)) * 4, 0, 1) * np.clip(faixa * 1.6, 0, 1)
        if sombra:
            k = np.clip((n - n2) * 14 + .5, 0, 1)[..., None]
            self.poe(m, cor(sombra) * (1 - k) + cor(c) * k, a)
        else:
            self.poe(m, cor(c), a)

    def neblina(self, c, y0, a0=0.0, a1=.6):
        """véu que cresce de y0 até o pé, só sobre o que já está pintado"""
        yy = np.linspace(0, self.h, self.H)[:, None]
        t = np.clip((yy - y0) / max(1, self.h - y0), 0, 1)
        k = ((a0 + (a1 - a0) * t) * (yy >= y0))[..., None]
        self.rgb = self.rgb * (1 - k) + cor(c) * k

    def imagem(self):
        d = np.dstack([np.clip(self.rgb, 0, 1), np.clip(self.a, 0, 1)])
        im = Image.fromarray((d * 255 + .5).astype(np.uint8), 'RGBA')
        return im.resize((self.w, self.h), Image.LANCZOS) if self.ss > 1 else im

    def salva(self, pasta, nome, q=84):
        os.makedirs(pasta, exist_ok=True)
        self.imagem().save(os.path.join(pasta, nome + '.webp'), 'WEBP', quality=q, method=5)


class _Pincel:
    """ImageDraw em coordenadas finais, com deslocamento (para repetir na horizontal)"""
    def __init__(self, d, s, dx):
        self.d, self.s, self.dx = d, s, dx

    def P(self, pts):
        return [((x + self.dx) * self.s, y * self.s) for x, y in pts]

    def poli(self, pts, v=255):
        self.d.polygon(self.P(pts), fill=v)

    def ret(self, x, y, w, h, r=0, v=255):
        (a, b), (c, e) = self.P([(x, y), (x + w, y + h)])
        self.d.rounded_rectangle([a, b, c, e], radius=r * self.s, fill=v)

    def oval(self, x, y, rx, ry=None, v=255):
        ry = rx if ry is None else ry
        (a, b), (c, e) = self.P([(x - rx, y - ry), (x + rx, y + ry)])
        self.d.ellipse([a, b, c, e], fill=v)

    def linha(self, pts, w, v=255):
        self.d.line(self.P(pts), fill=v, width=max(1, int(w * self.s)), joint='curve')
        for x, y in (pts[0], pts[-1]):
            self.oval(x, y, w / 2, v=v)
