"""Julgamento da Essência -> assets/julgamento/som   ·   python tools/julgamento/audio.py
Depois: python tools/estudio/versao.py julgamento js/games/julgamento-arte.js"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from efeitos import *  # noqa


def dano():
    d = .35
    y = np.sin(sweep(260, 60, d)) * np.exp(-11 * t(d)) + ruido(d, 500, 7000) * np.exp(-30 * t(d))
    return norm(reverb(y, .5, .2, 4000), .55)


def bloqueio():
    return norm(reverb(sino(880, .35, 13, ((1, 1), (2.7, .5), (4.1, .3))), .7, .3, 8000), .4)


def letra():
    d = .03
    return norm(np.sin(2 * np.pi * 520 * t(d)) * np.sin(np.pi * t(d) / d) ** 2 + ruido(d, 900, 2500) * .15 * np.exp(-90 * t(d)), .16)


def golpe_critico():
    y = vazio(.9)
    pos(y, golpe(120), 0, 1, False)
    pos(y, sino(523, .7, 6, ((1, 1), (2, .5), (3.01, .3))), .03, .6, False)
    return norm(reverb(y, 1.1, .3, 6000), .65)


def martelo():
    y = vazio(1.0)
    for i in (0, 1):
        pos(y, golpe(150), i * .28, 1, False)
        pos(y, ruido(.08, 900, 4000) * np.exp(-50 * t(.08)), i * .28, .7, False)
    return norm(reverb(y, 1.6, .35, 3500), .58)


SONS = {'dano': dano, 'bloqueio': bloqueio, 'letra': letra, 'golpe': lambda: golpe(170), 'critico': golpe_critico, 'erro': lambda: impulso(.2), 'cura': lambda: poder(('C5', 'E5', 'G5', 'C6')),
        'item': lambda: moeda('E5', 'B5'), 'vence': fanfarra, 'derrota': lambda: morte(240), 'martelo': martelo,
        'l_cult': lambda: vento(lo=60, hi=420, fogo=70, sinos=7), 'l_nat': lambda: vento(lo=300, hi=2600, pingos=16, sinos=4), 'l_void': lambda: vento(lo=35, hi=260, sinos=9),
        'l_juiz': lambda: vento(lo=50, hi=300, fogo=20, sinos=3)}

if __name__ == '__main__':
    grava(SONS, os.path.join(AQUI, '..', '..', 'assets', 'julgamento', 'som'), sys.argv[1:])
