"use client";

import { useParams, useSearchParams } from "next/navigation";
import EmployeeLoanForm from "@/components/forms/hr/EmployeeLoanForm";

export default function EmployeeLoanDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return <EmployeeLoanForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
