"use client";

import { useParams, useSearchParams } from "next/navigation";
import ProvidentFundForm from "@/components/forms/hr/ProvidentFundForm";

export default function ProvidentFundDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return <ProvidentFundForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
