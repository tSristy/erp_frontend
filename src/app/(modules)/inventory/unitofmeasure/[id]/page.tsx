"use client";

import { useParams, useSearchParams } from "next/navigation";
import UnitOfMeasureForm from "@/components/forms/inventory/UnitOfMeasureForm";

type InventoryRouteParams = {
  id?: string;
};

export default function UnitOfMeasureDetailsPage() {
  const params = useParams<InventoryRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <UnitOfMeasureForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
