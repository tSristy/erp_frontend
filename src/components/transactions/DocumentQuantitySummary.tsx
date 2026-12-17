"use client";

import { formatDocumentQty, sumDocumentQuantity, type QuantityField } from "@/utils/transactions/document-quantities";

export default function DocumentQuantitySummary({ details, quantityField = "quantity", label = "Total Product Quantity", variant = "banner" }: {
  details: readonly unknown[];
  quantityField?: QuantityField;
  label?: string;
  variant?: "banner" | "sidebar";
}) {
  const quantity = sumDocumentQuantity(details, quantityField);
  if (variant === "sidebar") {
    return (
      <div className="rounded-xl border border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50/70 px-4 py-3" aria-live="polite">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wide text-slate-600">{label}</p>
            <p className="mt-1 text-[11px] font-medium text-slate-500">
              {details.length} product line{details.length === 1 ? "" : "s"}
            </p>
          </div>
          <span className="rounded-lg border border-blue-100 bg-white px-3 py-1.5 text-xl font-extrabold tabular-nums text-blue-700 shadow-sm">
            {formatDocumentQty(quantity)}
          </span>
        </div>
      </div>
    );
  }
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/50 px-4 py-3" aria-live="polite">
      <span className="text-xs font-bold uppercase tracking-wide text-slate-600">{label}</span>
      <div className="flex items-center gap-3">
        <span className="text-[11px] font-medium text-slate-500">{details.length} line{details.length === 1 ? "" : "s"}</span>
        <span className="rounded-lg bg-white px-3 py-1 text-lg font-black tabular-nums text-blue-700 shadow-sm">{formatDocumentQty(quantity)}</span>
      </div>
    </div>
  );
}
