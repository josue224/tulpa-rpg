"""Labirinto do Véu -> assets/labirinto/som/*.webm + .m4a   (síntese própria)

    python tools/labirinto/audio.py
Depois de mudar um som: python tools/estudio/versao.py labirinto js/games/labirinto-arte.js
"""
import os, sys, tempfile
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from som import SR, RNG, t, env, sweep, filtro, ruido, reverb, pos, hz, pente, corda, grava_wav, codifica  # noqa: E402

SAIDA = os.path.join(AQUI, '..', '..', 'assets', 'labirinto', 'som')


def norm(x, pico):
    return x / (np.abs(x).max() + 1e-9) * pico


def sino(f, d, dec=6, parc=((1, 1), (2.76, .3), (5.4, .12))):
    return sum(a * np.sin(2 * np.pi * f * m * t(d)) * np.exp(-dec * m ** .5 * t(d)) for m, a in parc if f * m < SR / 2.2) * env(int(d * SR), .002, .03)


def orbe(f):
    def g():
        y = np.sin(sweep(f, f * 1.35, .065)) * np.sin(np.pi * t(.065) / .065) ** .7
        return norm(y, .3)
    return g


def selo():
    y = np.zeros(int(1.0 * SR))
    for i, n in enumerate(('D4', 'A4', 'D5', 'F#5', 'A5')):
        pos(y, sino(hz(n), .6, 6), i * .055, .6 + i * .1, False)
    pos(y, np.sin(sweep(110, 440, .5)) * env(int(.5 * SR), .05, .3), 0, .5, False)
    return norm(reverb(y, 1.2, .35, 6000), .6)


def espectro():
    y = np.zeros(int(.8 * SR))
    pos(y, np.sin(sweep(220, 1500, .28)) * env(int(.28 * SR), .01, .15), 0, 1, False)
    pos(y, sino(1760, .35, 12), .22, .5, False)
    pos(y, ruido(.2, 2000, 7000) * np.exp(-18 * t(.2)), .2, .25, False)
    return norm(reverb(y, .9, .3, 6000), .62)


def reliq_on():
    y = np.zeros(int(1.0 * SR))
    for i, n in enumerate(('B5', 'F#5', 'B5')):
        pos(y, sino(hz(n), .5, 8), i * .13, .7, False)
    return norm(reverb(y, 1.3, .4, 7000), .45)


def reliq():
    y = np.zeros(int(1.1 * SR))
    for i, n in enumerate(('G5', 'B5', 'D6', 'G6')):
        pos(y, sino(hz(n), .6, 7), i * .07, .8, False)
        pos(y, pente(n, .5), i * .07, .3, False)
    return norm(reverb(y, 1.2, .3, 8000), .55)


def morte():
    d = 1.4
    f = 620 * np.exp(-1.6 * t(d)) * (1 + .12 * np.sin(2 * np.pi * 11 * t(d)))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(int(d * SR), .01, .7)
    pos(y, ruido(.25, 200, 1800) * np.exp(-14 * t(.25)), 0, .6, False)
    for i in range(3):
        pos(y, np.sin(sweep(300, 900, .05)) * np.sin(np.pi * t(.05) / .05), 1.05 + i * .1, .5 - i * .12, False)
    return norm(reverb(y, 1.2, .3, 3500), .65)


def vida():
    y = np.zeros(int(1.2 * SR))
    for i, n in enumerate(('E5', 'G#5', 'B5', 'E6', 'B5', 'E6')):
        pos(y, sino(hz(n), .4, 9), i * .08, .8, False)
    return norm(reverb(y, 1.0, .3, 8000), .55)


def vence():
    y = np.zeros(int(2.2 * SR))
    for i, n in enumerate(('D5', 'F#5', 'A5', 'D6', 'A5', 'D6')):
        pos(y, sino(hz(n), .8, 4.5), i * .12, .8, False)
        pos(y, pente(n, .9), i * .12, .35, False)
    for n in ('D3', 'A3', 'F#4', 'D5'):
        pos(y, corda(n, 1.4, .3), .72, .25, False)
    return norm(reverb(y, 1.8, .35, 6000), .62)


def pronto():
    y = np.zeros(int(2.0 * SR))
    for i, n in enumerate(('D4', 'F4', 'A4', 'D5', 'C#5', 'A4', 'D5')):
        pos(y, pente(n, .7), i * .16, .8, False)
        pos(y, corda(n, .6, .3), i * .16, .3, False)
    return norm(reverb(y, 1.6, .35, 4000), .5)


def laco_sirene():
    d = 4.0
    f = 300 + 90 * np.sin(2 * np.pi * 3 / d * t(d))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * .6 + .2 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    y += norm(filtro(RNG.standard_normal(len(y)), 100, 500), .18)
    return norm(reverb(y, 1.2, .3, 1800, circular=True), .16)


def laco_medo():
    d = 2.0
    f = 180 + 120 * ((t(d) * 7) % 1)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) + .3 * np.sin(6 * np.pi * np.cumsum(f) / SR)
    return norm(reverb(y, .6, .25, 2500, circular=True), .22)


def laco_olhos():
    d = 1.0
    y = np.zeros(int(d * SR))
    for i in range(8):
        pos(y, np.sin(sweep(1400, 2200, .07)) * np.sin(np.pi * t(.07) / .07), i * .125, .7, False)
    return norm(y, .2)


SONS = {'orbe0': orbe(420), 'orbe1': orbe(520), 'selo': selo, 'espectro': espectro, 'reliq_on': reliq_on, 'reliq': reliq, 'morte': morte,
        'vida': vida, 'vence': vence, 'pronto': pronto, 'l_sirene': laco_sirene, 'l_medo': laco_medo, 'l_olhos': laco_olhos}

if __name__ == '__main__':
    tmp = tempfile.mkdtemp()
    for nome in sys.argv[1:] or SONS:
        x = SONS[nome]()
        w = os.path.join(tmp, nome + '.wav')
        grava_wav(w, x)
        codifica(w, nome, SAIDA)
        print(nome, '%.2fs' % (len(x) / SR))
