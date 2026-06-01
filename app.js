/* =========================================================================
 * app.js
 * Wires the catalog, the panel UI and the animation player together.
 * ========================================================================= */
(function () {
  "use strict";

  const ALGORITHMS = window.ALGORITHMS;
  const Visualizers = window.Visualizers;

  /* ---------------- DOM refs ---------------- */
  const els = {
    list: document.getElementById("algoList"),
    panel: document.getElementById("algoPanel"),
    search: document.getElementById("searchInput"),
    filters: document.getElementById("categoryFilters"),
    surprise: document.getElementById("surpriseBtn"),
    theme: document.getElementById("themeBtn"),
  };

  /* ---------------- player state ---------------- */
  const player = {
    algo: null,
    frames: [],
    meta: {},
    index: 0,
    timer: null,
    playing: false,
    speed: 1, // multiplier
  };

  let activeCategory = "All";
  let searchTerm = "";

  /* ============================ Sidebar ============================ */
  function categories() {
    const set = new Set(ALGORITHMS.map((a) => a.category));
    return ["All", ...set];
  }

  function renderFilters() {
    els.filters.innerHTML = "";
    categories().forEach((cat) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (cat === activeCategory ? " chip-active" : "");
      b.textContent = cat;
      b.addEventListener("click", () => {
        activeCategory = cat;
        renderFilters();
        renderList();
      });
      els.filters.appendChild(b);
    });
  }

  function visibleAlgorithms() {
    return ALGORITHMS.filter((a) => {
      const catOk = activeCategory === "All" || a.category === activeCategory;
      const q = searchTerm.toLowerCase();
      const searchOk =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.tagline.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }

  function renderList() {
    els.list.innerHTML = "";
    const items = visibleAlgorithms();
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "list-empty";
      empty.textContent = "No algorithms match your search.";
      els.list.appendChild(empty);
      return;
    }
    items.forEach((a) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "algo-card" + (player.algo && player.algo.id === a.id ? " algo-card-active" : "");
      card.innerHTML =
        `<span class="algo-card-icon">${a.icon}</span>` +
        `<span class="algo-card-body"><span class="algo-card-name">${a.name}</span>` +
        `<span class="algo-card-cat">${a.category}</span></span>`;
      card.addEventListener("click", () => selectAlgorithm(a.id));
      els.list.appendChild(card);
    });
  }

  /* ============================ Panel ============================ */
  function selectAlgorithm(id, opts = {}) {
    const algo = ALGORITHMS.find((a) => a.id === id);
    if (!algo) return;
    stop();
    player.algo = algo;
    const built = algo.build();
    player.frames = built.frames;
    player.meta = built.meta || {};
    player.index = 0;
    renderPanel();
    renderList();
    drawFrame();
    if (!opts.noScroll) els.panel.scrollIntoView({ behavior: "smooth", block: "start" });
    if (opts.autoplay !== false) {
      // give layout a tick, then play
      setTimeout(() => play(), 250);
    }
    history.replaceState(null, "", "#" + id);
  }

  function renderPanel() {
    const a = player.algo;
    const howList = a.how.map((s) => `<li>${s}</li>`).join("");
    const useList = a.useCases.map((s) => `<li>${s}</li>`).join("");
    els.panel.innerHTML = `
      <div class="panel-head">
        <div class="panel-title">
          <span class="panel-icon">${a.icon}</span>
          <div>
            <span class="panel-cat">${a.category}</span>
            <h2>${a.name}</h2>
            <p class="panel-tagline">${a.tagline}</p>
          </div>
        </div>
        <button id="rebuildBtn" class="btn btn-ghost" type="button" title="Generate fresh random input">🔁 New input</button>
      </div>

      <section class="block">
        <h3>What it is</h3>
        <p>${a.what}</p>
      </section>

      <section class="block viz-block">
        <h3>Watch it run</h3>
        <div class="viz-shell">
          <canvas id="vizCanvas" class="viz-canvas" aria-label="Algorithm animation"></canvas>
          <p id="vizNote" class="viz-note"></p>
        </div>
        <div class="controls">
          <button id="resetBtn" class="ctl" title="Restart">⏮</button>
          <button id="stepBackBtn" class="ctl" title="Step back">◀</button>
          <button id="playBtn" class="ctl ctl-play" title="Play / pause">▶</button>
          <button id="stepFwdBtn" class="ctl" title="Step forward">▶▶</button>
          <div class="speed">
            <label for="speedRange">Speed</label>
            <input id="speedRange" type="range" min="0.25" max="4" step="0.25" value="1" />
            <span id="speedLabel">1×</span>
          </div>
          <div class="progress">
            <span id="frameLabel" class="frame-label">0 / 0</span>
            <input id="seek" type="range" min="0" max="0" value="0" />
          </div>
        </div>
      </section>

      <div class="two-col">
        <section class="block">
          <h3>How it works</h3>
          <ol class="how-list">${howList}</ol>
          <div class="complexity">
            <span class="cx"><strong>Time</strong> ${a.complexity.time}</span>
            <span class="cx"><strong>Space</strong> ${a.complexity.space}</span>
            ${a.complexity.stable && a.complexity.stable !== "—" ? `<span class="cx"><strong>Note</strong> ${a.complexity.stable}</span>` : ""}
          </div>
        </section>

        <section class="block">
          <h3>Real-world use cases</h3>
          <ul class="use-list">${useList}</ul>
        </section>
      </div>

      <section class="block">
        <div class="code-head">
          <h3>The code <span class="code-lang">${a.code.lang}</span></h3>
          <button id="copyBtn" class="btn btn-ghost btn-sm" type="button">Copy</button>
        </div>
        <pre class="code"><code>${escapeHtml(a.code.source)}</code></pre>
      </section>
    `;

    // wire controls
    byId("playBtn").addEventListener("click", togglePlay);
    byId("resetBtn").addEventListener("click", () => { player.index = 0; drawFrame(); pauseUI(); });
    byId("stepBackBtn").addEventListener("click", () => { stop(); step(-1); });
    byId("stepFwdBtn").addEventListener("click", () => { stop(); step(1); });
    byId("seek").addEventListener("input", (e) => { stop(); player.index = +e.target.value; drawFrame(); });
    byId("speedRange").addEventListener("input", (e) => {
      player.speed = +e.target.value;
      byId("speedLabel").textContent = player.speed + "×";
      if (player.playing) { play(); } // restart interval at new speed
    });
    byId("rebuildBtn").addEventListener("click", () => selectAlgorithm(a.id, { noScroll: true }));
    byId("copyBtn").addEventListener("click", () => {
      navigator.clipboard?.writeText(a.code.source).then(() => {
        const btn = byId("copyBtn");
        btn.textContent = "Copied ✓";
        setTimeout(() => (btn.textContent = "Copy"), 1500);
      });
    });

    const seek = byId("seek");
    seek.max = String(player.frames.length - 1);
  }

  /* ============================ Player ============================ */
  function drawFrame() {
    if (!player.algo) return;
    const frame = player.frames[player.index];
    const canvas = byId("vizCanvas");
    if (canvas && frame) Visualizers.render(player.algo.vizType, canvas, frame, player.meta);
    const note = byId("vizNote");
    if (note) note.textContent = frame ? frame.note || "" : "";
    const fl = byId("frameLabel");
    if (fl) fl.textContent = `${player.index + 1} / ${player.frames.length}`;
    const seek = byId("seek");
    if (seek) seek.value = String(player.index);
  }

  function step(dir) {
    const next = player.index + dir;
    if (next < 0 || next >= player.frames.length) return;
    player.index = next;
    drawFrame();
  }

  function play() {
    stop();
    player.playing = true;
    const playBtn = byId("playBtn");
    if (playBtn) { playBtn.textContent = "⏸"; playBtn.classList.add("ctl-on"); }
    const baseDelay = 520; // ms at 1×
    player.timer = setInterval(() => {
      if (player.index >= player.frames.length - 1) { pauseUI(); stop(); return; }
      player.index++;
      drawFrame();
    }, Math.max(60, baseDelay / player.speed));
  }

  function togglePlay() {
    if (player.playing) { stop(); pauseUI(); }
    else {
      if (player.index >= player.frames.length - 1) player.index = 0;
      play();
    }
  }

  function stop() {
    if (player.timer) clearInterval(player.timer);
    player.timer = null;
    player.playing = false;
  }
  function pauseUI() {
    const playBtn = byId("playBtn");
    if (playBtn) { playBtn.textContent = "▶"; playBtn.classList.remove("ctl-on"); }
  }

  /* ============================ Misc ============================ */
  function byId(id) { return document.getElementById(id); }

  function escapeHtml(s) {
    return s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  }

  function pickRandom() {
    const pool = visibleAlgorithms().length ? visibleAlgorithms() : ALGORITHMS;
    let next = pool[Math.floor(Math.random() * pool.length)];
    // avoid repeating the current one when possible
    if (player.algo && pool.length > 1) {
      while (next.id === player.algo.id) next = pool[Math.floor(Math.random() * pool.length)];
    }
    // surprise should reveal across categories
    selectAlgorithm(next.id);
    flash(els.surprise);
  }

  function flash(el) {
    el.classList.add("flash");
    setTimeout(() => el.classList.remove("flash"), 400);
  }

  /* ---------------- Theme ---------------- */
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const icon = els.theme.querySelector(".theme-icon");
    if (icon) icon.textContent = theme === "light" ? "☀️" : "🌙";
    try { localStorage.setItem("algo-theme", theme); } catch (e) {}
    if (player.algo) drawFrame();
  }

  /* ---------------- Events & init ---------------- */
  els.surprise.addEventListener("click", pickRandom);
  els.theme.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") || "dark";
    applyTheme(cur === "dark" ? "light" : "dark");
  });
  els.search.addEventListener("input", (e) => { searchTerm = e.target.value; renderList(); });

  window.addEventListener("resize", debounce(() => { if (player.algo) drawFrame(); }, 120));

  // keyboard: space play/pause, arrows step
  document.addEventListener("keydown", (e) => {
    if (["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
    if (e.code === "Space") { e.preventDefault(); togglePlay(); }
    else if (e.code === "ArrowRight") { stop(); step(1); }
    else if (e.code === "ArrowLeft") { stop(); step(-1); }
  });

  function debounce(fn, ms) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  }

  function init() {
    let theme = "dark";
    try { theme = localStorage.getItem("algo-theme") || "dark"; } catch (e) {}
    applyTheme(theme);
    renderFilters();
    renderList();

    // deep-link or random first pick
    const hashId = decodeURIComponent(location.hash.replace("#", ""));
    if (hashId && ALGORITHMS.some((a) => a.id === hashId)) {
      selectAlgorithm(hashId, { autoplay: false, noScroll: true });
    } else {
      const first = ALGORITHMS[Math.floor(Math.random() * ALGORITHMS.length)];
      selectAlgorithm(first.id, { autoplay: false, noScroll: true });
    }
  }

  init();
})();
