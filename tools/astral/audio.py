"""Salto Astral -> assets/astral/som   ·   python tools/astral/audio.py
Depois: python tools/estudio/versao.py astral js/games/astral-arte.js"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from efeitos import *  # noqa


def madeira():
    y = vazio(.5)
    for i in range(7):
        pos(y, ruido(.04, 300, 2600) * np.exp(-80 * t(.04)), RNG.uniform(0, .18), RNG.uniform(.4, 1), False)
    return norm(reverb(y, .4, .2, 3000), .5)


def mola():
    d = .5
    f = 200 + 520 * (1 - np.exp(-9 * t(d))) + 50 * np.sin(2 * np.pi * 20 * t(d)) * np.exp(-6 * t(d))
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-6 * t(d)), .45)


SONS = {'pulo': lambda: pulo(330, 560, .14), 'mola': mola, 'quebra': escudo, 'madeira': madeira, 'orbe': moeda, 'poder': poder, 'estoura': lambda: golpe(260),
        'pisao': lambda: golpe(120), 'tiro': lambda: tiro(1300), 'impulso': lambda: impulso(.6), 'fase': lambda: poder(('A4', 'C#5', 'E5', 'A5')), 'vence': fanfarra, 'morte': lambda: morte(300),
        'l_0': lambda: vento(lo=200, hi=1600, fogo=20, sinos=10), 'l_1': lambda: vento(lo=400, hi=3200, sinos=14), 'l_2': lambda: vento(lo=90, hi=1400),
        'l_3': lambda: vento(lo=150, hi=1000, sinos=5), 'l_4': lambda: vento(lo=50, hi=300, fogo=15), 'l_5': lambda: vento(lo=100, hi=700, sinos=24)}

if __name__ == '__main__':
    grava(SONS, os.path.join(AQUI, '..', '..', 'assets', 'astral', 'som'), sys.argv[1:])
