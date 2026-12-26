import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import "../web/letters.js";
const { letters, packCell, textSample } = LetterKit;
const chars = letters("EO");
let cases = 0;
for (const line of readFileSync(process.argv[2], "utf8").trim().split("\n")) {
  if (line.startsWith("step")) {
    console.log(line);
    continue;
  }
  const [mode, style, gap, k, ms, ...rgb] = line.split(" ").map(Number);
  const offset = [(k % 7) - 3, ((k * 3) % 7) - 3];
  const sample = textSample(
    chars,
    5,
    k,
    ms,
    gap,
    style,
    mode,
    offset,
    (6 + style * 9) * 10,
    5 + (gap % 6),
  ) ?? [0, 0, 0];
  sample.forEach((v, j) =>
    assert.ok(Math.abs(Math.round(120 * v) - rgb[j]) <= 1, line + " " + sample),
  );
  cases++;
}
assert.equal(cases, 34125);
assert.deepEqual(packCell(719, [-3, 3]), [207, 118]);
assert.deepEqual(packCell(65535), [255, 255]);
console.log(cases, "porównań napisu C/JS OK");
