"use client";

import { useParams, useSearchParams } from "next/navigation";
import SalesInvoiceForm from "@/components/forms/sales/SalesInvoiceForm";

type SalesInvoiceRouteParams = {
  id?: string;
};

export default function SalesInvoiceDetailsPage() {
  const params = useParams<SalesInvoiceRouteParams>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return (
    <SalesInvoiceForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "unknown"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
