"""Arenas (Serpente, Essência.io, Tank e Arena) -> assets/arenas/som   ·   python tools/arenas/audio.py
Depois: python tools/estudio/versao.py arenas js/games/arenas-arte.js"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from efeitos import *  # noqa


def engole():
    d = .14
    return norm(np.sin(sweep(260, 760, d)) * np.exp(-22 * t(d)), .3)


def morre():
    d = .8
    return norm(reverb(np.sin(sweep(420, 60, d)) * np.exp(-4 * t(d)) + ruido(d, 100, 1800) * np.exp(-9 * t(d)) * .7, 1.1, .35, 2600), .6)


def boom():
    d = .8
    return norm(reverb(np.sin(sweep(150, 38, d)) * np.exp(-6 * t(d)) + ruido(d, 90, 3500) * np.exp(-9 * t(d)), .9, .3, 2600), .62)


def canhao():
    d = .3
    return norm(np.sin(sweep(340, 80, d)) * np.exp(-15 * t(d)) + ruido(d, 600, 5000) * np.exp(-34 * t(d)) * .8, .45)


def pica():
    d = .12
    return norm(np.sin(sweep(1500, 700, d)) * np.exp(-30 * t(d)) + ruido(d, 2000, 7000) * np.exp(-60 * t(d)) * .4, .25)


def alerta():
    y = vazio(1.0)
    for i in range(2):
        pos(y, np.sin(sweep(330, 262, .34)) * env(int(.34 * SR), .02, .12), i * .4, .8, False)
    return norm(reverb(y, 1.2, .35, 3000), .5)


SONS = {'engole': engole, 'morre': morre, 'boom': boom, 'canhao': canhao, 'pica': pica, 'alerta': alerta, 'poder': lambda: poder(('A4', 'C#5', 'E5', 'A5')), 'sobe': lambda: poder(('C5', 'E5', 'G5', 'C6')),
        'impulso': lambda: impulso(.3), 'estoura': lambda: golpe(120), 'golpe': lambda: golpe(190), 'dano': lambda: golpe(90), 'bloqueio': escudo, 'lamina': lambda: raspao(.16), 'moeda': moeda,
        'ok': lambda: poder(('G5', 'D6')), 'onda': lambda: poder(('D4', 'A4', 'D5')), 'vence': fanfarra, 'derrota': lambda: morte(220),
        'l_slither': lambda: vento(lo=60, hi=380, sinos=10), 'l_agar': lambda: vento(lo=80, hi=520, pingos=22, sinos=6), 'l_tank_boom': lambda: vento(lo=50, hi=300, fogo=30), 'l_arena': lambda: vento(lo=70, hi=700, fogo=20, sinos=3)}

if __name__ == '__main__':
    grava(SONS, os.path.join(AQUI, '..', '..', 'assets', 'arenas', 'som'), sys.argv[1:])
