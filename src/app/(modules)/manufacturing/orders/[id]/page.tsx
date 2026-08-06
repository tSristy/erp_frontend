"use client";

import { useParams, useSearchParams } from "next/navigation";
import OrdersForm from "@/components/forms/manufacturing/OrdersForm";

type ManufacturingOrderRouteParams = {
  id?: string;
};

export default function OrdersDetailsPage() {
  const params = useParams<ManufacturingOrderRouteParams>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return (
    <OrdersForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? ""}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
