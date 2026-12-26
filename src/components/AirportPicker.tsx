"use client";

import { useId, useMemo, useState } from "react";
import { AIRPORTS, findAirport } from "@/lib/airports";
import { ANYWHERE } from "@/lib/types";

interface Props {
  label: string;
  value: string;
  onChange: (code: string) => void;
  includeAnywhere?: boolean;
  placeholder?: string;
}

function normalize(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Pole wyboru lotniska: wpisz miasto, kraj albo kod IATA. */
export function AirportPicker({ label, value, onChange, includeAnywhere = false, placeholder }: Props) {
  const inputId = useId();
  const listId = useId();
  const current = value === ANYWHERE ? null : findAirport(value);
  const currentText = value === ANYWHERE ? "Dokądkolwiek" : current ? `${current.city} (${current.code})` : "";
  const [query, setQuery] = useState<string | null>(null); // null = pokaż wartość z formularza
  const [open, setOpen] = useState(false);

  const options = useMemo(() => {
    const q = normalize(query ?? "").trim();
    const base = AIRPORTS.filter((a) => {
      if (!q) return true;
      return (
        normalize(a.city).includes(q) ||
        normalize(a.name).includes(q) ||
        normalize(a.country).includes(q) ||
        a.code.toLowerCase() === q ||
        a.code.toLowerCase().startsWith(q)
      );
    });
    const anywhere = includeAnywhere && (!q || "dokądkolwiek".startsWith(q) || "any".startsWith(q));
    return { anywhere, airports: base.slice(0, 40) };
  }, [query, includeAnywhere]);

  const select = (code: string) => {
    onChange(code);
    setQuery(null);
    setOpen(false);
  };

  return (
    <div className="relative">
      <label htmlFor={inputId} className="field-label">
        {label}
      </label>
      <input
        id={inputId}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        className="input"
        placeholder={placeholder ?? "Miasto lub kod, np. KRK"}
        value={query ?? currentText}
        onFocus={(e) => {
          setOpen(true);
          setQuery("");
          e.currentTarget.select();
        }}
        onBlur={() => {
          // Krótkie opóźnienie, żeby kliknięcie w opcję zdążyło się wykonać.
          setTimeout(() => {
            setOpen(false);
            setQuery(null);
          }, 150);
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && open && options.airports[0]) {
            e.preventDefault();
            select(options.airports[0].code);
          }
          if (e.key === "Escape") {
            setOpen(false);
            setQuery(null);
          }
        }}
      />
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
        >
          {options.anywhere && (
            <li
              role="option"
              aria-selected={value === ANYWHERE}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => select(ANYWHERE)}
              className="cursor-pointer px-3 py-2 text-sm hover:bg-brand-50"
            >
              <span className="font-semibold text-brand-700">✈ Dokądkolwiek</span>
              <span className="block text-xs text-slate-500">najtańsze kierunki z wybranego lotniska</span>
            </li>
          )}
          {options.airports.map((a) => (
            <li
              key={a.code}
              role="option"
              aria-selected={value === a.code}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => select(a.code)}
              className="cursor-pointer px-3 py-2 text-sm hover:bg-brand-50"
            >
              <span className="font-medium text-slate-900">
                {a.city} <span className="font-mono text-slate-500">({a.code})</span>
              </span>
              <span className="block text-xs text-slate-500">
                {a.name}, {a.country}
              </span>
            </li>
          ))}
          {options.airports.length === 0 && !options.anywhere && (
            <li className="px-3 py-2 text-sm text-slate-500">Brak lotnisk dla „{query}”.</li>
          )}
        </ul>
      )}
    </div>
  );
}
