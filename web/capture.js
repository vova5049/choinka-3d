"use strict";
// ZIP bez kompresji. Zdjęcia i wideo są już skompresowane przez przeglądarkę.
const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
  let c = i;
  for (let n = 0; n < 8; n++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  return c >>> 0;
});
async function archive(files) {
  const local = [],
    central = [];
  let offset = 0,
    directorySize = 0;
  function header(size, signature) {
    const v = new DataView(new ArrayBuffer(size));
    v.setUint32(0, signature, true);
    return v;
  }
  for (const [name, blob] of files) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let crc = 0xffffffff;
    for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
    const label = enc.encode(name);
    const h = header(30, 0x04034b50);
    h.setUint16(4, 20, true);
    const date = new Date();
    h.setUint16(
      10,
      (date.getHours() << 11) |
        (date.getMinutes() << 5) |
        (date.getSeconds() >> 1),
      true,
    );
    h.setUint16(
      12,
      ((date.getFullYear() - 1980) << 9) |
        ((date.getMonth() + 1) << 5) |
        date.getDate(),
      true,
    );
    h.setUint32(14, ~crc, true);
    h.setUint32(18, bytes.length, true);
    h.setUint32(22, bytes.length, true);
    h.setUint16(26, label.length, true);
    const d = header(46, 0x02014b50);
    d.setUint16(4, 20, true);
    new Uint8Array(d.buffer, 6, 26).set(new Uint8Array(h.buffer, 4, 26));
    d.setUint32(42, offset, true);
    local.push(h, label, blob);
    central.push(d, label);
    offset += 30 + label.length + bytes.length;
    directorySize += 46 + label.length;
  }
  const end = header(22, 0x06054b50);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);
  return new Blob([...local, ...central, end], { type: "application/zip" });
}
function still(source) {
  const c = document.createElement("canvas");
  c.width = source.videoWidth || source.width;
  c.height = source.videoHeight || source.height;
  const g = c.getContext("2d");
  g.fillStyle = "#061619";
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(source, 0, 0);
  return new Promise((resolve, reject) =>
    c.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error("Brak obrazu."))),
      "image/jpeg",
      0.95,
    ),
  );
}
function report(text) {
  $("recordStatus").textContent = text;
}
async function capture(movie) {
  const track = video.srcObject?.getVideoTracks()[0];
  if (!track || track.readyState !== "live" || video.readyState < 2)
    throw Error("Włącz kamerę i poczekaj na obraz.");
  const now = new Date();
  const data = {
    ...mapData(),
    captured: now.toISOString(),
    view: plain($("side").selectedOptions[0]),
    panel: {
      effect: moviePlayer?.active ? "Film" : effectNames[effect],
      film: moviePlayer?.active ? moviePlayer.info() : null,
      level: +$("level").value,
      ink: plain($("ink").selectedOptions[0]),
      angle,
      rotate: $("rotate").checked,
      outline: $("outline").checked,
      quality: $("quality").checked,
      wire: $("wire").checked,
    },
    camera: { width: video.videoWidth, height: video.videoHeight },
    note: "Ustawienia dotyczą podglądu w panelu. Stan XIAO może być inny.",
    samples: [],
  };
  const files = [],
    start = performance.now();
  async function sample() {
    const at = performance.now();
    const prefix = String(data.samples.length + 1).padStart(2, "0");
    const [photo, preview] = await Promise.all([still(video), still(canvas)]);
    data.samples.push({
      prefix,
      ms: Math.round(at - start),
      panelMs: Math.round(at - started),
      angle,
      active: moviePlayer?.active
        ? "Film"
        : effectNames[currentEffect(effect, (at - started) / 1000)],
    });
    files.push(
      [prefix + "-kamera.jpg", photo],
      [prefix + "-model.jpg", preview],
    );
  }
  if (movie) {
    if (!window.MediaRecorder)
      throw Error("Ta przeglądarka nie obsługuje nagrywania. Użyj zdjęcia.");
    const mimeType = ["video/webm;codecs=vp8", "video/webm", "video/mp4"].find(
      (type) => MediaRecorder.isTypeSupported(type),
    );
    if (!mimeType) throw Error("Brak obsługi WebM lub MP4. Użyj zdjęcia.");
    const seconds = +$("duration").value;
    const rec = new MediaRecorder(new MediaStream([track]), {
      mimeType,
      videoBitsPerSecond: 3500000,
    });
    const chunks = [];
    const done = new Promise((resolve, reject) => {
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.onerror = () => reject(Error("Nie udało się nagrać filmu."));
      rec.onstop = resolve;
    });
    let pending = Promise.resolve(),
      failure = null;
    const take = () => {
      pending = pending.then(sample).catch((e) => {
        failure = e;
      });
    };
    rec.start(500);
    report("Trwa nagrywanie. Pozostało " + seconds + " s.");
    take();
    const interval = setInterval(() => {
      const left = Math.max(
        0,
        seconds - Math.floor((performance.now() - start) / 1000),
      );
      report("Trwa nagrywanie. Pozostało " + left + " s.");
    }, 500);
    const frames = setInterval(take, 4000);
    const stop = setTimeout(() => {
      if (rec.state === "recording") rec.stop();
    }, seconds * 1000);
    try {
      await done;
    } finally {
      clearInterval(frames);
      clearInterval(interval);
      clearTimeout(stop);
    }
    await pending;
    if (failure) throw failure;
    if (!chunks.length) throw Error("Nagranie jest puste.");
    files.push([
      mimeType.includes("mp4") ? "film.mp4" : "film.webm",
      new Blob(chunks, { type: mimeType }),
    ]);
  } else await sample();
  report("Pakuję materiały…");
  files.push(["choinka.json", new Blob([JSON.stringify(data, null, 2)])]);
  const zip = await archive(files);
  const a = $("saveCapture");
  if (a.hasAttribute("href")) URL.revokeObjectURL(a.href);
  a.hidden = false;
  a.download =
    "choinka-" +
    (movie ? "film-" : "foto-") +
    data.captured.slice(0, 19).replaceAll(":", "-") +
    ".zip";
  a.href = URL.createObjectURL(zip);
  a.click();

  report("Gotowe. Plik ZIP jest w pobranych.");
}
for (const id of ["photo", "movie"])
  action(id, async () => {
    try {
      await capture(id === "movie");
    } catch (e) {
      report(e.message);
      throw e;
    }
  });
