"use client";

import { useParams, useSearchParams } from "next/navigation";
import WarehouseForm from "@/components/forms/organizations/WarehouseForm";

type WarehouseRouteParams = {
  id?: string;
};

export default function WarehouseDetailsPage() {
  const params = useParams<WarehouseRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <WarehouseForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? ""}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
