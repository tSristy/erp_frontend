"use client";

import React, { useState } from "react";
import { X } from "lucide-react";

// Keep the GRN's existing comma-delimited serialNumbers field/API payload.
// Match the Sales Delivery Note field's interaction: Enter inserts a new line;
// only the explicit Add Serials button commits the pending serials.
function uniqueSerials(values: string[]): string[] {
  const seen = new Set<string>();
  return values.map((value) => String(value).trim()).filter((value) => {
    const key = value.toLowerCase();
    if (!value || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function parseSerialNumbers(value: string): string[] {
  return uniqueSerials(String(value ?? "").split(/[,;\s]+/));
}

export default function SerialNumbersInput({
  value,
  onChange,
  disabled = false,
  required = false,
  quantity,
  productName,
}: {
  value: string;
  onChange: (serials: string) => void;
  disabled?: boolean;
  required?: boolean;
  quantity?: string | number;
  productName?: string;
}) {
  const [pending, setPending] = useState("");
  const values = parseSerialNumbers(value);
  const count = Number(quantity);
  const target = Number.isFinite(count) && count > 0 && Number.isInteger(count) ? count : null;
  const mismatch = required && target !== null && values.length !== target;
  const serialCountText = required ? `${values.length}/${target ?? 0}` : String(values.length);

  const addSerials = () => {
    if (disabled) return;
    const merged = uniqueSerials([...values, ...parseSerialNumbers(pending)]);
    if (merged.length !== values.length) onChange(merged.join(","));
    setPending("");
  };

  const removeSerial = (serial: string) => {
    if (disabled) return;
    const key = serial.toLowerCase();
    onChange(values.filter((item) => item.toLowerCase() !== key).join(","));
  };

  return (
    <div className="md:col-span-2">
      <div className="mb-1.5 ml-1 flex items-center justify-between gap-3">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
          Serial Numbers{required ? " *" : ""}
        </label>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
            mismatch ? "bg-red-50 text-red-600" : "bg-slate-100 text-slate-500"
          }`}
        >
          {required ? `Required ${serialCountText}` : `Optional ${serialCountText}`}
        </span>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3">
        {values.length > 0 ? (
          <div className="mb-3 flex max-h-44 flex-wrap gap-2 overflow-y-auto" aria-label="Added serial numbers">
            {values.map((serial) => (
              <span
                key={serial.toLowerCase()}
                className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700"
              >
                <span className="break-all">{serial}</span>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() => removeSerial(serial)}
                    aria-label={`Remove serial ${serial}`}
                    className="rounded-full text-blue-500 transition-colors hover:text-blue-800"
                  >
                    <X size={12} />
                  </button>
                )}
              </span>
            ))}
          </div>
        ) : (
          <p className="mb-3 text-xs font-bold text-slate-400">No serial numbers added.</p>
        )}

        {!disabled && (
          <div className="space-y-2">
            <textarea
              value={pending}
              onChange={(event) => setPending(event.target.value)}
              placeholder="Paste serials here. Enter, space, or comma will create separate serials."
              rows={4}
              aria-label={`Paste serial numbers${productName ? ` for ${productName}` : ""}`}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5"
            />

            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-medium text-slate-400">
                {required && target !== null
                  ? `${productName || "This product"} is serial tracked. Quantity ${target} requires exactly ${target} unique serial number${target === 1 ? "" : "s"}.`
                  : "Example: SN-001 SN-002 or paste one serial per line. Duplicate serials are ignored."}
              </p>
              <button
                type="button"
                onClick={addSerials}
                disabled={!pending.trim()}
                className="shrink-0 rounded-xl bg-accent-blue px-4 py-2.5 text-xs font-bold uppercase text-white transition-all hover:bg-blue-700 hover:cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                Add Serials
              </button>
            </div>
          </div>
        )}
      </div>

      {mismatch && (
        <p className="mt-2 text-xs font-medium text-amber-700" role="status">
          {productName || "This product"} has {target} received unit{target === 1 ? "" : "s"}; {values.length} unique serial{values.length === 1 ? "" : "s"} added.
        </p>
      )}
    </div>
  );
}
