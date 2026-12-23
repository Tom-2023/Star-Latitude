"""Build the B/C cuts from CC0 references. Needs numpy, soundfile, scipy and ffmpeg.
Usage: python tools/render-title-sounds.py SAMPLE_CACHE MEASUREMENT_DIRECTORY
Render is deterministic. The installed application uses the four mastered files offline.
"""
import argparse
import hashlib
import json
import subprocess
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal

SR = 48000
HERE = Path(__file__).resolve().parent
TARGET = HERE.parent / "star-big-title-0.3.0" / "src"


def load_samples(folder):
    data = {}
    folder.mkdir(parents=True, exist_ok=True)
    for file, (_, url, digest) in json.loads((HERE / "title-cc0.json").read_text()).items():
        local = folder / file
        if not local.exists():
            payload = urllib.request.urlopen(url, timeout=30).read()
            if hashlib.sha256(payload).hexdigest() != digest:
                raise ValueError("Source changed " + file)
            local.write_bytes(payload)
        if hashlib.sha256(local.read_bytes()).hexdigest() != digest:
            raise ValueError("Unexpected sample " + file)
        a, rate = sf.read(local, always_2d=True)
        a = signal.resample_poly(a.mean(axis=1), SR, rate)
        data[local.stem] = a / np.max(np.abs(a))
    return data


def band(x, lo, hi):
    return signal.sosfilt(signal.butter(3, (lo, hi), fs=SR, btype="band", output="sos"), x)


def make_cut(samples, brief, seconds):
    rng = np.random.default_rng(1324 + int(20 * seconds) + brief)
    t = np.arange(int(SR * (seconds + .34))) / SR
    y = np.zeros_like(t)
    tau = 2 * np.pi

    def mix(at, v, gain):
        i = max(0, round(at * SR))
        a = v[:max(0, len(t) - i)]
        y[i:i + len(a)] += gain * a

    def clip(at, name, gain, speed=1., cutoff=5700, reverse=False):
        x = samples[name]
        a = np.interp(np.arange(0, len(x), speed), np.arange(len(x)), x)
        a = band(a[::-1] if reverse else a, 53, cutoff)
        mix(at, a * signal.windows.tukey(len(a), .016), gain)

    def resonance(at, freq, gain, decay, glide=0., rise=.006):
        # An additive metal resonance. The pitch settles, the transient stays dry.
        w = tau * (freq*t + glide*.034*(1 - np.exp(-t/.034)))
        env = (1-np.exp(-t/rise))*np.exp(-t/decay)
        mix(at, (np.sin(w) + .22*np.sin(2.011*w+.4) + .09*np.sin(4.063*w))*env, gain)

    def wind(lo, hi, gain, center, span):
        a = band(rng.normal(0, 1, len(y)), lo, hi)
        a *= gain / np.std(a)
        y[:] += a * np.exp(-((t - center*seconds)/(span*seconds))**2)

    if brief:
        clip(.026, "ui-unlock-click", .40, .71)
        resonance(.039, 134, .43, .122, 158)
        clip(.132*seconds, "ui-tab-switch", .19, .64)
        wind(390, 2700, .014, .36, .20)
        # The C headline uses 22 steps at 9..27% of the source animation.
        for i in range(22):
            u = i/21
            at = (.09+.18*u)*seconds/.4285 + rng.uniform(-.002,.002)
            accent = (1 if i in (0, 6, 10, 16, 21) else .60) * rng.uniform(.74,1)
            clip(at, "ui-typing-tick", .40*accent, rng.uniform(.64,1.12), 5300)
            resonance(at, rng.choice([273,319,410]), .18*accent, .015, 166, .0013)
            if i in (3,9,17):
                clip(at+.008,"ui-click-soft",.16,.85)
        clip(.63*seconds, "ui-toggle-on", .28, .71)
        resonance(.625*seconds, 174, .30, .102, 98)
        for j in range(6):
            clip((.68+.042*j)*seconds, "ui-typing-tick", .14-.008*j, .78+.043*j)
        clip(.934*seconds, "ui-click-soft", .36, .62)
        resonance(.941*seconds, 654, .10, .065)
        resonance(.955*seconds, 327, .118, .086)
    else:
        # B descends as a continuous light-field scan. No keyboard or warning beep.
        clip(.03, "ui-send-swoosh", .19, .54, cutoff=3600, reverse=True)
        resonance(.022, 123, .30, .25, 72, .029)
        wind(94, 530, .083, .30, .188)
        wind(812, 3560, .026, .38, .148)
        clip(.19*seconds, "foley-paper-swipe", .18, .53, 3100)
        for i, f in enumerate((164.81,246.94,329.63)):
            w = tau*f*(t+.0033*seconds*(1-np.exp(-t/(.21*seconds))))
            y += np.sin(w) * (.105/(1+.56*i))*np.exp(-((t/seconds-.38-.087*i)/.234)**2)
        clip(.553*seconds, "game-impact-hit", .36, .59, cutoff=1530)
        resonance(.56*seconds, 82.41, .39, .207, 50)
        wind(280, 1680, .023, .736, .128)
        clip(.771*seconds, "ui-send-swoosh", .11, .9, 3550)
        resonance(.809*seconds, 494, .086, .13, 4, .025)
        resonance(.819*seconds, 741, .047, .145, 0, .028)
    # A short, low level early reflection for depth on a mono speaker.
    dry = y.copy()
    for delay, mix_level in [(.031, .113),(.049,-.067),(.081,.045),(.13,.031)]:
        mix(delay, dry, mix_level)
    return np.tanh(band(y, 56, 6380)*1.55)*signal.windows.tukey(len(y),.065)


def measure(file):
    proc = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(file),
                           "-af", "loudnorm=I=-24:TP=-3:LRA=7:print_format=json",
                           "-f", "null", "-"], capture_output=True, check=True)
    text = proc.stderr.decode(errors="replace")
    obj = json.loads(text[text.rfind("{"):text.rfind("}")+1])
    return {"integrated_lufs":float(obj["input_i"]), "true_peak_dbtp":float(obj["input_tp"])}


def render(cache, reports):
    samples = load_samples(cache)
    reports.mkdir(parents=True, exist_ok=True)
    results = {}
    for style in ("cinematic","tactical"):
        for length, sec in [("short",1.5),("long",3.)]:
            name = f"{style}-03-{length}.wav"
            y = make_cut(samples, style=="tactical", sec)
            preview = reports / "check.wav"
            sf.write(preview, y, SR, subtype="FLOAT")
            a = measure(preview)
            delta = min(-24.-a["integrated_lufs"], -3.25-a["true_peak_dbtp"])
            sf.write(TARGET/name, y*10**(delta/20), SR, subtype="PCM_16")
            results[name] = {**measure(TARGET/name), "duration":len(y)/SR}
            preview.unlink()
    (reports/"audio_mix.json").write_text(json.dumps(results, indent=2)+"\n")
    print(json.dumps(results))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("cache",type=Path)
    parser.add_argument("reports",type=Path)
    args = parser.parse_args()
    render(args.cache, args.reports)
