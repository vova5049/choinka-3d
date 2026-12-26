import '../web/geometry.js'; import assert from 'node:assert/strict';
const front=[[0,0],null,[1,1]],right=[[1,0],[0,.5],[.5,1]];
const points=model(3,[front,right,null,null],6);
assert.deepEqual(points.map(p=>p.grade),[2,1,2]);
assert.deepEqual(points.map(p=>p.xyz),[[0,0,0],[.5,.5,1],[1,1,.5]]);
for(const n of [1,150,300,720])for(const p of model(n,[],6)){
  assert.equal(p.grade,0);
  assert(p.xyz.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
}
// Taśma idzie spiralą. Kamera widzi przód i jedną diodę z tyłu, prześwitującą przez choinkę.
{
  const n = 400, laps = 4, views = [Array(n).fill(null), [], [], []];
  const truth = Array.from({ length: n }, (_, i) => {
    // Za choinką diody leżą rzadziej w kącie, bo taśma odstaje od gałęzi.
    const lap = (i / n) * laps, f = lap % 1;
    return 2 * Math.PI * Math.floor(lap) + (f < 0.4 ? (f / 0.4) * 2.6 - 1.3 : 1.3 + ((f - 0.4) / 0.6) * (2 * Math.PI - 2.6));
  });
  truth.forEach((a, i) => {
    if (Math.cos(a) > 0.3 || i === 170)
      views[0][i] = [0.5 + 0.2 * Math.sin(a), 0.1 + (0.8 * i) / n];
  });
  const points = model(n, views, laps);
  const wrong = points.filter(
    (p, i) => i > 10 && i < 340 && Math.cos(truth[i]) < -0.3 && p.xyz[2] > 0.5,
  );
  assert.equal(wrong.length, 0, "tył taśmy trafił na przód");
  assert.ok(points[170].xyz[2] < 0.5 && points[120].xyz[2] > 0.8);
}
console.log("Geometria OK");
