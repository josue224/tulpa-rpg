"""Sorvete Quebrado -> assets/sorvete/som/*.webm + .m4a   (síntese própria)

    python tools/sorvete/audio.py
Depois de mudar um som: python tools/estudio/versao.py sorvete js/games/sorvete-arte.js
"""
import os, sys, tempfile
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from som import SR, RNG, t, env, sweep, filtro, ruido, reverb, pos, hz, pente, corda, grava_wav, codifica  # noqa: E402

SAIDA = os.path.join(AQUI, '..', '..', 'assets', 'sorvete', 'som')


def norm(x, pico):
    return x / (np.abs(x).max() + 1e-9) * pico


def sino(f, d, dec=6, parc=((1, 1), (2.76, .35), (5.4, .15))):
    return sum(a * np.sin(2 * np.pi * f * m * t(d)) * np.exp(-dec * m ** .5 * t(d)) for m, a in parc if f * m < SR / 2.2) * env(int(d * SR), .002, .03)


def gelo():
    y = np.zeros(int(.45 * SR))
    pos(y, ruido(.12, 2500, 9000) * np.exp(-30 * t(.12)), 0, .5, False)
    pos(y, np.sin(sweep(700, 1500, .11)) * env(int(.11 * SR), .004, .06), 0, .35, False)
    for i in range(3):
        pos(y, sino(RNG.uniform(1900, 3400), .2, 20), .03 + i * .03, .3, False)
    return norm(reverb(y, .5, .2, 8000), .5)


def quebra():
    y = np.zeros(int(.6 * SR))
    pos(y, ruido(.2, 700, 8000) * np.exp(-22 * t(.2)), 0, 1, False)
    pos(y, np.sin(sweep(240, 90, .12)) * env(int(.12 * SR), .002, .07), 0, .6, False)
    for _ in range(9):
        pos(y, sino(RNG.uniform(1500, 4200), .14, 34), RNG.uniform(0, .18), RNG.uniform(.12, .35), False)
    return norm(reverb(y, .6, .22, 7000), .62)


def fruta(f):
    def g():
        y = np.zeros(int(.5 * SR))
        pos(y, np.sin(sweep(f * .5, f, .07)) * env(int(.07 * SR), .004, .03), 0, .6, False)
        pos(y, sino(f, .32, 10), .04, 1, False)
        pos(y, sino(f * 1.5, .34, 10), .11, .7, False)
        return norm(reverb(y, .6, .2, 7000), .55)
    return g


def onda():
    y = np.zeros(int(1.4 * SR))
    for i, n in enumerate(('C5', 'E5', 'G5', 'C6')):
        pos(y, sino(hz(n), .7, 5), i * .09, .8, False)
        pos(y, pente(n, .8), i * .09, .4, False)
    return norm(reverb(y, 1.2, .32, 6000), .55)


def derrete():
    y = np.sin(sweep(620, 110, .6)) * env(int(.6 * SR), .01, .3) * (1 + .3 * np.sin(2 * np.pi * 17 * t(.6)))
    y = np.pad(y, (0, int(.4 * SR)))
    for i in range(9):
        pos(y, np.sin(sweep(RNG.uniform(260, 600), RNG.uniform(700, 1100), .05)) * np.sin(np.pi * t(.05) / .05), .18 + i * .055, .45 * (1 - i / 11), False)
    return norm(reverb(y, .8, .25, 4000), .65)


def volta():
    y = np.zeros(int(1.0 * SR))
    for i, n in enumerate(('G4', 'C5', 'E5', 'G5', 'C6')):
        pos(y, sino(hz(n), .5, 7), i * .06, .5 + i * .1, False)
    return norm(reverb(y, 1.0, .35, 6000), .5)


def estilhaco():
    y = np.zeros(int(1.0 * SR))
    for i in range(3):
        pos(y, quebra(), i * .08, 1 - i * .2, False)
        pos(y, sino(hz(('A5', 'C#6', 'E6')[i]), .5, 8), .06 + i * .08, .4, False)
    return norm(reverb(y, 1.0, .28, 7000), .65)


def cerca():
    y = np.zeros(int(.6 * SR))
    pos(y, corda('A3', .5, .3), 0, .6, False)
    pos(y, sino(hz('E5'), .4, 8), .05, .7, False)
    pos(y, sino(hz('A5'), .4, 8), .14, .6, False)
    return norm(reverb(y, .8, .25, 5000), .5)


def bate():
    y = np.sin(sweep(210, 120, .12)) * env(int(.12 * SR), .003, .07) + ruido(.12, 200, 900) * np.exp(-40 * t(.12)) * .6
    return norm(y, .45)


def vitoria():
    y = np.zeros(int(2.4 * SR))
    for i, n in enumerate(('C5', 'E5', 'G5', 'C6', 'A5', 'C6')):
        pos(y, sino(hz(n), .8, 4.5), i * .13, .8, False)
        pos(y, pente(n, 1.0), i * .13, .4, False)
    for n in ('C4', 'G4', 'C5', 'E5'):
        pos(y, corda(n, 1.4, .3), .78, .22, False)
    return norm(reverb(y, 1.8, .35, 6500), .62)


def derrota():
    y = np.zeros(int(2.0 * SR))
    for i, n in enumerate(('G4', 'F4', 'D#4', 'C4')):
        pos(y, sino(hz(n), .9, 4), i * .24, .8, False)
        pos(y, corda(n, .8, .2), i * .24, .3, False)
    return norm(reverb(y, 1.6, .35, 3000), .55)


def laco_neve():
    d = 12.0
    n = int(d * SR)
    x = t(d)
    y = norm(filtro(RNG.standard_normal(n), 250, 900) * (1 + .6 * np.sin(2 * np.pi * 2 / d * x) + .3 * np.sin(2 * np.pi * 5 / d * x + 1)), .3)
    for i in range(22):     # guizos de gelo, longe
        pos(y, reverb(sino(RNG.uniform(2300, 4200), .3, 14), 1.2, .6, 8000), RNG.uniform(0, d), RNG.uniform(.01, .045))
    return norm(reverb(y, 2.0, .3, 2500, circular=True), .26)


SONS = {'gelo': gelo, 'quebra': quebra, 'fruta0': fruta(988), 'fruta1': fruta(1175), 'fruta2': fruta(1319), 'onda': onda, 'derrete': derrete, 'volta': volta,
        'estilhaco': estilhaco, 'cerca': cerca, 'bate': bate, 'vitoria': vitoria, 'derrota': derrota, 'l_neve': laco_neve}

if __name__ == '__main__':
    tmp = tempfile.mkdtemp()
    for nome in sys.argv[1:] or SONS:
        x = SONS[nome]()
        w = os.path.join(tmp, nome + '.wav')
        grava_wav(w, x)
        codifica(w, nome, SAIDA)
        print(nome, '%.2fs' % (len(x) / SR))
