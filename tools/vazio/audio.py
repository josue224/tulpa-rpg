"""Salto para o Vazio -> assets/vazio/som   ·   python tools/vazio/audio.py
Depois: python tools/estudio/versao.py vazio js/games/vazio-arte.js"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from efeitos import *  # noqa


def mola():
    d = .45
    f = 180 + 320 * (1 - np.exp(-14 * t(d))) + 60 * np.sin(2 * np.pi * 22 * t(d)) * np.exp(-6 * t(d))
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-7 * t(d)), .45)


def pedra():
    y = vazio(.6)
    for i in range(16):
        pos(y, ruido(.03, 200, 2200) * np.exp(-90 * t(.03)), RNG.uniform(0, .35), RNG.uniform(.3, .9), False)
    return norm(reverb(y, .6, .25, 3000), .5)


SONS = {'pulo': lambda: pulo(300, 640, .15), 'parede': lambda: pulo(420, 760, .14), 'pouso': lambda: pouso(150), 'dash': lambda: impulso(.28), 'mola': mola, 'pedra': pedra,
        'cristal': lambda: poder(('E6', 'B6')), 'chave': lambda: moeda('E6', 'A6'), 'morte': lambda: morte(440), 'saida': lambda: poder(('D5', 'F#5', 'A5', 'D6')), 'vence': fanfarra,
        'l_0': lambda: vento(lo=80, hi=500, fogo=70, sinos=2), 'l_1': lambda: vento(lo=250, hi=2000, pingos=18, sinos=2), 'l_2': lambda: vento(lo=60, hi=400, sinos=18),
        'l_3': lambda: vento(lo=70, hi=320, pingos=6, fogo=20), 'l_4': lambda: vento(lo=200, hi=1300, pingos=10, sinos=6)}

if __name__ == '__main__':
    grava(SONS, os.path.join(AQUI, '..', '..', 'assets', 'vazio', 'som'), sys.argv[1:])
