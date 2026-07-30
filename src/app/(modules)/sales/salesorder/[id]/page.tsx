"use client";

import { useParams, useSearchParams } from "next/navigation";
import SalesOrderForm from "@/components/forms/sales/SalesOrderForm";

type SalesOrderRouteParams = {
  id?: string;
};

export default function SalesOrderDetailsPage() {
  const params = useParams<SalesOrderRouteParams>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return (
    <SalesOrderForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "unknown"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
