// Automatyczny pomiar położenia diod. Kamera stoi nieruchomo.
// 1. Dobierz ekspozycję i zmierz opóźnienie obrazu.
// 2. Zapal po 16 diod. Pomiń grupy, których kamera nie widzi.
// 3. W widocznych grupach zapal każdą diodę osobno i zapisz jasne punkty.
// 4. Wybierz najlepszy ciąg punktów, który może utworzyć taśma o stałym odstępie diod.
(function () {
  "use strict";

  const GROUP = 16;
  const MAX_SIDE = 1280;
  const SPOTS = 4;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // Suma prostokąta w stałym czasie.
  function integral(image, width, height) {
    const sums = new Float64Array((width + 1) * (height + 1));
    for (let y = 0; y < height; y++) {
      let row = 0;
      for (let x = 0; x < width; x++) {
        row += image[y * width + x];
        sums[(y + 1) * (width + 1) + x + 1] = sums[y * (width + 1) + x + 1] + row;
      }
    }
    return (x, y, r) => {
      const x0 = Math.max(0, x - r), x1 = Math.min(width, x + r + 1);
      const y0 = Math.max(0, y - r) * (width + 1), y1 = Math.min(height, y + r + 1) * (width + 1);
      return (sums[y1 + x1] - sums[y0 + x1] - sums[y1 + x0] + sums[y0 + x0]) /
        ((x1 - x0) * (y1 - y0) / (width + 1));
    };
  }

  // Znajdź ostre punkty, które pojawiły się między klatkami. Szeroka poświata odpada,
  // bo od środka odejmujemy średnią z otoczenia.
  function spots(on, off, noise, width, height, limit = SPOTS) {
    const change = new Float32Array(on.length);
    for (let i = 0; i < on.length; i++) change[i] = noise[i] > 25 ? 0 : on[i] - off[i];
    const mean = integral(change, width, height);
    const wide = Math.max(4, Math.round(width / 110));
    const score = new Float32Array(on.length), hot = [];
    for (let y = 1; y < height - 1; y++)
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x;
        if (change[i] > 6) {
          score[i] = mean(x, y, 1) - mean(x, y, wide);
          hot.push(i);
        }
      }
    const found = [];
    while (found.length < limit) {
      let best = 0;
      for (const i of hot) if (score[i] > score[best]) best = i;
      const peak = score[best];
      if (peak < 6 || (found.length && peak < found[0].peak * 0.15)) break;
      const cx = best % width, cy = Math.floor(best / width);
      let total = 0, sx = 0, sy = 0;
      for (let y = Math.max(0, cy - wide); y <= Math.min(height - 1, cy + wide); y++)
        for (let x = Math.max(0, cx - wide); x <= Math.min(width - 1, cx + wide); x++) {
          const i = y * width + x;
          if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) <= wide / 2) {
            const w = Math.max(0, score[i] - peak * 0.4);
            total += w;
            sx += w * (x + 0.5);
            sy += w * (y + 0.5);
          }
          score[i] = 0;
        }
      found.push({ x: sx / total, y: sy / total, peak });
    }
    return found;
  }

  // Najcięższy ciąg, w którym sąsiednie punkty nie są dalej, niż pozwala długość taśmy.
  function trace(candidates) {
    const peaks = candidates.flatMap((c) => (c.length ? [c[0].peak] : [])).sort((a, b) => a - b);
    if (peaks.length < 2) return candidates.map((c) => c[0] ?? null);
    const typical = peaks[Math.floor(peaks.length * 0.75)];
    const steps = [];
    for (let i = 1; i < candidates.length; i++) {
      const a = candidates[i - 1][0], b = candidates[i][0];
      if (a && b && Math.min(a.peak, b.peak) > typical * 0.4) steps.push(Math.hypot(a.x - b.x, a.y - b.y));
    }
    steps.sort((a, b) => a - b);
    // Odbicia dają długie skoki, dlatego odstęp wyznacza dolna połowa z zapasem.
    const pitch = Math.max(2, steps.length ? steps[Math.floor(steps.length * 0.5)] : 20) * 1.6;
    const nodes = [];
    let last = null;
    candidates.forEach((list, index) => {
      const from = nodes.length;
      for (const spot of list) {
        if (spot.peak < typical * 0.12) continue;
        // Słaby punkt jest częściej odbiciem niż diodą.
        const node = { ...spot, index, value: Math.min(1, spot.peak / typical), before: null };
        let best = 0;
        for (let k = 0; k < from; k++) {
          const p = nodes[k];
          if (p.total > best && Math.hypot(p.x - spot.x, p.y - spot.y) <= pitch * (index - p.index) + 3) {
            best = p.total;
            node.before = p;
          }
        }
        node.total = best + node.value;
        nodes.push(node);
        if (!last || node.total > last.total) last = node;
      }
    });
    const result = Array(candidates.length).fill(null);
    const chain = [];
    for (; last; last = last.before) chain.push(last);
    // Podziel ciąg na odcinki widoczne bez przerwy. Krótkie albo ciemne odcinki to odbicia.
    const runs = [];
    chain.reverse().forEach((p) => {
      const run = runs[runs.length - 1], q = run?.[run.length - 1];
      if (q && p.index - q.index <= 6 && Math.hypot(p.x - q.x, p.y - q.y) <= pitch * (p.index - q.index) + 3)
        run.push(p);
      else runs.push([p]);
    });
    // Taśma zmienia wysokość stopniowo. Krótki odcinek poza wysokością sąsiadów to odbicie, np. od podłogi.
    const ys = chain.map((p) => p.y).sort((a, b) => a - b);
    const tall = ys[Math.floor(ys.length * 0.95)] - ys[Math.floor(ys.length * 0.05)];
    const jumps = (run, k) => {
      if (run.length > 12) return false;
      const longer = (q) => q.length > run.length;
      const a = runs.slice(0, k).reverse().find(longer)?.at(-1), b = runs.slice(k + 1).find(longer)?.[0];
      if (!a || !b) return false; // na końcach taśmy nie ma z czym porównać
      const p = run[run.length >> 1];
      const expected = a.y + ((b.y - a.y) * (p.index - a.index)) / (b.index - a.index);
      return Math.abs(p.y - expected) > 0.17 * tall;
    };
    for (const [k, run] of runs.entries()) {
      if (jumps(run, k)) continue;
      const mean = run.reduce((s, p) => s + p.value, 0) / run.length;
      if (chain.length < 4 || mean >= (run.length > 1 ? 0.35 : 0.5)) for (const p of run) result[p.index] = p;
    }
    return result;
  }

  // camera: width, height, frame() → następna klatka jasności, exposures i expose(v) opcjonalnie.
  async function measure(camera, n, send, progress = () => {}, clock = { now: () => performance.now(), wait }) {
    const { width, height } = camera;
    const groups = Math.ceil(n / GROUP);
    const size = (g) => Math.min(GROUP, n - g * GROUP);
    const show = (on, first, count) => send(-1, on, first, count);
    const grab = async (count = 1) => {
      const sum = new Float32Array(width * height);
      for (let k = 0; k < count; k++) {
        const f = await camera.frame();
        for (let i = 0; i < sum.length; i++) sum[i] += f[i];
      }
      return count > 1 ? sum.map((v) => v / count) : sum;
    };
    let settle = 700;
    const after = async (on, first, count, frames = 1) => {
      await show(on, first, count);
      await clock.wait(settle);
      return grab(frames);
    };
    // Miejsca, które zmieniają się przy zgaszonej taśmie: ekran, telewizor, migające lampki.
    let noise = new Float32Array(width * height);
    const mark = (a, b) => {
      for (let i = 0; i < a.length; i++) {
        if (Math.abs(a[i] - b[i]) <= 25 || noise[i] === 254) continue;
        const x = i % width, y = Math.floor(i / width);
        for (let v = Math.max(0, y - 5); v <= Math.min(height - 1, y + 5); v++)
          for (let u = Math.max(0, x - 5); u <= Math.min(width - 1, x + 5); u++)
            noise[v * width + u] = Math.max(noise[v * width + u], 100);
        noise[i] = 254;
      }
    };
    async function disturbances() {
      noise = new Float32Array(width * height);
      await show(0, 0, 1);
      await clock.wait(settle + 300);
      const first = await grab();
      for (let k = 0; k < 20; k++) {
        await clock.wait(70);
        mark(first, await grab());
      }
    }

    // Wybierz najlepiej widoczną z kilku grup rozłożonych na taśmie.
    progress("Kalibracja: szukam diod w obrazie");
    // Automatyka kamery rozjaśnia ciemny obraz. Bez tej przerwy choinka wygląda jak zakłócenie.
    if (camera.exposures?.length) await camera.expose(camera.exposures[1] ?? camera.exposures[0]);
    await show(0, 0, 1);
    await clock.wait(camera.exposures?.length ? 1000 : 3000);
    await disturbances();
    let off = await after(0, 0, 1, 2);
    const probes = [];
    for (let k = 0; k < Math.min(groups, 12); k++) {
      const g = Math.floor(((k + 0.5) * groups) / Math.min(groups, 12));
      const spot = spots(await after(1, g * GROUP, size(g)), off, noise, width, height, 1)[0];
      if (spot?.peak >= 10) probes.push({ g, ...spot });
    }
    // Dioda musi zgasnąć i zapalić się w tym samym miejscu na polecenie.
    let probe = null;
    for (const p of probes.sort((a, b) => b.peak - a.peak)) {
      let same = true;
      for (let k = 0; same && k < 2; k++) {
        const dark = await after(0, 0, 1);
        const spot = spots(await after(1, p.g * GROUP, size(p.g)), dark, noise, width, height, 1)[0];
        same = spot && spot.peak > p.peak / 2 && Math.hypot(spot.x - p.x, spot.y - p.y) < width / 40;
      }
      if (same) {
        probe = p;
        break;
      }
    }
    if (!probe)
      throw new Error("Kamera nie widzi diod. Sprawdź kadr, zasilanie taśmy i zgaś światło.");
    const first = probe.g * GROUP, count = size(probe.g);

    // Wybierz najdłuższą ekspozycję, przy której dioda jest jeszcze małym punktem.
    const exposure = [];
    if (camera.exposures?.length) {
      progress("Kalibracja: ekspozycja");
      let best = null;
      for (const value of camera.exposures) {
        await camera.expose(value);
        off = await after(0, 0, 1);
        const on = await after(1, first, count);
        const top = spots(on, off, noise, width, height, 1)[0];
        if (!top) continue;
        let glare = 0, light = 0;
        for (let i = 0; i < on.length; i++) {
          if (noise[i] <= 25 && on[i] - off[i] > 100 && on[i] > 245) glare++;
          light += off[i];
        }
        const spread = glare / count / (width / 1280) ** 2;
        const rating = Math.min(top.peak, 90) - Math.max(0, spread - 12) * 2 - (light / off.length) * 0.4;
        exposure.push([value, top.peak, spread, light / off.length, rating]);
        // Przy podobnej ocenie wygrywa dłuższa ekspozycja, bo pokazuje też słabsze diody.
        if (!best || rating > best.rating + 5) best = { value, rating };
      }
      if (best) await camera.expose(best.value);
      off = await after(0, 0, 1);
    }

    progress("Kalibracja: opóźnienie obrazu");
    const on = await after(1, first, count);
    const lit = [];
    for (let i = 0; i < on.length; i++) if (noise[i] <= 25 && on[i] - off[i] > 30) lit.push(i);
    const level = (f) => lit.reduce((s, i) => s + f[i], 0) / lit.length;
    const high = level(on), low = level(off);
    let delay = 0;
    if (lit.length)
      for (let k = 0; k < 8; k++) {
        const target = k % 2;
        await show(target, first, count);
        const sent = clock.now();
        for (;;) {
          const f = await grab();
          const part = (level(f) - low) / (high - low);
          if ((target ? part > 0.8 : part < 0.2) || clock.now() - sent > 1000) break;
        }
        delay = Math.max(delay, clock.now() - sent);
      }
    settle = lit.length ? Math.min(700, delay + 50) : 400;

    await disturbances();
    off = await after(0, 0, 1, 2);

    const candidates = Array.from({ length: n }, () => []);
    const started = clock.now();
    let seen = 0;
    for (let g = 0; g < groups; g++) {
      const part = (clock.now() - started) / 1000;
      progress(`Mapowanie ${Math.round((100 * g) / groups)}% · znaleziono ${seen}` +
        (g > 2 ? ` · zostało około ${Math.ceil((part / g) * (groups - g))} s` : ""));
      await show(0, 0, 1);
      await clock.wait(settle + 100);
      const dark = await grab(2);
      mark(off, dark);
      off = dark;
      const all = await after(1, g * GROUP, size(g));
      if (!spots(all, off, noise, width, height, 1).length) continue;
      for (let i = g * GROUP; i < g * GROUP + size(g); i++) {
        candidates[i] = spots(await after(1, i, 1), off, noise, width, height);
        if (candidates[i].length) seen++;
      }
    }
    progress("Sprawdzam ciągłość taśmy");
    globalThis.TreeScan.report = { settle, exposure, disturbed: noise.filter((v) => v > 25).length / noise.length, seconds: (clock.now() - started) / 1000, candidates };
    return trace(candidates).map((p) => p && [p.x / width, p.y / height]);
  }

  // Kamera przeglądarki.
  function browserCamera(video) {
    if (!video.videoWidth || video.readyState < 2) throw new Error("Kamera nie dostarcza obrazu.");
    const scale = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement("canvas");
    const width = (canvas.width = Math.round(video.videoWidth * scale));
    const height = (canvas.height = Math.round(video.videoHeight * scale));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    const next = () => new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Kamera przestała dostarczać obraz.")), 3000);
      const done = () => { clearTimeout(timer); resolve(); };
      if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(done);
      else setTimeout(done, 50);
    });
    const camera = {
      width, height,
      async frame() {
        await next();
        context.drawImage(video, 0, 0, width, height);
        const { data } = context.getImageData(0, 0, width, height);
        const out = new Uint8Array(width * height);
        for (let i = 0, p = 0; i < out.length; i++, p += 4)
          out[i] = (54 * data[p] + 183 * data[p + 1] + 19 * data[p + 2]) >> 8;
        return out;
      },
      async release() {},
    };
    const track = video.srcObject?.getVideoTracks()[0];
    const can = track?.getCapabilities?.() ?? {};
    if (can.exposureTime && can.exposureMode?.includes("manual")) {
      const { min, max } = can.exposureTime;
      const top = Math.min(max, 660); // jednostka to 0,1 ms; dłużej niż dwie klatki nie ma sensu
      camera.exposures = [0, 1, 2, 3, 4, 5].map((k) => Math.max(min, top / 2 ** k));
      camera.expose = (v) => track.applyConstraints({ advanced: [{ exposureMode: "manual", exposureTime: v }] });
      camera.release = () => track.applyConstraints({ advanced: [{ exposureMode: "continuous" }] }).catch(() => {});
    }
    return camera;
  }

  async function scan(video, n, send, progress) {
    const camera = browserCamera(video);
    try {
      return await measure(camera, n, send, progress);
    } finally {
      await camera.release();
    }
  }

  globalThis.TreeScan = { scan, measure, spots, trace };
})();
