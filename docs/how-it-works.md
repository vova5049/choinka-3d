# How Choinka 3D works

**English** · [Українська](how-it-works.uk.md) · [Polski](jak-to-dziala.md)

This document explains the whole project, from the idea to the details. The first three chapters are enough to understand it. The rest describe the algorithms and where they are in the code.

## 1. The idea in one minute

The LED strip is wound around the tree at random. The board knows only the LED number: 0, 1, 2 and so on. It does not know where each LED hangs.

The project solves this in three steps:

1. **Mapping.** A laptop camera looks at the tree. The program lights the LEDs one by one and records where they appear. The result is a map: LED number → position in space (x, y, z).
2. **Storage.** The map goes into the board’s memory.
3. **Image.** Ten to twenty times a second, the board calculates what colour the point (x, y, z) should have. Each LED gets the colour of its place.

The tree therefore works like a screen with irregular pixels. A computer is needed only for mapping and for video. The board calculates the listed effects by itself.

## 2. The parts

```mermaid
flowchart LR
  K[Laptop camera] --> P[Panel in the browser]
  P -- "USB or HTTPS" --> X[XIAO ESP32-C6]
  H[Home Assistant] <-- MQTT --> X
  X -- "GPIO2, 74AHCT125" --> T[WS2812B strip]
  Z[5 V supply] --> T
```

| Part | Role | Where in the code |
|---|---|---|
| Board program | Calculates effects, enforces the power limit, accepts commands | `main/` (C, ESP-IDF) |
| Panel | Mapping, 3D preview, text, gallery, video, settings | `web/` (plain JavaScript, no libraries) |
| Tools | Combining two scans, preparing shapes | `tools/` (Python) |
| Tests | Checks without hardware | `tests/` |

The panel is a single file, `Choinka.html`. The `pack.py` script puts all the code from `web/` into it. The same file works from disk over USB. Compressed to about 64 kB, it is also stored on the board and opens over Wi-Fi.

## 3. From LED to image

```mermaid
flowchart TD
  A["Scan: light an LED, take a picture, find the point"] --> B["2D points from one view"]
  B --> C["Winding model: fill in the sides and the back"]
  B --> D["Two views: find the true 3D positions"]
  C --> E["Map: x, y, z of every LED"]
  D --> E
  E --> F["Board: colour = effect(x, y, z, time)"]
  F --> G["Boost for hidden LEDs"]
  G --> H["Power limit for the whole frame"]
  H --> I["Strip"]
```

**Coordinates.** Every axis runs from 0 to 1. `x` goes right, `y` goes down and `z` goes towards the viewer. The trunk is at x = 0.5 and z = 0.5. The board stores each axis in one byte (0–255), so the resolution is about 0.4% of the tree’s size.

## 4. Mapping with one view

Code: `web/scan.js`.

**Why it is hard.** An LED casts a glow on the branches and reflections in baubles, windows and the floor. The camera changes its exposure on its own. The image arrives with a delay. A lamp or a TV may be on in the room.

| Step | What the program does | Why |
|---|---|---|
| Interference | Compares 21 frames with the strip dark | Avoids places that flicker on their own |
| Trial | Lights up to 12 groups from different parts of the strip, then switches the best one off and on twice more | Makes sure it sees an LED and not interference |
| Exposure | Tries up to 6 exposure times, each half the previous one | The LED should be bright but small |
| Delay | Measures the time from command to image change, 8 times | A picture must not show the previous LED |
| Groups | Lights 16 LEDs at a time | Skips invisible groups and saves time |
| Single LEDs | Lights each LED separately in the visible groups | Exact measurement |

**Finding the point (`spots`).** The program subtracts the dark image from the bright one. Then, for each pixel, it calculates a difference: the average of a small 3 × 3 square minus the average of a large surrounding square. A sharp point gives a large value. A wide glow gives a small one because it is bright in both squares. An *integral image* (a table of sums) provides the averages, so a large square costs as much as a small one. The position is the centroid of this difference around the point. Only pixels above 40% of the peak count. The result can be finer than one pixel. Each LED keeps at most four candidates.

**Choosing the real LED (`trace`).** Which of the four candidates is the LED and which is a reflection? Physics helps: the strip connects neighbouring LEDs, so they cannot be further apart than its length allows. The program looks for the *heaviest sequence* of points that meets this condition. This is dynamic programming: for each point it remembers the best path that leads there. At the end it rejects short, dark sections and those that suddenly change height.

## 5. How it knows what is at the back

Code: `web/geometry.js`, function `model`.

A camera in front usually sees about a third of the LEDs. The program calculates the rest:

1. **Angle.** At a given height it knows the left and right edges of the tree. An LED in the middle faces the camera, and an LED at the edge is about 75° to the side. The arcsine function gives the angle.
2. **Direction and rate.** From consecutive visible LEDs it reads which way and how fast the strip goes around the trunk.
3. **Gaps.** When the strip disappears on the right and returns on the left, the program leads it behind the tree. It picks the number of full turns to match the number of LEDs in the gap.
4. **Height** changes evenly across a gap.

This is an approximation. It is good enough for pictures seen from the front. Scans from four sides replace most of the calculation with real data. When an LED is visible from only one direction, the program estimates the missing axis. When it is not visible at all, the program estimates the whole position.

## 6. An accurate 3D map from two views

Code: `tools/dwa_widoki.py`.

Two eyes give depth because each looks from a different place. Here two laptop positions play the role of eyes, ideally 30–60° apart. You do not need to measure the positions. The program finds them.

The method is called **bundle adjustment** and comes from photogrammetry. The program searches for the positions of both cameras, the focal length and all LEDs at the same time. It adjusts them until together they best meet these conditions:

- the projection of each LED hits the point measured in the picture;
- neighbouring LEDs are a fixed distance apart (16.7 mm by default, which is 60 LEDs per metre);
- the strip has no sharp bends;
- the LEDs lie close to the surface of a cone;
- the focal length is typical of a laptop camera.

This is a least-squares problem with about 1800 unknowns. Single bad points have limited influence. The program starts from four different angles so that it does not get stuck in a wrong solution, and rejects a result that does not fit the pictures.

The last parameter rotates the map. 0 is the view from the first place, 1 from the second and 0.5 from the middle. Choose the place from which people look most often.

## 7. Effects

Code: `main/render.h` and `main/spatial.h`. The panel has the same formulas in `web/spatial.js`, so the preview shows the same colours and motion. It leaves out the LED boost and the power limit. A test compares thousands of samples from both versions.

Every effect is a function: **position and time → colour**. There are four families:

| Family | Examples | Principle |
|---|---|---|
| Waves and stripes | Wave, Rainbow, Rings, Spiral, Radar, Echo | Colour depends on height, on the angle around the trunk or on the distance from the centre. Radar is a turning angle |
| Solids | Sphere, Cube, Torus | The program calculates the distance from the LED to the outline of the solid. Near the outline the LED is lit |
| Pictures | Heart, Star, Music note, Fire | A 32 × 32 picture seen from the front. The colour comes from the four nearest cells (bilinear interpolation) |
| Calculated patterns | Circles, Waves, Rain | Simple shapes calculated in every frame |

Three effects combine others: **3D show** changes the effect every 12 s, **3D solids** every 8 s, and **Gallery** shows 15 pictures for 10 s each.

`tools/motifs.py` draws the pictures from the same drawings as the gallery in the panel. Each has its own size, height and motion: swaying or turning. Heart also has a rhythm: two beats and a pause, every 1.4 s.

**Text** works differently. A letter has a grid of cells, for example 7 × 5. The program in the panel (`web/letters.js`) tries many sizes and positions of the grid. It chooses the one where the most cells have an LED nearby. A cell without an LED stays dark. The letters then move across the chosen LEDs. The smoothed version shares light between neighbouring cells, so the motion is fluid.

## 8. Brightness and current

Code: `main/budget.h` and the end of the function `frame_pixel`.

**Brightness curve.** The eye does not see brightness linearly. Half the LED’s power looks like much more than half the brightness. The program therefore squares each channel. Without this the background blends into the pattern.

**Current limit.** 600 white LEDs at full power would draw over 30 A. The **Auto 1 A** mode divides the budget like this:

```
1000 mA − 200 mA for the board − 1 mA per LED = 200 mA for light (600 LEDs)
```

The program adds up the brightness of all LEDs in the frame. When the sum is too high, it dims the whole frame by the same factor. The image keeps its contrast. The remainder of the division carries over to the next LEDs so that faint light does not vanish through rounding.

The Auto 1 A button stores the number of LEDs. A map with more LEDs lowers the limit by itself.

This is a calculation, not a measurement. You still need a fuse.

**LED boost.** Branches hide part of the strip. The `gain` field in the map file gives those LEDs more light, and the limit is applied after it. The estimated average current therefore stays within the same limit, but the light is shared out differently. The real current and short peaks can exceed 1 A. The boost applies only to pictures, from Heart to Rain.

**Front only.** This switch turns off the back of the tree. LEDs within 120° of the viewer’s direction get the whole budget.

## 9. Video and gallery from a computer

Code: `web/movie.js` and `web/gallery.js`.

The browser draws a frame on a 128 × 128 canvas. For each LED it takes the average colour around that LED’s point and sends the whole frame to the board, at most 18 times a second. The next frame waits until the previous one is confirmed, so a slow network makes the motion less smooth but creates no backlog. When no frame arrives for 0.8 s, the board returns to its own effect.

The image can be projected onto the tree from the front or wrapped around the trunk.

## 10. Communication

**One command language.** USB and HTTPS use the same short text commands. The function `command` in `main/tree.c` handles them.

| Command | Meaning |
|---|---|
| `LIGHT 1 255 17` | Turn on, brightness 255, effect 17 (Heart) |
| `MAP7 …` | Save the map and the text |
| `GAIN …` | Save the LED boost |
| `SCAN …`, `FIND …` | Light LEDs for measurement, for 5 s |
| `RGB …` | One video frame |
| `STATUS`, `POWER` | Read the state and the power budget |
| `NET …`, `MQTT …` | Save the network settings. The broker address and password are one record |

Only USB accepts the panel password and certificate (`PANEL …`). The panel cannot change the password over Wi-Fi.

**Home Assistant.** The board announces the light by itself through MQTT Discovery. Code: `main/ha.c`. When the board drops off the network, the broker announces “offline” (the *last will* mechanism).

**Tasks on the board.** The main loop reads USB, calculates a frame and sends it to the strip. Separate tasks handle the network, the panel and MQTT. A lock (mutex) makes sure that no command changes the map in the middle of a frame.

## 11. Security

- **Panel encryption.** The browser creates a separate key and certificate for each board (`web/cert.js`). There is no shared key in the repository or the release files. The certificate does not come from an authority, so the browser shows a warning.
- **Login.** Every request needs the password. Changes also need a custom header that another website cannot send silently.
- **Updates.** The memory has two program slots. A new program goes into the free one. If it does not start the panel within 120 s, the board returns to the old one. The program checks the checksum and the project name but **not the author’s signature**. Anyone who knows the panel password can upload their own program.
- **What is missing.** The board’s memory is not encrypted and holds the Wi-Fi password. The panel does not limit password attempts. Use it only on your home network and do not expose it to the internet.

## 12. Board memory

The chip has 4 MB: two program slots of about 2 MB each and 16 kB for settings (NVS). Settings survive an update and a power cut. They include the map, the boost, the network, the broker, the password and the certificate. The state of the light (on/off, brightness, effect) is not saved. After a start in Auto 1 A mode, Rings are shown at low brightness.

## 13. Tests

| Test | What it checks |
|---|---|
| `tests/scan.js` | Complete mapping on simulated trees with reflections, lamps and delay |
| `tests/geometry.js` | The strip goes behind the tree, not across the front |
| `tests/budget.c` | The power limit for every number of LEDs |
| `tests/spatial.*`, `tests/aa.*` | The board program and the preview calculate the same colours |
| `tests/browser.py`, `gallery.py`, `mapa3d.py`, `capture.py` | The panel in a real browser |
| `tests/jezyki.py` | Every panel text has an English and a Ukrainian translation |
| `tests/lan.py` | The panel sends the right commands to a mock board |

`./check.sh` runs all of them except `tests/lan.py`, which needs `./build.sh` first.

## 14. Known limits

- A shape has only as many horizontal lines as there are turns visible from the front. Six turns can show a heart but not fine detail. Closer winding helps the most.
- Pictures look best from the place the map was rotated to. In simulation, 10° to the side changes little, while 35° clearly spoils the picture.
- The panel does not measure the LED boost itself. You have to enter it in the map file.
- The text supports Latin letters without accents, and Ukrainian Cyrillic.
- Effect names in Home Assistant are in Polish.
- The program does not measure current.

## 15. Where to start a change

| I want to… | File |
|---|---|
| add an effect | `main/spatial.h` and the same in `web/spatial.js`; the name in `main/ha.c` and in the panel |
| change the shape of a picture | `web/gallery.js`, then `python3 tools/motifs.py` |
| change the size or motion of a picture | the `moves` table in `main/spatial.h` and `motifMoves` in `web/spatial.js` |
| change the current limit | the constants at the top of `main/budget.h` |
| fix a translation or add a language | `web/lang.js` |
| add a command | the function `command` in `main/tree.c` |
