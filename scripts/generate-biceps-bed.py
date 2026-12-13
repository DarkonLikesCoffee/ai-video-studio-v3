#!/usr/bin/env python3
"""Generate a short original, royalty-free electronic workout bed for BicepsRoutine."""

from __future__ import annotations

import argparse
import wave
from pathlib import Path

import numpy as np


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=Path("public/audio/biceps-routine-bed.wav"))
    parser.add_argument("--duration", type=float, default=32.0)
    args = parser.parse_args()

    sample_rate = 44100
    duration = max(1.0, args.duration)
    total = int(sample_rate * duration)
    mix = np.zeros(total, dtype=np.float64)
    rng = np.random.default_rng(20261212)

    def add(start_seconds: float, signal: np.ndarray, gain: float) -> None:
        start = max(0, int(start_seconds * sample_rate))
        end = min(total, start + len(signal))
        if end > start:
            mix[start:end] += signal[:end - start] * gain

    def kick() -> np.ndarray:
        t = np.arange(int(0.30 * sample_rate)) / sample_rate
        phase = 2 * np.pi * (82 * t - 34 * t * t / 0.30)
        return np.sin(phase) * np.exp(-18 * t)

    def snare() -> np.ndarray:
        t = np.arange(int(0.20 * sample_rate)) / sample_rate
        raw = rng.normal(0.0, 1.0, len(t))
        high = np.concatenate(([0.0], np.diff(raw) - 0.72 * np.diff(raw)))
        tonal = 0.22 * np.sin(2 * np.pi * 185 * t)
        return (0.68 * high + tonal) * np.exp(-22 * t)

    def hat() -> np.ndarray:
        t = np.arange(int(0.055 * sample_rate)) / sample_rate
        raw = rng.normal(0.0, 1.0, len(t))
        high = np.concatenate(([0.0], np.diff(raw)))
        return high * np.exp(-62 * t)

    bpm = 108
    beat = 60.0 / bpm
    for beat_index in range(int(duration / beat) + 1):
        t = beat_index * beat
        beat_in_bar = beat_index % 4
        if beat_in_bar in (0, 2):
            add(t, kick(), 0.43)
        if beat_in_bar in (1, 3):
            add(t, snare(), 0.11)
        add(t, hat(), 0.055)
        add(t + beat / 2, hat(), 0.045)

    bass_notes = (55.0, 65.41, 73.42, 82.41)
    for index in range(int(duration / (beat * 2)) + 1):
        t = index * beat * 2
        frequency = bass_notes[(index // 2 + index % 2) % len(bass_notes)]
        local = np.arange(int(0.42 * sample_rate)) / sample_rate
        envelope = np.exp(-5.5 * local)
        signal = (np.sin(2 * np.pi * frequency * local) +
                  0.16 * np.sin(2 * np.pi * frequency * 2 * local)) * envelope
        add(t, signal, 0.20)

    chords = (
        (110.0, 130.81, 164.81),
        (98.0, 123.47, 146.83),
        (82.41, 98.0, 123.47),
        (92.5, 110.0, 138.59),
    )
    for bar in range(int(duration / (beat * 4)) + 1):
        start = bar * beat * 4
        count = min(int(beat * 4 * sample_rate), total - int(start * sample_rate))
        if count <= 0:
            continue
        local = np.arange(count) / sample_rate
        chord = chords[bar % len(chords)]
        signal = sum(np.sin(2 * np.pi * hz * local + phase)
                     for hz, phase in zip(chord, (0.0, 0.7, 1.2))) / 3
        fade = np.minimum(1.0, local / 0.4) * np.minimum(1.0, (beat * 4 - local) / 0.5)
        add(start, signal * fade, 0.045)

    left = np.tanh(mix * 1.12)
    delay = int(0.008 * sample_rate)
    right = np.concatenate((np.zeros(delay), left[:-delay])) * 0.97
    stereo = np.stack((left, right), axis=1)
    peak = float(np.max(np.abs(stereo)))
    stereo *= 0.70 / max(peak, 1e-8)

    output = args.output
    output.parent.mkdir(parents=True, exist_ok=True)
    pcm = (stereo * 32767).astype("<i2")
    with wave.open(str(output), "wb") as target:
        target.setnchannels(2)
        target.setsampwidth(2)
        target.setframerate(sample_rate)
        target.writeframes(pcm.tobytes())

    print(f"Generated original {duration:.1f}s stereo workout bed: {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
