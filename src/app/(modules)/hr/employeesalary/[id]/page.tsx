"use client";

import { useParams, useSearchParams } from "next/navigation";
import EmployeeSalaryForm from "@/components/forms/hr/EmployeeSalaryForm";

export default function EmployeeSalaryDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return <EmployeeSalaryForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
