"""Santa María. Original score and sound design, synthesized from scratch.
Run with NumPy and ffmpeg after narrate.py. No sample libraries required.
"""
from pathlib import Path
import subprocess
import numpy as np

OUT = Path(__file__).resolve().parents[1] / 'audio'
SR = 32000
N = SR * 74
TAU = np.pi * 2
rng = np.random.default_rng(1536)


def time(seconds):
    return np.arange(round(seconds * SR)) / SR


def noise(n, low, high):
    # Band-limit gently so that there are no sharp edges in the spectrum.
    f = np.fft.rfftfreq(n, 1/SR)
    spectrum = np.fft.rfft(rng.standard_normal(n))
    filtered = np.fft.irfft(spectrum * (f/(f+low))**2 / (1+(f/high)**4), n)
    return filtered / filtered.std()


def add(track, start, x, pan):
    i = round(start * SR)
    n = min(len(x), len(track)-i)
    if n > 0:
        track[i:i+n] += x[:n, None] * np.sqrt([.5-.5*pan, .5+.5*pan])


def room(x, decay, mix):
    # Independent diffuse tails and early stone reflections for each ear.
    for ch in range(2):
        t = time(decay)
        ir = noise(len(t), 120, 3100) * np.exp(-6.9*t/decay) * np.clip((t-.028)*28, 0, 1)
        ir *= mix / np.linalg.norm(ir)
        for delay, gain in [(.041,.31),(.079,.2),(.136,.17),(.211,.11)]:
            ir[round(SR*(delay+rng.uniform(0,.01)))] += gain
        n = len(x) + len(ir)
        wet = np.fft.irfft(np.fft.rfft(ir,n)*np.fft.rfft(x[:,ch],n),n)
        x[:,ch] += wet[:len(x)]
    return x


def pipe(midi, length, solo):
    # Twin ranks of stopped flutes, slight differences in tuning and speech.
    t = time(length + .32)
    y = np.zeros_like(t)
    for detune, volume in [(0,1), (rng.uniform(1.7,4.2),.36)]:
        f = 440 * 2**((midi-69+detune/100)/12)
        phase = TAU*f*(t+.00034*np.exp(-30*t)+.00003*np.sin(TAU*2*t)) + rng.uniform(0, TAU)
        partials = [1,.29,.42,.085,.12,.034,.025] if solo else [1,.19,.29,.045,.089,.02,.025]
        for k, amp in enumerate(partials,1):
            y += volume*amp*np.sin(phase*k)*np.clip(t*(6+1.5*k),0,1)
    y += (.15*np.exp(-23*t)+.011)*noise(len(t), 500, 3000)
    return y * np.clip(t/.032,0,1) * np.exp(-16*np.maximum(t-length,0))


def pluck(midi):
    t = time(3.2)
    f = 440 * 2**((midi-69)/12)
    y = .2 * noise(len(t), 470, 4400) * np.exp(-90*t)
    for k in range(1,11):
        y += (np.sin(k*.71)/k * np.sin(TAU*f*k*(1+.00004*k*k)*t) *
              np.exp(-(1.25+.41*k)*t))
    return y * np.clip(340*t,0,1)


def score():
    # A quiet procession in D. Bass, inner voice, then the upper line in beats.
    bars = [
        (38,57,[(62,3),(64,1)]), (41,57,[(65,2),(64,1),(62,1)]),
        (48,55,[(64,3),(67,1)]), (43,58,[(65,1),(64,1),(62,2)]),
        (38,53,[(57,4)]), (46,53,[(62,2),(60,1),(58,1)]),
        (43,50,[(58,3),(57,1)]), (45,52,[(55,2),(57,2)]),
        (38,53,[(62,4)]), (41,57,[(60,2),(65,2)]),
        (48,55,[(64,2),(62,1),(60,1)]), (46,53,[(62,3),(65,1)]),
        (43,58,[(67,2),(65,1),(64,1)]), (38,57,[(65,1),(64,1),(62,2)]),
        (45,52,[(62,2),(61,2)]), (38,57,[(62,4)]), (38,54,[(62,3.8)])]
    x = np.zeros((N,2))
    for j,(bass,inner,melody) in enumerate(bars):
        start = .18 + 4*j
        strength = [1,.8,.7,.74,.8,.63,.54,.52,.78,.76,.82,.86,.92,.78,.67,.87,.79][j]
        add(x,start,pipe(bass,3.94,False)*strength*.75,-.18)
        add(x,start+.086,pipe(inner,3.81,False)*strength*.41,.26)
        at = start+.06
        for note, duration in melody:
            add(x,at,pipe(note,duration-.07,True)*strength*.63, .06)
            at += duration
        if j in (0,1,3,4,8,9,11,12,15,16):
            for beat,note in [(0,bass+12),(.39,inner),(.81,melody[0][0]),(2.07,inner+12)]:
                if beat>2 and j%2: continue
                add(x,start+beat+rng.uniform(0,.05),pluck(note)*rng.uniform(.8,1.3),-.4+beat*.38)
    return room(x,3.6,.89)


def bridge():
    # Footfalls approach across stone, then stop. A second walker passes farther away.
    x = np.zeros((N,2))
    for start, count, level in [(.29,7,.42),(42.1,9,.13)]:
        for i in range(count):
            t = time(.46)
            heel = (.53*noise(len(t),70,430)+.32*noise(len(t),800,3600)+
                    .53*np.sin(TAU*rng.uniform(105,158)*t))*np.exp(-36*t)
            sole = noise(len(t),110,1700)*np.exp(-((t-.086)/.047)**2)
            step = (heel + .26*sole)*np.clip(t*550,0,1)
            pan = (i/count-.5)*.98
            add(x,start,step*rng.uniform(.78,1.04)*level,pan)
            start += rng.uniform(.55,.74)
    room(x,1.24,.39)
    # Different scales of currents, with small random splashes in the foreground.
    for low, high, vol in [(65,380,.026),(200,1400,.023),(1050,4450,.011)]:
        for pan in [-.84,0,.84]:
            n = round(rng.uniform(80,270))
            swell = np.interp(np.arange(N),np.linspace(0,N,n),rng.uniform(.48,1.25,n))
            add(x,0,noise(N,low,high)*swell*vol,pan)
    for _ in range(3300):
        t = time(.087)
        f = rng.uniform(470,2450)
        pop = np.sin(TAU*f*t*(1+.65*t)) * np.exp(-t*rng.uniform(53,125))*np.clip(500*t,0,1)
        add(x,rng.uniform(0,74),pop*rng.uniform(.006,.047),rng.uniform(-1,1))
    return x


def render(name, x, loudness):
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','2',
                    '-i','pipe:0','-af',f'loudnorm=I={loudness}:TP=-2:LRA=12,afade=t=in:d=1,afade=t=out:st=72:d=2',
                    '-ar',str(SR),'-c:a','aac','-b:a','128k','-movflags','+faststart',
                    str(OUT / (name+'.m4a'))],input=x.astype('<f4').tobytes(),check=True)


if __name__ == '__main__':
    render('organ',score(),-18)
    render('river',bridge(),-21)
