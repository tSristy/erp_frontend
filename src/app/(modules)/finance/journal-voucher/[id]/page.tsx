"use client";

import { useParams, useSearchParams } from "next/navigation";
import JournalEntryForm from "@/components/forms/finance/JournalEntryForm";

type FinanceRouteParams = {
  id?: string;
};

export default function JournalEntryDetailsPage() {
  const params = useParams<FinanceRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <JournalEntryForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
