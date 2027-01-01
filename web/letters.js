// Pięć wierszy. Bit 4 oznacza lewą kolumnę.
const glyphs = {
  A: [14, 17, 31, 17, 17],
  B: [30, 17, 30, 17, 30],
  C: [15, 16, 16, 16, 15],
  D: [30, 17, 17, 17, 30],
  E: [31, 16, 30, 16, 31],
  F: [31, 16, 30, 16, 16],
  G: [15, 16, 23, 17, 15],
  H: [17, 17, 31, 17, 17],
  I: [14, 4, 4, 4, 14],
  J: [7, 2, 2, 18, 12],
  K: [17, 18, 28, 18, 17],
  L: [16, 16, 16, 16, 31],
  M: [17, 27, 21, 17, 17],
  N: [17, 25, 21, 19, 17],
  O: [14, 17, 17, 17, 14],
  P: [30, 17, 30, 16, 16],
  Q: [14, 17, 21, 18, 13],
  R: [30, 17, 30, 18, 17],
  S: [15, 16, 14, 1, 30],
  T: [31, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 14],
  V: [17, 17, 17, 10, 4],
  W: [17, 17, 21, 21, 10],
  X: [17, 10, 4, 10, 17],
  Y: [17, 10, 4, 4, 4],
  Z: [31, 2, 4, 8, 31],
  0: [14, 19, 21, 25, 14],
  1: [4, 12, 4, 4, 14],
  2: [30, 1, 14, 16, 31],
  3: [30, 1, 14, 1, 30],
  4: [18, 18, 31, 2, 2],
  5: [31, 16, 30, 1, 30],
  6: [14, 16, 30, 17, 14],
  7: [31, 2, 4, 8, 8],
  8: [14, 17, 14, 17, 14],
  9: [14, 17, 15, 1, 14],
  " ": [0, 0, 0, 0, 0],
  "!": [4, 4, 4, 0, 4],
  "?": [14, 17, 2, 0, 2],
  ".": [0, 0, 0, 0, 4],
  "-": [0, 0, 14, 0, 0],
  "♥": [10, 31, 31, 14, 4],
  Б: [31, 16, 30, 17, 30],
  Г: [31, 16, 16, 16, 16],
  Ґ: [1, 31, 16, 16, 16],
  Д: [14, 10, 10, 31, 17],
  Є: [15, 16, 28, 16, 15],
  Ж: [21, 14, 4, 14, 21],
  З: [30, 1, 14, 1, 30],
  И: [17, 19, 21, 25, 17],
  Ї: [10, 0, 14, 4, 14],
  Й: [4, 17, 19, 21, 25],
  Л: [7, 9, 9, 9, 17],
  П: [31, 17, 17, 17, 17],
  У: [17, 17, 15, 1, 14],
  Ф: [14, 21, 21, 14, 4],
  Ц: [18, 18, 18, 31, 1],
  Ч: [17, 17, 15, 1, 1],
  Ш: [21, 21, 21, 21, 31],
  Щ: [21, 21, 21, 31, 1],
  Ь: [16, 16, 30, 17, 30],
  Ю: [18, 21, 29, 21, 18],
  Я: [15, 17, 15, 9, 17],
};
// Cyrylica o tym samym kształcie co litery łacińskie.
[..."АВЕІКМНОРСТХ"].forEach((c, i) => (glyphs[c] = glyphs["ABEIKMHOPCTX"[i]]));
function letters(text) {
  const clean = text.toUpperCase().normalize("NFC").trim().replace(/\s+/g, " ") || " ";
  // Ї i Й mają własny kształt. Inne znaki diakrytyczne tracą ogonek.
  const plainLetter = (c) => c.replace("Ł", "L").normalize("NFD").replace(/\p{M}/gu, "");
  return [...clean]
    .map((c) => (glyphs[c] ? c : plainLetter(c)))
    .filter(Boolean)
    .slice(0, 32)
    .map((c) => glyphs[c] || glyphs["?"]);
}

// Dopasuj prostokąt do punktów widocznych od strony widza.
// Odległość do najbliższej diody musi być mniejsza niż pół kroku na każdej osi.
function letterGrid(points, front, turns, cols = 5, offsets = [], fit = null) {
  offsets.length = 0;
  const half = (cols - 1) / 2;
  const leds = [];
  points.forEach((p, i) => {
    if (front ? !front[i] : p.xyz[2] < 0.5) return;
    const [x, y] = front ? front[i] : p.xyz;
    leds.push({ x, y, i });
  });
  const none = 65535;
  let best = { score: Infinity, ids: Array(5 * cols).fill(none) };
  const bounds = (axis) => {
    const v = leds.map((p) => p[axis]);
    return [Math.min(...v), Math.max(...v)];
  };
  if (!leds.length) return best.ids;
  const [left, right] = front ? bounds("x") : [0, 1];
  const [top, bottom] = front ? bounds("y") : [0, 1];
  const width = right - left,
    height = bottom - top;
  if (!width || !height) return best.ids;
  const steps = [0.12, 0.14, 0.16, 0.18, 0.2, 0.22, 0.25];
  if (turns >= 5 && turns <= 10) steps.push(1 / turns);
  for (const dy of steps)
    for (const dx of [
      ...(cols === 10 ? [0.042, 0.045, 0.048, 0.05, 0.052] : []),
      ...(fit ? [1 / (cols - 1)] : []),
      0.055,
      0.0625,
      0.07,
      0.08,
      0.09,
      0.1,
      0.11,
      0.125,
      0.14,
      0.155,
      0.17,
      0.19,
      0.22,
      0.25,
    ]) {
      for (let cy = 0.44; cy <= 0.76; cy += 0.02) {
        if (cy + 2 * dy > 1.01 || cy - 2 * dy < 0) continue;
        for (const cx of [0.5, 0.47, 0.53]) {
          if (dx * half > Math.min(cx, 1 - cx) + 0.01) continue;
          const ids = Array(5 * cols).fill(none),
            errors = Array(5 * cols).fill(2);
          for (const p of leds) {
            const u = ((p.x - left) / width - cx) / dx + half,
              v = ((p.y - top) / height - cy) / dy + 2;
            const x = Math.round(u),
              y = Math.round(v);
            if (x < 0 || x >= cols || y < 0 || y > 4) continue;
            const k = y * cols + x,
              d = (u - x) ** 2 + (v - y) ** 2;
            if (d < errors[k]) {
              errors[k] = d;
              ids[k] = p.i;
            }
          }
          const missing = ids.reduce((sum, id) => sum + (id === none), 0);
          const error = errors.reduce((a, b) => a + b, 0) - 2 * missing;
          let score =
            error + 2 * missing + 5 * Math.abs(dx - dy) - 2 * (dx + dy);
          if (fit) {
            // Najpierw brakujące punkty, potem odchylenia od siatki i proporcje.
            const ratio = (dx * width * fit.aspect) / (dy * height);
            const letter = Math.min(
              cols,
              Math.max(5, Math.round((4 * 0.8) / ratio) + 1),
            );
            const shape = Math.abs(
              Math.log(((letter - 1) * ratio) / (4 * 0.8)),
            );
            score =
              100 * missing +
              (3.2 * error) / ids.length +
              0.42 * shape -
              0.7 * dy -
              0.046 * (cols - 5) -
              0.16 * dx * (cols - 1);
            if (score < best.score)
              Object.assign(fit, { score, letter, missing });
          }
          if (score < best.score) best = { score, ids, cx, cy, dx, dy };
        }
      }
    }
  const quantize = (d) => Math.min(3, Math.max(-3, Math.round(d * 8)));
  for (const i of best.ids) {
    if (i === none) {
      offsets.push([0, 0]);
      continue;
    }
    const [x, y] = front ? front[i] : points[i].xyz;
    const u = ((x - left) / width - best.cx) / best.dx + half;
    const v = ((y - top) / height - best.cy) / best.dy + 2;
    offsets.push([quantize(u - Math.round(u)), quantize(v - Math.round(v))]);
  }
  return best.ids;
}
// Stała mapa wymaga tylko jednego dopasowania, niezależnie od liczby klatek.
function layouts(points, front, turns, aspect = 1) {
  const options = [];
  for (let cols = 5; cols <= 10; cols++) {
    const fit = {
      aspect: front ? aspect : 0.85,
      letter: 5,
      score: Infinity,
      missing: cols * 5,
      cols,
      offsets: [],
    };
    fit.grid = letterGrid(points, front, turns, cols, fit.offsets, fit);
    options.push(fit);
  }
  return options.sort((a, b) => a.score - b.score);
}
function pickLayout(options, width) {
  if (!width) return options[0];
  return (
    options.find((o) => o.cols >= width && !o.missing) ??
    options.filter((o) => !o.missing).sort((a, b) => b.cols - a.cols)[0] ??
    options[0]
  );
}
function marqueeGrid(points, front, turns, offsets = [], width = 5) {
  for (const cols of width === 10 ? [10, 9, 7, 5] : [9, 7, 5]) {
    const ids = letterGrid(points, front, turns, cols, offsets);
    if (cols === 5 || !ids.includes(65535)) return ids;
  }
}
function marqueeIndex(chars, cols, k, ms, gap = 1) {
  if (k === undefined) return -1;
  const stride = 5 + gap,
    period = (chars.length - 1) * stride + 5 + cols - 1;
  const x =
    (Math.floor(ms / 180) + (k % cols) + period - (cols - 5) / 2) % period;
  const index = Math.floor(x / stride),
    rows = chars[index];
  return rows &&
    x % stride < 5 &&
    rows[Math.floor(k / cols)] & (16 >> (x % stride))
    ? index
    : -1;
}
function marqueePixel(...args) {
  return marqueeIndex(...args) >= 0;
}
function letterTint(style, index, row, col, t) {
  if (style === 0) return [1, 0.6, 0.1];
  if (style === 1) return [1, 1, 1];
  if (style === 4) return index % 2 ? [0.04, 1, 0.21] : [1, 0.035, 0.055];
  let h = style === 2 ? index * 0.381966 : 0.092 * col + 0.071 * row - 0.27 * t;
  h = (h - Math.floor(h)) * 6;
  return [Math.abs(h - 3) - 1, 2 - Math.abs(h - 2), 2 - Math.abs(h - 4)].map(
    (c) => Math.min(1, Math.max(0, c)),
  );
}
function packCell(i, offset = [0, 0]) {
  if (i === 65535) return [255, 255];
  return [i & 255, (i >> 8) | ((offset[0] & 7) << 2) | ((offset[1] & 7) << 5)];
}

function glyphCoverage(bits, x, width) {
  const a = 5 * x,
    src = Math.floor(a / width),
    first = Math.min(5, (src + 1) * width - a);
  return (
    ((bits & (16 >> src) ? first : 0) + (bits & (8 >> src) ? 5 - first : 0)) / 5
  );
}
// Liniowe mieszanie mocy RGB po ograniczeniu prądu dla pełnego koloru.
function textSample(
  chars,
  cols,
  k,
  ms,
  gap,
  style,
  mode,
  offset = [0, 0],
  stepMs = 180,
  width = 5,
) {
  if (k === undefined) return null;
  const stride = width + gap,
    period = stride * (chars.length - 1) + width + cols - 1;
  const row = Math.floor(k / cols),
    col = k % cols;
  const x =
    (mode ? ms / stepMs : Math.floor(ms / stepMs)) +
    col -
    Math.max(0, Math.floor((cols - width) / 2)) +
    (mode === 2 ? offset[0] / 8 : 0);
  const y = row + (mode === 2 ? offset[1] / 8 : 0);
  const x0 = Math.floor(x),
    y0 = Math.floor(y),
    fx = x - x0,
    fy = y - y0;
  const rgb = [0, 0, 0];
  for (let j = 0; j < 2; j++)
    for (let h = 0; h < 2; h++) {
      const r = y0 + j,
        pos = (x0 + h + period) % period,
        letter = Math.floor(pos / stride);
      const w = (h ? fx : 1 - fx) * (j ? fy : 1 - fy);
      if (w <= 0 || r < 0 || r >= 5 || !chars[letter] || pos % stride >= width)
        continue;
      const c = letterTint(style, letter, row, col, ms / 1000);
      const scale =
        (w * glyphCoverage(chars[letter][r], pos % stride, width)) /
        (1 + c[0] + c[1] + c[2]);
      for (let b = 0; b < 3; b++) rgb[b] += c[b] * scale;
    }
  return rgb.some((v) => v > 1e-6) ? rgb : null;
}
globalThis.LetterKit = {
  layouts,
  pickLayout,
  glyphCoverage,
  textSample,
  packCell,
  letters,
  letterGrid,
  marqueeGrid,
  marqueePixel,
  marqueeIndex,
  letterTint,
};
