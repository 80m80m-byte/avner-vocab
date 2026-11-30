/* אוצר המילים של אבנר */
const $ = (sel, root = document) => root.querySelector(sel);

const state = {
  view: "home",
  learnIndex: 0,
  learnFlipped: false,
  learnFilter: "all",
  lastLearnId: null,
  quiz: null,
  listen: null,
  memory: null,
  spell: null,
  test: null,
  listQuery: "",
  modal: null
};

const PRAISE = ["כל הכבוד!", "יפה מאוד, אבנר!", "אבנר אלוף!", "מעולה!", "בדיוק!", "וואו, יופי!"];
const ENCOURAGE = ["לא נורא, ככה לומדים", "כמעט! ננסה שוב", "בסדר גמור, נזכור לפעם הבאה"];

function praise() { return PRAISE[Math.floor(Math.random() * PRAISE.length)]; }
function encourage() { return ENCOURAGE[Math.floor(Math.random() * ENCOURAGE.length)]; }

function el(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

function go(view, extra) {
  AudioPlayer.stop();
  if (window.BlogAudio) BlogAudio.stop();
  state.view = view;
  state.modal = null;
  if (extra) Object.assign(state, extra);
  render();
}

function wordList() {
  if (state.learnFilter === "weak") {
    const weak = Store.weakWords();
    return weak.length ? weak : WORDS;
  }
  return WORDS;
}

/* ---------- confetti ---------- */
function reducedMotion() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function confetti() {
  const c = document.getElementById("confetti");
  if (!c) return;
  if (reducedMotion()) return;
  const ctx = c.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  c.width = innerWidth * dpr;
  c.height = innerHeight * dpr;
  ctx.scale(dpr, dpr);
  const colors = ["#2b79e6", "#ff5d4a", "#ffc43a", "#12b886", "#7048e8", "#f06595"];
  const bits = Array.from({ length: 80 }, () => ({
    x: Math.random() * innerWidth,
    y: -20 - Math.random() * 80,
    r: 4 + Math.random() * 5,
    vy: 3 + Math.random() * 5,
    vx: -2 + Math.random() * 4,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * 6,
    vr: -0.2 + Math.random() * 0.4
  }));
  let frames = 0;
  function tick() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    bits.forEach((b) => {
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.06;
      b.rot += b.vr;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.fillStyle = b.color;
      ctx.fillRect(-b.r, -b.r / 2, b.r * 2, b.r);
      ctx.restore();
    });
    frames += 1;
    if (frames < 90) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  }
  tick();
}

/* ---------- chrome ---------- */
function topbar(title, backView) {
  const s = Store.stats();
  return `
    <div class="topbar">
      ${backView
        ? `<button class="icon-btn" type="button" onclick="Actions.back('${backView}')" aria-label="חזרה">➜</button>`
        : `<div class="pills">
             <div class="pill" title="כוכבים">⭐ ${s.stars}</div>
           </div>`}
      <div class="top-title">${title}</div>
      <div class="pills">
        <div class="pill" title="רצף ימים">🔥 ${s.streak}</div>
      </div>
    </div>`;
}

function audioButtons(id, withSentence, langs) {
  const allow = langs || ["en", "he", "both"];
  const btns = [];
  if (allow.includes("en")) btns.push(`<button class="audio-btn" data-audio-btn type="button" onclick="event.stopPropagation(); Actions.play('${id}','en')"><span class="spk">🔊</span> English</button>`);
  if (allow.includes("he")) btns.push(`<button class="audio-btn" data-audio-btn type="button" onclick="event.stopPropagation(); Actions.play('${id}','he')"><span class="spk">🔊</span> עברית</button>`);
  if (allow.includes("both")) btns.push(`<button class="audio-btn" data-audio-btn type="button" onclick="event.stopPropagation(); Actions.playBoth('${id}')"><span class="spk">🔊</span> שניהם</button>`);
  if (withSentence) btns.push(`<button class="audio-btn" data-audio-btn type="button" onclick="event.stopPropagation(); Actions.playSentence('${id}')">📖 משפט</button>`);
  return `<div class="audio-row">${btns.join("")}</div>`;
}

function dots(level) {
  let h = `<span class="dots" aria-label="רמה ${level} מתוך 5">`;
  for (let i = 1; i <= 5; i++) {
    const cls = i <= level ? (level >= 4 ? "on master" : "on") : "";
    h += `<i class="${cls}"></i>`;
  }
  return h + "</span>";
}

/* ---------- views ---------- */

function guideBar(id, mood) {
  if (!window.Mascot) return "";
  return Mascot.bar(id, mood ? { mood } : undefined);
}

function choiceGuide(pack) {
  if (!pack || !pack.questions) return guideBar(state.view === "test" ? "test" : state.view);
  const q = pack.questions[pack.index];
  if (q && q.done) return guideBar(q.ok ? "correct" : "wrong", q.ok ? "happy" : "sad");
  const key = state.view === "test" ? "test" : (q && q.type === "listen" ? "listen" : q && q.type === "spell" ? "spell" : state.view);
  return guideBar(key);
}

function viewHome() {
  const mastered = Store.masteredCount();
  const pct = Math.round((mastered / WORDS.length) * 100);
  const weak = Store.weakWords();
  const s = Store.stats();
  return el(`
    <div>
      ${topbar("")}
      <header class="hero">
        ${window.Mascot ? Mascot.hero() : '<div class="hero-badge" aria-hidden="true">💎</div>'}
        <h1>אוצר המילים של אבנר</h1>
        <div class="sub en">Think About It — פרק 1</div>
      </header>
      <section class="progress-card">
        <div class="progress-head">
          <span>מילים שכבר יודעים</span>
          <span class="count" dir="ltr">${mastered} / ${WORDS.length}</span>
        </div>
        <div class="bar" role="progressbar" aria-valuenow="${mastered}" aria-valuemax="${WORDS.length}">
          <span style="width:${pct}%"></span>
        </div>
        <div class="progress-foot">
          <span>${pct}% הושלמו</span>
          <span>⭐ ${s.stars} · ${s.points} נקודות</span>
        </div>
      </section>
      ${weak.length && s.totalAnswered
        ? `<button class="review-banner" type="button" onclick="Actions.startReview()">
             <span class="emoji">💪</span>
             <span><strong>מילים שצריך לחזק</strong><span>${weak.length} מילים מחכות לחזרה</span></span>
           </button>`
        : ""}
      ${typeof blogEntryHtml === "function" ? blogEntryHtml() : ""}
      ${testBannerHtml()}
      <div class="modes">
        <button class="mode ocean" type="button" onclick="Actions.go('learn', {learnFilter:'all', learnIndex:0, learnFlipped:false, lastLearnId:null})">
          <span class="mi">📖</span><b>ללמוד</b><small>כרטיסיות עם תמונה</small>
        </button>
        <button class="mode coral" type="button" onclick="Actions.startQuiz()">
          <span class="mi">❓</span><b>חידון</b><small>בחרו את התרגום</small>
        </button>
        <button class="mode grape" type="button" onclick="Actions.startListen()">
          <span class="mi">👂</span><b>האזנה</b><small>שומעים ובוחרים</small>
        </button>
        <button class="mode mint" type="button" onclick="Actions.startMemory()">
          <span class="mi">🃏</span><b>זיכרון</b><small>התאמת אנגלית–עברית</small>
        </button>
        <button class="mode gold" type="button" onclick="Actions.startSpell()">
          <span class="mi">⌨️</span><b>איות</b><small>כתבו באנגלית</small>
        </button>
        <button class="mode navy" type="button" onclick="Actions.startTest()">
          <span class="mi">🎯</span><b>מבחן</b><small>מיקס של הכל</small>
        </button>
      </div>
      <div class="home-actions">
        <button class="ghost" type="button" onclick="Actions.go('list', {listQuery:''})">📋 כל המילים</button>
        <button class="ghost danger" type="button" onclick="Actions.confirmReset()">איפוס התקדמות</button>
      </div>
    </div>`);
}

function viewLearn() {
  const list = wordList();
  if (!list.length) return viewHome();
  if (state.learnIndex >= list.length) state.learnIndex = 0;
  if (state.learnIndex < 0) state.learnIndex = list.length - 1;
  const w = list[state.learnIndex];
  const i = WORDS.indexOf(w);
  const bg = emojiBg(i < 0 ? state.learnIndex : i);
  const flipped = state.learnFlipped ? "flipped" : "";
  const filterBtn = state.learnFilter === "weak"
    ? `<button class="btn white" type="button" onclick="Actions.setFilter('all')">כל המילים</button>`
    : (Store.weakWords().length
        ? `<button class="btn white" type="button" onclick="Actions.setFilter('weak')">רק חיזוק</button>`
        : "");

  const node = el(`
    <div>
      ${topbar("ללמוד", "home")}
      ${guideBar("learn")}
      <div class="learn-meta">מילה ${state.learnIndex + 1} מתוך ${list.length} · ${dots(Store.mastery(w.id))}</div>
      <div class="flip-wrap ${flipped}" id="flashcard">
        <div class="flip-inner">
          <div class="face front">
            <div class="pic" style="background:${bg}">${w.emoji}</div>
            <div class="word-en">${escapeHtml(w.en)}</div>
            ${audioButtons(w.id, false)}
            <div class="hint-flip">הקישו על הכרטיס כדי לראות תרגום</div>
          </div>
          <div class="face back">
            <div class="pic" style="background:${bg}">${w.emoji}</div>
            <div class="word-he">${escapeHtml(w.he)}</div>
            ${audioButtons(w.id, true)}
            <div class="example">
              <span class="ex-en">${escapeHtml(w.exampleEn)}</span>
              <span class="ex-he">${escapeHtml(w.exampleHe)}</span>
            </div>
            ${w.tip ? `<div class="tip">💡 ${escapeHtml(w.tip)}</div>` : ""}
          </div>
        </div>
      </div>
      <div class="nav-row">
        <button class="btn white" type="button" onclick="Actions.learnStep(-1)">הקודם</button>
        <button class="btn" type="button" onclick="Actions.learnStep(1)">הבא</button>
      </div>
      <div class="nav-row" style="margin-top:10px">${filterBtn}</div>
    </div>`);

  const wrap = $(".flip-wrap", node);
  wrap.addEventListener("click", (ev) => {
    if (ev.target.closest("button")) return;
    Actions.flip();
  });

  if (state.lastLearnId !== w.id) {
    state.lastLearnId = w.id;
    Store.seen(w.id);
    setTimeout(() => AudioPlayer.playBoth(w.id), 250);
  }
  return node;
}

function startChoiceRound(kind, total, mixed) {
  const used = new Set();
  const questions = [];
  const source = Store.weakWords().length >= 4 && Math.random() < 0.5
    ? shuffle(Store.weakWords().concat(shuffle(WORDS))).filter((w, i, a) => a.findIndex((x) => x.id === w.id) === i)
    : shuffle(WORDS);
  for (const w of source) {
    if (questions.length >= total) break;
    if (used.has(w.id)) continue;
    used.add(w.id);
    let type = kind;
    if (mixed) {
      const types = ["en-he", "he-en", "listen", "spell"];
      type = types[questions.length % types.length];
    }
    const opts = shuffle([w, ...otherWords(w.id, 3)]);
    questions.push({ word: w, type, options: opts, picked: null, done: false, hint: 0, input: "" });
  }
  return { questions, index: 0, correct: 0, finished: false, kind };
}

function assignMixedTypes(n) {
  const base = ["en-he", "he-en", "listen", "spell"];
  const types = [];
  for (let i = 0; i < n; i++) types.push(base[i % base.length]);
  return shuffle(types);
}

function startFullTest(words, opts) {
  const seen = new Set();
  const list = shuffle(words.slice()).filter((w) => {
    if (!w || seen.has(w.id)) return false;
    seen.add(w.id);
    return true;
  });
  const types = assignMixedTypes(list.length);
  const questions = list.map((w, i) => ({
    word: w,
    type: types[i],
    options: shuffle([w, ...otherWords(w.id, 3)]),
    picked: null,
    done: false,
    ok: false,
    hint: 0,
    hintText: "",
    input: "",
    played: false
  }));
  return {
    questions,
    index: 0,
    correct: 0,
    finished: false,
    kind: "mix",
    retry: !!(opts && opts.retry),
    startedAt: Date.now()
  };
}

function serializeTest(pack) {
  if (!pack || !pack.questions) return null;
  return {
    questions: pack.questions.map((q) => ({
      id: q.word.id,
      type: q.type,
      optionIds: (q.options || []).map((o) => o.id),
      picked: q.picked,
      done: !!q.done,
      ok: !!q.ok,
      hint: q.hint || 0,
      hintText: q.hintText || "",
      input: q.input || ""
    })),
    index: pack.index,
    correct: pack.correct,
    finished: !!pack.finished,
    kind: pack.kind || "mix",
    retry: !!pack.retry,
    startedAt: pack.startedAt || Date.now()
  };
}

function hydrateTest(raw) {
  if (!raw || !Array.isArray(raw.questions) || !raw.questions.length) return null;
  const questions = raw.questions.map((q) => {
    const word = WORD_BY_ID[q.id];
    if (!word) return null;
    let options = (q.optionIds || []).map((id) => WORD_BY_ID[id]).filter(Boolean);
    if (q.type !== "spell" && options.length < 4) {
      options = shuffle([word, ...otherWords(word.id, 3)]);
    }
    return {
      word,
      type: q.type,
      options,
      picked: q.picked,
      done: !!q.done,
      ok: !!q.ok,
      hint: q.hint || 0,
      hintText: q.hintText || "",
      input: q.input || "",
      played: false
    };
  }).filter(Boolean);
  if (!questions.length) return null;
  const correct = questions.filter((q) => q.ok).length;
  let index = Math.max(0, Math.min(raw.index || 0, questions.length - 1));
  const finished = !!raw.finished || (index >= questions.length);
  if (finished) index = Math.max(0, questions.length - 1);
  return {
    questions,
    index,
    correct,
    finished,
    kind: raw.kind || "mix",
    retry: !!raw.retry,
    startedAt: raw.startedAt || Date.now()
  };
}

function savePackIfTest() {
  if (state.view !== "test" || !state.test) return;
  Store.saveTest(serializeTest(state.test));
}

function savedTestPack() {
  return hydrateTest(Store.loadTest());
}

function testBannerHtml() {
  const pack = savedTestPack();
  if (!pack) return "";
  const n = pack.questions.length;
  if (pack.finished) {
    return `<button class="review-banner test-banner" type="button" onclick="Actions.startTest()">
      <span class="emoji">🎯</span>
      <span><strong>סיכום המבחן האחרון</strong><span>${pack.correct} נכונות מתוך ${n} — לחצו כדי לראות</span></span>
    </button>`;
  }
  const qnum = pack.index + 1;
  return `<button class="review-banner test-banner" type="button" onclick="Actions.startTest()">
    <span class="emoji">📝</span>
    <span><strong>מבחן באמצע</strong><span>שאלה ${qnum} מתוך ${n} — אפשר להמשיך</span></span>
  </button>`;
}

function viewChoice(pack, title, back) {
  if (!pack) return viewHome();
  if (pack.finished) return viewRecap(pack, title, back);

  const q = pack.questions[pack.index];
  const w = q.word;
  const locked = q.done;
  const isListen = q.type === "listen";
  const isHeEn = q.type === "he-en";
  const isSpell = q.type === "spell";
  const i = WORDS.indexOf(w);
  const bg = emojiBg(i);
  // Reveal the word picture only after an answer (or in spelling, where it is the prompt).
  // Otherwise the same emoji on the prompt and the correct option gives the answer away.
  const showPromptPic = isSpell || locked;

  let prompt;
  if (isSpell) {
    prompt = `
      <div class="q-label">כתבו באנגלית</div>
      <div class="pic" style="background:${bg}">${w.emoji}</div>
      <div class="word-he">${escapeHtml(w.he)}</div>
      ${audioButtons(w.id, false, ['he'])}`;
  } else if (isListen) {
    prompt = `
      <div class="q-label">מה המילה ששמעתם?</div>
      <div class="pic" style="background:#dcebff">👂</div>
      <div class="word-en" style="font-size:1.3rem">${locked ? escapeHtml(w.en) : "?"}</div>
      ${audioButtons(w.id, false, ['en'])}`;
  } else if (isHeEn) {
    prompt = `
      <div class="q-label">מה באנגלית?</div>
      ${showPromptPic ? `<div class="pic" style="background:${bg}">${w.emoji}</div>` : ""}
      <div class="word-he">${escapeHtml(w.he)}</div>
      ${audioButtons(w.id, false, ['he'])}`;
  } else {
    prompt = `
      <div class="q-label">מה בעברית?</div>
      ${showPromptPic ? `<div class="pic" style="background:${bg}">${w.emoji}</div>` : ""}
      <div class="word-en">${escapeHtml(w.en)}</div>
      ${audioButtons(w.id, false, ["en"])}`;
  }

  let body;
  if (isSpell) {
    const cls = !q.done ? "" : q.picked === true ? "ok" : "no";
    body = `
      <input class="spell-input ${cls}" id="spellBox" type="text" autocomplete="off" autocapitalize="none"
        spellcheck="false" enterkeyhint="done" placeholder="type the English word"
        value="${escapeAttr(q.input || "")}" ${locked ? "disabled" : ""}>
      <div class="hint-line">${q.hintText || ""}</div>
      ${!locked ? `<button class="btn wide" type="button" onclick="Actions.submitSpell()">בדיקה</button>` : ""}`;
  } else {
    const showEn = isHeEn;
    const pictureOnly = isListen;
    body = `<div class="options">
      ${q.options.map((opt, optIdx) => {
        let cls = "option " + (pictureOnly ? "pic-only" : "text-only");
        if (locked) {
          if (opt.id === w.id) cls += " correct";
          else if (q.picked === opt.id) cls += " wrong";
          else cls += " dim";
        }
        const label = showEn ? opt.en : opt.he;
        const enCls = showEn ? "en" : "";
        // No aria/title with the answer word — that would leak it.
        const aria = pictureOnly && !locked ? `aria-label="אפשרות ${optIdx + 1}"` : "";
        let inner;
        if (pictureOnly) {
          inner = `<span class="oe">${opt.emoji}</span>` +
            (locked ? `<span class="ot ${isHeEn ? "en" : ""}">${escapeHtml(isHeEn ? opt.en : opt.he)}</span>` : "");
        } else {
          inner = (locked ? `<span class="oe">${opt.emoji}</span>` : "") +
            `<span class="ot ${enCls}">${escapeHtml(label)}</span>`;
        }
        return `<button class="${cls}" type="button" ${aria} ${locked ? "disabled" : ""} onclick="Actions.pick('${opt.id}')">${inner}</button>`;
      }).join("")}
    </div>`;
  }

  const fb = q.done
    ? `<div class="feedback ${q.ok ? "ok" : "no"}">${q.ok ? "★ " + praise() : encourage()}</div>
       <button class="btn wide" type="button" onclick="Actions.nextQ()">${pack.index + 1 === pack.questions.length ? "לסיכום" : "השאלה הבאה"}</button>`
    : "";

  const node = el(`
    <div>
      ${topbar(title, "home")}
      ${choiceGuide(pack)}
      <div class="learn-meta">${state.view === "test" ? `שאלה ${pack.index + 1} מתוך ${pack.questions.length}` : `שאלה ${pack.index + 1} מתוך ${pack.questions.length} · נכון ${pack.correct}`}</div>
      ${state.view === "test" ? `<div class="bar test-bar" role="progressbar" aria-valuenow="${pack.index + 1}" aria-valuemax="${pack.questions.length}"><span style="width:${Math.round(((pack.index + (q.done ? 1 : 0)) / pack.questions.length) * 100)}%"></span></div>
      <div class="test-tools"><span>נכון ${pack.correct}</span><button type="button" class="text-link" onclick="Actions.confirmNewTest()">התחל מחדש</button></div>` : ""}
      <div class="prompt-card${locked && q.ok ? " pop-ok" : ""}${locked && !q.ok ? " shake" : ""}${!locked && isSpell && q.hint ? " shake" : ""}">${prompt}</div>
      ${body}
      ${fb}
    </div>`);

  if (isSpell && !locked) {
    const box = $("#spellBox", node);
    setTimeout(() => box && box.focus(), 50);
    box.addEventListener("input", () => { q.input = box.value; savePackIfTest(); });
    box.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); Actions.submitSpell(); }
    });
  }
  if (isListen && !q.played && !locked) {
    q.played = true;
    setTimeout(() => AudioPlayer.play(w.id, "en"), 280);
  }
  return node;
}

function viewRecap(pack, title) {
  const n = pack.questions.length;
  const c = pack.correct;
  const pct = n ? Math.round((c / n) * 100) : 0;
  const perfect = c === n && n > 0;
  const msg = perfect ? "מושלם, אבנר!" : c >= n * 0.7 ? "יפה מאוד!" : "התקדמות יפה, נמשיך לחזק";
  if (perfect && !pack._confetti) { pack._confetti = true; setTimeout(confetti, 80); }
  const missed = pack.questions.filter((q) => !q.ok).map((q) => q.word);
  const isTest = state.view === "test" || pack.kind === "mix";
  const missedBlock = missed.length ? (isTest
    ? `<div class="missed-list"><h3>מילים שכדאי לחזור עליהן (${missed.length})</h3>${missed.map((w) => {
        const i = WORDS.indexOf(w);
        return `<div class="wrow"><div class="we" style="background:${emojiBg(i < 0 ? 0 : i)}">${w.emoji}</div><div class="meta"><span class="e">${escapeHtml(w.en)}</span><span class="h">${escapeHtml(w.he)}</span></div></div>`;
      }).join("")}</div>`
    : `<p>כדאי לחזור על: ${missed.map((w) => `<b>${escapeHtml(w.en)}</b>`).join(" · ")}</p>`) : "";
  const actions = isTest
    ? `<div class="modal-actions recap-actions">
         <button class="btn white" type="button" onclick="Actions.go('home')">לבית</button>
         <button class="btn" type="button" onclick="Actions.startTest(true)">${pack.retry ? "מבחן מלא חדש" : "מבחן חדש"}</button>
       </div>
       ${missed.length ? `<button class="btn gold wide retry-wrong" type="button" onclick="Actions.retryWrong()">לחזור רק על הטעויות (${missed.length})</button>` : ""}`
    : `<div class="modal-actions">
         <button class="btn white" type="button" onclick="Actions.go('home')">לבית</button>
         <button class="btn" type="button" onclick="Actions.replay()">עוד סיבוב</button>
       </div>`;
  return el(`
    <div>
      ${topbar(title, "home")}
      ${guideBar("recap", "happy")}
      <div class="round-recap">
        <div class="big">${perfect ? "🎉" : "🌟"}</div>
        <h2>${msg}</h2>
        <div class="score-num" dir="ltr">${c} / ${n}</div>
        <p>${pct}% תשובות נכונות${pack.retry ? " · חזרה על טעויות" : ""}</p>
        ${missedBlock}
        ${actions}
      </div>
    </div>`);
}

function viewMemory() {
  const m = state.memory;
  if (!m) return viewHome();
  if (m.finished) {
    if (!m._confetti) { m._confetti = true; setTimeout(confetti, 80); }
    return el(`
      <div>
        ${topbar("זיכרון", "home")}
        ${guideBar("recap", "happy")}
        <div class="round-recap">
          <div class="big">🧠</div>
          <h2>כל הכבוד, אבנר!</h2>
          <p>מצאתם ${m.pairs} זוגות ב־${m.moves} מהלכים</p>
          <div class="modal-actions">
            <button class="btn white" type="button" onclick="Actions.go('home')">לבית</button>
            <button class="btn mint" type="button" onclick="Actions.startMemory()">סיבוב חדש</button>
          </div>
        </div>
      </div>`);
  }
  return el(`
    <div>
      ${topbar("זיכרון", "home")}
      ${guideBar("memory")}
      <div class="stats-row">
        <span>מהלכים: ${m.moves}</span>
        <span>זוגות: <span dir="ltr">${m.matched.size / 2} / ${m.pairs}</span></span>
      </div>
      <div class="board">
        ${m.cards.map((card, idx) => {
          const open = m.open.includes(idx) || m.matched.has(idx);
          const cls = `mcard${open ? " open" : ""}${m.matched.has(idx) ? " matched" : ""}`;
          const side = card.lang === "en" ? "en-side" : "he-side";
          const txt = card.lang === "en" ? card.word.en : card.word.he;
          return `<button class="${cls}" type="button" onclick="Actions.flipMem(${idx})" aria-label="${open ? txt : "קלף סגור"}">
            <div class="inner">
              <div class="front">💎</div>
              <div class="back ${side}">
                <span class="lang">${card.lang === "en" ? "EN" : "עב"}</span>
                <span class="txt">${escapeHtml(txt)}</span>
              </div>
            </div>
          </button>`;
        }).join("")}
      </div>
    </div>`);
}

function viewList() {
  const q = (state.listQuery || "").trim().toLowerCase();
  const rows = WORDS.filter((w) => {
    if (!q) return true;
    return w.en.toLowerCase().includes(q) || w.he.includes(q) || (w.heSpeak || "").includes(q);
  });
  const node = el(`
    <div>
      ${topbar("כל המילים", "home")}
      ${guideBar("list")}
      <input class="search" id="wordSearch" type="search" placeholder="חיפוש באנגלית או בעברית" value="${escapeAttr(state.listQuery || "")}">
      <div id="wordRows"></div>
    </div>`);
  const rowsBox = $("#wordRows", node);
  rows.forEach((w, idx) => {
    const i = WORDS.indexOf(w);
    const row = el(`
      <div class="wrow">
        <div class="we" style="background:${emojiBg(i)}">${w.emoji}</div>
        <div class="meta">
          <span class="e">${escapeHtml(w.en)}</span>
          <span class="h">${escapeHtml(w.he)}</span>
        </div>
        ${dots(Store.mastery(w.id))}
        <button class="icon-btn" type="button" title="השמעה" onclick="Actions.playBoth('${w.id}')">🔊</button>
      </div>`);
    row.addEventListener("click", (ev) => {
      if (ev.target.closest("button")) return;
      const list = wordList();
      const index = Math.max(0, list.findIndex((x) => x.id === w.id));
      go("learn", { learnFilter: "all", learnIndex: index, learnFlipped: false, lastLearnId: null });
    });
    rowsBox.append(row);
  });
  if (!rows.length) rowsBox.append(el(`<p style="text-align:center;color:var(--muted)">לא נמצאו מילים</p>`));
  const search = $("#wordSearch", node);
  search.addEventListener("input", () => {
    state.listQuery = search.value;
    const y = search.selectionStart;
    render();
    const again = $("#wordSearch");
    if (again) { again.focus(); again.setSelectionRange(y, y); }
  });
  return node;
}

function viewModal() {
  const m = state.modal;
  if (!m) return null;
  return el(`
    <div class="overlay" onclick="if(event.target===this) Actions.closeModal()">
      <div class="modal" role="dialog" aria-modal="true">
        <div class="big">${m.icon || "💎"}</div>
        <h2>${m.title}</h2>
        <p>${m.text}</p>
        <div class="modal-actions">
          ${m.cancel ? `<button class="btn white" type="button" onclick="Actions.closeModal()">${m.cancel}</button>` : ""}
          <button class="btn ${m.danger ? "coral" : ""}" type="button" onclick="Actions.modalOk()">${m.ok || "סגור"}</button>
        </div>
      </div>
    </div>`);
}

/* ---------- helpers ---------- */
function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
function escapeAttr(s) { return escapeHtml(s).replace(/'/g, "&#39;"); }

function normalizeAnswer(s) {
  return String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function pickAnswer(id) {
  const pack = currentPack();
  if (!pack || pack.finished) return;
  const q = pack.questions[pack.index];
  if (q.done) return;
  q.picked = id;
  q.done = true;
  q.ok = id === q.word.id;
  const res = Store.record(q.word.id, q.ok);
  if (q.ok) {
    pack.correct += 1;
    AudioPlayer.playBoth(q.word.id);
    if (res.mastered || res.sessionStreak > 0 && res.sessionStreak % 5 === 0) confetti();
  }
  savePackIfTest();
  render();
}

function submitSpell() {
  const pack = currentPack();
  if (!pack) return;
  const q = pack.questions[pack.index];
  if (q.done) return;
  const box = $("#spellBox");
  const value = box ? box.value : q.input;
  q.input = value || "";
  const got = normalizeAnswer(value);
  const want = normalizeAnswer(q.word.en);
  if (got === want) {
    q.done = true;
    q.picked = true;
    q.ok = true;
    pack.correct += 1;
    const res = Store.record(q.word.id, true);
    AudioPlayer.playBoth(q.word.id);
    if (res.mastered || res.sessionStreak % 5 === 0) confetti();
    savePackIfTest();
  } else {
    q.hint += 1;
    if (q.hint === 1) {
      q.hintText = `רמז: מתחיל ב־“${q.word.en[0]}”`;
    } else if (q.hint === 2) {
      const letters = q.word.en.split("");
      q.hintText = "רמז: " + letters.map((ch, i) => (ch === " " || i % 2 === 0 ? ch : "_")).join("");
    } else {
      q.done = true;
      q.picked = false;
      q.ok = false;
      q.hintText = `התשובה: ${q.word.en}`;
      Store.record(q.word.id, false);
    }
    savePackIfTest();
  }
  render();
}

function nextQ() {
  const pack = currentPack();
  if (!pack) return;
  if (pack.index + 1 >= pack.questions.length) {
    pack.finished = true;
  } else {
    pack.index += 1;
  }
  savePackIfTest();
  render();
}

function currentPack() {
  if (state.view === "quiz") return state.quiz;
  if (state.view === "listen") return state.listen;
  if (state.view === "spell") return state.spell;
  if (state.view === "test") return state.test;
  return null;
}

function replay() {
  if (state.view === "quiz") Actions.startQuiz();
  else if (state.view === "listen") Actions.startListen();
  else if (state.view === "spell") Actions.startSpell();
  else if (state.view === "test") Actions.startTest(true);
  else Actions.go("home");
}

function startMemory() {
  const picks = shuffle(WORDS).slice(0, 6);
  const cards = shuffle(picks.flatMap((w) => [
    { id: w.id + "-en", word: w, lang: "en" },
    { id: w.id + "-he", word: w, lang: "he" }
  ]));
  state.memory = {
    cards,
    open: [],
    matched: new Set(),
    lock: false,
    moves: 0,
    pairs: picks.length,
    finished: false
  };
  picks.forEach((w) => Store.seen(w.id));
  go("memory");
}

function flipMem(idx) {
  const m = state.memory;
  if (!m || m.lock || m.finished) return;
  if (m.matched.has(idx) || m.open.includes(idx)) return;
  m.open.push(idx);
  if (m.open.length === 1) {
    render();
    return;
  }
  if (m.open.length === 2) {
    m.moves += 1;
    const [a, b] = m.open;
    const ca = m.cards[a], cb = m.cards[b];
    const match = ca.word.id === cb.word.id && ca.lang !== cb.lang;
    if (match) {
      m.matched.add(a);
      m.matched.add(b);
      m.open = [];
      Store.record(ca.word.id, true);
      AudioPlayer.playBoth(ca.word.id);
      if (m.matched.size === m.cards.length) m.finished = true;
      render();
    } else {
      m.lock = true;
      render();
      setTimeout(() => {
        if (state.view !== "memory" || state.memory !== m) return;
        m.open = [];
        m.lock = false;
        render();
      }, 850);
    }
  }
}

/* ---------- actions ---------- */
const Actions = {
  go,
  back(view) { go(view); },
  play(id, lang) { AudioPlayer.play(id, lang); },
  playBoth(id) { AudioPlayer.playBoth(id); },
  playSentence(id) { AudioPlayer.playSentence(id); },
  flip() {
    state.learnFlipped = !state.learnFlipped;
    render();
  },
  learnStep(dir) {
    const list = wordList();
    state.learnIndex = (state.learnIndex + dir + list.length) % list.length;
    state.learnFlipped = false;
    state.lastLearnId = null;
    render();
  },
  setFilter(f) {
    state.learnFilter = f;
    state.learnIndex = 0;
    state.learnFlipped = false;
    state.lastLearnId = null;
    render();
  },
  startQuiz() {
    state.quiz = startChoiceRound("en-he", 10, false);
    // alternate directions
    state.quiz.questions.forEach((q, i) => { q.type = i % 2 === 0 ? "en-he" : "he-en"; });
    go("quiz");
  },
  startListen() {
    state.listen = startChoiceRound("listen", 8, false);
    go("listen");
  },
  startSpell() {
    state.spell = startChoiceRound("spell", 8, false);
    go("spell");
  },
  startTest(forceNew) {
    if (!forceNew) {
      const saved = savedTestPack();
      if (saved) {
        state.test = saved;
        go("test");
        return;
      }
    }
    Store.clearTest();
    state.test = startFullTest(WORDS, { retry: false });
    Store.saveTest(serializeTest(state.test));
    go("test");
  },
  retryWrong() {
    const pack = state.test;
    if (!pack) return;
    const missed = pack.questions.filter((q) => !q.ok).map((q) => q.word);
    if (!missed.length) return;
    Store.clearTest();
    state.test = startFullTest(missed, { retry: true });
    Store.saveTest(serializeTest(state.test));
    go("test");
  },
  confirmNewTest() {
    state.modal = {
      icon: "🎯",
      title: "להתחיל מבחן מחדש?",
      text: "ההתקדמות במבחן הנוכחי תימחק, ותתחילו שוב את כל 44 המילים.",
      cancel: "ביטול",
      ok: "מבחן חדש",
      danger: true,
      fn: () => { Store.clearTest(); Actions.startTest(true); }
    };
    render();
  },
  startReview() {
    go("learn", { learnFilter: "weak", learnIndex: 0, learnFlipped: false, lastLearnId: null });
  },
  startMemory,
  flipMem,
  pick: pickAnswer,
  submitSpell,
  nextQ,
  replay,
  confirmReset() {
    state.modal = {
      icon: "♻️",
      title: "לאפס את ההתקדמות?",
      text: "כל הכוכבים, הרמות והרצף יימחקו. המילים עצמן יישארו.",
      cancel: "ביטול",
      ok: "איפוס",
      danger: true,
      fn: () => { Store.reset(); state.modal = null; go("home"); }
    };
    render();
  },
  closeModal() { state.modal = null; render(); },
  modalOk() {
    const fn = state.modal && state.modal.fn;
    state.modal = null;
    if (fn) fn();
    else render();
  }
};

window.Actions = Actions;

function render() {
  const app = document.getElementById("app");
  let node;
  switch (state.view) {
    case "learn": node = viewLearn(); break;
    case "quiz": node = viewChoice(state.quiz, "חידון"); break;
    case "listen": node = viewChoice(state.listen, "האזנה"); break;
    case "spell": node = viewChoice(state.spell, "איות"); break;
    case "test": node = viewChoice(state.test, "מבחן"); break;
    case "memory": node = viewMemory(); break;
    case "list": node = viewList(); break;
    case "blog": node = Blog.view(); break;
    default: node = viewHome();
  }
  const viewKey = state.view + (state.view === "blog" && window.Blog && Blog.state ? ":" + (Blog.state.screen || "hub") : "") + (state.view === "learn" ? "" : "");
  if (viewKey !== render.lastKey) {
    node.classList.add("view-enter");
    render.lastKey = viewKey;
  }
  app.replaceChildren(node);
  const modal = viewModal();
  if (modal) app.append(modal);
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) AudioPlayer.stop();
});

document.addEventListener("keydown", (e) => {
  if (state.view === "learn") {
    if (e.key === "ArrowLeft") { e.preventDefault(); Actions.learnStep(1); }
    if (e.key === "ArrowRight") { e.preventDefault(); Actions.learnStep(-1); }
    if (e.key === " " && document.activeElement.tagName !== "INPUT") {
      e.preventDefault();
      Actions.flip();
    }
  }
});

render();
