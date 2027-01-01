# Jak działa Choinka 3D

[English](how-it-works.md) · [Українська](how-it-works.uk.md) · **Polski**

Ten dokument tłumaczy cały projekt od pomysłu do szczegółów. Pierwsze trzy rozdziały wystarczą, aby zrozumieć całość. Dalsze opisują algorytmy i miejsca w kodzie.

## 1. Pomysł w minutę

Taśma z diodami jest owinięta wokół choinki byle jak. Płytka zna tylko numer diody: 0, 1, 2 i tak dalej. Nie wie, gdzie dioda wisi.

Projekt rozwiązuje to w trzech krokach:

1. **Mapowanie.** Kamera laptopa patrzy na choinkę. Program zapala diody po kolei i zapisuje, gdzie się pojawiły. Powstaje mapa: numer diody → położenie w przestrzeni (x, y, z).
2. **Zapis.** Mapa trafia do pamięci płytki.
3. **Obraz.** Płytka liczy kilkanaście–dwadzieścia razy na sekundę, jaki kolor ma mieć punkt (x, y, z). Każda dioda dostaje kolor swojego miejsca.

Choinka działa więc jak ekran o nieregularnych pikselach. Komputer jest potrzebny tylko do mapowania i filmów. Efekty z listy płytka liczy sama.

## 2. Z czego się składa

```mermaid
flowchart LR
  K[Kamera laptopa] --> P[Panel w przeglądarce]
  P -- "USB albo HTTPS" --> X[XIAO ESP32-C6]
  H[Home Assistant] <-- MQTT --> X
  X -- "GPIO2, 74AHCT125" --> T[Taśma WS2812B]
  Z[Zasilacz 5 V] --> T
```

| Część | Rola | Gdzie w kodzie |
|---|---|---|
| Program płytki | Liczy efekty, pilnuje limitu mocy, przyjmuje polecenia | `main/` (język C, ESP-IDF) |
| Panel | Mapowanie, podgląd 3D, napis, galeria, film, ustawienia | `web/` (zwykły JavaScript, bez bibliotek) |
| Narzędzia | Łączenie dwóch pomiarów, przygotowanie kształtów | `tools/` (Python) |
| Testy | Sprawdzenie bez sprzętu | `tests/` |

Panel to jeden plik `Choinka.html`. Skrypt `pack.py` wkleja do niego cały kod z `web/`. Ten sam plik działa z dysku przez USB, a po spakowaniu do około 64 kB leży też w płytce i otwiera się przez Wi-Fi.

## 3. Droga od diody do obrazu

```mermaid
flowchart TD
  A["Skan: zapal diodę, zrób zdjęcie, znajdź punkt"] --> B["Punkty 2D z jednego ujęcia"]
  B --> C["Model owinięcia: uzupełnij boki i tył"]
  B --> D["Dwa ujęcia: wyznacz prawdziwe 3D"]
  C --> E["Mapa: x, y, z każdej diody"]
  D --> E
  E --> F["Płytka: kolor = efekt(x, y, z, czas)"]
  F --> G["Wzmocnienie zasłoniętych diod"]
  G --> H["Limit mocy całej klatki"]
  H --> I["Taśma"]
```

**Układ współrzędnych.** Wszystkie osie mają zakres od 0 do 1. `x` biegnie w prawo, `y` w dół, `z` w stronę widza. Pień stoi w punkcie x = 0,5 i z = 0,5. Płytka zapisuje każdą oś w jednym bajcie (0–255), czyli z dokładnością około 0,4% wymiaru choinki.

## 4. Mapowanie jednym ujęciem

Kod: `web/scan.js`.

**Dlaczego to trudne.** Dioda daje poświatę na gałęziach i odbicia w bombkach, oknie i podłodze. Kamera sama zmienia ekspozycję. Obraz dociera z opóźnieniem. W pokoju może świecić lampa lub telewizor.

| Krok | Co robi program | Po co |
|---|---|---|
| Zakłócenia | Porównuje 21 klatek przy zgaszonej taśmie | Omija miejsca, które migają same |
| Próba | Zapala do 12 grup z różnych części taśmy, a najlepszą gasi i zapala jeszcze dwa razy | Upewnia się, że widzi diodę, a nie zakłócenie |
| Ekspozycja | Sprawdza do 6 czasów, każdy dwa razy krótszy | Dioda ma być jasna, ale mała |
| Opóźnienie | Mierzy czas od polecenia do zmiany obrazu, 8 razy | Zdjęcie nie może pokazać poprzedniej diody |
| Grupy | Zapala po 16 diod | Grupy niewidoczne pomija i oszczędza czas |
| Pojedynczo | W widocznych grupach zapala każdą diodę osobno | Dokładny pomiar |

**Szukanie punktu (`spots`).** Program odejmuje obraz ciemny od jasnego. Potem dla każdego piksela liczy różnicę: średnia z małego kwadratu 3 × 3 minus średnia z dużego otoczenia. Ostry punkt daje dużą wartość. Szeroka poświata daje małą, bo jest jasna w obu kwadratach. Średnie liczy *obraz całkowy* (tablica sum), więc duży kwadrat kosztuje tyle samo co mały. Położenie to środek ciężkości tej różnicy w okolicy punktu. Liczą się tylko piksele powyżej 40% szczytu. Wynik bywa dokładniejszy niż jeden piksel. Dla każdej diody zostaje najwyżej czterech kandydatów.

**Wybór prawdziwej diody (`trace`).** Który z czterech kandydatów to dioda, a który odbicie? Pomaga fizyka: sąsiednie diody łączy taśma, więc nie mogą leżeć dalej od siebie, niż pozwala jej długość. Program szuka *najcięższego ciągu* punktów, który spełnia ten warunek. To programowanie dynamiczne: dla każdego punktu pamięta najlepszą drogę, która do niego prowadzi. Na końcu odrzuca krótkie i ciemne odcinki oraz takie, które nagle zmieniają wysokość.

## 5. Skąd wiadomo, co jest z tyłu

Kod: `web/geometry.js`, funkcja `model`.

Kamera z przodu widzi zwykle około jednej trzeciej diod. Resztę program oblicza:

1. **Kąt.** Na danej wysokości zna lewą i prawą krawędź choinki. Dioda na środku jest na wprost, a dioda na skraju około 75° w bok. Kąt wynika z funkcji arcus sinus.
2. **Kierunek i tempo.** Z kolejnych widocznych diod odczytuje, w którą stronę i jak szybko taśma okrąża pień.
3. **Luki.** Gdy taśma znika z prawej strony, a wraca z lewej, prowadzi ją za choinką. Liczbę pełnych obrotów dobiera do liczby diod w luce.
4. **Wysokość** w lukach zmienia równomiernie.

To jest przybliżenie. Do obrazów oglądanych z przodu wystarcza. Pomiary z czterech stron zastępują większość obliczeń prawdziwymi danymi. Gdy diodę widać tylko z jednego kierunku, program szacuje brakującą oś. Gdy nie widać jej wcale, szacuje całe położenie.

## 6. Dokładna mapa 3D z dwóch ujęć

Kod: `tools/dwa_widoki.py`.

Dwoje oczu daje głębię, bo każde patrzy z innego miejsca. Tu rolę oczu pełnią dwa położenia laptopa, najlepiej odległe o 30–60°. Miejsc nie trzeba mierzyć, program sam je wyznacza.

Metoda nazywa się **bundle adjustment** i pochodzi z fotogrametrii. Program szuka jednocześnie położenia obu kamer, ogniskowej i wszystkich diod. Zmienia je tak długo, aż razem najlepiej spełnią warunki:

- rzut każdej diody trafia w punkt zmierzony na zdjęciu;
- sąsiednie diody dzieli stały odstęp (domyślnie 16,7 mm, czyli 60 diod na metr);
- taśma nie ma ostrych załamań;
- diody leżą blisko powierzchni stożka;
- ogniskowa jest typowa dla kamery laptopa.

To zadanie najmniejszych kwadratów z około 1800 niewiadomymi. Pojedyncze złe punkty mają ograniczony wpływ. Program zaczyna z czterech różnych kątów, aby nie utknąć w złym rozwiązaniu, i odrzuca wynik, który nie pasuje do zdjęć.

Ostatni parametr obraca mapę. 0 oznacza widok z pierwszego miejsca, 1 z drugiego, a 0,5 ze środka. Wybierz miejsce, z którego domownicy patrzą najczęściej.

## 7. Efekty

Kod: `main/render.h` i `main/spatial.h`. Panel ma te same wzory w `web/spatial.js`, dlatego podgląd pokazuje te same barwy i ruch. Pomija jednak wzmocnienie diod i limit mocy. Test porównuje tysiące próbek z obu wersji.

Każdy efekt to funkcja: **położenie i czas → kolor**. Są cztery rodziny:

| Rodzina | Przykłady | Zasada |
|---|---|---|
| Fale i pasy | Fala, Tęcza, Pierścienie, Spirala, Radar, Echo | Kolor zależy od wysokości, kąta wokół pnia albo odległości od środka. Radar to obracający się kąt |
| Bryły | Kula, Sześcian, Torus | Program liczy odległość diody od konturu bryły. Blisko konturu dioda świeci |
| Obrazy | Serce, Gwiazda, Nuta, Ogień | Obrazek 32 × 32 oglądany z przodu. Kolor pochodzi z czterech najbliższych pól (interpolacja dwuliniowa) |
| Wzory liczone | Kręgi, Fale, Deszcz | Proste kształty liczone w każdej klatce |

Trzy efekty łączą inne: **Pokaz 3D** zmienia efekt co 12 s, **Bryły 3D** co 8 s, a **Galeria** pokazuje 15 obrazów po 10 s.

Obrazki rysuje `tools/motifs.py` z tych samych rysunków co galeria w panelu. Każdy ma własny rozmiar, wysokość i ruch: kołysanie albo obrót. Serce ma dodatkowo rytm: dwa uderzenia i przerwę, co 1,4 s.

**Napis** działa inaczej. Litera ma siatkę pól, na przykład 7 × 5. Program w panelu (`web/letters.js`) sprawdza wiele rozmiarów i położeń siatki. Wybiera takie, przy którym najwięcej pól ma blisko siebie diodę. Pole bez diody zostaje ciemne. Potem litery przesuwają się przez wybrane diody. Wersja wygładzona dzieli światło między sąsiednie pola, więc ruch jest płynny.

## 8. Jasność i prąd

Kod: `main/budget.h` i koniec funkcji `frame_pixel`.

**Krzywa jasności.** Oko nie widzi jasności liniowo. Połowa mocy diody wygląda na dużo więcej niż połowę jasności. Dlatego program podnosi każdy kanał do kwadratu. Bez tego tło zlewa się ze wzorem.

**Limit prądu.** 600 białych diod na pełnej mocy pobrałoby ponad 30 A. Tryb **Auto 1 A** dzieli budżet tak:

```
1000 mA − 200 mA na płytkę − 1 mA na każdą diodę = 200 mA na światło (600 diod)
```

Program sumuje jasność wszystkich diod w klatce. Gdy suma jest za duża, przyciemnia całą klatkę w tej samej proporcji. Obraz zachowuje kontrast. Resztę z dzielenia przenosi na kolejne diody, aby słabe światło nie znikło przez zaokrąglenie.

Liczbę diod zapisuje przycisk Auto 1 A. Mapa z większą liczbą diod sama obniża limit.

To obliczenie, nie pomiar. Bezpiecznik jest nadal potrzebny.

**Wzmocnienie diod.** Gałęzie zasłaniają część taśmy. Pole `gain` w pliku mapy daje takim diodom więcej światła, a limit działa dopiero po nim. Szacowany prąd średni zostaje więc w tym samym limicie, a światło inaczej się dzieli. Prawdziwy prąd i chwilowe szczyty mogą przekraczać 1 A. Wzmocnienie dotyczy tylko obrazów, od Serca do Deszczu.

**Sam przód.** Przełącznik gasi tył choinki. Cały budżet dostają diody do 120° od kierunku widza.

## 9. Film i galeria z komputera

Kod: `web/movie.js` i `web/gallery.js`.

Przeglądarka rysuje klatkę na płótnie 128 × 128. Dla każdej diody pobiera średni kolor z okolicy jej punktu i wysyła całą klatkę do płytki, najwyżej 18 razy na sekundę. Następna klatka czeka na potwierdzenie poprzedniej, więc wolna sieć zmniejsza płynność, ale nie tworzy zaległości. Gdy klatki przestają przychodzić na 0,8 s, płytka wraca do swojego efektu.

Obraz można rzucić na choinkę od przodu albo owinąć wokół pnia.

## 10. Łączność

**Jeden język poleceń.** USB i HTTPS używają tych samych krótkich poleceń tekstowych. Obsługuje je funkcja `command` w `main/tree.c`.

| Polecenie | Znaczenie |
|---|---|
| `LIGHT 1 255 17` | Włącz, jasność 255, efekt 17 (Serce) |
| `MAP7 …` | Zapisz mapę i napis |
| `GAIN …` | Zapisz wzmocnienie diod |
| `SCAN …`, `FIND …` | Zapal diody do pomiaru, na 5 s |
| `RGB …` | Jedna klatka filmu |
| `STATUS`, `POWER` | Odczytaj stan i budżet mocy |
| `NET …`, `MQTT …` | Zapisz ustawienia sieci. Adres brokera i hasło to jeden zapis |

Hasło i certyfikat panelu przyjmuje tylko USB (`PANEL …`). Panel przez Wi-Fi nie zmieni hasła.

**Home Assistant.** Płytka sama zgłasza lampę przez MQTT Discovery. Kod: `main/ha.c`. Gdy płytka zniknie z sieci, broker ogłasza stan „offline” (mechanizm *last will*).

**Zadania na płytce.** Główna pętla czyta USB, liczy klatkę i wysyła ją na taśmę. Osobne zadania obsługują sieć, panel i MQTT. Blokada (mutex) pilnuje, aby polecenie nie zmieniło mapy w połowie klatki.

## 11. Bezpieczeństwo

- **Szyfrowanie panelu.** Przeglądarka tworzy klucz i certyfikat osobno dla każdej płytki (`web/cert.js`). W repozytorium i plikach wydania nie ma wspólnego klucza. Certyfikat nie pochodzi z urzędu, dlatego przeglądarka ostrzega.
- **Logowanie.** Każde żądanie wymaga hasła. Zmiany wymagają też własnego nagłówka, którego obca strona nie wyśle po cichu.
- **Aktualizacja.** Pamięć ma dwa miejsca na program. Nowy trafia do wolnego. Jeśli w 120 s nie uruchomi panelu, płytka wraca do starego. Program sprawdza sumę kontrolną i nazwę projektu, ale **nie podpis autora**. Kto zna hasło panelu, może wgrać własny program.
- **Czego nie ma.** Pamięć płytki nie jest szyfrowana i zawiera hasło Wi-Fi. Panel nie ogranicza liczby prób hasła. Używaj go tylko w sieci domowej i nie wystawiaj do internetu.

## 12. Pamięć płytki

Układ ma 4 MB: dwa miejsca na program po około 2 MB i 16 kB na ustawienia (NVS). Ustawienia przetrwają aktualizację i zanik zasilania. Są tam mapa, wzmocnienie, sieć, broker, hasło i certyfikat. Stan lampy (włączona, jasność, efekt) nie jest zapisywany. Po starcie w trybie Auto 1 A świecą Pierścienie z małą jasnością.

## 13. Testy

| Test | Co sprawdza |
|---|---|
| `tests/scan.js` | Pełne mapowanie na sztucznych choinkach z odbiciami, lampami i opóźnieniem |
| `tests/geometry.js` | Taśma idzie za choinką, a nie przez przód |
| `tests/budget.c` | Limit mocy przy każdej liczbie diod |
| `tests/spatial.*`, `tests/aa.*` | Program płytki i podgląd liczą te same kolory |
| `tests/browser.py`, `gallery.py`, `mapa3d.py`, `capture.py` | Panel w prawdziwej przeglądarce |
| `tests/jezyki.py` | Każdy tekst panelu ma tłumaczenie ukraińskie i angielskie |
| `tests/lan.py` | Panel wysyła dobre polecenia do atrapy płytki |

`./check.sh` uruchamia wszystkie oprócz `tests/lan.py`. Ten wymaga wcześniejszego `./build.sh`.

## 14. Znane ograniczenia

- Kształt składa się tylko z tylu poziomych linii, ile zwojów widać z przodu. Sześć zwojów pokaże serce, ale nie drobne szczegóły. Gęstsze owinięcie pomaga najbardziej.
- Obrazy wyglądają najlepiej z miejsca, na które obrócono mapę. W symulacji 10° w bok zmienia mało, a 35° psuje już wyraźnie.
- Panel nie mierzy sam wzmocnienia diod. Trzeba je wpisać do pliku mapy.
- Napis nie ma polskich znaków. Ma litery łacińskie bez ogonków i ukraińską cyrylicę.
- Nazwy efektów w Home Assistant są po polsku.
- Program nie mierzy prądu.

## 15. Gdzie zacząć zmiany

| Chcę… | Plik |
|---|---|
| dodać efekt | `main/spatial.h` i to samo w `web/spatial.js`, nazwa w `main/ha.c` i w panelu |
| zmienić kształt obrazu | `web/gallery.js`, potem `python3 tools/motifs.py` |
| zmienić rozmiar lub ruch obrazu | tabela `moves` w `main/spatial.h` i `motifMoves` w `web/spatial.js` |
| zmienić limit prądu | stałe na początku `main/budget.h` |
| poprawić tłumaczenie lub dodać język | `web/lang.js` |
| dodać polecenie | funkcja `command` w `main/tree.c` |
