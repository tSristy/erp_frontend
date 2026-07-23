"use client";

import { useParams, useSearchParams } from "next/navigation";
import CategoryForm from "@/components/forms/inventory/CategoryForm";

type InventoryRouteParams = {
  id?: string;
};

export default function CategoryDetailsPage() {
  const params = useParams<InventoryRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <CategoryForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
