"""Voo Além do Véu -> assets/voo/som   ·   python tools/voo/audio.py
Depois: python tools/estudio/versao.py voo js/games/voo-arte.js"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from efeitos import *  # noqa


def asa():
    d = .17
    return norm(ruido(d, 120, 1500) * np.sin(np.pi * t(d) / d) ** 3 + np.sin(sweep(150, 260, d)) * np.exp(-18 * t(d)) * .35, .42)


def trovao():
    d = 2.2
    e = np.exp(-2 * t(d)) * (1 + .6 * np.sin(2 * np.pi * 7 * t(d)))
    y = ruido(d, 40, 400) * e
    pos(y, ruido(.2, 600, 6000) * np.exp(-22 * t(.2)), 0, .5, False)
    return norm(reverb(y, 1.6, .4, 1500), .6)


SONS = {'asa': asa, 'trovao': trovao, 'espelho': lambda: impulso(.5), 'anel': lambda: poder(('E5', 'B5', 'E6')), 'moeda': moeda, 'poder': poder, 'quebra': escudo,
        'passa': lambda: moeda('A5', 'D6'), 'fase': lambda: poder(('A4', 'C#5', 'E5', 'A5')), 'vence': fanfarra, 'morte': lambda: morte(360),
        'l_0': lambda: vento(lo=150, hi=900, sinos=4), 'l_1': lambda: vento(lo=200, hi=3500, pingos=60), 'l_2': lambda: vento(lo=250, hi=2000, sinos=26),
        'l_3': lambda: vento(lo=50, hi=350, pingos=8), 'l_4': lambda: vento(lo=200, hi=1200, sinos=18), 'l_5': lambda: vento(lo=40, hi=260), 'l_6': lambda: vento(lo=100, hi=800, sinos=12)}

if __name__ == '__main__':
    grava(SONS, os.path.join(AQUI, '..', '..', 'assets', 'voo', 'som'), sys.argv[1:])
