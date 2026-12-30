"use client";

import { useEffect, useState } from "react";
import { BASE_PATH } from "@/lib/basePath";

interface Profile {
  id: number;
  name: string;
  origins: string[];
  keywords: string[];
  maxPricePln: number | null;
  active: boolean;
}

interface FormState {
  name: string;
  origins: string;
  keywords: string;
  maxPricePln: string;
  active: boolean;
}

const EMPTY: FormState = { name: "", origins: "WAW", keywords: "", maxPricePln: "2500", active: true };

function toForm(p: Profile): FormState {
  return {
    name: p.name,
    origins: p.origins.join(", "),
    keywords: p.keywords.join(", "),
    maxPricePln: p.maxPricePln === null ? "" : String(p.maxPricePln),
    active: p.active,
  };
}

export function ProfilesManager() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [editingId, setEditingId] = useState<number | "new" | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    const res = await fetch(`${BASE_PATH}/api/profiles`, { cache: "no-store" });
    const data = await res.json();
    setProfiles(data.profiles ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load().catch(() => setError("Nie udało się wczytać profili."));
  }, []);

  function body(f: FormState) {
    return JSON.stringify({
      name: f.name,
      origins: f.origins,
      keywords: f.keywords,
      maxPricePln: f.maxPricePln.trim() === "" ? null : Number(f.maxPricePln.replace(",", ".")),
      active: f.active,
    });
  }

  async function save(id: number | "new") {
    setError(null);
    const url = id === "new" ? `${BASE_PATH}/api/profiles` : `${BASE_PATH}/api/profiles/${id}`;
    const res = await fetch(url, {
      method: id === "new" ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: body(form),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error ?? "Nie udało się zapisać profilu.");
    setEditingId(null);
    setForm(EMPTY);
    await load();
  }

  async function remove(id: number) {
    if (!window.confirm("Usunąć ten profil?")) return;
    await fetch(`${BASE_PATH}/api/profiles/${id}`, { method: "DELETE" });
    await load();
  }

  async function copy(id: number) {
    await fetch(`${BASE_PATH}/api/profiles/${id}/copy`, { method: "POST" });
    await load();
  }

  async function toggle(p: Profile) {
    await fetch(`${BASE_PATH}/api/profiles/${p.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...toForm(p), maxPricePln: p.maxPricePln, active: !p.active }),
    });
    await load();
  }

  const field = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";

  function editor(id: number | "new") {
    return (
      <div className="space-y-3 rounded-xl border border-brand-200 bg-brand-50/40 p-4">
        <label className="block text-sm">
          <span className="font-medium">Nazwa</span>
          <input className={field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <label className="block text-sm">
          <span className="font-medium">Lotniska wylotu (kody IATA, po przecinku)</span>
          <input className={field} value={form.origins} onChange={(e) => setForm({ ...form, origins: e.target.value })} />
        </label>
        <label className="block text-sm">
          <span className="font-medium">Słowa kluczowe kierunku (np. Japonia, Tokio)</span>
          <input className={field} value={form.keywords} onChange={(e) => setForm({ ...form, keywords: e.target.value })} />
        </label>
        <label className="block text-sm">
          <span className="font-medium">Maksymalna cena w PLN (puste = bez limitu)</span>
          <input className={field} inputMode="decimal" value={form.maxPricePln} onChange={(e) => setForm({ ...form, maxPricePln: e.target.value })} />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
          Aktywny (uwzględniany w ocenie ofert)
        </label>
        <div className="flex gap-2">
          <button onClick={() => save(id)} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white">
            Zapisz
          </button>
          <button onClick={() => setEditingId(null)} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">
            Anuluj
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {editingId === "new" ? (
        editor("new")
      ) : (
        <button
          onClick={() => {
            setForm(EMPTY);
            setEditingId("new");
          }}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
        >
          + Nowy profil
        </button>
      )}

      {loading && <p className="text-sm text-slate-500">Wczytywanie…</p>}
      {!loading && profiles.length === 0 && editingId !== "new" && (
        <p className="text-sm text-slate-600">Brak profili. Dodaj pierwszy, np. „Egzotyka 2027” z lotniskami WAW, KRK, BER, PRG.</p>
      )}

      <ul className="space-y-3">
        {profiles.map((p) => (
          <li key={p.id} className="rounded-xl border border-slate-200 bg-white p-4">
            {editingId === p.id ? (
              editor(p.id)
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-slate-900">
                    {p.name} {!p.active && <span className="ml-2 rounded bg-slate-200 px-2 py-0.5 text-xs">wyłączony</span>}
                  </p>
                  <p className="text-slate-600">Wylot: {p.origins.join(", ") || "dowolne"}</p>
                  <p className="text-slate-600">Kierunek: {p.keywords.join(", ") || "dowolny"}</p>
                  <p className="text-slate-600">Limit: {p.maxPricePln === null ? "bez limitu" : `${p.maxPricePln} zł`}</p>
                </div>
                <div className="flex flex-wrap gap-2 text-sm">
                  <button onClick={() => { setForm(toForm(p)); setEditingId(p.id); }} className="rounded-lg border px-3 py-1.5 hover:bg-slate-50">Edytuj</button>
                  <button onClick={() => copy(p.id)} className="rounded-lg border px-3 py-1.5 hover:bg-slate-50">Kopiuj</button>
                  <button onClick={() => toggle(p)} className="rounded-lg border px-3 py-1.5 hover:bg-slate-50">{p.active ? "Wyłącz" : "Aktywuj"}</button>
                  <button onClick={() => remove(p.id)} className="rounded-lg border border-red-200 px-3 py-1.5 text-red-700 hover:bg-red-50">Usuń</button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
