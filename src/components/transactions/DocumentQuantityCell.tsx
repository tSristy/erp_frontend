"use client";

import { useEffect, useState } from "react";
import { formatDocumentQty, sumDocumentQuantity, type QuantityField } from "@/utils/transactions/document-quantities";

/** A list response omits details in this ERP. Read each visible document by ID instead of displaying a guessed quantity. */
export default function DocumentQuantityCell({ id, getDocument, quantityField = "quantity" }: {
  id: string | number;
  getDocument: (id: string | number) => Promise<{ details: unknown[] }>;
  quantityField?: QuantityField;
}) {
  const [value, setValue] = useState<number | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  useEffect(() => {
    let current = true;
    setStatus("loading");
    getDocument(id)
      .then((document) => {
        if (!current) return;
        setValue(sumDocumentQuantity(document.details, quantityField));
        setStatus("ready");
      })
      .catch(() => {
        if (current) setStatus("failed");
      });
    return () => { current = false; };
  }, [id, getDocument, quantityField]);
  if (status === "loading") return <span className="text-xs text-slate-400" title="Loading document lines">…</span>;
  if (status === "failed") return <span className="text-xs text-amber-600" title="Quantity could not be loaded from document details">—</span>;
  return <span className="font-semibold tabular-nums text-slate-800" title="Sum of product line quantities">{formatDocumentQty(value ?? 0)}</span>;
}
