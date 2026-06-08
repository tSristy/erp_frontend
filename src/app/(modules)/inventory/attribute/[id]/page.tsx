"use client";

import { useParams, useSearchParams } from "next/navigation";
import AttributeForm from "@/components/forms/inventory/AttributeForm";

type AttributeRouteParams = {
  id?: string;
};

export default function AttributeDetailsPage() {
  const params = useParams<AttributeRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <AttributeForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
