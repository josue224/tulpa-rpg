"""Labirinto do Abismo -> assets/abismo/som   ·   python tools/abismo/audio.py
Depois: python tools/estudio/versao.py abismo js/games/abismo-arte.js"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from efeitos import *  # noqa


def lagrima():
    d = .1
    return norm(np.sin(sweep(900, 300, d)) * np.exp(-30 * t(d)) + ruido(d, 1500, 6000) * np.exp(-60 * t(d)) * .4, .22)


def bomba():
    d = 1.1
    y = np.sin(sweep(130, 30, d)) * np.exp(-4 * t(d)) + ruido(d, 60, 2200) * np.exp(-6 * t(d))
    return norm(reverb(y, 1.3, .35, 2500), .68)


def dano():
    d = .3
    return norm(np.sin(sweep(420, 110, d)) * np.exp(-10 * t(d)) + ruido(d, 700, 5000) * np.exp(-34 * t(d)) * .7, .5)


def porta():
    y = vazio(.7)
    pos(y, golpe(90), 0, .9, False)
    pos(y, ruido(.3, 200, 900) * np.exp(-9 * t(.3)), .05, .6, False)
    return norm(reverb(y, 1.0, .3, 2500), .45)


def alerta():
    y = vazio(1.3)
    for i, f in enumerate((147, 139, 110)):
        pos(y, sino(f, .7, 3.5, ((1, 1), (1.5, .5), (2.02, .35))), i * .22, .7, False)
    return norm(reverb(y, 1.6, .35, 4000), .55)


SONS = {'lagrima': lagrima, 'bomba': bomba, 'dano': dano, 'porta': porta, 'madeira': lambda: golpe(190), 'alerta': alerta, 'golpe': lambda: golpe(230), 'pega': moeda,
        'poder': lambda: poder(('A4', 'C5', 'E5', 'A5')), 'cura': lambda: poder(('F5', 'A5', 'C6')), 'escudo': escudo, 'dash': lambda: impulso(.3), 'mecanica': lambda: raspao(.1),
        'fogo': lambda: impulso(.6), 'vence': fanfarra, 'morte': lambda: morte(280),
        'l_0': lambda: vento(lo=70, hi=500, pingos=24, fogo=25), 'l_1': lambda: vento(lo=50, hi=400, pingos=40, sinos=3), 'l_2': lambda: vento(lo=60, hi=900, sinos=24), 'l_3': lambda: vento(lo=35, hi=300, fogo=90, sinos=6)}

if __name__ == '__main__':
    grava(SONS, os.path.join(AQUI, '..', '..', 'assets', 'abismo', 'som'), sys.argv[1:])
