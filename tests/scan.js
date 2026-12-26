import assert from "node:assert/strict";
import { test } from "node:test";
import "../web/scan.js";
import "../web/geometry.js";
import { tree, camera } from "./choinka-sym.js";
const { measure } = globalThis.TreeScan;

for (const [name, options, sides, light] of [
  ["600 diod, jedno ujęcie", { n: 600, turns: 6 }, [0]],
  ["300 diod w drugą stronę, dwa ujęcia", { n: 300, turns: 5, way: -1, seed: 4 }, [0, 1]],
  ["300 diod przy zapalonych lampach", { n: 300, turns: 5, seed: 6 }, [0], { room: 70, power: 90 }],
  ["150 diod, cztery ujęcia", { n: 150, turns: 4, seed: 9 }, [0, 1, 2, 3]],
])
  test(name, async () => {
    const t = tree(options), views = [null, null, null, null];
    for (const side of sides) {
      const { cam, send, clock, truth } = camera(t, side, light);
      const found = await measure(cam, t.n, send, () => {}, clock);
      views[side] = found;
      let hit = 0, wrong = 0;
      truth.forEach((p, i) => {
        const q = found[i];
        if (!q) return;
        const near = p && Math.hypot((p[0] - q[0]) * cam.width, (p[1] - q[1]) * cam.height) < 4;
        near ? hit++ : wrong++;
      });
      const visible = truth.filter(Boolean).length;
      console.log(`${name}: strona ${side}, widoczne ${visible}, trafione ${hit}, błędne ${wrong}, czas ${Math.round(clock.now() / 1000)} s`);
      assert.ok(hit >= visible * 0.95, "za mało diod");
      assert.ok(wrong <= t.n * 0.02, "za dużo błędnych");
    }
    const points = globalThis.model(t.n, views, 6);
    const turn = (p) => Math.atan2(p[0] - 0.5, p[2] - 0.5);
    const errors = points
      .map((p, i) => Math.abs(((turn(p.xyz) - turn(t.pos[i]) + 9.42478) % 6.28319) - 3.14159) * 57.3)
      .sort((a, b) => a - b);
    const mid = errors[t.n >> 1], most = errors[Math.floor(t.n * 0.9)];
    console.log(`${name}: błąd kąta mediana ${mid.toFixed(0)}°, 90% diod poniżej ${most.toFixed(0)}°`);
    assert.ok(mid < 20 && most < (sides.length > 1 ? 40 : 60), `kąt ${mid} ${most}`);
  });

test("ciemny kadr daje zrozumiały błąd zamiast mapy", async () => {
  const t = tree({ n: 60 });
  t.hidden[0].fill(true);
  t.pos.forEach((p) => (p[1] = 0));
  const { cam, clock } = camera(t);
  await assert.rejects(measure(cam, 60, async () => {}, () => {}, clock), /Kamera nie widzi diod/);
});
