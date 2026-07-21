"use client";

import { useParams, useSearchParams } from "next/navigation";
import PayrollProcessForm from "@/components/forms/hr/PayrollProcessForm";

export default function PayrollProcessDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return <PayrollProcessForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
