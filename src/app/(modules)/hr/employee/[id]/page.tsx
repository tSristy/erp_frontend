"use client";

import { useParams, useSearchParams } from "next/navigation";
import EmployeeForm from "@/components/forms/hr/EmployeeForm";

export default function EmployeeDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return <EmployeeForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
