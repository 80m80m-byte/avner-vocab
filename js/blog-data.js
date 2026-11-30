/* Blog module content: Think About It, Unit 1 Part 4, p.41 — "Write a blog about yourself".
   Single source for the UI and for generate_blog_audio.py (ids = audio file names). */
const BLOG = (() => {
  const phrases = {};
  function P(id, en, he) {
    if (!phrases[id]) phrases[id] = { id, en: en || "", he: he || "" };
    return id;
  }

  const cities = [
    { id: "jerusalem", en: "Jerusalem", he: "ירושלים", emoji: "🏛️" },
    { id: "tel-aviv", en: "Tel Aviv", he: "תל אביב", emoji: "🌆" },
    { id: "haifa", en: "Haifa", he: "חיפה", emoji: "⚓" },
    { id: "beer-sheva", en: "Be'er Sheva", he: "באר שבע", emoji: "🏜️" },
    { id: "eilat", en: "Eilat", he: "אילת", emoji: "🐠" },
    { id: "beit-shemesh", en: "Beit Shemesh", he: "בית שמש", emoji: "☀️" },
    { id: "modiin", en: "Modi'in", he: "מודיעין", emoji: "🏘️" },
    { id: "ashdod", en: "Ashdod", he: "אשדוד", emoji: "🏖️" }
  ];
  const ages = [9, 10, 11, 12, 13];
  const months = [
    ["january", "January", "ינואר", "❄️"], ["february", "February", "פברואר", "🌧️"],
    ["march", "March", "מרץ", "🌱"], ["april", "April", "אפריל", "🌷"],
    ["may", "May", "מאי", "🌼"], ["june", "June", "יוני", "☀️"],
    ["july", "July", "יולי", "🏖️"], ["august", "August", "אוגוסט", "🍉"],
    ["september", "September", "ספטמבר", "🍎"], ["october", "October", "אוקטובר", "🍂"],
    ["november", "November", "נובמבר", "☔"], ["december", "December", "דצמבר", "🕎"]
  ].map(([id, en, he, emoji]) => ({ id, en, he, emoji }));
  const pets = [
    { id: "cat", en: "a cat", he: "חתול", emoji: "🐱" },
    { id: "dog", en: "a dog", he: "כלב", emoji: "🐶" },
    { id: "fish", en: "a fish", he: "דג", emoji: "🐟" },
    { id: "bird", en: "a bird", he: "ציפור", emoji: "🐦" },
    { id: "hamster", en: "a hamster", he: "אוגר", emoji: "🐹" },
    { id: "rabbit", en: "a rabbit", he: "ארנב", emoji: "🐰" },
    { id: "none", en: "no pets", he: "אין לי חיית מחמד", emoji: "🚫" }
  ];
  const hobbies = [
    { id: "football", en: "play football", he: "משחק כדורגל", emoji: "⚽" },
    { id: "swimming", en: "go swimming", he: "הולך לשחות", emoji: "🏊" },
    { id: "guitar", en: "play the guitar", he: "מנגן בגיטרה", emoji: "🎸" },
    { id: "drawing", en: "draw pictures", he: "מצייר ציורים", emoji: "🎨" },
    { id: "games", en: "play computer games", he: "משחק במשחקי מחשב", emoji: "🎮" },
    { id: "reading", en: "read books", he: "קורא ספרים", emoji: "📚" },
    { id: "basketball", en: "play basketball", he: "משחק כדורסל", emoji: "🏀" },
    { id: "bike", en: "ride my bike", he: "רוכב על האופניים", emoji: "🚲" }
  ];
  const BRO_EN = ["", "a brother", "two brothers", "three brothers"];
  const BRO_HE = ["", "אח אחד", "שני אחים", "שלושה אחים"];
  const SIS_EN = ["", "a sister", "two sisters", "three sisters"];
  const SIS_HE = ["", "אחות אחת", "שתי אחיות", "שלוש אחיות"];
  const AGE_HE = { 9: "9", 10: "10", 11: "11", 12: "12", 13: "13" };

  /* ---- value chunks (what the stems are completed with) ---- */
  function sibKey(b, s) { return `${b}-${s}`; }
  function sibEn(b, s) {
    if (!b && !s) return "no brothers or sisters";
    if (b && s) return `${BRO_EN[b]} and ${SIS_EN[s]}`;
    return b ? BRO_EN[b] : SIS_EN[s];
  }
  function sibHe(b, s) {
    if (!b && !s) return "אין לי אחים ואחיות";
    if (b && s) return `${BRO_HE[b]} ו${SIS_HE[s]}`;
    return b ? BRO_HE[b] : SIS_HE[s];
  }
  function hobbyKey(ids) { return ids.slice().sort().join("+"); }
  function hobbyEn(ids) { return ids.map((id) => hobbies.find((h) => h.id === id).en).join(" and "); }
  function hobbyHe(ids) {
    const parts = ids.map((id) => hobbies.find((h) => h.id === id).he);
    return parts.length === 2 ? `${parts[0]} ו${parts[1]}` : parts[0];
  }

  // The eight STEP 2 stems, in book order.
  const fields = [
    { key: "name", label: "Name", labelHe: "שם", stem: "My name is", stemHe: "קוראים לי", emoji: "🙋‍♂️",
      q: "What's your name?", qHe: "איך קוראים לך?" },
    { key: "city", label: "City / Town", labelHe: "עיר", stem: "I live in", stemHe: "אני גר ב…", emoji: "🏙️",
      q: "Where do you live?", qHe: "איפה אתה גר?" },
    { key: "age", label: "Age", labelHe: "גיל", stem: "I'm", stemHe: "אני בן…", emoji: "🎂",
      q: "How old are you?", qHe: "בן כמה אתה?" },
    { key: "school", label: "School", labelHe: "בית ספר", stem: "I go to", stemHe: "אני לומד ב…", emoji: "🏫",
      q: "What school do you go to?", qHe: "באיזה בית ספר אתה לומד? (אפשר לדלג)" },
    { key: "birthday", label: "Birthday", labelHe: "יום הולדת", stem: "My birthday is", stemHe: "יום ההולדת שלי…", emoji: "🎉",
      q: "When is your birthday?", qHe: "באיזה חודש יום ההולדת שלך?" },
    { key: "siblings", label: "Brothers / Sisters", labelHe: "אחים ואחיות", stem: "I have", stemHe: "יש לי…", emoji: "👨‍👩‍👧‍👦",
      q: "Do you have brothers or sisters?", qHe: "כמה אחים ואחיות יש לך?" },
    { key: "pets", label: "Pets", labelHe: "חיות מחמד", stem: "I also have", stemHe: "יש לי גם…", emoji: "🐾",
      q: "Do you have a pet?", qHe: "יש לך חיית מחמד?" },
    { key: "hobbies", label: "Hobbies", labelHe: "תחביבים", stem: "After school, I", stemHe: "אחרי בית הספר, אני…", emoji: "⚽",
      q: "What do you do after school?", qHe: "מה אתה עושה אחרי בית הספר? (אפשר לבחור עד 2)" }
  ];
  fields.forEach((f) => {
    P(`label-${f.key}`, f.label, f.labelHe);
    P(`stem-${f.key}`, f.stem, f.stemHe);
    P(`q-${f.key}`, f.q, f.qHe);
  });
  // sentence 7 when he has no siblings uses "I have", not "I also have"
  P("stem-pets-first", "I have", "יש לי");

  /* ---- all chunks + whole sentences (pre-generated for every choice) ---- */
  P("v-name-avner", "Avner", "אבנר");
  P("s-name-avner", "My name is Avner.", "קוראים לי אבנר.");
  cities.forEach((c) => {
    P(`v-city-${c.id}`, c.en, c.he);
    P(`s-city-${c.id}`, `I live in ${c.en}.`, `אני גר ב${c.he}.`);
  });
  ages.forEach((n) => {
    P(`v-age-${n}`, `${n} years old`, `בן ${AGE_HE[n]}`);
    P(`s-age-${n}`, `I'm ${n} years old.`, `אני בן ${AGE_HE[n]}.`);
  });
  P("v-school-generic", "school", "בית ספר");
  P("s-school-generic", "I go to school.", "אני הולך לבית הספר.");
  P("w-school-cap", "School", "בית ספר");
  months.forEach((m) => {
    P(`v-bday-${m.id}`, `in ${m.en}`, `ב${m.he}`);
    P(`s-bday-${m.id}`, `My birthday is in ${m.en}.`, `יום ההולדת שלי ב${m.he}.`);
  });
  for (let b = 0; b <= 3; b++) {
    for (let s = 0; s <= 3; s++) {
      const k = sibKey(b, s);
      P(`v-sib-${k}`, sibEn(b, s), sibHe(b, s));
      P(`s-sib-${k}`, `I have ${sibEn(b, s)}.`, b || s ? `יש לי ${sibHe(b, s)}.` : "אין לי אחים ואחיות.");
    }
  }
  pets.forEach((p) => {
    P(`v-pet-${p.id}`, p.en, p.he);
    if (p.id === "none") {
      P("s-pet-none", "I have no pets.", "אין לי חיות מחמד.");
      P("s-pet-also-none", "I have no pets.", "אין לי חיות מחמד.");
    } else {
      P(`s-pet-${p.id}`, `I have ${p.en}.`, `יש לי ${p.he}.`);
      P(`s-pet-also-${p.id}`, `I also have ${p.en}.`, `יש לי גם ${p.he}.`);
    }
  });
  const hobbySets = [];
  hobbies.forEach((a, i) => {
    hobbySets.push([a.id]);
    hobbies.slice(i + 1).forEach((b) => hobbySets.push([a.id, b.id]));
  });
  hobbySets.forEach((ids) => {
    const k = hobbyKey(ids);
    P(`v-hob-${k}`, hobbyEn(ids), hobbyHe(ids));
    P(`s-hob-${k}`, `After school, I ${hobbyEn(ids)}.`, `אחרי בית הספר, אני ${hobbyHe(ids)}.`);
  });

  /* ---- MODEL text (reconstructed from the visible fragments of the book's model blog) ---- */
  const model = {
    title: "My Blog — Noa",
    titleHe: "הבלוג של נועה (טקסט לדוגמה)",
    note: "טקסט לדוגמה ששוחזר לפי הקטעים שרואים בספר (עמ׳ 40–41), באותה רמה.",
    sentences: [
      { id: "m-1", en: "Hi! My name is Noa.", he: "היי! קוראים לי נועה.", emoji: "👋" },
      { id: "m-2", en: "I'm 11 years old.", he: "אני בת 11.", emoji: "🎂" },
      { id: "m-3", en: "My birthday is on August 5th.", he: "יום ההולדת שלי ב־5 באוגוסט.", emoji: "🍉" },
      { id: "m-4", en: "I live in Haifa.", he: "אני גרה בחיפה.", emoji: "⚓" },
      { id: "m-5", en: "I go to Carmel School.", he: "אני לומדת בבית הספר כרמל.", emoji: "🏫" },
      { id: "m-6", en: "I have a cat.", he: "יש לי חתול.", emoji: "🐱" },
      { id: "m-7", en: "After school, I go to a music class.", he: "אחרי בית הספר, אני הולכת לחוג מוזיקה.", emoji: "🎵" },
      { id: "m-8", en: "I have guitar lessons on Monday.", he: "יש לי שיעורי גיטרה ביום שני.", emoji: "🎸" },
      { id: "m-9", en: "I swim three times a week.", he: "אני שוחה שלוש פעמים בשבוע.", emoji: "🏊‍♀️" },
      { id: "m-10", en: "I have swimming competitions once a month.", he: "יש לי תחרויות שחייה פעם בחודש.", emoji: "🏅" }
    ]
  };
  model.sentences.forEach((s) => P(s.id, s.en, s.he));

  /* ---- A1 comprehension on the MODEL (pictures, no typing) ---- */
  const O = (id, en, he, emoji) => ({ id, en, he, emoji });
  const modelQuiz = [
    { id: "mq1", kind: "wh", en: "What is the girl's name?", he: "איך קוראים לילדה?",
      options: [O("noa", "Noa", "נועה", "👧"), O("dana", "Dana", "דנה", "👩"), O("maya", "Maya", "מאיה", "👱‍♀️")], answer: "noa", ref: "m-1" },
    { id: "mq2", kind: "wh", en: "How old is Noa?", he: "בת כמה נועה?",
      options: [O("10", "10", "10", "🔟"), O("11", "11", "11", "🎂"), O("12", "12", "12", "🧁")], answer: "11", ref: "m-2" },
    { id: "mq3", kind: "wh", en: "Where does Noa live?", he: "איפה נועה גרה?",
      options: [O("haifa", "in Haifa", "בחיפה", "⚓"), O("eilat", "in Eilat", "באילת", "🐠"), O("jerusalem", "in Jerusalem", "בירושלים", "🏛️")], answer: "haifa", ref: "m-4" },
    { id: "mq4", kind: "yn", en: "Does Noa have a cat?", he: "יש לנועה חתול?",
      options: [O("yes", "Yes", "כן", "👍"), O("no", "No", "לא", "👎")], answer: "yes", ref: "m-6" },
    { id: "mq5", kind: "tf", en: "True or false? Noa has a dog.", he: "נכון או לא נכון? יש לנועה כלב.",
      options: [O("true", "True", "נכון", "✅"), O("false", "False", "לא נכון", "❌")], answer: "false", ref: "m-6" },
    { id: "mq6", kind: "wh", en: "What does Noa play?", he: "על מה נועה מנגנת?",
      options: [O("guitar", "the guitar", "גיטרה", "🎸"), O("piano", "the piano", "פסנתר", "🎹"), O("drums", "the drums", "תופים", "🥁")], answer: "guitar", ref: "m-8" },
    { id: "mq7", kind: "wh", en: "How many times a week does Noa swim?", he: "כמה פעמים בשבוע נועה שוחה?",
      options: [O("one", "once", "פעם אחת", "1️⃣"), O("two", "two times", "פעמיים", "2️⃣"), O("three", "three times", "שלוש פעמים", "3️⃣")], answer: "three", ref: "m-9" },
    { id: "mq8", kind: "tf", en: "True or false? Noa's birthday is in August.", he: "נכון או לא נכון? יום ההולדת של נועה באוגוסט.",
      options: [O("true", "True", "נכון", "✅"), O("false", "False", "לא נכון", "❌")], answer: "true", ref: "m-3" },
    { id: "mq9", kind: "pic", en: "Match the sentence to the picture: After school, I go to a music class.", he: "התאימו את המשפט לתמונה: אחרי בית הספר, אני הולכת לחוג מוזיקה.",
      options: [O("music", "music class", "חוג מוזיקה", "🎵"), O("football", "football", "כדורגל", "⚽"), O("art", "art class", "חוג ציור", "🎨")], answer: "music", ref: "m-7" },
    { id: "mq10", kind: "yn", en: "Does Noa have swimming competitions every day?", he: "יש לנועה תחרויות שחייה כל יום?",
      options: [O("yes", "Yes", "כן", "👍"), O("no", "No", "לא", "👎")], answer: "no", ref: "m-10" }
  ];
  modelQuiz.forEach((q) => {
    P(`${q.id}-q`, q.en, q.he);
    q.options.forEach((o) => P(`${q.id}-o-${o.id}`, o.en, o.he));
  });

  /* ---- A1 questions about Avner's own blog (built from his choices) ---- */
  const myQuiz = [
    { id: "my1", field: "name", en: "What's your name?", he: "איך קוראים לך?" },
    { id: "my2", field: "city", en: "Where do you live?", he: "איפה אתה גר?" },
    { id: "my3", field: "age", en: "How old are you?", he: "בן כמה אתה?" },
    { id: "my4", field: "pets", en: "Do you have a pet?", he: "יש לך חיית מחמד?" },
    { id: "my5", field: "hobbies", en: "What do you do after school?", he: "מה אתה עושה אחרי בית הספר?" }
  ];
  myQuiz.forEach((q) => P(`${q.id}-q`, q.en, q.he));
  ["Dan", "Yoni", "Noa"].forEach((n) => P(`v-name-${n.toLowerCase()}`, n, { Dan: "דן", Yoni: "יוני", Noa: "נועה" }[n]));
  P("ans-yes", "Yes", "כן");
  P("ans-no", "No", "לא");

  /* ---- UI / instruction audio ---- */
  P("ui-pick-ending", "Listen and pick the right ending.", "תקשיבו, ובחרו את הסוף הנכון של המשפט.");
  P("ui-build", "Complete the sentence.", "תשלימו את המשפט. תלחצו על המילה שמתאימה לכרטיס שלכם.");
  P("ui-fix", "Fix the sentence.", "תתקנו את המשפט: אות גדולה בהתחלה, לאות I ולשמות, ונקודה בסוף.");
  P("ui-read-yourself", "Now you read it.", "עכשיו תורך! תקרא את המשפט בקול.");
  P("ui-listen-again", "Listen again.", "עכשיו נשמע שוב.");
  P("ui-great", "Great job!", "כל הכבוד!");
  P("ui-try-again", "Try again.", "כמעט! ננסה שוב.");
  P("ui-rules", "Capital letters: at the start of a sentence, for I, and for names. A period at the end.",
    "אות גדולה בתחילת משפט, באות I, ובשמות של אנשים ומקומות. ובסוף כל משפט — נקודה.");
  P("ui-my-blog", "My Blog", "הבלוג שלי");
  P("ui-fact-file", "My Fact File", "כרטיס הפרטים שלי");

  // every distinct English word gets its own tap-to-hear file
  function wordSlug(w) { return "w-" + String(w).toLowerCase().replace(/[^a-z0-9]/g, ""); }

  return {
    phrases, cities, ages, months, pets, hobbies, fields, model, modelQuiz, myQuiz,
    BRO_EN, SIS_EN, sibKey, sibEn, sibHe, hobbyKey, hobbyEn, hobbyHe, wordSlug
  };
})();

if (typeof module !== "undefined") module.exports = BLOG;
