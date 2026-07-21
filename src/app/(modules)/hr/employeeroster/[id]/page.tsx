"use client";

import { useParams, useSearchParams } from "next/navigation";
import EmployeeRosterForm from "@/components/forms/hr/EmployeeRosterForm";

export default function EmployeeRosterDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return <EmployeeRosterForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
