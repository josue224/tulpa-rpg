"""Defesa do Santuário -> assets/defesa/som   ·   python tools/defesa/audio.py
Depois: python tools/estudio/versao.py defesa js/games/defesa-arte.js"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from efeitos import *  # noqa


def dano():
    d = .5
    return norm(np.sin(sweep(220, 55, d)) * np.exp(-7 * t(d)) + ruido(d, 200, 2500) * np.exp(-14 * t(d)), .55)


def agua():
    d = .35
    y = ruido(d, 500, 4000) * np.exp(-12 * t(d)) + np.sin(sweep(300, 1100, d)) * np.exp(-14 * t(d)) * .5
    return norm(reverb(y, .7, .3, 5000), .4)


def onda():
    y = vazio(1.4)
    for i, f in enumerate((196, 262, 392)):
        pos(y, sino(f, 1.0, 3, ((1, 1), (2.01, .4), (3.0, .2))), i * .12, .6, False)
    return norm(reverb(y, 1.6, .35, 5000), .45)


SONS = {'dano': dano, 'agua': agua, 'madeira': lambda: golpe(210), 'onda': onda, 'moeda': moeda, 'vence': fanfarra, 'derrota': lambda: morte(180),
        'tiro_a': lambda: raspao(.09), 'tiro_b': lambda: impulso(.14), 'l_0': lambda: vento(lo=100, hi=700, fogo=30, sinos=6), 'l_1': lambda: vento(lo=300, hi=2600, pingos=14, sinos=5),
        'l_2': lambda: vento(lo=50, hi=380, sinos=12), 'l_3': lambda: vento(lo=250, hi=1700, sinos=14)}

if __name__ == '__main__':
    grava(SONS, os.path.join(AQUI, '..', '..', 'assets', 'defesa', 'som'), sys.argv[1:])
