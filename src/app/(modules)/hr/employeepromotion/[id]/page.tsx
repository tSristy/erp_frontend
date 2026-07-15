"use client";

import { useParams, useSearchParams } from "next/navigation";
import EmployeePromotionForm from "@/components/forms/hr/EmployeePromotionForm";

export default function EmployeePromotionDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return <EmployeePromotionForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
