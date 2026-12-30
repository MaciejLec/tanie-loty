/**
 * Pobiera feed Fly4free i zapisuje nowe oferty w bazie.
 * Uruchomienie: npm run sync:fly4free
 * Do harmonogramu (np. launchd co 60 min) – patrz README, sekcja „Harmonogram”.
 */
import { fetchFly4freeFeed } from "../src/lib/providers/fly4free";
import { saveFeedItems } from "../src/lib/offerRepo";

async function main(): Promise<void> {
  const result = await fetchFly4freeFeed();
  if (!result.ok) {
    console.error(`[${result.fetchedAt}] BŁĄD: ${result.error}`);
    process.exitCode = 1;
    return;
  }
  const added = saveFeedItems(result.items, result.fetchedAt);
  console.log(`[${result.fetchedAt}] Fly4free: pobrano ${result.items.length}, nowych ofert: ${added}`);
}

void main();
