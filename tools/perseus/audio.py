"""Voz do Perseus (miados por humor, trinado e passos de patinha) -> assets/perseus/som/*.webm + .m4a

    python tools/perseus/audio.py

Síntese própria: cada miado é uma soma de harmônicos cuja força segue os formantes da boca
passando por "m-i-a-u". Depois de mudar um som, suba VERSAO em js/60zzz-perseus-voz.js.
"""
import os, sys, tempfile
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from som import SR, t, env, filtro, ruido, reverb, pos, grava_wav, codifica  # noqa: E402

SAIDA = os.path.join(AQUI, '..', '..', 'assets', 'perseus', 'som')


def curva(pontos, n):
    x, y = zip(*pontos)
    return np.interp(np.linspace(0, 1, n), x, y)


def miado(d, f0, f1, f2, forca, sopro=.02, vib=(6.0, .012), rouco=0.0, trilo=0.0):
    n = int(d * SR)
    base = curva(f0, n) * (1 + vib[1] * np.sin(2 * np.pi * vib[0] * t(d)[:n]) * curva([(0, 0), (.4, 1), (1, 1)], n))
    F = [curva(f1, n), curva(f2, n), np.full(n, 3600.0)]
    larg, peso = (210, 330, 600), (1.0, .7, .22)
    fase = 2 * np.pi * np.cumsum(base) / SR
    y = np.zeros(n)
    for h in range(1, 18):
        fh = base * h
        ganho = sum(p * np.exp(-((fh - f) / b) ** 2) for f, b, p in zip(F, larg, peso)) + .05 / h
        ganho *= (fh < 9000) / h ** .35
        y += ganho * np.sin(fase * h + h * .7)
    if rouco:
        y *= 1 + rouco * np.sign(np.sin(fase * .5)) * .6 + rouco * ruido(d, 20, 90)[:n] * 3
    if trilo:
        y *= 1 - trilo * (.5 + .5 * np.sin(2 * np.pi * 27 * t(d)[:n])) ** 2
    ar = ruido(d, 1800, 7000)[:n]
    y += ar / (np.abs(ar).max() + 1e-9) * sopro * 3
    y *= curva(forca, n) * env(n, .008, .04)
    return y / (np.abs(y).max() + 1e-9)


def passo(k):
    d = .09
    x = t(d)
    baque = np.sin(2 * np.pi * (150 - k * 14) * x * (1 - x * 3)) * np.exp(-x * 60)
    fofo = ruido(d, 200, 1500 + k * 220) * np.exp(-x * 75)
    unha = ruido(d, 3500, 8000) * np.exp(-x * 260) * .25
    y = baque * .7 + fofo * 1.6 + unha
    return y / np.abs(y).max() * env(len(y), .002, .02)


SONS = {
    'feliz': (miado(.46, [(0, 620), (.35, 860), (1, 640)], [(0, 350), (.35, 900), (1, 550)], [(0, 2500), (.4, 1900), (1, 1100)],
                    [(0, .2), (.12, .7), (.4, 1), (.8, .5), (1, 0)]), .55),
    'triste': (miado(.80, [(0, 640), (.2, 690), (1, 420)], [(0, 380), (.3, 780), (1, 420)], [(0, 2200), (.35, 1600), (1, 850)],
                     [(0, .1), (.15, .8), (.35, 1), (.75, .45), (1, 0)], sopro=.035, vib=(5.0, .03)), .48),
    'bravo': (miado(.62, [(0, 330), (.4, 470), (1, 300)], [(0, 420), (.45, 950), (1, 500)], [(0, 1500), (.45, 1700), (1, 950)],
                    [(0, .3), (.2, .8), (.55, 1), (1, 0)], sopro=.06, rouco=.45, trilo=.35), .5),
    'surpreso': (miado(.24, [(0, 620), (1, 1180)], [(0, 450), (1, 900)], [(0, 2300), (1, 2100)],
                       [(0, .3), (.3, 1), (.8, .8), (1, 0)]), .5),
    'trinado': (miado(.34, [(0, 520), (1, 900)], [(0, 380), (1, 650)], [(0, 1700), (1, 2000)],
                      [(0, .4), (.4, 1), (1, 0)], trilo=.8, sopro=.03), .5),
    'carente': (miado(.58, [(0, 700), (.25, 920), (.55, 760), (1, 830)], [(0, 340), (.3, 850), (1, 600)], [(0, 2600), (.35, 1800), (1, 1250)],
                      [(0, .15), (.15, .9), (.45, .7), (.7, 1), (1, 0)], vib=(7.0, .018)), .5),
}
for k in range(4):
    SONS['passo%d' % k] = (passo(k), .35)


def pano(d, sobe):
    """farfalhar de tecido: ruído com a faixa subindo (vestir) ou descendo (tirar)"""
    n = int(d * SR)
    a, b = ruido(d, 500, 2200)[:n], ruido(d, 2200, 7500)[:n]
    m = np.linspace(0, 1, n) if sobe else np.linspace(1, 0, n)
    y = (a * (1 - m) + b * m) * np.sin(np.pi * np.linspace(0, 1, n)) ** 1.4
    y *= .7 + .3 * np.sin(2 * np.pi * 17 * t(d)[:n])
    return y / np.abs(y).max()


def sinos(notas, passo_s=.07, cauda=.5):
    y = np.zeros(int((passo_s * len(notas) + cauda) * SR))
    x = t(cauda)
    for i, f in enumerate(notas):
        s = sum(g * np.sin(2 * np.pi * f * k * x) * np.exp(-x * q) for k, g, q in ((1, 1, 9), (2.76, .4, 16), (5.4, .18, 26)))
        pos(y, s * env(len(x), .002, .03), i * passo_s, circular=False)
    return y / np.abs(y).max()


def junta(*partes):
    y = np.zeros(max(int(em * SR) + len(x) for x, em, g in partes))
    for x, em, g in partes:
        pos(y, x, em, g, circular=False)
    return y / np.abs(y).max()


def toque():
    x = t(.16)
    y = np.sin(2 * np.pi * 210 * x * (1 - x * 1.8)) * np.exp(-x * 28) + ruido(.16, 300, 1800) * np.exp(-x * 45) * 1.4
    return y / np.abs(y).max() * env(len(y), .002, .02)


TROCAS = {
    'vestir': (junta((pano(.3, True), 0, 1), (toque(), .22, .75)), .42),
    'chapeu': (junta((pano(.14, True), 0, .5), (toque(), .09, 1), (sinos([1319, 1760], .06, .3), .12, .28)), .45),
    'joia': (junta((sinos([1568, 2093, 2637], .055, .4), 0, 1), (toque(), 0, .25)), .36),
    'tirar': (pano(.26, False), .32),
    'brilho': (junta((pano(.24, True), 0, .45), (sinos([1047, 1319, 1568, 2093], .07, .55), .1, 1)), .4),
}
SONS.update(TROCAS)

os.makedirs(SAIDA, exist_ok=True)
tmp = tempfile.mkdtemp()
for nome, (x, pico) in SONS.items():
    if nome in TROCAS:
        x = reverb(x, .3, .1, 7000)
        x = x / np.abs(x).max()
    elif not nome.startswith('passo'):
        x = filtro(x, 250, 8500, 2)
        x = reverb(x, .35, .12, 5000)
        x = x / np.abs(x).max()
    wav = os.path.join(tmp, nome + '.wav')
    grava_wav(wav, x * pico)
    codifica(wav, nome, SAIDA)
    print(nome, round(len(x) / SR, 2), 's')
os.system('ffmpeg -y -loglevel error -i "%s" -i "%s" -i "%s" -filter_complex "[0][1][2]concat=n=3:v=0:a=1,showspectrumpic=s=900x300:legend=0:stop=9000" "%s"' % (
    os.path.join(tmp, 'feliz.wav'), os.path.join(tmp, 'triste.wav'), os.path.join(tmp, 'bravo.wav'), os.path.join(tmp, 'espectro.png')))
if len(sys.argv) > 1:
    import shutil
    shutil.copy(os.path.join(tmp, 'espectro.png'), sys.argv[1])
