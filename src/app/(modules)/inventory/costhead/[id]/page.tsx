"use client";

import { useParams, useSearchParams } from "next/navigation";
import CostHeadForm from "@/components/forms/inventory/CostHeadForm";

type InventoryRouteParams = {
  id?: string;
};

export default function CostHeadDetailsPage() {
  const params = useParams<InventoryRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <CostHeadForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
