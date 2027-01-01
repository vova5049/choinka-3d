"use strict";
const $ = (id) => document.getElementById(id),
  msg = (s) => ($("msg").textContent = s);
const hex = (bytes) =>
  Array.from(bytes, (v) => v.toString(16).padStart(2, "0")).join("");
const enc = new TextEncoder(),
  video = $("video"),
  canvas = $("tree"),
  ctx = canvas.getContext("2d");
let views = [null, null, null, null],
  n = +$("num").value,
  points,
  effect = 0,
  angle = 0,
  chars,
  grid,
  offsets = [],
  cells,
  started = 0,
  busy = false;
let port, writer, pending, moviePlayer;
const lan =
  location.protocol === "https:" &&
  document.documentElement.hasAttribute("data-xiao");
async function post(path, body) {
  const r = await fetch(path, {
    method: "POST",
    headers: { "X-Choinka": "1" },
    body,
    signal: AbortSignal.timeout(path === "/ota" ? 300000 : 15000),
  });
  if (!r.ok) throw Error("XIAO odrzuciło dane (" + r.status + ").");
  return r.text();
}
let stepMs = 180,
  layoutOptions = [],
  frontAspect = 1,
  exact = null,
  gain = null,
  // Długość całej taśmy. Mapa może obejmować tylko jej część, a prąd pobierają wszystkie diody.
  strip = n,
  stripTyped = false;
function setSpeed() {
  const next = 10 * (51 - +$("rate").value);
  const now = performance.now();
  if (effect === 3) started = now - ((now - started) * next) / stepMs;
  stepMs = next;
  $("rateLabel").textContent =
    (1000 / stepMs).toFixed(1).replace(".", ",") + " kol./s";
}
$("rate").oninput = () => {
  $("autoRate").checked = false;
  setSpeed();
};
function automaticRate() {
  if (!$("autoRate").checked) return;
  // Zbliżony czas przejścia jednej litery niezależnie od szerokości.
  const stride = +$("letterWidth").value + +$("gap").value;
  $("rate").value = 51 - Math.max(9, Math.min(22, Math.round(108 / stride)));
  setSpeed();
}
$("autoRate").onchange = automaticRate;
$("autoWidth").onchange = applyLayout;
function ack(line) {
  if (line.startsWith("@INFO ")) {
    const [, configured, wifi, clock, mqtt, count] = line
      .split(" ")
      .map(Number);
    const fields = line.split(" ");
    // Po pierwszym Auto płytka zna długość całej taśmy. Wcześniej tylko długość zapisanej mapy.
    const known = +fields[13] || count;
    if (!stripTyped) strip = known;
    if (known >= 1 && known <= 720 && known !== n && !$("num").dataset.known && !views.some(Boolean)) {
      n = known;
      $("num").value = n;
      rebuild();
    }
    $("num").dataset.known = "1";
    if (fields.length >= 12) {
      const idle = +fields[7];
      $("frontOnly").checked = fields[12] === "1";
      $("idle").value = idle === 65535 ? "" : idle;
      $("powerInfo").textContent =
        idle === 65535
          ? "Auto WS2812B · cel średni 1 A · do " + Math.max(0, 800 - known) + " mA na światło"
          : idle > 0 && idle < 580
            ? "Budżet na świecenie " +
              (580 - idle) +
              " mA z 1 A. Limit szacunkowy."
            : "Świecenie zablokowane. Sprawdź pomiar w sekcji 3.";
    }
    const status = !configured
      ? "Brak aktywnej konfiguracji sieci."
      : !wifi
        ? "Brak połączenia Wi-Fi."
        : !clock
          ? "Wi-Fi działa. Trwa synchronizacja NTP."
          : !mqtt
            ? "Czas ustawiony. Brak połączenia MQTT."
            : "MQTT połączony.";
    $("report").textContent =
      status +
      " Mapa w XIAO: " +
      count +
      " LED." +
      (fields.length >= 12
        ? " " +
          fields.slice(9, 12).join(" ") +
          (+fields[8] ? " · https://" + fields[6] + "/" : "")
        : "");
  }
  if (pending && /^@TREE (OK|ERR)$/.test(line)) {
    const p = pending;
    pending = null;
    line.endsWith("OK")
      ? p.resolve()
      : p.reject(
          Error(
            p.map
              ? "XIAO odrzuciło mapę. Sprawdź wersję firmware i wolne miejsce NVS."
              : "XIAO odrzuciło dane. Sprawdź długości pól.",
          ),
        );
  }
}
async function listen(reader) {
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += new TextDecoder().decode(value);
      const lines = buffer.split("\n");
      buffer = lines.pop().slice(-256);
      lines.forEach((line) => ack(line.trim()));
    }
  } catch (e) {
    msg(e.message);
  } finally {
    reader.releaseLock();
    writer?.releaseLock();
    writer = null;
    $("usb").textContent = "Połącz USB";
    msg("Rozłączono USB.");
  }
}
async function send(cmd) {
  if (lan) {
    const text = await post("/cmd", cmd);
    if (text.startsWith("@INFO ")) ack(text);
    return;
  }
  if (!writer) throw Error("Najpierw połącz XIAO przez USB.");
  if (pending) throw Error("Trwa poprzednie polecenie.");
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending = null;
      reject(Error("Brak odpowiedzi XIAO. Sprawdź port i firmware."));
    }, 5000);
    pending = {
      map: cmd.startsWith("MAP7 "),
      resolve: () => {
        clearTimeout(timer);
        resolve();
      },
      reject: (e) => {
        clearTimeout(timer);
        reject(e);
      },
    };
    writer.write(enc.encode(cmd + "\n")).catch((e) => {
      pending?.reject(e);
      pending = null;
    });
  });
}
function action(id, fn) {
  $(id).onclick = async () => {
    if (busy) return;
    busy = true;
    const controls = document.querySelectorAll("button, input, select");
    controls.forEach((c) => (c.disabled = true));
    try {
      if (
        moviePlayer?.active &&
        ["upload", "play", "off", "scan", "locate", "net", "status"].includes(
          id,
        )
      )
        await moviePlayer.stop();
      await fn();
    } catch (e) {
      msg(e.message);
    } finally {
      busy = false;
      controls.forEach((c) => (c.disabled = false));
    }
  };
}
action("usb", async () => {
  if (lan) return send("STATUS");
  if (!navigator.serial) throw Error("Użyj Chrome lub Edge na komputerze.");
  if (!writer) {
    port = await navigator.serial.requestPort();
    await port.open({ baudRate: 115200 });
    writer = port.writable.getWriter();
    listen(port.readable.getReader());
    stripTyped = false; // to może być inna płytka
  }
  await send("HELLO");
  $("usb").textContent = "USB ✓";
  msg("XIAO odpowiada.");
});
function rebuild() {
  // Mapa z dwóch ujęć pod dowolnym kątem ma gotowe położenia. Nowy pomiar ją unieważnia.
  points = exact
    ? exact.map((xyz, i) => ({
        grade: views.filter((v) => v?.[i]).length ? 2 : 1,
        xyz,
      }))
    : model(n, views, +$("turns").value);
  layoutOptions = layouts(points, views[0], +$("turns").value, frontAspect);
  applyLayout();
  updateStats();
}
function applyLayout() {
  const auto = $("autoWidth").checked;
  const best = pickLayout(layoutOptions, auto ? 0 : +$("letterWidth").value);
  grid = best.grid;
  offsets = best.offsets;
  if (auto) $("letterWidth").value = best.letter;
  const width = +$("letterWidth").value;
  automaticRate();
  $("widthRead").textContent = width + " × 5";
  cells = new Map(grid.map((i, k) => [i, k]));
  const missing = grid.filter((i) => i === 65535).length;
  $("textInfo").textContent =
    grid.length -
    missing +
    "/" +
    grid.length +
    " punktów. Okno " +
    grid.length / 5 +
    " × 5. " +
    (width > grid.length / 5 ? "Litera przejdzie fragmentami. " : "") +
    (missing ? "Zagęść zwoje z przodu. " : "") +
    (views[0] ? "Ujęcie z przodu." : "Przybliżenie bez skanu z przodu.") +
    " Alfabet bez polskich znaków.";
}
function updateStats() {
  const c = [0, 0, 0];
  points.forEach((p) => c[p.grade]++);
  $("source").textContent =
    (c[0] === n ? "SYMULACJA" : "POMIAR + UZUPEŁNIENIA") + " / " + n + " LED";
  $("stats").textContent =
    "Dwie osie: " + c[2] + "　 Jedna: " + c[1] + "　 Bez pomiaru: " + c[0];
  $("counts").textContent = views
    .map(
      (v, i) =>
        plain($("side").options[i]) + " " + (v?.filter(Boolean).length || 0),
    )
    .join(" · ");
  $("idx").max = n;
}
$("num").onchange = () => {
  $("num").dataset.known = "1";
  const v = +$("num").value;
  if (
    !Number.isInteger(v) ||
    v < 1 ||
    v > 720 ||
    v === n ||
    (views.some(Boolean) &&
      !confirm("Zmiana liczby diod usunie pomiary. Kontynuować?"))
  ) {
    $("num").value = n;
    return;
  }
  const longer = v > n;
  n = strip = v;
  stripTyped = true;
  frontAspect = 1;
  views = [null, null, null, null];
  exact = gain = null;
  rebuild();
  if (longer) msg("Jeśli podłączasz dłuższą taśmę, kliknij ponownie Auto 1 A, zanim ją włączysz.");
};
$("turns").onchange = () => {
  $("turns").value = Math.min(40, Math.max(1, +$("turns").value || 1));
  rebuild();
};
function bitmap() {
  chars = letters($("caption").value);
  if (effect === 3) started = performance.now();
}
$("caption").oninput = bitmap;
$("letterWidth").oninput = () => {
  $("autoWidth").checked = false;
  applyLayout();
  started = performance.now();
};
$("gap").oninput = () => {
  automaticRate();
  $("gapRead").textContent = $("gap").value;
  started = performance.now();
};
function choose(i) {
  if (moviePlayer?.active) moviePlayer.stop().catch((e) => msg(e.message));
  effect = i;
  started = performance.now();
  $("motion").hidden = i < 5;
  $("quality").checked = false;
  $("legend").hidden = true;
  if (i >= 5) $("rotate").checked = false;
  Array.from($("fx").children).forEach((el, k) =>
    el.classList.toggle("sel", i === k),
  );
  $("textInfo").hidden = $("captionOptions").hidden = i !== 3;
  if (i >= 13 || i === 10) {
    $("front").click();
    $("wire").checked = false;
  }
  if (i === 3) {
    $("front").click();
    $("quality").checked = $("wire").checked = false;
    $("legend").hidden = true;
    started = performance.now();
  }
}
effectNames.forEach((name, i) => {
  const btn = document.createElement("button");
  btn.textContent = name;
  btn.onclick = () => choose(i);
  $("fx").append(btn);
});
const play = async () => {
  await send("LIGHT 1 " + $("level").value + " " + effect);
  started = performance.now();
};
action("upload", async () => {
  await send(
    "MAP7 " +
      hex(points.flatMap((p) => p.xyz.map((u) => Math.round(u * 255)))) +
      " " +
      hex([
        grid.length / 5,
        (+$("gap").value << 4) | $("ink").selectedIndex,
        $("smooth").selectedIndex,
        stepMs / 10,
        +$("letterWidth").value,
        ...grid.flatMap((i, k) => packCell(i, offsets[k])),
        ...chars.flat(),
      ]),
  );
  await send("STATUS"); // dłuższa mapa zmienia limit prądu, także gdy GAIN się nie uda
  if (gain) await send("GAIN " + hex(gain));
  await play();
  msg("Mapa i napis zapisane. Efekt działa na XIAO.");
});
action("play", async () => {
  await play();
  msg("Efekt włączony na zapisanej mapie.");
});
action("off", async () => {
  await send("LIGHT 0 " + $("level").value + " " + effect);
  msg("Taśma wyłączona.");
});
action("net", async () => {
  const value = (id) => $(id).value.trim();
  const code = (text) => (text ? hex(enc.encode(text)) : "-");
  const ssid = value("ssid"), wifi = $("wifi").value, panel = $("panelPass").value;
  const uri = value("broker"), pass = $("pass").value;
  if (!ssid !== !wifi) throw Error("Podaj nazwę i hasło Wi-Fi.");
  if (wifi && wifi.length < 8) throw Error("Hasło Wi-Fi ma co najmniej 8 znaków.");
  if (!ssid && !panel && !uri && !pass) throw Error("Wpisz dane, które chcesz zmienić.");
  if (panel && lan) throw Error("Hasło panelu zmienisz tylko przez USB.");
  if (panel && panel.length < 8) throw Error("Hasło panelu ma mieć co najmniej 8 znaków.");
  if (panel && enc.encode(panel).length > 58) throw Error("Hasło panelu jest za długie.");
  // Zapisane hasło nie może trafić do innego brokera.
  if (uri && value("mqttUser") && !pass) throw Error("Podaj ponownie hasło MQTT dla tego brokera.");
  if (uri && !/^mqtts?:\/\/[^\s/]+$/.test(uri))
    throw Error("Adres brokera ma postać mqtt://192.168.1.10:1883 lub mqtts://nazwa:8883.");
  const ca = $("brokerCa").files[0] ? (await $("brokerCa").files[0].text()).trim() + "\n" : "";
  if (uri.startsWith("mqtts://") && !ca.includes("BEGIN CERTIFICATE"))
    throw Error("Połączenie mqtts:// wymaga pliku certyfikatu CA brokera.");
  const id = value("deviceId");
  if (id && !/^[a-z0-9_]{1,32}$/.test(id))
    throw Error("Identyfikator może zawierać małe litery, cyfry i znak _.");
  // Nowy broker dostaje hasło w tym samym poleceniu, dlatego nie pomiesza się ze starym.
  if (uri) await send("MQTT " + [uri, value("mqttUser"), id, ca, pass].map(code).join(" "));
  if (ssid || (pass && !uri)) await send("NET " + [ssid, wifi, uri ? "" : pass].map(code).join(" "));
  if (panel) {
    msg("Tworzę certyfikat panelu.");
    const { cert, key } = await PanelCert.create("choinka.local");
    const auth = "Basic " + btoa(String.fromCharCode(...enc.encode("choinka:" + panel)));
    await send("PANEL " + [auth, cert, key].map(code).join(" "));
  }
  for (const field of ["wifi", "pass", "panelPass"]) $(field).value = "";
  await send("RESTART");
  msg("Zapisane. XIAO uruchamia się ponownie. Po około 20 s kliknij „Sprawdź połączenie”, aby poznać adres panelu.");
});
async function openCamera() {
  if (video.srcObject) return;
  if (!navigator.mediaDevices)
    throw Error("Przeglądarka blokuje kamerę. Otwórz panel przez https:// albo z pliku na komputerze.");
  video.srcObject = await navigator.mediaDevices.getUserMedia({
    video: {
      width: { ideal: 1280 },
      height: { ideal: 720 },
      facingMode: "environment",
    },
    audio: false,
  });
  video.style.display = "block";
  await video.play();
  $("camera").textContent = "Wyłącz kamerę";
}
action("camera", async () => {
  if (!video.srcObject) return openCamera();
  video.srcObject.getTracks().forEach((t) => t.stop());
  video.srcObject = null;
  video.style.display = "none";
  $("camera").textContent = "Włącz kamerę";
});
const side = () => $("side").selectedIndex;
action("scan", async () => {
  if (!lan && !writer) throw Error("Najpierw połącz XIAO przez USB.");
  if (!video.srcObject) {
    await openCamera();
    throw Error("Ustaw całą choinkę w kadrze i kliknij Mapuj jeszcze raz.");
  }
  const lock = await navigator.wakeLock?.request("screen").catch(() => null);
  try {
    const v = await TreeScan.scan(
      video,
      n,
      (bit, on, first, size) =>
        send("SCAN " + [n, bit, on, first, size].join(" ")),
      msg,
    );
    const total = v.filter(Boolean).length;
    if (total < Math.max(2, n * 0.05))
      throw Error("Za mało diod: " + total + ". Zgaś światło, sprawdź kadr i powtórz.");
    if (side() === 0) frontAspect = video.videoWidth / video.videoHeight;
    views[side()] = v;
    exact = gain = null;
    const name = plain($("side").options[side()]);
    rebuild();
    const next = views.findIndex((view) => !view);
    if (next > 0) $("side").selectedIndex = next;
    msg(
      name + ": znaleziono " + total + " z " + n + " diod. Kliknij „Zapisz mapę i napis w XIAO”. " +
        (next > 0
          ? "Dla dokładnych boków przestaw kamerę (" + plain($("side").options[next]) + ") i kliknij Mapuj."
          : ""),
    );
  } finally {
    lock?.release();
    await send("END");
  }
});
function index() {
  const i = +$("idx").value - 1;
  if (!Number.isInteger(i) || i < 0 || i >= n)
    throw Error("Sprawdź numer diody.");
  return i;
}
action("locate", async () => {
  await send("FIND " + index());
  msg("Wybrana dioda świeci przez 5 s.");
});
video.onclick = (e) => {
  if (busy) return;
  try {
    const i = index(),
      r = video.getBoundingClientRect();
    if (side() === 0) frontAspect = video.videoWidth / video.videoHeight;
    views[side()] ??= Array(n).fill(null);
    exact = gain = null;
    views[side()][i] = [
      (e.clientX - r.left) / r.width,
      (e.clientY - r.top) / r.height,
    ];
    $("idx").value = Math.min(n, i + 2);
    rebuild();
    msg("Poprawiono LED nr " + (i + 1));
  } catch (err) {
    msg(err.message);
  }
};
action("clear", () => {
  views[side()] = null;
  exact = gain = null;
  rebuild();
});
function mapData() {
  return {
    n,
    turns: +$("turns").value,
    views,
    exact,
    gain,
    points,
    caption: $("caption").value,
    gap: +$("gap").value,
    ink: $("ink").selectedIndex,
    smooth: $("smooth").selectedIndex,
    stepMs,
    letterWidth: +$("letterWidth").value,
    autoWidth: $("autoWidth").checked,
    autoRate: $("autoRate").checked,
    frontAspect,
  };
}
action("download", () => {
  const a = document.createElement("a");
  a.download = "choinka.json";
  a.href = URL.createObjectURL(new Blob([JSON.stringify(mapData())]));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$("file").onchange = async (e) => {
  try {
    const o = JSON.parse(await e.target.files[0].text());
    const valid = (p) =>
      p === null ||
      (Array.isArray(p) &&
        p.length === 2 &&
        p.every((v) => Number.isFinite(v) && v >= 0 && v <= 1));
    if (
      !Number.isInteger(o.n) ||
      o.n < 1 ||
      o.n > 720 ||
      !Number.isFinite(o.turns) ||
      o.turns < 1 ||
      o.turns > 40 ||
      !Array.isArray(o.views) ||
      o.views.length !== 4 ||
      !o.views.every(
        (v) =>
          v === null ||
          (Array.isArray(v) && v.length === o.n && v.every(valid)),
      )
    )
      throw Error();
    views = o.views;
    exact =
      Array.isArray(o.exact) &&
      o.exact.length === o.n &&
      o.exact.every(
        (p) =>
          Array.isArray(p) &&
          p.length === 3 &&
          p.every((v) => Number.isFinite(v) && v >= 0 && v <= 1),
      )
        ? o.exact
        : null;
    // Wzmocnienie jasności każdej diody. 64 oznacza brak zmiany.
    gain =
      Array.isArray(o.gain) &&
      o.gain.length === o.n &&
      o.gain.every((v) => Number.isInteger(v) && v >= 16 && v <= 255)
        ? o.gain
        : null;
    const badGain = o.gain != null && !gain;
    frontAspect =
      Number.isFinite(o.frontAspect) &&
      o.frontAspect > 0.1 &&
      o.frontAspect < 10
        ? o.frontAspect
        : 1;
    $("autoWidth").checked = o.autoWidth !== false;
    $("autoRate").checked = o.autoRate !== false;
    n = o.n;
    $("num").value = n;
    $("turns").value = o.turns;
    $("rate").value =
      51 -
      (Number.isInteger(o.stepMs) &&
      o.stepMs >= 60 &&
      o.stepMs <= 450 &&
      o.stepMs % 10 === 0
        ? o.stepMs
        : 180) /
        10;
    setSpeed();
    $("letterWidth").value =
      Number.isInteger(o.letterWidth) &&
      o.letterWidth >= 5 &&
      o.letterWidth <= 10
        ? o.letterWidth
        : 5;
    $("caption").value = String(o.caption || "").slice(0, 32);
    $("caption").dataset.own = "1";
    $("gap").value =
      Number.isInteger(o.gap) && o.gap >= 0 && o.gap <= 6 ? o.gap : 1;
    $("gapRead").textContent = $("gap").value;
    $("smooth").selectedIndex =
      Number.isInteger(o.smooth) && o.smooth >= 0 && o.smooth <= 2
        ? o.smooth
        : 2;
    $("ink").selectedIndex =
      Number.isInteger(o.ink) && o.ink >= 0 && o.ink <= 4 ? o.ink : 0;
    bitmap();
    rebuild();
    msg(
      badGain
        ? "Wczytano pomiary. Pominięto błędne pole gain: wymaga " + n + " liczb całkowitych od 16 do 255."
        : "Wczytano pomiary.",
    );
  } catch {
    msg("Nieprawidłowy plik pomiarów.");
  }
};
$("front").onclick = () => {
  angle = 0;
  $("rotate").checked = false;
};
$("quality").onchange = () => {
  $("legend").hidden = !$("quality").checked;
};
let drag;
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  drag = e.clientX;
  $("rotate").checked = false;
};
canvas.onpointermove = (e) => {
  if (drag !== undefined) {
    angle += (e.clientX - drag) * 0.012;
    drag = e.clientX;
  }
};
canvas.onlostpointercapture = () => (drag = undefined);
function color(p, i, t, frame) {
  if ($("quality").checked) return ["#ff655f", "#ffca62", "#62ffcd"][p.grade];
  const [x, y, z] = p.xyz;
  if (effect === 0)
    return (
      "hsl(184 90% " +
      (16 + 59 * (0.5 + 0.5 * Math.cos(12 * y + 5 * x + 4 * z - 3 * t)) ** 2) +
      "%)"
    );
  if (effect === 1)
    return "hsl(" + 360 * (x + 0.6 * y + 0.4 * z - 0.15 * t) + " 90% 62%)";
  if (effect === 2 || effect >= 5) {
    const tint = spatial(
      effect,
      Math.round(x * 255) / 255,
      Math.round(y * 255) / 255,
      Math.round(z * 255) / 255,
      Math.max(0, t - started / 1000),
      frame,
    );
    if (frame?.id >= 13 && Math.max(...tint) < 0.065) return null;
    const beat = Math.sqrt(pulse(effect, Math.max(0, t - started / 1000)));
    return (
      "rgb(" +
      tint.map((c) => Math.round(255 * beat * Math.min(1, c))).join(",") +
      ")"
    );
  }
  if (effect === 3) {
    const ms = Math.max(0, t * 1000 - started);
    const k = cells.get(i);
    const rgb = textSample(
      chars,
      grid.length / 5,
      k,
      ms,
      +$("gap").value,
      $("ink").selectedIndex,
      $("smooth").selectedIndex,
      offsets[k],
      stepMs,
      +$("letterWidth").value,
    );
    if (!rgb || Math.max(...rgb) < 0.008) return null;
    return (
      "rgb(" +
      rgb
        .map((v) => Math.round(255 * Math.sqrt(Math.min(1, 2.4 * v))))
        .join(",") +
      ")"
    );
  }
  return "#ffb357";
}
function draw(ms) {
  const elapsed = Math.max(0, ms - started) / 1000;
  const film = moviePlayer?.active;
  if (film) moviePlayer.tick(ms);
  const active = film ? -1 : currentEffect(effect, elapsed);
  const frame = active >= 11 ? motionFrame(active, elapsed) : null;
  const showObject = active >= 13;
  const guided = showObject && active <= 15;
  $("outlineControl").hidden = !guided;
  if (!film && effect >= 5) {
    const note =
      (effect === 10
        ? effectNames[active] + " · zmiana co 12 s. "
        : effect === 16
          ? effectNames[active] + " · zmiana co 8 s. "
          : effect === 32
            ? effectNames[active] + " · zmiana co 10 s. "
          : "") + effectNotes[active - 5];
    if (plain($("motion")) !== note) $("motion").textContent = note;
  }
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = Math.min(devicePixelRatio, 2);
  if (
    canvas.width !== Math.round(w * d) ||
    canvas.height !== Math.round(h * d)
  ) {
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
  }
  ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if ($("rotate").checked) angle += 0.006;
  const size = Math.min(w * 0.82, h * 0.74),
    sin = Math.sin(angle),
    cos = Math.cos(angle);
  const scaleY = showObject || film ? Math.min(h * 0.8, w * 0.78) : h * 0.87;
  const scaleX = showObject || film ? scaleY : size;
  function project(x, y, z) {
    const depth = z * cos - x * sin;
    return {
      x: w / 2 + scaleX * (x * cos + z * sin),
      y:
        h / 2 +
        y * scaleY +
        (effect === 3 || showObject || film ? 0 : scaleX * 0.09 * depth),
      z: depth,
    };
  }
  if (guided && $("outline").checked && !$("quality").checked)
    drawGuide(ctx, frame, project);
  const dots = points.map((p, i) => {
    const [x, y, z] = p.xyz.map((a) => a - 0.5);
    const dot = project(x, y, z);
    dot.c = film ? moviePlayer.color(i) : color(p, i, ms / 1000, frame);
    return dot;
  });
  if ($("wire").checked) {
    ctx.beginPath();
    dots.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.strokeStyle = "#48716b";
    ctx.stroke();
  }
  const glow = 0.3 + (0.7 * +$("level").value) / 255;
  const isText = !film && effect === 3 && !$("quality").checked;
  const isContour = showObject && !$("quality").checked;

  for (const p of dots.sort((a, b) =>
    isText || isContour ? Number(!!a.c) - Number(!!b.c) : a.z - b.z,
  )) {
    if (film && !p.c) continue;
    if (isContour || film) {
      if (!p.c) continue;
      const r = scaleX * Math.min(0.024, 0.32 / Math.sqrt(n));
      ctx.globalAlpha = 0.45 + 0.55 * glow;
      ctx.fillStyle = ctx.shadowColor = p.c;
      ctx.shadowBlur = 1.45 * r;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      continue;
    }
    if (isText) {
      ctx.fillStyle = p.c || "#254343";
      const r = p.c ? size * (grid.length >= 45 ? 0.025 : 0.032) : 1.7;
      ctx.globalAlpha = p.c ? glow : 0.65;
      ctx.shadowColor = p.c || "transparent";
      ctx.shadowBlur = p.c ? r * 1.35 : 0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      continue;
    }
    const r =
      Math.max(1.7, Math.min(5, (size / Math.sqrt(n)) * 0.16)) *
      (1 + p.z * 0.55);
    ctx.fillStyle = p.c;
    for (const [k, a] of [
      [3, 0.07],
      [1.7, 0.16],
      [1, 1],
    ]) {
      ctx.globalAlpha = a * glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * k, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(draw);
}
choose({ "#napis": 3, "#pokaz": 10, "#bryly": 16, "#demo": 32 }[location.hash] ?? 0);
if (location.hash === "#demo") {
  $("num").value = n = 600;
  $("turns").value = 16;
  document.querySelectorAll("section > details").forEach((d, i) => (d.open = i === 0));
  msg("To działające demo. Wybierz efekt, wpisz napis i obróć choinkę. Sterowanie prawdziwą taśmą wymaga XIAO.");
}
bitmap();
rebuild();
requestAnimationFrame(draw);

action("status", () => send("STATUS"));
$("frontOnly").onchange = async () => {
  const on = $("frontOnly").checked;
  try {
    await send("FRONT " + Number(on));
    msg(on ? "Tył zgaszony. Przód świeci jaśniej." : "Świeci cała choinka.");
  } catch (e) {
    $("frontOnly").checked = !on;
    msg(e.message);
  }
};

action("autoBudget", async () => {
  if (
    !confirm(
      "Cała taśma: " + Math.max(strip, n) + " diod. Czy jest zasilana bezpośrednio z zasilacza 5 V, z pominięciem płytki?",
    )
  )
    return;
  await send("AUTO1A " + Math.max(strip, n));
  await send("STATUS");
  msg("Aktywne ograniczenie średniego prądu. Szczyty mogą przekraczać 1 A.");
});
action("saveIdle", async () => {
  const ma = $("idle").valueAsNumber;
  if (!Number.isInteger(ma) || ma < 0 || ma > 1000)
    throw Error("Wpisz pomiar w mA.");
  if (
    ma > 0 &&
    ma < 580 &&
    !confirm(
      "Czy to zmierzony łączny pobór wszystkich taśm z zapasem, przy zasilaniu osobnym zasilaczem?",
    )
  )
    return;
  await send("IDLE " + ma);
  await send("STATUS");
  msg("Zapisano pomiar.");
});
if (lan) {
  $("otaBox").hidden = false;
  $("usb").textContent = "Wi-Fi · stan";
  $("stream").textContent = "Wyślij przez Wi-Fi";
  send("STATUS").catch((e) => msg(e.message));
  async function restart(image) {
    if (moviePlayer?.active) await moviePlayer.stop();
    const out = $("otaResult");
    const before = (await post("/cmd", "STATUS")).split(" ");
    const expected = image
      ? hex(new Uint8Array(await image.slice(176, 180).arrayBuffer()))
      : null;
    out.textContent = "Trwa zapis. Pozostaw zasilanie.";
    try {
      await post(image ? "/ota" : "/cmd", image || "RESTART");
    } catch (e) {
      if (e.message.startsWith("XIAO odrzuciło")) {
        out.textContent = e.message;
        throw e;
      }
    }
    out.textContent = "Czekam na ponowne połączenie z XIAO.";
    for (let i = 0; i < 12; i++) {
      await new Promise((resolve) =>
        setTimeout(resolve, i === 0 ? 8000 : 4000),
      );
      try {
        const response = await post("/cmd", "STATUS");
        const fields = response.split(" ");
        if (fields[8] !== "1") continue;
        if (image && (fields[10] !== expected || fields[11] === before[11]))
          continue;
        ack(response);
        out.textContent =
          "Potwierdzono uruchomienie " +
          fields.slice(9, 12).join(" ") +
          ". Odśwież panel.";
        return;
      } catch {}
    }
    out.textContent =
      "Brak potwierdzenia. Sprawdź adres IP i wersję przed kolejną próbą.";
  }
  action("restart", () => restart());
  action("ota", async () => {
    const f = $("otaFile").files[0];
    if (!f || f.size > 0x1f0000 || f.size < 1024)
      throw Error("Wybierz Aktualizacja-C6.bin.");
    const a = new Uint8Array(await f.slice(0, 112).arrayBuffer());
    if (
      a[0] !== 233 ||
      a[12] !== 13 ||
      new TextDecoder().decode(a.slice(80, 88)) !== "choinka\0"
    )
      throw Error("Wymagany obraz aplikacji choinka ESP32-C6.");
    if (confirm("Zaktualizować firmware XIAO i uruchomić ponownie?"))
      await restart(f);
  });
}
