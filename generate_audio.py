#!/usr/bin/env python3
import asyncio
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent
EN_DIR = ROOT / "audio" / "en"
HE_DIR = ROOT / "audio" / "he"
EN_DIR.mkdir(parents=True, exist_ok=True)
HE_DIR.mkdir(parents=True, exist_ok=True)

# id, english to speak, hebrew to speak
WORDS = [
    ("boat", "boat", "סירה"),
    ("island", "island", "אי"),
    ("sea", "sea", "ים"),
    ("minutes", "minutes", "דקות"),
    ("more", "more", "עוד"),
    ("bring-food", "bring food", "להביא אוכל"),
    ("lunch", "lunch", "ארוחת צהריים"),
    ("people", "people", "אנשים"),
    ("because", "because", "כי"),
    ("a-lot-of", "a lot of", "הרבה"),
    ("team", "team", "צוות"),
    ("famous", "famous", "מפורסם"),
    ("tasty", "tasty", "טעים"),
    ("comfortable", "comfortable", "נוח"),
    ("give-a-kiss", "give a kiss", "לתת נשיקה"),
    ("usually", "usually", "בדרך כלל"),
    ("late", "late", "מאוחר"),
    ("make-a-mistake", "make a mistake", "לעשות טעות"),
    ("come-home", "come home", "לבוא הביתה"),
    ("believe", "believe", "להאמין"),
    ("kiss", "kiss", "נשיקה"),
    ("pocket", "pocket", "כיס"),
    ("competition", "competition", "תחרות"),
    ("need", "need", "צריך"),
    ("get-off", "get off", "לרדת מהאוטובוס"),
    ("the-cold", "the cold", "הקור"),
    ("massage", "massage", "עיסוי"),
    ("invite", "invite", "להזמין"),
    ("miss", "miss", "להתגעגע"),
    ("plane", "plane", "מטוס"),
    ("collect", "collect", "לאסוף"),
    ("arrive", "arrive", "להגיע"),
    ("take-the-bus", "take the bus", "לנסוע באוטובוס"),
    ("take-a-picture", "take a picture", "לצלם"),
    ("always", "always", "תמיד"),
    ("restaurant", "restaurant", "מסעדה"),
    ("order", "order", "להזמין אוכל"),
    ("keep", "keep", "לשמור"),
    ("get-the-flu", "get the flu", "לחלות בשפעת"),
    ("cost", "cost", "לעלות"),
    ("get-on", "get on", "לעלות לאוטובוס"),
    ("mountain", "mountain", "הר"),
    ("full", "full", "מלא"),
    ("nurse", "nurse", "אחות"),
]

from audio_process import EN_VOICE, HE_VOICE, RATE, process_mp3, SETTINGS


async def save_one(text, voice, path):
    import edge_tts
    # Retry a few times
    last_err = None
    for attempt in range(3):
        try:
            comm = edge_tts.Communicate(text, voice, rate=RATE)
            await comm.save(str(path))
            size = path.stat().st_size
            if size < 500:
                raise RuntimeError(f"file too small: {size} bytes")
            process_mp3(path)
            return path.stat().st_size
        except Exception as e:
            last_err = e
            if path.exists():
                path.unlink()
            await asyncio.sleep(0.8 * (attempt + 1))
    raise last_err

async def main():
    sem = asyncio.Semaphore(4)

    async def run(wid, en, he):
        async with sem:
            en_path = EN_DIR / f"{wid}.mp3"
            he_path = HE_DIR / f"{wid}.mp3"
            en_size = await save_one(en, EN_VOICE, en_path)
            he_size = await save_one(he, HE_VOICE, he_path)
            print(f"OK {wid:16s}  en={en_size:6d}  he={he_size:6d}")

    tasks = [run(wid, en, he) for wid, en, he in WORDS]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    failed = []
    for (wid, _, _), res in zip(WORDS, results):
        if isinstance(res, Exception):
            failed.append((wid, res))
            print(f"FAIL {wid}: {res}")
    if failed:
        # Fallback to gTTS for failures
        from gtts import gTTS
        for wid, err in failed:
            rec = next(w for w in WORDS if w[0] == wid)
            _, en, he = rec
            en_path = EN_DIR / f"{wid}.mp3"
            he_path = HE_DIR / f"{wid}.mp3"
            try:
                if not en_path.exists() or en_path.stat().st_size < 500:
                    gTTS(en, lang="en").save(str(en_path))
                if not he_path.exists() or he_path.stat().st_size < 500:
                    gTTS(he, lang="iw").save(str(he_path))
                print(f"GTTS FALLBACK {wid} en={en_path.stat().st_size} he={he_path.stat().st_size}")
            except Exception as e:
                print(f"GTTS ALSO FAILED {wid}: {e}")

    # Final report
    missing = []
    for wid, _, _ in WORDS:
        for folder in (EN_DIR, HE_DIR):
            p = folder / f"{wid}.mp3"
            if not p.exists() or p.stat().st_size < 500:
                missing.append(str(p))
    print("---")
    (ROOT / "audio" / "words-settings.json").write_text(__import__("json").dumps(SETTINGS, indent=2) + "\n")
    print(f"words={len(WORDS)} missing={len(missing)} voices={EN_VOICE}/{HE_VOICE} rate={RATE}")
    for m in missing:
        print("MISSING", m)

if __name__ == "__main__":
    asyncio.run(main())
