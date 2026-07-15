"use client";

import { useParams, useSearchParams } from "next/navigation";
import EmployeeIncrementForm from "@/components/forms/hr/EmployeeIncrementForm";

export default function EmployeeIncrementDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return <EmployeeIncrementForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
