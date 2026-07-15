"use client";

import { useParams, useSearchParams } from "next/navigation";
import SalaryComponentForm from "@/components/forms/hr/SalaryComponentForm";

export default function SalaryComponentDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return <SalaryComponentForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
