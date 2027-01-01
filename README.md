# Choinka 3D

**English** · [Українська](README.uk.md) · [Polski](README.pl.md)

An ESP32-C6 controller for a Christmas tree with a WS2812B strip. A laptop camera measures where every LED is, and the board shows pictures and animations in 3D space. “Choinka” is Polish for “Christmas tree”.

[![Animated model of the tree: heart, star, snowflake, fire](docs/demo.gif)](https://vova5049.github.io/choinka-3d/Choinka.html#demo)

**[▶ Open the working demo](https://vova5049.github.io/choinka-3d/Choinka.html#demo)**. It runs in the browser and needs no hardware.

- **Automatic mapping.** Set up the camera and click **Map**. Everything runs in the browser, with no cloud service and no extra software.
- **33 effects on the board.** Heart, star, rainbow, 3D solids, scrolling text and more. They run without a computer.
- **Gallery and video from a computer.** 50 motifs in three versions, or your own video file.
- **Home Assistant over MQTT.** On/off, brightness and effect.
- **Panel in English, Ukrainian and Polish.** The scrolling text also supports Ukrainian letters.

## What you need

- Seeed Studio XIAO ESP32-C6 (4 MB).
- WS2812B strip, 5 V, GRB order, up to 720 LEDs.
- A separate 5 V power supply, a 74AHCT125 level shifter, a 330 Ω resistor, a 1000 µF / 10 V capacitor and a fuse that suits the strip.
- A laptop with a camera, and Chrome or Edge.

```
XIAO D2 / GPIO2 ── 74AHCT125 ── 330 Ω ── strip DIN
XIAO GND ───────── GND ───────────────── strip GND ── − of the 5 V supply
                   VCC ───────────────── strip +5 V ─ fuse ─ + of the 5 V supply
```

Do not power the strip from the board or from USB. Connect the grounds first. Power a long strip from both ends.
If you have no experience with high-current 5 V wiring, ask an electrician or an electronics technician for help.

> **The current limit is an estimate.** The program dims the image so that the average current of the board and the strip stays near 1 A. It assumes that every LED, lit or dark, uses 1 mA for itself. The real current and short peaks can exceed 1 A. It does not measure current and does not replace a fuse.

## Getting started

1. Connect the board over USB. Open [ESP Tool](https://espressif.github.io/esptool-js/) in Chrome. Write `Choinka-C6.bin` to address `0x0`. This erases the settings on the board.
2. Open `Choinka.html` from your disk in Chrome or Edge. Click **Connect USB**.
3. Enter the number of LEDs.
4. In section 3, enter your 2.4 GHz Wi-Fi and a new panel password (at least 8 characters). Click **Save and restart**. The browser then creates a certificate that is unique to this board.
5. Connect USB again and click **Check connection**. Write down the IP address.
6. In section 3, click **Auto 1 A**. The strip stays dark until you do this.
7. Open `https://IP-ADDRESS/`. The user name is `choinka`. The browser warns about the certificate for two reasons: your own panel created it, not a certificate authority, and it is issued for the name `choinka.local`, not for the IP address.

> **Test status.** Mapping, effects, Wi-Fi updates and Home Assistant work on a real tree with 600 LEDs. Setting up a new board over USB (steps 1–5) has only been tested in simulation. Please open an issue if something there does not work.

## Mapping

1. Wind the strip around the tree. Any direction and any number of turns will do.
2. Place the laptop so that it cannot move, level with the middle of the tree. The whole strip must be in the frame.
3. Turn off blinking lights and the TV if they are in the frame. A dark room makes mapping faster but is not required.
4. Click **Map**, check the frame and click **Map** again. Step away from the tree. Mapping 600 LEDs takes 5 to 7 minutes.
5. Click **Save map and text to XIAO**. Click **Save JSON** to keep a copy.

One scan is enough for pictures seen from the front. The sides and the back are then calculated.
To measure them, go around the tree to the right in 90° steps and click **Map** at each stop.

Two scans from any two places, ideally 30–60° apart, also give a more accurate 3D map. Save each one with **Save JSON** (reload the page before the second scan) and combine them on a computer:

```bash
pip install numpy scipy
python3 tools/dwa_widoki.py first.json second.json map.json
```

To make shapes look best from the middle between the two places, add the LED spacing in millimetres and the direction to the command, for example `16.67 0.5`. The messages of this script are in Polish.

Then load `map.json` in the panel and save the map to the XIAO.

If branches hide some LEDs, you can boost them. Add a `gain` field to the JSON file: a list of integers from 16 to 255, one per LED.
64 leaves the brightness unchanged and 128 doubles it. The boost works in the picture effects, from Heart to Rain. The current limit still applies. The panel does not measure these values itself, and a new map clears them.

| Problem | Solution |
|---|---|
| “The camera cannot see the LEDs” | Check the frame, the power and the Auto 1 A mode. Turn off the lights. |
| Few LEDs found | Move the camera closer. LEDs behind branches and at the back are not visible. This is normal. |
| No camera permission | Open the panel over `https://`, or open `Choinka.html` from your disk. |

### How mapping works

1. The panel turns off automatic exposure if the camera allows it, and marks places that flicker on their own.
2. It finds a group of LEDs that reacts to commands. With that group it sets the exposure and measures the image delay.
3. It lights 16 LEDs at a time and skips groups that the camera cannot see. In the other groups it lights each LED separately.
4. For each LED it stores up to four bright points. It then picks the sequence that a strip with fixed LED spacing could form. This removes reflections.
5. From the strip’s movement in the image it reads the direction and the rate of winding. It uses them to calculate the LEDs behind the tree.

On a tree with 600 LEDs, the panel found 192 LEDs from the front. Two scans in a row in the dark gave the same set. With the lamps on it found 190 LEDs, 187 of them the same.
Compared with a separate control scan, positions differed by 0.3 pixel (median).
The algorithm is also tested on simulated trees with known LED positions: `node tests/scan.js`.

## Home Assistant

In section 3, open **Home Assistant over MQTT**. Enter the broker address, user and password. The light appears in the MQTT integration.
When you change the broker, enter the user, password and identifier again. An `mqtts://` connection needs the broker’s CA certificate file. An `mqtt://` connection does not encrypt the password.

Home Assistant shows the effect names in Polish:

<details><summary>Effect names</summary>

| Polish | English |
|---|---|
| Fala | Wave |
| Tęcza | Rainbow |
| Śnieg | Snow |
| Napis | Text |
| Stały | Solid |
| Pierścienie | Rings |
| Spirala | Spiral |
| Radar | Radar |
| Echo | Echo |
| Kurtyna | Curtain |
| Pokaz 3D | 3D show |
| Skos | Slant |
| Głębia | Depth |
| Kula | Sphere |
| Sześcian | Cube |
| Torus | Torus |
| Bryły 3D | 3D solids |
| Serce | Heart |
| Błyskawica | Lightning |
| Nuta | Music note |
| Gwiazda | Star |
| Choinka | Tree |
| Śnieżynka | Snowflake |
| Ogień | Fire |
| Wiatrak | Pinwheel |
| Kometa | Comet |
| Promienie | Rays |
| Pasy | Stripes |
| Łuk tęczy | Rainbow arc |
| Kręgi | Circles |
| Fale | Waves |
| Deszcz | Rain |
| Galeria | Gallery |

</details>

## Updating

In the Wi-Fi panel, choose `Aktualizacja-C6.bin` (the update file) and click **Upload firmware**. The map and the settings stay.
If the new program does not start the panel within 120 s, the board returns to the previous one.

The board’s memory is not encrypted and holds your Wi-Fi password. Do not share a memory dump, and do not expose the panel to the internet.

## Building from source

- `./build.sh` builds the program with ESP-IDF 6.1.1 and packs the panel into `Choinka.html`.
- `./check.sh` runs the tests. It needs Node 22, a C compiler, Python with Playwright, and FFmpeg.
- `web/` holds the panel and `main/` the board program. `tools/motifs.py` generates the shapes for the board from `web/gallery.js`.
- `web/lang.js` holds the translations, one line per phrase. Comments in the code are in Polish.

Licence: [MIT](LICENSE). The compiled program includes libraries by other authors: [library licences](LICENCJE-BIBLIOTEK.txt).

Design and algorithms in detail: [How it works](docs/how-it-works.md).
