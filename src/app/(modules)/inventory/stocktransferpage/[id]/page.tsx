"use client";

import { useParams, useSearchParams } from "next/navigation";
import StockTransferForm from "@/components/forms/inventory/StockTransferForm";

type StockTransferRouteParams = {
  id?: string;
};

export default function StockTransferDetailsPage() {
  const params = useParams<StockTransferRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <StockTransferForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
