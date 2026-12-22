"use strict";

const iconPaths = {
  book: '<path d="M12 7C9 4 5 4 2 5v14c3-1 7-1 10 2 3-3 7-3 10-2V5c-3-1-7-1-10 2v14"/>',
  cards: '<rect x="6" y="5" width="14" height="15" rx="2"/><path d="M16 5V4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h1m4-7h6m-6 4h4"/>',
  chart: '<path d="M3 3v17h18M8 15v-4m5 4V7m5 8V4"/>',
  repeat: '<path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3"/>',
  sparkles: '<path d="M10 3l1.8 5.2L17 10l-5.2 1.8L10 17l-1.8-5.2L3 10l5.2-1.8L10 3Zm9 9 1 2.9 3 1.1-3 1-1 3-1-3-3-1 3-1.1 1-2.9ZM19 2v4m-2-2h4"/>',
  switch: '<path d="M4 7h15m-4-4 4 4-4 4m5 6H5m4-4-4 4 4 4"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  queue: '<path d="M8 5h13M8 12h10m-10 7h6M3 5h.01M3 12h.01M3 19h.01m15-2 2 2 2-2m-2-3v5"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  bulb: '<path d="M9 18h6m-5 4h4M8 15c0-2-3-2.4-3-6a7 7 0 1 1 14 0c0 3.6-3 4-3 6"/>',
  skip: '<path d="m5 5 10 7L5 19V5Zm14 0v14"/>',
  inbox: '<path d="M5 4h14l3 10v5a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-5L5 4Zm-3 10h6l2 3h4l2-3h6"/>'
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${iconPaths[name]}</svg>`;
}

const element = (id) => document.getElementById(id);
const text = (id, value) => { element(id).textContent = value; };
const format = new Intl.NumberFormat("vi-VN");
const number = (value) => format.format(value);
const dataset = window.HSK_VOCABULARY;
const levels = Object.keys(dataset);
const indices = Object.fromEntries(levels.map((level) => [
  level, new Map(dataset[level].map((word) => [word.id, word]))
]));
const storageKey = "hanly-hsk3-v1";
const practicePage = "luyen-tap";
const bookClassifiers = new Set(["本 běn", "卷 juàn", "册 cè"]);
const pages = new Map([
  [practicePage, "practice-view"],
  ["thong-ke", "statistics-view"],
  ["tu-hay-sai", "mistakes-view"]
]);
let storageAvailable = true;

function shuffleQueue(queue) {
  for (let index = queue.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [queue[index], queue[other]] = [queue[other], queue[index]];
  }
  return queue;
}

function shuffledLevelQueue(level) {
  return shuffleQueue(dataset[level].map((word) => word.id));
}

function shufflePending(queue, records) {
  const ready = [];
  const retries = [];
  for (const id of queue) {
    const destination = records[id]?.lastCorrect === false ? retries : ready;
    destination.push(id);
  }
  return [...shuffleQueue(ready), ...retries];
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.levels && levels.includes(saved.level)) {
      if (saved.queueOrder !== "random") {
        for (const data of Object.values(saved.levels)) {
          data.queue = shufflePending(data.queue, data.records);
          if (data.review) {
            data.review.queue = shufflePending(data.review.queue, data.records);
          }
        }
        saved.queueOrder = "random";
      }
      return saved;
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) storageAvailable = false;
  }
  return { level: levels[0], direction: "vi", levels: {}, queueOrder: "random" };
}

const state = loadState();
let page = practicePage;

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

function levelData(level = state.level) {
  return state.levels[level] ??= { queue: shuffledLevelQueue(level), records: {}, review: null };
}

function activeQueue() {
  const data = levelData();
  return data.review?.queue ?? data.queue;
}

function currentWord() {
  return indices[state.level].get(activeQueue()[0]);
}

function levelSummary(level = state.level) {
  const records = Object.values(state.levels[level]?.records ?? {});
  const summary = { correct: 0, wrong: 0, mastered: 0, retry: 0 };
  for (const record of records) {
    summary.correct += record.correct;
    summary.wrong += record.wrong;
    if (record.lastCorrect) summary.mastered++;
    else summary.retry++;
  }
  return summary;
}

function historicalMistakes() {
  return Object.entries(levelData().records)
    .filter(([, record]) => record.wrong > 0)
    .sort(([, a], [, b]) => b.wrong - a.wrong || Number(a.lastCorrect) - Number(b.lastCorrect))
    .map(([id, record]) => ({ ...record, word: indices[state.level].get(Number(id)) }));
}

function percentage(part, total) {
  return total ? Math.round(part / total * 100) : 0;
}

function accuracy(summary) {
  const attempts = summary.correct + summary.wrong;
  return attempts ? `${percentage(summary.correct, attempts)}%` : "—";
}

function progress(id, value) {
  const bar = element(id);
  bar.setAttribute("aria-valuenow", value);
  bar.firstElementChild.style.width = `${value}%`;
}

function normalizeChinese(value) {
  return value.toLowerCase().normalize("NFKD")
    .replace(/u[:\u0308]/g, "v")
    .replace(/\p{M}|[\s'’‘ʼ]/gu, "");
}

function normalizeVietnamese(value) {
  return value.toLowerCase().normalize("NFC").trim()
    .replace(/[.!?…]+$/u, "").trim().replace(/\s+/g, " ");
}

function normalizeVietnameseWithoutAccents(value) {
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
      translation === normalized || normalizeVietnameseWithoutAccents(translation) === normalized
    );
  });
}

function writeMessage(kind, parts) {
  const message = element("message");
  element("hint").setAttribute("aria-expanded", kind === "hint");
  message.dataset.kind = kind;
  message.replaceChildren();
  for (const part of parts) {
    if (typeof part === "string") {
      message.append(part);
    } else {
      const label = document.createElement(part.tag ?? "strong");
      label.textContent = part.value;
      if (part.lang) label.lang = part.lang;
      message.append(label);
    }
  }
  message.hidden = false;
}

function clearAnswer() {
  const input = element("answer");
  input.value = "";
  input.removeAttribute("aria-invalid");
  element("message").hidden = true;
  element("hint").setAttribute("aria-expanded", "false");
}

function focusAnswer() {
  if (page === practicePage && currentWord()) {
    element("answer").focus({ preventScroll: true });
  }
}

function renderLevels() {
  for (const button of element("levels").children) {
    button.setAttribute("aria-pressed", button.dataset.level === state.level);
  }
}

function renderPractice() {
  const review = levelData().review;
  const queue = activeQueue();
  const word = currentWord();
  const chinesePrompt = state.direction === "zh";
  const remaining = queue.length;
  const total = review?.total ?? dataset[state.level].length;

  text("practice-title", review ? "Ôn từ hay sai" : "Luyện tập");
  text("practice-level", `HSK ${state.level}`);
  text("words-left", `${number(remaining)} từ còn lại`);
  progress("practice-progress", percentage(total - remaining, total));

  element("question-area").hidden = !word;
  element("practice-empty").hidden = Boolean(word);
  if (!word) {
    text("empty-title", review ? "Đã ôn xong các từ hay sai" : `Đã hoàn thành lượt luyện HSK ${state.level}`);
    text("empty-description", review ? "Bạn có thể tiếp tục luyện từ vựng của cấp này." : "Bạn có thể học cấp độ khác hoặc luyện lại từ đầu.");
    element("restart").lastElementChild.textContent = review ? "Về luyện tập" : "Luyện lại cấp này";
    return;
  }

  text("prompt-label", chinesePrompt ? "CHỮ HÁN" : "NGHĨA TIẾNG VIỆT");
  text("prompt-word", chinesePrompt ? word.hanzi : word.meaning);
  element("prompt-word").lang = chinesePrompt ? "zh-Hans" : "vi";
  text("prompt-type", word.type);
  element("prompt-type").hidden = !word.type;
  element("answer").placeholder = chinesePrompt ? "Nhập nghĩa tiếng Việt…" : "Nhập chữ Hán hoặc Pinyin…";
  element("skip").disabled = remaining < 2;
}

function renderSummary() {
  const summary = levelSummary();
  text("summary-level", `HSK ${state.level} · ${number(dataset[state.level].length)} từ vựng`);
  text("mastered-count", number(summary.mastered));
  text("review-count", number(summary.retry));
  text("accuracy", accuracy(summary));
  text("queue-count", number(summary.retry));

  const data = levelData();
  const queue = data.queue.filter((id) => data.records[id] && !data.records[id].lastCorrect);
  const content = element("queue-content");
  content.replaceChildren();
  element("queue-link").hidden = queue.length === 0;

  if (!queue.length) {
    content.innerHTML = `<div class="queue-empty">${icon("inbox")}<span>Chưa có từ cần ôn lại</span></div>`;
    return;
  }

  for (const id of queue.slice(0, 3)) {
    const word = indices[state.level].get(id);
    const item = document.createElement("div");
    const label = document.createElement("strong");
    const meaning = document.createElement("span");
    item.className = "queue-item";
    label.lang = "zh-Hans";
    label.textContent = word.hanzi;
    meaning.textContent = word.meaning;
    item.append(label, meaning);
    content.append(item);
  }
}

function renderStatistics() {
  const summary = levelSummary();
  text("statistics-level", `Kết quả luyện tập HSK ${state.level}`);
  const metrics = [
    ["mint", "check", summary.mastered, "Đã thuộc"],
    ["peach", "repeat", summary.retry, "Cần ôn"],
    ["lavender", "target", accuracy(summary), "Độ chính xác"],
    ["lavender", "cards", summary.correct + summary.wrong, "Lượt trả lời"]
  ];

  element("statistics-metrics").innerHTML = metrics.map(([color, symbol, value, label]) =>
    `<div class="metric ${color}">${icon(symbol)}<strong>${typeof value === "number" ? number(value) : value}</strong><small>${label}</small></div>`
  ).join("");

  element("statistics-levels").innerHTML = levels.map((level) => {
    const { mastered } = levelSummary(level);
    const total = dataset[level].length;
    const percent = percentage(mastered, total);
    return `<div class="stat-level"><strong>HSK ${level}</strong><div class="progress-line" role="progressbar" aria-label="Đã thuộc HSK ${level}" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><span style="width:${percent}%"></span></div><span class="muted">${number(mastered)} / ${number(total)} từ</span></div>`;
  }).join("");
}

function renderMistakes() {
  const mistakes = historicalMistakes();
  const list = element("mistakes-list");
  text("mistakes-level", `HSK ${state.level} · ${number(mistakes.length)} từ từng trả lời sai`);
  element("review-words").hidden = !mistakes.length;
  list.replaceChildren();

  if (!mistakes.length) {
    list.innerHTML = `<div class="queue-empty">${icon("inbox")}<span>Những từ bạn từng trả lời sai sẽ xuất hiện ở đây.</span></div>`;
    return;
  }

  const table = document.createElement("table");
  table.innerHTML = "<thead><tr><th>Chữ Hán</th><th>Pinyin</th><th>Nghĩa tiếng Việt</th><th>Số lần sai</th></tr></thead>";
  const rows = table.createTBody();
  for (const { word, wrong } of mistakes) {
    const row = rows.insertRow();
    row.insertCell().textContent = word.hanzi;
    row.cells[0].lang = "zh-Hans";
    row.insertCell().textContent = word.pinyin;
    row.insertCell().textContent = word.meaning;
    row.insertCell().textContent = number(wrong);
  }
  list.append(table);
}

function render() {
  renderLevels();
  for (const [route, id] of pages) element(id).hidden = route !== page;
  for (const link of document.querySelectorAll("[data-page]")) {
    if (link.dataset.page === page) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (page === practicePage) {
    renderPractice();
    renderSummary();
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
  if (!matchMedia("(pointer: coarse)").matches) focusAnswer();
}

document.querySelectorAll("[data-icon]").forEach((span) => { span.innerHTML = icon(span.dataset.icon); });
text("total-words", `${number(levels.reduce((sum, level) => sum + dataset[level].length, 0))} từ vựng`);
element("levels").innerHTML = levels.map((level) =>
  `<button class="level" type="button" data-level="${level}" aria-pressed="false"><span class="level-index" aria-hidden="true">${level}</span><span class="level-copy"><strong>HSK ${level}</strong><small>${number(dataset[level].length)} từ</small></span><span class="level-check">${icon("check")}</span></button>`
).join("");

element("levels").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-level]");
  if (!button || state.level === button.dataset.level) return;
  state.level = button.dataset.level;
  levelData();
  clearAnswer();
  save();
  render();
  focusAnswer();
});

element("direction").value = state.direction;
element("direction").addEventListener("change", (event) => {
  state.direction = event.target.value;
  clearAnswer();
  save();
  renderPractice();
  focusAnswer();
});

element("hint").addEventListener("click", () => {
  const word = currentWord();
  const hint = element("hint");
  if (hint.getAttribute("aria-expanded") === "true") {
    hint.setAttribute("aria-expanded", "false");
    element("message").hidden = true;
    return;
  }
  const answer = state.direction === "zh" ? word.meaning : word.pinyin;
  element("answer").setAttribute("aria-invalid", "false");
  writeMessage("hint", ["Gợi ý bắt đầu bằng ", { value: Array.from(answer)[0] }, ` · ${word.type || (state.direction === "zh" ? "nghĩa tiếng Việt" : "Pinyin")}`]);
});

element("skip").addEventListener("click", () => {
  const queue = activeQueue();
  if (queue.length < 2) return;
  queue.push(queue.shift());
  clearAnswer();
  save();
  renderPractice();
  renderSummary();
  focusAnswer();
});

element("answer").addEventListener("input", () => {
  if (element("message").dataset.kind !== "empty") return;
  element("message").hidden = true;
  element("answer").setAttribute("aria-invalid", "false");
});

element("answer-form").addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.isComposing || event.keyCode === 229 || event.repeat)) event.preventDefault();
});

element("answer-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = element("answer");
  const word = currentWord();
  if (!word) return;
  const value = input.value.trim();
  if (!value) {
    writeMessage("empty", ["Hãy nhập câu trả lời."]);
    input.setAttribute("aria-invalid", "true");
    focusAnswer();
    return;
  }

  const correct = matchesAnswer(value, word);
  const data = levelData();
  const record = data.records[word.id] ??= { correct: 0, wrong: 0, lastCorrect: false };
  record[correct ? "correct" : "wrong"]++;
  record.lastCorrect = correct;

  const position = data.queue.indexOf(word.id);
  if (position !== -1) data.queue.splice(position, 1);
  if (!correct) data.queue.push(word.id);
  if (data.review) {
    data.review.queue.shift();
    if (!correct) data.review.queue.push(word.id);
  }

  save();
  clearAnswer();
  renderPractice();
  if (!currentWord()) {
    element("restart").focus();
  } else if (correct) {
    writeMessage("correct", ["Chính xác! ", { value: word.hanzi, lang: "zh-Hans" }, ` · ${word.pinyin}`]);
  } else {
    writeMessage("wrong", [
      "Đáp án của câu vừa rồi là ",
      { value: word.hanzi, lang: "zh-Hans" },
      ` · ${word.pinyin} · ${word.meaning}. Từ này đã được đưa về cuối hàng đợi.`
    ]);
  }
  focusAnswer();
  renderSummary();
});

element("review-words").addEventListener("click", () => {
  const queue = historicalMistakes().map(({ word }) => word.id);
  if (!queue.length) return;
  levelData().review = { queue: shuffleQueue(queue), total: queue.length };
  clearAnswer();
  save();
  location.hash = practicePage;
});

element("restart").addEventListener("click", () => {
  const data = levelData();
  if (data.review) data.review = null;
  else data.queue = shuffledLevelQueue(state.level);
  clearAnswer();
  save();
  render();
  focusAnswer();
});

window.addEventListener("hashchange", updatePage);
levelData();
save();
updatePage();
