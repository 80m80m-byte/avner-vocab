#!/usr/bin/env python3
"""Pre-generate Hila (he-IL) TTS for Otzari the mascot guide."""
import asyncio
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "audio" / "mascot" / "he"
OUT.mkdir(parents=True, exist_ok=True)
from audio_process import HE_VOICE as VOICE, RATE, process_mp3, SETTINGS


# Keep in sync with js/mascot.js PHRASES
PHRASES = {
    "home": "היי אבנר! בואו נלמד מילים חדשות.",
    "learn": "הקישו על הכרטיס כדי לראות את התרגום.",
    "quiz": "בחרו את התרגום הנכון.",
    "listen": "הקשיבו, ואז בחרו את התמונה.",
    "spell": "כתבו את המילה באנגלית.",
    "test": "זה המבחן על כל המילים. יאללה, לאט לאט.",
    "memory": "מצאו את הזוג: אנגלית ועברית.",
    "list": "כאן כל המילים. אפשר גם לשמוע.",
    "blog-hub": "כאן כותבים בלוג. כל מילה אפשר לשמוע.",
    "blog-facts": "בחרו תשובה עם התמונה.",
    "blog-complete": "השלימו את המשפט עם האריח הנכון.",
    "blog-ending": "הקשיבו, ובחרו את הסוף הנכון.",
    "blog-myblog": "זה הבלוג שלכם! אפשר לשמוע הכול.",
    "blog-practice": "קודם שומעים, אחר כך קוראים בקול.",
    "blog-punct": "אות גדולה בהתחלה, ונקודה בסוף.",
    "blog-reading": "לחצו על כל מילה כדי לשמוע אותה.",
    "blog-quiz": "קראו את השאלה ובחרו תשובה.",
    "blog-notebook": "מעתיקים למחברת, מילה אחרי מילה.",
    "correct": "כל הכבוד! יופי של תשובה.",
    "wrong": "לא נורא. בואו נסתכל על התשובה.",
    "recap": "סיימתם! בואו נראה איך היה.",
}

async def synth(text, path):
    import edge_tts
    last = None
    for attempt in range(4):
        try:
            comm = edge_tts.Communicate(text, VOICE, rate=RATE)
            await comm.save(str(path))
            if path.stat().st_size < 500:
                raise RuntimeError("too small")
            process_mp3(path)
            return path.stat().st_size
        except Exception as e:
            last = e
            if path.exists():
                path.unlink()
            await asyncio.sleep(0.8 * (attempt + 1))
    raise last

async def main():
    for key, text in PHRASES.items():
        path = OUT / f"{key}.mp3"
        print("gen", key)
        size = await synth(text, path)
        print(" ", size, "bytes")
        await asyncio.sleep(0.35)
    (OUT / "settings.json").write_text(__import__("json").dumps(SETTINGS, indent=2) + "\n")

if __name__ == "__main__":
    asyncio.run(main())
