"use client";

import { useParams } from "next/navigation";
import AccountBalanceForm from "@/components/forms/finance/AccountBalanceForm";

type FinanceRouteParams = {
  id?: string;
};

export default function AccountBalanceDetailsPage() {
  const params = useParams<FinanceRouteParams>();
  return (
    <AccountBalanceForm
      key={`view:${params.id ?? "new"}`}
      mode="view"
      id={params.id ?? null}
    />
  );
}
