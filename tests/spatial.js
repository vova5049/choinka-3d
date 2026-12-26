import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../web/objects.js";
import "../web/geometry.js";
import "../web/motifs.js";
import "../web/spatial.js";
const { spatial, effectNames, currentEffect, pulse } = TreeEffects;
const lines = readFileSync(process.argv[2], "utf8").trim().split("\n");
assert.equal(lines.length, 7424);
for (const line of lines) {
  const [id, x, y, z, t, ...rgb] = line.split(" ").map(Number);
  const c = spatial(id, x / 255, y / 255, z / 255, t).map((v) => v * v);
  const k = ((180 / 255) * 120) / (1 + c[0] + c[1] + c[2]);
  c.forEach((v, i) =>
    assert.ok(Math.abs(Math.trunc(v * k) - rgb[i]) <= 1, line),
  );
}
assert.deepEqual(
  [0, 12, 24, 36, 48, 60, 72, 84, 96, 108, 120].map((t) =>
    currentEffect(10, t),
  ),
  [5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 5],
);
assert.deepEqual(
  [0, 10, 149, 150].map((t) => currentEffect(32, t)),
  [17, 18, 31, 17],
);
const src = readFileSync("main/ha.c", "utf8");
assert.deepEqual(
  JSON.parse("[" + src.match(/effects\[\] = \{([^}]+)\}/)[1] + "]"),
  effectNames,
);
console.log("7424 próbek C/JS, kolejność taśmy, pokaz oraz lista HA OK");

const { motionFrame, contour } = TreeObjects;
assert.deepEqual(
  [0, 8, 16, 24].map((t) => currentEffect(16, t)),
  [13, 14, 15, 13],
);
for (let id = 13; id <= 15; id++) {
  for (const t of [0, 0.83, 2, 4.6, 7.99]) {
    const m = motionFrame(id, t);
    if (id === 14) {
      assert.equal(m.edges.length, 9);
      for (const e of m.edges)
        assert.ok(contour(m, e.x + e.dx / 2, m.y + e.y + e.dy / 2)[2] > 0.5);
    } else assert.deepEqual(contour(m, m.x, m.y), [0, 0, 0]);
  }
  for (const n of [150, 300]) {
    const points = model(n, [], 6);
    let min = n,
      max = 0;
    for (let frame = 0; frame < 160; frame++) {
      const m = motionFrame(id, frame / 10);
      const lit = points.filter(
        ({ xyz: [x, y] }) => Math.max(...contour(m, x - 0.5, y)) > 0.25,
      ).length;
      min = Math.min(min, lit);
      max = Math.max(max, lit);
    }
    console.log(effectNames[id], n, min, max);
    assert.ok(min > 0 && max < n);
  }
}

// Serce: wcięcie u góry jest ciemne, płaty i środek świecą, czubek mieści się na choince.
const lit = (id, x, y) => Math.max(...spatial(id, x, y, 0.9, 0)) > 0.5;
assert.ok(lit(17, 0.3, 0.33) && lit(17, 0.7, 0.33) && lit(17, 0.5, 0.65));
assert.ok(!lit(17, 0.5, 0.31) && !lit(17, 0.1, 0.9) && !lit(17, 0.5, 0.05));
for (let x = 0; x <= 1; x += 0.02)
  for (let t = 0; t < 1.4; t += 0.05)
    assert.ok(Math.max(...spatial(17, x, 1, 0.9, t)) < 0.9);
// Puls: mocne uderzenie, słabsze uderzenie, przerwa. Inne efekty bez zmian.
assert.ok(pulse(17, 0.1) > 0.99 && pulse(17, 0.44) > 0.85);
assert.ok(pulse(17, 0.34) < 0.5 && pulse(17, 1.2) < 0.35);
assert.ok(pulse(19, 1.2) === 1 && pulse(32, 1.2) < 0.35 && pulse(32, 21.2) === 1);
assert.ok(lit(18, 0.5, 0.5) && !lit(18, 0.1, 0.1) && !lit(18, 0.9, 0.95));
assert.ok(pulse(18, 0) === 1 && pulse(18, 0.2) < 0.26 && pulse(18, 0.24) === 1);
for (let id = 0; id < 33; id++)
  for (let t = 0; t < 20; t += 0.07)
    assert.ok(pulse(id, t) >= 0.2 && pulse(id, t) <= 1, "puls " + id);
// Gwiazda, choinka, śnieżynka i ogień mieszczą się na choince.
for (const id of [20, 21, 22, 23])
  for (let t = 0; t < 6; t += 0.3)
    for (let x = 0; x <= 1; x += 0.05)
      assert.ok(!lit(id, x, 0.03), "czubek " + id);
assert.ok(spatial(22, 0.5, 0.62, 0.9, 0)[2] > 0.5 && spatial(23, 0.5, 0.6, 0.9, 0)[0] > 0.5);
assert.ok(lit(19, 0.2, 0.82) && !lit(19, 0.5, 0.55) && !lit(19, 0.1, 0.1));
