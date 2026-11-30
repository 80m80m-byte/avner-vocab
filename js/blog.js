/* "הבלוג שלי" — Unit 1 Part 4 writing task, for a child who can't read English yet:
   everything can be heard, words light up while read, tap any word to hear it. */

/* ---------------- storage ---------------- */
const BlogStore = (() => {
  const KEY = "avner-blog-v1";
  const fresh = () => ({
    facts: { name: "Avner", city: "jerusalem", age: 11, school: "", month: null,
      brothers: null, sisters: null, pet: null, hobbies: [] },
    done: { facts: false, complete: {}, ending: 0, practice: {}, punct: {}, modelQuiz: null, myQuiz: null },
    slow: false
  });
  let data = fresh();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (raw) {
      data = fresh();
      Object.assign(data.facts, raw.facts || {});
      Object.assign(data.done, raw.done || {});
      data.slow = !!raw.slow;
    }
  } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }
  function reset() { data = fresh(); save(); }
  return { get: () => data, save, reset };
})();

/* ---------------- audio with word-by-word highlighting ---------------- */
const BlogAudio = (() => {
  let timings = null;
  let loading = null;
  let gen = 0;
  let audioEl = null;
  let raf = 0;

  function load() {
    if (timings) return Promise.resolve(timings);
    if (!loading) {
      loading = fetch("audio/blog/timings.json?v=6")
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({}))
        .then((j) => { timings = j || {}; return timings; });
    }
    return loading;
  }
  load();

  const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9\u0590-\u05ff]/g, "");
  function has(id, lang) { return !!(id && timings && timings[id] && timings[id][lang]); }

  // Map TTS word boundaries onto displayed tokens.
  function mapWords(tokens, words) {
    const out = [];
    if (!words || !words.length) return out;
    if (words.length === tokens.length) {
      words.forEach((w, k) => out.push({ k, t: w.t, d: w.d }));
      return out;
    }
    let p = 0;
    words.forEach((w) => {
      const nw = norm(w.text);
      let found = -1;
      for (let k = p; k < tokens.length; k++) {
        const nt = norm(tokens[k]);
        if (nt && nw && (nt === nw || nt.includes(nw) || nw.includes(nt))) { found = k; break; }
      }
      if (found < 0) found = Math.min(p, tokens.length - 1);
      out.push({ k: found, t: w.t, d: w.d });
      p = found + (norm(tokens[found]) === nw ? 1 : 0);
    });
    return out;
  }

  function clearMarks() {
    document.querySelectorAll(".tk.on").forEach((e) => e.classList.remove("on"));
    document.querySelectorAll(".bl-playing").forEach((e) => e.classList.remove("bl-playing"));
  }
  function mark(key, k) {
    document.querySelectorAll(`[data-rkey="${key}"] .tk.on`).forEach((e) => e.classList.remove("on"));
    if (k == null) return;
    const el = document.querySelector(`[data-rkey="${key}"] .tk[data-k="${k}"]`);
    if (el) el.classList.add("on");
  }
  function stop() {
    gen += 1;
    cancelAnimationFrame(raf);
    if (audioEl) {
      try { audioEl.onended = null; audioEl.onerror = null; audioEl.pause(); } catch (e) {}
      audioEl = null;
    }
    try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {}
    clearMarks();
  }

  function playFile(id, lang, slow, onTime) {
    return new Promise((resolve) => {
      const my = gen;
      const a = new Audio(`audio/blog/${lang}/${id}.mp3`);
      audioEl = a;
      a.playbackRate = slow ? 0.7 : 1;
      try { a.preservesPitch = true; } catch (e) {}
      const tick = () => {
        if (gen !== my) return;
        if (onTime) onTime(a.currentTime);
        raf = requestAnimationFrame(tick);
      };
      a.onplay = () => { raf = requestAnimationFrame(tick); };
      a.onended = () => { cancelAnimationFrame(raf); resolve(gen === my ? "ok" : "stopped"); };
      a.onerror = () => { cancelAnimationFrame(raf); resolve(gen === my ? "error" : "stopped"); };
      const pr = a.play();
      if (pr && pr.catch) pr.catch(() => resolve(gen === my ? "error" : "stopped"));
    });
  }

  function speak(text, lang, slow, onBoundary) {
    return new Promise((resolve) => {
      if (!window.speechSynthesis || !text) { resolve("none"); return; }
      const my = gen;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === "he" ? "he-IL" : "en-US";
      const voices = speechSynthesis.getVoices() || [];
      const v = voices.find((x) => (x.lang || "").toLowerCase().startsWith(lang === "he" ? "he" : "en-us")) ||
        voices.find((x) => (x.lang || "").toLowerCase().startsWith(lang === "he" ? "he" : "en"));
      if (v) u.voice = v;
      u.rate = slow ? 0.6 : 0.85;
      u.onboundary = (e) => { if (gen === my && onBoundary) onBoundary(e.charIndex || 0); };
      u.onend = () => resolve(gen === my ? "ok" : "stopped");
      u.onerror = () => resolve(gen === my ? "error" : "stopped");
      try { speechSynthesis.speak(u); } catch (e) { resolve("error"); }
      setTimeout(() => resolve("timeout"), 2500 + text.length * 160); // some Android voices never fire onend
    });
  }

  /* seq: [{id?, text, lang, offset, tileKey, pause}] ; opts.key = data-rkey whose .tk tokens light up */
  async function play(seq, opts = {}) {
    stop();
    await load();
    const my = gen;
    const slow = opts.slow != null ? opts.slow : BlogStore.get().slow;
    const key = opts.key || null;
    for (const part of seq) {
      if (gen !== my) return "stopped";
      const lang = part.lang || "en";
      const tokens = String(part.text || "").split(/\s+/).filter(Boolean);
      const offset = part.offset || 0;
      const tk = part.tileKey || opts.tileKey;
      document.querySelectorAll(".bl-playing").forEach((e) => e.classList.remove("bl-playing"));
      if (tk) { const t = document.querySelector(`[data-tile="${tk}"]`); if (t) t.classList.add("bl-playing"); }
      if (has(part.id, lang)) {
        const map = mapWords(tokens, timings[part.id][lang].words);
        const r = await playFile(part.id, lang, slow, (ct) => {
          if (!key || lang !== "en") return;
          let cur = null;
          for (const m of map) { if (ct + 0.03 >= m.t) cur = m.k; }
          mark(key, cur == null ? null : cur + offset);
        });
        if (r === "error") await speak(part.text, lang, slow, null);
      } else {
        const starts = [];
        let pos = 0;
        tokens.forEach((t) => { starts.push(pos); pos += t.length + 1; });
        await speak(part.text, lang, slow, (ci) => {
          if (!key || lang !== "en") return;
          let cur = 0;
          starts.forEach((s, i) => { if (ci >= s) cur = i; });
          mark(key, cur + offset);
        });
      }
      if (gen !== my) return "stopped";
      if (key) mark(key, null);
      await new Promise((r) => setTimeout(r, part.pause != null ? part.pause : 220));
    }
    if (gen === my) clearMarks();
    return "done";
  }

  return { play, stop, has, load, mapWords };
})();
window.BlogAudio = BlogAudio;

/* ---------------- content helpers ---------------- */
const B = BLOG;
const esc = (s) => escapeHtml(String(s == null ? "" : s));
const wordSlug = (w) => B.wordSlug(w);
const jsa = (x) => escapeAttr(JSON.stringify(x == null ? null : x)); // safe JS literal inside an onclick="" attribute

function fieldById(k) { return B.fields.find((f) => f.key === k); }
function cityById(id) { return B.cities.find((c) => c.id === id); }
function monthById(id) { return B.months.find((m) => m.id === id); }
function petById(id) { return B.pets.find((p) => p.id === id); }
function hobbyById(id) { return B.hobbies.find((h) => h.id === id); }
function phrase(id) { return B.phrases[id]; }

/* One sentence of Avner's blog for every STEP 2 stem. */
function blogSentence(field, facts) {
  const f = fieldById(field);
  const base = { field, emoji: f.emoji, stem: f.stem, stemHe: f.stemHe };
  const missing = () => Object.assign({}, base, { missing: true, en: f.stem + " …", he: f.stemHe,
    parts: [{ id: "stem-" + field, text: f.stem, lang: "en" }], heParts: [{ id: "stem-" + field, text: f.stemHe, lang: "he" }] });
  const full = (id) => {
    const p = phrase(id);
    return Object.assign({}, base, { id, en: p.en, he: p.he,
      parts: [{ id, text: p.en, lang: "en" }], heParts: [{ id, text: p.he, lang: "he" }] });
  };
  switch (field) {
    case "name": {
      const n = String(facts.name || "").trim();
      if (!n) return missing();
      if (n.toLowerCase() === "avner") return full("s-name-avner");
      const nm = n.charAt(0).toUpperCase() + n.slice(1);
      return Object.assign({}, base, { en: "My name is " + nm + ".", he: "קוראים לי " + nm + ".",
        parts: [{ id: "stem-name", text: "My name is", lang: "en", pause: 60 }, { text: nm + ".", lang: "en", offset: 3 }],
        heParts: [{ text: "קוראים לי " + nm + ".", lang: "he" }] });
    }
    case "city": return facts.city && cityById(facts.city) ? full("s-city-" + facts.city) : missing();
    case "age": return facts.age ? full("s-age-" + facts.age) : missing();
    case "school": {
      const s = String(facts.school || "").trim();
      if (!s) return full("s-school-generic");
      const nice = s.replace(/\b[a-z]/g, (c) => c.toUpperCase());
      const withSchool = /school$/i.test(nice) ? nice : nice + " School";
      return Object.assign({}, base, { en: "I go to " + withSchool + ".", he: "אני לומד בבית הספר " + s + ".",
        parts: [{ id: "stem-school", text: "I go to", lang: "en", pause: 60 }, { text: withSchool + ".", lang: "en", offset: 3 }],
        heParts: [{ text: "אני לומד בבית הספר " + s + ".", lang: "he" }] });
    }
    case "birthday": return facts.month ? full("s-bday-" + facts.month) : missing();
    case "siblings":
      if (facts.brothers == null || facts.sisters == null) return missing();
      return full("s-sib-" + B.sibKey(facts.brothers, facts.sisters));
    case "pets": {
      if (!facts.pet) return missing();
      const noSib = facts.brothers === 0 && facts.sisters === 0;
      if (facts.pet === "none") return full("s-pet-none");
      return full(noSib ? "s-pet-" + facts.pet : "s-pet-also-" + facts.pet);
    }
    case "hobbies":
      if (!facts.hobbies || !facts.hobbies.length) return missing();
      return full("s-hob-" + B.hobbyKey(facts.hobbies.slice(0, 2)));
  }
  return missing();
}
function myBlog() {
  return B.fields.map((f) => blogSentence(f.key, BlogStore.get().facts));
}

/* the value tile that completes a stem */
function valueTile(field, facts) {
  switch (field) {
    case "name": {
      const n = String(facts.name || "").trim() || "Avner";
      return n.toLowerCase() === "avner"
        ? { key: "avner", id: "v-name-avner", en: "Avner", he: "אבנר", emoji: "🙋‍♂️" }
        : { key: "custom", en: n, he: n, emoji: "🙋‍♂️" };
    }
    case "city": { const c = cityById(facts.city); return c && { key: c.id, id: "v-city-" + c.id, en: c.en, he: c.he, emoji: c.emoji }; }
    case "age": return facts.age && { key: String(facts.age), id: "v-age-" + facts.age, en: facts.age + " years old", he: "בן " + facts.age, emoji: "🎂" };
    case "school": {
      const s = String(facts.school || "").trim();
      return s ? { key: "custom", en: /school$/i.test(s) ? s : s + " School", he: "בית הספר " + s, emoji: "🏫" }
        : { key: "school", id: "v-school-generic", en: "school", he: "בית ספר", emoji: "🏫" };
    }
    case "birthday": { const m = monthById(facts.month); return m && { key: m.id, id: "v-bday-" + m.id, en: "in " + m.en, he: "ב" + m.he, emoji: m.emoji }; }
    case "siblings": {
      if (facts.brothers == null || facts.sisters == null) return null;
      const k = B.sibKey(facts.brothers, facts.sisters);
      return { key: k, id: "v-sib-" + k, en: B.sibEn(facts.brothers, facts.sisters), he: B.sibHe(facts.brothers, facts.sisters), emoji: "👨‍👩‍👧‍👦" };
    }
    case "pets": { const p = petById(facts.pet); return p && { key: p.id, id: "v-pet-" + p.id, en: p.en, he: p.he, emoji: p.emoji }; }
    case "hobbies": {
      if (!facts.hobbies || !facts.hobbies.length) return null;
      const ids = facts.hobbies.slice(0, 2);
      const k = B.hobbyKey(ids);
      return { key: k, id: "v-hob-" + k, en: B.hobbyEn(ids), he: B.hobbyHe(ids), emoji: ids.map((i) => hobbyById(i).emoji).join("") };
    }
  }
  return null;
}
function distractorTiles(field, correctKey, n) {
  let pool = [];
  switch (field) {
    case "name": pool = ["dan", "yoni", "noa"].map((k) => ({ key: k, id: "v-name-" + k, en: phrase("v-name-" + k).en, he: phrase("v-name-" + k).he, emoji: k === "noa" ? "👧" : "👦" })); break;
    case "city": pool = B.cities.map((c) => ({ key: c.id, id: "v-city-" + c.id, en: c.en, he: c.he, emoji: c.emoji })); break;
    case "age": pool = B.ages.map((a) => ({ key: String(a), id: "v-age-" + a, en: a + " years old", he: "בן " + a, emoji: "🎂" })); break;
    case "school": pool = [
      { key: "x-beach", en: "the beach", he: "החוף", emoji: "🏖️" },
      { key: "x-park", en: "the park", he: "הפארק", emoji: "🌳" },
      { key: "x-zoo", en: "the zoo", he: "גן החיות", emoji: "🦁" }]; break;
    case "birthday": pool = B.months.map((m) => ({ key: m.id, id: "v-bday-" + m.id, en: "in " + m.en, he: "ב" + m.he, emoji: m.emoji })); break;
    case "siblings": pool = ["1-0", "0-1", "2-0", "0-2", "1-1", "0-0", "2-1", "1-2"].map((k) => {
      const parts = k.split("-").map(Number);
      return { key: k, id: "v-sib-" + k, en: B.sibEn(parts[0], parts[1]), he: B.sibHe(parts[0], parts[1]), emoji: "👨‍👩‍👧‍👦" };
    }); break;
    case "pets": pool = B.pets.map((p) => ({ key: p.id, id: "v-pet-" + p.id, en: p.en, he: p.he, emoji: p.emoji })); break;
    case "hobbies": pool = B.hobbies.map((h) => ({ key: h.id, id: "v-hob-" + h.id, en: h.en, he: h.he, emoji: h.emoji })); break;
  }
  return shuffle(pool.filter((t) => t.key !== correctKey)).slice(0, n);
}

/* ---------------- shared render bits ---------------- */
let SENT = {};
function reg(rkey, s) { SENT[rkey] = s; return rkey; }

function tokensHtml(text) {
  return String(text).split(/\s+/).filter(Boolean).map((t, i) =>
    `<button type="button" class="tk" data-k="${i}" onclick="event.stopPropagation(); BlogUI.word(${jsa(t)})">${esc(t)}</button>`
  ).join(" ");
}

function readSentence(rkey, s, opts) {
  opts = opts || {};
  const showHe = opts.showHe !== false;
  return `<div class="rs${opts.big ? " big" : ""}${s.missing ? " missing" : ""}" data-rkey="${rkey}">
    ${s.emoji ? `<div class="rs-pic">${s.emoji}</div>` : ""}
    <div class="rs-main">
      <div class="rs-en" dir="ltr">${tokensHtml(s.en)}</div>
      ${showHe ? `<div class="rs-he">${esc(s.he)}</div>` : ""}
      <div class="rs-ctl">
        <button class="pill-btn" type="button" onclick="BlogUI.say('${rkey}')">🔊 לשמוע</button>
        <button class="pill-btn" type="button" onclick="BlogUI.say('${rkey}', true)">🐢 לאט</button>
        <button class="pill-btn he" type="button" onclick="BlogUI.sayHe('${rkey}')">🔊 עברית</button>
        ${s.missing ? `<button class="pill-btn warn" type="button" onclick="BlogUI.go('facts', {factStep: ${B.fields.findIndex((f) => f.key === s.field)}})">✏️ למלא בכרטיס</button>` : ""}
      </div>
    </div>
  </div>`;
}

function blogGuide() {
  if (!window.Mascot) return "";
  const Q = BS.quiz;
  if ((BS.screen === "quiz-model" || BS.screen === "quiz-mine") && Q && Q.pick) {
    const q = Q.qs[Q.i];
    const ok = q && Q.pick === q.answer;
    return Mascot.bar(ok ? "correct" : "wrong", { mood: ok ? "happy" : "sad" });
  }
  const map = {
    hub: "blog-hub", facts: "blog-facts", complete: "blog-complete", ending: "blog-ending",
    myblog: "blog-myblog", notebook: "blog-notebook", practice: "blog-practice",
    punct: "blog-punct", reading: "blog-reading", "quiz-model": "blog-quiz", "quiz-mine": "blog-quiz"
  };
  const id = map[BS.screen] || "blog-hub";
  return Mascot.bar(id);
}

function header(title, back) {
  const slow = BlogStore.get().slow;
  return `<div class="topbar">
    <button class="icon-btn" type="button" aria-label="חזרה" onclick="BlogUI.back('${back || "hub"}')">➜</button>
    <div class="top-title">${title}</div>
    <button class="pill slow-toggle${slow ? " on" : ""}" type="button" onclick="BlogUI.toggleSlow()" aria-pressed="${slow}">🐢 ${slow ? "לאט" : "רגיל"}</button>
  </div>
  ${blogGuide()}`;
}

function tileHtml(t, opts) {
  opts = opts || {};
  const sel = opts.selected ? " selected" : "";
  const st = opts.state ? " " + opts.state : "";
  return `<button type="button" class="btile${sel}${st}" data-tile="${opts.tileKey || t.key || t.id}" ${opts.disabled ? "disabled" : ""} onclick="${opts.onclick}">
      <span class="bt-e">${t.emoji || ""}</span>
      <span class="bt-en" dir="ltr">${esc(t.en)}</span>
      ${opts.hideHe ? "" : `<span class="bt-he">${esc(t.he)}</span>`}
      ${opts.hear ? `<span class="bt-hear" role="button" aria-label="לשמוע" onclick="event.stopPropagation(); ${opts.hear}">🔊</span>` : ""}
    </button>`;
}

const BS = {
  screen: "hub", factStep: 0,
  compIdx: 0, compPick: null, compResult: null, compTiles: null, compTilesFor: null,
  endIdx: 0, endCorrect: 0, endRound: null,
  pracIdx: 0, pracPhase: 0,
  punctIdx: 0, punct: null,
  quiz: null, showHe: false, readTab: "model", auto: null
};

function blogEntryHtml() {
  const d = BlogStore.get().done;
  const n = [d.facts, Object.keys(d.complete || {}).length >= 8, Object.keys(d.practice || {}).length >= 4].filter(Boolean).length;
  return `<button class="blog-entry" type="button" onclick="BlogUI.open()">
    <span class="be-e">✍️</span>
    <span class="be-txt"><strong>הבלוג שלי — כותבים על עצמנו</strong>
      <span>Unit 1 · Part 4 · עמ׳ 41 · שומעים כל מילה</span></span>
    <span class="be-prog">${n}/3</span>
  </button>`;
}

/* ---------------- screens ---------------- */
function vHub() {
  const d = BlogStore.get().done;
  const cards = [
    { s: "facts", e: "🪪", t: "שלב 1: כרטיס הפרטים שלי", sub: "My Fact File — בוחרים עם תמונות", done: d.facts },
    { s: "complete", e: "🧩", t: "שלב 2: משלימים משפטים", sub: "My name is… / I live in…", done: Object.keys(d.complete || {}).length >= 8 },
    { s: "ending", e: "👂", t: "שומעים ובוחרים סוף", sub: "Listen and pick the right ending", done: (d.ending || 0) >= 6 },
    { s: "myblog", e: "📝", t: "שלב 3: הבלוג שלי", sub: "שומעים, קוראים, מעתיקים למחברת", done: Object.keys(d.practice || {}).length >= 4 },
    { s: "punct", e: "🔠", t: "אותיות גדולות ונקודה", sub: "i live in jerusalem → I live in Jerusalem.", done: Object.keys(d.punct || {}).length >= 4 },
    { s: "reading", e: "📖", t: "תרגול קריאה", sub: "הבלוג לדוגמה + משפטים מאוצר המילים", done: false },
    { s: "quiz-model", e: "❓", t: "שאלות הבנה — הבלוג של נועה", sub: "10 שאלות A1 עם תמונות", done: d.modelQuiz != null, score: d.modelQuiz },
    { s: "quiz-mine", e: "🙋‍♂️", t: "שאלות על הבלוג שלי", sub: "5 שאלות על מה שכתבת", done: d.myQuiz != null, score: d.myQuiz }
  ];
  return `<div>
    ${header("הבלוג שלי", "home")}
    <header class="hero small">
      <h1>כותבים בלוג על עצמנו</h1>
      <div class="sub" dir="ltr">Write a blog about yourself · Unit 1 Part 4</div>
    </header>
    <div class="howto">💡 לוחצים על כל מילה באנגלית כדי לשמוע אותה. המילים נדלקות בזמן ההקראה.</div>
    <div class="blog-steps">
      ${cards.map((c) => `<button type="button" class="bstep${c.done ? " done" : ""}" data-step="${c.s}" onclick="BlogUI.go('${c.s}')">
          <span class="bs-e">${c.e}</span>
          <span class="bs-t"><b>${c.t}</b><small dir="auto">${esc(c.sub)}</small></span>
          <span class="bs-ok">${c.done ? (c.score ? `<span dir="ltr">${esc(c.score)}</span>` : "✓") : "›"}</span>
        </button>`).join("")}
    </div>
    <div class="home-actions"><button class="ghost danger" type="button" onclick="BlogUI.confirmReset()">איפוס הבלוג</button></div>
  </div>`;
}

/* STEP 1 — fact file wizard */
function factOptions(field) {
  const f = BlogStore.get().facts;
  switch (field) {
    case "name":
      return `<div class="btiles">${tileHtml({ key: "avner", en: "Avner", he: "אבנר", emoji: "🙋‍♂️" },
          { selected: String(f.name).toLowerCase() === "avner", onclick: "BlogUI.setFact('name','Avner'); BlogUI.hear('v-name-avner')" })}</div>
        <label class="fld-lbl" for="factText">שם אחר? (באותיות באנגלית)</label>
        <input class="spell-input" id="factText" dir="ltr" autocomplete="off" value="${escapeAttr(f.name || "")}" placeholder="Avner" oninput="BlogUI.setFactText('name', this.value)">`;
    case "city":
      return `<div class="btiles">${B.cities.map((c) => tileHtml(c, { selected: f.city === c.id,
        onclick: `BlogUI.setFact('city','${c.id}'); BlogUI.hear('v-city-${c.id}')` })).join("")}</div>`;
    case "age":
      return `<div class="btiles nums">${B.ages.map((a) => tileHtml({ key: String(a), en: String(a), he: "בן " + a, emoji: "🎂" },
        { selected: f.age === a, onclick: `BlogUI.setFact('age', ${a}); BlogUI.hear('v-age-${a}')` })).join("")}</div>`;
    case "school":
      return `<div class="fact-note">אפשר לכתוב את שם בית הספר באנגלית, או לדלג — ואז נכתוב: <b dir="ltr">I go to school.</b></div>
        <input class="spell-input" id="factText" dir="ltr" autocomplete="off" value="${escapeAttr(f.school || "")}" placeholder="(optional)" oninput="BlogUI.setFactText('school', this.value)">
        <div class="btiles">${tileHtml({ key: "skip", en: "school", he: "בלי שם — רק school", emoji: "🏫" },
          { selected: !f.school, onclick: "BlogUI.setFact('school', ''); BlogUI.hear('v-school-generic')" })}</div>`;
    case "birthday":
      return `<div class="btiles months">${B.months.map((m) => tileHtml(m, { selected: f.month === m.id,
        onclick: `BlogUI.setFact('month','${m.id}'); BlogUI.hear('v-bday-${m.id}')` })).join("")}</div>`;
    case "siblings": {
      const row = (who, val, he1, emo) => `<div class="sib-row"><div class="sib-lbl">${emo} ${he1}</div><div class="btiles nums">${[0, 1, 2, 3].map((n) =>
        tileHtml({ key: who + n, en: String(n), he: n === 0 ? "אין" : String(n), emoji: n === 0 ? "🚫" : emo.repeat(n) },
          { tileKey: who + n, selected: val === n, onclick: `BlogUI.setFact('${who}', ${n}); BlogUI.hearSib()` })).join("")}</div></div>`;
      return row("brothers", f.brothers, "אחים", "👦") + row("sisters", f.sisters, "אחיות", "👧") +
        (f.brothers != null && f.sisters != null ? `<div class="fact-note" dir="ltr">I have <b>${esc(B.sibEn(f.brothers, f.sisters))}</b>.</div>` : "");
    }
    case "pets":
      return `<div class="btiles">${B.pets.map((p) => tileHtml(p, { selected: f.pet === p.id,
        onclick: `BlogUI.setFact('pets','${p.id}'); BlogUI.hear('v-pet-${p.id}')` })).join("")}</div>`;
    case "hobbies":
      return `<div class="btiles">${B.hobbies.map((h) => tileHtml(h, { selected: (f.hobbies || []).includes(h.id),
        onclick: `BlogUI.toggleHobby('${h.id}')` })).join("")}</div>`;
  }
  return "";
}
function vFacts() {
  const step = BS.factStep;
  if (step >= B.fields.length) return vFactSummary();
  const f = B.fields[step];
  reg("fq", { parts: [{ id: "q-" + f.key, text: f.q, lang: "en" }], heParts: [{ id: "q-" + f.key, text: f.qHe, lang: "he" }] });
  return `<div>
    ${header("שלב 1: כרטיס הפרטים שלי", "hub")}
    <div class="learn-meta">שאלה ${step + 1} מתוך ${B.fields.length}</div>
    <div class="bar test-bar"><span style="width:${Math.round((step / B.fields.length) * 100)}%"></span></div>
    <div class="prompt-card fact-q">
      <div class="fq-e">${f.emoji}</div>
      <div class="fq-he">${esc(f.qHe)}</div>
      <div class="fq-label" dir="ltr" data-rkey="fq">${tokensHtml(f.q)}</div>
      <div class="rs-ctl center">
        <button class="pill-btn he" type="button" onclick="BlogUI.sayHe('fq')">🔊 השאלה בעברית</button>
        <button class="pill-btn" type="button" onclick="BlogUI.say('fq')">🔊 English</button>
        <button class="pill-btn" type="button" onclick="BlogUI.hear('label-${f.key}')">🔊 ${esc(f.label)}</button>
      </div>
    </div>
    ${factOptions(f.key)}
    <div class="nav-row sticky-nav">
      <button class="btn white" type="button" ${step === 0 ? "disabled" : ""} onclick="BlogUI.factMove(-1)">הקודם</button>
      <button class="btn" type="button" onclick="BlogUI.factMove(1)">${step === B.fields.length - 1 ? "לכרטיס שלי" : "הבא"}</button>
    </div>
  </div>`;
}
function vFactSummary() {
  const facts = BlogStore.get().facts;
  const rows = B.fields.map((f, i) => {
    const t = valueTile(f.key, facts);
    const lk = reg("ff-" + f.key, { parts: [{ id: "label-" + f.key, text: f.label, lang: "en" }], heParts: [{ id: "label-" + f.key, text: f.labelHe, lang: "he" }] });
    return `<tr>
      <th><button type="button" class="ff-l" data-rkey="${lk}" onclick="BlogUI.say('${lk}')"><span dir="ltr">${tokensHtml(f.label)}</span><small>${f.labelHe}</small></button></th>
      <td>${t ? `<button type="button" class="ff-v" onclick="BlogUI.hear(${jsa(t.id || null)}, ${jsa(t.en)})"><span class="ffe">${t.emoji}</span><span dir="ltr">${esc(t.en)}</span></button>`
        : `<button type="button" class="ff-v empty" onclick="BlogUI.go('facts', {factStep:${i}})">➕ לבחור</button>`}</td>
    </tr>`;
  }).join("");
  return `<div>
    ${header("כרטיס הפרטים שלי", "hub")}
    <div class="factfile"><div class="ff-title" dir="ltr">MY FACT FILE</div><table>${rows}</table></div>
    <div class="nav-row">
      <button class="btn white" type="button" onclick="BlogUI.go('facts', {factStep: 0})">✏️ לשנות</button>
      <button class="btn mint" type="button" onclick="BlogUI.go('complete', {compIdx: 0})">לשלב 2 ›</button>
    </div>
  </div>`;
}

/* STEP 2a — complete each stem with a picture tile */
function hearTile(t, tk) { return `BlogUI.hear(${jsa(t.id || null)}, ${jsa(t.en)}, '${tk}')`; }
function vComplete() {
  const facts = BlogStore.get().facts;
  const i = BS.compIdx;
  if (i >= B.fields.length) {
    return `<div>${header("שלב 2: משלימים משפטים", "hub")}
      <div class="round-recap"><div class="big">🧩</div><h2>השלמת את כל 8 המשפטים!</h2>
      <p>עכשיו אפשר לשמוע אותם יחד — זה הבלוג שלך.</p>
      <div class="modal-actions"><button class="btn white" type="button" onclick="BlogUI.go('ending', {endIdx:0, endCorrect:0, endRound:null})">👂 שומעים ובוחרים</button>
      <button class="btn mint" type="button" onclick="BlogUI.go('myblog')">📝 לבלוג שלי</button></div></div></div>`;
  }
  const f = B.fields[i];
  const correct = valueTile(f.key, facts);
  if (!correct) {
    return `<div>${header("שלב 2: משלימים משפטים", "hub")}
      <div class="learn-meta">משפט ${i + 1} מתוך 8</div>
      <div class="prompt-card"><div class="fq-e">${f.emoji}</div><p>עוד לא בחרת: <b>${f.labelHe}</b></p>
      <button class="btn" type="button" onclick="BlogUI.go('facts', {factStep:${i}})">✏️ לבחור בכרטיס</button>
      <button class="btn white" type="button" style="margin-top:10px" onclick="BlogUI.compNext()">לדלג</button></div></div>`;
  }
  if (!BS.compTiles || BS.compTilesFor !== i + ":" + correct.key) {
    BS.compTiles = shuffle([correct].concat(distractorTiles(f.key, correct.key, 3)));
    BS.compTilesFor = i + ":" + correct.key;
  }
  const res = BS.compResult;
  reg("stem", { parts: [{ id: "stem-" + f.key, text: f.stem, lang: "en" }], heParts: [{ id: "stem-" + f.key, text: f.stemHe, lang: "he" }] });
  const sent = blogSentence(f.key, facts);
  reg("full", sent);
  return `<div>
    ${header("שלב 2: משלימים משפטים", "hub")}
    <div class="learn-meta">משפט ${i + 1} מתוך 8</div>
    <div class="bar test-bar"><span style="width:${Math.round((i / 8) * 100)}%"></span></div>
    <div class="prompt-card">
      <div class="q-label">שומעים את תחילת המשפט, ובוחרים את ההמשך לפי הכרטיס שלך</div>
      <div class="stem-line" dir="ltr"><span data-rkey="stem" class="stem-words">${tokensHtml(f.stem)}</span>
        <span class="blank${res === "ok" ? " filled" : ""}">${res === "ok" ? esc(correct.en) + "." : "_____"}</span></div>
      <div class="rs-he">${esc(f.stemHe)}</div>
      <div class="rs-ctl center">
        <button class="pill-btn" type="button" onclick="BlogUI.say('stem')">🔊 לשמוע</button>
        <button class="pill-btn" type="button" onclick="BlogUI.say('stem', true)">🐢 לאט</button>
        <button class="pill-btn he" type="button" onclick="BlogUI.sayHe('stem')">🔊 עברית</button>
      </div>
    </div>
    <div class="btiles">
      ${BS.compTiles.map((t) => tileHtml(t, {
        tileKey: "c-" + t.key,
        state: res && t.key === correct.key ? (res === "ok" ? "correct" : "") : (res === "no" && BS.compPick === t.key ? "wrong" : ""),
        disabled: res === "ok",
        onclick: `BlogUI.compPick(${jsa(t.key)})`,
        hear: hearTile(t, "c-" + t.key)
      })).join("")}
    </div>
    ${res === "ok" ? `<div class="feedback ok">★ ${praise()}</div>
      ${readSentence("full", sent)}
      <button class="btn wide" type="button" onclick="BlogUI.compNext()">${i === 7 ? "סיום" : "המשפט הבא"}</button>` : ""}
    ${res === "no" ? `<div class="feedback no">בכרטיס שלך בחרת משהו אחר. אפשר ללחוץ 🔊 כדי לשמוע כל אפשרות, ולנסות שוב.</div>` : ""}
  </div>`;
}

/* STEP 2b — listen and pick the right ending */
function makeEndingRound() {
  const pool = ["city", "age", "birthday", "siblings", "pets", "hobbies"];
  const field = pool[Math.floor(Math.random() * pool.length)];
  const all = distractorTiles(field, "__none__", 99).filter((t) => !(field === "pets" && t.key === "none") && !(field === "siblings" && t.key === "0-0"));
  const correct = all[Math.floor(Math.random() * all.length)];
  const others = shuffle(all.filter((t) => t.key !== correct.key)).slice(0, 2);
  const sid = { city: "s-city-", age: "s-age-", birthday: "s-bday-", siblings: "s-sib-", pets: "s-pet-", hobbies: "s-hob-" }[field] + correct.key;
  const f = fieldById(field);
  return { field, stem: field === "pets" ? "I have" : f.stem, sid, correct, tiles: shuffle([correct].concat(others)), pick: null, ok: null };
}
function vEnding() {
  const total = 8;
  if (BS.endIdx >= total) {
    return `<div>${header("שומעים ובוחרים סוף", "hub")}
      <div class="round-recap"><div class="big">👂</div><h2>${praise()}</h2>
      <div class="score-num" dir="ltr">${BS.endCorrect || 0} / ${total}</div>
      <div class="modal-actions"><button class="btn white" type="button" onclick="BlogUI.go('hub')">לתפריט</button>
      <button class="btn" type="button" onclick="BlogUI.go('ending', {endIdx:0, endCorrect:0, endRound:null})">עוד סיבוב</button></div></div></div>`;
  }
  if (!BS.endRound) BS.endRound = makeEndingRound();
  const r = BS.endRound;
  const p = phrase(r.sid);
  reg("endsent", { parts: [{ id: r.sid, text: p.en, lang: "en" }], heParts: [{ id: r.sid, text: p.he, lang: "he" }] });
  return `<div>
    ${header("שומעים ובוחרים סוף", "hub")}
    <div class="learn-meta">${BS.endIdx + 1} מתוך ${total}</div>
    <div class="prompt-card">
      <div class="q-label">מקשיבים למשפט, ובוחרים את הסוף ששמעתם</div>
      <div class="pic" style="background:#dcebff;margin:0 auto 8px">👂</div>
      <div class="stem-line" dir="ltr" data-rkey="endsent">${r.pick ? tokensHtml(p.en) : tokensHtml(r.stem) + ' <span class="blank">_____</span>'}</div>
      ${r.pick ? `<div class="rs-he">${esc(p.he)}</div>` : ""}
      <div class="rs-ctl center">
        <button class="pill-btn" type="button" onclick="BlogUI.say('endsent')">🔊 לשמוע שוב</button>
        <button class="pill-btn" type="button" onclick="BlogUI.say('endsent', true)">🐢 לאט</button>
      </div>
    </div>
    <div class="btiles">
      ${r.tiles.map((t) => tileHtml(t, {
        tileKey: "e-" + t.key,
        state: r.pick ? (t.key === r.correct.key ? "correct" : r.pick === t.key ? "wrong" : "dim") : "",
        disabled: !!r.pick, hideHe: !r.pick,
        onclick: `BlogUI.endPick(${jsa(t.key)})`,
        hear: hearTile(t, "e-" + t.key)
      })).join("")}
    </div>
    ${r.pick ? `<div class="feedback ${r.ok ? "ok" : "no"}">${r.ok ? "★ " + praise() : "הסוף הנכון מסומן בירוק"}</div>
      <button class="btn wide" type="button" onclick="BlogUI.endNext()">הבא</button>` : ""}
  </div>`;
}

/* STEP 3 — my blog */
function blogPlainText() {
  return ["My Blog", ""].concat(myBlog().filter((s) => !s.missing).map((s) => s.en)).join("\n");
}
function vMyBlog() {
  const sents = myBlog();
  const missing = sents.filter((s) => s.missing).length;
  SENT.all = { parts: sents.filter((s) => !s.missing).flatMap((s) => s.parts.map((p) => Object.assign({}, p, { rkey: "b-" + s.field }))), heParts: [] };
  reg("rules", { parts: [{ id: "ui-rules", text: phrase("ui-rules").en, lang: "en" }], heParts: [{ id: "ui-rules", text: phrase("ui-rules").he, lang: "he" }] });
  return `<div>
    ${header("שלב 3: הבלוג שלי", "hub")}
    <div class="blog-paper">
      <div class="bp-title" dir="ltr">My Blog ✍️</div>
      ${missing ? `<div class="fact-note">חסרים ${missing} פרטים — אפשר להשלים בכרטיס.</div>` : ""}
      ${sents.map((s) => readSentence(reg("b-" + s.field, s), s)).join("")}
    </div>
    <div class="blog-actions">
      <button class="btn" type="button" onclick="BlogUI.playAll('all')">▶ להקריא את כל הבלוג</button>
      <button class="btn gold" type="button" onclick="BlogUI.go('practice', {pracIdx:0, pracPhase:0})">🎤 לתרגל קריאה משפט־משפט</button>
      <button class="btn white" type="button" onclick="BlogUI.go('punct', {punctIdx:0, punct:null})">🔠 משחק אותיות גדולות ונקודה</button>
      <div class="nav-row">
        <button class="btn white" type="button" onclick="BlogUI.copy()">📋 להעתיק</button>
        <button class="btn white" type="button" onclick="BlogUI.print()">🖨️ להדפיס</button>
      </div>
      <button class="btn white" type="button" onclick="BlogUI.go('notebook')">📓 תצוגה להעתקה למחברת</button>
      <button class="btn mint" type="button" onclick="BlogUI.go('quiz-mine')">🙋‍♂️ שאלות על הבלוג שלי</button>
    </div>
    <div class="rules-card"><b>כללים מהספר:</b> אות גדולה בתחילת משפט, באות <b dir="ltr">I</b> ובשמות. נקודה <b>.</b> בסוף כל משפט.
      <button class="pill-btn he" type="button" onclick="BlogUI.sayHe('rules')">🔊</button></div>
  </div>`;
}
function vNotebook() {
  const sents = myBlog().filter((s) => !s.missing);
  return `<div>
    ${header("להעתקה למחברת", "myblog")}
    <div class="notebook" dir="ltr">
      <div class="nb-title">My Blog</div>
      ${sents.map((s) => `<div class="nb-line" data-rkey="${reg("nb-" + s.field, s)}" onclick="BlogUI.say('nb-${s.field}')">${tokensHtml(s.en)}</div>`).join("")}
    </div>
    <div class="fact-note">💡 לוחצים על שורה כדי לשמוע אותה, ומעתיקים מילה־מילה. לא לשכוח נקודה בסוף!</div>
    <div class="nav-row"><button class="btn white" type="button" onclick="BlogUI.print()">🖨️ להדפיס</button>
      <button class="btn white" type="button" onclick="BlogUI.copy()">📋 להעתיק</button></div>
  </div>`;
}
function vPractice() {
  const sents = myBlog().filter((s) => !s.missing);
  if (!sents.length) return `<div>${header("קוראים משפט־משפט", "myblog")}<div class="prompt-card">קודם ממלאים את הכרטיס 🙂
    <button class="btn" type="button" onclick="BlogUI.go('facts')">לכרטיס</button></div></div>`;
  const i = BS.pracIdx;
  if (i >= sents.length) {
    return `<div>${header("קוראים משפט־משפט", "myblog")}
      <div class="round-recap"><div class="big">🎤</div><h2>קראת את כל הבלוג, אבנר!</h2>
      <div class="modal-actions"><button class="btn white" type="button" onclick="BlogUI.go('myblog')">לבלוג</button>
      <button class="btn" type="button" onclick="BlogUI.go('practice', {pracIdx:0, pracPhase:0})">שוב</button></div></div></div>`;
  }
  const s = sents[i];
  reg("prac", s);
  const ph = BS.pracPhase;
  const steps = ["1. שומעים", "2. אני קורא", "3. שומעים שוב"];
  return `<div>
    ${header("קוראים משפט־משפט", "myblog")}
    <div class="learn-meta">משפט ${i + 1} מתוך ${sents.length}</div>
    <div class="phase-row">${steps.map((t, n) => `<span class="phase${n === ph ? " on" : ""}${n < ph ? " done" : ""}">${t}</span>`).join("")}</div>
    ${readSentence("prac", s, { big: true, showHe: ph !== 1 })}
    ${ph === 1 ? `<div class="your-turn">🎤 עכשיו תורך! תקרא בקול. נתקעת? לוחצים על מילה כדי לשמוע אותה.</div>` : ""}
    <button class="btn wide ${ph === 1 ? "mint" : ""}" type="button" onclick="BlogUI.pracNext()">
      ${ph === 0 ? "🎤 עכשיו אני קורא" : ph === 1 ? "✓ קראתי! לשמוע שוב" : (i === sents.length - 1 ? "סיום" : "למשפט הבא ›")}
    </button>
  </div>`;
}

/* capitals + period mini-game */
function punctItems() {
  const own = myBlog().filter((s) => !s.missing && ["name", "city", "birthday", "hobbies", "pets"].includes(s.field));
  const items = own.map((s) => ({ field: s.field, target: s.en, he: s.he, s }));
  ["s-city-jerusalem", "s-name-avner", "s-bday-may", "s-hob-football"].forEach((id) => {
    if (items.length >= 4) return;
    const p = phrase(id);
    if (items.some((x) => x.target === p.en)) return;
    items.push({ field: id, target: p.en, he: p.he, s: { en: p.en, he: p.he, parts: [{ id, text: p.en, lang: "en" }], heParts: [{ id, text: p.he, lang: "he" }] } });
  });
  return items.slice(0, 5);
}
function newPunct(item) {
  return { words: item.target.replace(/\.$/, "").split(/\s+/).map((w) => w.toLowerCase()), period: false, checked: false, ok: false, tries: 0 };
}
function hintFor(st, target) {
  if (!st.period && st.words.every((w, i) => w === target[i])) return "לא לשכוח נקודה בסוף.";
  const n = st.words.findIndex((w, i) => w !== target[i]);
  if (n === 0) return "משפט מתחיל באות גדולה.";
  if (n > 0 && target[n] === "I") return "המילה I תמיד באות גדולה.";
  if (n > 0 && /^[A-Z]/.test(target[n])) return `"${target[n]}" — שם של אדם, מקום או חודש מתחיל באות גדולה.`;
  if (n > 0) return `"${target[n]}" — כאן לא צריך אות גדולה.`;
  return "לא לשכוח נקודה בסוף.";
}
function vPunct() {
  const items = punctItems();
  const i = BS.punctIdx;
  if (i >= items.length) {
    return `<div>${header("אותיות גדולות ונקודה", "myblog")}
      <div class="round-recap"><div class="big">🔠</div><h2>מעולה! תיקנת את כל המשפטים</h2>
      <div class="modal-actions"><button class="btn white" type="button" onclick="BlogUI.go('myblog')">לבלוג</button>
      <button class="btn" type="button" onclick="BlogUI.go('punct', {punctIdx:0, punct:null})">שוב</button></div></div></div>`;
  }
  const item = items[i];
  if (!BS.punct) BS.punct = newPunct(item);
  const st = BS.punct;
  const target = item.target.replace(/\.$/, "").split(/\s+/);
  reg("punct", item.s);
  reg("punct-ok", item.s);
  return `<div>
    ${header("אותיות גדולות ונקודה", "myblog")}
    <div class="learn-meta">משפט ${i + 1} מתוך ${items.length}</div>
    <div class="prompt-card">
      <div class="q-label">לוחצים על מילה כדי להחליף אות קטנה ↔ גדולה. ובסוף — מוסיפים נקודה.</div>
      <div class="punct-line" dir="ltr">${st.words.map((w, n) => {
          const bad = st.checked && w !== target[n];
          return `<button type="button" class="pw${bad ? " bad" : ""}${st.checked && !bad ? " good" : ""}" data-pw="${n}" onclick="BlogUI.punctToggle(${n})">${esc(w)}</button>`;
        }).join(" ")}<button type="button" class="pdot${st.period ? " on" : ""}${st.checked && !st.period ? " bad" : ""}" onclick="BlogUI.punctPeriod()">${st.period ? "." : "＋ ."}</button></div>
      <div class="rs-he">${esc(item.he)}</div>
      <div class="rs-ctl center">
        <button class="pill-btn" type="button" onclick="BlogUI.say('punct')">🔊 לשמוע את המשפט</button>
        <button class="pill-btn he" type="button" onclick="BlogUI.hear('ui-rules', null, null, 'he')">🔊 מה הכלל?</button>
      </div>
    </div>
    ${st.ok ? `<div class="feedback ok">★ ${praise()}</div>${readSentence("punct-ok", item.s)}
      <button class="btn wide" type="button" onclick="BlogUI.punctNext()">הבא</button>`
      : `${st.checked ? `<div class="feedback no">${st.tries >= 2 ? "רמז: " + esc(hintFor(st, target)) : "כמעט! מה שבאדום צריך תיקון"}</div>` : ""}
      <button class="btn wide" type="button" onclick="BlogUI.punctCheck()">בדיקה</button>`}
  </div>`;
}

/* reading practice: model blog + vocab sentences */
function vReading() {
  const tab = BS.readTab;
  const model = B.model;
  const list = tab === "model"
    ? model.sentences.map((s) => ({ key: s.id, s: { en: s.en, he: s.he, emoji: s.emoji, parts: [{ id: s.id, text: s.en, lang: "en" }], heParts: [{ id: s.id, text: s.he, lang: "he" }] } }))
    : WORDS.map((w) => ({ key: "ex-" + w.id, s: { en: w.exampleEn, he: w.exampleHe, emoji: w.emoji, parts: [{ id: "ex-" + w.id, text: w.exampleEn, lang: "en" }], heParts: [{ id: "ex-" + w.id, text: w.exampleHe, lang: "he" }] } }));
  if (tab === "model") SENT["model-all"] = { parts: model.sentences.map((s) => ({ id: s.id, text: s.en, lang: "en", rkey: s.id })), heParts: [] };
  return `<div>
    ${header("תרגול קריאה", "hub")}
    <div class="tabs">
      <button type="button" class="tab${tab === "model" ? " on" : ""}" onclick="BlogUI.go('reading', {readTab:'model'})">הבלוג לדוגמה</button>
      <button type="button" class="tab${tab === "vocab" ? " on" : ""}" onclick="BlogUI.go('reading', {readTab:'vocab'})">משפטים מאוצר המילים</button>
    </div>
    ${tab === "model" ? `<div class="model-head"><b>${esc(model.titleHe)}</b><small>${esc(model.note)}</small></div>
      <div class="nav-row">
        <button class="btn" type="button" onclick="BlogUI.playAll('model-all')">▶ להקריא את כל הטקסט</button>
        <button class="btn mint" type="button" onclick="BlogUI.go('quiz-model')">❓ לשאלות</button>
      </div>` : `<div class="fact-note">44 משפטים קצרים עם המילים מהדף. לוחצים על מילה כדי לשמוע אותה.</div>`}
    <div class="blog-paper">${list.map((x) => readSentence(reg(x.key, x.s), x.s)).join("")}</div>
  </div>`;
}

/* A1 comprehension quizzes */
function buildModelQuiz() {
  return B.modelQuiz.map((q) => {
    const opts = q.options.map((o) => ({ key: o.id, en: o.en, he: o.he, emoji: o.emoji, id: q.id + "-o-" + o.id }));
    return { id: q.id, en: q.en, he: q.he, qAudio: q.id + "-q", ref: q.ref,
      options: q.kind === "yn" || q.kind === "tf" ? opts : shuffle(opts), answer: q.answer };
  });
}
function buildMyQuiz() {
  const facts = BlogStore.get().facts;
  const out = [];
  B.myQuiz.forEach((q) => {
    let correct = valueTile(q.field, facts);
    if (!correct) return;
    let options;
    if (q.field === "pets") {
      const yes = facts.pet && facts.pet !== "none";
      options = [{ key: "yes", en: "Yes", he: "כן", emoji: "👍", id: "ans-yes" }, { key: "no", en: "No", he: "לא", emoji: "👎", id: "ans-no" }];
      correct = { key: yes ? "yes" : "no" };
    } else if (q.field === "hobbies") {
      const h0 = hobbyById(facts.hobbies[0]);
      correct = { key: h0.id, id: "v-hob-" + h0.id, en: h0.en, he: h0.he, emoji: h0.emoji };
      const others = shuffle(B.hobbies.filter((h) => !facts.hobbies.includes(h.id))).slice(0, 2)
        .map((h) => ({ key: h.id, id: "v-hob-" + h.id, en: h.en, he: h.he, emoji: h.emoji }));
      options = shuffle([correct].concat(others));
    } else {
      options = shuffle([correct].concat(distractorTiles(q.field, correct.key, 2)));
    }
    out.push({ id: q.id, en: q.en, he: q.he, qAudio: q.id + "-q", options, answer: correct.key, refSentence: blogSentence(q.field, facts) });
  });
  return out;
}
function vQuiz(kind) {
  if (!BS.quiz || BS.quiz.kind !== kind) BS.quiz = { kind, qs: kind === "model" ? buildModelQuiz() : buildMyQuiz(), i: 0, correct: 0, pick: null };
  const Q = BS.quiz;
  const title = kind === "model" ? "שאלות על הבלוג של נועה" : "שאלות על הבלוג שלי";
  if (!Q.qs.length) {
    return `<div>${header(title, "hub")}<div class="prompt-card">קודם ממלאים את כרטיס הפרטים 🙂
      <button class="btn" type="button" onclick="BlogUI.go('facts')">לכרטיס</button></div></div>`;
  }
  if (Q.i >= Q.qs.length) {
    const n = Q.qs.length;
    const perfect = Q.correct === n;
    if (perfect && !Q._c) { Q._c = true; setTimeout(confetti, 80); }
    return `<div>${header(title, "hub")}
      <div class="round-recap"><div class="big">${perfect ? "🎉" : "🌟"}</div><h2>${perfect ? "מושלם, אבנר!" : praise()}</h2>
      <div class="score-num" dir="ltr">${Q.correct} / ${n}</div>
      <div class="modal-actions"><button class="btn white" type="button" onclick="BlogUI.go('hub')">לתפריט</button>
      <button class="btn" type="button" onclick="BlogUI.restartQuiz()">שוב</button></div>
      ${kind === "model" ? `<button class="btn white wide" style="margin-top:10px" type="button" onclick="BlogUI.go('reading', {readTab:'model'})">📖 לקרוא שוב את הטקסט</button>` : ""}
      </div></div>`;
  }
  const q = Q.qs[Q.i];
  reg("quizq", { parts: [{ id: q.qAudio, text: q.en, lang: "en" }], heParts: [{ id: q.qAudio, text: q.he, lang: "he" }] });
  let refHtml = "";
  if (Q.pick) {
    let rs = null;
    if (kind === "model") {
      const ms = B.model.sentences.find((s) => s.id === q.ref);
      rs = { en: ms.en, he: ms.he, emoji: ms.emoji, parts: [{ id: ms.id, text: ms.en, lang: "en" }], heParts: [{ id: ms.id, text: ms.he, lang: "he" }] };
    } else rs = q.refSentence;
    if (rs) refHtml = `<div class="q-label">${kind === "model" ? "ככה זה כתוב בטקסט:" : "ככה כתבת בבלוג שלך:"}</div>` + readSentence(reg("quizref", rs), rs);
  }
  const showHe = BS.showHe || !!Q.pick;
  return `<div>
    ${header(title, "hub")}
    <div class="learn-meta">שאלה ${Q.i + 1} מתוך ${Q.qs.length}</div>
    <div class="bar test-bar"><span style="width:${Math.round((Q.i / Q.qs.length) * 100)}%"></span></div>
    <div class="prompt-card">
      <div class="quiz-q" dir="ltr" data-rkey="quizq">${tokensHtml(q.en)}</div>
      ${showHe ? `<div class="rs-he">${esc(q.he)}</div>` : ""}
      <div class="rs-ctl center">
        <button class="pill-btn" type="button" onclick="BlogUI.readQuiz()">🔊 שאלה ותשובות</button>
        <button class="pill-btn" type="button" onclick="BlogUI.say('quizq', true)">🐢 לאט</button>
        <button class="pill-btn he" type="button" onclick="BlogUI.quizHe()">🔊 עברית</button>
      </div>
      ${kind === "model" && !Q.pick ? `<button type="button" class="text-link" onclick="BlogUI.peekModel()">📖 להציץ בטקסט</button>` : ""}
    </div>
    <div class="btiles quiz-opts${q.options.length === 2 ? " two" : ""}">
      ${q.options.map((o) => tileHtml(o, {
        tileKey: "q-" + o.key, hideHe: !showHe,
        state: Q.pick ? (o.key === q.answer ? "correct" : Q.pick === o.key ? "wrong" : "dim") : "",
        disabled: !!Q.pick,
        onclick: `BlogUI.quizPick(${jsa(o.key)})`,
        hear: hearTile(o, "q-" + o.key)
      })).join("")}
    </div>
    ${Q.pick ? `<div class="feedback ${Q.pick === q.answer ? "ok" : "no"}">${Q.pick === q.answer ? "★ " + praise() : "התשובה הנכונה מסומנת בירוק"}</div>
      ${refHtml}
      <button class="btn wide" type="button" onclick="BlogUI.quizNext()">${Q.i === Q.qs.length - 1 ? "לסיכום" : "השאלה הבאה"}</button>` : ""}
    ${BS.peek && kind === "model" && !Q.pick ? `<div class="blog-paper peek">${B.model.sentences.map((s) => {
        const x = { en: s.en, he: s.he, emoji: s.emoji, parts: [{ id: s.id, text: s.en, lang: "en" }], heParts: [{ id: s.id, text: s.he, lang: "he" }] };
        return readSentence(reg("pk-" + s.id, x), x, { showHe: false });
      }).join("")}</div>` : ""}
  </div>`;
}

/* ---------------- main view ---------------- */
const Blog = {
  view() {
    SENT = {};
    const map = { facts: vFacts, complete: vComplete, ending: vEnding, myblog: vMyBlog, notebook: vNotebook,
      practice: vPractice, punct: vPunct, reading: vReading, "quiz-model": () => vQuiz("model"), "quiz-mine": () => vQuiz("mine") };
    const html = (map[BS.screen] || vHub)();
    const node = el(`<div class="blog-root">${html}</div>`);
    const auto = BS.auto;
    BS.auto = null;
    if (auto) setTimeout(auto, 280);
    return node;
  },
  state: BS
};
window.Blog = Blog;

/* ---------------- actions ---------------- */
function bRender(keepScroll) {
  const y = window.scrollY;
  render();
  if (keepScroll) window.scrollTo(0, y);
}
function seqFor(rkey, lang) {
  const s = SENT[rkey];
  if (!s) return [];
  return ((lang === "he" ? s.heParts : s.parts) || []).map((p) => Object.assign({}, p));
}
function fallbackCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); } catch (e) {}
  ta.remove();
}

const BlogUI = {
  open() { state.view = "blog"; BlogUI.go("hub"); },
  go(screen, extra) {
    BlogAudio.stop();
    if (window.AudioPlayer) AudioPlayer.stop();
    state.view = "blog";
    state.modal = null;
    BS.screen = screen;
    BS.peek = false;
    if (extra) Object.assign(BS, extra);
    if (screen === "facts") BS.auto = () => BlogUI.factIntro();
    if (screen === "complete") { BS.compResult = null; BS.compPick = null; BS.auto = () => BlogUI.say("stem"); }
    if (screen === "ending") BS.auto = () => BlogUI.say("endsent");
    if (screen === "practice") BS.auto = () => (BS.pracPhase === 0 ? BlogUI.say("prac") : null);
    if (screen === "punct") BS.auto = () => BlogUI.hear("ui-fix", null, null, "he");
    if (screen === "quiz-model" || screen === "quiz-mine") {
      const kind = screen === "quiz-model" ? "model" : "mine";
      if (BS.quiz && (BS.quiz.kind !== kind || BS.quiz.i >= BS.quiz.qs.length)) BS.quiz = null;
      BS.showHe = false;
      BS.auto = () => BlogUI.readQuiz();
    }
    window.scrollTo(0, 0);
    render();
  },
  back(where) {
    if (where === "home") { BlogAudio.stop(); go("home"); return; }
    BlogUI.go(where);
  },
  toggleSlow() { const d = BlogStore.get(); d.slow = !d.slow; BlogStore.save(); bRender(true); },
  word(w) {
    const clean = String(w).replace(/[.,!?…]/g, "");
    if (!clean) return;
    BlogAudio.play([{ id: wordSlug(clean), text: clean, lang: "en" }]);
  },
  // play a phrase: English then its Hebrew (or only Hebrew with lang='he')
  hear(id, text, tileKey, lang) {
    const p = id ? phrase(id) : null;
    if (lang === "he") { BlogAudio.play([{ id, text: p ? p.he : text, lang: "he", tileKey }]); return; }
    const seq = [{ id, text: text || (p ? p.en : ""), lang: "en", tileKey, pause: 260 }];
    if (p && p.he) seq.push({ id, text: p.he, lang: "he", tileKey });
    BlogAudio.play(seq);
  },
  say(rkey, slow) {
    const s = SENT[rkey];
    if (!s) return;
    if ((s.parts || []).some((p) => p.rkey)) return BlogUI.playAll(rkey);
    BlogAudio.play(seqFor(rkey, "en"), { key: rkey, slow: slow ? true : undefined });
  },
  sayHe(rkey) { BlogAudio.play(seqFor(rkey, "he")); },
  async playAll(rkey) {
    const r = SENT[rkey];
    if (!r) return;
    BlogAudio.stop();
    const groups = [];
    r.parts.forEach((p) => {
      const g = groups[groups.length - 1];
      if (g && g.rkey === p.rkey) g.parts.push(p); else groups.push({ rkey: p.rkey, parts: [p] });
    });
    const myScreen = BS.screen;
    for (const g of groups) {
      if (BS.screen !== myScreen || state.view !== "blog") return;
      const row = document.querySelector(`[data-rkey="${g.rkey}"]`);
      if (row) { row.classList.add("reading-now"); row.scrollIntoView({ block: "center", behavior: "smooth" }); }
      const res = await BlogAudio.play(g.parts, { key: g.rkey });
      if (row) row.classList.remove("reading-now");
      if (res === "stopped") return;
    }
  },

  /* step 1 */
  factIntro() {
    const f = B.fields[BS.factStep];
    if (!f) return;
    BlogAudio.play([{ id: "q-" + f.key, text: f.qHe, lang: "he", pause: 350 }, { id: "q-" + f.key, text: f.q, lang: "en" }], { key: "fq" });
  },
  setFact(field, val) {
    const facts = BlogStore.get().facts;
    if (field === "age" || field === "brothers" || field === "sisters") facts[field] = Number(val);
    else if (field === "pets") facts.pet = val;
    else facts[field] = val;
    BlogStore.save();
    bRender(true);
  },
  setFactText(field, val) {
    BlogStore.get().facts[field] = String(val).replace(/[^A-Za-z' -]/g, "").slice(0, 30);
    BlogStore.save();
  },
  hearSib() {
    const f = BlogStore.get().facts;
    if (f.brothers == null || f.sisters == null) {
      const n = f.brothers != null ? f.brothers : f.sisters;
      BlogAudio.play([{ id: "w-" + ["zero", "one", "two", "three"][n], text: String(n), lang: "en" }]);
      return;
    }
    BlogUI.hear("v-sib-" + B.sibKey(f.brothers, f.sisters));
  },
  toggleHobby(id) {
    const f = BlogStore.get().facts;
    f.hobbies = f.hobbies || [];
    const i = f.hobbies.indexOf(id);
    if (i >= 0) f.hobbies.splice(i, 1);
    else { f.hobbies.push(id); if (f.hobbies.length > 2) f.hobbies.shift(); }
    BlogStore.save();
    bRender(true);
    if (i < 0) BlogUI.hear("v-hob-" + id);
  },
  factMove(dir) {
    const box = document.getElementById("factText");
    const key = B.fields[BS.factStep] && B.fields[BS.factStep].key;
    if (box && (key === "name" || key === "school")) BlogUI.setFactText(key, box.value);
    BS.factStep = Math.max(0, BS.factStep + dir);
    if (BS.factStep >= B.fields.length) {
      BlogStore.get().done.facts = true;
      BlogStore.save();
      BlogUI.go("facts");
      BS.auto = null;
      BlogAudio.play([{ id: "ui-fact-file", text: "My Fact File", lang: "en" }]);
      return;
    }
    BlogUI.go("facts");
  },

  /* step 2a */
  compPick(key) {
    if (BS.compResult === "ok") return;
    const f = B.fields[BS.compIdx];
    const correct = valueTile(f.key, BlogStore.get().facts);
    BS.compPick = key;
    if (correct && key === correct.key) {
      BS.compResult = "ok";
      BlogStore.get().done.complete[f.key] = true;
      BlogStore.save();
      bRender(true);
      setTimeout(() => BlogUI.say("full"), 150);
    } else {
      BS.compResult = "no";
      bRender(true);
      const t = BS.compTiles.find((x) => x.key === key);
      if (t) BlogUI.hear(t.id || null, t.en, "c-" + t.key);
    }
  },
  compNext() { BS.compIdx += 1; BS.compTiles = null; BlogUI.go("complete"); },

  /* step 2b */
  endPick(key) {
    const r = BS.endRound;
    if (!r || r.pick) return;
    r.pick = key;
    r.ok = key === r.correct.key;
    if (r.ok) { BS.endCorrect = (BS.endCorrect || 0) + 1; const d = BlogStore.get().done; d.ending = (d.ending || 0) + 1; BlogStore.save(); }
    bRender(true);
    setTimeout(() => BlogUI.say("endsent"), 120);
  },
  endNext() { BS.endIdx += 1; BS.endRound = null; BlogUI.go("ending"); },

  /* step 3 */
  pracNext() {
    if (BS.pracPhase === 0) {
      BS.pracPhase = 1;
      bRender(true);
      BlogAudio.play([{ id: "ui-read-yourself", text: phrase("ui-read-yourself").he, lang: "he" }]);
    } else if (BS.pracPhase === 1) {
      BS.pracPhase = 2;
      const s = myBlog().filter((x) => !x.missing)[BS.pracIdx];
      if (s) { BlogStore.get().done.practice[s.field] = true; BlogStore.save(); }
      bRender(true);
      setTimeout(() => BlogUI.say("prac"), 120);
    } else {
      BS.pracIdx += 1;
      BS.pracPhase = 0;
      BlogUI.go("practice");
    }
  },
  copy() {
    const text = blogPlainText();
    const done = () => { state.modal = { icon: "📋", title: "הבלוג הועתק", text: "אפשר להדביק אותו בכל מקום.", ok: "סגור" }; bRender(true); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => { fallbackCopy(text); done(); });
    else { fallbackCopy(text); done(); }
  },
  print() {
    let area = document.getElementById("print-area");
    if (!area) { area = document.createElement("div"); area.id = "print-area"; document.body.appendChild(area); }
    area.innerHTML = "<h1>My Blog</h1>" + myBlog().filter((s) => !s.missing).map((s) => `<p>${esc(s.en)}</p>`).join("");
    window.print();
  },

  /* capitals + period */
  punctToggle(n) {
    const st = BS.punct;
    if (!st || st.ok) return;
    const w = st.words[n];
    const c = w.charAt(0);
    st.words[n] = (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()) + w.slice(1);
    st.checked = false;
    bRender(true);
    BlogUI.word(st.words[n]);
  },
  punctPeriod() {
    const st = BS.punct;
    if (!st || st.ok) return;
    st.period = !st.period;
    st.checked = false;
    bRender(true);
  },
  punctCheck() {
    const st = BS.punct;
    const item = punctItems()[BS.punctIdx];
    st.checked = true;
    st.tries += 1;
    st.ok = st.words.join(" ") + (st.period ? "." : "") === item.target;
    if (st.ok) {
      BlogStore.get().done.punct[item.field] = true;
      BlogStore.save();
      bRender(true);
      setTimeout(() => BlogUI.say("punct-ok"), 120);
    } else {
      bRender(true);
      BlogAudio.play([{ id: "ui-try-again", text: phrase("ui-try-again").he, lang: "he" }]);
    }
  },
  punctNext() { BS.punctIdx += 1; BS.punct = null; BlogUI.go("punct"); },

  /* quizzes */
  readQuiz() {
    const Q = BS.quiz;
    if (!Q || Q.i >= Q.qs.length) return;
    const q = Q.qs[Q.i];
    (async () => {
      const r = await BlogAudio.play([{ id: q.qAudio, text: q.en, lang: "en", pause: 420 }], { key: "quizq" });
      if (r === "stopped") return;
      for (const o of q.options) {
        const rr = await BlogAudio.play([{ id: o.id, text: o.en, lang: "en", tileKey: "q-" + o.key, pause: 300 }]);
        if (rr === "stopped") return;
      }
    })();
  },
  quizHe() {
    BS.showHe = true;
    bRender(true);
    const q = BS.quiz && BS.quiz.qs[BS.quiz.i];
    if (q) BlogAudio.play([{ id: q.qAudio, text: q.he, lang: "he" }]);
  },
  peekModel() { BS.peek = !BS.peek; bRender(true); },
  quizPick(key) {
    const Q = BS.quiz;
    if (!Q || Q.pick) return;
    const q = Q.qs[Q.i];
    Q.pick = key;
    const ok = key === q.answer;
    if (ok) Q.correct += 1;
    bRender(true);
    const o = q.options.find((x) => x.key === q.answer);
    BlogAudio.play([{ id: ok ? "ui-great" : "ui-try-again", text: ok ? "כל הכבוד!" : "כמעט!", lang: "he", pause: 200 }]
      .concat(o ? [{ id: o.id, text: o.en, lang: "en", tileKey: "q-" + o.key }] : []));
  },
  quizNext() {
    const Q = BS.quiz;
    Q.i += 1;
    Q.pick = null;
    BS.showHe = false;
    BS.peek = false;
    if (Q.i >= Q.qs.length) {
      const d = BlogStore.get().done;
      const score = Q.correct + "/" + Q.qs.length;
      if (Q.kind === "model") d.modelQuiz = score; else d.myQuiz = score;
      BlogStore.save();
      render();
      window.scrollTo(0, 0);
      return;
    }
    render();
    window.scrollTo(0, 0);
    setTimeout(() => BlogUI.readQuiz(), 200);
  },
  restartQuiz() {
    const kind = BS.quiz ? BS.quiz.kind : "model";
    BS.quiz = null;
    BlogUI.go(kind === "model" ? "quiz-model" : "quiz-mine");
  },
  confirmReset() {
    state.modal = {
      icon: "♻️", title: "לאפס את הבלוג?", text: "הכרטיס והתרגולים יחזרו להתחלה (אבנר, ירושלים וגיל 11 נשארים כברירת מחדל).",
      cancel: "ביטול", ok: "איפוס", danger: true,
      fn: () => { BlogStore.reset(); BS.quiz = null; BlogUI.go("hub"); }
    };
    bRender(true);
  }
};
window.BlogUI = BlogUI;
