"""Estúdio de som do Tulpa Arcade: síntese (numpy), música, voz e exportação para a web.

Cada jogo tem o seu tools/<jogo>/audio.py com as composições; aqui ficam só as peças reutilizáveis.
    from som import SR, t, env, sweep, filtro, ruido, reverb, pos, hz, pente, corda, grava_wav, codifica, fala
"""
import os, subprocess, wave
import numpy as np

SR = 44100
RNG = np.random.default_rng(1971)
VOZES = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'vozes')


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


def codifica(wav, nome, saida, voz=False):
    """wav -> saida/nome.webm (opus) e .m4a (aac). Precisa de ffmpeg no PATH"""
    os.makedirs(saida, exist_ok=True)
    base = ['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1']
    taxa = '40k' if voz else '64k'
    subprocess.run(base + ['-c:a', 'libopus', '-b:a', '32k' if voz else '56k', os.path.join(saida, nome + '.webm')], check=True)
    subprocess.run(base + ['-c:a', 'aac', '-b:a', taxa, '-ar', str(SR), os.path.join(saida, nome + '.m4a')], check=True)


def fala(i, texto, tmp, voz='Microsoft Maria Desktop', tom=0.78, borda=None):
    """voz do Windows (pt-BR) -> tom mais grave -> filtro de telefone, chiado e toque"""
    txt, bruto, grave = (os.path.join(tmp, f'{i}{s}') for s in ('.txt', '.wav', 'g.wav'))
    with open(txt, 'w', encoding='utf-8') as f:
        f.write(texto)
    if voz.endswith('.onnx'):
        # Piper (voz neural, offline): instalação em tools/estudio/vozes/, ver docs/reforma/GUIA.md
        py = os.path.join(VOZES, 'venv', 'Scripts', 'python.exe')
        subprocess.run([py, '-m', 'piper', '-m', os.path.join(VOZES, voz), '-f', bruto, '--length-scale', '1.1',
                        '--sentence-silence', '0.45'], input=texto.encode('utf-8'), check=True,
                       env={**os.environ, 'PYTHONUTF8': '1'})
    else:
        ps = ("Add-Type -AssemblyName System.Speech;$s=New-Object System.Speech.Synthesis.SpeechSynthesizer;"
              "$s.SelectVoice('%s');$s.Rate=0;$s.SetOutputToWaveFile('%s');"
              "$s.Speak([IO.File]::ReadAllText('%s',[Text.Encoding]::UTF8));$s.Dispose()") % (voz, bruto, txt)
        subprocess.run(['powershell', '-NoProfile', '-Command', ps], check=True)
    # tom mais grave (voz de senhor), sem alongar a fala
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', bruto, '-af',
                    f'aresample={SR},asetrate={SR}*{tom},aresample={SR},atempo={min(2, .94 / tom):.3f}', '-ac', '1', grave], check=True)
    v, _ = le_wav(grave)
    v = filtro(v, 350, 3100, 3)
    v = np.tanh(v / (np.abs(v).max() + 1e-9) * 2.2) * .7
    chiado = ruido(len(v) / SR + .01, 500, 3000)[:len(v)] * .012
    for _ in range(int(len(v) / SR / 2)):
        p = RNG.integers(0, max(1, len(v) - 500))
        chiado[p:p + 300] += RNG.standard_normal(300) * .08 * np.exp(-np.arange(300) / 60)
    ini = np.zeros(0) if borda is None else borda
    return np.concatenate([ini, np.zeros(int(.3 * SR)), v + chiado, np.zeros(int(.2 * SR)), ini])
