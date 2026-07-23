"use client";

import { useParams } from "next/navigation";
import LandedCostForm from "@/components/forms/inventory/LandedCostForm";

type InventoryRouteParams = {
  id?: string;
};

export default function LandedCostDetailsPage() {
  const params = useParams<InventoryRouteParams>();

  return (
    <LandedCostForm
      key={`view:${params.id ?? "new"}`}
      mode="view"
      id={params.id ?? null}
    />
  );
}
