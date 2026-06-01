/* ============================================================
   WordleBot — a Wordle solver.
   Enter a guess, tap each tile to mark the color you got
   (gray / yellow / green), press Enter, and the bot computes
   the optimal next guess using information-theory entropy.
   ============================================================ */

const ROWS = 6;
const COLS = 5;

// State values for a tile's feedback color.
const ABSENT = 0;  // gray  — letter not in word
const PRESENT = 1; // yellow — in word, wrong spot
const CORRECT = 2; // green — right spot

// Precomputed best opening guesses (entropy in bits over all answers),
// shown instantly so the bot doesn't have to crunch the full list on load.
const TOP_OPENERS = [
  ["tarse", 5.95], ["soare", 5.89], ["roate", 5.88], ["raise", 5.88],
  ["raile", 5.87], ["slate", 5.86], ["crate", 5.84], ["irate", 5.83],
  ["trace", 5.83], ["arose", 5.82],
];

// ---- Game / solver state ----
let board = [];        // [{letters:[], states:[]}]
let currentRow = 0;
let currentCol = 0;
let possible = ANSWERS.slice();   // candidate answers still consistent
let busy = false;

// ---- DOM ----
const boardEl = document.getElementById("board");
const keyboardEl = document.getElementById("keyboard");
const recWordEl = document.getElementById("rec-word");
const recCountEl = document.getElementById("rec-count");
const recListEl = document.getElementById("rec-list");
const toastEl = document.getElementById("toast-container");

/* ---------------- Pattern logic ---------------- */

// Wordle feedback as a base-3 code (0..242) comparing guess to a candidate answer.
function patternCode(guess, answer) {
  const res = [0, 0, 0, 0, 0];
  const used = [false, false, false, false, false];
  for (let i = 0; i < 5; i++) {
    if (guess[i] === answer[i]) { res[i] = CORRECT; used[i] = true; }
  }
  for (let i = 0; i < 5; i++) {
    if (res[i] === CORRECT) continue;
    for (let j = 0; j < 5; j++) {
      if (!used[j] && answer[j] === guess[i]) { res[i] = PRESENT; used[j] = true; break; }
    }
  }
  return res[0] + res[1] * 3 + res[2] * 9 + res[3] * 27 + res[4] * 81;
}

function statesToCode(states) {
  return states[0] + states[1] * 3 + states[2] * 9 + states[3] * 27 + states[4] * 81;
}

// Information (in bits) a guess yields against the current possible set.
function entropy(guess, set) {
  const counts = new Array(243).fill(0);
  for (let k = 0; k < set.length; k++) counts[patternCode(guess, set[k])]++;
  const n = set.length;
  let h = 0;
  for (let i = 0; i < 243; i++) {
    const c = counts[i];
    if (c) { const p = c / n; h -= p * Math.log2(p); }
  }
  return h;
}

// Rank candidate guesses by expected information. Pool is the curated
// answer list (so suggestions are plausible answers) which keeps this fast.
function bestGuesses(set) {
  const possibleSet = new Set(set);
  const scored = [];
  const pool = ANSWERS;
  for (let i = 0; i < pool.length; i++) {
    const g = pool[i];
    const h = entropy(g, set);
    scored.push([g, h, possibleSet.has(g)]);
  }
  // Higher entropy first; tie-break toward words that could be the answer.
  scored.sort((a, b) => (b[1] - a[1]) || (b[2] - a[2]) || (a[0] < b[0] ? -1 : 1));
  return scored;
}

/* ---------------- Board / keyboard rendering ---------------- */

function buildBoard() {
  boardEl.innerHTML = "";
  board = [];
  for (let r = 0; r < ROWS; r++) {
    const rowEl = document.createElement("div");
    rowEl.className = "row";
    const row = { letters: ["", "", "", "", ""], states: [0, 0, 0, 0, 0], el: rowEl, tiles: [] };
    for (let c = 0; c < COLS; c++) {
      const tile = document.createElement("div");
      tile.className = "tile";
      tile.dataset.row = r;
      tile.dataset.col = c;
      tile.addEventListener("click", () => onTileClick(r, c));
      rowEl.appendChild(tile);
      row.tiles.push(tile);
    }
    boardEl.appendChild(rowEl);
    board.push(row);
  }
}

const KEY_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
function buildKeyboard() {
  keyboardEl.innerHTML = "";
  KEY_ROWS.forEach((line, idx) => {
    const rowEl = document.createElement("div");
    rowEl.className = "keyboard-row";
    if (idx === 2) {
      rowEl.appendChild(makeKey("enter", "Enter", true));
    }
    for (const ch of line) rowEl.appendChild(makeKey(ch, ch));
    if (idx === 2) {
      rowEl.appendChild(makeKey("back", "⌫", true));
    }
    keyboardEl.appendChild(rowEl);
  });
}

function makeKey(key, label, wide) {
  const btn = document.createElement("button");
  btn.className = "key" + (wide ? " wide" : "");
  btn.textContent = label;
  btn.addEventListener("click", () => handleKey(key));
  return btn;
}

/* ---------------- Input handling ---------------- */

function handleKey(key) {
  if (busy) return;
  if (key === "enter") return submitRow();
  if (key === "back") return deleteLetter();
  if (/^[a-z]$/.test(key)) return addLetter(key);
}

function addLetter(ch) {
  if (currentRow >= ROWS) return;
  if (currentCol >= COLS) return;
  const row = board[currentRow];
  row.letters[currentCol] = ch;
  row.states[currentCol] = ABSENT; // default gray; tap to set yellow/green
  const tile = row.tiles[currentCol];
  tile.textContent = ch;
  tile.classList.add("filled", "absent");
  currentCol++;
}

function deleteLetter() {
  if (currentRow >= ROWS || currentCol === 0) return;
  currentCol--;
  const row = board[currentRow];
  row.letters[currentCol] = "";
  row.states[currentCol] = ABSENT;
  const tile = row.tiles[currentCol];
  tile.textContent = "";
  tile.className = "tile";
}

function onTileClick(r, c) {
  if (busy || r !== currentRow) return;
  const row = board[r];
  if (!row.letters[c]) return; // only color filled tiles
  row.states[c] = (row.states[c] + 1) % 3;
  const tile = row.tiles[c];
  tile.classList.remove("absent", "present", "correct");
  tile.classList.add(["absent", "present", "correct"][row.states[c]]);
}

function submitRow() {
  if (currentRow >= ROWS) return;
  const row = board[currentRow];
  const guess = row.letters.join("");
  if (guess.length < COLS || row.letters.includes("")) {
    return toast("Not enough letters"), shake(row);
  }
  if (!ALLOWED.has(guess)) {
    return toast("Not in word list"), shake(row);
  }

  // Filter the possible answers by this guess + observed pattern.
  const obs = statesToCode(row.states);
  possible = possible.filter((w) => patternCode(guess, w) === obs);

  // Lock the row and advance.
  row.locked = true;
  currentRow++;
  currentCol = 0;

  if (possible.length === 0) {
    recWordEl.textContent = "✕";
    recCountEl.textContent = "0";
    recListEl.innerHTML = "<li class='rec-empty'>No words match. Re-check your tile colors or press the reset button.</li>";
    return;
  }
  if (guess === currentSolvedWord()) {
    showSolved(guess);
    return;
  }
  if (currentRow >= ROWS) {
    // No more rows, but show what's left.
    updateRecommendation();
    return;
  }
  updateRecommendation();
}

// If exactly one possible word remains, that's the answer.
function currentSolvedWord() {
  return possible.length === 1 ? possible[0] : null;
}

/* ---------------- Recommendation ---------------- */

function showSolved(word) {
  recWordEl.textContent = (possible[0] || word).toUpperCase();
  recCountEl.textContent = "1";
  recListEl.innerHTML = "<li class='rec-solved'>🎉 That's the answer!</li>";
  toast("Solved!");
}

function updateRecommendation() {
  // Opening move: show precomputed strong openers instantly.
  if (currentRow === 0) {
    recCountEl.textContent = possible.length.toLocaleString();
    recWordEl.textContent = TOP_OPENERS[0][0].toUpperCase();
    renderList(TOP_OPENERS.map(([w, h]) => [w, h, false]));
    return;
  }

  recCountEl.textContent = possible.length.toLocaleString();

  if (possible.length === 1) { showSolved(possible[0]); return; }

  if (possible.length === 2) {
    // 50/50 — just guess one of them.
    recWordEl.textContent = possible[0].toUpperCase();
    renderList(possible.map((w) => [w, 1, true]));
    return;
  }

  // Crunch entropy (defer a tick so the UI can paint a "thinking" state).
  busy = true;
  recWordEl.textContent = "…";
  recListEl.innerHTML = "<li class='rec-empty'>Thinking…</li>";
  setTimeout(() => {
    const scored = bestGuesses(possible);
    recWordEl.textContent = scored[0][0].toUpperCase();
    renderList(scored.slice(0, 8));
    busy = false;
  }, 20);
}

function renderList(items) {
  recListEl.innerHTML = "";
  for (const [word, bits, isPossible] of items) {
    const li = document.createElement("li");
    li.className = "rec-item" + (isPossible ? " possible" : "");
    li.innerHTML = `<span class="rec-item-word">${word.toUpperCase()}</span>` +
      `<span class="rec-item-bits">${Number(bits).toFixed(2)} bits</span>`;
    li.title = "Tap to fill this guess into the current row";
    li.addEventListener("click", () => fillCurrentRow(word));
    recListEl.appendChild(li);
  }
  // Show a peek at the remaining possible answers when the set is small.
  if (currentRow > 0 && possible.length > 1 && possible.length <= 30) {
    const li = document.createElement("li");
    li.className = "rec-remaining-list";
    li.textContent = "Possible: " + possible.join(", ");
    recListEl.appendChild(li);
  }
}

function fillCurrentRow(word) {
  if (busy || currentRow >= ROWS) return;
  // Clear current row first.
  while (currentCol > 0) deleteLetter();
  for (const ch of word) addLetter(ch);
}

/* ---------------- UI helpers ---------------- */

function toast(msg) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  toastEl.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

function shake(row) {
  row.el.classList.add("shake");
  setTimeout(() => row.el.classList.remove("shake"), 500);
}

function reset() {
  currentRow = 0;
  currentCol = 0;
  possible = ANSWERS.slice();
  busy = false;
  buildBoard();
  updateRecommendation();
}

/* ---------------- Theme ---------------- */

function initTheme() {
  const saved = localStorage.getItem("wb-theme");
  const dark = saved ? saved === "dark"
    : window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
}
function toggleTheme() {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const next = isDark ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("wb-theme", next);
}

/* ---------------- Modals ---------------- */

function openModal(id) { document.getElementById(id).hidden = false; }
function closeModals() {
  document.querySelectorAll(".modal-overlay").forEach((m) => (m.hidden = true));
}

/* ---------------- Wire up ---------------- */

document.addEventListener("keydown", (e) => {
  if (!document.getElementById("help-modal").hidden) {
    if (e.key === "Escape") closeModals();
    return;
  }
  if (e.key === "Enter") handleKey("enter");
  else if (e.key === "Backspace") handleKey("back");
  else if (/^[a-zA-Z]$/.test(e.key)) handleKey(e.key.toLowerCase());
});

document.getElementById("help-btn").addEventListener("click", () => openModal("help-modal"));
document.getElementById("reset-btn").addEventListener("click", reset);
document.getElementById("theme-btn").addEventListener("click", toggleTheme);
document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", closeModals));
document.querySelectorAll(".modal-overlay").forEach((m) =>
  m.addEventListener("click", (e) => { if (e.target === m) closeModals(); })
);

initTheme();
buildBoard();
buildKeyboard();
updateRecommendation();

// Show help on first visit.
if (!localStorage.getItem("wb-seen")) {
  openModal("help-modal");
  localStorage.setItem("wb-seen", "1");
}
