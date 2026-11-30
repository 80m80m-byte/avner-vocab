#!/usr/bin/env python3
"""Generate EN/HE MP3s + word timings for the blog/reading module."""
import asyncio
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
EN_DIR = ROOT / "audio" / "blog" / "en"
HE_DIR = ROOT / "audio" / "blog" / "he"
EN_DIR.mkdir(parents=True, exist_ok=True)
HE_DIR.mkdir(parents=True, exist_ok=True)
TIMINGS_PATH = ROOT / "audio" / "blog" / "timings.json"

from audio_process import EN_VOICE, HE_VOICE, RATE, process_mp3, SETTINGS
STAMP = "{en_voice}|{he_voice}|{rate}|{process}".format(**SETTINGS)


import subprocess as _sp

# All phrases come from js/blog-data.js (single source) + vocab example sentences.
_dump = json.loads(_sp.check_output(["node", "-e", r"""
const fs=require('fs');
const B=require('./js/blog-data.js');
eval(fs.readFileSync('js/words.js','utf8')+';global.W=WORDS');
const out=Object.values(B.phrases).map(p=>[p.id,p.en,p.he]);
for (const w of W) out.push(['ex-'+w.id, w.exampleEn, w.exampleHe]);
console.log(JSON.stringify(out));
"""], cwd=str(ROOT)))
PHRASES = [tuple(x) for x in _dump]

WORD_RE = re.compile(r"[A-Za-z0-9']+")
_words = {}
for _id, en, he in PHRASES:
    for w in WORD_RE.findall(en or ""):
        k = re.sub(r"[^a-z0-9]", "", w.lower())
        if k and k not in _words:
            _words[k] = w
for k, w in _words.items():
    PHRASES.append(("w-" + k, w, ""))

_seen = set(); _u = []
for it in PHRASES:
    if it[0] in _seen:
        continue
    _seen.add(it[0]); _u.append(it)
PHRASES = _u


async def synth(text, voice, path, collect=True):
    import edge_tts
    last_err = None
    for attempt in range(3):
        words = []
        try:
            comm = edge_tts.Communicate(text, voice, rate=RATE, boundary="WordBoundary")
            audio = b""
            async for chunk in comm.stream():
                if chunk["type"] == "audio":
                    audio += chunk["data"]
                elif chunk["type"] == "WordBoundary" and collect:
                    words.append({
                        "text": chunk["text"],
                        "t": round(chunk["offset"] / 10_000_000, 3),
                        "d": round(chunk["duration"] / 10_000_000, 3),
                    })
            if len(audio) < 400:
                raise RuntimeError(f"too small: {len(audio)}")
            path.write_bytes(audio)
            words = process_mp3(path, words)
            return words, path.stat().st_size
        except Exception as e:
            last_err = e
            if path.exists():
                path.unlink()
            await asyncio.sleep(0.7 * (attempt + 1))
    raise last_err


async def main():
    timings = {}
    if TIMINGS_PATH.exists():
        try:
            timings = json.loads(TIMINGS_PATH.read_text())
        except Exception:
            timings = {}

    sem = asyncio.Semaphore(4)
    failed = []

    async def one(pid, en, he):
        async with sem:
            rec = timings.get(pid, {})
            if en:
                p = EN_DIR / f"{pid}.mp3"
                fresh = rec.get("en", {}).get("stamp") == STAMP
                need = (not p.exists()) or p.stat().st_size < 400 or not fresh
                if need:
                    words, size = await synth(en, EN_VOICE, p)
                    rec["en"] = {"words": words, "stamp": STAMP}
                    print(f"EN {pid:32s} {size:6d}  {en!r}")
            if he:
                p = HE_DIR / f"{pid}.mp3"
                fresh = rec.get("he", {}).get("stamp") == STAMP
                need = (not p.exists()) or p.stat().st_size < 400 or not fresh
                if need:
                    words, size = await synth(he, HE_VOICE, p)
                    rec["he"] = {"words": words, "stamp": STAMP}
                    print(f"HE {pid:32s} {size:6d}  {he!r}")
            if rec:
                timings[pid] = rec
                # Flush often so a crash can resume without regenerating finished files.
                if sum(1 for v in timings.values() if v.get("en", {}).get("stamp") == STAMP) % 25 == 0:
                    TIMINGS_PATH.write_text(json.dumps(timings, ensure_ascii=False, indent=0))

    tasks = [one(pid, en, he) for pid, en, he in PHRASES]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    for (pid, en, he), res in zip(PHRASES, results):
        if isinstance(res, Exception):
            failed.append((pid, res))
            print("FAIL", pid, res)

    TIMINGS_PATH.write_text(json.dumps(timings, ensure_ascii=False, indent=0))
    missing = []
    for pid, en, he in PHRASES:
        if en and (not (EN_DIR / f"{pid}.mp3").exists() or (EN_DIR / f"{pid}.mp3").stat().st_size < 400):
            missing.append(f"en/{pid}")
        if he and (not (HE_DIR / f"{pid}.mp3").exists() or (HE_DIR / f"{pid}.mp3").stat().st_size < 400):
            missing.append(f"he/{pid}")
    print("---")
    print(f"phrases={len(PHRASES)} failed={len(failed)} missing={len(missing)} stamp={STAMP}")
    print(f"en files={len(list(EN_DIR.glob('*.mp3')))} he files={len(list(HE_DIR.glob('*.mp3')))}")
    for m in missing:
        print("MISSING", m)


if __name__ == "__main__":
    asyncio.run(main())
