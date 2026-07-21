"use client";

import { useParams, useSearchParams } from "next/navigation";
import FiscalYearForm from "@/components/forms/finance/FiscalYearForm";

type FinanceRouteParams = {
  id?: string;
};

export default function FiscalYearDetailsPage() {
  const params = useParams<FinanceRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <FiscalYearForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
