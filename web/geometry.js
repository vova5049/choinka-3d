// Pozycje diod z pomiarów kamery. views: przód, prawa, tył, lewa; każdy to [u, v] albo null.
// Zmierzone osie zostają bez zmian. Braki uzupełnia kąt owinięcia taśmy wokół pnia.
function model(n, views, turns) {
  const TAU = Math.PI * 2;
  const wrap = (a) => a - TAU * Math.round(a / TAU);
  const seen = (view) => view?.filter(Boolean).length >= 2;
  // Skala każdego ujęcia wynika ze skrajnych zmierzonych diod.
  const axes = views.map((view, k) => {
    if (!seen(view)) return [];
    const bounds = [0, 1].map((j) => {
      const v = view.filter(Boolean).map((p) => p[j]);
      return [Math.min(...v), Math.max(...v)];
    });
    return view.map(
      (p) =>
        p &&
        p.map((v, j) => {
          const [a, b] = bounds[j];
          const u = b - a > 0.02 ? (v - a) / (b - a) : 0.5;
          return j === 0 && (k === 1 || k === 2) ? 1 - u : u;
        }),
    );
  });
  const points = Array.from({ length: n }, (_, i) => {
    const y = i / Math.max(1, n - 1),
      angle = y * turns * TAU;
    const r = 0.035 + 0.465 * Math.sqrt(y);
    const fallback = [0.5 + r * Math.sin(angle), y, 0.5 + r * Math.cos(angle)];
    const coords = [[], [], []];
    axes.forEach((v, k) => {
      if (v[i]) {
        coords[k % 2 ? 2 : 0].push(v[i][0]);
        coords[1].push(v[i][1]);
      }
    });
    return {
      grade: Number(!!coords[0].length) + Number(!!coords[2].length),
      known: coords.map((a) => a.length > 0),
      xyz: coords.map((a, j) =>
        a.length ? a.reduce((s, v) => s + v, 0) / a.length : fallback[j],
      ),
    };
  });
  const measured = points.flatMap((p, i) => (p.known[1] ? [i] : []));
  if (measured.length) {
    // Wysokość: liniowo wzdłuż taśmy, na końcach bez zmian.
    fill(points.map((p) => (p.known[1] ? p.xyz[1] : null))).forEach(
      (y, i) => (points[i].xyz[1] = y),
    );
    if (measured.length >= 20) wind();
    else
      for (const j of [0, 2])
        if (points.some((p) => p.known[j]))
          fill(points.map((p) => (p.known[j] ? p.xyz[j] : null))).forEach(
            (v, i) => (points[i].xyz[j] = v),
          );
  }
  return points.map(({ grade, xyz }) => ({ grade, xyz }));

  function fill(values) {
    const out = values.slice();
    let prev = -1;
    for (let i = 0; i <= values.length; i++) {
      if (i < values.length && values[i] === null) continue;
      for (let k = prev + 1; k < i; k++)
        out[k] =
          prev < 0
            ? values[i]
            : i === values.length
              ? values[prev]
              : values[prev] + ((values[i] - values[prev]) * (k - prev)) / (i - prev);
      prev = i;
    }
    return out;
  }
  // Środek i pół szerokości choinki na danej wysokości w jednym ujęciu.
  function outline(view) {
    const all = view.filter(Boolean);
    return (y) => {
      let near = [];
      for (let d = 0.09; near.length < 12 && d <= 1.1; d *= 1.5)
        near = all.filter((p) => Math.abs(p[1] - y) <= d);
      const u = near.map((p) => p[0]);
      const a = Math.min(...u), b = Math.max(...u);
      return [(a + b) / 2, Math.max(0.03, (b - a) / 2)];
    };
  }
  function wind() {
    const outlines = axes.map((v) => (v.some(Boolean) ? outline(v) : null));
    // Skrajna widoczna dioda leży około 75° od osi kamery.
    const EDGE = Math.sin((75 * Math.PI) / 180);
    const angle = points.map((p, i) => {
      let sx = 0, cz = 0;
      axes.forEach((view, k) => {
        if (!view[i]) return;
        const [c, h] = outlines[k](view[i][1]);
        let s = Math.max(-1, Math.min(1, (view[i][0] - c) / h)) * EDGE;
        if (k === 1 || k === 2) s = -s;
        const a = Math.asin(s) + (k * Math.PI) / 2, w = Math.cos(Math.asin(s));
        sx += w * Math.sin(a);
        cz += w * Math.cos(a);
      });
      return sx || cz ? Math.atan2(sx, cz) : null;
    });
    const known = angle.flatMap((a, i) => (a === null ? [] : [i]));
    // Kierunek i tempo owinięcia z sąsiednich zmierzonych diod.
    const rates = [];
    for (let k = 1; k < known.length; k++) {
      const a = known[k - 1], b = known[k];
      if (b - a <= 3) rates.push([a, wrap(angle[b] - angle[a]) / (b - a)]);
    }
    const way = rates.reduce((s, r) => s + r[1], 0) < 0 ? -1 : 1;
    const rate = (i) => {
      const near = rates
        .slice()
        .sort((a, b) => Math.abs(a[0] - i) - Math.abs(b[0] - i))
        .slice(0, 40)
        .map((r) => Math.abs(r[1]))
        .sort((a, b) => a - b);
      return near.length ? near[near.length >> 1] : (turns * TAU) / n;
    };
    // Kąt między dwiema zmierzonymi diodami.
    function travel(a, b) {
      let step = wrap(angle[b] - angle[a]);
      if (b - a <= 3) return step;
      // Niewidoczna taśma idzie dalej za choinką. Nie wraca przez przód.
      if (step * way < 0 && Math.abs(step) > Math.PI / 3) step += way * TAU;
      // Tyle pełnych obrotów, ile wynika z długości niewidocznej taśmy.
      const expected = ((rate(a) + rate(b)) / 2) * (b - a);
      let best = step;
      for (let m = 1; m < 40; m++) {
        const next = step + way * m * TAU;
        if (Math.abs(Math.abs(next) - expected) < Math.abs(Math.abs(best) - expected))
          best = next;
      }
      return best;
    }
    // Pojedyncza dioda widoczna w jednym ujęciu może świecić przez choinkę z tyłu.
    // Wybierz przód albo tył według diod, które leżą w dłuższych zmierzonych odcinkach.
    const solid = known.filter(
      (i) => known.filter((j) => Math.abs(i - j) <= 8).length >= 4,
    );
    const sides = points.map((_, i) => axes.flatMap((v, k) => (v[i] ? [k] : [])));
    for (const i of known) {
      if (solid.includes(i) || sides[i].length !== 1) continue;
      const a = solid.findLast((j) => j < i), b = solid.find((j) => j > i);
      if (a === undefined || b === undefined) continue;
      const guess = angle[a] + (travel(a, b) * (i - a)) / (b - a);
      const back = sides[i][0] * Math.PI + Math.PI - angle[i];
      if (Math.abs(wrap(back - guess)) < Math.abs(wrap(angle[i] - guess))) angle[i] = back;
    }
    const theta = angle.slice();
    for (let k = 1; k < known.length; k++) {
      const a = known[k - 1], b = known[k];
      const step = travel(a, b);
      for (let i = a + 1; i <= b; i++) theta[i] = theta[a] + (step * (i - a)) / (b - a);
    }
    const head = known[0], tail = known[known.length - 1];
    for (let i = 0; i < head; i++) theta[i] = theta[head] - way * rate(head) * (head - i);
    for (let i = tail + 1; i < n; i++) theta[i] = theta[tail] + way * rate(tail) * (i - tail);
    const place = [outlines[0] ?? outlines[2], outlines[1] ?? outlines[3]];
    points.forEach((p, i) => {
      const y = p.xyz[1];
      const x = place[0]?.(y), z = place[1]?.(y);
      const size = (x ?? z)[1];
      const [cx, hx] = x ?? [0.5, size], [cz, hz] = z ?? [0.5, size];
      const at = (c, h, v) => Math.max(0, Math.min(1, c + h * Math.max(-1, Math.min(1, v / EDGE))));
      if (!p.known[0]) p.xyz[0] = at(cx, hx, Math.sin(theta[i]));
      if (!p.known[2]) p.xyz[2] = at(cz, hz, Math.cos(theta[i]));
    });
  }
}
globalThis.model = model;
