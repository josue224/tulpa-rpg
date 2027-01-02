"""Coleta de Essência -> assets/coleta/som   ·   python tools/coleta/audio.py
Depois: python tools/estudio/versao.py coleta js/games/coleta-arte.js"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from efeitos import *  # noqa


def pega():
    y = vazio(.4)
    pos(y, sino(880, .28, 14, ((1, 1), (2.76, .35))), 0, .6, False)
    pos(y, np.sin(sweep(300, 900, .1)) * np.exp(-26 * t(.1)), 0, .5, False)
    return norm(y, .34)


def dano():
    d = .34
    return norm(np.sin(sweep(380, 90, d)) * np.exp(-9 * t(d)) + ruido(d, 500, 4000) * np.exp(-28 * t(d)) * .7, .5)


def explode():
    d = .9
    return norm(reverb(np.sin(sweep(140, 35, d)) * np.exp(-5 * t(d)) + ruido(d, 80, 3000) * np.exp(-8 * t(d)), 1.1, .35, 2500), .66)


def gelo():
    y = vazio(.9)
    for i, f in enumerate((2093, 2637, 3136, 3951)):
        pos(y, sino(f, .4, 9, ((1, 1), (1.5, .3))), i * .04, .4, False)
    return norm(y, .34)


def chefe():
    y = vazio(1.4)
    pos(y, ruido(1.2, 40, 400) * np.sin(np.pi * t(1.2) / 1.2), 0, 1, False)
    pos(y, np.sin(sweep(160, 70, 1.2)) * env(int(1.2 * SR), .1, .3), 0, .9, False)
    return norm(reverb(y, 1.4, .35, 2000), .62)


SONS = {'pega': pega, 'bolha': lambda: impulso(.2), 'trinca': lambda: poder(('E5', 'G#5', 'B5', 'E6')), 'dano': dano, 'explode': explode, 'onda': lambda: poder(('C5', 'G5', 'C6')), 'dash': lambda: impulso(.3),
        'poder': lambda: poder(('A4', 'C#5', 'E5', 'A5')), 'porta': lambda: golpe(150), 'quebra': escudo, 'gelo': gelo, 'chefe': chefe, 'vence': fanfarra, 'derrota': lambda: morte(240),
        'l_coleta': lambda: vento(lo=90, hi=600, fogo=40, pingos=18, sinos=5)}

if __name__ == '__main__':
    grava(SONS, os.path.join(AQUI, '..', '..', 'assets', 'coleta', 'som'), sys.argv[1:])
