"use client";

import { useParams, useSearchParams } from "next/navigation";
import AttributeForm from "@/components/forms/inventory/AttributeForm";

type InventoryRouteParams = {
  id?: string;
};

export default function AttributeDetailsPage() {
  const params = useParams<InventoryRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <AttributeForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
