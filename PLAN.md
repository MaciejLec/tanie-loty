# Plan: Tanie Loty

## Cel
Lokalna aplikacja (Next.js + TypeScript + Tailwind) do szukania tanich lotów, z trybem demo
i opcjonalnym połączeniem z legalnym API ofert (Duffel).

## Decyzje
| Temat | Wybór | Dlaczego |
|---|---|---|
| Framework | Next.js 15 (App Router), React 19 | Strony + route handlers API w jednym projekcie |
| Stylowanie | Tailwind CSS 3.4 | Stabilny, prosty konfig |
| Baza | SQLite przez wbudowany `node:sqlite` (Node 22.13+) | Bez kompilacji natywnej na macOS |
| API lotów | Duffel (test mode za darmo) przez `fetch`, za interfejsem `FlightProvider` | Oficjalne API z ofertami, bez scrapingu |
| Tryb demo | Gdy brak `DUFFEL_API_KEY` w `.env.local` | Aplikacja działa od razu; dane wyraźnie oznaczone |
| Waluta | Wyniki w PLN; oferty w innych walutach przeliczane kursem z `.env.local` | Duffel nie zwraca PLN w wyszukiwaniu |
| Link do rezerwacji | Wyszukiwarka Google Flights dla trasy i daty | Oferta Duffel nie ma publicznego linku do przewoźnika |
| Alerty | Zapis w SQLite, sprawdzanie przyciskiem i skryptem `npm run alerts:check` | Bez wysyłki e-maili (brak wymagań); można dodać cron |

## Zakres funkcji
1. Wyszukiwanie w jedną stronę i w obie strony (oferta z dwoma odcinkami).
2. Lotnisko wylotu i cel z listy (kod IATA, miasto, nazwa); tryb „Dokądkolwiek”
   (najtańsze kierunki z wybranego lotniska, z limitem zapytań).
3. Elastyczne daty: kalendarz cen ±3 dni wokół wybranej daty (siatka cen na dni).
4. Filtry: cena maks., liczba przesiadek, maks. czas podróży, bagaż rejestrowany.
5. Sortowanie: cena, czas, przesiadki.
6. Ulubione trasy (zapis w SQLite, szybkie uruchamianie wyszukiwania).
7. Alerty cenowe: trasa + data + limit w PLN; status „spadła poniżej limitu”.
8. Link do wyszukiwania/rezerwacji przy każdej ofercie.

## Strony i API
- `/` – wyszukiwarka + lista okazji (najtańsze trasy z domyślnego lotniska).
- `/szukaj` – wyniki, filtry, kalendarz cen, „Dokądkolwiek”.
- `/ulubione` – zapisane trasy.
- `/alerty` – alerty cenowe i ich status.
- `GET /api/search` – oferty dla trasy/dat (+ tryb `anywhere`).
- `GET /api/calendar` – minimalna cena dla każdego dnia w oknie ±3 dni.
- `GET|POST|DELETE /api/favorites`
- `GET|POST|DELETE /api/alerts`, `POST /api/alerts/check`
- `GET /api/deals` – okazje z domyślnego lotniska (cache w pamięci 30 min).

## Struktura
```
src/app/           strony i route handlers
src/components/    UI (formularz, karty ofert, filtry, kalendarz)
src/lib/           typy, lotniska, formatowanie, filtry, baza, providery
src/lib/providers/ demo.ts (dane przykładowe), duffel.ts (prawdziwe API)
scripts/           check-alerts.ts (sprawdzanie alertów z terminala)
data/              plik SQLite (tworzony automatycznie, w .gitignore)
```

## Ograniczenia (do przekazania w README)
- Duffel działa w trybie testowym: oferty testowe, nie kupisz biletu bez konta produkcyjnego.
- Kurs EUR→PLN jest stały z `.env.local` (domyślnie 4.30), nie live.
- „Dokądkolwiek” w trybie live wykonuje tyle zapytań, ile wynosi limit (domyślnie 12).
- Alerty działają, gdy aplikacja lub skrypt je sprawdzi; nie wysyłają powiadomień e-mail.

## Weryfikacja
- `npm run typecheck`, `npm test` (testy filtrów, parsowania Duffel, dat i demo),
  `npm run build`, uruchomienie `npm run dev` i sprawdzenie stron/API w trybie demo.
