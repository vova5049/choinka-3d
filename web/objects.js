// Rzut od przodu. Pomijamy trzy krawędzie wychodzące z ukrytego wierzchołka.
function cubeEdges(yaw, pitch) {
  const sy = Math.sin(yaw),
    cy = Math.cos(yaw),
    sx = Math.sin(pitch),
    cx = Math.cos(pitch);
  const pts = Array.from({ length: 8 }, (_, i) => {
    const u = i & 1 ? 0.205 : -0.205,
      v = i & 2 ? 0.205 : -0.205,
      w = i & 4 ? 0.205 : -0.205;
    return [cy * u + sy * (sx * v + cx * w), cx * v - sx * w];
  });
  const edges = [];
  for (let i = 0; i < 8; i++)
    for (const bit of [1, 2, 4]) {
      const j = i | bit;
      if (i === j || i === 1 || j === 1) continue;
      const [x, y] = pts[i],
        dx = pts[j][0] - x,
        dy = pts[j][1] - y;
      edges.push({
        x,
        y,
        dx,
        dy,
        inv: 1 / (dx * dx + dy * dy),
        inner: i === 6 || j === 6,
      });
    }
  return edges;
}
function motionFrame(id, t) {
  const a = (t * Math.PI) / 4,
    sy = Math.sin(a),
    cy = Math.cos(a);
  const m = { id, sy, cy, x: 0, y: 0.585 };
  if (id === 13) {
    m.x = 0.096 * sy;
    m.y += 0.083 * Math.sin(2 * a);
    m.radius = 0.258 + 0.026 * cy;
  } else if (id === 14) m.edges = cubeEdges(0.59 + 0.24 * sy, 0.44 + 0.17 * cy);
  else if (id === 15) {
    m.y += 0.048 * cy;
    m.tilt = 0.79 + 0.13 * Math.sin(2 * a);
    m.sy = Math.sin(0.48 * sy);
    m.cy = Math.cos(0.48 * sy);
  }
  return m;
}
function contour(m, x, y) {
  x -= m.x;
  y -= m.y;
  let d,
    width = 0.055,
    inner = false;
  if (m.id === 13) d = Math.abs(Math.hypot(x, y) - m.radius);
  else if (m.id === 14) {
    let best = 1;
    for (const e of m.edges) {
      const u = x - e.x,
        v = y - e.y;
      const f = Math.min(1, Math.max(0, (u * e.dx + v * e.dy) * e.inv));
      const d2 = (u - f * e.dx) ** 2 + (v - f * e.dy) ** 2;
      if (d2 < best) {
        best = d2;
        inner = e.inner;
      }
    }
    d = Math.sqrt(best);
    width = 0.043;
  } else {
    const r = Math.hypot(m.cy * x + m.sy * y, (m.cy * y - m.sy * x) / m.tilt);
    inner = r < 0.255;
    d = Math.abs(r - (inner ? 0.164 : 0.346));
    width = 0.05;
  }
  let k = Math.min(1, Math.max(0, (width - d) / (width * 0.72)));
  k = k * k * (3 - 2 * k);
  if (m.id === 13) {
    const g = Math.max(0, (x * m.sy - y * m.cy) / m.radius);
    return [k, k * (0.36 + 0.57 * g), k * (0.025 + 0.51 * g)];
  }
  if (m.id === 14)
    return inner ? [0.06 * k, 0.35 * k, 0.92 * k] : [0.38 * k, k, 0.92 * k];
  return inner ? [0.46 * k, 0.16 * k, k] : [k, 0.22 * k, 0.61 * k];
}
function drawGuide(ctx, m, project) {
  ctx.save();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = ["#ffb34e", "#58ecf8", "#f185ff"][m.id - 13];
  ctx.globalAlpha = 0.48;
  const point = (x, y) => project(x + m.x, y + m.y - 0.5, 0);
  ctx.beginPath();
  if (m.id === 14) {
    for (const e of m.edges) {
      const a = point(e.x, e.y),
        b = point(e.x + e.dx, e.y + e.dy);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
  } else
    for (const r of m.id === 13 ? [m.radius] : [0.164, 0.346]) {
      for (let i = 0; i <= 96; i++) {
        const t = (i * Math.PI) / 48,
          x = r * Math.cos(t),
          y = r * Math.sin(t) * (m.tilt ?? 1);
        const p = point(m.cy * x - m.sy * y, m.sy * x + m.cy * y);
        if (!i) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
    }
  ctx.stroke();
  ctx.restore();
}
globalThis.TreeObjects = { motionFrame, contour };
