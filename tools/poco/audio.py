"""Poço das Almas -> assets/poco/som   ·   python tools/poco/audio.py
Depois: python tools/estudio/versao.py poco js/games/poco-arte.js"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from efeitos import *  # noqa


def pino():
    y = vazio(.5)
    pos(y, sino(523, .4, 11, ((1, 1), (2.01, .35), (3.9, .15))), 0, .7, False)
    return norm(reverb(y, .8, .3, 7000), .32)


def roxo():
    y = vazio(.8)
    pos(y, sino(784, .6, 7), 0, .6, False)
    pos(y, sino(1175, .5, 8), .08, .5, False)
    return norm(reverb(y, 1.1, .35, 8000), .38)


def tiro():
    d = .3
    return norm(np.sin(sweep(160, 520, d)) * np.exp(-12 * t(d)) + ruido(d, 400, 3000) * np.exp(-26 * t(d)) * .6, .42)


def mola():
    d = .3
    return norm(np.sin(sweep(220, 660, d) + 3 * np.sin(2 * np.pi * 22 * t(d))) * np.exp(-10 * t(d)), .4)


def agua():
    d = .7
    y = ruido(d, 300, 3500) * np.exp(-6 * t(d)) + np.sin(sweep(600, 150, d)) * np.exp(-8 * t(d)) * .6
    return norm(reverb(y, 1.0, .3, 4000), .45)


SONS = {'pino': pino, 'roxo': roxo, 'tiro': tiro, 'mola': mola, 'agua': agua, 'gelo': escudo, 'balde': lambda: poder(('E5', 'A5', 'C#6')), 'linha': lambda: poder(('D5', 'F#5', 'A5', 'D6')),
        'poder': lambda: poder(('A4', 'C#5', 'E5', 'A5')), 'portal': lambda: impulso(.4), 'vence': fanfarra, 'derrota': lambda: morte(200),
        'l_poco': lambda: vento(lo=70, hi=420, pingos=30, sinos=7)}

if __name__ == '__main__':
    grava(SONS, os.path.join(AQUI, '..', '..', 'assets', 'poco', 'som'), sys.argv[1:])
