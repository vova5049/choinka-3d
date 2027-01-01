"use strict";
(() => {
  const stage = $("filmCanvas"),
    g = stage.getContext("2d", { willReadFrequently: true });
  const source = $("filmSource"),
    status = $("filmStatus"),
    size = stage.width;
  let url,
    live = false,
    demo = false,
    streaming = false,
    flight = null,
    stopTask = null;
  let pixels = [],
    last = -Infinity,
    epoch = 0,
    sent = 0,
    stamp = 0,
    rate = 0;
  const select = $("scene"),
    cycle = $("cycleScene"),
    category = $("category"),
    variant = $("variant");
  let favorites = new Set(),
    activeScene = null,
    sceneTime = 0,
    previous = 0,
    nextChange = 0;
  const key = "choinka.gallery.v1";
  try {
    favorites = new Set(JSON.parse(localStorage.getItem(key) || "[]"));
  } catch {
    $("saveWarning").hidden = false;
  }
  for (const name of gallery.groups) category.add(new Option(name, name));
  gallery.styles.forEach((name, i) => variant.add(new Option(name, String(i))));
  const entry = () => gallery.entries[Number(select.value)];
  $("tiles").parentNode.ontoggle = () => {
    if ($("tiles").parentNode.open) {
      thumbnails();
      favoriteState();
    }
  };
  function thumbnails() {
    if (!$("tiles").parentNode.open) return;
    const tiles = $("tiles");
    tiles.replaceChildren();
    for (const option of select.options) {
      const id = Number(option.value);
      const button = document.createElement("button"),
        canvas = document.createElement("canvas");
      button.title = plain(option);
      button.setAttribute("aria-label", plain(option));
      canvas.width = canvas.height = 96;
      const ctx = canvas.getContext("2d");
      ctx.scale(0.75, 0.75);
      gallery.render(ctx, id, 1.3);
      button.append(
        canvas,
        (favorites.has(id) ? "★ " : "") + plain(option).slice(0, 3),
      );
      button.onclick = () => {
        select.value = option.value;
        preview();
      };
      tiles.append(button);
    }
  }
  function favoriteState() {
    const tiles = $("tiles");
    tiles.querySelector(".sel")?.classList.remove("sel");
    tiles.children[select.selectedIndex]?.classList.add("sel");
    const marked = select.value !== "" && favorites.has(entry().id);
    $("favScene").textContent = marked ? "★" : "☆";
    $("favScene").setAttribute("aria-pressed", String(marked));
    $("amount").textContent = select.length + " anim. · ★ " + favorites.size;
  }
  function filter() {
    const old = select.value;
    select.replaceChildren();
    for (const item of gallery.entries) {
      if (
        category.value === "fav"
          ? !favorites.has(item.id)
          : category.value && item.group !== category.value
      )
        continue;
      if (
        variant.value !== "" &&
        Math.floor(item.id / 50) !== Number(variant.value)
      )
        continue;
      select.add(
        new Option(
          String(item.id + 1).padStart(3, "0") + " · " + item.name,
          item.id,
        ),
      );
    }
    select.value = old;
    if (select.selectedIndex < 0 && select.length) select.selectedIndex = 0;
    thumbnails();
    favoriteState();
    if (!select.length) {
      cycle.checked = false;
      status.textContent =
        "Brak animacji w tym filtrze. Zmień kategorię lub styl.";
      if (activeScene !== null && live)
        stop()
          .then(
            () =>
              (status.textContent =
                "Brak animacji w tym filtrze. Zmień kategorię lub styl."),
          )
          .catch((e) => msg(e.message));
    }
  }
  function choose(ms) {
    activeScene = entry();
    previous = ms;
    sceneTime = 0;
    nextChange = ms + 8000;
    favoriteState();
  }
  function move(delta) {
    if (select.length)
      select.selectedIndex =
        (select.selectedIndex + delta + select.length) % select.length;
  }
  async function playScene() {
    if (!select.length) throw Error("Zmień filtr lub dodaj ulubione.");
    if (live && activeScene !== null) choose(performance.now());
    else await start("gallery");
  }
  function preview() {
    playScene().catch((e) => msg(e.message));
  }
  category.onchange = variant.onchange = () => {
    filter();
    if (select.length) preview();
  };
  select.onchange = preview;
  cycle.onchange = () => {
    if (cycle.checked) {
      if (!select.length) cycle.checked = false;
      preview();
    }
  };
  action("runScene", playScene);
  action("nextScene", () => {
    move(1);
    return playScene();
  });
  action("prevScene", () => {
    move(-1);
    return playScene();
  });
  $("favScene").onclick = () => {
    if (!select.length) return;
    const id = entry().id;
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    try {
      localStorage.setItem(key, JSON.stringify([...favorites]));
    } catch {
      $("saveWarning").hidden = false;
    }
    filter();
    if (live && activeScene !== null && select.length && id !== entry().id)
      preview();
  };
  filter();

  // Krzywa działa na maksimum RGB. Wspólny mnożnik zachowuje proporcje kanałów.
  const gain = new Float32Array(256);
  const sliders = [
    "gamma",
    "compress",
    "black",
    "zoomFilm",
    "yFilm",
    "sceneSpeed",
  ];
  const presets = {
    soft: [100, 25, 4],
    vivid: [135, 10, 14],
    dark: [75, 55, 2],
    raw: [100, 0, 0],
  };
  function settings() {
    return Object.fromEntries(sliders.map((id) => [id, +$(id).value / 100]));
  }
  function updateTone() {
    const { gamma, compress, black } = settings();
    for (let i = 1; i < 256; i++) {
      const v = Math.pow(Math.max(0, i / 255 - black) / (1 - black), gamma);
      gain[i] = (255 * v * (1 + 3 * compress)) / (1 + 3 * compress * v) / i;
    }
    for (const id of sliders)
      $(id).nextElementSibling.textContent =
        id === "gamma" ? (+$(id).value / 100).toFixed(2) : $(id).value + "%";
  }
  for (const [i, id] of sliders.entries())
    $(id).oninput = () => {
      if (i < 3) $("tone").value = "manual";
      updateTone();
    };
  $("tone").onchange = () => {
    presets[$("tone").value]?.forEach(
      (value, i) => ($(sliders[i]).value = value),
    );
    updateTone();
  };
  $("resetFilm").onclick = () => {
    for (const id of sliders) $(id).value = $(id).defaultValue;
    $("tone").value = "soft";
    updateTone();
  };
  updateTone();
  const info = () => ({
    projection: $("projection").value,
    fit: $("fit").value,
    demo,
    streaming,
    scene: activeScene,
    adjustments: settings(),
    sourceSeconds: demo || activeScene ? null : source.currentTime,
  });
  function example(t) {
    const phase = t % 12;
    g.save();
    g.translate(64, 72);
    if (phase < 4) {
      const k = 0.95 + 0.1 * Math.sin(t * 5);
      g.scale(k, k);
      g.fillStyle = "#ff3158";
      g.beginPath();
      g.moveTo(0, 39);
      g.bezierCurveTo(-71, -9, -31, -62, 0, -13);
      g.bezierCurveTo(31, -62, 71, -9, 0, 39);
      g.fill();
    } else if (phase < 8) {
      g.rotate(0.8 * t);
      for (let i = -6; i <= 6; i++) {
        g.fillStyle = ["#ffab18", "#00e6ff", "#330a50"][(i + 6) % 3];
        g.fillRect(i * 20, -120, 19, 240);
      }
    } else {
      g.fillStyle = "#fff";
      g.textAlign = "center";
      g.font = "bold 14px sans-serif";
      g.fillText(translate("WESOŁYCH"), 0, -7);
      g.fillText(translate("ŚWIĄT"), 0, 10);
    }
    g.restore();
  }
  function stageFrame(ms) {
    g.fillStyle = "#000";
    g.fillRect(0, 0, size, size);
    g.save();
    const scale = +$("zoomFilm").value / 100;
    g.translate(size / 2, size * (0.5 + $("yFilm").value / 100));
    g.scale(scale, scale);
    g.translate(-size / 2, -size / 2);
    try {
      if (activeScene) {
        if (cycle.checked && ms >= nextChange && !busy) {
          move(1);
          choose(ms);
        }
        sceneTime +=
          (Math.max(0, ms - previous) * Number($("sceneSpeed").value)) / 100000;
        previous = ms;
        gallery.render(g, activeScene.id, sceneTime);
        return;
      }
      if (demo) {
        example((ms - epoch) / 1000);
        return;
      }
      const w = source.videoWidth,
        h = source.videoHeight;
      if (!w || !h || source.readyState < 2) return;
      const mode = $("fit").value;
      const k =
        mode === "cover"
          ? Math.max(size / w, size / h)
          : Math.min(size / w, size / h);
      const dw = mode === "stretch" ? size : w * k,
        dh = mode === "stretch" ? size : h * k;
      g.drawImage(source, (size - dw) / 2, (size - dh) / 2, dw, dh);
    } finally {
      g.restore();
    }
  }
  function sample(ms) {
    stageFrame(ms);
    const rgba = g.getImageData(0, 0, size, size).data;
    const projection = $("projection").value;
    const rgb = new Uint8Array(n * 3);
    const radius = n <= 180 ? 4 : n <= 400 ? 3 : 2;
    const wrap = projection === "wrap";
    for (let i = 0; i < n; i++) {
      if (projection === "visible" && !views[0]?.[i]) continue;
      const [x, y, z] = points[i].xyz;
      const u = wrap ? 0.5 + Math.atan2(x - 0.5, z - 0.5) / (2 * Math.PI) : x;
      const px = Math.round((size - 1) * u),
        py = Math.round((size - 1) * y);
      let r = 0,
        green = 0,
        b = 0,
        s = 0;
      // Miękka próbka z otoczenia punktu ogranicza migotanie drobnych detali.
      for (let dy = -radius; dy <= radius; dy++)
        for (let dx = -radius; dx <= radius; dx++) {
          const w = (radius + 1 - Math.abs(dx)) * (radius + 1 - Math.abs(dy));
          const ix = wrap
            ? (px + dx + size) % size
            : Math.min(size - 1, Math.max(0, px + dx));
          const iy = Math.min(size - 1, Math.max(0, py + dy)),
            j = 4 * (iy * size + ix);
          r += rgba[j] * w;
          green += rgba[j + 1] * w;
          b += rgba[j + 2] * w;
          s += w;
        }
      const k = gain[Math.round(Math.max(r, green, b) / s)] / s;
      rgb[3 * i] = Math.min(255, Math.round(r * k));
      rgb[3 * i + 1] = Math.min(255, Math.round(green * k));
      rgb[3 * i + 2] = Math.min(255, Math.round(b * k));
    }
    return rgb;
  }
  function tick(ms) {
    if (ms - last < 1000 / 18 && pixels.length === 3 * n) return;
    last = ms;
    try {
      pixels = sample(ms);
    } catch (e) {
      stop().catch(() => {});
      status.textContent = e.message;
      return;
    }
    if ($("projection").value === "visible" && !views[0]) {
      status.textContent =
        "Najpierw wykonaj skan z przodu lub wybierz inny rzut.";
      return;
    }
    const label = activeScene
      ? activeScene.name
      : demo
        ? ["Serce", "Ruchome pasy", "Drobne litery"][
            Math.floor(Math.max(0, ms - epoch) / 4000) % 3
          ]
        : "Film";
    if (streaming && !flight && !pending) {
      flight = send("RGB " + hex([+$("level").value]) + hex(pixels))
        .then(() => {
          sent++;
          const now = performance.now();
          if (now - stamp >= 1000) {
            rate = Math.round((sent * 1000) / (now - stamp));
            stamp = now;
            sent = 0;
          }
        })
        .catch((e) => {
          streaming = false;
          msg(e.message + " Sprawdź firmware XIAO.");
        })
        .finally(() => {
          flight = null;
        });
    }
    const state = streaming
      ? (lan ? "Wi-Fi · " : "USB · ") + rate + " kl./s"
      : "Podgląd";
    const text = label + " · " + state + " · " + n + " LED";
    if (plain(status) !== text) status.textContent = text;
  }
  function color(i) {
    const j = i * 3,
      r = pixels[j],
      v = pixels[j + 1],
      b = pixels[j + 2];
    if (Math.max(r, v, b) < 18) return null;
    return "rgb(" + r + "," + v + "," + b + ")";
  }
  async function stop() {
    if (stopTask) return stopTask;
    const end = streaming;
    live = false;
    cycle.checked = false;
    streaming = false;
    source.pause();
    status.textContent = "Odtwarzanie na LED zakończone.";
    $("motion").hidden = effect < 5;
    $("textInfo").hidden = effect !== 3;
    if (end) {
      stopTask = (async () => {
        if (flight) await flight;
        if (lan || writer) await send("END");
      })();
      try {
        await stopTask;
      } finally {
        stopTask = null;
      }
    }
  }
  async function start(useDemo) {
    const cycling = cycle.checked;
    await stop();
    if (useDemo === "gallery") cycle.checked = cycling;
    if (!useDemo) {
      if (!url)
        throw Error(
          "Wybierz plik MP4 lub WebM obsługiwany przez przeglądarkę.",
        );
      try {
        await source.play();
      } catch {
        throw Error(
          "Nie udało się odczytać filmu. Sprawdź kodek lub wybierz WebM.",
        );
      }
    }
    demo = useDemo === true;
    activeScene = null;
    if (useDemo === "gallery") choose(performance.now());
    else cycle.checked = false;
    epoch = performance.now();
    last = -Infinity;
    live = true;
    angle = 0;
    $("rotate").checked = $("quality").checked = $("wire").checked = false;
    $("legend").hidden = $("motion").hidden = $("textInfo").hidden = true;
    tick(epoch);
    msg(
      lan
        ? "Podgląd. Kliknij Wyślij przez Wi-Fi."
        : "Film w podglądzie. Wysyłanie na taśmę wymaga połączenia USB.",
    );
  }
  $("filmFile").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      await stop();
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(f);
      source.src = url;
      source.muted = true;
      await start(false);
    } catch (err) {
      status.textContent = err.message;
      msg(err.message);
    }
  };
  action("demoFilm", () => start(true));
  action("showFilm", () => start(false));
  action("endFilm", stop);
  action("stream", async () => {
    if (!lan && !writer) throw Error("Połącz XIAO przez USB.");
    if (!live) throw Error("Wybierz film albo przykład.");
    if ($("projection").value === "visible" && !views[0])
      throw Error("Brak pomiaru z przodu.");
    stamp = performance.now();
    sent = rate = 0;
    streaming = true;
    msg("Transmisja do XIAO. Jeśli lampa jest wyłączona w HA, włącz ją.");
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && streaming) stop().catch((e) => msg(e.message));
  });
  moviePlayer = {
    get active() {
      return live;
    },
    tick,
    color,
    stop,
    info,
  };
  if (["#film", "#galeria"].includes(location.hash)) {
    $("filmPanel").open = true;
    $("filmPanel").parentNode.prepend($("filmPanel"));
    start(location.hash === "#galeria" ? "gallery" : true).catch((e) =>
      msg(e.message),
    );
  }
})();
