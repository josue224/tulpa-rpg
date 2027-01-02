"""Corrida do Véu -> assets/corrida/som   ·   python tools/corrida/audio.py
Depois: python tools/estudio/versao.py corrida js/games/corrida-arte.js"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from efeitos import *  # noqa


def derrapa():
    d = .34
    return norm(ruido(d, 900, 3200) * np.sin(np.pi * t(d) / d) * (1 + .4 * np.sin(2 * np.pi * 38 * t(d))), .22)


def batida():
    d = .35
    return norm(np.sin(sweep(190, 45, d)) * np.exp(-12 * t(d)) + ruido(d, 300, 4000) * np.exp(-24 * t(d)), .55)


SONS = {'derrapa': derrapa, 'batida': batida, 'turbo': lambda: impulso(.6), 'pega': moeda, 'poder': lambda: poder(('D5', 'F#5', 'A5', 'D6')), 'bom': lambda: poder(('G5', 'D6')), 'solta': lambda: raspao(.14),
        'volta': lambda: poder(('C5', 'G5', 'C6')), 'vence': fanfarra,
        'l_0': lambda: vento(lo=120, hi=700, sinos=5), 'l_1': lambda: vento(lo=300, hi=2800, pingos=10, sinos=6), 'l_2': lambda: vento(lo=250, hi=1600, sinos=10), 'l_3': lambda: vento(lo=60, hi=500, sinos=22)}

if __name__ == '__main__':
    grava(SONS, os.path.join(AQUI, '..', '..', 'assets', 'corrida', 'som'), sys.argv[1:])
