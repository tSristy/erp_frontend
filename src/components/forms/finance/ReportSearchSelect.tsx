"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";

export type ReportOption = { value: string; label: string; description?: string };

type Props = {
  label: string;
  value: string;
  options: ReportOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  loading?: boolean;
  error?: string;
  disabled?: boolean;
};

export default function ReportSearchSelect({ label, value, options, onChange, placeholder = "Select an option", loading = false, error, disabled = false }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const chosen = options.find(item => item.value === value);
  const filtered = useMemo(() => options.filter(item => `${item.label} ${item.value} ${item.description || ""}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 300), [options, query]);

  useEffect(() => {
    const onOutside = (event: MouseEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);
  useEffect(() => { if (open) search.current?.focus(); }, [open]);
  useEffect(() => { setHighlighted(0); }, [query]);

  const choose = (item: ReportOption) => { onChange(item.value); setOpen(false); setQuery(""); };
  return (
    <div className="relative min-w-[190px] flex-1" ref={root}>
      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">{label}</label>
      <button type="button" aria-label={label} aria-expanded={open} aria-haspopup="listbox" disabled={disabled} onClick={() => { setOpen(!open); setQuery(""); }} className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-left text-sm text-slate-800 focus:border-blue-400 focus:outline-none disabled:opacity-50">
        <span className="min-w-0 truncate">{chosen ? chosen.label : (loading ? "Loading..." : placeholder)}</span><ChevronDown size={16} className="shrink-0 text-slate-400" />
      </button>
      {error && <p className="mt-1 text-xs text-rose-600" role="alert">{error}</p>}
      {open && !disabled && (
        <div className="absolute left-0 right-0 top-full z-[80] mt-1 min-w-[250px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="relative border-b border-slate-100 p-2">
            <Search size={15} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input ref={search} type="search" aria-label={`Search ${label}`} value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => {
              if (e.key === "Escape") { setOpen(false); return; }
              if (e.key === "ArrowDown") { e.preventDefault(); setHighlighted(i => Math.min(i + 1, filtered.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setHighlighted(i => Math.max(i - 1, 0)); }
              if (e.key === "Enter" && filtered[highlighted]) { e.preventDefault(); choose(filtered[highlighted]); }
            }} placeholder="Search by code or name..." className="w-full rounded-lg bg-slate-50 py-2 pl-9 pr-2 text-sm outline-none focus:ring-1 focus:ring-blue-400" />
          </div>
          <div role="listbox" aria-label={label} className="max-h-60 overflow-y-auto p-1">
            {filtered.length ? filtered.map((item, index) => <button type="button" role="option" aria-selected={item.value === value} key={item.value} onMouseEnter={() => setHighlighted(index)} onClick={() => choose(item)} className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm ${index === highlighted ? "bg-blue-50" : "hover:bg-slate-50"}`}>
              <span className="min-w-0"><span className="block truncate font-medium text-slate-800">{item.label}</span>{item.description && <span className="block truncate text-xs text-slate-500">{item.description}</span>}</span>
              {item.value === value && <Check size={15} className="shrink-0 text-blue-600" />}
            </button>) : <p className="p-4 text-center text-xs text-slate-500">{loading ? "Loading options..." : "No matching items"}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
