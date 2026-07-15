"use client";

import { useParams, useSearchParams } from "next/navigation";
import TaxSlabForm from "@/components/forms/hr/TaxSlabForm";

export default function TaxSlabDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return <TaxSlabForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
