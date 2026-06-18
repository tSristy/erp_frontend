"use client";

import { useParams, useSearchParams } from "next/navigation";
import TaxForm from "@/components/forms/inventory/TaxForm";

type TaxRouteParams = {
  id?: string;
};

export default function TaxDetailsPage() {
  const params = useParams<TaxRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <TaxForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
