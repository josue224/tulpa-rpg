"""Tulpa Volley -> assets/volley/som   ·   python tools/volley/audio.py
Depois: python tools/estudio/versao.py volley js/games/volley-arte.js"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from efeitos import *  # noqa


def toque():
    d = .16
    return norm(np.sin(sweep(300, 130, d)) * np.exp(-24 * t(d)) + ruido(d, 500, 3500) * np.exp(-55 * t(d)) * .7, .45)


def corte():
    y = vazio(.5)
    pos(y, golpe(220), 0, 1, False)
    pos(y, impulso(.25), 0, .6, False)
    return norm(y, .6)


def apito():
    d = .45
    return norm(np.sin(2 * np.pi * (2350 + 140 * np.sin(2 * np.pi * 28 * t(d))) * t(d)) * env(int(d * SR), .01, .06), .24)


def torcida():
    d = 1.6
    y = ruido(d, 300, 2400) * np.sin(np.pi * t(d) / d) ** .6 * (1 + .4 * np.sin(2 * np.pi * 8 * t(d)))
    return norm(reverb(y, 1.1, .35, 3000), .36)


SONS = {'toque': toque, 'corte': corte, 'pulo': pulo, 'dash': lambda: impulso(.26), 'poder': lambda: poder(('D5', 'A5', 'D6')), 'raiz': lambda: golpe(110), 'aviso': apito,
        'ponto': lambda: poder(('G4', 'C5', 'E5')), 'torcida': torcida, 'vence': fanfarra, 'derrota': lambda: morte(260),
        'l_normal': lambda: vento(lo=150, hi=900), 'l_vento': lambda: vento(lo=250, hi=2800), 'l_lua': lambda: vento(lo=40, hi=250, sinos=9), 'l_pesada': lambda: vento(lo=60, hi=500, fogo=80)}

if __name__ == '__main__':
    grava(SONS, os.path.join(AQUI, '..', '..', 'assets', 'volley', 'som'), sys.argv[1:])
