"use strict";

// Словарь легко расширить: добавьте объект с теми же полями.
const WORDS = [
  { word: "берёза", missingIndex: 1, hint: "Дерево с белым стволом.", guardian: "Белка", emoji: "🐿️" },
  { word: "ворона", missingIndex: 1, hint: "Чёрная птица, которая каркает.", guardian: "Сова", emoji: "🦉" },
  { word: "корова", missingIndex: 1, hint: "Домашнее животное, даёт молоко.", guardian: "Ёжик", emoji: "🦔" },
  { word: "молоко", missingIndex: 1, hint: "Белый полезный напиток.", guardian: "Зайчонок", emoji: "🐰" },
  { word: "собака", missingIndex: 1, hint: "Верный домашний питомец.", guardian: "Лисёнок", emoji: "🦊" },
  { word: "заяц", missingIndex: 1, hint: "Быстрый зверёк с длинными ушами.", guardian: "Белка", emoji: "🐿️" },
  { word: "лисица", missingIndex: 1, hint: "Рыжая лесная охотница.", guardian: "Сова", emoji: "🦉" },
  { word: "медведь", missingIndex: 1, hint: "Большой хозяин леса.", guardian: "Ёжик", emoji: "🦔" },
  { word: "тетрадь", missingIndex: 1, hint: "В ней пишут в школе.", guardian: "Зайчонок", emoji: "🐰" },
  { word: "карандаш", missingIndex: 1, hint: "Им рисуют и пишут.", guardian: "Лисёнок", emoji: "🦊" },
  { word: "девочка", missingIndex: 1, hint: "Ученица в школе.", guardian: "Белка", emoji: "🐿️" },
  { word: "мальчик", missingIndex: 1, hint: "Ученик в школе.", guardian: "Сова", emoji: "🦉" },
  { word: "работа", missingIndex: 1, hint: "Дело, которое нужно выполнить.", guardian: "Ёжик", emoji: "🦔" },
  { word: "ребята", missingIndex: 1, hint: "Дети, друзья.", guardian: "Зайчонок", emoji: "🐰" },
  { word: "язык", missingIndex: 1, hint: "На нём разговаривают.", guardian: "Лисёнок", emoji: "🦊" },
  { word: "Россия", missingIndex: 1, hint: "Наша страна.", guardian: "Белка", emoji: "🐿️" }
];

const ROUND_LENGTH = 8;
const MODES = ["choice", "build", "type"];
const DECORATIONS = ["🌿", "🌼", "🍓", "🍄", "🌰", "🪻"];
const DISTRACTOR_LETTERS = ["а", "о", "е", "и", "я", "у", "б", "в", "д", "к", "л", "м", "н", "п", "р", "с", "т"];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const app = document.querySelector("#app");

const state = {
  roundWords: [],
  currentIndex: 0,
  score: 0,
  attempts: 0,
  hintsUsed: 0,
  previousModes: [],
  decorations: [],
  mode: "choice",
  selectedLetters: [],
  locked: false,
  modePool: [],
  hintShown: false
};

function createElement(tag, options = {}) {
  const element = document.createElement(tag);
  if (options.className) element.className = options.className;
  if (options.text !== undefined) element.textContent = options.text;
  if (options.type) element.type = options.type;
  if (options.id) element.id = options.id;
  if (options.attributes) {
    Object.entries(options.attributes).forEach(([name, value]) => element.setAttribute(name, value));
  }
  return element;
}

function shuffle(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[randomIndex]] = [copy[randomIndex], copy[index]];
  }
  return copy;
}

function getBestScore() {
  try { return Number(localStorage.getItem("forestWordGuardians.bestScore")) || 0; } catch { return 0; }
}

function saveBestScore() {
  const bestScore = Math.max(getBestScore(), state.score);
  try { localStorage.setItem("forestWordGuardians.bestScore", String(bestScore)); } catch { /* Игра остаётся рабочей без localStorage. */ }
  return bestScore;
}

function missingWord(word) {
  return `${word.word.slice(0, word.missingIndex)}_${word.word.slice(word.missingIndex + 1)}`;
}

function getCurrentWord() { return state.roundWords[state.currentIndex]; }

function guardianLine(word) {
  const lines = {
    Белка: "Поможешь мне вспомнить это слово?",
    Сова: "Найди букву, которая спряталась.",
    Ёжик: "Давай соберём слово по буквам!",
    Зайчонок: "Вместе у нас всё получится!",
    Лисёнок: "Проверим твою зоркую память!"
  };
  return lines[word.guardian] || "Помоги лесу вернуть потерянную букву.";
}

function renderScene() {
  const scene = createElement("div", { className: "scene", attributes: { "aria-hidden": "true" } });
  ["sun", "cloud", "tree tree-one", "tree tree-two", "tree tree-three", "bush bush-left", "bush bush-right", "path", "grass"].forEach((className) => {
    scene.append(createElement("div", { className }));
  });
  return scene;
}

function renderStartScreen() {
  app.replaceChildren();
  const page = createElement("section", { className: "page start-page", attributes: { "aria-labelledby": "game-title" } });
  const brand = createElement("header", { className: "brand" });
  brand.append(
    createElement("p", { className: "eyebrow", text: "Спокойная прогулка для тренировки памяти" }),
    createElement("h1", { id: "game-title", text: "Лесные хранители слов" }),
    createElement("p", { className: "lead", text: "Помоги жителям волшебного леса вернуть потерянные буквы" })
  );
  const actions = createElement("div", { className: "start-actions" });
  const startButton = createElement("button", { className: "primary", text: "Начать прогулку", type: "button" });
  startButton.addEventListener("click", startGame);
  const howTo = createElement("details", { className: "how-to" });
  howTo.append(createElement("summary", { text: "Как играть" }));
  const steps = createElement("ol");
  ["Прочитай слово с пропущенной буквой и подсказку.", "Выбери букву, собери или напиши слово.", "За каждое слово лес получит новое украшение!"].forEach((step) => steps.append(createElement("li", { text: step })));
  howTo.append(steps);
  actions.append(startButton);
  const bestScore = getBestScore();
  page.append(brand, renderScene(), actions);
  if (bestScore) page.append(createElement("p", { className: "best-score", text: `Твой лучший результат: ${bestScore} украшений` }));
  page.append(howTo);
  app.append(page);
  startButton.focus();
}

function startGame() {
  state.roundWords = shuffle(WORDS).slice(0, ROUND_LENGTH);
  state.currentIndex = 0;
  state.score = 0;
  state.attempts = 0;
  state.hintsUsed = 0;
  state.previousModes = [];
  state.decorations = [];
  state.locked = false;
  state.hintShown = false;
  // В пуле есть все режимы, поэтому за прогулку каждый встретится как минимум дважды.
  state.modePool = shuffle([...MODES, ...MODES, ...shuffle(MODES)]).slice(0, ROUND_LENGTH);
  renderQuestion();
}

function chooseTaskMode() {
  const lastTwo = state.previousModes.slice(-2);
  const forbidden = lastTwo.length === 2 && lastTwo[0] === lastTwo[1] ? lastTwo[0] : null;
  let candidateIndex = state.modePool.findIndex((mode) => mode !== forbidden);
  if (candidateIndex === -1) candidateIndex = 0;
  const [mode] = state.modePool.splice(candidateIndex, 1);
  state.previousModes.push(mode);
  return mode;
}

function createForestStrip() {
  const forest = createElement("section", { className: "forest-strip", attributes: { "aria-label": "Поляна с собранными украшениями" } });
  ["tree tree-one", "tree tree-two", "tree tree-three", "bush bush-left", "bush bush-right", "grass"].forEach((className) => forest.append(createElement("div", { className, attributes: { "aria-hidden": "true" } })));
  renderForest(forest);
  return forest;
}

function renderForest(target = document.querySelector(".forest-strip")) {
  if (!target) return;
  target.querySelectorAll(".decoration").forEach((item) => item.remove());
  state.decorations.forEach((decoration, index) => {
    const item = createElement("span", { className: "decoration", text: decoration.emoji, attributes: { "aria-label": decoration.label, role: "img" } });
    item.style.left = `${decoration.left}%`;
    item.style.bottom = `${decoration.bottom}%`;
    item.style.animationDelay = `${index * 35}ms`;
    target.append(item);
  });
}

function renderQuestion() {
  if (state.currentIndex >= ROUND_LENGTH) { finishGame(); return; }
  state.attempts = 0;
  state.hintShown = false;
  state.selectedLetters = [];
  state.locked = false;
  state.mode = chooseTaskMode();
  const word = getCurrentWord();
  app.replaceChildren();

  const page = createElement("section", { className: "page game-page", attributes: { "aria-labelledby": "question-heading" } });
  const header = createElement("header", { className: "game-header" });
  const menuButton = createElement("button", { className: "quiet", text: "В меню", type: "button" });
  menuButton.addEventListener("click", renderStartScreen);
  const score = createElement("p", { className: "score", text: `Украшения леса: ${state.score}`, attributes: { id: "score" } });
  header.append(menuButton, score);

  const progressArea = createElement("section", { className: "progress-area", attributes: { "aria-label": "Прогресс прогулки" } });
  progressArea.append(createElement("p", { className: "progress-label", text: `Слово ${state.currentIndex + 1} из ${ROUND_LENGTH}` }));
  const progressTrack = createElement("div", { className: "progress-track", attributes: { role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(ROUND_LENGTH), "aria-valuenow": String(state.currentIndex), "aria-label": `Выполнено ${state.currentIndex} из ${ROUND_LENGTH} слов` } });
  const progressFill = createElement("div", { className: "progress-fill" });
  progressFill.style.width = `${(state.currentIndex / ROUND_LENGTH) * 100}%`;
  progressTrack.append(progressFill);
  progressArea.append(progressTrack);

  const guardian = createElement("section", { className: "guardian-card" });
  guardian.append(createElement("div", { className: "guardian-emoji", text: word.emoji, attributes: { "aria-hidden": "true" } }));
  const guardianText = createElement("div");
  guardianText.append(createElement("p", { className: "guardian-name", text: word.guardian }), createElement("p", { className: "guardian-speech", text: guardianLine(word) }));
  guardian.append(guardianText);

  const task = createElement("section", { className: "task-card" });
  const label = { choice: "Выбери потерянную букву", build: "Собери слово из букв", type: "Напиши слово целиком" }[state.mode];
  task.append(createElement("p", { className: "task-label", text: label }));
  const heading = createElement("h2", { id: "question-heading", className: "task-word", text: state.mode === "build" ? "Собери слово" : missingWord(word) });
  task.append(heading, createElement("p", { className: "meaning", text: word.hint }));
  const controls = createElement("div", { className: "task-controls" });
  task.append(controls);
  const feedback = createElement("p", { className: "feedback", attributes: { id: "feedback", role: "status", "aria-live": "polite" } });
  task.append(feedback);

  page.append(header, progressArea, guardian, task, createForestStrip());
  app.append(page);
  if (state.mode === "choice") renderChoiceMode(controls, word);
  if (state.mode === "build") renderBuildMode(controls, word);
  if (state.mode === "type") renderTypeMode(controls, word);
  requestAnimationFrame(() => {
    const firstControl = document.querySelector(".task-controls button, .task-controls input");
    if (firstControl) firstControl.focus();
  });
}

function renderChoiceMode(container, word) {
  const correct = word.word[word.missingIndex].toLowerCase();
  const alternatives = shuffle(DISTRACTOR_LETTERS.filter((letter) => letter !== correct)).slice(0, 2);
  const options = createElement("div", { className: "letter-options" });
  shuffle([correct, ...alternatives]).forEach((letter) => {
    const button = createElement("button", { className: "letter-option", text: letter, type: "button", attributes: { "aria-label": `Буква ${letter}` } });
    button.addEventListener("click", () => checkAnswer(letter, button));
    options.append(button);
  });
  container.append(options);
}

function renderBuildMode(container, word) {
  const slots = createElement("div", { className: "word-slots", attributes: { "aria-label": `Слово из ${word.word.length} букв` } });
  word.word.split("").forEach(() => slots.append(createElement("span", { className: "word-slot", text: "", attributes: { "aria-hidden": "true" } })));
  const bank = createElement("div", { className: "letter-bank", attributes: { "aria-label": "Буквы для сборки слова" } });
  shuffle(word.word.split("")).forEach((letter, index) => {
    const tile = createElement("button", { className: "letter-tile", text: letter, type: "button", attributes: { "aria-label": `Буква ${letter}` } });
    tile.dataset.tileIndex = String(index);
    tile.addEventListener("click", () => {
      if (state.locked) return;
      state.selectedLetters.push({ letter, tile });
      tile.disabled = true;
      updateWordSlots();
      if (state.selectedLetters.length === word.word.length) checkAnswer(state.selectedLetters.map((item) => item.letter).join(""));
    });
    bank.append(tile);
  });
  const deleteButton = createElement("button", { className: "delete-button secondary", text: "Стереть последнюю букву", type: "button" });
  deleteButton.addEventListener("click", () => {
    if (state.locked) return;
    const removed = state.selectedLetters.pop();
    if (removed) removed.tile.disabled = false;
    updateWordSlots();
  });
  container.append(slots, bank, deleteButton);
}

function updateWordSlots() {
  document.querySelectorAll(".word-slot").forEach((slot, index) => { slot.textContent = state.selectedLetters[index]?.letter || ""; });
}

function renderTypeMode(container) {
  const form = createElement("form", { className: "answer-form" });
  const label = createElement("label", { className: "sr-only", text: "Полный ответ", attributes: { for: "word-input" } });
  const input = createElement("input", { className: "answer-input", attributes: { id: "word-input", type: "text", autocomplete: "off", autocapitalize: "none", spellcheck: "false", maxlength: "20", placeholder: "Напиши слово", "aria-label": "Полный ответ" } });
  const submit = createElement("button", { className: "primary", text: "Проверить", type: "submit" });
  form.addEventListener("submit", (event) => { event.preventDefault(); checkAnswer(input.value, input); });
  form.append(label, input, submit);
  container.append(form);
  requestAnimationFrame(() => input.focus());
}

function normalize(answer) { return String(answer).trim().toLocaleLowerCase("ru"); }

function checkAnswer(answer, sourceButton) {
  if (state.locked) return;
  const word = getCurrentWord();
  const expected = state.mode === "choice" ? word.word[word.missingIndex].toLowerCase() : word.word;
  if (normalize(answer) === normalize(expected)) handleCorrectAnswer();
  else handleIncorrectAnswer(sourceButton);
}

function setFeedback(message, kind) {
  const feedback = document.querySelector("#feedback");
  if (!feedback) return;
  feedback.className = `feedback ${kind}`;
  feedback.textContent = message;
}

function showHint() {
  const word = getCurrentWord();
  const currentHint = document.querySelector(".hint-box");
  if (currentHint) return;
  const hint = createElement("p", { className: "hint-box", text: `Подсказка: в пропуске буква «${word.word[word.missingIndex]}».` });
  document.querySelector(".task-card").insertBefore(hint, document.querySelector("#feedback"));
}

function handleIncorrectAnswer(sourceButton) {
  state.attempts += 1;
  if (state.mode === "choice" && sourceButton) {
    sourceButton.disabled = true;
    sourceButton.classList.add("wrong-choice");
  }
  if (state.mode === "build") {
    state.selectedLetters.forEach((item) => { item.tile.disabled = false; });
    state.selectedLetters = [];
    updateWordSlots();
  }
  setFeedback("Почти получилось. Попробуй ещё раз.", "try-again");
  if (state.attempts >= 2) {
    if (!state.hintShown) {
      state.hintsUsed += 1;
      state.hintShown = true;
    }
    showHint();
    setFeedback("Подсказка уже рядом. Попробуй ещё раз.", "hint");
  }
}

function addDecoration() {
  const itemIndex = state.decorations.length;
  state.decorations.push({
    emoji: DECORATIONS[itemIndex % DECORATIONS.length],
    label: "Украшение леса",
    left: 17 + ((itemIndex * 19 + 11) % 63),
    bottom: 18 + ((itemIndex * 11 + 7) % 24)
  });
}

function handleCorrectAnswer() {
  state.locked = true;
  document.querySelectorAll(".task-controls button, .task-controls input").forEach((element) => { element.disabled = true; });
  const word = getCurrentWord();
  const questionHeading = document.querySelector("#question-heading");
  if (questionHeading) questionHeading.textContent = word.word;
  state.score += 1;
  addDecoration();
  setFeedback(`✓ Верно! Слово «${word.word}» восстановлено.`, "success");
  const score = document.querySelector("#score");
  score.textContent = `Украшения леса: ${state.score}`;
  score.classList.remove("score-pop");
  void score.offsetWidth;
  score.classList.add("score-pop");
  renderForest();
  const delay = reduceMotion ? 0 : 1000;
  window.setTimeout(() => { state.currentIndex += 1; renderQuestion(); }, delay);
}

function finishGame() {
  saveBestScore();
  app.replaceChildren();
  const page = createElement("section", { className: "page finish-page", attributes: { "aria-labelledby": "finish-title" } });
  const card = createElement("section", { className: "finish-card" });
  card.append(
    createElement("p", { className: "eyebrow", text: "🌟 Лес стал ещё красивее" }),
    createElement("h1", { id: "finish-title", text: "Прогулка завершена!" }),
    createElement("p", { text: "Ты помог(ла) лесу засиять!" }),
    createElement("p", { className: "finish-score", text: `Восстановлено слов: ${state.score} из ${ROUND_LENGTH}` }),
    createElement("p", { className: "finish-score", text: `Собрано украшений: ${state.score}` })
  );
  if (state.hintsUsed === 0) card.append(createElement("p", { className: "finish-special", text: "Вот это память! Ты настоящий хранитель слов." }));
  const actions = createElement("div", { className: "finish-actions" });
  const restart = createElement("button", { className: "primary", text: "Новая прогулка", type: "button" });
  restart.addEventListener("click", startGame);
  const menu = createElement("button", { className: "secondary", text: "В главное меню", type: "button" });
  menu.addEventListener("click", renderStartScreen);
  actions.append(restart, menu);
  page.append(card, createForestStrip(), actions);
  app.append(page);
  restart.focus();
}

renderStartScreen();
