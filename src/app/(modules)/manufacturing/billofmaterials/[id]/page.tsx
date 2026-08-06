"use client";

import { useParams, useSearchParams } from "next/navigation";
import BillofmaterialsForm from "@/components/forms/manufacturing/BillofmaterialsForm";

type BillOfMaterialsRouteParams = {
  id?: string;
};

export default function BillofmaterialsDetailsPage() {
  const params = useParams<BillOfMaterialsRouteParams>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return (
    <BillofmaterialsForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? ""}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
