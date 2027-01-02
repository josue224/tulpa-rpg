"""DOOM: Colapso Mental -> assets/doom/som   ·   python tools/doom/audio.py
Depois: python tools/estudio/versao.py doom js/games/doom-arte.js"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from efeitos import *  # noqa


def disparo(f, d, corpo):
    y = ruido(d, 200, 9000) * np.exp(-34 / corpo * t(d)) + np.sin(sweep(f, 40, d)) * np.exp(-14 / corpo * t(d))
    return norm(reverb(y, .5 * corpo, .22, 4000), .42 + .1 * corpo)


def canhao():
    y = vazio(1.0)
    pos(y, np.sin(sweep(200, 900, .25)) * env(int(.25 * SR), .05, .03), 0, .5, False)
    pos(y, disparo(160, .6, 2.2), .12, 1.2, False)
    return norm(y, .62)


def explosao():
    d = 1.2
    y = np.sin(sweep(120, 28, d)) * np.exp(-3.5 * t(d)) + ruido(d, 50, 2600) * np.exp(-5 * t(d))
    return norm(reverb(y, 1.5, .4, 2500), .68)


def dor():
    d = .34
    return norm(np.sin(sweep(300, 90, d)) * np.exp(-9 * t(d)) + ruido(d, 300, 2500) * np.exp(-20 * t(d)), .52)


def passo():
    d = .12
    return norm(ruido(d, 90, 900) * np.exp(-40 * t(d)) + np.sin(sweep(110, 60, d)) * np.exp(-34 * t(d)), .2)


def porta():
    y = vazio(1.1)
    pos(y, ruido(.8, 60, 500) * np.sin(np.pi * t(.8) / .8), 0, .8, False)
    pos(y, golpe(80), .7, 1, False)
    return norm(reverb(y, 1.3, .35, 2000), .5)


def radar():
    return norm(reverb(sino(1320, .6, 7, ((1, 1), (2, .2))), 1.2, .45, 8000), .28)


SONS = {'pistola': lambda: disparo(420, .25, 1), 'escopeta': lambda: disparo(190, .5, 1.8), 'canhao': canhao, 'laser': lambda: impulso(.22), 'lamina': lambda: raspao(.16), 'soco': lambda: golpe(200),
        'explosao': explosao, 'dor': dor, 'passo': passo, 'porta': porta, 'radar': radar, 'pega': moeda, 'chave': lambda: poder(('A4', 'E5', 'A5')), 'bom': lambda: moeda('D5', 'A5'),
        'poder': lambda: poder(('G4', 'B4', 'D5', 'G5')), 'mecanica': lambda: raspao(.1), 'andar': lambda: poder(('C4', 'G4', 'C5', 'E5')), 'vence': fanfarra, 'derrota': lambda: morte(200),
        'l_0': lambda: vento(lo=40, hi=320, pingos=30), 'l_1': lambda: vento(lo=70, hi=500, fogo=50, sinos=8), 'l_2': lambda: vento(lo=200, hi=2200, pingos=26), 'l_3': lambda: vento(lo=30, hi=240, sinos=12)}

if __name__ == '__main__':
    grava(SONS, os.path.join(AQUI, '..', '..', 'assets', 'doom', 'som'), sys.argv[1:])
