"use client";

import { useEffect, useState } from "react";
import { BASE_PATH } from "@/lib/basePath";
import { AirportPicker } from "./AirportPicker";
import { airportLabel } from "@/lib/airports";
import { formatDatePL } from "@/lib/dates";
import { formatPLN } from "@/lib/format";
import type { PriceAlert, TripType } from "@/lib/types";

interface Defaults {
  origin?: string;
  destination?: string;
  tripType: TripType;
  departureDate: string;
  returnDate: string;
  maxPricePLN: string;
}

interface CheckSummary {
  checked: number;
  triggered: number;
  failed: number;
}

interface Props {
  today: string;
  defaults: Defaults;
}

export function AlertsManager({ today, defaults }: Props) {
  const [alerts, setAlerts] = useState<PriceAlert[] | null>(null);
  const [form, setForm] = useState({
    origin: (defaults.origin ?? "WAW").toUpperCase(),
    destination: (defaults.destination ?? "BCN").toUpperCase(),
    tripType: defaults.tripType,
    departureDate: defaults.departureDate,
    returnDate: defaults.returnDate,
    maxPricePLN: defaults.maxPricePLN,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const [summary, setSummary] = useState<CheckSummary | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await fetch(`${BASE_PATH}/api/alerts`);
      const json = (await res.json()) as { alerts: PriceAlert[] };
      setAlerts(json.alerts);
    } catch {
      setListError("Nie udało się wczytać alertów.");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/alerts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          returnDate: form.tripType === "roundTrip" ? form.returnDate : null,
          maxPricePLN: Number(form.maxPricePLN),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error ?? "Nie udało się zapisać alertu.");
        return;
      }
      setForm((prev) => ({ ...prev, maxPricePLN: "" }));
      await load();
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    await fetch(`${BASE_PATH}/api/alerts?id=${id}`, { method: "DELETE" });
    await load();
  };

  const checkNow = async () => {
    setChecking(true);
    setSummary(null);
    setListError(null);
    try {
      const res = await fetch(`${BASE_PATH}/api/alerts/check`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Nie udało się sprawdzić alertów.");
      const results = json.results as { pricePLN: number | null; triggered: boolean; warning: string | null }[];
      setSummary({
        checked: results.length,
        triggered: results.filter((r) => r.triggered).length,
        failed: results.filter((r) => r.pricePLN === null).length,
      });
      await load();
    } catch (err) {
      setListError(err instanceof Error ? err.message : "Nie udało się sprawdzić alertów.");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr]">
      <form onSubmit={submit} className="card h-fit space-y-4 p-5" aria-label="Nowy alert cenowy">
        <h2 className="text-base font-semibold text-slate-900">Nowy alert</h2>

        <div role="radiogroup" aria-label="Rodzaj podróży" className="inline-flex rounded-xl bg-slate-100 p-1 text-sm font-medium">
          {(
            [
              ["oneWay", "W jedną stronę"],
              ["roundTrip", "W obie strony"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={form.tripType === value}
              onClick={() => setForm({ ...form, tripType: value })}
              className={`rounded-lg px-3 py-1.5 transition ${
                form.tripType === value ? "bg-white text-brand-700 shadow-sm" : "text-slate-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <AirportPicker label="Skąd" value={form.origin} onChange={(origin) => setForm({ ...form, origin })} />
        <AirportPicker label="Dokąd" value={form.destination} onChange={(destination) => setForm({ ...form, destination })} />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="al-dep" className="field-label">
              Wylot
            </label>
            <input
              id="al-dep"
              type="date"
              className="input"
              min={today}
              value={form.departureDate}
              onChange={(e) => setForm({ ...form, departureDate: e.target.value })}
              required
            />
          </div>
          <div>
            <label htmlFor="al-ret" className="field-label">
              Powrót
            </label>
            <input
              id="al-ret"
              type="date"
              className="input disabled:bg-slate-100"
              min={form.departureDate}
              disabled={form.tripType !== "roundTrip"}
              value={form.tripType === "roundTrip" ? form.returnDate : ""}
              onChange={(e) => setForm({ ...form, returnDate: e.target.value })}
              required={form.tripType === "roundTrip"}
            />
          </div>
        </div>

        <div>
          <label htmlFor="al-price" className="field-label">
            Powiadom, gdy cena spadnie poniżej (zł)
          </label>
          <input
            id="al-price"
            type="number"
            min={1}
            step={10}
            inputMode="numeric"
            className="input"
            placeholder="np. 450"
            value={form.maxPricePLN}
            onChange={(e) => setForm({ ...form, maxPricePLN: e.target.value })}
            required
          />
        </div>

        {formError && (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </p>
        )}

        <button type="submit" disabled={saving} className="btn-primary w-full">
          {saving ? "Zapisuję…" : "Zapisz alert"}
        </button>
      </form>

      <section aria-label="Lista alertów" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">Twoje alerty</h2>
          <button type="button" onClick={checkNow} disabled={checking || !alerts?.length} className="btn-primary !py-2">
            {checking ? "Sprawdzam…" : "Sprawdź teraz"}
          </button>
        </div>

        {summary && (
          <p className="rounded-xl bg-slate-100 px-4 py-2.5 text-sm text-slate-700">
            Sprawdzono {summary.checked}. Poniżej limitu: <strong>{summary.triggered}</strong>
            {summary.failed > 0 && `, nie udało się sprawdzić: ${summary.failed}`}.
          </p>
        )}
        {listError && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">{listError}</p>}

        {alerts === null && <div className="card h-24 animate-pulse bg-slate-100" aria-busy="true" />}

        {alerts && alerts.length === 0 && (
          <div className="card p-8 text-center text-sm text-slate-600">
            Nie masz jeszcze alertów. Ustaw limit po lewej, a sprawdzimy cenę za Ciebie.
          </div>
        )}

        <ul className="space-y-3">
          {alerts?.map((a) => {
            const past = a.departureDate < today;
            return (
              <li key={a.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900">
                    {airportLabel(a.origin)} → {airportLabel(a.destination)}
                  </p>
                  <p className="text-sm text-slate-600">
                    {formatDatePL(a.departureDate)}
                    {a.returnDate ? ` – ${formatDatePL(a.returnDate)}` : ""} · limit {formatPLN(a.maxPricePLN)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {a.lastCheckedAt
                      ? `Ostatnio: ${a.lastPricePLN !== null ? formatPLN(a.lastPricePLN) : "brak ofert"} (${new Date(a.lastCheckedAt).toLocaleString("pl-PL")})`
                      : "Jeszcze nie sprawdzono"}
                  </p>
                  {past && <p className="text-xs font-medium text-slate-500">Data wylotu minęła – alert nieaktywny.</p>}
                </div>
                <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                  {a.lastPricePLN !== null && a.lastPricePLN <= a.maxPricePLN ? (
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                      Cena poniżej limitu!
                    </span>
                  ) : (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">Czeka na spadek</span>
                  )}
                  <button type="button" onClick={() => remove(a.id)} className="btn-ghost !py-1.5 text-xs">
                    Usuń
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
