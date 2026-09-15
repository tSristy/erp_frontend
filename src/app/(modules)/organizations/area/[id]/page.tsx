"use client";

import { useParams, useSearchParams } from "next/navigation";
import AreaForm from "@/components/forms/organizations/AreaForm";

type AreaRouteParams = {
  id?: string;
};

export default function AreaDetailsPage() {
  const params = useParams<AreaRouteParams>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return (
    <AreaForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "unknown"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
