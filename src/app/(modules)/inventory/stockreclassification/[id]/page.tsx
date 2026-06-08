"use client";

import { useParams, useSearchParams } from "next/navigation";
import StockReclassificationForm from "@/components/forms/inventory/StockReclassificationForm";

type StockReclassificationRouteParams = {
  id?: string;
};

export default function StockReclassificationDetailsPage() {
  const params = useParams<StockReclassificationRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <StockReclassificationForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
