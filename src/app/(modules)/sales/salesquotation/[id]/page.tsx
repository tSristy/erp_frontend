"use client";

import { useParams, useSearchParams } from "next/navigation";
import SalesQuotationForm from "@/components/forms/sales/SalesQuotationForm";

type SalesQuotationRouteParams = {
  id?: string;
};

export default function SalesQuotationDetailsPage() {
  const params = useParams<SalesQuotationRouteParams>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return (
    <SalesQuotationForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "unknown"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
