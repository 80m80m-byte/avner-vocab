#!/usr/bin/env python3
"""Shared TTS post-process: trim leading/trailing silence, loudness-normalize,
and shift karaoke word timings by the amount of lead that was removed.
Duration is not stretched, so word-by-word sync stays valid."""
from __future__ import annotations

import array
import json
import re
import subprocess
import tempfile
import wave
from pathlib import Path

FFMPEG = "ffmpeg"
# Target for speech on a phone speaker. Linear second pass keeps duration unchanged.
LOUDNORM_I = -16.0
LOUDNORM_TP = -1.5
LOUDNORM_LRA = 11.0
# Keep a little air after the cut so words aren't chopped.
PAD_LEAD_S = 0.07
PAD_TAIL_S = 0.10
SILENCE_DB = -38.0
MIN_KEEP_S = 0.12
MP3_BITRATE = "80k"

# Voices and rate chosen after side-by-side generation (see commit message).
EN_VOICE = "en-US-AvaMultilingualNeural"
HE_VOICE = "he-IL-HilaNeural"
RATE = "-15%"

SETTINGS = {
    "en_voice": EN_VOICE,
    "he_voice": HE_VOICE,
    "rate": RATE,
    "process": "trim-pad-loudnorm-v1",
    "loudnorm_I": LOUDNORM_I,
}


def run(args):
    return subprocess.run(args, capture_output=True, text=True)


def decode_wav(src: Path, dst: Path, sr: int = 24000):
    r = run([
        FFMPEG, "-y", "-i", str(src),
        "-ac", "1", "-ar", str(sr), "-sample_fmt", "s16",
        str(dst),
    ])
    if r.returncode != 0 or not dst.exists() or dst.stat().st_size < 100:
        raise RuntimeError(f"decode failed: {r.stderr[-400:]}")


def measure_trim(wav: Path):
    with wave.open(str(wav), "rb") as w:
        ch, sw, sr, nframes, _, _ = w.getparams()
        if ch != 1 or sw != 2:
            raise RuntimeError(f"expected mono s16, got ch={ch} sw={sw}")
        samples = array.array("h")
        samples.frombytes(w.readframes(nframes))
    dur = (nframes / sr) if sr else 0.0
    if not samples:
        return 0.0, dur, dur
    thresh = (10 ** (SILENCE_DB / 20.0)) * 32768.0
    first = 0
    for i, s in enumerate(samples):
        if abs(s) >= thresh:
            first = i
            break
    last = len(samples) - 1
    for i in range(len(samples) - 1, -1, -1):
        if abs(samples[i]) >= thresh:
            last = i
            break
    start = max(0.0, first / sr - PAD_LEAD_S)
    end = min(dur, last / sr + PAD_TAIL_S)
    if end - start < MIN_KEEP_S:
        return 0.0, dur, dur
    return start, end, dur


def _parse_loudnorm(stderr: str):
    m = re.search(r"\{\s*\"input_i\"[\s\S]*?\}", stderr)
    if not m:
        return None
    try:
        return json.loads(m.group(0))
    except json.JSONDecodeError:
        return None


def loudnorm(src: Path, dst: Path):
    af = f"loudnorm=I={LOUDNORM_I}:TP={LOUDNORM_TP}:LRA={LOUDNORM_LRA}:print_format=json"
    r = run([FFMPEG, "-y", "-i", str(src), "-af", af, "-f", "null", "-"])
    stats = _parse_loudnorm(r.stderr)
    if stats:
        try:
            measured_i = float(stats.get("input_i", "nan"))
        except ValueError:
            measured_i = float("nan")
        if measured_i == measured_i and abs(measured_i) < 70:  # not NaN/inf
            af2 = (
                f"loudnorm=I={LOUDNORM_I}:TP={LOUDNORM_TP}:LRA={LOUDNORM_LRA}"
                f":measured_I={stats['input_i']}:measured_TP={stats['input_tp']}"
                f":measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}"
                f":linear=true:print_format=summary"
            )
            r2 = run([
                FFMPEG, "-y", "-i", str(src), "-af", af2,
                "-c:a", "pcm_s16le", str(dst),
            ])
            if r2.returncode == 0 and dst.exists() and dst.stat().st_size > 100:
                return "loudnorm"
    # Short clips can make loudnorm unhappy — peak-normalize instead.
    r3 = run([
        FFMPEG, "-y", "-i", str(src),
        "-af", "volume=0dB:precision=fixed,dynaudnorm=f=75:g=11:p=0.9",
        "-c:a", "pcm_s16le", str(dst),
    ])
    # Prefer a simple peak cap if dynaudnorm also fails
    if r3.returncode != 0 or not dst.exists():
        r4 = run([
            FFMPEG, "-y", "-i", str(src),
            "-af", "alimiter=limit=0.84",
            "-c:a", "pcm_s16le", str(dst),
        ])
        if r4.returncode != 0:
            # last resort: copy
            dst.write_bytes(src.read_bytes())
            return "copy"
        return "limiter"
    return "dynaudnorm"


def encode_mp3(src: Path, dst: Path):
    r = run([
        FFMPEG, "-y", "-i", str(src),
        "-c:a", "libmp3lame", "-b:a", MP3_BITRATE, "-ac", "1", "-ar", "24000",
        str(dst),
    ])
    if r.returncode != 0 or not dst.exists() or dst.stat().st_size < 200:
        raise RuntimeError(f"mp3 encode failed: {r.stderr[-400:]}")


def shift_words(words, lead_s):
    if not words or lead_s <= 0:
        return words
    out = []
    for w in words:
        nw = dict(w)
        nw["t"] = round(max(0.0, float(w["t"]) - lead_s), 3)
        out.append(nw)
    return out


def process_mp3(path: Path, words=None):
    """Trim + normalize in place. Returns adjusted word timings (or None)."""
    path = Path(path)
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        raw = td / "raw.wav"
        trimmed = td / "trim.wav"
        normed = td / "norm.wav"
        out = td / "out.mp3"
        decode_wav(path, raw)
        start, end, _dur = measure_trim(raw)
        r = run([
            FFMPEG, "-y", "-i", str(raw),
            "-ss", f"{start:.4f}", "-to", f"{end:.4f}",
            "-c:a", "pcm_s16le", str(trimmed),
        ])
        if r.returncode != 0 or not trimmed.exists():
            trimmed = raw
            start = 0.0
        loudnorm(trimmed, normed)
        src = normed if normed.exists() and normed.stat().st_size > 100 else trimmed
        encode_mp3(src, out)
        path.write_bytes(out.read_bytes())
    return shift_words(words, start) if words is not None else words


def probe_duration(path: Path) -> float:
    r = run([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(path),
    ])
    try:
        return float(r.stdout.strip())
    except ValueError:
        return 0.0
