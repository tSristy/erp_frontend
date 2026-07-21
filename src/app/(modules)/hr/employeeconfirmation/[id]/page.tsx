"use client";

import { useParams, useSearchParams } from "next/navigation";
import EmployeeConfirmationForm from "@/components/forms/hr/EmployeeConfirmationForm";

export default function EmployeeConfirmationDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return <EmployeeConfirmationForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
