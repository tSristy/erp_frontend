"use client";

import { useParams, useSearchParams } from "next/navigation";
import PayslipComponentForm from "@/components/forms/hr/PayslipComponentForm";

export default function PayslipComponentDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";
  return <PayslipComponentForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
