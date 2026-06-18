"use client";

import { useParams, useSearchParams } from "next/navigation";
import UnitOfMeasureForm from "@/components/forms/inventory/UnitOfMeasureForm";

type UnitOfMeasureRouteParams = {
  id?: string;
};

export default function UnitOfMeasureDetailsPage() {
  const params = useParams<UnitOfMeasureRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <UnitOfMeasureForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
