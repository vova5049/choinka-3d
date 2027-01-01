# Choinka 3D

[English](README.md) · [Українська](README.uk.md) · **Polski**

Sterownik taśmy WS2812B na choince. Kamera laptopa mierzy położenie każdej diody, a płytka wyświetla obrazy i animacje w przestrzeni.

[![Animowany model choinki: serce, gwiazda, śnieżynka, ogień](docs/demo.gif)](https://vova5049.github.io/choinka-3d/Choinka.html#demo)

**[▶ Otwórz działające demo](https://vova5049.github.io/choinka-3d/Choinka.html#demo)**. Działa w przeglądarce, bez żadnego sprzętu.

- **Automatyczne mapowanie.** Ustawiasz kamerę i klikasz **Mapuj**. Pomiar działa w przeglądarce, bez chmury i bez dodatkowych programów.
- **33 efekty na płytce.** Między innymi serce, gwiazda, tęcza, bryły 3D i biegnący napis. Działają bez komputera.
- **Galeria i film z komputera.** 50 motywów w trzech wersjach albo własny plik wideo.
- **Home Assistant przez MQTT.** Włączanie, jasność i wybór efektu.
- **Panel po polsku, ukraińsku i angielsku.** Biegnący napis obsługuje też ukraińskie litery.

## Czego potrzebujesz

- Seeed Studio XIAO ESP32-C6 (4 MB).
- Taśma WS2812B 5 V, kolejność GRB, do 720 diod.
- Osobny zasilacz 5 V, konwerter poziomów 74AHCT125, rezystor 330 Ω, kondensator 1000 µF / 10 V i zabezpieczenie dobrane do taśmy.
- Laptop z kamerą i Chrome lub Edge.

```
XIAO D2 / GPIO2 ── 74AHCT125 ── 330 Ω ── DIN taśmy
XIAO GND ───────── GND ───────────────── GND taśmy ── − zasilacza 5 V
                   VCC ───────────────── +5 V taśmy ─ zabezpieczenie ─ + zasilacza 5 V
```

Nie zasilaj taśmy z płytki ani z USB. Najpierw połącz masy. Długą taśmę zasil z obu końców.
Jeśli nie masz doświadczenia z instalacjami 5 V o dużym prądzie, poproś o pomoc elektryka lub elektronika.

> **Limit prądu to szacunek.** Program przyciemnia obraz tak, aby średni pobór płytki i taśmy był bliski 1 A. Zakłada 1 mA na własne potrzeby każdej diody, także świecącej. Prawdziwy prąd i chwilowe szczyty mogą przekraczać 1 A. Nie mierzy prądu i nie zastępuje bezpiecznika.

## Uruchomienie

1. Podłącz płytkę przez USB. Otwórz [ESP Tool](https://espressif.github.io/esptool-js/) w Chrome. Wgraj `Choinka-C6.bin` pod adres `0x0`. Ten zapis kasuje ustawienia płytki.
2. Otwórz `Choinka.html` z dysku w Chrome lub Edge. Kliknij **Połącz USB**.
3. Wpisz liczbę diod.
4. W sekcji 3 wpisz Wi-Fi 2,4 GHz i nowe hasło panelu (co najmniej 8 znaków). Kliknij **Zapisz i uruchom ponownie**. Przeglądarka tworzy wtedy certyfikat, osobny dla każdej płytki.
5. Połącz USB ponownie i kliknij **Sprawdź połączenie**. Zapisz adres IP.
6. W sekcji 3 kliknij **Auto 1 A**. Bez tego taśma pozostaje ciemna.
7. Otwórz `https://ADRES-IP/`. Użytkownik to `choinka`. Przeglądarka ostrzeże o certyfikacie z dwóch powodów: utworzył go Twój panel, a nie urząd certyfikacji, i dotyczy on nazwy `choinka.local`, a nie adresu IP.

> **Stan testów.** Mapowanie, efekty, aktualizacja przez Wi-Fi i Home Assistant działają na prawdziwej choince z 600 diodami. Konfiguracja nowej płytki przez USB (kroki 1–5) ma testy tylko w symulacji. Jeśli coś w niej nie działa, zgłoś to.

## Mapowanie

1. Owiń choinkę taśmą. Kierunek i liczba zwojów są dowolne.
2. Postaw laptop nieruchomo na wysokości środka choinki. Cała taśma musi być w kadrze.
3. Wyłącz migające lampki i telewizor, jeśli są w kadrze. Zgaszone światło skraca pomiar, ale nie jest konieczne.
4. Kliknij **Mapuj**, sprawdź kadr i kliknij **Mapuj** jeszcze raz. Odejdź od choinki. Pomiar 600 diod trwa od 5 do 7 minut.
5. Kliknij **Zapisz mapę i napis w XIAO**. Kliknij **Zapisz JSON**, aby mieć kopię.

Jedno ujęcie wystarcza do obrazów oglądanych z przodu. Boki i tył są wtedy obliczone.
Aby je zmierzyć, okrąż choinkę w prawo co 90° i w każdym miejscu kliknij **Mapuj**.

Dokładniejszą mapę 3D dają też dwa pomiary z dowolnych miejsc, najlepiej 30–60° od siebie. Zapisz każdy przez **Zapisz JSON** (przed drugim pomiarem wczytaj stronę od nowa) i połącz je na komputerze:

```bash
pip install numpy scipy
python3 tools/dwa_widoki.py przod.json drugi.json mapa.json
```

Aby kształty wyglądały najlepiej ze środka między tymi miejscami, dopisz na końcu polecenia odstęp diod w milimetrach i kierunek, na przykład `16.67 0.5`.

Potem wczytaj `mapa.json` w panelu i zapisz mapę w XIAO.

Jeśli gałęzie zasłaniają część diod, możesz je wzmocnić. Dopisz do pliku JSON pole `gain`: listę liczb całkowitych od 16 do 255, po jednej na diodę.
64 nie zmienia jasności, 128 podwaja ją. Wzmocnienie działa w obrazach, od Serca do Deszczu. Limit prądu dalej obowiązuje. Panel nie mierzy tych wartości sam, a nowa mapa je kasuje.

| Problem | Rozwiązanie |
|---|---|
| „Kamera nie widzi diod” | Sprawdź kadr, zasilanie i tryb Auto 1 A. Zgaś światło. |
| Mało znalezionych diod | Przysuń kamerę. Diody zasłonięte gałęziami i z tyłu są niewidoczne, to normalne. |
| Brak zgody na kamerę | Otwórz panel przez `https://` albo plik `Choinka.html` z dysku. |

### Jak to działa

1. Panel wyłącza automatykę ekspozycji, jeśli kamera na to pozwala, i zaznacza miejsca, które migają bez udziału taśmy.
2. Sprawdza, która grupa diod reaguje na polecenia. Na niej dobiera ekspozycję i mierzy opóźnienie obrazu.
3. Zapala po 16 diod. Grupy niewidoczne pomija. W pozostałych zapala każdą diodę osobno.
4. Dla każdej diody zapisuje do czterech jasnych punktów. Potem wybiera ciąg, który może utworzyć taśma o stałym odstępie diod. W ten sposób odpadają odbicia.
5. Z ruchu taśmy w obrazie odczytuje kierunek i tempo owinięcia. Na tej podstawie oblicza położenie diod za choinką.

Na choince z 600 diodami panel znalazł z przodu 192 diody. Dwa kolejne pomiary w ciemności dały ten sam zestaw. Przy zapalonych lampach znalazł 190 diod, z czego 187 tych samych.
Pomiar porównany z osobnym skanem kontrolnym różnił się o 0,3 piksela (mediana).
Algorytm ma też testy na sztucznych choinkach o znanych położeniach diod: `node tests/scan.js`.

## Home Assistant

W sekcji 3 rozwiń **Home Assistant przez MQTT**. Wpisz adres brokera, użytkownika i hasło. Lampa pojawi się w integracji MQTT.
Przy zmianie brokera podaj jeszcze raz użytkownika, hasło i identyfikator. Połączenie `mqtts://` wymaga pliku certyfikatu CA brokera. Połączenie `mqtt://` nie szyfruje hasła.

## Aktualizacja

W panelu Wi-Fi wybierz `Aktualizacja-C6.bin` i kliknij **Wgraj firmware**. Mapa i ustawienia zostają.
Jeśli nowy program nie uruchomi panelu w ciągu 120 s, płytka wraca do poprzedniego.

Pamięć płytki nie jest szyfrowana. Zawiera hasło Wi-Fi. Nie udostępniaj zrzutu pamięci i nie wystawiaj panelu do internetu.

## Budowa ze źródeł

- `./build.sh` buduje program w ESP-IDF 6.1.1 i składa panel do `Choinka.html`.
- `./check.sh` uruchamia testy. Wymaga Node 22, kompilatora C, Pythona z Playwright i FFmpeg.
- `web/` zawiera panel, `main/` program płytki. Kształty na płytkę generuje `tools/motifs.py` z `web/gallery.js`.
- `web/lang.js` zawiera tłumaczenia, jedna linia na tekst.

Licencja: [MIT](LICENSE). Gotowy program zawiera biblioteki innych autorów: [licencje bibliotek](LICENCJE-BIBLIOTEK.txt).

Szczegóły budowy i algorytmów: [Jak to działa](docs/jak-to-dziala.md).
