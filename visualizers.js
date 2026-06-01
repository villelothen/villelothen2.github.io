/* =========================================================================
 * visualizers.js
 * Renders a single "frame" produced by an algorithm onto a <canvas>.
 * One render function per vizType: bars, cells, grid, sieve, plot.
 *
 * Every renderer reads its colours live from CSS custom properties so the
 * animation respects the light / dark theme.
 * ========================================================================= */
(function () {
  "use strict";

  function cssVar(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  // Resize a canvas for crisp rendering on HiDPI screens, returns {ctx,w,h}.
  function setup(canvas, cssHeight) {
    const dpr = window.devicePixelRatio || 1;
    const cssWidth = canvas.clientWidth || canvas.parentElement.clientWidth || 800;
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    canvas.style.height = cssHeight + "px";
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssWidth, cssHeight);
    return { ctx, w: cssWidth, h: cssHeight };
  }

  const palette = () => ({
    idle: cssVar("--viz-idle", "#5b6478"),
    compare: cssVar("--viz-compare", "#f4b740"),
    swap: cssVar("--viz-swap", "#ef5da8"),
    sorted: cssVar("--viz-done", "#37c98b"),
    done: cssVar("--viz-done", "#37c98b"),
    pivot: cssVar("--viz-pivot", "#8a7bff"),
    min: cssVar("--viz-active", "#3da9fc"),
    active: cssVar("--viz-active", "#3da9fc"),
    found: cssVar("--viz-found", "#ff5b5b"),
    dim: cssVar("--viz-dim", "#2c3142"),
    text: cssVar("--viz-text", "#e7ecf5"),
    grid: cssVar("--viz-gridline", "#272c3a"),
    accent: cssVar("--accent", "#6c8cff"),
  });

  /* ---------------------------------------------------------------- bars */
  function renderBars(canvas, frame) {
    const { ctx, w, h } = setup(canvas, 320);
    const P = palette();
    const a = frame.array;
    const n = a.length;
    const pad = 8;
    const gap = Math.max(2, Math.min(8, 0.25 * ((w - pad * 2) / n)));
    const bw = (w - pad * 2 - gap * (n - 1)) / n;
    const maxV = Math.max(...a, 1);
    const baseY = h - 26;
    const maxBarH = baseY - 14;
    ctx.font = "11px ui-monospace, monospace";
    ctx.textAlign = "center";
    for (let i = 0; i < n; i++) {
      const bh = (a[i] / maxV) * maxBarH;
      const x = pad + i * (bw + gap);
      const y = baseY - bh;
      ctx.fillStyle = P[frame.states[i]] || P.idle;
      roundRect(ctx, x, y, bw, bh, Math.min(5, bw / 2));
      ctx.fill();
      if (bw > 14) {
        ctx.fillStyle = P.text;
        ctx.fillText(a[i], x + bw / 2, baseY + 14);
      }
    }
  }

  /* --------------------------------------------------------------- cells */
  function renderCells(canvas, frame) {
    const { ctx, w, h } = setup(canvas, 220);
    const P = palette();
    const vals = frame.values;
    const n = vals.length;
    const pad = 10;
    const gap = 8;
    const maxCell = 84;
    const cw = Math.min(maxCell, (w - pad * 2 - gap * (n - 1)) / n);
    const ch = Math.min(cw, 64);
    const totalW = cw * n + gap * (n - 1);
    const startX = (w - totalW) / 2;
    const y = h / 2 - ch / 2 + (frame.labels ? 6 : 0);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < n; i++) {
      const x = startX + i * (cw + gap);
      const st = frame.states[i] || "idle";
      ctx.fillStyle = st === "dim" ? P.dim : (P[st] || P.idle);
      roundRect(ctx, x, y, cw, ch, 10);
      ctx.fill();
      ctx.fillStyle = st === "dim" ? "rgba(255,255,255,.25)" : "#fff";
      ctx.font = "600 " + Math.min(20, ch / 2.6) + "px ui-sans-serif, system-ui";
      ctx.fillText(String(vals[i]), x + cw / 2, y + ch / 2);
      // labels (e.g. a/b or F0..Fn or index)
      ctx.fillStyle = P.text;
      ctx.font = "11px ui-monospace, monospace";
      const label = frame.labels ? frame.labels[i] : String(i);
      ctx.fillText(label, x + cw / 2, y + ch + 16);
    }
    if (frame.caption) {
      ctx.fillStyle = P.accent;
      ctx.font = "600 13px ui-sans-serif, system-ui";
      ctx.textAlign = "left";
      ctx.fillText(frame.caption, pad, 22);
    }
  }

  /* ---------------------------------------------------------------- grid */
  function renderGrid(canvas, frame) {
    const cols = frame.cols, rows = frame.rows;
    const { ctx, w } = setup(canvas, Math.round((rows / cols) * (canvas.clientWidth || 800)) + 4);
    const P = palette();
    const pad = 2;
    const cell = Math.floor((w - pad * 2) / cols);
    const ox = (w - cell * cols) / 2;
    const colorFor = {
      empty: cssVar("--grid-empty", "#1c2130"),
      wall: cssVar("--grid-wall", "#3a4258"),
      visited: cssVar("--viz-active", "#3da9fc"),
      frontier: cssVar("--viz-compare", "#f4b740"),
      current: cssVar("--viz-swap", "#ef5da8"),
      path: cssVar("--viz-done", "#37c98b"),
      start: cssVar("--viz-done", "#37c98b"),
      end: cssVar("--viz-found", "#ff5b5b"),
    };
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const st = frame.state[r * cols + c];
        const x = ox + c * cell, y = pad + r * cell;
        ctx.fillStyle = colorFor[st] || colorFor.empty;
        roundRect(ctx, x + 1, y + 1, cell - 2, cell - 2, 4);
        ctx.fill();
        if (st === "start" || st === "end") {
          ctx.fillStyle = "#fff";
          ctx.font = "600 " + Math.floor(cell * 0.5) + "px ui-sans-serif, system-ui";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(st === "start" ? "S" : "G", x + cell / 2, y + cell / 2 + 1);
        }
      }
    }
  }

  /* --------------------------------------------------------------- sieve */
  function renderSieve(canvas, frame) {
    const n = frame.n;
    const perRow = 10;
    const rows = Math.ceil((n - 1) / perRow);
    const { ctx, w } = setup(canvas, rows * 40 + 8);
    const P = palette();
    const pad = 4;
    const cell = Math.floor((w - pad * 2) / perRow);
    const ox = (w - cell * perRow) / 2;
    const colorFor = {
      unknown: cssVar("--grid-empty", "#1c2130"),
      current: cssVar("--viz-pivot", "#8a7bff"),
      prime: cssVar("--viz-done", "#37c98b"),
      mark: cssVar("--viz-swap", "#ef5da8"),
      composite: cssVar("--viz-dim", "#2c3142"),
    };
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let num = 2; num <= n; num++) {
      const i = num - 2;
      const r = Math.floor(i / perRow), c = i % perRow;
      const x = ox + c * cell, y = pad + r * cell;
      const st = frame.state[num];
      ctx.fillStyle = colorFor[st] || colorFor.unknown;
      roundRect(ctx, x + 2, y + 2, cell - 4, cell - 4, 6);
      ctx.fill();
      ctx.fillStyle = st === "composite" ? "rgba(255,255,255,.3)" : "#fff";
      ctx.font = "600 13px ui-monospace, monospace";
      ctx.fillText(num, x + cell / 2, y + cell / 2);
      if (st === "composite") {
        ctx.strokeStyle = "rgba(255,255,255,.35)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 6, y + cell - 6);
        ctx.lineTo(x + cell - 6, y + 6);
        ctx.stroke();
      }
    }
  }

  /* ---------------------------------------------------------------- plot */
  function renderPlot(canvas, frame, meta) {
    const { ctx, w, h } = setup(canvas, 320);
    const P = palette();
    const f = meta.fn;
    const [a, b] = meta.domain;
    const pad = { l: 38, r: 14, t: 16, b: 26 };
    const plotW = w - pad.l - pad.r;
    const plotH = h - pad.t - pad.b;

    // sample to find y-range
    let ymin = Infinity, ymax = -Infinity;
    const N = 200;
    const xs = [], ys = [];
    for (let i = 0; i <= N; i++) {
      const x = a + (b - a) * (i / N);
      const y = f(x);
      xs.push(x); ys.push(y);
      if (y < ymin) ymin = y;
      if (y > ymax) ymax = y;
    }
    ymin = Math.min(ymin, 0); ymax = Math.max(ymax, 0);
    const padY = (ymax - ymin) * 0.08 || 1;
    ymin -= padY; ymax += padY;

    const X = (x) => pad.l + ((x - a) / (b - a)) * plotW;
    const Y = (y) => pad.t + (1 - (y - ymin) / (ymax - ymin)) * plotH;

    // axes
    ctx.strokeStyle = P.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (ymin < 0 && ymax > 0) { ctx.moveTo(pad.l, Y(0)); ctx.lineTo(w - pad.r, Y(0)); } // x-axis
    ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, h - pad.b); // y-axis
    ctx.stroke();

    // curve
    ctx.strokeStyle = P.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const px = X(xs[i]), py = Y(ys[i]);
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();

    // tangent line at current x (if present)
    if (frame.tangent) {
      const x0 = frame.tangent.x0;
      const slope = 2 * x0; // derivative of x^2 - S
      const fx0 = f(x0);
      const tx1 = a, tx2 = b;
      const ty1 = fx0 + slope * (tx1 - x0);
      const ty2 = fx0 + slope * (tx2 - x0);
      ctx.strokeStyle = P.compare;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(X(tx1), Y(ty1));
      ctx.lineTo(X(tx2), Y(ty2));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // iteration points
    frame.points.forEach((pt, i) => {
      const isCurrent = Math.abs(pt.x - frame.current) < 1e-9 && i === frame.points.length - 1;
      const px = X(pt.x), py = Y(f(pt.x));
      const py0 = Y(0);
      // drop line to axis
      ctx.strokeStyle = P.dim;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py0); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = isCurrent ? P.found : P.swap;
      ctx.beginPath(); ctx.arc(px, py0, isCurrent ? 6 : 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = P.text;
      ctx.font = "11px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(pt.label, px, py0 + 16);
    });

    // title
    ctx.fillStyle = P.text;
    ctx.font = "600 12px ui-sans-serif, system-ui";
    ctx.textAlign = "left";
    ctx.fillText(meta.label, pad.l, 12);
  }

  /* ----------------------------------------------------------- helpers */
  function roundRect(ctx, x, y, w, h, r) {
    if (h < 0) { y += h; h = -h; }
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  const RENDERERS = {
    bars: renderBars,
    cells: renderCells,
    grid: renderGrid,
    sieve: renderSieve,
    plot: renderPlot,
  };

  window.Visualizers = {
    render(type, canvas, frame, meta) {
      const fn = RENDERERS[type];
      if (fn) fn(canvas, frame, meta || {});
    },
  };
})();
