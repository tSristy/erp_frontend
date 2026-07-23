"use client";

import { useParams, useSearchParams } from "next/navigation";
import BrandForm from "@/components/forms/inventory/BrandForm";

type InventoryRouteParams = {
  id?: string;
};

export default function BrandDetailsPage() {
  const params = useParams<InventoryRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <BrandForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
