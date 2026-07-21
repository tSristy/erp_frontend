"use client";

import { useParams, useSearchParams } from "next/navigation";
import PayslipForm from "@/components/forms/hr/PayslipForm";

export default function PayslipDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return <PayslipForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
