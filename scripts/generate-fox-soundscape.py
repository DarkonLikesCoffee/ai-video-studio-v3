#!/usr/bin/env python3
"""Generate an original woodland ambience and restrained cinematic music bed."""

from __future__ import annotations

import argparse
import wave
from pathlib import Path

import numpy as np


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=Path("public/audio/fox-wildlife-documentary-soundscape.wav"))
    parser.add_argument("--duration", type=float, default=36.0)
    args = parser.parse_args()

    sr = 44100
    duration = max(1.0, args.duration)
    count = int(sr * duration)
    time = np.arange(count, dtype=np.float64) / sr
    rng = np.random.default_rng(20261214)
    left = np.zeros(count, dtype=np.float64)
    right = np.zeros(count, dtype=np.float64)

    def add(signal: np.ndarray, start: float, gain: float, pan: float = 0.0) -> None:
        offset = max(0, int(start * sr))
        end = min(count, offset + len(signal))
        if end <= offset:
            return
        signal = signal[:end - offset] * gain
        left[offset:end] += signal * np.sqrt((1.0 - pan) * 0.5)
        right[offset:end] += signal * np.sqrt((1.0 + pan) * 0.5)

    # A quiet, wide stereo creek: filtered noise with a slow, irregular current.
    raw = rng.normal(0.0, 1.0, count)
    spectrum = np.fft.rfft(raw)
    hz = np.fft.rfftfreq(count, 1 / sr)
    band = (1.0 - np.exp(-(hz / 420.0) ** 2)) * np.exp(-(hz / 7200.0) ** 2)
    water = np.fft.irfft(spectrum * band, n=count)
    water /= max(float(np.max(np.abs(water))), 1e-8)
    water_envelope = 0.42 + 0.08 * np.sin(2 * np.pi * 0.11 * time + 0.8) + 0.035 * np.sin(2 * np.pi * 0.037 * time)
    add(water * water_envelope, 0, 0.075, -0.22)
    add(water * water_envelope, 0, 0.068, 0.25)

    # Soft forest air and leaf movement.
    wind_raw = rng.normal(0.0, 1.0, count)
    wind_spec = np.fft.rfft(wind_raw)
    wind_band = np.exp(-(hz / 650.0) ** 2) * np.exp(-(180.0 / np.maximum(hz, 1.0)) ** 2)
    wind = np.fft.irfft(wind_spec * wind_band, n=count)
    wind /= max(float(np.max(np.abs(wind))), 1e-8)
    wind_env = 0.55 + 0.22 * np.sin(2 * np.pi * 0.035 * time) ** 2
    add(wind * wind_env, 0, 0.035, 0.12)

    for start in (3.4, 8.8, 14.6, 21.3, 27.1, 32.2):
        length = int((1.1 + rng.random() * 0.8) * sr)
        local = np.arange(length) / sr
        noise = rng.normal(0.0, 1.0, length)
        filtered = np.concatenate(([0.0], np.diff(noise)))
        swell = np.sin(np.pi * np.minimum(1.0, local / (length / sr))) ** 1.7
        add(filtered * swell, start, 0.016, float(rng.uniform(-0.75, 0.75)))

    # Distant birds: a few brief, high, gently bending whistles. Kept well behind speech.
    for start, base, pan in (
        (2.1, 2450, -0.65), (6.6, 2880, 0.48), (11.8, 2260, 0.72),
        (16.9, 2750, -0.42), (22.8, 2520, 0.55), (29.2, 3040, -0.7),
        (33.0, 2380, 0.28),
    ):
        length = int((0.32 + rng.random() * 0.2) * sr)
        local = np.arange(length) / sr
        sweep = base + 430 * np.sin(np.pi * local / (length / sr))
        phase = 2 * np.pi * np.cumsum(sweep) / sr
        envelope = np.sin(np.pi * local / (length / sr)) ** 2
        chirp = np.sin(phase) * envelope
        add(chirp, start, 0.018, pan)

    # Original cinematic score: slow warm chord pads and sparse bell-like piano notes.
    chords = (
        (130.81, 164.81, 196.00, 246.94),  # Cmaj7
        (110.00, 130.81, 164.81, 196.00),  # Am7
        (146.83, 174.61, 220.00, 261.63),  # Dm7 colour
        (98.00, 123.47, 146.83, 196.00),   # Gsus
    )
    bar_seconds = 9.0
    for bar, chord in enumerate(chords):
        start = bar * bar_seconds
        end = min(duration, start + bar_seconds)
        if end <= start:
            continue
        i0, i1 = int(start * sr), int(end * sr)
        local = time[i0:i1] - start
        fade_in = np.minimum(1.0, local / 1.8)
        fade_out = np.minimum(1.0, (end - start - local) / 1.4)
        envelope = np.minimum(fade_in, fade_out)
        pad = np.zeros_like(local)
        for index, frequency in enumerate(chord):
            phase = (index * 0.73) + bar * 0.31
            vibrato = 1.0 + 0.0015 * np.sin(2 * np.pi * 0.19 * local + phase)
            pad += np.sin(2 * np.pi * frequency * vibrato * local + phase)
            pad += 0.17 * np.sin(2 * np.pi * frequency * 2.003 * local + phase * 0.7)
        pad /= len(chord) * 1.17
        pad *= envelope * (0.65 + 0.12 * np.sin(2 * np.pi * 0.08 * local))
        add(pad, start, 0.060, -0.05 if bar % 2 == 0 else 0.05)

    melody = (523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.00, 698.46, 523.25, 659.25, 783.99, 987.77)
    for index, frequency in enumerate(melody):
        start = 1.0 + index * 2.85
        length = 1.35
        n = int(length * sr)
        local = np.arange(n) / sr
        attack = np.minimum(1.0, local / 0.035)
        envelope = attack * np.exp(-2.8 * local) * np.minimum(1.0, (length - local) / 0.16)
        note = (np.sin(2 * np.pi * frequency * local) +
                0.28 * np.sin(2 * np.pi * frequency * 2.01 * local) +
                0.08 * np.sin(2 * np.pi * frequency * 3.98 * local))
        add(note * envelope, start, 0.026, (-0.3 if index % 2 == 0 else 0.3))

    # Gentle fade at the head and tail, soft limiting, and conservative master gain.
    fade = np.minimum(1.0, time / 1.0) * np.minimum(1.0, (duration - time) / 1.2)
    left = np.tanh(left * fade * 1.18)
    right = np.tanh(right * fade * 1.18)
    stereo = np.stack((left, right), axis=1)
    peak = float(np.max(np.abs(stereo)))
    stereo *= 0.58 / max(peak, 1e-8)

    args.output.parent.mkdir(parents=True, exist_ok=True)
    pcm = (stereo * 32767).astype("<i2")
    with wave.open(str(args.output), "wb") as target:
        target.setnchannels(2)
        target.setsampwidth(2)
        target.setframerate(sr)
        target.writeframes(pcm.tobytes())

    print(f"Generated {duration:.1f}s stereo woodland soundscape: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
