"use client";

import { useParams, useSearchParams } from "next/navigation";
import PurchaseOrderForm from "@/components/forms/inventory/PurchaseOrderForm";

type PurchaseOrderRouteParams = {
  id?: string;
};

export default function PurchaseOrderDetailsPage() {
  const params = useParams<PurchaseOrderRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <PurchaseOrderForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
