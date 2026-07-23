"use client";

import { useParams, useSearchParams } from "next/navigation";
import TaxForm from "@/components/forms/inventory/TaxForm";

type InventoryRouteParams = {
  id?: string;
};

export default function TaxDetailsPage() {
  const params = useParams<InventoryRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <TaxForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
