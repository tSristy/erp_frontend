"use client";

import { useParams, useSearchParams } from "next/navigation";
import CategoryForm from "@/components/forms/inventory/CategoryForm";

type CategoryRouteParams = {
  id?: string;
};

export default function CategoryDetailsPage() {
  const params = useParams<CategoryRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <CategoryForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
