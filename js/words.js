/* אוצר המילים של אבנר — Think About It, פרק 1 */
const WORDS = [
  { id: "boat", en: "boat", he: "סירה", heSpeak: "סירה", emoji: "⛵",
    exampleEn: "The boat is on the sea.", exampleHe: "הסירה נמצאת בים." },
  { id: "island", en: "island", he: "אי", heSpeak: "אי", emoji: "🏝️",
    exampleEn: "They live on a small island.", exampleHe: "הם גרים באי קטן." },
  { id: "sea", en: "sea", he: "ים", heSpeak: "ים", emoji: "🌊",
    exampleEn: "We swim in the sea.", exampleHe: "אנחנו שוחים בים." },
  { id: "minutes", en: "minutes", he: "דקות", heSpeak: "דקות", emoji: "⏱️",
    exampleEn: "Wait five minutes, please.", exampleHe: "חכה חמש דקות, בבקשה." },
  { id: "more", en: "more", he: "עוד / יותר", heSpeak: "עוד", emoji: "➕",
    exampleEn: "I want more ice cream.", exampleHe: "אני רוצה עוד גלידה.",
    tip: "more = עוד או יותר. a lot of = הרבה." },
  { id: "bring-food", en: "bring food", he: "להביא אוכל", heSpeak: "להביא אוכל", emoji: "🧺",
    exampleEn: "Please bring food to the party.", exampleHe: "בבקשה להביא אוכל למסיבה." },
  { id: "lunch", en: "lunch", he: "ארוחת צהריים", heSpeak: "ארוחת צהריים", emoji: "🍽️",
    exampleEn: "We eat lunch at noon.", exampleHe: "אנחנו אוכלים ארוחת צהריים בצהריים." },
  { id: "people", en: "people", he: "אנשים", heSpeak: "אנשים", emoji: "👥",
    exampleEn: "Many people are at the beach.", exampleHe: "הרבה אנשים נמצאים בחוף." },
  { id: "because", en: "because", he: "כי / בגלל", heSpeak: "כי", emoji: "💭",
    exampleEn: "I am happy because it is sunny.", exampleHe: "אני שמח כי השמש זורחת." },
  { id: "a-lot-of", en: "a lot of", he: "הרבה", heSpeak: "הרבה", emoji: "📦",
    exampleEn: "There are a lot of fish in the sea.", exampleHe: "יש הרבה דגים בים.",
    tip: "a lot of = הרבה. more = עוד / יותר." },
  { id: "team", en: "team", he: "צוות", heSpeak: "צוות", emoji: "🤝",
    exampleEn: "Our team won the game.", exampleHe: "הצוות שלנו ניצח במשחק." },
  { id: "famous", en: "famous", he: "מפורסם", heSpeak: "מפורסם", emoji: "🌟",
    exampleEn: "The island is famous for its beaches.", exampleHe: "האי מפורסם בזכות החופים שלו." },
  { id: "tasty", en: "tasty", he: "טעים", heSpeak: "טעים", emoji: "😋",
    exampleEn: "The lunch is very tasty.", exampleHe: "ארוחת הצהריים מאוד טעימה." },
  { id: "comfortable", en: "comfortable", he: "נוח", heSpeak: "נוח", emoji: "🛋️",
    exampleEn: "This chair is comfortable.", exampleHe: "הכיסא הזה נוח." },
  { id: "give-a-kiss", en: "give a kiss", he: "לתת נשיקה", heSpeak: "לתת נשיקה", emoji: "😘",
    exampleEn: "I give a kiss to my mom.", exampleHe: "אני נותן נשיקה לאמא.",
    tip: "give a kiss = לתת נשיקה. kiss = נשיקה." },
  { id: "usually", en: "usually", he: "בדרך כלל", heSpeak: "בדרך כלל", emoji: "🔁",
    exampleEn: "I usually get up at seven.", exampleHe: "בדרך כלל אני קם בשבע." },
  { id: "late", en: "late", he: "מאוחר", heSpeak: "מאוחר", emoji: "⏰",
    exampleEn: "Don't be late for school.", exampleHe: "אל תאחר לבית הספר." },
  { id: "make-a-mistake", en: "make a mistake", he: "לעשות טעות", heSpeak: "לעשות טעות", emoji: "🙈",
    exampleEn: "It's OK to make a mistake.", exampleHe: "זה בסדר לעשות טעות." },
  { id: "come-home", en: "come home", he: "לבוא הביתה", heSpeak: "לבוא הביתה", emoji: "🏠",
    exampleEn: "I come home after school.", exampleHe: "אני בא הביתה אחרי בית הספר." },
  { id: "believe", en: "believe", he: "להאמין", heSpeak: "להאמין", emoji: "💫",
    exampleEn: "I believe you.", exampleHe: "אני מאמין לך." },
  { id: "kiss", en: "kiss", he: "נשיקה", heSpeak: "נשיקה", emoji: "💋",
    exampleEn: "She gives him a kiss.", exampleHe: "היא נותנת לו נשיקה.",
    tip: "kiss = נשיקה. give a kiss = לתת נשיקה." },
  { id: "pocket", en: "pocket", he: "כיס", heSpeak: "כיס", emoji: "👖",
    exampleEn: "The key is in my pocket.", exampleHe: "המפתח נמצא בכיס שלי." },
  { id: "competition", en: "competition", he: "תחרות", heSpeak: "תחרות", emoji: "🏆",
    exampleEn: "There is a swimming competition.", exampleHe: "יש תחרות שחייה." },
  { id: "need", en: "need", he: "צריך / צורך", heSpeak: "צריך", emoji: "✋",
    exampleEn: "I need a pencil.", exampleHe: "אני צריך עיפרון." },
  { id: "get-off", en: "get off", he: "לרדת (מאוטובוס)", heSpeak: "לרדת מהאוטובוס", emoji: "🚌⬇️",
    exampleEn: "Get off the bus at the next stop.", exampleHe: "תרד מהאוטובוס בתחנה הבאה.",
    tip: "get off = לרדת. get on = לעלות." },
  { id: "the-cold", en: "the cold", he: "הקור", heSpeak: "הקור", emoji: "🥶",
    exampleEn: "I don't like the cold.", exampleHe: "אני לא אוהב את הקור." },
  { id: "massage", en: "massage", he: "עיסוי", heSpeak: "עיסוי", emoji: "💆",
    exampleEn: "A massage can help your back.", exampleHe: "עיסוי יכול לעזור לגב." },
  { id: "invite", en: "invite", he: "להזמין", heSpeak: "להזמין", emoji: "📨",
    exampleEn: "I want to invite my friends.", exampleHe: "אני רוצה להזמין את החברים שלי.",
    tip: "invite = להזמין אנשים. לא להתבלבל עם order — להזמין אוכל." },
  { id: "miss", en: "miss", he: "להתגעגע / לפספס", heSpeak: "להתגעגע", emoji: "💛",
    exampleEn: "I miss my family.", exampleHe: "אני מתגעגע למשפחה שלי.",
    tip: "אפשר להתגעגע למישהו, ואפשר גם לפספס אוטובוס: Don't miss the bus." },
  { id: "plane", en: "plane", he: "מטוס", heSpeak: "מטוס", emoji: "✈️",
    exampleEn: "The plane is in the sky.", exampleHe: "המטוס נמצא בשמיים." },
  { id: "collect", en: "collect", he: "לאסוף", heSpeak: "לאסוף", emoji: "🐚",
    exampleEn: "We collect shells on the beach.", exampleHe: "אנחנו אוספים צדפים בחוף." },
  { id: "arrive", en: "arrive", he: "להגיע", heSpeak: "להגיע", emoji: "📍",
    exampleEn: "We arrive at noon.", exampleHe: "אנחנו מגיעים בצהריים." },
  { id: "take-the-bus", en: "take the bus", he: "לנסוע באוטובוס", heSpeak: "לנסוע באוטובוס", emoji: "🚌",
    exampleEn: "I take the bus to school.", exampleHe: "אני נוסע באוטובוס לבית הספר." },
  { id: "take-a-picture", en: "take a picture", he: "לצלם", heSpeak: "לצלם", emoji: "📸",
    exampleEn: "Let's take a picture of the sea.", exampleHe: "בואו נצלם את הים." },
  { id: "always", en: "always", he: "תמיד", heSpeak: "תמיד", emoji: "♾️",
    exampleEn: "She always smiles.", exampleHe: "היא תמיד מחייכת." },
  { id: "restaurant", en: "restaurant", he: "מסעדה", heSpeak: "מסעדה", emoji: "🍴",
    exampleEn: "We eat at a restaurant.", exampleHe: "אנחנו אוכלים במסעדה." },
  { id: "order", en: "order", he: "להזמין (אוכל) / סדר", heSpeak: "להזמין אוכל", emoji: "🧾",
    exampleEn: "I order pizza for lunch.", exampleHe: "אני מזמין פיצה לארוחת צהריים.",
    tip: "במסעדה order = להזמין אוכל. יש גם משמעות של סדר. לא להתבלבל עם invite." },
  { id: "keep", en: "keep", he: "לשמור / להמשיך", heSpeak: "לשמור", emoji: "🤲",
    exampleEn: "Keep the ticket in your pocket.", exampleHe: "תשמור את הכרטיס בכיס.",
    tip: "keep = לשמור משהו, או להמשיך: keep going = להמשיך ללכת." },
  { id: "get-the-flu", en: "get the flu", he: "לחלות בשפעת", heSpeak: "לחלות בשפעת", emoji: "🤒",
    exampleEn: "I don't want to get the flu.", exampleHe: "אני לא רוצה לחלות בשפעת." },
  { id: "cost", en: "cost", he: "לעלות (מחיר) / מחיר", heSpeak: "לעלות", emoji: "💰",
    exampleEn: "How much does it cost?", exampleHe: "כמה זה עולה?" },
  { id: "get-on", en: "get on", he: "לעלות (לאוטובוס)", heSpeak: "לעלות לאוטובוס", emoji: "🚌⬆️",
    exampleEn: "Get on the bus, please.", exampleHe: "תעלה לאוטובוס, בבקשה.",
    tip: "get on = לעלות. get off = לרדת." },
  { id: "mountain", en: "mountain", he: "הר", heSpeak: "הר", emoji: "⛰️",
    exampleEn: "The mountain is very high.", exampleHe: "ההר מאוד גבוה." },
  { id: "full", en: "full", he: "מלא", heSpeak: "מלא", emoji: "🌕",
    exampleEn: "The bus is full.", exampleHe: "האוטובוס מלא." },
  { id: "nurse", en: "nurse", he: "אחות", heSpeak: "אחות", emoji: "👩‍⚕️",
    exampleEn: "The nurse helps the children.", exampleHe: "האחות עוזרת לילדים." }
];

const WORD_BY_ID = Object.fromEntries(WORDS.map((w) => [w.id, w]));

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function otherWords(id, n) {
  return shuffle(WORDS.filter((w) => w.id !== id)).slice(0, n);
}

function emojiBg(index) {
  const colors = [
    "#FFE8A3", "#CDE7FF", "#FFD5C8", "#D4F5E0",
    "#E6D9FF", "#FFD0E0", "#D7F0C0", "#FFE0B0"
  ];
  return colors[index % colors.length];
}
