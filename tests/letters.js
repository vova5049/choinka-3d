import assert from "node:assert/strict";
import "../web/geometry.js";
import "../web/letters.js";
const { letters, letterGrid } = globalThis.LetterKit;
assert.deepEqual(letters("ŚWIĄT ŁÓDŹ"), letters("SWIAT LODZ"));
assert.deepEqual(letters("E"), [[31, 16, 30, 16, 31]]);
assert.equal(letters("X".repeat(100)).length, 32);
for (const n of [150, 300, 720]) {
  const p = model(n, [], 6);
  const grid = letterGrid(p, null, 6);
  assert.equal(new Set(grid).size, 25);
  grid.forEach((i, k) => {
    assert.ok(p[i].xyz[2] >= 0.5);
    if (k % 5) assert.ok(p[i].xyz[0] > p[grid[k - 1]].xyz[0]);
    if (k >= 5) assert.ok(p[i].xyz[1] > p[grid[k - 5]].xyz[1]);
  });
}
const front = Array.from({ length: 25 }, (_, i) => [
  (i % 5) / 4,
  Math.floor(i / 5) / 4,
]);
const p = model(25, [front], 5);
assert.deepEqual(
  letterGrid(p, front, 5),
  front.map((_, i) => i),
);
front[12] = null;
assert.equal(letterGrid(p, front, 5)[12], 65535);
console.log("Siatka, przód i litery OK");
const { marqueeGrid, marqueePixel } = LetterKit;
for (const n of [150, 300, 720]) {
  const ids = marqueeGrid(model(n, [], 6), null, 6);
  assert.equal(ids.length, n === 150 ? 25 : 45);
  assert.ok(!ids.includes(65535));
  assert.equal(new Set(ids).size, ids.length);
}
for (const cols of [5, 7, 9]) {
  const chars = letters("EO"),
    period = 12 + cols - 2;
  const show = (k, step) => marqueePixel(chars, cols, k, step * 180 + 30);
  for (let k = 0; k < cols * 5; k++)
    for (let step = 0; step < period; step++) {
      if (k % cols) assert.equal(show(k, step), show(k - 1, step + 1));
      assert.equal(show(k, step), show(k, step + period));
    }
  assert.ok(show((cols - 5) / 2, 0));
  assert.ok(show((cols - 5) / 2 + 1, 6));
}
for (let gap = 0; gap <= 6; gap++) {
  const chars = letters("EE");
  for (let k = 0; k < gap; k++)
    assert.equal(LetterKit.marqueeIndex(chars, 5, 0, (5 + k) * 180, gap), -1);
  assert.equal(LetterKit.marqueeIndex(chars, 5, 0, (5 + gap) * 180, gap), 1);
}
assert.notDeepEqual(
  LetterKit.letterTint(3, 0, 0, 0, 0),
  LetterKit.letterTint(3, 0, 0, 0, 1),
);
for (const n of [150, 300, 720]) {
  const options = LetterKit.layouts(model(n, [], 6), null, 6);
  const best = LetterKit.pickLayout(options, 0);
  assert.equal(best.missing, 0);
  assert.ok(best.letter <= best.cols);
  assert.equal(best.letter, { 150: 5, 300: 8, 720: 10 }[n]);
  console.log("Auto", n, best.letter, best.cols);
}
for (const cols of [5, 6, 7, 8, 9, 10]) {
  const measured = Array.from({ length: cols * 5 }, (_, i) => [
    (i % cols) / (cols - 1),
    Math.floor(i / cols) / 4,
  ]);
  const fit = LetterKit.layouts(
    model(cols * 5, [measured], 5),
    measured,
    5,
    1,
  )[0];
  assert.equal(fit.missing, 0);
  assert.ok(fit.letter <= fit.cols);
  assert.equal(new Set(fit.grid).size, fit.grid.length);
}
