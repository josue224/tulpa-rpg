"""Gera o áudio original da Vigília das Formas em assets/vigilia/som/ (webm/opus e m4a/aac).

    python tools/vigilia/audio.py            tudo
    python tools/vigilia/audio.py menu box   só estes

Música e efeitos são compostos e sintetizados aqui (numpy). As ligações do antigo vigia usam a voz pt-BR
do próprio Windows (System.Speech) passada por um filtro de telefone. Precisa de ffmpeg no PATH.
"""
import os, sys, subprocess, tempfile, wave
import numpy as np

SR = 44100
AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, '..', '..', 'assets', 'vigilia', 'som')
RNG = np.random.default_rng(1971)

LIGACOES = [
    "Alô? Tá gravando? Ótimo. Aqui é o Seu Amâncio. Eu fui o vigia daqui por onze anos. As portas seguram o Bento e a Lila, "
    "mas gastam a bateria, então abra assim que eles forem embora. O duto fica no teto. Se vir a boneca lá em cima, põe a máscara. "
    "E a caixa de música, na câmera oito, nunca deixa parar. Boa noite.",
    "Segunda noite. Eu sabia que você voltava. A raposa mora atrás da cortina, na câmera sete. Quando ela sumir de lá, "
    "pisca a lanterna no corredor. Piscar, não segurar. O soldado de estanho entra andando, como se fosse dono. Máscara nele. "
    "Ele respeita outro boneco.",
    "Terceira noite. Olha, o Bobo Riso não morde. É pior. Ele apaga suas luzes. Se ouvir risada no duto, acende a luz de lá "
    "e não espera. E o Manequim, coitado, tem vergonha. Enquanto você olha, ele não mexe.",
    "Quarta noite. Às vezes eu via uma coisa sentada na minha cadeira. Tinha o meu formato. Quando ela aparecer, máscara, "
    "ou sobe o monitor na mesma hora. Não fique olhando pra ela. Quanto mais se olha, mais ela acredita que existe.",
    "Quinta noite. Vou ser franco. Eles não são máquinas. As crianças acreditaram neles com tanta força que eles ficaram. "
    "Forma pensamento, é o nome. E eu, que vigiei tanto tempo com medo, acho que fiz mais uma sem querer. Se você chegar "
    "às seis, não volte.",
    "Você voltou. Tem uma nova. Ela veste os outros. Reconheça pelos olhos brancos, e faça o que faria com quem ela imita. "
    "Não acredite nela. Pelo amor de Deus, não acredite nela.",
]


def t(d):
    return np.arange(int(d * SR)) / SR


def env(n, a=0.005, r=0.05):
    e = np.ones(n)
    na, nr = min(n, int(a * SR)), min(n, int(r * SR))
    if na:
        e[:na] = np.linspace(0, 1, na)
    if nr:
        e[n - nr:] *= np.linspace(1, 0, nr)
    return e


def sweep(f0, f1, d):
    f = np.geomspace(max(f0, 1), max(f1, 1), int(d * SR))
    return 2 * np.pi * np.cumsum(f) / SR


def filtro(x, lo=0, hi=SR / 2, ordem=4):
    """passa-faixa suave no domínio da frequência"""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = np.ones_like(f)
    if lo > 0:
        g *= 1 / (1 + (lo / np.maximum(f, 1e-3)) ** (2 * ordem))
    if hi < SR / 2:
        g *= 1 / (1 + (f / hi) ** (2 * ordem))
    return np.fft.irfft(X * g, len(x))


def ruido(d, lo=0, hi=SR / 2):
    return filtro(RNG.standard_normal(int(d * SR)), lo, hi)


def reverb(x, t60=1.6, mix=0.3, tom=4000, circular=False):
    n = int(t60 * SR)
    ir = filtro(RNG.standard_normal(n) * np.exp(-6.9 * np.arange(n) / n), 150, tom)
    ir /= np.sqrt(np.sum(ir ** 2))
    if circular:
        N = len(x)
        h = np.zeros(N)
        for i in range(0, n, N):
            p = ir[i:i + N]
            h[:len(p)] += p
        w = np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(h), N)
        return x * (1 - mix) + w * mix
    N = 1 << int(np.ceil(np.log2(len(x) + n)))
    w = np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:len(x) + n]
    y = np.zeros(len(x) + n)
    y[:len(x)] = x * (1 - mix)
    return y + w * mix


def pos(buf, x, em, g=1.0, circular=True):
    i = int(em * SR)
    if circular:
        idx = (i + np.arange(len(x))) % len(buf)
        np.add.at(buf, idx, x * g)
    else:
        m = min(len(x), len(buf) - i)
        if m > 0:
            buf[i:i + m] += x[:m] * g


NOTAS = {'C': -9, 'C#': -8, 'D': -7, 'D#': -6, 'E': -5, 'F': -4, 'F#': -3, 'G': -2, 'G#': -1, 'A': 0, 'A#': 1, 'B': 2}


def hz(n):
    nome, oit = n[:-1], int(n[-1])
    return 440 * 2 ** ((NOTAS[nome] + (oit - 4) * 12) / 12)


def pente(n, d=1.6, desaf=0.0):
    """lamela de caixinha de música: parciais inarmônicas e estalo de ataque"""
    f = hz(n) * 2 ** (desaf / 1200)
    x = t(d)
    y = np.zeros_like(x)
    for mult, amp, dec in ((1, 1, 2.6), (2.01, .34, 4.5), (5.43, .16, 9), (8.9, .07, 16)):
        if f * mult < SR / 2.2:
            y += amp * np.sin(2 * np.pi * f * mult * x) * np.exp(-dec * x)
    y[:int(.004 * SR)] += ruido(.004, 2000) * .25
    return y * env(len(y), .001, .1)


def corda(n, d, atq=.4, sujo=.004):
    f = hz(n)
    x = t(d)
    y = sum(np.sin(2 * np.pi * f * (1 + k * sujo) * x + k) for k in (-1, 0, 1)) / 3
    y += .25 * sum(np.sin(2 * np.pi * f * h * x) / h for h in (2, 3)) / 2
    return y * env(len(y), atq, atq)


# ---------------- músicas ----------------
def menu():
    """valsa da caixa de música em lá menor, que vai desafinando"""
    bpm = 92
    b = 60 / bpm
    mel = ("E5 . A5 C6 B5 A5 | G#5 . E5 . . . | F5 . A5 D6 C6 B5 | C6 . A5 . E5 . |"
           "E5 . A5 C6 B5 A5 | B5 . G#5 . E5 . | F5 E5 D5 C5 B4 G#4 | A4 . . . . . |"
           "C6 . B5 . A5 . | G5 . E5 . G5 . | F5 . E5 . D5 . | E5 . . . B4 . |"
           "D5 . F5 . A5 . | C6 . B5 A5 G#5 . | A5 . E5 . C5 . | A4 . . . . .")
    compassos = [c.split() for c in mel.split('|')]
    baixo = ['A2', 'E2', 'D2', 'A2', 'A2', 'E2', 'E2', 'A2', 'F2', 'C2', 'D2', 'E2', 'D2', 'E2', 'A2', 'A2']
    acorde = {'A': ('A3', 'C4', 'E4'), 'E': ('G#3', 'B3', 'E4'), 'D': ('A3', 'D4', 'F4'), 'F': ('A3', 'C4', 'F4'), 'C': ('G3', 'C4', 'E4')}
    dur = len(compassos) * 3 * b
    L = np.zeros(int(dur * SR))
    for i, c in enumerate(compassos):
        em = i * 3 * b
        for j, n in enumerate(c):
            if n != '.':
                desaf = RNG.normal(0, 3 if i < 8 else 11)
                pos(L, pente(n, 2.2, desaf), em + j * b / 2 + RNG.normal(0, .008), .34)
        pos(L, corda(baixo[i], 3 * b + .3, .5), em, .17)
        for n in acorde[baixo[i][0]]:
            pos(L, corda(n, 3 * b + .6, .9), em, .045)
        for k in (1, 2):
            pos(L, pente(acorde[baixo[i][0]][k], .9), em + k * b, .07)
    L += ruido(dur, 300, 2500) * .006 * (1 + .6 * np.sin(2 * np.pi * np.arange(len(L)) / len(L) * 3))
    return reverb(L, 2.6, .34, 5000, True)


def box():
    """cantiga da caixa de música do Maestro (laço curto, doce demais)"""
    b = .34
    mel = "G5 E5 C5 E5 G5 A5 G5 . F5 D5 B4 D5 F5 G5 F5 . E5 G5 C6 B5 A5 F5 D5 F5 E5 D5 C5 . . . . .".split()
    L = np.zeros(int(len(mel) * b * SR))
    for i, n in enumerate(mel):
        if n != '.':
            pos(L, pente(n, 1.4), i * b, .5)
        if i % 4 == 0:
            pos(L, pente(['C4', 'C4', 'G3', 'G3', 'C4', 'F3', 'G3', 'C4'][i // 4], 1.6), i * b, .22)
    return reverb(L, 1.4, .25, 6000, True)


def ambiente():
    d = 24
    x = t(d)
    y = np.zeros_like(x)
    for f, g, lfo in ((41.2, .5, 2), (55, .28, 3), (61.75, .16, 5), (110.5, .05, 7)):
        f = round(f * d) / d
        y += g * np.sin(2 * np.pi * f * x) * (.6 + .4 * np.sin(2 * np.pi * lfo * x / d))
    y += ruido(d, 60, 420) * .16
    y += ruido(d, 2500, 6000) * .008
    for em in (3.2, 9.7, 15.1, 20.4):
        m = np.sin(sweep(RNG.uniform(180, 320), 90, 1.8)) * env(int(1.8 * SR), .7, .9)
        pos(y, filtro(m * (1 + .8 * ruido(1.8, 5, 30)[:len(m)] * 8), 80, 900), em, .05)
    for em in np.arange(0, d, 1.0):
        pos(y, ruido(.018, 1500, 4000) * np.exp(-t(.018) * 300), em, .05)
    return reverb(y, 2.2, .3, 2500, True)


def seis():
    d = 7.5
    L = np.zeros(int(d * SR))
    for i, n in enumerate(['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6']):
        pos(L, pente(n, 2.4), i * .28, .4, False)
    for k in range(6):
        sino = sum(a * np.sin(2 * np.pi * 392 * m * t(2.4)) * np.exp(-dc * t(2.4)) for m, a, dc in ((1, 1, 1.6), (2.76, .5, 3), (5.4, .25, 5)))
        pos(L, sino, 2.2 + k * .62, .16, False)
    return reverb(L, 2.0, .3, 6000)


def apagao():
    """sem energia: a caixinha toca no escuro, cada vez mais lenta"""
    mel = "E5 G#5 B5 E6 D#6 B5 G#5 B5 A5 C6 E6 D6 C6 A5 G#5 E5".split()
    L = np.zeros(int(13 * SR))
    em, passo = 0.0, .34
    for i, n in enumerate(mel):
        pos(L, pente(n, 2.4, -i * 4), em, .5, False)
        em += passo
        passo *= 1.07
    L += ruido(13, 40, 200) * .05
    return reverb(L, 3.0, .45, 3500)


def derrota():
    y = np.zeros(int(5 * SR))
    for i, n in enumerate(['A3', 'F3', 'D3', 'A2']):
        pos(y, corda(n, 2.0, .15, .012), i * .7, .4, False)
        pos(y, pente(['C5', 'A4', 'F4', 'E4'][i], 2.0, -30), i * .7, .3, False)
    return reverb(y, 2.4, .4, 2500)


# ---------------- efeitos ----------------
def susto():
    d = 1.5
    x = t(d)
    y = np.zeros_like(x)
    for f0 in (520, 547, 781, 1210):
        ph = sweep(f0 * .7, f0 * 1.5, d) + 9 * np.sin(2 * np.pi * 33 * x)
        y += np.sign(np.sin(ph)) * .2 + np.sin(ph * 1.5) * .15
    y += ruido(d, 900, 7000) * .8
    y += np.sin(sweep(180, 40, d)) * 1.2 * np.exp(-x * 2)
    y = np.tanh(y * 2.4)
    return reverb(y * env(len(y), .004, .25), .9, .2, 8000)


def porta():
    d = .7
    x = t(d)
    y = np.sin(sweep(150, 45, d)) * np.exp(-x * 9) + ruido(d, 80, 1800) * np.exp(-x * 16) * 1.2
    for f in (212, 347, 561, 910):
        y += .14 * np.sin(2 * np.pi * f * x) * np.exp(-x * 7)
    return reverb(y, .8, .22)


def porta_abre():
    d = .55
    x = t(d)
    y = ruido(d, 200, 2600) * env(len(x), .05, .2) * .35 * (1 + np.sin(2 * np.pi * 27 * x))
    y += np.sin(sweep(70, 120, d)) * .25 * env(len(x), .1, .2)
    y[-int(.05 * SR):] += ruido(.05, 500, 3000) * np.exp(-t(.05) * 90)
    return reverb(y, .6, .18)


def luz():
    d = 2.0
    x = t(d)
    y = sum(np.sin(2 * np.pi * f * x) * g for f, g in ((120, .5), (240, .22), (360, .16), (1200, .03)))
    y += ruido(d, 3000, 8000) * .06 * (1 + np.sin(2 * np.pi * 7 * x))
    return y * (.85 + .15 * np.sin(2 * np.pi * 50 * x))


def monitor():
    d = .45
    x = t(d)
    y = ruido(d, 600, 7000) * np.exp(-x * 7) * .6
    y += np.sin(sweep(300, 2400, d)) * .15 * env(len(x), .01, .2)
    y[:int(.02 * SR)] += ruido(.02, 200, 3000)
    return y


def monitor_fecha():
    d = .3
    x = t(d)
    return np.sin(sweep(1800, 120, d)) * .25 * np.exp(-x * 8) + ruido(d, 300, 3000) * np.exp(-x * 20) * .5


def troca():
    return ruido(.16, 900, 9000) * np.exp(-t(.16) * 24) + np.sin(2 * np.pi * 1760 * t(.16)) * np.exp(-t(.16) * 60) * .3


def estatica():
    d = 3.0
    y = ruido(d, 400, 7500) * .35
    y *= 1 + .8 * np.clip(ruido(d, 0, 14) * 12, -1, 1)
    return y


def passos():
    y = np.zeros(int(1.5 * SR))
    for i in range(4):
        d = .22
        x = t(d)
        p = np.sin(sweep(95, 45, d)) * np.exp(-x * 24) + ruido(d, 100, 900) * np.exp(-x * 40) * .8
        pos(y, p, .05 + i * .34 + RNG.normal(0, .02), .7 + .3 * (i % 2), False)
    return reverb(y, 1.2, .35, 1800)


def batida():
    y = np.zeros(int(1.1 * SR))
    for i in (0, .24, .58):
        x = t(.2)
        pos(y, np.sin(sweep(190, 80, .2)) * np.exp(-x * 30) + ruido(.2, 300, 2500) * np.exp(-x * 60), i, .9, False)
    return reverb(y, 1.0, .3, 2500)


def duto():
    y = np.zeros(int(1.4 * SR))
    for i in range(9):
        x = t(.18)
        f = RNG.uniform(240, 700)
        m = sum(np.sin(2 * np.pi * f * k * x) * np.exp(-x * (18 + 8 * k)) for k in (1, 2.4, 3.9))
        pos(y, m * .3 + ruido(.18, 500, 2000) * np.exp(-x * 50), i * .12 + RNG.uniform(0, .05), RNG.uniform(.3, .8), False)
    return reverb(y, .7, .4, 3000)


def risada():
    y = np.zeros(int(1.6 * SR))
    for i in range(6):
        d = .16
        x = t(d)
        ph = sweep(720 - i * 45, 520 - i * 45, d)
        v = sum(np.sin(ph * k) / k for k in (1, 2, 3, 4, 5))
        v = filtro(v, 400, 2600) + ruido(d, 1200, 4000) * .12
        pos(y, v * env(len(x), .02, .07), i * .19, .35, False)
    return reverb(y, 1.3, .4, 3500)


def raposa():
    """corrida da raposa: galope metálico que chega"""
    y = np.zeros(int(2.1 * SR))
    em, passo, g = 0.0, .2, .25
    while em < 1.9:
        x = t(.14)
        p = np.sin(sweep(140, 50, .14)) * np.exp(-x * 30) + ruido(.14, 900, 4500) * np.exp(-x * 45) * .7
        pos(y, p, em, g, False)
        em += passo
        passo *= .91
        g *= 1.11
    return reverb(np.tanh(y), .8, .22)


def toc_raposa():
    y = np.zeros(int(.8 * SR))
    for i in (0, .13, .26, .39):
        x = t(.15)
        pos(y, ruido(.15, 500, 3500) * np.exp(-x * 40) + np.sin(2 * np.pi * 180 * x) * np.exp(-x * 30), i, .9, False)
    return reverb(y, .8, .25)


def mascara():
    d = .5
    x = t(d)
    y = ruido(d, 200, 1600) * np.exp(-x * 12) * .8
    y += np.sin(sweep(260, 90, d)) * np.exp(-x * 14) * .4
    return y


def respiro():
    d = 3.2
    x = t(d)
    forma = np.clip(np.sin(2 * np.pi * x / 3.2), 0, 1) ** 1.5 + .7 * np.clip(-np.sin(2 * np.pi * x / 3.2), 0, 1) ** 2
    return filtro(RNG.standard_normal(len(x)), 180, 1100) * forma * .55


def corda_giro():
    y = np.zeros(int(.5 * SR))
    for i in range(6):
        x = t(.03)
        pos(y, ruido(.03, 1500, 6000) * np.exp(-x * 150) + np.sin(2 * np.pi * (900 + 60 * i) * x) * np.exp(-x * 120) * .4, i * .083, .55, False)
    return y


def alarme():
    d = .9
    x = t(d)
    y = np.zeros_like(x)
    for i in (0, .45):
        n = (x >= i) & (x < i + .25)
        y[n] = np.sin(2 * np.pi * 988 * x[n]) * .35 + np.sin(2 * np.pi * 1482 * x[n]) * .12
    return y


def queda():
    d = 2.2
    x = t(d)
    y = np.sin(sweep(420, 28, d)) * .7 * np.exp(-x * .8)
    y += ruido(d, 100, 1500) * np.exp(-x * 12)
    return reverb(y * env(len(y), .002, .4), 1.5, .3, 2000)


def eco_voz():
    d = 2.4
    x = t(d)
    y = sum(np.sin(2 * np.pi * f * x + 4 * np.sin(2 * np.pi * 4.3 * x)) for f in (174, 233.1, 349.2))
    y = y * env(len(x), 1.2, .6) * .18 + ruido(d, 2000, 5000) * env(len(x), 1.6, .3) * .12
    return reverb(y[::-1], 2.0, .5, 3000)


def coracao():
    y = np.zeros(int(1.0 * SR))
    for em, g in ((0, 1), (.28, .7)):
        x = t(.16)
        pos(y, np.sin(sweep(70, 40, .16)) * np.exp(-x * 22), em, g, False)
    return y


def telefone():
    d = 2.4
    x = t(d)
    toque = (np.sin(2 * np.pi * 440 * x) + np.sin(2 * np.pi * 480 * x)) * .3 * ((x % 1.2) < .8)
    return reverb(filtro(toque, 300, 3000), .6, .2)


def clique():
    x = t(.05)
    return ruido(.05, 800, 5000) * np.exp(-x * 120)


def sem_energia():
    x = t(.35)
    return np.sin(2 * np.pi * 110 * x) * np.sign(np.sin(2 * np.pi * 18 * x)) * .4 * env(len(x), .005, .05)


SONS = {
    # nome: (função, pico de saída, é laço)
    'menu': (menu, .8, True), 'box': (box, .7, True), 'ambiente': (ambiente, .55, True),
    'luz': (luz, .35, True), 'estatica': (estatica, .35, True), 'respiro': (respiro, .5, True),
    'seis': (seis, .85, False), 'apagao': (apagao, .8, False), 'derrota': (derrota, .8, False),
    'susto': (susto, .98, False), 'porta': (porta, .9, False), 'porta_abre': (porta_abre, .6, False),
    'monitor': (monitor, .6, False), 'monitor_fecha': (monitor_fecha, .5, False), 'troca': (troca, .45, False),
    'passos': (passos, .7, False), 'batida': (batida, .85, False), 'duto': (duto, .75, False),
    'risada': (risada, .7, False), 'raposa': (raposa, .85, False), 'toc_raposa': (toc_raposa, .85, False),
    'mascara': (mascara, .6, False), 'corda': (corda_giro, .45, False), 'alarme': (alarme, .4, False),
    'queda': (queda, .85, False), 'eco': (eco_voz, .6, False), 'coracao': (coracao, .7, False),
    'telefone': (telefone, .45, False), 'clique': (clique, .4, False), 'negado': (sem_energia, .35, False),
}


def grava_wav(caminho, x):
    d = (np.clip(x, -1, 1) * 32767).astype('<i2')
    with wave.open(caminho, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(d.tobytes())


def le_wav(caminho):
    with wave.open(caminho, 'rb') as w:
        x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(float) / 32768
        if w.getnchannels() == 2:
            x = x.reshape(-1, 2).mean(1)
        return x, w.getframerate()


def codifica(wav, nome, voz=False):
    os.makedirs(SAIDA, exist_ok=True)
    base = ['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1']
    taxa = '40k' if voz else '64k'
    subprocess.run(base + ['-c:a', 'libopus', '-b:a', '32k' if voz else '56k', os.path.join(SAIDA, nome + '.webm')], check=True)
    subprocess.run(base + ['-c:a', 'aac', '-b:a', taxa, '-ar', str(SR), os.path.join(SAIDA, nome + '.m4a')], check=True)


def fala(i, texto, tmp):
    """voz do Windows (pt-BR) -> tom mais grave -> filtro de telefone, chiado e toque"""
    txt, bruto, grave = (os.path.join(tmp, f'{i}{s}') for s in ('.txt', '.wav', 'g.wav'))
    with open(txt, 'w', encoding='utf-8') as f:
        f.write(texto)
    ps = ("Add-Type -AssemblyName System.Speech;$s=New-Object System.Speech.Synthesis.SpeechSynthesizer;"
          "$s.SelectVoice('Microsoft Maria Desktop');$s.Rate=0;$s.SetOutputToWaveFile('%s');"
          "$s.Speak([IO.File]::ReadAllText('%s',[Text.Encoding]::UTF8));$s.Dispose()") % (bruto, txt)
    subprocess.run(['powershell', '-NoProfile', '-Command', ps], check=True)
    # tom 20% mais grave (voz de senhor), sem alongar a fala
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', bruto, '-af',
                    f'aresample={SR},asetrate={SR}*0.78,aresample={SR},atempo=1.2', '-ac', '1', grave], check=True)
    v, _ = le_wav(grave)
    v = filtro(v, 350, 3100, 3)
    v = np.tanh(v / (np.abs(v).max() + 1e-9) * 2.2) * .7
    chiado = ruido(len(v) / SR, 500, 3000)[:len(v)] * .012
    for _ in range(int(len(v) / SR / 2)):
        p = RNG.integers(0, max(1, len(v) - 500))
        chiado[p:p + 300] += RNG.standard_normal(300) * .08 * np.exp(-np.arange(300) / 60)
    ini = clique() * .6
    return np.concatenate([ini, np.zeros(int(.3 * SR)), v + chiado, np.zeros(int(.2 * SR)), ini])


def main():
    quero = set(sys.argv[1:])
    with tempfile.TemporaryDirectory() as tmp:
        for nome, (fn, pico, laco) in SONS.items():
            if quero and nome not in quero:
                continue
            x = fn()
            x = x / (np.abs(x).max() + 1e-9) * pico
            if not laco:
                x *= env(len(x), .001, .03)
            w = os.path.join(tmp, nome + '.wav')
            grava_wav(w, x)
            codifica(w, nome)
            print(nome, f'{len(x) / SR:.1f}s')
        for i, texto in enumerate(LIGACOES, 1):
            nome = f'lig{i}'
            if quero and nome not in quero:
                continue
            x = fala(i, texto, tmp)
            w = os.path.join(tmp, nome + '.wav')
            grava_wav(w, x)
            codifica(w, nome, True)
            print(nome, f'{len(x) / SR:.1f}s')


if __name__ == '__main__':
    main()
