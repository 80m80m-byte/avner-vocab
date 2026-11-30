/* Otzari — an original fox-scout guide (not based on any copyrighted character).
   Optional Hila TTS lives in audio/mascot/he/. Tapping the mascot or bubble plays it. */
const Mascot = (() => {
  const PHRASES = {
    home: { he: "היי אבנר! בואו נלמד מילים חדשות.", mood: "idle" },
    learn: { he: "הקישו על הכרטיס כדי לראות את התרגום.", mood: "idle" },
    quiz: { he: "בחרו את התרגום הנכון.", mood: "think" },
    listen: { he: "הקשיבו, ואז בחרו את התמונה.", mood: "think" },
    spell: { he: "כתבו את המילה באנגלית.", mood: "think" },
    test: { he: "זה המבחן על כל המילים. יאללה, לאט לאט.", mood: "think" },
    memory: { he: "מצאו את הזוג: אנגלית ועברית.", mood: "idle" },
    list: { he: "כאן כל המילים. אפשר גם לשמוע.", mood: "idle" },
    "blog-hub": { he: "כאן כותבים בלוג. כל מילה אפשר לשמוע.", mood: "idle" },
    "blog-facts": { he: "בחרו תשובה עם התמונה.", mood: "idle" },
    "blog-complete": { he: "השלימו את המשפט עם האריח הנכון.", mood: "think" },
    "blog-ending": { he: "הקשיבו, ובחרו את הסוף הנכון.", mood: "think" },
    "blog-myblog": { he: "זה הבלוג שלכם! אפשר לשמוע הכול.", mood: "happy" },
    "blog-practice": { he: "קודם שומעים, אחר כך קוראים בקול.", mood: "idle" },
    "blog-punct": { he: "אות גדולה בהתחלה, ונקודה בסוף.", mood: "think" },
    "blog-reading": { he: "לחצו על כל מילה כדי לשמוע אותה.", mood: "idle" },
    "blog-quiz": { he: "קראו את השאלה ובחרו תשובה.", mood: "think" },
    "blog-notebook": { he: "מעתיקים למחברת, מילה אחרי מילה.", mood: "idle" },
    correct: { he: "כל הכבוד! יופי של תשובה.", mood: "happy" },
    wrong: { he: "לא נורא. בואו נסתכל על התשובה.", mood: "sad" },
    recap: { he: "סיימתם! בואו נראה איך היה.", mood: "happy" }
  };

  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function svg(mood) {
    const m = mood || "idle";
    return `<svg class="otzari ${m}" viewBox="0 0 200 240" role="img" aria-hidden="true" focusable="false">
      <ellipse class="otzari-shadow" cx="100" cy="226" rx="52" ry="8" fill="rgba(26,43,74,0.16)"/>
      <path d="M48 168c-28-10-40-42-18-58 14-10 32 2 40 28 4 14 4 28 2 36" fill="#E0892E" stroke="#2A3F5F" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M28 128c-6-6 2-18 14-14 4 10 6 20 4 28" fill="#FFF3E0"/>
      <rect x="118" y="150" width="50" height="46" rx="12" fill="#2B79E6" stroke="#2A3F5F" stroke-width="3.2"/>
      <rect x="122" y="144" width="42" height="16" rx="7" fill="#1C5FC4" stroke="#2A3F5F" stroke-width="2.8"/>
      <path d="M143 157l7 5v7l-7 5-7-5v-7z" fill="#FFC43A" stroke="#2A3F5F" stroke-width="2"/>
      <ellipse cx="96" cy="180" rx="50" ry="42" fill="#F4A24A" stroke="#2A3F5F" stroke-width="3.2"/>
      <ellipse cx="92" cy="188" rx="28" ry="22" fill="#FFF3E0"/>
      <ellipse cx="74" cy="216" rx="15" ry="9" fill="#E0892E" stroke="#2A3F5F" stroke-width="3"/>
      <ellipse cx="114" cy="216" rx="15" ry="9" fill="#E0892E" stroke="#2A3F5F" stroke-width="3"/>
      <path d="M52 90c-4-52 36-58 42-12" fill="#F4A24A" stroke="#2A3F5F" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M60 80c-1-26 18-28 22-2" fill="#FFD0A8"/>
      <path d="M148 90c4-52-36-58-42-12" fill="#F4A24A" stroke="#2A3F5F" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M140 80c1-26-18-28-22-2" fill="#FFD0A8"/>
      <circle cx="100" cy="102" r="58" fill="#F4A24A" stroke="#2A3F5F" stroke-width="3.2"/>
      <ellipse cx="100" cy="124" rx="30" ry="20" fill="#FFF3E0"/>
      <ellipse cx="64" cy="116" rx="11" ry="7" fill="#FFB4A0" opacity=".9"/>
      <ellipse cx="136" cy="116" rx="11" ry="7" fill="#FFB4A0" opacity=".9"/>
      <g class="eyes-idle">
        <ellipse cx="78" cy="98" rx="13" ry="15" fill="#fff" stroke="#2A3F5F" stroke-width="2.6"/>
        <ellipse cx="122" cy="98" rx="13" ry="15" fill="#fff" stroke="#2A3F5F" stroke-width="2.6"/>
        <circle cx="81" cy="101" r="6.4" fill="#2A3F5F"/>
        <circle cx="125" cy="101" r="6.4" fill="#2A3F5F"/>
        <circle cx="83.2" cy="98.2" r="2.1" fill="#fff"/>
        <circle cx="127.2" cy="98.2" r="2.1" fill="#fff"/>
      </g>
      <g class="eyes-happy">
        <path d="M66 102q12-16 24 0" stroke="#2A3F5F" stroke-width="3.6" fill="none" stroke-linecap="round"/>
        <path d="M110 102q12-16 24 0" stroke="#2A3F5F" stroke-width="3.6" fill="none" stroke-linecap="round"/>
      </g>
      <g class="eyes-think">
        <path d="M66 88q12-6 24 0" stroke="#2A3F5F" stroke-width="3" fill="none" stroke-linecap="round"/>
        <ellipse cx="78" cy="100" rx="13" ry="14" fill="#fff" stroke="#2A3F5F" stroke-width="2.6"/>
        <ellipse cx="122" cy="100" rx="13" ry="14" fill="#fff" stroke="#2A3F5F" stroke-width="2.6"/>
        <circle cx="83" cy="98" r="6.2" fill="#2A3F5F"/>
        <circle cx="127" cy="98" r="6.2" fill="#2A3F5F"/>
        <circle cx="85" cy="95.5" r="2" fill="#fff"/>
        <circle cx="129" cy="95.5" r="2" fill="#fff"/>
      </g>
      <g class="eyes-sad">
        <path d="M64 88q14 8 26-2" stroke="#2A3F5F" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M110 86q12 10 26 2" stroke="#2A3F5F" stroke-width="3" fill="none" stroke-linecap="round"/>
        <ellipse cx="78" cy="102" rx="13" ry="14" fill="#fff" stroke="#2A3F5F" stroke-width="2.6"/>
        <ellipse cx="122" cy="102" rx="13" ry="14" fill="#fff" stroke="#2A3F5F" stroke-width="2.6"/>
        <circle cx="78" cy="106" r="6" fill="#2A3F5F"/>
        <circle cx="122" cy="106" r="6" fill="#2A3F5F"/>
        <circle cx="80" cy="103.5" r="2" fill="#fff"/>
        <circle cx="124" cy="103.5" r="2" fill="#fff"/>
      </g>
      <ellipse cx="100" cy="118" rx="8" ry="5.8" fill="#2A3F5F"/>
      <circle cx="97.2" cy="116.2" r="1.5" fill="#fff" opacity=".75"/>
      <path class="mouth-idle" d="M88 132q12 10 24 0" stroke="#2A3F5F" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path class="mouth-happy" d="M84 128q16 16 32 0" stroke="#2A3F5F" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <path class="mouth-think" d="M94 134h14" stroke="#2A3F5F" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path class="mouth-sad" d="M88 138q12-8 24 0" stroke="#2A3F5F" stroke-width="3" fill="none" stroke-linecap="round"/>
    </svg>`;
  }

  function phrase(id) {
    return PHRASES[id] || PHRASES.home;
  }

  function hero() {
    const p = PHRASES.home;
    return `<div class="mascot-hero">
      <button type="button" class="mascot-tap" data-mascot-speak="home" onclick="Mascot.speak('home')" aria-label="אוצרי, המדריך. לחצו כדי לשמוע.">
        ${svg("idle")}
        <span class="mascot-name">אוצרי</span>
      </button>
      <button type="button" class="speech" data-mascot-speak="home" onclick="Mascot.speak('home')">
        <span class="guide-text">${esc(p.he)}</span>
        <span class="guide-hear" aria-hidden="true">🔊</span>
      </button>
    </div>`;
  }

  function bar(id, opts) {
    const p = phrase(id);
    const mood = (opts && opts.mood) || p.mood || "idle";
    const label = "אוצרי אומר: " + p.he;
    return `<div class="guide">
      <button type="button" class="guide-face" data-mascot-speak="${esc(id)}" onclick="Mascot.speak('${esc(id)}')" aria-label="${esc(label)}">
        ${svg(mood)}
      </button>
      <button type="button" class="guide-bubble" data-mascot-speak="${esc(id)}" onclick="Mascot.speak('${esc(id)}')">
        <span class="guide-text">${esc(p.he)}</span>
        <span class="guide-hear" aria-hidden="true">🔊</span>
      </button>
    </div>`;
  }

  function mark(on, id) {
    document.querySelectorAll("[data-mascot-speak]").forEach((el) => {
      el.classList.toggle("playing", on && el.getAttribute("data-mascot-speak") === id);
    });
  }

  function speakFallback(text) {
    return new Promise((resolve) => {
      if (!window.speechSynthesis || !text) { resolve(); return; }
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "he-IL";
      u.rate = 0.85;
      const voices = speechSynthesis.getVoices() || [];
      const v = voices.find((x) => (x.lang || "").toLowerCase().startsWith("he"));
      if (v) u.voice = v;
      u.onend = () => resolve();
      u.onerror = () => resolve();
      try { speechSynthesis.speak(u); } catch (e) { resolve(); }
    });
  }

  async function speak(id) {
    const p = phrase(id);
    if (window.AudioPlayer) AudioPlayer.stop();
    mark(true, id);
    try {
      if (window.AudioPlayer && AudioPlayer.playFile) {
        await AudioPlayer.playFile(`audio/mascot/he/${id}.mp3`);
      } else {
        throw new Error("no player");
      }
    } catch (e) {
      await speakFallback(p.he);
    } finally {
      mark(false, id);
    }
  }

  return { PHRASES, svg, hero, bar, speak, phrase };
})();
window.Mascot = Mascot;
