"use client";

import { useParams, useSearchParams } from "next/navigation";
import CostHeadForm from "@/components/forms/inventory/CostHeadForm";

type CostHeadRouteParams = {
  id?: string;
};

export default function CostHeadDetailsPage() {
  const params = useParams<CostHeadRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <CostHeadForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
