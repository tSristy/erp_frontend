"use client";

import { useParams } from "next/navigation";
import ProductionForm from "@/components/forms/manufacturing/ProductionForm";

type ProductionCompletionRouteParams = {
  id?: string;
};

export default function ProductionCompletionDetailsPage() {
  const params = useParams<ProductionCompletionRouteParams>();

  return (
    <ProductionForm
      key={`complete:${params.id ?? ""}`}
      id={params.id ?? null}
    />
  );
}
