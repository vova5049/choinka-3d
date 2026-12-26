const effectNames = [
  "Fala",
  "Tęcza",
  "Śnieg",
  "Napis",
  "Stały",
  "Pierścienie",
  "Spirala",
  "Radar",
  "Echo",
  "Kurtyna",
  "Pokaz 3D",
  "Skos",
  "Głębia",
  "Kula",
  "Sześcian",
  "Torus",
  "Bryły 3D",
  "Serce",
  "Błyskawica",
  "Nuta",
  "Gwiazda",
  "Choinka",
  "Śnieżynka",
  "Ogień",
  "Wiatrak",
  "Kometa",
  "Promienie",
  "Pasy",
  "Łuk tęczy",
  "Kręgi",
  "Fale",
  "Deszcz",
  "Galeria",
];
const effectNotes = [
  "Złote i turkusowe pierścienie wędrują od podstawy do czubka.",
  "Dwie kolorowe wstęgi obracają się wokół pnia.",
  "Zielony promień z poświatą obiega pionową oś choinki.",
  "Fale światła rozchodzą się ze środka choinki we wszystkich kierunkach.",
  "Jasna pionowa linia przesuwa granicę czerwieni i błękitu.",
  "",
  "Ukośne pasy zmieniają kierunek wokół pnia.",
  "Błękitna fala biegnie od tyłu choinki w stronę widza.",
  "Po obwodzie kuli przesuwa się złoty refleks.",
  "Sześcian obraca się. Błękitne linie pokazują bliższe krawędzie.",
  "Torus kołysze się. Dwa kolory rozdzielają jego kontury.",
  "",
  "Czerwone serce bije: dwa uderzenia i przerwa. Działa bez komputera.",
  "Turkusowa błyskawica błyska dwa razy i przygasa. Działa bez komputera.",
  "Niebieska nuta pulsuje i kołysze się. Działa bez komputera.",
  "Złota gwiazda kołysze się i migocze. Działa bez komputera.",
  "Zielona choinka ze złotą gwiazdą pulsuje. Działa bez komputera.",
  "Błękitna śnieżynka obraca się. Działa bez komputera.",
  "Płomień migocze: żółty na dole, czerwony na czubku. Działa bez komputera.",
  "Kolorowy wiatrak obraca się. Działa bez komputera.",
  "Kometa krąży wokół środka. Działa bez komputera.",
  "Kolorowe promienie obracają się. Działa bez komputera.",
  "Szerokie pasy obracają się przez całą choinkę. Działa bez komputera.",
  "Łuki tęczy pulsują. Działa bez komputera.",
  "Kręgi rosną od środka. Działa bez komputera.",
  "Kolorowe fale płyną w bok. Działa bez komputera.",
  "Kolorowe krople spadają. Działa bez komputera.",
];
function currentEffect(id, t) {
  if (id === 16) return 13 + (Math.floor(t / 8) % 3);
  if (id === 32) return 17 + (Math.floor(t / 10) % 15);
  if (id !== 10) return id;
  const k = Math.floor(t / 12) % 10;
  return 5 + k + (k >= 5 ? 1 : 0);
}
function band(phase, width) {
  const d = Math.abs(phase - Math.floor(phase + 0.5));
  const u = Math.max(0, 1 - d / width);
  return u * u * (3 - 2 * u);
}
// Ta sama geometria, faza i proporcje kolorów co w main/spatial.h.
function spatial(id, x, y, z, t, frame) {
  const u = x - 0.5,
    v = z - 0.5;
  const active = currentEffect(id, t);
  if (active >= 17) return motif(active, x, y, t);
  let a, b, phase;
  switch (active) {
    case 5:
      a = band(2 * y + 0.5 * t, 0.23);
      b = band(2 * y + 0.5 * t + 0.5, 0.18);
      return [0.02 + a, 0.03 + 0.46 * a + 0.84 * b, 0.09 + b];
    case 6:
      phase = Math.atan2(u, v) / (2 * Math.PI) + 1.65 * y - 0.25 * t;
      a = band(phase, 0.22);
      b = band(phase + 0.5, 0.22);
      return [0.06 + a, 0.01 + 0.84 * b, 0.12 + 0.43 * a + b];
    case 7:
      phase = Math.atan2(u, v) / (2 * Math.PI) - t / 3;
      a = band(phase, 0.072);
      b = band(phase + 0.105, 0.18);
      return [
        0.68 * a,
        0.04 + 0.94 * a + 0.48 * b,
        0.025 + 0.43 * a + 0.14 * b,
      ];
    case 8:
      phase = 2.4 * Math.hypot(u, y - 0.56, v) - 0.5 * t;
      a = band(phase, 0.23);
      b = band(phase + 0.23, 0.27);
      return [
        0.045 + 0.68 * a + 0.45 * b,
        0.015 + 0.82 * a,
        0.13 + a + 0.78 * b,
      ];
    case 9: {
      const d = x - (0.5 + 0.53 * Math.sin((Math.PI / 2) * t));
      a = Math.max(0, 1 - Math.abs(d) * 7);
      b = Math.min(1, Math.max(0, 0.5 + 6 * d));
      return [
        a + 0.55 * (1 - b),
        0.055 + 0.92 * a,
        0.025 + 0.78 * b + 0.38 * a,
      ];
    }
    case 11: {
      const m = frame ?? TreeObjects.motionFrame(11, t);
      phase = 1.55 * (u * m.cy + v * m.sy) + 1.25 * y - 0.5 * t;
      a = band(phase, 0.23);
      b = band(phase + 0.5, 0.19);
      return [0.06 + a + 0.27 * b, 0.025 + 0.68 * a, 0.09 + b];
    }
    case 12:
      a = band(z - 0.25 * t, 0.16);
      b = band(z - 0.25 * t + 0.22, 0.24);
      return [0.015 + 0.8 * a, 0.04 + a + 0.28 * b, 0.12 + 0.85 * a + 0.93 * b];
    case 13:
    case 14:
    case 15: {
      const m = frame ?? TreeObjects.motionFrame(currentEffect(id, t), t);
      return TreeObjects.contour(m, u, y);
    }
    default:
      phase = Math.floor(x * 9) * 0.38197 + Math.floor(z * 9) * 0.61803;
      a = band(y + phase - 0.45 * t, 0.105);
      return [0.013 + a, 0.022 + a, 0.1 + 0.9 * a];
  }
}
// Odpowiednik motif() z main/spatial.h.
const motifInk = [
  [1, 0.192, 0.345],
  [1, 0.71, 0.133],
  [0.165, 0.914, 0.796],
  [0.4, 0.678, 1],
  [0.918, 0.404, 1],
];
// Kołysanie, jego tempo, obrót, rozmiar, pion.
const motifMoves = [
  [0, 0, 0, 1.22, 1],
  [0.22, 1.6, 0, 1.45, 2],
  [0.25, 1.6, 0, 1.2, 4],
  [0.2, 1.6, 0, 1.25, 14],
  [0, 0, 0, 0.9, 14],
  [0, 0, 0.48, 1.1, 2],
  [0.12, 5, 0, 1.2, 4],
  [0, 0, -1, 1.45, 0],
  [0, 0, 2, 1.5, 0],
  [0, 0, 0.52, 1.45, 0],
  [0, 0, 0.8, 1.45, 0],
  [0, 0, 0, 1.2, 6],
  [0, 0, 0, 1.3, 0],
  [0, 0, 0, 1.2, 0],
  [0, 0, 0, 1.2, 0],
];
// Dwa uderzenia i przerwa, jak w sercu. Wynik 0..1.
function heartbeat(t) {
  const p = t % 1.4;
  let k = 0;
  for (let i = 0; i < 2; i++) {
    const d = p - 0.1 - 0.34 * i,
      u = d < 0 ? 1 + d / 0.1 : 1 - d / (i ? 0.55 : 0.3);
    k = Math.max(k, u * (i ? 0.8 : 1));
  }
  return k * k * (3 - 2 * k);
}
// Jasność całej klatki 0..1. Płytka stosuje ją w limicie mocy.
function pulse(id, t) {
  switch (currentEffect(id, t)) {
    case 17:
      return 0.34 + 0.66 * heartbeat(t);
    case 18: {
      const p = t % 1.9,
        k = p >= 0.24 ? 1 - (p - 0.24) / 0.8 : 1 - p / 0.16;
      return 0.25 + 0.75 * Math.max(0, k);
    }
    case 20:
      return 0.7 + 0.3 * Math.sin(3 * t);
    case 23:
      return 0.75 + 0.25 * Math.sin(9 * t) * Math.sin(5.3 * t);
    default:
      return 1;
  }
}
function motif(id, x, y, t) {
  const [swing, rate, spin, zoom, drop] = motifMoves[id - 17];
  const angle = swing * Math.sin(rate * t) + spin * t;
  const heart = id === 17,
    beat = heart ? 0.92 + 0.12 * heartbeat(t) : 0.97 + 0.11 * Math.sin(4 * t),
    sy = Math.sin(angle),
    cy = Math.cos(angle);
  const px = (127 * x - 64) / zoom / beat,
    py = ((127 * y - 64 - drop) / zoom - 4) / beat;
  let c = [0, 0, 0];
  const over = (color, d) => {
    const k = Math.min(1, Math.max(0, (d + 1.5) / 3));
    c = c.map((v, i) => v + (color[i] - v) * k);
  };
  if (id === 29) {
    const r = Math.hypot(px, py);
    for (let i = 0; i < 3; i++)
      over(motifInk[2 + i], 4.5 - Math.abs(r - 4 - ((19 * i + 18 * t) % 57)));
    return c;
  }
  if (id === 30) {
    for (let i = -3; i <= 3; i++)
      over(
        motifInk[(i + 4) % 5],
        6.5 - Math.abs(py - 25 * i - 15 * Math.sin(0.065 * px + 3 * t + i)),
      );
    return c;
  }
  if (id === 31) {
    for (let i = 0; i < 7; i++) {
      const top = ((65 * t + 53 * i) % 176) - 88,
        dy = Math.max(top - py, py - top - 28, 0);
      over(motifInk[(2 + i) % 5], 6.5 - Math.hypot(px - 17 * i + 51, dy));
    }
    return c;
  }
  const u = (cy * px + sy * py) / 4 + 15.5,
    v = (cy * py - sy * px) / 4 + 15.5;
  if (!(u >= 0 && v >= 0 && u < 31 && v < 31)) return c;
  const i = Math.floor(u),
    j = Math.floor(v),
    fx = u - i,
    fy = v - j,
    p = motifMaps[id - 17],
    o = 96 * j + 3 * i;
  const q = c.map(
    (_, k) =>
      ((p[o + k] * (1 - fx) + p[o + k + 3] * fx) * (1 - fy) +
        (p[o + k + 96] * (1 - fx) + p[o + k + 99] * fx) * fy) /
      255,
  );
  // Złoto z galerii: śnieżynka jest błękitna, ogień żółty na dole i czerwony na czubku.
  if (id === 22) return [0.6 * q[2], q[1], q[0]];
  if (id === 23) {
    const k = Math.max(q[0], q[1]),
      heat = 0.45 + 0.013 * (py + 9 * Math.sin(7 * t + 0.08 * px)) + 0.2 * q[2];
    return [k, k * Math.min(0.85, Math.max(0.08, heat)), 0];
  }
  return q;
}
globalThis.TreeEffects = { effectNames, spatial, currentEffect, pulse };
