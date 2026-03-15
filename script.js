const wordPoolBase = [
  "the","a","and","to","of","in","on","with","for","from","by","about","as",
  "time","night","morning","river","forest","city","street","light","wind",
  "quiet","bright","gentle","soft","steady","quick","calm","clear","golden",
  "people","voice","story","moment","path","road","train","window","sound",
  "dream","memory","future","past","present","cloud","rain","shadow","glow",
  "garden","stone","paper","coffee","music","silence","stars","lantern",
  "walk","turn","pause","listen","smile","wonder","follow","return","build",
  "carry","learn","focus","create","travel","breathe","notice","begin"
];

const wordPoolHard = [
  "whispered","shimmering","unfamiliar","permission","landscape","resilient",
  "curiosity","alignment","fragmented","observation","persistence","delicate",
  "midnight","footsteps","lighthouse","afterglow","imagination","compass",
  "reflection","architecture","horizon","momentum","treasured","distance"
];

const sentenceEl = document.getElementById("sentence");
const inputEl = document.getElementById("typingInput");
const timerEl = document.getElementById("timer");
const wpmEl = document.getElementById("wpm");
const accuracyEl = document.getElementById("accuracy");
const restartBtn = document.getElementById("restartBtn");
const startBtn = document.getElementById("startBtn");
const progressBar = document.getElementById("progressBar");
const finalStats = document.getElementById("finalStats");
const bestWpmEl = document.getElementById("bestWpm");
const themeToggle = document.getElementById("themeToggle");
const confettiCanvas = document.getElementById("confetti");
const difficultyEl = document.getElementById("difficulty");
const wordModeEl = document.getElementById("wordMode");
const countdownToggle = document.getElementById("countdownToggle");
const countdownEl = document.getElementById("countdown");
const timeModeEl = document.getElementById("timeMode");
const historyChart = document.getElementById("historyChart");
const historyList = document.getElementById("historyList");

let timer = null;
let startTime = null;
let currentSentence = "";
let isCompleted = false;
let totalTyped = 0;
let correctTyped = 0;
let bestWpm = Number(localStorage.getItem("bestWpm")) || 0;
let isCountingDown = false;
let hasCountedDown = false;
let wordIndex = 0;
let typedWords = [];
let timeLimit = 30;
let history = JSON.parse(localStorage.getItem("history") || "[]");
let hasStarted = false;
let elapsedSeconds = 0;

const ctx = confettiCanvas.getContext("2d");
let confettiPieces = [];

const difficultyMap = {
  easy: { min: 40, max: 80 },
  medium: { min: 80, max: 140 },
  hard: { min: 140, max: 220 }
};

function setTheme(isDark) {
  document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
  localStorage.setItem("theme", isDark ? "dark" : "light");
}

function loadTheme() {
  const stored = localStorage.getItem("theme");
  const isDark = stored === "dark";
  themeToggle.checked = isDark;
  setTheme(isDark);
}

function getDifficultyRange() {
  return difficultyMap[difficultyEl.value] || difficultyMap.medium;
}

function getTargetWordCount() {
  const base = timeLimit === 0 ? 120 : Math.max(20, Math.round(timeLimit * 2.6));
  const variance = Math.round(base * 0.2);
  const min = Math.max(20, base - variance);
  const max = base + variance;
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickWord(pool) {
  return pool[Math.floor(Math.random() * pool.length)];
}

function generatePassage() {
  const count = getTargetWordCount();
  const isHard = difficultyEl.value === "hard";
  const pool = isHard ? wordPoolBase.concat(wordPoolHard) : wordPoolBase;
  const words = [];
  let sentenceStart = true;
  let nextPunct = 8 + Math.floor(Math.random() * 6);

  for (let i = 0; i < count; i++) {
    let word = pickWord(pool);
    if (sentenceStart) {
      word = word.charAt(0).toUpperCase() + word.slice(1);
      sentenceStart = false;
    }

    words.push(word);

    if ((i + 1) % nextPunct === 0) {
      const mark = isHard && Math.random() > 0.6 ? "," : ".";
      words[words.length - 1] += mark;
      if (mark === ".") sentenceStart = true;
      nextPunct = 7 + Math.floor(Math.random() * 6);
    }
  }

  return words.join(" ");
}

function appendPassage(extraWords = 40) {
  const isHard = difficultyEl.value === "hard";
  const pool = isHard ? wordPoolBase.concat(wordPoolHard) : wordPoolBase;
  const words = [];
  let sentenceStart = currentSentence.endsWith(".") || currentSentence.endsWith("?");
  let nextPunct = 7 + Math.floor(Math.random() * 6);

  for (let i = 0; i < extraWords; i++) {
    let word = pickWord(pool);
    if (sentenceStart) {
      word = word.charAt(0).toUpperCase() + word.slice(1);
      sentenceStart = false;
    }
    words.push(word);

    if ((i + 1) % nextPunct === 0) {
      const mark = isHard && Math.random() > 0.6 ? "," : ".";
      words[words.length - 1] += mark;
      if (mark === ".") sentenceStart = true;
      nextPunct = 7 + Math.floor(Math.random() * 6);
    }
  }

  const extraText = " " + words.join(" ");
  const startIndex = currentSentence.length;
  currentSentence += extraText;
  createSpansForText(extraText, startIndex);
}
function createSpansForText(text, startIndex) {
  text.split("").forEach((char, offset) => {
    const span = document.createElement("span");
    span.textContent = char;
    if (startIndex + offset === 0) span.classList.add("current");
    sentenceEl.appendChild(span);
  });
}

function renderSentence() {
  sentenceEl.innerHTML = "";
  createSpansForText(currentSentence, 0);
}

function resetStats() {
  clearInterval(timer);
  timer = null;
  startTime = null;
  isCompleted = false;
  isCountingDown = false;
  hasCountedDown = false;
  wordIndex = 0;
  typedWords = [];
  totalTyped = 0;
  correctTyped = 0;
  elapsedSeconds = 0;
  timerEl.textContent = timeLimit > 0 ? `${timeLimit.toFixed(1)}s` : "0.0s";
  wpmEl.textContent = "0";
  accuracyEl.textContent = "100%";
  progressBar.style.width = "0%";
  finalStats.textContent = "";
  inputEl.disabled = true;
  inputEl.value = "";
  hasStarted = false;
}

function startTimer() {
  if (timer || isCountingDown || !hasStarted) return;
  startTime = Date.now();
  timer = setInterval(() => {
    const elapsed = (Date.now() - startTime) / 1000;
    elapsedSeconds = elapsed;
    const displayTime = timeLimit > 0 ? Math.max(0, timeLimit - elapsed) : elapsed;
    timerEl.textContent = `${displayTime.toFixed(1)}s`;
    updateWpmAccuracy(elapsed);
    if (timeLimit > 0 && elapsed >= timeLimit) {
      finishTest(elapsed);
    }
  }, 100);
}

function updateWpmAccuracy(elapsedSeconds) {
  const minutes = elapsedSeconds / 60;
  const wpm = minutes > 0 ? (totalTyped / 5) / minutes : 0;
  const accuracy = totalTyped > 0 ? (correctTyped / totalTyped) * 100 : 100;
  wpmEl.textContent = Math.max(0, Math.round(wpm));
  accuracyEl.textContent = `${Math.max(0, Math.min(100, accuracy)).toFixed(0)}%`;
}

function updateProgress(currentIndex) {
  if (timeLimit > 0) {
    const progress = Math.min(100, (elapsedSeconds / timeLimit) * 100);
    progressBar.style.width = `${progress}%`;
  } else {
    const progress = (currentIndex / currentSentence.length) * 100;
    progressBar.style.width = `${progress}%`;
  }
}

function finishTest(elapsedSeconds) {
  isCompleted = true;
  clearInterval(timer);
  timer = null;
  inputEl.disabled = true;

  const minutes = elapsedSeconds / 60;
  const finalWpm = minutes > 0 ? (totalTyped / 5) / minutes : 0;
  const finalAccuracy = totalTyped > 0 ? (correctTyped / totalTyped) * 100 : 100;

  if (finalWpm > bestWpm) {
    bestWpm = Math.round(finalWpm);
    localStorage.setItem("bestWpm", bestWpm);
    bestWpmEl.textContent = bestWpm;
  }

  finalStats.textContent = `Finished! WPM: ${Math.round(finalWpm)} | Accuracy: ${finalAccuracy.toFixed(0)}%`;
  launchConfetti();
  saveHistory(Math.round(finalWpm), Number(finalAccuracy.toFixed(0)), elapsedSeconds);
}

function renderBestWpm() {
  bestWpmEl.textContent = bestWpm ? String(bestWpm) : "—";
}

function setCurrentChar(index) {
  const sentenceChars = sentenceEl.querySelectorAll("span");
  sentenceChars.forEach(span => span.classList.remove("current"));
  if (sentenceChars[index]) sentenceChars[index].classList.add("current");
}

function dimNonCurrentWords() {
  const sentenceChars = sentenceEl.querySelectorAll("span");
  const words = currentSentence.split(/\s+/);
  let cursor = 0;

  words.forEach((word, idx) => {
    const start = cursor;
    const end = cursor + word.length;
    for (let i = start; i < end; i++) {
      if (sentenceChars[i]) {
        sentenceChars[i].classList.toggle("dim", idx !== wordIndex);
      }
    }
    cursor = end + 1; // account for space
  });
}

function clearDim() {
  sentenceEl.querySelectorAll("span").forEach((span) => {
    span.classList.remove("dim");
  });
}

function updateSentenceDisplay(typed) {
  const sentenceChars = sentenceEl.querySelectorAll("span");
  totalTyped = typed.length;
  correctTyped = 0;

  sentenceChars.forEach((span, index) => {
    const typedChar = typed[index];

    span.classList.remove("correct", "incorrect", "current");

    if (typedChar == null) {
      // Untyped characters
    } else if (typedChar === span.textContent) {
      span.classList.add("correct");
      correctTyped += 1;
    } else {
      span.classList.add("incorrect");
    }
  });

  const currentIndex = Math.min(typed.length, sentenceChars.length - 1);
  setCurrentChar(currentIndex);
  updateProgress(typed.length);
}

function applyWordModeDisplay() {
  if (!wordModeEl.checked) {
    clearDim();
    return;
  }
  dimNonCurrentWords();
}

function updateWordModeStats(currentWordTyped) {
  const words = currentSentence.split(/\s+/);
  const lockedTyped = typedWords.join(" ");
  const lockedLength = lockedTyped.length;
  const separator = typedWords.length ? 1 : 0;

  totalTyped = lockedLength + separator + currentWordTyped.length;
  correctTyped = 0;

  words.forEach((word, idx) => {
    const attempted = typedWords[idx];
    if (!attempted) return;
    for (let i = 0; i < word.length; i++) {
      if (attempted[i] === word[i]) correctTyped += 1;
    }
  });

  const currentWord = words[wordIndex] || "";
  for (let i = 0; i < Math.min(currentWordTyped.length, currentWord.length); i++) {
    if (currentWordTyped[i] === currentWord[i]) correctTyped += 1;
  }
}

function markWordResult(word, typedWord, wordStartIndex) {
  const sentenceChars = sentenceEl.querySelectorAll("span");
  for (let i = 0; i < word.length; i++) {
    const span = sentenceChars[wordStartIndex + i];
    if (!span) continue;
    span.classList.remove("correct", "incorrect");
    if (typedWord && typedWord[i] === word[i]) {
      span.classList.add("correct");
    } else {
      span.classList.add("incorrect");
    }
  }
}

function getWordStartIndex(wordIdx) {
  const words = currentSentence.split(/\s+/);
  let index = 0;
  for (let i = 0; i < wordIdx; i++) {
    index += words[i].length + 1;
  }
  return index;
}

function advanceWord() {
  const words = currentSentence.split(/\s+/);
  const currentWord = words[wordIndex] || "";
  const typedWord = inputEl.value.trim();

  if (!currentWord) return;

  typedWords[wordIndex] = typedWord;
  const wordStart = getWordStartIndex(wordIndex);
  markWordResult(currentWord, typedWord, wordStart);
  updateProgress(Math.min(totalTyped, currentSentence.length));

  wordIndex += 1;
  inputEl.value = "";

  if (wordIndex >= words.length) {
    if (timeLimit === 0) {
      const elapsedSeconds = startTime ? (Date.now() - startTime) / 1000 : 0;
      finishTest(elapsedSeconds);
    } else {
      appendPassage(40);
      setCurrentChar(getWordStartIndex(wordIndex));
      dimNonCurrentWords();
    }
  } else {
    setCurrentChar(getWordStartIndex(wordIndex));
    dimNonCurrentWords();
  }
}

function handleTypingDefault() {
  if (isCompleted) return;
  if (!hasStarted) return;

  startTimer();

  const typed = inputEl.value;
  updateSentenceDisplay(typed);

  const elapsedSeconds = startTime ? (Date.now() - startTime) / 1000 : 0;
  updateWpmAccuracy(elapsedSeconds);

  if (timeLimit === 0 && typed.length >= currentSentence.length) {
    finishTest(elapsedSeconds);
  }
  if (timeLimit > 0 && typed.length >= currentSentence.length - 10) {
    appendPassage(50);
  }
}

function handleTypingWordMode() {
  if (isCompleted) return;
  if (!hasStarted) return;

  startTimer();

  const currentWordTyped = inputEl.value;
  const words = currentSentence.split(/\s+/);
  const currentWord = words[wordIndex] || "";
  const wordStart = getWordStartIndex(wordIndex);
  const sentenceChars = sentenceEl.querySelectorAll("span");

  for (let i = 0; i < currentWord.length; i++) {
    const span = sentenceChars[wordStart + i];
    if (!span) continue;
    span.classList.remove("correct", "incorrect");
    if (currentWordTyped[i] == null) continue;
    if (currentWordTyped[i] === currentWord[i]) {
      span.classList.add("correct");
    } else {
      span.classList.add("incorrect");
    }
  }

  updateWordModeStats(currentWordTyped);
  updateWpmAccuracy(startTime ? (Date.now() - startTime) / 1000 : 0);
  setCurrentChar(wordStart + currentWordTyped.length);
  updateProgress(Math.min(totalTyped, currentSentence.length));
  applyWordModeDisplay();
}

function handleTyping() {
  if (isCompleted) return;
  if (!hasStarted) return;
  if (wordModeEl.checked) {
    handleTypingWordMode();
  } else {
    handleTypingDefault();
  }
}

function handleWordModeKeys(event) {
  if (!wordModeEl.checked || isCompleted) return;

  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    advanceWord();
  }
}

function resizeCanvas() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}

function launchConfetti() {
  resizeCanvas();
  confettiPieces = Array.from({ length: 120 }, () => ({
    x: Math.random() * confettiCanvas.width,
    y: -10,
    size: 6 + Math.random() * 6,
    speed: 2 + Math.random() * 3,
    tilt: Math.random() * 2,
    color: `hsl(${Math.random() * 360}, 80%, 60%)`
  }));

  let frames = 0;
  const animate = () => {
    frames += 1;
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    confettiPieces.forEach((p) => {
      p.y += p.speed;
      p.x += Math.sin(p.y / 30) * p.tilt;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    });

    confettiPieces = confettiPieces.filter(p => p.y < confettiCanvas.height + 20);
    if (frames < 180 && confettiPieces.length) {
      requestAnimationFrame(animate);
    }
  };

  requestAnimationFrame(animate);
}

function showCountdown() {
  if (!countdownToggle.checked || isCountingDown) return Promise.resolve();

  isCountingDown = true;
  countdownEl.classList.add("show");
  inputEl.disabled = true;

  return new Promise((resolve) => {
    let count = 3;
    countdownEl.textContent = count;
    const interval = setInterval(() => {
      count -= 1;
      if (count > 0) {
        countdownEl.textContent = count;
      } else {
        clearInterval(interval);
        countdownEl.classList.remove("show");
        countdownEl.textContent = "";
        inputEl.disabled = false;
        inputEl.focus();
        isCountingDown = false;
        hasCountedDown = true;
        resolve();
      }
    }, 800);
  });
}

async function startTest() {
  if (hasStarted) return;
  hasStarted = true;
  inputEl.disabled = false;
  inputEl.value = "";
  inputEl.focus();
  if (countdownToggle.checked && !hasCountedDown) {
    await showCountdown();
  }
}
async function restart() {
  timeLimit = Number(timeModeEl.value);
  currentSentence = generatePassage();
  renderSentence();
  resetStats();
  renderBestWpm();
  applyWordModeDisplay();
}

restartBtn.addEventListener("click", restart);
startBtn.addEventListener("click", startTest);
inputEl.addEventListener("input", handleTyping);
inputEl.addEventListener("keydown", handleWordModeKeys);
window.addEventListener("resize", resizeCanvas);

difficultyEl.addEventListener("change", restart);
timeModeEl.addEventListener("change", restart);
wordModeEl.addEventListener("change", () => {
  resetStats();
  applyWordModeDisplay();
});

countdownToggle.addEventListener("change", () => {
  if (hasStarted) inputEl.focus();
});

themeToggle.addEventListener("change", (e) => {
  setTheme(e.target.checked);
});

loadTheme();
restart();

function saveHistory(wpm, accuracy, elapsedSeconds) {
  const entry = {
    date: new Date().toLocaleString(),
    wpm,
    accuracy,
    time: timeLimit > 0 ? `${timeLimit}s` : `${elapsedSeconds.toFixed(1)}s`,
    mode: wordModeEl.checked ? "Word" : "Full"
  };
  history.unshift(entry);
  history = history.slice(0, 10);
  localStorage.setItem("history", JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  historyList.innerHTML = "";
  if (!history.length) {
    historyList.innerHTML = `<div class="history__item">No runs yet.</div>`;
    renderChart([]);
    return;
  }

  history.forEach((h) => {
    const div = document.createElement("div");
    div.className = "history__item";
    div.innerHTML = `<strong>${h.wpm} WPM</strong> · ${h.accuracy}%<br>${h.time} · ${h.mode}<br><span class="muted">${h.date}</span>`;
    historyList.appendChild(div);
  });
  renderChart(history.map(h => h.wpm).reverse());
}

function renderChart(values) {
  const ctxChart = historyChart.getContext("2d");
  const width = historyChart.width = historyChart.clientWidth;
  const height = historyChart.height = 180;
  ctxChart.clearRect(0, 0, width, height);

  if (!values.length) return;

  const max = Math.max(...values, 10);
  const barWidth = width / values.length;

  values.forEach((v, i) => {
    const barHeight = (v / max) * (height - 20);
    const x = i * barWidth + 6;
    const y = height - barHeight - 10;
    ctxChart.fillStyle = "rgba(37, 99, 235, 0.8)";
    ctxChart.fillRect(x, y, barWidth - 12, barHeight);
  });
}

window.addEventListener("resize", () => renderChart(history.map(h => h.wpm).reverse()));
renderHistory();

























