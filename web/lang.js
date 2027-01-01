// Tłumaczenia panelu. Jedna linia to: polski | ukraiński | angielski. {} zastępuje zmienny fragment.
// Kod panelu używa tekstów polskich. Ten plik podmienia je dopiero na ekranie.
const phrases = `
Połącz USB | Підключити USB | Connect USB
Widok z przodu | Вид спереду | Front view
Obrót | Обертання | Rotate
Taśma | Стрічка | Strip
Pokaż braki | Показати прогалини | Show gaps
Linie pomocnicze · tylko w podglądzie | Допоміжні лінії · лише в перегляді | Guide lines · preview only
Miętowy — dwie osie poziome. | М’ятний — дві горизонтальні осі. | Mint: two horizontal axes.
Żółty — jedna. | Жовтий — одна. | Yellow: one.
Czerwony — brak pomiaru. | Червоний — немає вимірювання. | Red: not measured.
Obróć model myszą. | Повертайте модель мишею. | Drag to rotate the model.
Do połączenia użyj Chrome lub Edge na komputerze. | Для підключення використовуйте Chrome або Edge на комп’ютері. | To connect, use Chrome or Edge on a computer.
1 Taśma i efekty | 1 Стрічка та ефекти | 1 Strip and effects
Liczba LED | Кількість LED | Number of LEDs
Zwoje | Витки | Turns
Limit szacunkowy 1 A. | Розрахунковий ліміт 1 A. | Estimated limit 1 A.
Wybierz tryb w sekcji 3. | Виберіть режим у розділі 3. | Choose a mode in section 3.
Napis | Напис | Text
Ruch napisu | Рух напису | Text motion
Skokowy | Стрибками | Stepped
Płynny | Плавний | Smooth
Płynny z korektą położenia | Плавний з корекцією положення | Smooth with position correction
Auto · szerokość i okno | Авто · ширина й вікно | Auto · width and window
Szerokość litery · | Ширина літери · | Letter width ·
Auto · tempo | Авто · темп | Auto · speed
Prędkość napisu · | Швидкість напису · | Text speed ·
{} kol./s | {} стовпц./с | {} col/s
Odstęp w kolumnach | Проміжок у стовпцях | Gap in columns
Kolor napisu | Колір напису | Text colour
Złoty | Золотий | Gold
Biały | Білий | White
Kolorowe litery | Кольорові літери | Coloured letters
Płynna tęcza | Плавна веселка | Flowing rainbow
Czerwień i zieleń | Червоний і зелений | Red and green
Jasność | Яскравість | Brightness
Światło tylko z przodu · jaśniej przy tym samym prądzie | Світло лише спереду · яскравіше за того самого струму | Light the front only · brighter at the same current
Zapisz mapę i napis w XIAO | Записати карту й напис у XIAO | Save map and text to XIAO
Włącz efekt | Увімкнути ефект | Start effect
Wyłącz | Вимкнути | Turn off
Zacznij od modelu spirali. | Почніть з моделі спіралі. | Start with the spiral model.
Po skanie zapisz mapę ponownie. | Після сканування запишіть карту ще раз. | After a scan, save the map again.
Film i animacja z komputera | Відео й анімація з комп’ютера | Video and animation from the computer
GALERIA | ГАЛЕРЕЯ | GALLERY
Kategoria | Категорія | Category
Wszystkie | Усі | All
★ Ulubione | ★ Обране | ★ Favourites
Styl | Стиль | Style
Każdy styl | Будь-який стиль | Any style
Miniatury | Мініатюри | Thumbnails
Animacja | Анімація | Animation
Poprzednia animacja | Попередня анімація | Previous animation
Następna animacja | Наступна анімація | Next animation
Odtwórz | Відтворити | Play
Ulubione | Обране | Favourites
Dodaj lub usuń z ulubionych | Додати в обране або вилучити | Add to or remove from favourites
Pokaz co 8 s | Показ кожні 8 с | Slideshow every 8 s
Tempo | Темп | Speed
Przeglądarka blokuje zapis. | Браузер блокує збереження. | The browser blocks storage.
Ulubione zostaną tylko do zamknięcia strony. | Обране збережеться лише до закриття сторінки. | Favourites last only until you close the page.
Wyślij przez USB | Надіслати через USB | Send over USB
Wyślij przez Wi-Fi | Надіслати через Wi-Fi | Send over Wi-Fi
Zakończ film | Завершити відео | Stop video
Obraz na LED | Зображення на LED | Image on the LEDs
Miękkie światło | М’яке світло | Soft light
Wyraźny kształt | Чітка форма | Clear shape
Ciemny film | Темне відео | Dark video
Liniowo | Лінійно | Linear
Własne | Власні | Custom
Gamma | Гамма | Gamma
Kompresja | Компресія | Compression
Próg czerni | Поріг чорного | Black level
Rozmiar | Розмір | Size
Pion | Вертикаль | Vertical
Przywróć ustawienia | Скинути налаштування | Reset settings
Własny film lub przykłady | Власне відео або приклади | Your own video or examples
Przykład | Приклад | Example
Podgląd filmu | Перегляд відео | Preview video
Rzut | Проєкція | Projection
Z przodu | Спереду | From the front
Wokół pnia 360° | Навколо стовбура 360° | Around the trunk 360°
Tylko diody ze skanu przodu | Лише діоди зі сканування спереду | Only LEDs found in the front scan
Kadr | Кадр | Framing
Wypełnij | Заповнити | Fill
Cały obraz | Усе зображення | Whole image
Rozciągnij | Розтягнути | Stretch
Włącz XIAO i pozostaw kartę aktywną. | Увімкніть XIAO і залиште вкладку активною. | Turn on the XIAO and keep this tab active.
Film działa bez dźwięku. | Відео працює без звуку. | Video plays without sound.
Po zakończeniu wraca poprzedni efekt. | Після завершення повернеться попередній ефект. | The previous effect returns when it ends.
2 Pomiar kamerą | 2 Вимірювання камерою | 2 Camera mapping
Ustaw nieruchomo laptop lub telefon na wysokości środka choinki. | Нерухомо поставте ноутбук або телефон на висоті середини ялинки. | Place a laptop or phone so it cannot move, level with the middle of the tree.
Zmieść całą taśmę w kadrze. | Уся стрічка має бути в кадрі. | Fit the whole strip in the frame.
Zgaś światło. | Вимкніть світло. | Turn off the lights.
Kliknij Mapuj i odejdź od choinki. | Натисніть «Сканувати» й відійдіть від ялинки. | Click Map and step away from the tree.
Pomiar 600 diod trwa kilka minut. | Вимірювання 600 діодів триває кілька хвилин. | Mapping 600 LEDs takes a few minutes.
Nie zasłaniaj kadru. | Не затуляйте кадр. | Do not block the view.
Włącz kamerę | Увімкнути камеру | Turn on camera
Wyłącz kamerę | Вимкнути камеру | Turn off camera
Przód | Спереду | Front
Prawa strona | Правий бік | Right side
Tył | Ззаду | Back
Lewa strona | Лівий бік | Left side
Przód {} | Спереду {} | Front {}
Prawa strona {} | Правий бік {} | Right side {}
Tył {} | Ззаду {} | Back {}
Lewa strona {} | Лівий бік {} | Left side {}
Mapuj | Сканувати | Map
Zdjęcie i film z kamery | Фото й відео з камери | Photo and video from the camera
Włącz kamerę i wybierz stronę. | Увімкніть камеру й виберіть бік. | Turn on the camera and choose a side.
Ustaw efekt na XIAO. | Встановіть ефект на XIAO. | Set an effect on the XIAO.
Sprawdź, czy kadr nie zawiera prywatnych informacji. | Перевірте, чи немає в кадрі приватної інформації. | Check that nothing private is in the frame.
Zdjęcie do ZIP | Фото в ZIP | Photo to ZIP
Długość filmu | Тривалість відео | Video length
8 s | 8 с | 8 s
24 s · trzy bryły | 24 с · три фігури | 24 s · three solids
Nagraj film do ZIP | Записати відео в ZIP | Record video to ZIP
Pobierz ostatni ZIP | Завантажити останній ZIP | Download the last ZIP
ZIP zawiera obraz z kamery, podgląd, mapę i ustawienia panelu, w tym napis. | ZIP містить зображення з камери, перегляд, карту й налаштування панелі, зокрема напис. | The ZIP holds the camera image, the preview, the map and the panel settings, including your text.
Bez dźwięku. | Без звуку. | No sound.
Plik zostaje na tym komputerze. | Файл залишається на цьому комп’ютері. | The file stays on this computer.
Jedno ujęcie z przodu wystarcza. | Одного знімання спереду достатньо. | One scan from the front is enough.
Boki i tył są wtedy obliczone z owinięcia taśmy. | Боки й задню частину тоді обчислено за намотуванням стрічки. | The sides and back are then calculated from how the strip is wound.
Aby je zmierzyć, okrąż choinkę w prawo co 90° i kliknij Mapuj w każdym miejscu. | Щоб їх виміряти, обходьте ялинку праворуч через кожні 90° і в кожному місці натискайте «Сканувати». | To measure them, go around the tree to the right in 90° steps and click Map at each stop.
Panel sam wybiera następną stronę. | Панель сама вибирає наступний бік. | The panel selects the next side for you.
Korekta LED nr | Корекція LED № | Correct LED no.
Wskaż LED | Показати LED | Show LED
Kliknij pozycję diody na obrazie kamery. | Клацніть місце діода на зображенні з камери. | Click the LED’s position in the camera image.
Numer wzrośnie o 1. | Номер збільшиться на 1. | The number goes up by 1.
Usuń ujęcie | Видалити знімання | Delete scan
Zapisz JSON | Зберегти JSON | Save JSON
Wczytaj pomiary | Завантажити вимірювання | Load measurements
3 Wi-Fi, zasilanie i aktualizacja | 3 Wi-Fi, живлення й оновлення | 3 Wi-Fi, power and update
Puste pola zachowują poprzednie dane. | Порожні поля зберігають попередні дані. | Empty fields keep the saved values.
Wyjątek: gdy wpisujesz adres brokera, podaj też użytkownika, hasło i identyfikator. | Виняток: коли вводите адресу брокера, вкажіть також користувача, пароль та ідентифікатор. | Exception: when you enter a broker address, also enter the user, password and identifier.
Pierwszą konfigurację wykonaj przez USB. | Перше налаштування виконайте через USB. | Do the first setup over USB.
Błędne dane Wi-Fi poprawisz również przez USB. | Помилкові дані Wi-Fi теж можна виправити через USB. | Wrong Wi-Fi details can also be fixed over USB.
Sieć Wi-Fi 2,4 GHz | Мережа Wi-Fi 2,4 ГГц | Wi-Fi network, 2.4 GHz
Hasło Wi-Fi | Пароль Wi-Fi | Wi-Fi password
Nowe hasło panelu, tylko przez USB | Новий пароль панелі, лише через USB | New panel password, USB only
Home Assistant przez MQTT, opcjonalnie | Home Assistant через MQTT, необов’язково | Home Assistant over MQTT, optional
Adres brokera | Адреса брокера | Broker address
Użytkownik | Користувач | User
Hasło MQTT | Пароль MQTT | MQTT password
Identyfikator, puste = automatyczny | Ідентифікатор, порожньо = автоматичний | Identifier, empty = automatic
Certyfikat CA dla mqtts:// | Сертифікат CA для mqtts:// | CA certificate for mqtts://
Adres mqtt:// nie szyfruje hasła. | Адреса mqtt:// не шифрує пароль. | An mqtt:// address does not encrypt the password.
Używaj go tylko w swojej sieci. | Використовуйте її лише у своїй мережі. | Use it only on your own network.
Zapisz i uruchom ponownie | Зберегти й перезапустити | Save and restart
Sprawdź połączenie | Перевірити з’єднання | Check connection
Użyj osobnego zasilacza 5 V z ograniczeniem prądowym. | Використовуйте окремий блок живлення 5 В з обмеженням струму. | Use a separate 5 V power supply with current limiting.
Nie zasilaj taśmy z płytki ani z USB. | Не живіть стрічку від плати чи USB. | Do not power the strip from the board or from USB.
Auto szacuje prąd średni. | Авто оцінює середній струм. | Auto estimates the average current.
Rezerwuje 200 mA dla XIAO i 1 mA na każdą diodę, także świecącą. | Резервує 200 мА для XIAO і 1 мА на кожен діод, зокрема ввімкнений. | It reserves 200 mA for the XIAO and 1 mA for every LED, lit or dark.
Liczbę diod bierze z pola LED albo z zapisanej mapy, zależnie od tego, która jest większa. | Кількість діодів бере з поля LED або зі збереженої карти, залежно від того, яка більша. | It takes the number of LEDs from the LED field or from the saved map, whichever is larger.
Reszta zostaje na światło. | Решта залишається на світло. | The rest is for light.
Po restarcie Auto włącza Pierścienie. | Після перезапуску Авто вмикає «Кільця». | After a restart, Auto starts Rings.
Szczyty mogą przekraczać 1 A. | Піки можуть перевищувати 1 А. | Peaks can exceed 1 A.
Tryb z pomiarem. | Режим з вимірюванням. | Measured mode.
Zmierz łączny pobór wszystkich podłączonych taśm, gdy są wygaszone, i dodaj zapas. | Виміряйте загальне споживання всіх підключених стрічок, коли вони погашені, і додайте запас. | Measure the total current of all connected strips while they are dark, and add a margin.
Wartość 0 blokuje świecenie. | Значення 0 блокує світіння. | The value 0 blocks all light.
Płytka ma rezerwę 420 mA. | Плата має резерв 420 мА. | The board has a 420 mA reserve.
Wszystkie taśmy w spoczynku (mA) | Усі стрічки в спокої (мА) | All strips, dark (mA)
Zapisz pomiar | Зберегти вимірювання | Save measurement
Wgraj firmware | Завантажити прошивку | Upload firmware
Uruchom ponownie | Перезапустити | Restart
XIAO odrzuciło dane ({}). | XIAO відхилило дані ({}). | The XIAO rejected the data ({}).
cel średni 1 A | ціль: у середньому 1 А | target average 1 A
do {} mA na światło | до {} мА на світло | up to {} mA for light
Budżet na świecenie {} mA z 1 A. | На світло {} мА з 1 А. | Light budget: {} mA of 1 A.
Limit szacunkowy. | Ліміт розрахунковий. | The limit is an estimate.
Świecenie zablokowane. | Світіння заблоковано. | Light is blocked.
Sprawdź pomiar w sekcji 3. | Перевірте вимірювання в розділі 3. | Check the measurement in section 3.
Brak aktywnej konfiguracji sieci. | Немає активного налаштування мережі. | No active network settings.
Brak połączenia Wi-Fi. | Немає з’єднання Wi-Fi. | No Wi-Fi connection.
Wi-Fi działa. | Wi-Fi працює. | Wi-Fi works.
Trwa synchronizacja NTP. | Триває синхронізація NTP. | Synchronising time over NTP.
Czas ustawiony. | Час встановлено. | Time is set.
Brak połączenia MQTT. | Немає з’єднання MQTT. | No MQTT connection.
MQTT połączony. | MQTT підключено. | MQTT connected.
Mapa w XIAO: {} LED. | Карта в XIAO: {} LED. | Map in the XIAO: {} LEDs.
XIAO odrzuciło mapę. | XIAO відхилило карту. | The XIAO rejected the map.
Sprawdź wersję firmware i wolne miejsce NVS. | Перевірте версію прошивки й вільне місце NVS. | Check the firmware version and free NVS space.
XIAO odrzuciło dane. | XIAO відхилило дані. | The XIAO rejected the data.
Sprawdź długości pól. | Перевірте довжину полів. | Check the field lengths.
Rozłączono USB. | USB від’єднано. | USB disconnected.
Najpierw połącz XIAO przez USB. | Спочатку підключіть XIAO через USB. | Connect the XIAO over USB first.
Trwa poprzednie polecenie. | Ще виконується попередня команда. | The previous command is still running.
Brak odpowiedzi XIAO. | XIAO не відповідає. | No answer from the XIAO.
Sprawdź port i firmware. | Перевірте порт і прошивку. | Check the port and the firmware.
Użyj Chrome lub Edge na komputerze. | Використовуйте Chrome або Edge на комп’ютері. | Use Chrome or Edge on a computer.
XIAO odpowiada. | XIAO відповідає. | The XIAO answers.
{} punktów. | {} точок. | {} points.
Okno {} × 5. | Вікно {} × 5. | Window {} × 5.
Litera przejdzie fragmentami. | Літера проходитиме частинами. | Letters will pass in parts.
Zagęść zwoje z przodu. | Намотайте щільніше спереду. | Wind the strip closer together at the front.
Ujęcie z przodu. | Є знімання спереду. | Front scan used.
Przybliżenie bez skanu z przodu. | Наближення без сканування спереду. | Approximation without a front scan.
Alfabet bez polskich znaków. | Латинка без діакритики й українська кирилиця. | Latin letters without accents, and Ukrainian Cyrillic.
SYMULACJA / {} | СИМУЛЯЦІЯ / {} | SIMULATION / {}
POMIAR + UZUPEŁNIENIA / {} | ВИМІРЮВАННЯ + ДОПОВНЕННЯ / {} | MEASURED + FILLED IN / {}
Dwie osie: {} Jedna: {} Bez pomiaru: {} | Дві осі: {}   Одна: {}   Без вимірювання: {} | Two axes: {}   One: {}   Not measured: {}
Zmiana liczby diod usunie pomiary. | Зміна кількості діодів видалить вимірювання. | Changing the number of LEDs deletes the measurements.
Kontynuować? | Продовжити? | Continue?
Mapa i napis zapisane. | Карту й напис записано. | Map and text saved.
Efekt działa na XIAO. | Ефект працює на XIAO. | The effect runs on the XIAO.
Efekt włączony na zapisanej mapie. | Ефект увімкнено на записаній карті. | Effect started on the saved map.
Taśma wyłączona. | Стрічку вимкнено. | Strip turned off.
Podaj nazwę i hasło Wi-Fi. | Вкажіть назву й пароль Wi-Fi. | Enter the Wi-Fi name and password.
Hasło Wi-Fi ma co najmniej 8 znaków. | Пароль Wi-Fi має щонайменше 8 символів. | A Wi-Fi password has at least 8 characters.
Wpisz dane, które chcesz zmienić. | Введіть дані, які хочете змінити. | Enter the values you want to change.
Hasło panelu zmienisz tylko przez USB. | Пароль панелі можна змінити лише через USB. | You can change the panel password only over USB.
Hasło panelu ma mieć co najmniej 8 znaków. | Пароль панелі має містити щонайменше 8 символів. | The panel password needs at least 8 characters.
Hasło panelu jest za długie. | Пароль панелі задовгий. | The panel password is too long.
Podaj ponownie hasło MQTT dla tego brokera. | Введіть ще раз пароль MQTT для цього брокера. | Enter the MQTT password for this broker again.
Adres brokera ma postać mqtt://192.168.1.10:1883 lub mqtts://nazwa:8883. | Адреса брокера має вигляд mqtt://192.168.1.10:1883 або mqtts://name:8883. | A broker address looks like mqtt://192.168.1.10:1883 or mqtts://name:8883.
Połączenie mqtts:// wymaga pliku certyfikatu CA brokera. | З’єднання mqtts:// потребує файлу сертифіката CA брокера. | An mqtts:// connection needs the broker’s CA certificate file.
Identyfikator może zawierać małe litery, cyfry i znak _. | Ідентифікатор може містити малі латинські літери, цифри й знак _. | The identifier can contain lowercase letters, digits and _.
Tworzę certyfikat panelu. | Створюю сертифікат панелі. | Creating the panel certificate.
Zapisane. | Збережено. | Saved.
XIAO uruchamia się ponownie. | XIAO перезапускається. | The XIAO is restarting.
Po około 20 s kliknij „Sprawdź połączenie”, aby poznać adres panelu. | Приблизно через 20 с натисніть «Перевірити з’єднання», щоб дізнатися адресу панелі. | After about 20 s, click “Check connection” to get the panel address.
Przeglądarka blokuje kamerę. | Браузер блокує камеру. | The browser blocks the camera.
Otwórz panel przez https:// albo z pliku na komputerze. | Відкрийте панель через https:// або з файлу на комп’ютері. | Open the panel over https:// or from a file on the computer.
Ustaw całą choinkę w kadrze i kliknij Mapuj jeszcze raz. | Розмістіть усю ялинку в кадрі й натисніть «Сканувати» ще раз. | Fit the whole tree in the frame and click Map again.
Za mało diod: {}. | Замало діодів: {}. | Too few LEDs: {}.
Zgaś światło, sprawdź kadr i powtórz. | Вимкніть світло, перевірте кадр і повторіть. | Turn off the lights, check the frame and try again.
{}: znaleziono {} z {} diod. | {}: знайдено {} з {} діодів. | {}: found {} of {} LEDs.
Kliknij „Zapisz mapę i napis w XIAO”. | Натисніть «Записати карту й напис у XIAO». | Click “Save map and text to XIAO”.
Dla dokładnych boków przestaw kamerę ({}) i kliknij Mapuj. | Для точних боків переставте камеру ({}) і натисніть «Сканувати». | For exact sides, move the camera ({}) and click Map.
Sprawdź numer diody. | Перевірте номер діода. | Check the LED number.
Wybrana dioda świeci przez 5 s. | Вибраний діод світиться 5 с. | The selected LED stays on for 5 s.
Poprawiono LED nr {} | Виправлено LED № {} | Corrected LED no. {}
Wczytano pomiary. | Вимірювання завантажено. | Measurements loaded.
Pominięto błędne pole gain: wymaga {} liczb całkowitych od 16 do 255. | Помилкове поле gain пропущено: потрібно {} цілих чисел від 16 до 255. | Ignored an invalid gain field: it needs {} integers from 16 to 255.
Nieprawidłowy plik pomiarów. | Неправильний файл вимірювань. | Invalid measurement file.
zmiana co {} s. | зміна кожні {} с. | changes every {} s.
Tył zgaszony. | Задню частину погашено. | The back is off.
Przód świeci jaśniej. | Передня частина світить яскравіше. | The front is brighter.
Świeci cała choinka. | Світиться вся ялинка. | The whole tree is lit.
Cała taśma: {} diod. | Уся стрічка: {} діодів. | Whole strip: {} LEDs.
Czy jest zasilana bezpośrednio z zasilacza 5 V, z pominięciem płytki? | Чи живиться вона безпосередньо від блока живлення 5 В, не через плату? | Is it powered directly from the 5 V supply, not through the board?
Aktywne ograniczenie średniego prądu. | Обмеження середнього струму активне. | Average current limiting is active.
Wpisz pomiar w mA. | Введіть вимірювання в мА. | Enter the measurement in mA.
Czy to zmierzony łączny pobór wszystkich taśm z zapasem, przy zasilaniu osobnym zasilaczem? | Це виміряне загальне споживання всіх стрічок із запасом, за живлення від окремого блока? | Is this the measured total current of all strips with a margin, on a separate power supply?
Jeśli podłączasz dłuższą taśmę, kliknij ponownie Auto 1 A, zanim ją włączysz. | Якщо підключаєте довшу стрічку, ще раз натисніть Auto 1 A, перш ніж її ввімкнути. | If you connect a longer strip, click Auto 1 A again before you turn it on.
Zapisano pomiar. | Вимірювання збережено. | Measurement saved.
stan | стан | status
Trwa zapis. | Триває запис. | Writing.
Pozostaw zasilanie. | Не вимикайте живлення. | Keep the power on.
Czekam na ponowne połączenie z XIAO. | Чекаю на повторне з’єднання з XIAO. | Waiting for the XIAO to reconnect.
Potwierdzono uruchomienie {}. | Запуск підтверджено: {}. | Start confirmed: {}.
Odśwież panel. | Оновіть сторінку панелі. | Reload the panel.
Brak potwierdzenia. | Немає підтвердження. | Not confirmed.
Sprawdź adres IP i wersję przed kolejną próbą. | Перевірте IP-адресу й версію перед наступною спробою. | Check the IP address and the version before you try again.
Wybierz Aktualizacja-C6.bin. | Виберіть Aktualizacja-C6.bin. | Choose Aktualizacja-C6.bin.
Wymagany obraz aplikacji choinka ESP32-C6. | Потрібен образ програми choinka для ESP32-C6. | This must be a choinka application image for the ESP32-C6.
Zaktualizować firmware XIAO i uruchomić ponownie? | Оновити прошивку XIAO й перезапустити? | Update the XIAO firmware and restart?
Brak obrazu. | Немає зображення. | No image.
Włącz kamerę i poczekaj na obraz. | Увімкніть камеру й зачекайте на зображення. | Turn on the camera and wait for the image.
Ta przeglądarka nie obsługuje nagrywania. | Цей браузер не підтримує запис. | This browser cannot record.
Użyj zdjęcia. | Скористайтеся фото. | Use a photo instead.
Brak obsługi WebM lub MP4. | Немає підтримки WebM або MP4. | No WebM or MP4 support.
Nie udało się nagrać filmu. | Не вдалося записати відео. | The video could not be recorded.
Trwa nagrywanie. | Триває запис відео. | Recording.
Pozostało {} s. | Залишилося {} с. | {} s left.
Nagranie jest puste. | Запис порожній. | The recording is empty.
Pakuję materiały… | Пакую матеріали… | Packing files…
Gotowe. | Готово. | Done.
Plik ZIP jest w pobranych. | Файл ZIP — у завантаженнях. | The ZIP file is in your downloads.
{} anim. | {} анім. | {} anim.
Brak animacji w tym filtrze. | За цим фільтром анімацій немає. | No animations match this filter.
Zmień kategorię lub styl. | Змініть категорію або стиль. | Change the category or style.
Zmień filtr lub dodaj ulubione. | Змініть фільтр або додайте обране. | Change the filter or add favourites.
Najpierw wykonaj skan z przodu lub wybierz inny rzut. | Спочатку виконайте сканування спереду або виберіть іншу проєкцію. | Scan from the front first, or choose another projection.
Ruchome pasy | Рухомі смуги | Moving stripes
Drobne litery | Дрібні літери | Small letters
Film | Відео | Video
{} kl./s | {} кадр./с | {} fps
Podgląd | Перегляд | Preview
Sprawdź firmware XIAO. | Перевірте прошивку XIAO. | Check the XIAO firmware.
Odtwarzanie na LED zakończone. | Відтворення на LED завершено. | Playback on the LEDs ended.
Wybierz plik MP4 lub WebM obsługiwany przez przeglądarkę. | Виберіть файл MP4 або WebM, який підтримує браузер. | Choose an MP4 or WebM file that the browser supports.
Nie udało się odczytać filmu. | Не вдалося прочитати відео. | The video could not be read.
Sprawdź kodek lub wybierz WebM. | Перевірте кодек або виберіть WebM. | Check the codec or choose WebM.
Podgląd. | Перегляд. | Preview.
Kliknij Wyślij przez Wi-Fi. | Натисніть «Надіслати через Wi-Fi». | Click Send over Wi-Fi.
Film w podglądzie. | Відео в перегляді. | The video is in the preview.
Wysyłanie na taśmę wymaga połączenia USB. | Для надсилання на стрічку потрібне з’єднання USB. | Sending to the strip needs a USB connection.
Połącz XIAO przez USB. | Підключіть XIAO через USB. | Connect the XIAO over USB.
Wybierz film albo przykład. | Виберіть відео або приклад. | Choose a video or an example.
Brak pomiaru z przodu. | Немає вимірювання спереду. | There is no front scan.
Transmisja do XIAO. | Триває передавання на XIAO. | Sending to the XIAO.
Jeśli lampa jest wyłączona w HA, włącz ją. | Якщо лампу вимкнено в HA, увімкніть її. | If the light is off in HA, turn it on.
Kamera nie widzi diod. | Камера не бачить діодів. | The camera cannot see the LEDs.
Sprawdź kadr, zasilanie taśmy i zgaś światło. | Перевірте кадр, живлення стрічки й вимкніть світло. | Check the frame and the strip power, and turn off the lights.
Kalibracja: ekspozycja | Калібрування: експозиція | Calibration: exposure
Kalibracja: szukam diod w obrazie | Калібрування: шукаю діоди на зображенні | Calibration: looking for LEDs in the image
Ustawienia dotyczą podglądu w panelu. | Налаштування стосуються перегляду в панелі. | These settings describe the preview in the panel.
Stan XIAO może być inny. | Стан XIAO може бути іншим. | The XIAO may be in a different state.
To działające demo. | Це робоче демо. | This is a working demo.
Wybierz efekt, wpisz napis i obróć choinkę. | Виберіть ефект, введіть напис і поверніть ялинку. | Choose an effect, type a text and rotate the tree.
Sterowanie prawdziwą taśmą wymaga XIAO. | Для керування справжньою стрічкою потрібен XIAO. | Controlling a real strip needs a XIAO.
Kalibracja: opóźnienie obrazu | Калібрування: затримка зображення | Calibration: image delay
Mapowanie {}% | Сканування {}% | Mapping {}%
znaleziono {} | знайдено {} | {} found
zostało około {} s | залишилося приблизно {} с | about {} s left
Sprawdzam ciągłość taśmy | Перевіряю неперервність стрічки | Checking that the strip is continuous
Kamera nie dostarcza obrazu. | Камера не передає зображення. | The camera gives no image.
Kamera przestała dostarczać obraz. | Камера перестала передавати зображення. | The camera stopped giving an image.
WESOŁYCH | ЩАСЛИВИХ | MERRY
ŚWIĄT | СВЯТ | XMAS
WESOŁYCH ŚWIĄT | ЩАСЛИВИХ СВЯТ | MERRY CHRISTMAS
Fala | Хвиля | Wave
Tęcza | Веселка | Rainbow
Śnieg | Сніг | Snow
Stały | Сталий | Solid
Pierścienie | Кільця | Rings
Spirala | Спіраль | Spiral
Radar | Радар | Radar
Echo | Відлуння | Echo
Kurtyna | Завіса | Curtain
Pokaz 3D | Показ 3D | 3D show
Skos | Скіс | Slant
Głębia | Глибина | Depth
Kula | Куля | Sphere
Sześcian | Куб | Cube
Torus | Тор | Torus
Bryły 3D | Фігури 3D | 3D solids
Serce | Серце | Heart
Błyskawica | Блискавка | Lightning
Nuta | Нота | Music note
Gwiazda | Зірка | Star
Choinka | Ялинка | Tree
Śnieżynka | Сніжинка | Snowflake
Ogień | Вогонь | Fire
Wiatrak | Вітрячок | Pinwheel
Kometa | Комета | Comet
Promienie | Промені | Rays
Pasy | Смуги | Stripes
Łuk tęczy | Дуга веселки | Rainbow arc
Kręgi | Кола | Circles
Fale | Хвилі | Waves
Deszcz | Дощ | Rain
Galeria | Галерея | Gallery
Symbole | Символи | Symbols
Święta | Свята | Christmas
Natura | Природа | Nature
Geometria | Геометрія | Geometry
Fale i rytm | Хвилі й ритм | Waves and rhythm
Puls | Пульс | Pulse
Zorza | Сяйво | Aurora
Uśmiech | Усмішка | Smile
Korona | Корона | Crown
Dwa serca | Два серця | Two hearts
Iskra | Іскра | Spark
Diament | Діамант | Diamond
Rakieta | Ракета | Rocket
Dzwonek | Дзвіночок | Bell
Prezent | Подарунок | Gift
Bombka | Ялинкова кулька | Bauble
Wieniec | Вінок | Wreath
Świeca | Свічка | Candle
Bałwan | Сніговик | Snowman
Laska cukrowa | Цукрова паличка | Candy cane
Gwiazda polarna | Полярна зірка | North Star
Słońce | Сонце | Sun
Księżyc | Місяць | Moon
Kwiat | Квітка | Flower
Motyl | Метелик | Butterfly
Liść | Листок | Leaf
Rybka | Рибка | Fish
Kropla | Крапля | Drop
Saturn | Сатурн | Saturn
Wir | Вир | Vortex
Trójkąt | Трикутник | Triangle
Kwadraty | Квадрати | Squares
Ósemka | Вісімка | Figure eight
Mozaika | Мозаїка | Mosaic
Trzy obręcze | Три обручі | Three hoops
Zębatka | Шестерня | Gear
Klepsydra | Пісочний годинник | Hourglass
Korektor | Еквалайзер | Equaliser
Zygzaki | Зигзаги | Zigzags
Szachownica | Шахівниця | Chessboard
Bańki | Бульбашки | Bubbles
Wstęgi | Стрічки | Ribbons
Złote i turkusowe pierścienie wędrują od podstawy do czubka. | Золоті й бірюзові кільця рухаються від основи до верхівки. | Gold and turquoise rings travel from the base to the top.
Dwie kolorowe wstęgi obracają się wokół pnia. | Дві кольорові стрічки обертаються навколо стовбура. | Two coloured ribbons turn around the trunk.
Zielony promień z poświatą obiega pionową oś choinki. | Зелений промінь із сяйвом оббігає вертикальну вісь ялинки. | A glowing green beam sweeps around the tree’s vertical axis.
Fale światła rozchodzą się ze środka choinki we wszystkich kierunkach. | Хвилі світла розходяться з центра ялинки в усіх напрямках. | Waves of light spread from the centre in all directions.
Jasna pionowa linia przesuwa granicę czerwieni i błękitu. | Яскрава вертикальна лінія пересуває межу червоного й блакитного. | A bright vertical line moves the border between red and blue.
Ukośne pasy zmieniają kierunek wokół pnia. | Скісні смуги змінюють напрямок навколо стовбура. | Slanted stripes change direction around the trunk.
Błękitna fala biegnie od tyłu choinki w stronę widza. | Блакитна хвиля біжить із глибини ялинки до глядача. | A blue wave runs from the back of the tree towards you.
Po obwodzie kuli przesuwa się złoty refleks. | По краю кулі рухається золотий відблиск. | A golden highlight moves around the edge of the sphere.
Sześcian obraca się. | Куб обертається. | The cube turns.
Błękitne linie pokazują bliższe krawędzie. | Блакитні лінії показують ближчі ребра. | Blue lines show the nearer edges.
Torus kołysze się. | Тор погойдується. | The torus rocks.
Dwa kolory rozdzielają jego kontury. | Два кольори розділяють його контури. | Two colours separate its outlines.
Czerwone serce bije: dwa uderzenia i przerwa. | Червоне серце б’ється: два удари й пауза. | A red heart beats: two beats and a pause.
Działa bez komputera. | Працює без комп’ютера. | Works without a computer.
Turkusowa błyskawica błyska dwa razy i przygasa. | Бірюзова блискавка спалахує двічі й пригасає. | A turquoise lightning bolt flashes twice and fades.
Niebieska nuta pulsuje i kołysze się. | Синя нота пульсує й погойдується. | A blue note pulses and sways.
Złota gwiazda kołysze się i migocze. | Золота зірка погойдується й мерехтить. | A golden star sways and twinkles.
Zielona choinka ze złotą gwiazdą pulsuje. | Зелена ялинка із золотою зіркою пульсує. | A green tree with a golden star pulses.
Błękitna śnieżynka obraca się. | Блакитна сніжинка обертається. | A light blue snowflake turns.
Płomień migocze: żółty na dole, czerwony na czubku. | Полум’я мерехтить: жовте внизу, червоне вгорі. | A flame flickers: yellow at the bottom, red at the tip.
Kolorowy wiatrak obraca się. | Кольоровий вітрячок обертається. | A coloured pinwheel turns.
Kometa krąży wokół środka. | Комета кружляє навколо центра. | A comet circles the centre.
Kolorowe promienie obracają się. | Кольорові промені обертаються. | Coloured rays turn.
Szerokie pasy obracają się przez całą choinkę. | Широкі смуги обертаються по всій ялинці. | Wide stripes turn across the whole tree.
Łuki tęczy pulsują. | Дуги веселки пульсують. | Rainbow arcs pulse.
Kręgi rosną od środka. | Кола ростуть від центра. | Circles grow from the centre.
Kolorowe fale płyną w bok. | Кольорові хвилі пливуть убік. | Coloured waves flow sideways.
Kolorowe krople spadają. | Кольорові краплі падають. | Coloured drops fall.
`;
const LANGS = ["pl", "uk", "en"];
const exactText = new Map(),
  patterns = [];
for (const line of phrases.trim().split("\n")) {
  const row = line.split(" | ");
  if (row[0].includes("{}"))
    patterns.push([
      RegExp(
        "^" +
          row[0]
            .split("{}")
            .map((s) => s.replace(/[.*+?^$()|[\]\\]/g, "\\$&"))
            .join("(.+?)") +
          "$",
      ),
      row,
    ]);
  else exactText.set(row[0], row);
}
let language = "pl";
// Kolejność: cały tekst, wzór z {}, osobne zdania, części rozdzielone kropką środkową.
function translate(text, to = language) {
  const k = LANGS.indexOf(to),
    [, before, body, after] = /^(\s*)([^]*?)(\s*)$/.exec(text);
  if (k < 1 || !body) return text;
  const key = body.replace(/\s+/g, " ");
  const go = (s) => {
    if (exactText.has(s)) return exactText.get(s)[k];
    const sentences = s.split(/(?<=[.!?]) (?=[\p{Lu}\d„])/u);
    if (sentences.length > 1) return sentences.map(go).join(" ");
    for (const [re, row] of patterns) {
      const m = re.exec(s);
      if (m) {
        let i = 1;
        return row[k].replace(/\{\}/g, () => go(m[i++]));
      }
    }
    const parts = s.split(" · ");
    return parts.length > 1 ? parts.map(go).join(" · ") : s;
  };
  return before + go(key) + after;
}
// Polski tekst każdego miejsca na ekranie i to, co ostatnio tam wpisano.
const sourceText = new WeakMap();
const ATTRS = ["title", "aria-label", "placeholder"];
const nodeSource = (node) => {
  const s = sourceText.get(node);
  return s && s.shown === node.data ? s.pl : node.data;
};
const plain = (el) => [...el.childNodes].map((c) => (c.nodeType === 3 ? nodeSource(c) : plain(c))).join("");
function localizeNode(node) {
  if (node.nodeType === 3) {
    if (/^(SCRIPT|STYLE)$/.test(node.parentNode?.nodeName)) return;
    const pl = nodeSource(node),
      shown = translate(pl);
    sourceText.set(node, { pl, shown });
    if (node.data !== shown) node.data = shown;
  } else if (node.nodeType === 1) {
    for (const name of ATTRS) if (node.hasAttribute(name)) localizeAttribute(node, name);
    node.childNodes.forEach(localizeNode);
  }
}
function localizeAttribute(el, name) {
  const all = sourceText.get(el) || {},
    now = el.getAttribute(name);
  const pl = all[name]?.shown === now ? all[name].pl : now,
    shown = translate(pl);
  sourceText.set(el, { ...all, [name]: { pl, shown } });
  if (now !== shown) el.setAttribute(name, shown);
}
const languageSelect = document.getElementById("language");
function setLanguage(to) {
  language = to;
  document.documentElement.lang = to;
  languageSelect.value = to;
  localizeNode(document.body);
  const caption = document.getElementById("caption"),
    greeting = exactText.get("WESOŁYCH ŚWIĄT")[LANGS.indexOf(to)];
  // Zmieniaj tylko życzenia domyślne. Własny lub wczytany napis zostaje.
  if (!caption.dataset.own && caption.value !== greeting) {
    caption.value = greeting;
    globalThis.bitmap?.();
  }
}
document.getElementById("caption").addEventListener("input", (e) => (e.target.dataset.own = "1"));
const browserConfirm = window.confirm.bind(window);
window.confirm = (text) => browserConfirm(translate(text));
new MutationObserver((list) => {
  for (const m of list)
    if (m.type === "attributes") localizeAttribute(m.target, m.attributeName);
    else if (m.type === "characterData") localizeNode(m.target);
    else m.addedNodes.forEach(localizeNode);
}).observe(document.body, {
  subtree: true,
  childList: true,
  characterData: true,
  attributeFilter: ATTRS,
});
{
  let saved;
  try {
    saved = localStorage.getItem("choinka.language");
  } catch {}
  setLanguage(
    LANGS.includes(saved)
      ? saved
      : navigator.languages.map((s) => s.slice(0, 2)).find((s) => LANGS.includes(s)) || "en",
  );
}
languageSelect.onchange = () => {
  setLanguage(languageSelect.value);
  try {
    localStorage.setItem("choinka.language", language);
  } catch {}
};
