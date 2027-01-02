"""Corredor do Vazio -> assets/corredor/som   ·   python tools/corredor/audio.py
Depois: python tools/estudio/versao.py corredor js/games/corredor-arte.js"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from efeitos import *  # noqa

SONS = {'pulo': lambda: pulo(), 'pulo2': lambda: pulo(420, 840, .2), 'pouso': lambda: pouso(), 'dash': lambda: impulso(), 'raspao': raspao,
        'orbe': moeda, 'poder': poder, 'escudo': escudo, 'morte': morte, 'tiro': lambda: tiro(520), 'marco': lambda: poder(('G4', 'C5', 'E5', 'G5')),
        'chefe': fanfarra, 'l_0': lambda: vento(fogo=90, sinos=3), 'l_1': lambda: vento(lo=250, hi=2200, pingos=26),
        'l_2': lambda: vento(lo=60, hi=420, sinos=14), 'l_3': lambda: vento(lo=300, hi=1500, sinos=20), 'l_4': lambda: vento(lo=90, hi=1100, pingos=60)}

if __name__ == '__main__':
    grava(SONS, os.path.join(AQUI, '..', '..', 'assets', 'corredor', 'som'), sys.argv[1:])
