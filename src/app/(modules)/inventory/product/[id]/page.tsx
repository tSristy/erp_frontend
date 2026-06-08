"use client";

import { useParams, useSearchParams } from "next/navigation";
import ProductForm from "@/components/forms/inventory/ProductForm";

type ProductRouteParams = {
  id?: string;
};

export default function ProductDetailsPage() {
  const params = useParams<ProductRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <ProductForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
