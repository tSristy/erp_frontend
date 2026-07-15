"use client";

import { useParams, useSearchParams } from "next/navigation";
import AccountForm from "@/components/forms/finance/AccountForm";

type FinanceRouteParams = {
  id?: string;
};

export default function AccountDetailsPage() {
  const params = useParams<FinanceRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <AccountForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
