"use client";

import { useParams, useSearchParams } from "next/navigation";
import BatchForm from "@/components/forms/inventory/BatchForm";

type InventoryRouteParams = {
  id?: string;
};

export default function BatchDetailsPage() {
  const params = useParams<InventoryRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <BatchForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
