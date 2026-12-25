"use strict";

/* ---------- Biểu tượng ---------- */

const iconPaths = {
  book: '<path d="M12 7C9 4 5 4 2 5v14c3-1 7-1 10 2 3-3 7-3 10-2V5c-3-1-7-1-10 2v14"/>',
  cards: '<rect x="6" y="5" width="14" height="15" rx="2"/><path d="M16 5V4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h1m4-7h6m-6 4h4"/>',
  chart: '<path d="M3 3v17h18M8 15v-4m5 4V7m5 8V4"/>',
  repeat: '<path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3"/>',
  sparkles: '<path d="M10 3l1.8 5.2L17 10l-5.2 1.8L10 17l-1.8-5.2L3 10l5.2-1.8L10 3Zm9 9 1 2.9 3 1.1-3 1-1 3-1-3-3-1 3-1.1 1-2.9ZM19 2v4m-2-2h4"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  queue: '<path d="M8 5h13M8 12h10m-10 7h6M3 5h.01M3 12h.01M3 19h.01m15-2 2 2 2-2m-2-3v5"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  bulb: '<path d="M9 18h6m-5 4h4M8 15c0-2-3-2.4-3-6a7 7 0 1 1 14 0c0 3.6-3 4-3 6"/>',
  inbox: '<path d="M5 4h14l3 10v5a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-5L5 4Zm-3 10h6l2 3h4l2-3h6"/>',
  volume: '<path d="M11 5 6 9H2v6h4l5 4V5Zm4.5 3.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 21h16"/>',
  upload: '<path d="M12 21V9m-5 5 5-5 5 5M4 3h16"/>',
  flip: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8m0-5v5h-5m5 4a9 9 0 0 1-15 6.7L3 16m0 5v-5h5"/>',
  question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6m0 3.5h.01"/>',
  keyboard: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M18 13h.01M10 13h4M7 16h10"/>'
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${iconPaths[name]}</svg>`;
}

/* ---------- Tiện ích ---------- */

const element = (id) => document.getElementById(id);
const text = (id, value) => { element(id).textContent = value; };
const format = new Intl.NumberFormat("vi-VN");
const number = (value) => format.format(value);
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]
));
const toInt = (value) => (Number.isFinite(value) ? Math.floor(value) : 0);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function shuffle(list) {
  for (let index = list.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [list[index], list[other]] = [list[other], list[index]];
  }
  return list;
}

function percentage(part, total) {
  return total ? Math.round(part / total * 100) : 0;
}

/** Số thứ tự của ngày theo giờ địa phương, dùng cho lịch ôn. */
function today() {
  const now = new Date();
  return Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
}

/* ---------- Dữ liệu ---------- */

const dataset = window.HSK_VOCABULARY;
const levels = Object.keys(dataset);
const indices = Object.fromEntries(levels.map((level) => [
  level, new Map(dataset[level].map((word) => [word.id, word]))
]));
const bookClassifiers = new Set(["本 běn", "卷 juàn", "册 cè"]);

/* ---------- Lặp lại ngắt quãng (Leitner) ----------
   Mỗi từ đã học nằm trong một hộp 0–5. Trả lời đúng: lên một hộp, lịch ôn
   giãn ra theo `intervals`. Trả lời sai: về hộp 0 và cần ôn lại ngay. */

const intervals = [0, 1, 3, 7, 14, 30];
const maxBox = intervals.length - 1;
const masteredBox = 4;

const modes = ["flash", "choice", "type"];
/** zh: chữ Hán → nghĩa · py: chữ Hán → pinyin · vi: nghĩa → chữ Hán */
const directions = ["zh", "py", "vi"];
const sizes = [10, 20, 30, 0]; // 0 = không giới hạn
const storageKey = "hanly-hsk3-v2";
const legacyStorageKey = "hanly-hsk3-v1";

function defaultState() {
  return {
    version: 2, level: levels[0], direction: "zh", mode: "flash", size: 20,
    autoplay: true, strictTones: false, levels: {}, session: null
  };
}

const sessionLimit = () => state.size || Infinity;

function sanitizeRecord(raw, day) {
  if (!raw || typeof raw !== "object") return null;
  const legacy = !("box" in raw);
  return {
    box: legacy ? (raw.lastCorrect ? 1 : 0) : clamp(toInt(raw.box), 0, maxBox),
    due: legacy || !Number.isFinite(raw.due) ? day : Math.floor(raw.due),
    correct: Math.max(0, toInt(raw.correct)),
    wrong: Math.max(0, toInt(raw.wrong)),
    lastCorrect: raw.lastCorrect === true
  };
}

function sanitizeSession(raw) {
  if (!raw || typeof raw !== "object" || !levels.includes(String(raw.level))) return null;
  const level = String(raw.level);
  const valid = (id) => Number.isInteger(id) && indices[level].has(id);
  const ids = Array.isArray(raw.ids) ? raw.ids.filter(valid) : [];
  if (!ids.length) return null;
  const first = {};
  for (const [id, result] of Object.entries(raw.first ?? {})) {
    if (valid(Number(id)) && typeof result === "boolean") first[id] = result;
  }
  return {
    level,
    kind: raw.kind === "mistakes" ? "mistakes" : "daily",
    ids,
    queue: Array.isArray(raw.queue) ? raw.queue.filter(valid) : [],
    first,
    introduced: Array.isArray(raw.introduced) ? raw.introduced.filter(valid) : []
  };
}

/** Kiểm tra và làm sạch dữ liệu đọc từ localStorage hoặc file sao lưu. */
function sanitizeState(raw) {
  if (!raw || typeof raw !== "object" || !raw.levels || typeof raw.levels !== "object") return null;
  const day = today();
  const clean = defaultState();
  if (levels.includes(String(raw.level))) clean.level = String(raw.level);
  if (directions.includes(raw.direction)) clean.direction = raw.direction;
  if (modes.includes(raw.mode)) clean.mode = raw.mode;
  else if (!("version" in raw)) clean.mode = "type"; // Bản cũ chỉ có kiểu gõ đáp án.
  if (sizes.includes(raw.size)) clean.size = raw.size;
  if (typeof raw.autoplay === "boolean") clean.autoplay = raw.autoplay;
  if (typeof raw.strictTones === "boolean") clean.strictTones = raw.strictTones;

  for (const level of levels) {
    const records = raw.levels[level]?.records;
    if (!records || typeof records !== "object") continue;
    const cleanRecords = {};
    for (const [id, record] of Object.entries(records)) {
      if (!indices[level].has(Number(id))) continue;
      const value = sanitizeRecord(record, day);
      if (value) cleanRecords[id] = value;
    }
    clean.levels[level] = { records: cleanRecords };
  }
  clean.session = "version" in raw ? sanitizeSession(raw.session) : null;
  return clean;
}

let storageAvailable = true;

function loadState() {
  for (const key of [storageKey, legacyStorageKey]) {
    try {
      const saved = sanitizeState(JSON.parse(localStorage.getItem(key)));
      if (saved) return saved;
    } catch (error) {
      if (!(error instanceof SyntaxError)) storageAvailable = false;
    }
  }
  return defaultState();
}

const state = loadState();

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
  element("save-state").classList.toggle("unavailable", !storageAvailable);
  element("save-state").querySelector("span").textContent = storageAvailable
    ? "Lưu trên trình duyệt" : "Không thể lưu tiến độ";
}

function records(level = state.level) {
  return (state.levels[level] ??= { records: {} }).records;
}

function wordStatus(record) {
  if (!record) return "new";
  return record.box >= masteredBox ? "mastered" : "learning";
}

function isDue(record, day = today()) {
  return Boolean(record) && record.due <= day;
}

function levelSummary(level = state.level) {
  const day = today();
  const all = records(level);
  const summary = { total: dataset[level].length, seen: 0, learning: 0, mastered: 0, due: 0, correct: 0, wrong: 0 };
  for (const record of Object.values(all)) {
    summary.seen++;
    summary.correct += record.correct;
    summary.wrong += record.wrong;
    summary[wordStatus(record)]++;
    if (isDue(record, day)) summary.due++;
  }
  summary.fresh = summary.total - summary.seen;
  return summary;
}

function accuracy(summary) {
  const attempts = summary.correct + summary.wrong;
  return attempts ? `${percentage(summary.correct, attempts)}%` : "—";
}

function dueIds(level = state.level) {
  const day = today();
  return Object.entries(records(level))
    .filter(([, record]) => isDue(record, day))
    .sort(([, a], [, b]) => a.due - b.due || a.box - b.box)
    .map(([id]) => Number(id));
}

function historicalMistakes(level = state.level) {
  return Object.entries(records(level))
    .filter(([, record]) => record.wrong > 0)
    .sort(([, a], [, b]) => b.wrong - a.wrong || Number(a.lastCorrect) - Number(b.lastCorrect))
    .map(([id, record]) => ({ ...record, word: indices[level].get(Number(id)) }));
}

/** Ghi kết quả lần trả lời đầu tiên của một từ trong buổi học. */
function grade(level, id, correct) {
  const day = today();
  const record = records(level)[id] ??= { box: 0, due: day, correct: 0, wrong: 0, lastCorrect: false };
  if (correct) {
    record.correct++;
    record.box = Math.min(maxBox, record.box + 1);
    record.due = day + intervals[record.box];
  } else {
    record.wrong++;
    record.box = 0;
    record.due = day;
  }
  record.lastCorrect = correct;
}

/* ---------- Kế hoạch buổi học ---------- */

function planDailySession() {
  const all = records();
  const limit = sessionLimit();
  const reviews = dueIds().slice(0, limit);
  const fresh = shuffle(dataset[state.level].filter((word) => !all[word.id]).map((word) => word.id))
    .slice(0, limit - reviews.length);
  let early = [];
  if (!reviews.length && !fresh.length) {
    // Không còn từ mới và chưa có từ đến hạn: cho ôn sớm những từ sắp đến hạn nhất.
    early = Object.entries(all)
      .sort(([, a], [, b]) => a.due - b.due || a.box - b.box)
      .slice(0, limit)
      .map(([id]) => Number(id));
  }
  return { reviews, fresh, early };
}

function startSession(ids, kind) {
  if (!ids.length) return;
  state.session = { level: state.level, kind, ids: [...ids], queue: shuffle([...ids]), first: {}, introduced: [] };
  resetCard();
  save();
  if (location.hash === `#${practicePage}`) render();
  else location.hash = practicePage;
  scrollTo({ top: 0 });
}

function startDailySession() {
  const { reviews, fresh, early } = planDailySession();
  startSession([...reviews, ...fresh, ...early], "daily");
}

/* ---------- Phát âm (Web Speech API) ---------- */

const speech = { supported: "speechSynthesis" in window, voice: null, loaded: false };

function pickVoice() {
  const voices = speechSynthesis.getVoices();
  if (!voices.length) return;
  speech.loaded = true;
  speech.voice = voices.find((voice) => /^zh[-_]CN/i.test(voice.lang))
    ?? voices.find((voice) => /^(zh|cmn)/i.test(voice.lang)) ?? null;
  renderVoiceNote();
}

if (speech.supported) {
  pickVoice();
  speechSynthesis.addEventListener?.("voiceschanged", pickVoice);
}

function speak(value) {
  if (!speech.supported || !value) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(value);
  utterance.lang = "zh-CN";
  if (speech.voice) utterance.voice = speech.voice;
  utterance.rate = 0.85;
  speechSynthesis.speak(utterance);
}

function audioButton(word, extraClass = "") {
  if (!speech.supported) return "";
  return `<button type="button" class="audio-button ${extraClass}" data-speak="${escapeHtml(word.hanzi)}" aria-label="Nghe phát âm ${escapeHtml(word.hanzi)}" title="Nghe phát âm">${icon("volume")}</button>`;
}

function renderVoiceNote() {
  const note = element("voice-note");
  if (!speech.supported) {
    note.textContent = "Trình duyệt này không hỗ trợ phát âm.";
    note.hidden = false;
  } else if (speech.loaded && !speech.voice) {
    note.textContent = "Chưa tìm thấy giọng đọc tiếng Trung trên thiết bị. Hãy cài giọng “Chinese (China)” trong cài đặt hệ thống để nghe phát âm chuẩn.";
    note.hidden = false;
  } else {
    note.hidden = true;
  }
}

/* ---------- Chấm đáp án khi gõ ---------- */

function normalizeChinese(value) {
  return value.toLowerCase().normalize("NFKD")
    .replace(/u[:̈]/g, "v")
    .replace(/\p{M}|[\s'’‘ʼ]/gu, "");
}

function normalizeVietnamese(value) {
  return value.toLowerCase().normalize("NFC").trim()
    .replace(/[.!?…]+$/u, "").trim().replace(/\s+/g, " ");
}

function stripVietnamese(value) {
  return normalizeVietnamese(value).normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
}

function matchesAnswer(value, word) {
  if (state.direction === "vi") {
    const normalized = normalizeChinese(value);
    return normalized !== "" && [word.hanzi, word.pinyin, ...word.answers]
      .some((answer) => normalizeChinese(answer) === normalized);
  }

  const withoutNotes = word.meaning.replace(/\([^()]*\)/g, "").trim();
  const alternatives = [word.meaning, withoutNotes, ...withoutNotes.split(/[,;/]/)];
  if (bookClassifiers.has(`${word.hanzi} ${word.pinyin}`)) {
    alternatives.push("quyển", "cuốn", "quyển sách");
  }

  const normalized = normalizeVietnamese(value);
  if (!normalized) return false;

  return alternatives.some((answer) => {
    const expected = normalizeVietnamese(answer);
    const equivalent = expected.replace(
      /^(quyển|cuốn)(?= (?:sách|vở)(?: |$))/u,
      (classifier) => classifier === "quyển" ? "cuốn" : "quyển"
    );
    return [expected, equivalent].some((translation) =>
      translation === normalized || stripVietnamese(translation) === normalized
    );
  });
}

/* ---------- Chấm pinyin ----------
   So sánh hai phần riêng biệt: phần chữ (bỏ dấu) và dãy thanh điệu.
   Thanh điệu lấy từ dấu (àihào) hoặc từ số (ai4hao4); 0 và 5 là thanh nhẹ.
   Không cần tách âm tiết vì chỉ so thứ tự các thanh. */

const toneMarks = { "\u0304": "1", "\u0301": "2", "\u030C": "3", "\u0300": "4" };

function parsePinyin(value) {
  const decomposed = value.toLowerCase().normalize("NFD").replace(/u\u0308|u:/g, "v");
  let letters = "";
  let tones = "";
  let hasTone = false;
  for (const char of decomposed) {
    if (char >= "a" && char <= "z") letters += char;
    else if (toneMarks[char]) { tones += toneMarks[char]; hasTone = true; }
    else if (char >= "1" && char <= "4") { tones += char; hasTone = true; }
    else if (char === "0" || char === "5") hasTone = true;
  }
  return { letters, tones, hasTone };
}

/** "yǒu(yì)xiē" chấp nhận cả "yǒuyìxiē" lẫn "yǒuxiē". */
function pinyinVariants(pinyin) {
  return [...new Set([pinyin.replace(/\(([^()]*)\)/g, "$1"), pinyin.replace(/\([^()]*\)/g, "")])];
}

function checkPinyin(value, pinyin) {
  const input = parsePinyin(value);
  if (!input.letters) return { correct: false };
  const variants = pinyinVariants(pinyin).map(parsePinyin);
  const expected = variants.find((item) => item.letters === input.letters);
  if (!expected) {
    const withoutUmlaut = (letters) => letters.replace(/v/g, "u");
    return variants.some((item) => item.letters.includes("v") && withoutUmlaut(item.letters) === withoutUmlaut(input.letters))
      ? { correct: false, note: "Chú ý chữ ü: gõ là v hoặc u: (vd: nv3, lv4)." }
      : { correct: false };
  }
  if (!input.hasTone) {
    return state.strictTones
      ? { correct: false, note: "Đúng phần chữ nhưng chưa gõ thanh điệu." }
      : { correct: true, note: "Đúng phần chữ. Gõ thêm số thanh điệu (vd: hao3) để kiểm tra cả thanh." };
  }
  return input.tones === expected.tones
    ? { correct: true }
    : { correct: false, note: "Đúng phần chữ nhưng sai thanh điệu." };
}

function checkTyped(value, word) {
  return state.direction === "py" ? checkPinyin(value, word.pinyin) : { correct: matchesAnswer(value, word) };
}

/* ---------- Trắc nghiệm ---------- */

function makeChoices(level, word) {
  const meaningKey = (item) => stripVietnamese(item.meaning);
  const optionKey = {
    zh: meaningKey,
    py: (item) => item.pinyin.toLowerCase(),
    vi: (item) => item.hanzi
  }[state.direction];
  const answerHanzi = new Set([word.hanzi, ...word.answers]);
  const used = new Set([optionKey(word)]);
  const picks = [];
  const pool = dataset[level];
  // Hỏi pinyin thì ưu tiên từ cùng số chữ, để các lựa chọn trông giống nhau.
  const similar = state.direction === "py"
    ? pool.filter((item) => Array.from(item.hanzi).length === Array.from(word.hanzi).length)
    : word.type ? pool.filter((item) => item.type === word.type) : [];

  for (const source of [shuffle([...similar]), shuffle([...pool])]) {
    for (const item of source) {
      if (picks.length === 3) break;
      if (item.id === word.id || answerHanzi.has(item.hanzi) || meaningKey(item) === meaningKey(word)) continue;
      const key = optionKey(item);
      if (used.has(key)) continue;
      used.add(key);
      picks.push(item);
    }
  }
  return shuffle([word, ...picks]);
}

/* ---------- Trạng thái thẻ đang hiển thị ---------- */

const practicePage = "luyen-tap";
const pages = new Map([
  [practicePage, "practice-view"],
  ["tu-vung", "words-view"],
  ["thong-ke", "statistics-view"],
  ["tu-hay-sai", "mistakes-view"]
]);
let page = practicePage;

/** phase: intro | question | answered */
let card = newCard(null);

function newCard(id) {
  return { id, phase: "question", result: null, typed: "", note: "", choices: null, chosen: null, hint: false, spoken: false, fresh: true, timer: 0 };
}

function resetCard(id = state.session?.queue[0] ?? null) {
  clearTimeout(card.timer);
  card = newCard(id);
}

function sessionWord() {
  const session = state.session;
  const id = session?.queue[0];
  return id === undefined ? null : indices[session.level].get(id);
}

function needsIntro(word) {
  const session = state.session;
  // Chỉ trắc nghiệm mới giới thiệu từ mới trước; kiểu gõ đáp án là để tự kiểm tra.
  return state.mode === "choice" && !records(session.level)[word.id] && !session.introduced.includes(word.id);
}

const autoAdvanceDelay = { choice: 900, type: 700 };

function answer(correct, extra = {}) {
  Object.assign(card, { phase: "answered", result: correct, spoken: false }, extra);
  renderSession();
  if (correct && autoAdvanceDelay[state.mode]) {
    // Trả lời đúng thì tự sang câu tiếp, không cần bấm Tiếp tục.
    const current = card;
    card.timer = setTimeout(() => {
      if (card === current && card.phase === "answered" && card.result) advance(true);
    }, autoAdvanceDelay[state.mode] + (card.note ? 1300 : 0));
  }
}

/** Áp dụng kết quả cho từ hiện tại và chuyển sang từ tiếp theo. */
function advance(correct) {
  const session = state.session;
  const id = session.queue.shift();
  const day = today();
  if (!(id in session.first)) {
    session.first[id] = correct;
    grade(session.level, id, correct);
  } else if (correct) {
    // Đã sửa được lỗi trong buổi học: hẹn ôn lại vào ngày mai.
    const record = records(session.level)[id];
    if (record && record.due <= day) record.due = day + 1;
  }
  if (!correct) session.queue.splice(Math.min(3, session.queue.length), 0, id);
  resetCard();
  save();
  render();
}

/* ---------- Hiển thị ---------- */

function progress(id, value) {
  const bar = element(id);
  bar.setAttribute("aria-valuenow", value);
  bar.firstElementChild.style.width = `${value}%`;
}

function renderLevels() {
  for (const button of element("levels").children) {
    button.setAttribute("aria-pressed", button.dataset.level === state.level);
  }
}

function renderSetup() {
  const summary = levelSummary();
  const { reviews, fresh, early } = planDailySession();
  text("setup-level", `HSK ${state.level}`);
  text("setup-total", `${number(summary.total)} từ`);
  text("due-count", number(summary.due));
  text("new-count", number(summary.fresh));
  text("setup-mastered", number(summary.mastered));

  for (const [name, value] of [["mode", state.mode], ["direction", state.direction], ["size", String(state.size)]]) {
    for (const input of document.querySelectorAll(`input[name="${name}"]`)) input.checked = input.value === value;
  }
  element("autoplay").checked = state.autoplay;
  element("strict-tones").checked = state.strictTones;
  element("strict-toggle").hidden = !(state.mode === "type" && state.direction === "py");
  element("quick-pinyin").hidden = state.mode === "type" && state.direction === "py";
  element("autoplay").closest(".toggle").hidden = !speech.supported;
  renderVoiceNote();

  const plan = [];
  if (reviews.length) plan.push(`${number(reviews.length)} từ ôn lại`);
  if (fresh.length) plan.push(`${number(fresh.length)} từ mới`);
  if (early.length) plan.push(`${number(early.length)} từ ôn sớm (chưa có từ đến hạn)`);
  text("session-plan", plan.length ? `Buổi này gồm ${plan.join(" + ")}.` : "Cấp này chưa có từ để học.");
  element("start-session").disabled = !plan.length;
}

const hanziPrompt = () => state.direction !== "vi";

function promptBlock(word, { label, showType = true, isNew = false } = {}) {
  const chinese = hanziPrompt();
  const value = chinese ? word.hanzi : word.meaning;
  const defaultLabel = { zh: "CHỮ HÁN · NGHĨA LÀ GÌ?", py: "CHỮ HÁN · PINYIN LÀ GÌ?", vi: "NGHĨA TIẾNG VIỆT" }[state.direction];
  return `<div class="prompt">
    <div class="prompt-top"><span class="prompt-label">${label ?? defaultLabel}</span>${isNew ? '<span class="badge new">Từ mới</span>' : ""}</div>
    <div class="prompt-word" lang="${chinese ? "zh-Hans" : "vi"}">${escapeHtml(value)}</div>
    ${showType && word.type ? `<div class="prompt-type">${escapeHtml(word.type)}</div>` : ""}
    ${state.direction === "zh" ? audioButton(word, "prompt-audio") : ""}
  </div>`;
}

function revealBlock(word, label) {
  return `<div class="reveal">
    ${label ? `<span class="prompt-label">${label}</span>` : ""}
    <div class="reveal-head"><span class="reveal-hanzi" lang="zh-Hans">${escapeHtml(word.hanzi)}</span>${audioButton(word)}</div>
    <div class="reveal-pinyin">${escapeHtml(word.pinyin)}</div>
    <div class="reveal-meaning">${escapeHtml(word.meaning)}</div>
    ${word.type ? `<div class="prompt-type">${escapeHtml(word.type)}</div>` : ""}
  </div>`;
}

function feedbackBlock(word) {
  const note = card.note ? ` ${escapeHtml(card.note)}` : "";
  const answerText = state.direction === "py"
    ? ` Đáp án: <strong>${escapeHtml(word.pinyin)}</strong>.` : "";
  if (card.result) {
    return `<div class="answer-message" data-kind="correct">${icon("check")}<span>Chính xác!${note}</span></div>`;
  }
  const typed = card.typed ? ` Bạn gõ: <strong>${escapeHtml(card.typed)}</strong>.` : "";
  return `<div class="answer-message" data-kind="wrong">${icon("x")}<span>Chưa đúng.${typed}${answerText}${note} Từ này sẽ được hỏi lại trong buổi học.</span></div>`;
}

function continueButton(label = "Tiếp tục") {
  return `<button class="primary large" type="button" data-action="continue"><span>${label}</span>${icon("arrow")}</button>`;
}

function choiceButtons(word) {
  card.choices ??= makeChoices(state.session.level, word);
  const answered = card.phase === "answered";
  return `<div class="choices" role="group" aria-label="Các lựa chọn">${card.choices.map((option, index) => {
    let status = "";
    if (answered && option.id === word.id) status = "correct";
    else if (answered && option.id === card.chosen) status = "wrong";
    let label;
    if (state.direction === "zh") {
      label = `<span class="choice-text">${escapeHtml(option.meaning)}</span>`;
    } else if (state.direction === "py") {
      label = `<span class="choice-text pinyin">${escapeHtml(option.pinyin)}</span>${answered ? `<small lang="zh-Hans">${escapeHtml(option.hanzi)}</small>` : ""}`;
    } else {
      label = `<span class="choice-text" lang="zh-Hans">${escapeHtml(option.hanzi)}</span>${answered ? `<small>${escapeHtml(option.pinyin)}</small>` : ""}`;
    }
    return `<button type="button" class="choice-option ${status}" data-choice="${option.id}" ${answered ? "disabled" : ""}><kbd>${index + 1}</kbd>${label}</button>`;
  }).join("")}</div>`;
}

/* Kiểu gõ đáp án giữ nguyên ô nhập giữa các câu (chỉ cập nhật nội dung),
   để con trỏ không mất và bàn phím điện thoại không bị đóng. */

const typeCopy = {
  zh: { label: "Nghĩa tiếng Việt", placeholder: "Nhập nghĩa tiếng Việt…" },
  py: { label: "Pinyin: có dấu, số thanh điệu hoặc không dấu", placeholder: "vd: àihào · ai4hao4 · aihao" },
  vi: { label: "Chữ Hán hoặc pinyin", placeholder: "Nhập chữ Hán hoặc pinyin (không cần dấu)…" }
};

function typeCardSkeleton() {
  return `<div class="type-card">
    <div class="type-prompt"></div>
    <form id="answer-form" class="answer-form" novalidate>
      <label class="answer-label" for="answer"></label>
      <div class="answer-row">
        <div class="input-wrap">
          <input id="answer" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go">
          <kbd aria-hidden="true">↵</kbd>
        </div>
        <button class="primary" type="submit" id="answer-submit"></button>
      </div>
      <div class="practice-actions">
        <button type="button" class="quiet-button" data-action="hint">${icon("bulb")}Gợi ý</button>
        <button type="button" class="quiet-button skip" data-action="unknown">${icon("question")}Không biết</button>
        <span class="keyboard-tip" id="type-tip"></span>
      </div>
      <p class="answer-error" id="answer-error" role="alert" hidden>Hãy nhập câu trả lời.</p>
    </form>
    <div class="type-feedback" aria-live="polite"></div>
  </div>`;
}

function hintBlock(word) {
  if (!card.hint) return "";
  let content;
  if (state.direction === "py") {
    content = `Nghĩa: <strong>${escapeHtml(word.meaning)}</strong> · bắt đầu bằng <strong>${escapeHtml(parsePinyin(word.pinyin).letters[0] ?? "")}</strong>`;
  } else {
    const target = state.direction === "zh" ? word.meaning : word.pinyin;
    content = `Bắt đầu bằng <strong>${escapeHtml(Array.from(target)[0])}</strong> · ${Array.from(target).length} ký tự`;
  }
  return `<div class="answer-message" data-kind="hint">${icon("bulb")}<span>${content}</span></div>`;
}

function renderTypeCard(container, word, isNew) {
  let root = container.querySelector(".type-card");
  if (!root) {
    container.innerHTML = typeCardSkeleton();
    root = container.querySelector(".type-card");
  }
  const answered = card.phase === "answered";
  const copy = typeCopy[state.direction];
  const input = element("answer");

  root.querySelector(".type-prompt").innerHTML = promptBlock(word, { isNew, showType: !answered });
  root.querySelector(".answer-label").textContent = copy.label;
  input.placeholder = copy.placeholder;
  if (card.fresh) {
    input.value = "";
    card.fresh = false;
  }
  input.readOnly = answered;
  input.setAttribute("aria-invalid", answered && !card.result ? "true" : "false");
  root.dataset.result = answered ? (card.result ? "correct" : "wrong") : "";
  element("answer-error").hidden = true;
  element("answer-submit").innerHTML = `<span>${answered ? "Tiếp tục" : "Kiểm tra"}</span>${icon("arrow")}`;
  for (const button of root.querySelectorAll(".practice-actions button")) button.hidden = answered;
  root.querySelector("[data-action='hint']").setAttribute("aria-pressed", String(card.hint));
  element("type-tip").innerHTML = answered
    ? (card.result ? "Tự chuyển câu…" : "Nhấn <kbd>Enter</kbd> để tiếp tục")
    : "Nhấn <kbd>Enter</kbd> để kiểm tra";

  const override = answered && !card.result
    ? '<div class="card-actions"><button class="secondary-button" type="button" data-action="override">Tôi trả lời đúng mà</button></div>' : "";
  root.querySelector(".type-feedback").innerHTML = answered
    ? `${feedbackBlock(word)}${revealBlock(word)}${override}`
    : hintBlock(word);

  if (page === practicePage && document.activeElement !== input) input.focus({ preventScroll: true });
}

function renderCard() {
  const word = sessionWord();
  if (card.id !== word.id) resetCard(word.id);
  const container = element("card");
  const isNew = !records(state.session.level)[word.id];
  let html = "";
  let speakNow = false;

  if (card.phase === "question" && needsIntro(word)) card.phase = "intro";
  container.dataset.phase = card.phase;

  if (state.mode === "type" && card.phase !== "intro") {
    renderTypeCard(container, word, isNew);
    speakNow = card.phase === "answered" || state.direction === "zh";
  } else {
    if (card.phase === "intro") {
      html = `${revealBlock(word, "TỪ MỚI · HÃY GHI NHỚ")}
        <div class="card-actions">${continueButton("Đã xem, kiểm tra tôi")}</div>`;
      speakNow = true;
    } else if (state.mode === "flash") {
      if (card.phase === "question") {
        html = `${promptBlock(word, { isNew })}
          <div class="card-actions"><button class="primary large" type="button" data-action="flip">${icon("flip")}<span>Lật thẻ</span></button></div>
          <p class="keyboard-tip">Nhấn <kbd>Space</kbd> để lật thẻ</p>`;
        speakNow = state.direction === "zh";
      } else {
        html = `${promptBlock(word, { isNew, showType: false })}${revealBlock(word)}
          <div class="card-actions grade">
            <button class="grade-button again" type="button" data-grade="0"><kbd>1</kbd>Chưa nhớ</button>
            <button class="grade-button good" type="button" data-grade="1"><kbd>2</kbd>Nhớ rồi</button>
          </div>`;
        speakNow = true;
      }
    } else {
      html = `${promptBlock(word, { isNew })}${choiceButtons(word)}`;
      if (card.phase === "answered") {
        const next = card.result ? '<p class="keyboard-tip">Tự chuyển câu…</p>' : `<div class="card-actions">${continueButton()}</div>`;
        html += `${feedbackBlock(word)}${revealBlock(word)}${next}`;
        speakNow = true;
      } else {
        html += '<p class="keyboard-tip">Nhấn phím <kbd>1</kbd>–<kbd>4</kbd> để chọn</p>';
        speakNow = state.direction === "zh";
      }
    }
    container.innerHTML = html;
    const focusTarget = container.querySelector("[data-action='continue'], [data-action='flip']");
    if (page === practicePage) focusTarget?.focus({ preventScroll: true });
  }

  if (speakNow && state.autoplay && !card.spoken) {
    card.spoken = true;
    speak(word.hanzi);
  }
}

function renderSession() {
  const session = state.session;
  const total = session.ids.length;
  const done = Object.keys(session.first).length;
  text("session-title", session.kind === "mistakes" ? "Ôn từ hay sai" : "Buổi học");
  text("session-level", `HSK ${session.level}`);
  text("session-left", `${number(done)} / ${number(total)} từ`);
  progress("session-progress", percentage(done, total));
  renderCard();
}

function renderSummaryView() {
  const session = state.session;
  const answered = Object.entries(session.first);
  const correct = answered.filter(([, result]) => result).length;
  const wrongWords = answered.filter(([, result]) => !result).map(([id]) => indices[session.level].get(Number(id)));
  const skipped = session.ids.length - answered.length;

  text("summary-title", answered.length ? "Hoàn thành buổi học" : "Buổi học đã kết thúc");
  text("summary-description", skipped > 0
    ? `Bạn đã kết thúc sớm, còn ${number(skipped)} từ chưa học. Kết quả đã làm vẫn được lưu.`
    : "Kết quả đã được lưu. Các từ sẽ được nhắc ôn lại đúng lúc.");

  element("summary-metrics").innerHTML = [
    ["lavender", "cards", number(answered.length), "Từ đã học"],
    ["mint", "check", number(correct), "Đúng ngay lần đầu"],
    ["peach", "repeat", number(wrongWords.length), "Cần ôn thêm"]
  ].map(([color, symbol, value, label]) => `<div class="metric ${color}">${icon(symbol)}<strong>${value}</strong><small>${label}</small></div>`).join("");

  element("summary-words").innerHTML = wrongWords.length
    ? `<h3>Các từ trả lời sai</h3><ul class="word-chips">${wrongWords.map((word) =>
      `<li><strong lang="zh-Hans">${escapeHtml(word.hanzi)}</strong><span>${escapeHtml(word.pinyin)} · ${escapeHtml(word.meaning)}</span>${audioButton(word)}</li>`).join("")}</ul>`
    : "";
  element("summary-retry").hidden = !wrongWords.length;
  element("summary-next").focus({ preventScroll: true });
}

function renderPractice() {
  const session = state.session;
  const active = session && session.queue.length > 0;
  const finished = session && session.queue.length === 0;
  element("session-setup").hidden = Boolean(session);
  element("session-view").hidden = !active;
  element("session-summary").hidden = !finished;
  if (!session) renderSetup();
  else if (active) renderSession();
  else renderSummaryView();
}

function renderSidebar() {
  const summary = levelSummary();
  text("summary-level", `HSK ${state.level} · ${number(summary.total)} từ vựng`);
  text("mastered-count", number(summary.mastered));
  text("learning-count", number(summary.learning));
  text("accuracy", accuracy(summary));
  text("queue-count", number(summary.due));
  const bar = element("side-bar");
  bar.querySelector(".mastered").style.width = `${percentage(summary.mastered, summary.total)}%`;
  bar.querySelector(".learning").style.width = `${percentage(summary.learning, summary.total)}%`;

  const due = dueIds();
  const content = element("queue-content");
  element("queue-link").hidden = due.length === 0;
  if (!due.length) {
    content.innerHTML = `<div class="queue-empty">${icon("inbox")}<span>Không có từ đến hạn hôm nay</span></div>`;
    return;
  }
  content.innerHTML = due.slice(0, 4).map((id) => {
    const word = indices[state.level].get(id);
    return `<div class="queue-item"><strong lang="zh-Hans">${escapeHtml(word.hanzi)}</strong><span>${escapeHtml(word.meaning)}</span></div>`;
  }).join("");
}

const statusLabels = { new: "Chưa học", learning: "Đang học", mastered: "Đã thuộc" };
let wordLimit = 100;

function filteredWords() {
  const query = element("word-search").value.trim();
  const filter = element("word-filter").value;
  const all = records();
  const day = today();
  const pinyinQuery = normalizeChinese(query);
  const meaningQuery = stripVietnamese(query);
  return dataset[state.level].filter((word) => {
    const record = all[word.id];
    if (filter === "due" ? !isDue(record, day) : filter !== "all" && wordStatus(record) !== filter) return false;
    if (!query) return true;
    return word.hanzi.includes(query)
      || (pinyinQuery && normalizeChinese(word.pinyin).includes(pinyinQuery))
      || (meaningQuery && stripVietnamese(word.meaning).includes(meaningQuery));
  });
}

function renderWords() {
  const words = filteredWords();
  const all = records();
  const day = today();
  text("words-level", `HSK ${state.level} · ${number(dataset[state.level].length)} từ`);
  text("words-count", `${number(words.length)} từ phù hợp`);
  const list = element("words-list");

  if (!words.length) {
    list.innerHTML = `<div class="queue-empty">${icon("search")}<span>Không có từ nào phù hợp.</span></div>`;
    element("words-more").hidden = true;
    return;
  }

  const rows = words.slice(0, wordLimit).map((word) => {
    const record = all[word.id];
    const status = wordStatus(record);
    const due = isDue(record, day) ? '<span class="pill due">Đến hạn</span>' : "";
    return `<tr>
      <td class="hanzi" lang="zh-Hans">${escapeHtml(word.hanzi)}</td>
      <td>${escapeHtml(word.pinyin)}</td>
      <td>${escapeHtml(word.meaning)}</td>
      <td class="type-cell">${escapeHtml(word.type || "—")}</td>
      <td><span class="pill ${status}">${statusLabels[status]}</span>${due}</td>
      <td class="audio-cell">${audioButton(word)}</td>
    </tr>`;
  }).join("");
  list.innerHTML = `<table><thead><tr><th>Chữ Hán</th><th>Pinyin</th><th>Nghĩa tiếng Việt</th><th class="type-cell">Từ loại</th><th>Trạng thái</th><th><span class="visually-hidden">Phát âm</span></th></tr></thead><tbody>${rows}</tbody></table>`;

  const remaining = words.length - wordLimit;
  element("words-more").hidden = remaining <= 0;
  element("words-more").textContent = `Xem thêm ${number(Math.min(100, remaining))} từ (còn ${number(remaining)})`;
}

function renderStatistics() {
  const summary = levelSummary();
  text("statistics-level", `Kết quả học HSK ${state.level}`);
  const metrics = [
    ["mint", "check", number(summary.mastered), "Đã thuộc"],
    ["peach", "repeat", number(summary.learning), "Đang học"],
    ["lavender", "queue", number(summary.due), "Đến hạn hôm nay"],
    ["lavender", "target", accuracy(summary), "Độ chính xác"]
  ];
  element("statistics-metrics").innerHTML = metrics.map(([color, symbol, value, label]) =>
    `<div class="metric ${color}">${icon(symbol)}<strong>${value}</strong><small>${label}</small></div>`
  ).join("");

  element("statistics-levels").innerHTML = levels.map((level) => {
    const { mastered, learning, total } = levelSummary(level);
    return `<div class="stat-level"><strong>HSK ${level}</strong>
      <div class="stack-bar" role="img" aria-label="HSK ${level}: ${mastered} đã thuộc, ${learning} đang học trên ${total} từ">
        <span class="mastered" style="width:${percentage(mastered, total)}%"></span><span class="learning" style="width:${percentage(learning, total)}%"></span>
      </div>
      <span class="muted">${number(mastered)} / ${number(total)} từ</span></div>`;
  }).join("");
}

function renderMistakes() {
  const mistakes = historicalMistakes();
  text("mistakes-level", `HSK ${state.level} · ${number(mistakes.length)} từ từng trả lời sai`);
  element("review-words").hidden = !mistakes.length;
  const list = element("mistakes-list");

  if (!mistakes.length) {
    list.innerHTML = `<div class="queue-empty">${icon("inbox")}<span>Những từ bạn từng trả lời sai sẽ xuất hiện ở đây.</span></div>`;
    return;
  }
  list.innerHTML = `<table><thead><tr><th>Chữ Hán</th><th>Pinyin</th><th>Nghĩa tiếng Việt</th><th>Số lần sai</th><th><span class="visually-hidden">Phát âm</span></th></tr></thead><tbody>${
    mistakes.map(({ word, wrong }) => `<tr>
      <td class="hanzi" lang="zh-Hans">${escapeHtml(word.hanzi)}</td>
      <td>${escapeHtml(word.pinyin)}</td>
      <td>${escapeHtml(word.meaning)}</td>
      <td>${number(wrong)}</td>
      <td class="audio-cell">${audioButton(word)}</td></tr>`).join("")
  }</tbody></table>`;
}

function render() {
  renderLevels();
  // Ảnh bìa chỉ hiện ở màn hình chuẩn bị, để thẻ học luôn nằm gần đầu trang.
  document.querySelector(".hero").hidden = page !== practicePage || Boolean(state.session);
  for (const [route, id] of pages) element(id).hidden = route !== page;
  for (const link of document.querySelectorAll("[data-page]")) {
    if (link.dataset.page === page) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (page === practicePage) {
    renderPractice();
    renderSidebar();
  } else if (page === "tu-vung") {
    renderWords();
  } else if (page === "thong-ke") {
    renderStatistics();
  } else {
    renderMistakes();
  }
}

function updatePage() {
  const route = location.hash.slice(1);
  page = pages.has(route) ? route : practicePage;
  render();
}

/* ---------- Khởi tạo giao diện ---------- */

document.querySelectorAll("[data-icon]").forEach((span) => { span.innerHTML = icon(span.dataset.icon); });
text("total-words", `${number(levels.reduce((sum, level) => sum + dataset[level].length, 0))} từ vựng`);
element("levels").innerHTML = levels.map((level) =>
  `<button class="level" type="button" data-level="${level}" aria-pressed="false"><span class="level-index" aria-hidden="true">${level}</span><span class="level-copy"><strong>HSK ${level}</strong><small>${number(dataset[level].length)} từ</small></span><span class="level-check">${icon("check")}</span></button>`
).join("");

/* ---------- Sự kiện ---------- */

element("levels").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-level]");
  if (!button || state.level === button.dataset.level) return;
  state.level = button.dataset.level;
  // Kết quả đã được lưu sau mỗi câu, nên đổi cấp chỉ cần bỏ buổi học đang dở.
  state.session = null;
  resetCard();
  wordLimit = 100;
  save();
  render();
});

element("session-setup").addEventListener("change", (event) => {
  const { name, value } = event.target;
  if (name === "mode" && modes.includes(value)) state.mode = value;
  else if (name === "direction" && directions.includes(value)) state.direction = value;
  else if (name === "size") state.size = Number(value);
  else if (event.target.id === "autoplay") state.autoplay = event.target.checked;
  else if (event.target.id === "strict-tones") state.strictTones = event.target.checked;
  else return;
  save();
  renderSetup();
});

element("start-session").addEventListener("click", startDailySession);
element("quick-pinyin").addEventListener("click", () => {
  state.mode = "type";
  state.direction = "py";
  startDailySession();
});

element("end-session").addEventListener("click", () => {
  state.session.queue = [];
  resetCard();
  save();
  render();
});

element("summary-next").addEventListener("click", startDailySession);
element("summary-retry").addEventListener("click", () => {
  const session = state.session;
  const wrong = Object.entries(session.first).filter(([, result]) => !result).map(([id]) => Number(id));
  startSession(wrong, session.kind);
});
element("summary-done").addEventListener("click", () => {
  state.session = null;
  save();
  render();
});

element("card").addEventListener("click", (event) => {
  const target = event.target.closest("button");
  if (!target || target.dataset.speak !== undefined) return;
  const word = sessionWord();
  const action = target.dataset.action;

  if (action === "continue") {
    if (card.phase === "intro") {
      state.session.introduced.push(word.id);
      card.phase = "question";
      card.spoken = false;
      save();
      renderSession();
    } else {
      advance(card.result);
    }
  } else if (action === "flip") {
    card.phase = "answered";
    card.spoken = false;
    renderSession();
  } else if (target.dataset.grade !== undefined) {
    advance(target.dataset.grade === "1");
  } else if (target.dataset.choice !== undefined && card.phase === "question") {
    const chosen = Number(target.dataset.choice);
    answer(chosen === word.id, { chosen });
  } else if (action === "hint") {
    card.hint = !card.hint;
    renderSession();
  } else if (action === "unknown") {
    answer(false, { typed: "" });
  } else if (action === "override") {
    card.result = true;
    card.note = "";
    renderSession();
  }
});

element("card").addEventListener("submit", (event) => {
  event.preventDefault();
  // Ở bước xem đáp án, Enter trong ô nhập nghĩa là "Tiếp tục".
  if (card.phase === "answered") {
    advance(card.result);
    return;
  }
  const input = element("answer");
  const value = input.value.trim();
  if (!value) {
    element("answer-error").hidden = false;
    input.setAttribute("aria-invalid", "true");
    input.focus();
    return;
  }
  const { correct, note = "" } = checkTyped(value, sessionWord());
  answer(correct, { typed: value, note });
});

element("card").addEventListener("keydown", (event) => {
  // Không gửi đáp án khi đang gõ bằng bộ gõ tiếng Trung (IME).
  if (event.target.id === "answer" && event.key === "Enter" && (event.isComposing || event.keyCode === 229)) {
    event.preventDefault();
  }
});

document.addEventListener("keydown", (event) => {
  if (page !== practicePage || !state.session?.queue.length) return;
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  if (event.target.closest?.("input, select, textarea")) return;
  const container = element("card");
  if (state.mode === "flash" && card.phase === "question" && event.key === " " && event.target.tagName !== "BUTTON") {
    event.preventDefault();
    container.querySelector("[data-action='flip']")?.click();
  } else if (state.mode === "flash" && card.phase === "answered" && (event.key === "1" || event.key === "2")) {
    container.querySelector(`[data-grade="${event.key === "2" ? 1 : 0}"]`)?.click();
  } else if (state.mode === "choice" && card.phase === "question" && /^[1-4]$/.test(event.key)) {
    container.querySelectorAll(".choice-option")[Number(event.key) - 1]?.click();
  }
});

// Nút phát âm dùng chung cho mọi trang.
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-speak]");
  if (button) speak(button.dataset.speak);
  const filterLink = event.target.closest("[data-filter]");
  if (filterLink) {
    element("word-filter").value = filterLink.dataset.filter;
    element("word-search").value = "";
    wordLimit = 100;
  }
});

element("word-search").addEventListener("input", () => { wordLimit = 100; renderWords(); });
element("word-filter").addEventListener("change", () => { wordLimit = 100; renderWords(); });
element("words-more").addEventListener("click", () => { wordLimit += 100; renderWords(); });

element("review-words").addEventListener("click", () => {
  startSession(historicalMistakes().slice(0, 30).map(({ word }) => word.id), "mistakes");
});

/* ---------- Sao lưu ---------- */

function backupStatus(message) {
  text("backup-status", message);
}

element("export-progress").addEventListener("click", () => {
  const payload = { app: "hanly-hsk", exportedAt: new Date().toISOString(), state };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  const date = new Date().toLocaleDateString("sv-SE");
  link.href = URL.createObjectURL(blob);
  link.download = `hanly-tien-do-${date}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  backupStatus(`Đã xuất file ${link.download}.`);
});

element("import-progress").addEventListener("click", () => element("import-file").click());

element("import-file").addEventListener("change", async (event) => {
  const [file] = event.target.files;
  event.target.value = "";
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const imported = sanitizeState(data?.state ?? data);
    if (!imported) throw new Error("invalid");
    if (!confirm("Thay toàn bộ tiến độ hiện tại bằng dữ liệu trong file?")) return;
    Object.assign(state, imported);
    resetCard();
    save();
    render();
    backupStatus("Đã nhập tiến độ từ file.");
  } catch {
    backupStatus("File không hợp lệ. Hãy chọn file đã xuất từ Hanly.");
  }
});

element("reset-level").addEventListener("click", () => {
  if (!confirm(`Xóa toàn bộ tiến độ HSK ${state.level}? Thao tác này không thể hoàn tác.`)) return;
  state.levels[state.level] = { records: {} };
  if (state.session?.level === state.level) state.session = null;
  resetCard();
  save();
  render();
  backupStatus(`Đã xóa tiến độ HSK ${state.level}.`);
});

window.addEventListener("hashchange", updatePage);
save();
updatePage();
