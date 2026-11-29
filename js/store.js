const Store = (() => {
  const KEY = "avner-vocab-v1";
  const TEST_KEY = "avner-vocab-test-v1";

  const empty = () => ({
    words: {},
    stats: {
      points: 0,
      stars: 0,
      streak: 0,
      lastDate: "",
      todayCount: 0,
      totalCorrect: 0,
      totalAnswered: 0,
      bestStreak: 0,
      sessionStreak: 0
    }
  });

  let data = empty();

  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function yesterdayStr() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        data = empty();
        data.words = parsed.words || {};
        Object.assign(data.stats, parsed.stats || {});
      }
    } catch (e) {
      data = empty();
    }
    rollDay();
    return data;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function rollDay() {
    const t = todayStr();
    const s = data.stats;
    if (s.lastDate === t) return;
    if (s.lastDate === yesterdayStr()) {
      // streak is kept if they already practiced yesterday; it increments on first practice today
    } else if (s.lastDate) {
      s.streak = 0;
    }
    s.todayCount = 0;
    s.sessionStreak = 0;
    // do not overwrite lastDate until they practice
  }

  function touchToday() {
    const t = todayStr();
    const s = data.stats;
    if (s.lastDate !== t) {
      if (s.lastDate === yesterdayStr() || s.streak === 0) {
        s.streak = (s.lastDate === yesterdayStr() ? s.streak : 0) + 1;
      } else {
        s.streak = 1;
      }
      s.todayCount = 0;
      s.lastDate = t;
    }
  }

  function wordState(id) {
    if (!data.words[id]) {
      data.words[id] = {
        level: 0,
        correct: 0,
        wrong: 0,
        streak: 0,
        lastSeen: 0,
        lastResult: null
      };
    }
    return data.words[id];
  }

  function record(id, correct) {
    touchToday();
    const w = wordState(id);
    const s = data.stats;
    w.lastSeen = Date.now();
    w.lastResult = correct ? "ok" : "no";
    s.todayCount += 1;
    s.totalAnswered += 1;
    if (correct) {
      w.correct += 1;
      w.streak += 1;
      w.level = Math.min(5, w.level + 1);
      s.totalCorrect += 1;
      s.sessionStreak += 1;
      s.bestStreak = Math.max(s.bestStreak, s.sessionStreak);
      const gain = 10 + w.streak * 2;
      s.points += gain;
      s.stars = Math.floor(s.points / 50);
      save();
      return { gain, level: w.level, mastered: w.level >= 4, sessionStreak: s.sessionStreak };
    } else {
      w.wrong += 1;
      w.streak = 0;
      w.level = Math.max(0, w.level - 1);
      s.sessionStreak = 0;
      save();
      return { gain: 0, level: w.level, mastered: false, sessionStreak: 0 };
    }
  }

  function seen(id) {
    const w = wordState(id);
    w.lastSeen = Date.now();
    if (w.level === 0) w.level = 1;
    save();
  }

  function mastery(id) {
    return wordState(id).level;
  }

  function isMastered(id) {
    return wordState(id).level >= 4;
  }

  function masteredCount() {
    return WORDS.filter((w) => isMastered(w.id)).length;
  }

  function weakWords() {
    return WORDS.filter((w) => {
      const st = wordState(w.id);
      return st.level < 3 || st.lastResult === "no";
    });
  }

  function reset() {
    data = empty();
    save();
    clearTest();
  }

  function saveTest(obj) {
    try {
      if (obj == null) localStorage.removeItem(TEST_KEY);
      else localStorage.setItem(TEST_KEY, JSON.stringify(obj));
    } catch (e) {}
  }

  function loadTest() {
    try {
      const raw = localStorage.getItem(TEST_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function clearTest() {
    try { localStorage.removeItem(TEST_KEY); } catch (e) {}
  }

  load();

  return {
    load,
    save,
    data: () => data,
    stats: () => data.stats,
    wordState,
    record,
    seen,
    mastery,
    isMastered,
    masteredCount,
    weakWords,
    reset,
    todayStr,
    saveTest,
    loadTest,
    clearTest
  };
})();
