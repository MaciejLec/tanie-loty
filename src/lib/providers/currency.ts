/**
 * Przelicza kwotę na PLN. Kurs EUR pochodzi z EUR_PLN_RATE (stały, nie live).
 * Zwraca null dla walut, których nie umiemy przeliczyć – takie oferty są pomijane.
 */
export function convertToPLN(amount: number, currency: string): number | null {
  const code = currency.toUpperCase();
  if (code === "PLN") return amount;
  if (code === "EUR") {
    const rate = Number(process.env.EUR_PLN_RATE);
    return amount * (Number.isFinite(rate) && rate > 0 ? rate : 4.3);
  }
  return null;
}
