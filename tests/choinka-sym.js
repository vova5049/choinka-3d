// Sztuczna choinka: znane pozycje diod, igły, odbicia, poświata, stała i migająca lampka, szum.
export function tree({ n = 600, turns = 6, way = 1, seed = 1, cover = 0.15 } = {}) {
  let state = seed * 7919;
  const random = () => ((state = (state * 48271) % 2147483647) / 2147483647);
  const pos = [];
  let angle = random() * 6.28;
  for (let i = 0; i < n; i++) {
    const y = i / (n - 1), r = 0.1 + 0.4 * y;
    angle += (way * turns * 2 * Math.PI * (0.45 / (0.2 + 0.8 * y + 0.05))) / n / 1.0;
    pos.push([0.5 + r * Math.sin(angle), y + 0.015 * Math.sin(angle * 2), 0.5 + r * Math.cos(angle)]);
  }
  // Igły zasłaniają krótkie odcinki.
  const hidden = [0, 1, 2, 3].map(() => {
    const h = Array(n).fill(false);
    for (let i = 0; i < n; i++) if (random() < cover / 4) h.fill(true, i, i + 1 + Math.floor(random() * 6));
    return h;
  });
  return { n, pos, hidden, random };
}
// Obraz z kamery ustawionej z przodu (0), z prawej (1), z tyłu (2) albo z lewej (3).
export function camera({ n, pos, hidden, random }, side = 0, { width = 480, height = 400, delay = 130, period = 33, room = 12, power = 200 } = {}) {
  const base = new Uint8Array(width * height).fill(room);
  const seen = pos.map(([x, y, z], i) => {
    const [u, depth] = [[x, z], [1 - z, x], [1 - x, 1 - z], [z, 1 - x]][side];
    const r = Math.hypot(x - 0.5, z - 0.5);
    return { px: width * (0.22 + 0.5 * u), py: height * (0.06 + 0.86 * y), on: (depth - 0.5) / r > 0.2 && !hidden[side][i] };
  });
  let now = 0, lit = pos.map((_, i) => i), queue = [], gain = 1, last = 0;
  const paint = (f, x, y, level, s) => {
    const r = Math.ceil(3 * s);
    for (let v = Math.max(0, Math.floor(y) - r); v <= Math.min(height - 1, Math.floor(y) + r); v++)
      for (let u = Math.max(0, Math.floor(x) - r); u <= Math.min(width - 1, Math.floor(x) + r); u++) {
        const i = v * width + u;
        f[i] = Math.min(255, f[i] + level * Math.exp(-((u + 0.5 - x) ** 2 + (v + 0.5 - y) ** 2) / (2 * s * s)));
      }
  };
  return {
    truth: seen.map((p) => (p.on ? [p.px / width, p.py / height] : null)),
    send: async (bit, on, first, count) => {
      queue.push([now + delay, on ? Array.from({ length: count }, (_, k) => first + k) : []]);
      now += 15;
    },
    clock: { now: () => now, wait: async (ms) => { now += ms; } },
    cam: {
      width, height,
      async frame() {
        now += period;
        while (queue.length && queue[0][0] <= now) lit = queue.shift()[1];
        gain += ((lit.length > 20 ? 1 : room > 50 ? 1.2 : 2.2) - gain) * (1 - Math.exp((last - now) / 600)); // automatyka kamery
        last = now;
        const f = Float32Array.from(base, (v, i) => Math.min(255, v * gain * (i % 7 === 0 ? (room > 50 ? 1.3 : 2.2) : 1)));
        paint(f, width * 0.9, height * 0.2, 240, 6); // lampa
        if (Math.floor(now / 830) % 2) paint(f, width * 0.88, height * 0.7, 250, 3); // migający ekran, jaśniejszy od diod
        for (const i of lit) {
          const p = seen[i];
          if (p.on) paint(f, p.px, p.py, power, 1.1);
          else if (pos[i][1] > 0.2) paint(f, p.px, p.py, 25, 14); // poświata zza choinki
          if (i % 3 === 0) paint(f, width * (0.76 + 0.08 * pos[i][0]), height * 0.9, p.on ? 60 : 45, 1.2); // podłoga
        }
        for (let i = 0; i < f.length; i++) f[i] = Math.max(0, Math.min(255, f[i] + 5 * (random() - 0.5)));
        return Uint8Array.from(f);
      },
    },
  };
}
