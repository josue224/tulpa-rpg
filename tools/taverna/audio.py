"""Taverna do Perseus -> assets/taverna/som/*.webm + .m4a   (síntese própria)

    python tools/taverna/audio.py
Depois de mudar um som: python tools/estudio/versao.py taverna js/games/taverna-arte.js
"""
import os, sys, tempfile
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from som import SR, RNG, t, env, sweep, filtro, ruido, reverb, pos, hz, pente, corda, grava_wav, codifica  # noqa: E402

SAIDA = os.path.join(AQUI, '..', '..', 'assets', 'taverna', 'som')


def norm(x, pico):
    return x / (np.abs(x).max() + 1e-9) * pico


def sino(f, d, dec=6, parc=((1, 1), (2.76, .35), (5.4, .15))):
    return sum(a * np.sin(2 * np.pi * f * m * t(d)) * np.exp(-dec * m ** .5 * t(d)) for m, a in parc if f * m < SR / 2.2) * env(int(d * SR), .002, .03)


def toc(f, d=.09):
    return np.sin(sweep(f, f * .6, d)) * np.exp(-40 * t(d)) + ruido(d, 400, 3000) * np.exp(-120 * t(d)) * .5


def louca(y, quando, g=1.0):
    pos(y, sino(RNG.uniform(2100, 2700), .18, 26), quando, .6 * g, False)
    pos(y, sino(RNG.uniform(3300, 4100), .14, 34), quando + .02, .35 * g, False)
    pos(y, toc(500, .06), quando, .5 * g, False)


def porta():
    y = np.zeros(int(1.0 * SR))
    for i, n in enumerate(('E6', 'C#6', 'E6')):
        pos(y, sino(hz(n), .6, 7), i * .11, .7 - i * .12, False)
    return norm(reverb(y, 1.0, .3, 7000), .45)


def sentar():
    y = np.zeros(int(.4 * SR))
    pos(y, toc(190, .14), 0, 1, False)
    pos(y, toc(260, .1), .09, .6, False)
    return norm(reverb(y, .5, .18, 2500), .55)


def pedido():
    d = .35
    y = ruido(d, 1500, 6000) * np.interp(t(d), (0, .02, .1, .14, .2, .35), (0, .8, .1, .9, .1, 0))
    return norm(y, .3)


def sineta():
    y = np.zeros(int(1.2 * SR))
    pos(y, sino(1568, .9, 4.5), 0, 1, False)
    pos(y, sino(1568, .8, 5), .16, .7, False)
    return norm(reverb(y, 1.0, .25, 8000), .55)


def pegar():
    y = np.zeros(int(.35 * SR))
    louca(y, 0)
    return norm(y, .45)


def entregar():
    y = np.zeros(int(.9 * SR))
    louca(y, 0)
    for i, n in enumerate(('G5', 'C6', 'E6')):
        pos(y, sino(hz(n), .4, 9), .08 + i * .07, .55, False)
    return norm(reverb(y, .8, .25, 7000), .55)


def moeda():
    y = np.zeros(int(.8 * SR))
    for i in range(4):
        pos(y, sino(RNG.uniform(1900, 2300) * (1 + i * .16), .25, 16, ((1, 1), (2.32, .6), (3.6, .3))), i * .055, .8, False)
    return norm(reverb(y, .6, .2, 9000), .55)


def bravo():
    y = np.zeros(int(1.0 * SR))
    for i, f in enumerate((220, 196, 147)):
        g = sum(np.sin(2 * np.pi * f * k * t(.22)) / k for k in (1, 2, 3, 5)) * env(int(.22 * SR), .01, .1)
        pos(y, g, i * .16, .8, False)
    pos(y, toc(130, .2), .48, 1.2, False)
    return norm(reverb(y, .7, .2, 2500), .55)


def nao():
    y = np.zeros(int(.3 * SR))
    pos(y, toc(170, .1), 0, 1, False)
    pos(y, toc(140, .12), .1, 1, False)
    return norm(y, .45)


def compra():
    y = np.zeros(int(1.0 * SR))
    pos(y, moeda(), 0, .8, False)
    for i, n in enumerate(('C5', 'E5', 'G5', 'C6')):
        pos(y, pente(n, .6), .1 + i * .07, .5, False)
    return norm(reverb(y, 1.0, .3, 6000), .55)


def abre():
    y = np.zeros(int(1.6 * SR))
    for i, n in enumerate(('G4', 'C5', 'E5', 'G5')):
        pos(y, corda(n, .9, .35), i * .09, .6, False)
        pos(y, sino(hz(n) * 2, .5, 9), i * .09, .25, False)
    return norm(reverb(y, 1.4, .32, 5000), .55)


def vence():
    y = np.zeros(int(2.4 * SR))
    for i, n in enumerate(('C5', 'E5', 'G5', 'C6', 'A5', 'C6')):
        pos(y, sino(hz(n), .8, 4.5), i * .14, .7, False)
        pos(y, corda(n, .8, .35), i * .14, .4, False)
    for n in ('C4', 'G4', 'C5', 'E5'):
        pos(y, corda(n, 1.4, .3), .86, .25, False)
    return norm(reverb(y, 1.8, .35, 6000), .62)


def perde():
    y = np.zeros(int(2.0 * SR))
    for i, n in enumerate(('E4', 'D4', 'C4', 'A3')):
        pos(y, corda(n, .9, .25), i * .26, .8, False)
    return norm(reverb(y, 1.6, .35, 2600), .55)


def laco_taverna():
    """fogo no forno, burburinho baixo e louça ao longe"""
    d = 16.0
    n = int(d * SR)
    x = t(d)
    y = norm(filtro(RNG.standard_normal(n), 90, 500) * (1 + .4 * np.sin(2 * np.pi * 7 / d * x)), .14)
    for _ in range(190):
        pos(y, ruido(.005, 1200, 6000) * np.exp(-500 * t(.005)), RNG.uniform(0, d), RNG.uniform(.03, .2))
    for _ in range(150):      # sílabas abafadas, como conversa em outra mesa
        dur = RNG.uniform(.08, .22)
        f = RNG.uniform(110, 240)
        voz = sum(np.sin(2 * np.pi * f * k * t(dur)) / k for k in (1, 2, 3)) * np.sin(np.pi * t(dur) / dur) ** 2
        pos(y, filtro(voz, 120, 800), RNG.uniform(0, d), RNG.uniform(.012, .04))
    for _ in range(9):
        pos(y, reverb(sino(RNG.uniform(2200, 3600), .2, 24), .8, .5, 7000), RNG.uniform(0, d), RNG.uniform(.012, .035))
    return norm(reverb(y, 1.2, .25, 2800, circular=True), .3)


SONS = {'porta': porta, 'sentar': sentar, 'pedido': pedido, 'sineta': sineta, 'pegar': pegar, 'entregar': entregar, 'moeda': moeda, 'bravo': bravo,
        'nao': nao, 'compra': compra, 'abre': abre, 'vence': vence, 'perde': perde, 'l_taverna': laco_taverna}

if __name__ == '__main__':
    tmp = tempfile.mkdtemp()
    for nome in sys.argv[1:] or SONS:
        x = SONS[nome]()
        w = os.path.join(tmp, nome + '.wav')
        grava_wav(w, x)
        codifica(w, nome, SAIDA)
        print(nome, '%.2fs' % (len(x) / SR))
