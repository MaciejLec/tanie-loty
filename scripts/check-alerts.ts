/**
 * Sprawdza wszystkie aktywne alerty cenowe i wypisuje wyniki.
 * Uruchomienie: npm run alerts:check
 * Można je podpiąć pod cron / launchd (patrz README).
 */
import { checkAllActiveAlerts } from "../src/lib/alerts";
import { isDemoMode } from "../src/lib/providers";
import { formatPLN } from "../src/lib/format";

async function main(): Promise<void> {
  const demo = isDemoMode();
  console.log(`Tryb: ${demo ? "DEMO (przykładowe ceny)" : "Duffel (prawdziwe API, tryb testowy)"}`);
  const results = await checkAllActiveAlerts();
  if (results.length === 0) {
    console.log("Brak aktywnych alertów.");
    return;
  }
  for (const r of results) {
    const a = r.alert;
    const route = `${a.origin} → ${a.destination} (${a.departureDate}${a.returnDate ? ` – ${a.returnDate}` : ""})`;
    const price = r.pricePLN === null ? "brak ofert" : formatPLN(r.pricePLN);
    const flag = r.triggered ? "  ✅ POWIADOMIENIE: cena poniżej limitu " + formatPLN(a.maxPricePLN) : "";
    console.log(`#${a.id} ${route}: ${price}${flag}`);
    if (r.warning) console.log(`   uwaga: ${r.warning}`);
  }
}

main().catch((error) => {
  console.error("Nie udało się sprawdzić alertów:", error instanceof Error ? error.message : error);
  process.exit(1);
});
