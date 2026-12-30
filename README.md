# Tanie Loty

Lokalna wyszukiwarka tanich lotów: Next.js, TypeScript, Tailwind CSS i SQLite. Ceny w PLN, interfejs po polsku, działa na komputerze i telefonie.

## Funkcje

- **Loty w jedną stronę i w obie strony**, z wyborem lotniska wylotu i celu (miasto, kraj lub kod IATA).
- **„Dokądkolwiek”**: najtańsze kierunki z wybranego lotniska (jedna najtańsza oferta na kierunek).
- **Elastyczne daty**: kalendarz cen ±3 dni wokół wybranej daty. Kliknięcie dnia zmienia datę wylotu.
- **Filtry**: cena maksymalna, liczba przesiadek, maks. czas jednego kierunku, bagaż rejestrowany w cenie.
- **Sortowanie**: od najtańszych, najkrótszy czas, najmniej przesiadek.
- **Ulubione trasy**: zapisywane w bazie SQLite, z szybkim przejściem do wyszukiwania.
- **Alerty cenowe**: trasa, data i limit w PLN. Aplikacja pokazuje, kiedy cena spadła poniżej limitu.
- **Link do rezerwacji** przy każdej ofercie (wyszukiwarka Google Flights dla trasy i daty).
- **Strona główna** z wyszukiwarką i listą okazji z wybranego lotniska.

## Tryby danych

| Tryb | Kiedy | Co widzisz |
|---|---|---|
| **Demo** | brak `DUFFEL_API_KEY` w `.env.local` | Przykładowe ceny i połączenia, oznaczone jako „PRZYKŁADOWE”. Aplikacja działa od razu, bez konta. |
| **Klucz testowy Duffel** | `DUFFEL_API_KEY=duffel_test_...` | Oferty testowego przewoźnika Duffel Airways. Oznaczone ostrzeżeniem, nie są prawdziwymi cenami. |
| **Klucz produkcyjny Duffel** | `DUFFEL_API_KEY=duffel_live_...` | Oferty z API Duffel, przeliczane z EUR na PLN kursem z `.env.local`. |

Źródłem ofert jest [API Duffel](https://duffel.com/docs/api). Scrapowanie stron linii lotniczych ani wyszukiwarek nie jest używane.

## Wymagania (macOS)

- macOS z Terminalem.
- **Node.js 22.13 lub nowszy** (zalecany Node 24 LTS albo nowszy). Baza SQLite korzysta z wbudowanego modułu `node:sqlite`, więc nie trzeba kompilować żadnych bibliotek.
- npm (instaluje się razem z Node.js).

## Instalacja i uruchomienie

Wszystkie polecenia uruchamiasz w Terminalu, w katalogu projektu.

```bash
# 1. Node.js (pomiń, jeśli już masz Node 22.13+ – sprawdź: node -v)
#    Jeśli nie masz Homebrew, zainstaluj go ze strony https://brew.sh
brew install node

# 2. Przejdź do projektu
cd ~/AI_Apps/tanie-loty

# 3. Zainstaluj zależności
npm install

# 4. Uruchom aplikację w trybie deweloperskim
npm run dev
```

Otwórz w przeglądarce: **http://localhost:3000**

Aby zatrzymać serwer, wciśnij `Ctrl+C` w oknie Terminala.

### Konfiguracja klucza API (opcjonalnie)

Bez klucza aplikacja działa w trybie demo. Aby użyć API Duffel:

```bash
cp .env.example .env.local
open -e .env.local   # albo: nano .env.local
```

W pliku `.env.local` wpisz klucz po znaku `=`:

```ini
DUFFEL_API_KEY=duffel_test_xxxxxxxxxxxxxxxx
EUR_PLN_RATE=4.30
ANYWHERE_MAX_DESTINATIONS=12
```

Po zmianie `.env.local` zrestartuj serwer (`Ctrl+C`, potem `npm run dev`). Klucz **nigdy nie trafia do przeglądarki** – jest czytany tylko na serwerze. Plik `.env.local` jest w `.gitignore`.

Jak zdobyć klucz: załóż konto na [duffel.com](https://duffel.com), przełącz panel w tryb testowy i utwórz token. Tokeny testowe zaczynają się od `duffel_test_`.

### Wersja produkcyjna (szybciej, bez trybu deweloperskiego)

```bash
npm run build
npm start        # http://localhost:3000
```

## Profile i oferty Fly4free

- **Moje profile** (`/profile`): nazwa, lotniska wylotu, słowa kluczowe kierunku, limit ceny w PLN, aktywność. Można dodawać, edytować, kopiować, usuwać, aktywować i wyłączać.
- **Oferty** (`/oferty`): wpisy z oficjalnego RSS Fly4free (`https://www.fly4free.pl/feed/`), ocenione 0–100 względem aktywnych profili. Sortowanie i filtr minimalnej oceny. Każda oferta ma status NIEZWERYFIKOWANA.

Ocena korzysta tylko z danych z RSS: ceny w tytule, dopasowania słów kluczowych i świeżości. Nie zna dat podróży, przesiadek ani bagażu.

## Harmonogram

Import z Fly4free uruchamiasz ręcznie przyciskiem „Sprawdź teraz” albo poleceniem:

```bash
npm run sync:fly4free
```

Żeby działał automatycznie co 60 minut, także gdy przeglądarka jest zamknięta, utwórz `~/Library/LaunchAgents/pl.tanieloty.fly4free.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>pl.tanieloty.fly4free</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/zsh</string>
    <string>-lc</string>
    <string>cd ~/AI_Apps/tanie-loty && npm run -s sync:fly4free</string>
  </array>
  <key>StartInterval</key><integer>3600</integer>
  <key>StandardOutPath</key><string>/tmp/tanie-loty-fly4free.log</string>
  <key>StandardErrorPath</key><string>/tmp/tanie-loty-fly4free.log</string>
</dict>
</plist>
```

Załaduj: `launchctl load ~/Library/LaunchAgents/pl.tanieloty.fly4free.plist`. Wyłącz: `launchctl unload` z tą samą ścieżką.

Uwaga: launchd działa na Twoim komputerze. Gdy komputer jest wyłączony, import nie działa.

## Testy i sprawdzenia

```bash
npm test         # testy jednostkowe (filtry, formatowanie, demo, Duffel na zaślepce, walidacja)
npm run typecheck
```

### Sky Scrapper przez RapidAPI (darmowy plan)

Źródło z darmowym planem BASIC (bez karty). Dane pochodzą z nieoficjalnego pośrednika, więc ceny mogą być nieaktualne.

1. Załóż konto na [rapidapi.com](https://rapidapi.com) i zapisz się na plan BASIC w „Air Scraper”.
2. W `.env.local` ustaw `RAPIDAPI_KEY=twoj_klucz` i zrestartuj serwer.

Gdy ustawiony `RAPIDAPI_KEY`, aplikacja używa Sky Scrapper przed Duffel. Wymuszenie źródła: `FLIGHT_PROVIDER=sky|duffel|demo`.
Filtr „bagaż rejestrowany” nie działa dla tego źródła, bo API nie podaje informacji o bagażu.

## Alerty cenowe

Alerty możesz sprawdzać na dwa sposoby:

1. **Przyciskiem** „Sprawdź teraz” na stronie **Alerty cenowe**.
2. **Z Terminala** poleceniem:

   ```bash
   npm run alerts:check
   ```

Aby sprawdzać alerty automatycznie (np. co 6 godzin), możesz użyć `launchd` na macOS. Utwórz plik `~/Library/LaunchAgents/pl.tanieloty.alerty.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>pl.tanieloty.alerty</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/zsh</string>
    <string>-lc</string>
    <string>cd ~/AI_Apps/tanie-loty &amp;&amp; npm run alerts:check</string>
  </array>
  <key>StartInterval</key><integer>21600</integer>
  <key>StandardOutPath</key><string>/tmp/tanie-loty-alerty.log</string>
  <key>StandardErrorPath</key><string>/tmp/tanie-loty-alerty.log</string>
</dict>
</plist>
```

Załaduj go:

```bash
launchctl load ~/Library/LaunchAgents/pl.tanieloty.alerty.plist
```

Wyłączenie: `launchctl unload ~/Library/LaunchAgents/pl.tanieloty.alerty.plist`.

Alerty **nie wysyłają e-maili ani powiadomień systemowych**. Wynik widać na stronie „Alerty cenowe” i w logu skryptu. Powiadomienia e-mail można dodać później.

## Struktura projektu

```
src/app/            strony (/, /szukaj, /ulubione, /alerty) i route handlers API
src/components/     interfejs: formularz, karty ofert, filtry, kalendarz cen, alerty
src/lib/            typy, lotniska, daty, formatowanie, filtry, baza, logika wyszukiwania
src/lib/providers/  demo.ts (dane przykładowe), duffel.ts (API Duffel), currency.ts (kurs EUR→PLN)
scripts/            check-alerts.ts (npm run alerts:check)
data/               plik bazy SQLite tworzony automatycznie (tanie-loty.db)
PLAN.md             plan projektu i decyzje techniczne
```

## API (dla ciekawskich)

| Metoda | Ścieżka | Opis |
|---|---|---|
| GET | `/api/search?origin=WAW&destination=BCN&departureDate=2027-01-10&tripType=oneWay` | Oferty dla trasy. `destination=ANY` – „dokądkolwiek”. Opcjonalnie `returnDate`, `adults`, `cabin`. |
| GET | `/api/calendar?origin=…&destination=…&departureDate=…` | Najniższa cena dla każdego dnia w oknie ±3 dni. |
| GET | `/api/deals?origin=WAW` | Okazje z lotniska (cache w pamięci 30 min). |
| GET / POST / DELETE | `/api/favorites` (`?id=` przy DELETE) | Ulubione trasy. |
| GET / POST / DELETE | `/api/alerts` (`?id=` przy DELETE) | Alerty cenowe. |
| POST | `/api/alerts/check` | Sprawdza wszystkie aktywne alerty. |

Baza danych to plik `data/tanie-loty.db`. Aby zacząć od zera, zatrzymaj serwer i usuń katalog `data/`.

## Ograniczenia

- **Tryb testowy Duffel** zwraca dane testowego przewoźnika, a nie prawdziwą sprzedaż. Prawdziwe ceny wymagają tokenu produkcyjnego i zasad Duffel dla Twojego konta. Przed użyciem komercyjnym sprawdź warunki na stronie Duffel.
- **Kurs EUR→PLN** jest stały (`EUR_PLN_RATE`, domyślnie 4.30), nie pochodzi z kursów na żywo. Oferty w innych walutach niż PLN i EUR są pomijane z ostrzeżeniem.
- **„Dokądkolwiek” i okazje** w trybie API wykonują po jednym zapytaniu na kierunek. Limit zapytań ustawia `ANYWHERE_MAX_DESTINATIONS` (domyślnie 12).
- **Link „Zarezerwuj”** prowadzi do wyszukiwarki Google Flights dla danej trasy i daty. Oferta API nie zawiera publicznego linku do strony przewoźnika, dlatego rezerwację finalizujesz u przewoźnika lub w wyszukiwarce.
- **Godziny w trybie demo** są przybliżone (przesunięcia stref wg kraju, czas zimowy). W trybie API godziny pochodzą prosto z API.
- **Alerty** działają, gdy sprawdzisz je ręcznie lub skryptem. Nie działają w tle, gdy aplikacja i skrypt nie są uruchomione.

## Rozwiązywanie problemów

- **Błąd przy starcie dotyczący `node:sqlite`** (np. „No such built-in module”) – masz za starą wersję Node. Sprawdź `node -v`, zainstaluj nowszą (`brew install node`) i uruchom ponownie `npm install`.
- **`Port 3000 is in use`** – inny program używa portu. Uruchom na innym porcie: `npm run dev -- -p 3001`, a potem otwórz http://localhost:3001.
- **Zmiany w `.env.local` nie działają** – zrestartuj serwer. Next.js czyta zmienne tylko przy starcie.
- **„Nie udało się połączyć z API Duffel”** – sprawdź połączenie z internetem i poprawność klucza w `.env.local`.
- **Chcę wyczyścić cache Next.js** – `rm -rf .next` i ponownie `npm run dev`.
