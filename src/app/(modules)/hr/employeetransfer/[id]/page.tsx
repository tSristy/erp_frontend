"use client";

import { useParams, useSearchParams } from "next/navigation";
import EmployeeTransferForm from "@/components/forms/hr/EmployeeTransferForm";

export default function EmployeeTransferDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return <EmployeeTransferForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
