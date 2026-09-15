"use client";

import { useParams, useSearchParams } from "next/navigation";
import StatementSetupForm from "@/components/forms/settings/StatementSetupForm";

type FinanceRouteParams = {
  id?: string;
};

export default function StatementSetupDetailsPage() {
  const params = useParams<FinanceRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <StatementSetupForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
