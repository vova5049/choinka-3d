"use strict";
// Wspólna scena 128 × 128. Motywy rysujemy względem środka kadru.
const gallery = (() => {
  const { sin, cos, PI } = Math,
    tau = 2 * PI;
  const groups = ["Symbole", "Święta", "Natura", "Geometria", "Fale i rytm"];
  const styles = ["Puls", "Echo", "Zorza"];
  const palette = ["#ff3158", "#ffb522", "#2ae9cb", "#66adff", "#ea67ff"];
  const paths = new Map();
  function render(g, id, t) {
    const motif = id % 50,
      mode = Math.floor(id / 50),
      beat = sin(t * 4),
      slow = sin(t * 1.6);
    g.save();
    g.translate(64, 68);
    g.lineJoin = g.lineCap = "round";
    function path(d) {
      if (!paths.has(d)) paths.set(d, new Path2D(d));
      g.fill(paths.get(d), "evenodd");
    }
    function oval(x, y, a, b = a, angle = 0) {
      g.beginPath();
      g.ellipse(x, y, a, b, angle, 0, tau);
      g.fill();
    }
    function line(w, ...xy) {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(xy[0], xy[1]);
      for (let j = 2; j < xy.length; j += 2) g.lineTo(xy[j], xy[j + 1]);
      g.stroke();
    }
    function ring(x, y, r, w) {
      g.beginPath();
      g.arc(x, y, r, 0, tau);
      g.lineWidth = w;
      g.stroke();
    }
    function radial(n, fn, angle = 0) {
      for (let i = 0; i < n; i++) {
        g.save();
        g.rotate((i * tau) / n + angle);
        fn(i);
        g.restore();
      }
    }
    function star(n, r, a, angle = 0) {
      g.beginPath();
      for (let i = 0; i < 2 * n; i++) {
        const u = (PI * i) / n + angle,
          k = i % 2 ? a : r;
        g.lineTo(k * sin(u), -k * cos(u));
      }
      g.closePath();
      g.fill();
    }
    function wave(y, w, f, a, phase) {
      g.beginPath();
      for (let x = -106; x <= 106; x += 3)
        g.lineTo(x, y + a * sin(f * x + phase));
      g.lineWidth = w;
      g.stroke();
    }
    function ink(i = 0) {
      let c = palette[(motif + i) % 5];
      if (mode === 1) c = ["#40dfff", "#bd58ff", "#ff5eae"][(layer + i) % 3];
      if (mode === 2)
        c = i % 3 === 0 ? gradient : i % 3 === 1 ? "#ffedac" : "#69faff";
      g.strokeStyle = g.fillStyle = c;
    }
    const gradient = g.createLinearGradient(
      -55 * cos(t),
      -55 * sin(t),
      55 * cos(t),
      55 * sin(t),
    );
    for (let i = 0; i <= 6; i++)
      gradient.addColorStop(
        i / 6,
        "hsl(" + ((i * 48 + 80 * t) % 360) + " 96% 60%)",
      );
    let layer = 0;
    function heart() {
      path("M0 43 C-77 -10 -37 -66 0 -12 C37 -66 77 -10 0 43");
    }
    function tree() {
      path(
        "M0 -55 L31 -12 H18 L44 14 H28 L52 35 H8 V48 H-8 V35 H-52 L-28 14 H-44 L-18 -12 H-31Z",
      );
    }
    function draw() {
      ink();
      switch (motif) {
        case 0:
          heart();
          break;
        case 1:
          star(5, 52, 24, 0.35 * slow);
          break;
        case 2:
          g.rotate(0.22 * slow);
          path("M7 -53 L-36 6 H-8 L-18 46 L38 -13 H9 L23 -53Z");
          break;
        case 3:
          g.rotate(0.25 * slow);
          path("M-18 21 V-35 L37 -48 V19 H26 V-22 L-7 -14 V21Z");
          oval(-29, 21, 19, 15);
          oval(16, 21, 19, 15);
          break;
        case 4:
          ring(0, 0, 45, 9);
          oval(-16, -11, 6, 9);
          oval(16, -11, 7, 5 + 4 * beat);
          g.beginPath();
          g.arc(0, 2, 27, 0.35, PI - 0.35);
          g.stroke();
          break;
        case 5:
          g.rotate(0.15 * slow);
          path("M-38 28 L-48 -31 L-19 -9 L0 -44 L19 -9 L48 -31 L38 28Z");
          ink(1);
          line(9, -32, 41, 32, 41);
          break;
        case 6:
          radial(
            2,
            () => {
              g.translate(25, 0);
              g.scale(0.55, 0.55);
              heart();
            },
            t,
          );
          break;
        case 7:
          g.rotate(0.4 * slow);
          path("M0 -53 L16 -13 L44 0 L16 14 L0 49 L-16 14 L-44 0 L-16 -13Z");
          break;
        case 8:
          g.rotate(0.4 * slow);
          path("M-49 -14 L-26 -40 H26 L49 -14 L0 42Z");
          ink(3);
          line(7, -35, -13, 35, -13);
          line(6, -15, -13, 0, 25, 15, -13);
          break;
        case 9:
          g.rotate(0.2 * slow);
          path(
            "M0 -54 Q33 -32 23 14 L42 32 L15 24 H-15 L-42 32 L-23 14 Q-33 -32 0 -54",
          );
          ink(2);
          oval(0, -14, 11);
          ink(1);
          oval(0, 35, 10, 14 + 5 * beat);
          break;
        case 10:
          ink(2);
          tree();
          ink(1);
          g.translate(0, -44);
          star(5, 16, 8, t);
          break;
        case 11:
          radial(
            6,
            () => {
              line(8, 0, 0, 0, -49);
              line(7, -12, -39, 0, -26, 12, -39);
            },
            t * 0.48,
          );
          break;
        case 12:
          g.rotate(0.5 * sin(3 * t));
          path("M-41 22 Q-28 9 -28 -15 A28 28 0 0 1 28 -15 Q28 9 41 22Z");
          ink(4);
          oval(0, 33, 12);
          break;
        case 13:
          g.fillRect(-39, -6, 78, 46);
          g.translate(0, -9 + 7 * slow);
          g.fillRect(-45, -15, 90, 16);
          ink(3);
          line(12, 0, -21, 0, 45);
          ring(-14, -29, 13, 9);
          ring(14, -29, 13, 9);
          break;
        case 14:
          g.rotate(0.35 * slow);
          oval(0, 6, 41);
          line(14, 0, -35, 0, -49);
          ink(2);
          wave(4, 12, 0.1, 6, t * 3);
          break;
        case 15:
          ring(0, 0, 39, 20);
          radial(
            8,
            (i) => {
              ink(i);
              oval(0, -39, 7);
            },
            t * 0.6,
          );
          break;
        case 16:
          g.fillRect(-17, -5, 34, 49);
          ink(1);
          g.translate(5 * slow, -23);
          oval(0, 0, 12, 20 + 4 * beat, 0.22 * slow);
          break;
        case 17:
          g.translate(7 * slow, 0);
          oval(0, 16, 32);
          oval(0, -25, 22);
          ink(2);
          line(10, -22, -9, 24, -9);
          ink(1);
          line(7, 0, -24, 23, -22);
          break;
        case 18:
          g.rotate(0.3 * slow);
          g.beginPath();
          g.arc(0, -20, 23, PI, tau);
          g.lineTo(23, 42);
          g.lineWidth = 19;
          g.stroke();
          ink(2);
          for (let y = -13; y < 42; y += 19) line(8, 17, y + 5, 29, y - 1);
          break;
        case 19:
          radial(
            8,
            (i) => {
              ink(i % 2);
              starRay(i);
            },
            0.4 * t,
          );
          break;
        case 20:
          oval(0, 0, 26);
          radial(10, () => line(9, 0, -37, 0, -48), t * 0.6);
          break;
        case 21:
          g.rotate(0.4 * slow);
          path("M20 -45 A47 47 0 1 0 35 33 A43 43 0 0 1 20 -45");
          ink(2);
          g.translate(26, -10);
          star(5, 15, 7, t);
          break;
        case 22:
          radial(7, () => oval(0, -28, 12, 22), 0.6 * t);
          ink(4);
          oval(0, 0, 14);
          break;
        case 23:
          for (let i of [-1, 1]) {
            g.save();
            g.scale(i * (0.73 + 0.26 * beat), 1);
            oval(29, -16, 28, 18, -0.72);
            oval(23, 18, 21, 15, 0.8);
            g.restore();
          }
          ink(2);
          line(8, 0, -25, 0, 26);
          break;
        case 24:
          g.rotate(0.35 * slow);
          path("M-31 34 Q-60 -34 40 -46 Q53 35 -31 34");
          ink(3);
          line(7, -42, 45, 20, -21);
          break;
        case 25:
          g.translate(10 * slow, 0);
          oval(-6, 0, 34, 23);
          path("M18 0 L49 -25 V25Z");
          ink(2);
          oval(-22, -5, 6);
          break;
        case 26:
          g.rotate(0.15 * sin(5 * t));
          path(
            "M0 -55 Q3 -25 28 -18 L31 -32 Q74 24 0 44 Q-63 25 -31 -26 L-21 -10Z",
          );
          ink(1);
          oval(0, 17, 15, 20 + 6 * beat);
          break;
        case 27:
          g.translate(0, 12 * slow);
          path("M0 -47 Q-66 35 0 42 Q66 35 0 -47");
          ink(1);
          oval(-14, 15, 6, 11, -0.5);
          break;
        case 28:
          g.rotate(0.4 * slow);
          oval(0, 0, 31);
          ink(2);
          g.beginPath();
          g.ellipse(0, 0, 54, 13, -0.45, 0, tau);
          g.lineWidth = 8;
          g.stroke();
          break;
        case 29:
          radial(
            3,
            (i) => {
              ink(i);
              line(11, 0, 0, 22, -18, 18, -45);
            },
            t,
          );
          break;
        case 30:
          star(3, 53, 26.5, t);
          break;
        case 31:
          g.rotate(0.7 * t);
          g.lineWidth = 14;
          g.strokeRect(-33, -33, 66, 66);
          ink(3);
          g.rotate(-1.7 * t);
          g.fillRect(-14, -14, 28, 28);
          break;
        case 32:
          for (let i = 0; i < 3; i++) {
            ink(i);
            ring(0, 0, 4 + ((i * 19 + 18 * t) % 57), 9);
          }
          break;
        case 33:
          radial(
            5,
            (i) => {
              ink(i);
              line(13, 0, 0, 0, -27, 13, -42);
            },
            -t,
          );
          break;
        case 34:
          g.rotate(0.38 * slow);
          for (let i of [-1, 1]) ring(i * 23, 0, 23, 12);
          ink(2);
          oval(46 * cos(t), 22 * sin(t * 2), 9);
          break;
        case 35:
          radial(
            4,
            (i) => {
              ink(i);
              g.fillRect(4, 4, 30 + 8 * slow, 30 + 8 * slow);
            },
            0.65 * t,
          );
          break;
        case 36:
          radial(
            3,
            (i) => {
              ink(i);
              ring(0, 22, 25, 10);
            },
            t * 0.62,
          );
          break;
        case 37:
          for (let i = 0; i < 26; i++) {
            let a = t * 2 - i * 0.23;
            ink(Math.floor(i / 6));
            oval(39 * cos(a), 39 * sin(a), 12 - i * 0.4);
          }
          break;
        case 38:
          g.rotate(t * 0.6);
          star(12, 50, 37);
          ink(1);
          ring(0, 0, 22, 12);
          break;
        case 39:
          radial(
            2,
            () => {
              line(14, -38, -34, 0, -9, 38, -34);
            },
            0.6 * slow,
          );
          break;
        case 40:
          g.rotate(t * 0.8);
          for (let i = -6; i <= 6; i++) {
            ink((i + 6) % 3);
            g.fillRect(i * 20, -116, 19, 232);
          }
          break;
        case 41:
          for (let i = -3; i <= 3; i++) {
            ink(i + 3);
            wave(i * 25, 13, 0.065, 15, t * 3 + i);
          }
          break;
        case 42:
          for (let i = -3; i <= 3; i++) {
            ink(i + 3);
            let h = 28 + 22 * sin(t * 4 + i * 1.6);
            g.fillRect(i * 17 - 6, -h, 12, h * 2);
          }
          break;
        case 43:
          g.rotate(0.6 * slow);
          for (let i = -3; i <= 3; i++) {
            ink(i + 3);
            line(
              11,
              -78,
              29 * i,
              -39,
              29 * i - 17,
              0,
              29 * i,
              39,
              29 * i - 17,
              78,
              29 * i,
            );
          }
          break;
        case 44:
          g.rotate(t * 0.45);
          for (let i = -4; i <= 4; i++)
            for (let j = -4; j <= 4; j++) {
              if ((i + j) % 2 === 0) {
                ink((i - j + 8) % 5);
                g.fillRect(i * 24 - 12, j * 24 - 12, 23, 23);
              }
            }
          break;
        case 45:
          for (let i = 0; i < 7; i++) {
            ink(i);
            oval(
              41 * sin(t + i * 4),
              72 - ((t * 32 + i * 21) % 145),
              6 + i * 1.8,
            );
          }
          break;
        case 46:
          radial(
            8,
            (i) => {
              ink(i % 3);
              g.beginPath();
              g.moveTo(0, 0);
              g.arc(0, 0, 110, 0, 0.52);
              g.fill();
            },
            0.52 * t,
          );
          break;
        case 47:
          for (let i = 0; i < 7; i++) {
            ink(i);
            let y = ((t * 65 + i * 53) % 176) - 88;
            line(10, i * 17 - 51, y, i * 17 - 51, y + 28);
          }
          break;
        case 48:
          for (let i = 0; i < 2; i++) {
            ink(i);
            wave(0, 15, 0.048, 36, t * 3 + i * PI);
          }
          break;
        case 49:
          g.translate(0, 48);
          for (let i = 0; i < 5; i++) {
            ink(i);
            g.beginPath();
            g.arc(0, 0, 18 + 15 * i + 8 * slow, PI, tau);
            g.lineWidth = 12;
            g.stroke();
          }
          break;
      }
    }
    function starRay(i) {
      line(9, 0, -5, 0, i % 2 ? -30 : -49);
    }
    for (layer = 0; layer < (mode === 1 ? 3 : 1); layer++) {
      g.save();
      const k =
        mode === 1
          ? 1.17 - 0.33 * layer + 0.075 * slow
          : mode === 0
            ? 0.97 + 0.11 * beat
            : 1 + 0.08 * slow;
      g.scale(k, k);
      if (mode === 1) {
        g.rotate((layer - 1) * 0.19 * slow);
        g.globalAlpha = [0.35, 0.67, 1][layer];
      }
      draw();
      g.restore();
    }
    g.restore();
  }
  const names = [
    "Serce",
    "Gwiazda",
    "Błyskawica",
    "Nuta",
    "Uśmiech",
    "Korona",
    "Dwa serca",
    "Iskra",
    "Diament",
    "Rakieta",
    "Choinka",
    "Śnieżynka",
    "Dzwonek",
    "Prezent",
    "Bombka",
    "Wieniec",
    "Świeca",
    "Bałwan",
    "Laska cukrowa",
    "Gwiazda polarna",
    "Słońce",
    "Księżyc",
    "Kwiat",
    "Motyl",
    "Liść",
    "Rybka",
    "Ogień",
    "Kropla",
    "Saturn",
    "Wir",
    "Trójkąt",
    "Kwadraty",
    "Kręgi",
    "Wiatrak",
    "Ósemka",
    "Mozaika",
    "Trzy obręcze",
    "Kometa",
    "Zębatka",
    "Klepsydra",
    "Pasy",
    "Fale",
    "Korektor",
    "Zygzaki",
    "Szachownica",
    "Bańki",
    "Promienie",
    "Deszcz",
    "Wstęgi",
    "Tęcza",
  ];
  const entries = styles.flatMap((style, m) =>
    names.map((name, i) => ({
      id: m * 50 + i,
      group: groups[Math.floor(i / 10)],
      name: name + " · " + style,
    })),
  );
  return { render, entries, groups, styles };
})();
