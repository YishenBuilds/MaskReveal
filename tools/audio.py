# 合成 32 秒声轨 out/audio_v2.wav（48kHz 立体声）。只调增益到 -18 LUFS，不用限幅器。
import os, re, subprocess, wave
import numpy as np

SR = 48000
DUR = 32.0
N = int(SR * DUR)
T = np.arange(N) / SR
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'audio_v2.wav')
rng = np.random.default_rng(20261224)
mix = np.zeros((N, 2))


def ramp(a, b):
    p = np.clip((T - a) / (b - a), 0, 1)
    return p * p * (3 - 2 * p)


def lowpass(x, fc):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (f / fc) ** 4), len(x))


def bandnoise(n, lo, hi):
    f = np.fft.rfftfreq(n, 1 / SR)
    s = np.fft.rfft(rng.standard_normal(n))
    s *= (1 / (1 + (lo / np.maximum(f, 1)) ** 4)) / (1 + (f / hi) ** 4)
    x = np.fft.irfft(s, n)
    return x / (np.abs(x).max() + 1e-9)


def add(at, sig, gain=1.0, pan=0.0):
    i = int(at * SR)
    n = min(len(sig), N - i)
    if n <= 0:
        return
    mix[i:i + n, 0] += sig[:n] * gain * np.sqrt((1 - pan) / 2) * 1.414
    mix[i:i + n, 1] += sig[:n] * gain * np.sqrt((1 + pan) / 2) * 1.414


def env(n, attack, decay):
    t = np.arange(n) / SR
    return np.clip(t / attack, 0, 1) * np.exp(-t / decay)


def tap(freq=1500):
    n = int(.09 * SR)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * freq * t) * env(n, .002, .016) + .5 * bandnoise(n, 1800, 6000) * env(n, .001, .005))


def tick():
    n = int(.03 * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * 3100 * t) * env(n, .001, .005) + .4 * bandnoise(n, 3000, 9000) * env(n, .0005, .003)


def thud():
    n = int(.8 * SR)
    t = np.arange(n) / SR
    f = 46 + 50 * np.exp(-t / .06)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .012, .2)
    # 二次谐波，让手机喇叭也听得到
    body += .35 * np.sin(4 * np.pi * np.cumsum(f) / SR) * env(n, .012, .12)
    body += .25 * bandnoise(n, 60, 500) * env(n, .02, .09)
    return body * np.clip((0.8 - t) / .1, 0, 1)


def swell(dur, lo, hi):
    n = int(dur * SR)
    return bandnoise(n, lo, hi) * np.sin(np.pi * np.arange(n) / n) ** 2


# 铺底：低频持续音，越往后越紧，揭晓后让给和弦
tense = ramp(1, 17)
for ch, det in enumerate((-.13, .13)):
    bed = np.sin(2 * np.pi * (55 + det) * T) * .55
    bed += np.sin(2 * np.pi * (82.41 - det) * T) * .35
    bed += np.sin(2 * np.pi * (110 + det * 2) * T) * (.12 + .22 * tense)
    bed += np.sin(2 * np.pi * (164.81 + det) * T) * (.05 + .14 * tense)
    bed += np.sin(2 * np.pi * (233.08 - det) * T) * .09 * ramp(10, 17)
    phase = 2 * np.pi * np.cumsum(.6 + 1.6 * tense) / SR
    bed *= 1 - (.06 + .22 * tense) * (.5 - .5 * np.cos(phase))
    bed += bandnoise(N, 150, 900) * (.10 + .14 * tense)
    mix[:, ch] += bed * .085 * ramp(0, .8) * (.75 + .25 * tense) * (1 - ramp(20.9, 21.2))

# 切镜软击
for at in (2.6, 5.0, 8.4, 10.8, 13.8, 17.0):
    add(at - .02, thud(), .2)
# 标注出现
for at, f, pan in ((.05, 1200, 0), (1.5, 1700, .2), (5.32, 1500, -.25), (5.72, 1600, .3), (6.1, 1250, .1), (6.48, 1100, .1),
                   (10.9, 1300, 0), (13.97, 1150, .1), (14.37, 1700, -.2)):
    add(at, tap(f), .10, pan)
add(9.9, tap(1900), .16, .1)
n = int(.9 * SR)
add(9.9, np.sin(2 * np.pi * 880 * np.arange(n) / SR) * env(n, .005, .22), .045)


# 数角度的滴答：按画面同一条缓动曲线
def angle_ticks(a, b, steps=22):
    for k in range(1, steps + 1):
        q = k / (steps + 1)
        p = (q / 4) ** (1 / 3) if q < .5 else 1 - ((1 - q) * 2) ** (1 / 3) / 2
        add(a + p * (b - a), tick(), .05, .25)


angle_ticks(6.65, 7.75)
angle_ticks(8.7, 9.9)
# 描边、填斜线
for k in range(14):
    add(10.95 + k * .07, tick(), .022, -.3 + .6 * k / 13)
for k in range(12):
    add(12.45 + k * .07, tick(), .024)
add(11.9, swell(.9, 200, 1400), .06)
# 嘴角上扬
add(14.85, swell(.9, 500, 2500), .035)
n = int(.8 * SR)
add(14.85, np.sin(2 * np.pi * np.cumsum(np.linspace(440, 554, n)) / SR) * np.sin(np.pi * np.arange(n) / n) ** 2, .035)

# 扫描声 17.2–20.8：音高由低到高
i0, i1 = int(17.2 * SR), int(20.8 * SR)
u = (T[i0:i1] - 17.2) / (20.8 - 17.2)
freq = 180 * (1150 / 180) ** (u ** 1.25)
ph = 2 * np.pi * np.cumsum(freq) / SR
sweep = np.sin(ph) + .35 * np.sin(2 * ph + .3) + .2 * np.sin(1.503 * ph)
sweep *= .8 + .2 * np.sin(2 * np.pi * np.cumsum(5 + 9 * u) / SR)
sweep = sweep * .075 + bandnoise(i1 - i0, 1200, 7000) * (.02 + .07 * u ** 2)
sweep *= np.clip(u / .08, 0, 1) * (.55 + .45 * u) * np.clip((1 - u) / .015, 0, 1)
mix[i0:i1, 0] += sweep
mix[i0:i1, 1] += np.roll(sweep, 90)

# 和弦落下前的静默
duck = 1 - ramp(20.8, 20.88) * (1 - ramp(21.18, 21.2))
mix *= (.004 + .996 * duck)[:, None]


def chord(at, notes, gain, out_a, out_b):
    i = int(at * SR)
    t = T[i:] - at
    c = np.zeros((N - i, 2))
    for f, g in notes:
        for ch, det in enumerate((-.25, .25)):
            c[:, ch] += (np.sin(2 * np.pi * (f + det) * t) + .18 * np.sin(2 * np.pi * (2 * f + det) * t)) * g
    c *= (np.clip(t / .09, 0, 1) * (.62 + .38 * np.exp(-t / 1.4)) * (1 - ramp(out_a, out_b)[i:]))[:, None]
    mix[i:] += c * gain


# 21.2 温暖低和弦；26.6 收尾和弦（高一层，带九音）
chord(21.2, ((55, .5), (110, 1.0), (164.81, .7), (220, .55), (277.18, .5), (329.63, .32), (493.88, .12)), .062, 26.4, 27.0)
add(21.2, thud(), .2)
chord(26.6, ((55, .55), (110, .9), (220, .7), (277.18, .55), (329.63, .5), (440, .3), (493.88, .22), (659.25, .1)), .062, 30.6, 31.95)
add(26.6, thud(), .14)
# 换脸：短扫过加轻嗒
for at in (23.0, 24.8):
    add(at, swell(.45, 900, 6000), .16, -.2)
    add(at + .4, tap(1600), .11, .2)

mix -= mix.mean(axis=0)
for ch in range(2):
    mix[:, ch] = mix[:, ch] - lowpass(mix[:, ch], 24)
fade = ramp(0, .08) * (1 - ramp(31.6, 31.98))
mix *= fade[:, None]


def write(x):
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with wave.open(OUT, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).round().astype('<i2').tobytes())


def measure():
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', OUT, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True, check=True).stderr
    s = r[r.rindex('Summary:'):]
    return float(re.search(r'I:\s+(-?[\d.]+) LUFS', s)[1]), float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', s)[1])


mix *= .5 / np.abs(mix).max()
write(mix)
loud, peak = measure()
mix *= 10 ** ((-18.0 - loud) / 20)
write(mix)
loud, peak = measure()
print(f'audio_v2.wav 响度 {loud} LUFS，真峰值 {peak} dBTP')
if abs(loud + 18) > 1 or peak > -1.5:
    raise SystemExit('响度或峰值不达标')
