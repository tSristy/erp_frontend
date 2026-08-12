"use client";

import { useParams, useSearchParams } from "next/navigation";
import LoanInstallmentForm from "@/components/forms/hr/LoanInstallmentForm";

export default function LoanInstallmentDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <LoanInstallmentForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
