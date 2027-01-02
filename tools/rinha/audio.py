"""Rinha de Tulpas -> assets/rinha/som   ·   python tools/rinha/audio.py
Depois: python tools/estudio/versao.py rinha js/games/rinha-arte.js"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from efeitos import *  # noqa


def soco(f, forca):
    d = .12 + forca * .2
    y = np.sin(sweep(f, f * .4, d)) * np.exp(-(24 - 10 * forca) * t(d)) + ruido(d, 300, 5000) * np.exp(-45 * t(d)) * .8
    return norm(reverb(y, .3 + forca * .6, .18, 3500), .4 + forca * .25)


def bloqueio():
    y = vazio(.4)
    pos(y, golpe(210), 0, .6, False)
    pos(y, sino(620, .25, 18, ((1, 1), (2.4, .6), (3.9, .4))), 0, .6, False)
    return norm(y, .45)


def supremo():
    y = vazio(1.8)
    pos(y, np.sin(sweep(80, 900, .8)) * env(int(.8 * SR), .3, .02), 0, .6, False)
    pos(y, ruido(.8, 500, 8000) * np.linspace(0, 1, int(.8 * SR)) ** 2, 0, .4, False)
    pos(y, morte(220), .8, 1.2, False)
    return norm(reverb(y, 1.4, .35, 6000), .66)


def gongo():
    return norm(reverb(sino(174, 2.2, 1.6, ((1, 1), (1.48, .6), (2.09, .45), (2.93, .25))), 2.0, .35, 5000), .55)


def torcida():
    d = 1.8
    e = np.sin(np.pi * t(d) / d) ** .6
    y = ruido(d, 300, 2200) * e * (1 + .4 * np.sin(2 * np.pi * 9 * t(d)))
    return norm(reverb(y, 1.2, .35, 3000), .4)


SONS = {'leve': lambda: soco(240, .15), 'forte': lambda: soco(160, .55), 'pesado': lambda: soco(110, 1), 'bloqueio': bloqueio, 'dash': lambda: impulso(.22), 'especial': lambda: poder(('D5', 'A5', 'D6')),
        'supremo': supremo, 'queda': lambda: morte(200), 'gongo': gongo, 'vence': fanfarra, 'torcida': torcida, 'teleporte': lambda: impulso(.4),
        'l_fe': lambda: vento(lo=80, hi=500, fogo=90, sinos=3), 'l_nat': lambda: vento(lo=250, hi=2400, pingos=20), 'l_ine': lambda: vento(lo=40, hi=300, sinos=8),
        'l_ilu': lambda: vento(lo=200, hi=1600, sinos=22), 'l_ver': lambda: vento(lo=100, hi=900, sinos=10), 'l_boss': lambda: vento(lo=50, hi=380, fogo=60)}

if __name__ == '__main__':
    grava(SONS, os.path.join(AQUI, '..', '..', 'assets', 'rinha', 'som'), sys.argv[1:])
