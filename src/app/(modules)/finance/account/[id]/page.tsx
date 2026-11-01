"use client";

import { useParams, useSearchParams } from "next/navigation";
import AccountForm from "@/components/forms/finance/AccountForm";

type FinanceRouteParams = {
  id?: string;
};

export default function AccountDetailsPage() {
  const params = useParams<FinanceRouteParams>();
  const searchParams = useSearchParams();

  // Handle legacy /manage?id=1 URLs gracefully
  const legacyId = searchParams.get("id");
  const actualId = params.id === "manage" ? (legacyId ?? null) : (params.id ?? null);
  
  const isViewMode = searchParams.get("mode") === "view";

  return (
    <AccountForm
      key={`${isViewMode ? "view" : "edit"}:${actualId ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={actualId ?? undefined}
    />
  );
}
