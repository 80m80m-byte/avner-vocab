const AudioPlayer = (() => {
  let gen = 0;
  let current = null;
  let voicesReady = false;

  function loadVoices() {
    if (!window.speechSynthesis) return [];
    const list = speechSynthesis.getVoices() || [];
    if (list.length) voicesReady = true;
    return list;
  }

  if (window.speechSynthesis) {
    loadVoices();
    speechSynthesis.addEventListener("voiceschanged", loadVoices);
  }

  function stop() {
    gen += 1;
    if (current) {
      try {
        current.onended = null;
        current.onerror = null;
        current.pause();
        current.removeAttribute("src");
        current.load();
      } catch (e) {}
      current = null;
    }
    try {
      if (window.speechSynthesis) speechSynthesis.cancel();
    } catch (e) {}
    document.querySelectorAll(".playing").forEach((el) => el.classList.remove("playing"));
  }

  function playFile(src) {
    return new Promise((resolve, reject) => {
      const my = gen;
      const a = new Audio(src);
      current = a;
      a.onended = () => {
        if (gen !== my) return;
        current = null;
        resolve("file");
      };
      a.onerror = () => {
        if (gen !== my) return;
        current = null;
        reject(new Error("file error"));
      };
      const p = a.play();
      if (p && p.catch) {
        p.catch((err) => {
          if (gen !== my) return;
          current = null;
          reject(err);
        });
      }
    });
  }

  function pickVoice(lang) {
    const voices = loadVoices();
    const prefix = lang === "he" ? "he" : "en";
    const exact = lang === "he" ? "he-il" : "en-us";
    return (
      voices.find((v) => (v.lang || "").toLowerCase().replace("_", "-") === exact) ||
      voices.find((v) => (v.lang || "").toLowerCase().startsWith(prefix)) ||
      null
    );
  }

  function speak(text, lang) {
    return new Promise((resolve) => {
      if (!window.speechSynthesis || !text) {
        resolve("none");
        return;
      }
      const my = gen;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === "he" ? "he-IL" : "en-US";
      const v = pickVoice(lang);
      if (v) u.voice = v;
      u.rate = 0.85;
      u.onend = () => {
        if (gen === my) resolve("speech");
      };
      u.onerror = () => {
        if (gen === my) resolve("error");
      };
      try {
        speechSynthesis.speak(u);
      } catch (e) {
        resolve("error");
      }
    });
  }

  function wordText(id, lang) {
    const w = WORD_BY_ID[id];
    if (!w) return "";
    return lang === "he" ? w.heSpeak || w.he : w.en;
  }

  async function play(id, lang) {
    stop();
    const my = gen;
    markPlaying(true);
    try {
      await playFile(`audio/${lang}/${id}.mp3`);
    } catch (e) {
      if (gen !== my) return;
      await speak(wordText(id, lang), lang);
    } finally {
      if (gen === my) markPlaying(false);
    }
  }

  async function playBoth(id) {
    stop();
    const my = gen;
    markPlaying(true);
    try {
      try {
        await playFile(`audio/en/${id}.mp3`);
      } catch (e) {
        if (gen !== my) return;
        await speak(wordText(id, "en"), "en");
      }
      if (gen !== my) return;
      await new Promise((r) => setTimeout(r, 280));
      if (gen !== my) return;
      try {
        await playFile(`audio/he/${id}.mp3`);
      } catch (e) {
        if (gen !== my) return;
        await speak(wordText(id, "he"), "he");
      }
    } finally {
      if (gen === my) markPlaying(false);
    }
  }

  async function playSentence(id) {
    const w = WORD_BY_ID[id];
    if (!w) return;
    stop();
    const my = gen;
    markPlaying(true);
    try {
      await speak(w.exampleEn, "en");
      if (gen !== my) return;
      await new Promise((r) => setTimeout(r, 220));
      if (gen !== my) return;
      await speak(w.exampleHe, "he");
    } finally {
      if (gen === my) markPlaying(false);
    }
  }

  function markPlaying(on) {
    document.querySelectorAll("[data-audio-btn]").forEach((el) => {
      el.classList.toggle("playing", on);
    });
  }

  return { play, playBoth, playSentence, stop, loadVoices, playFile };
})();
