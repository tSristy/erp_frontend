"use client";

import { useParams, useSearchParams } from "next/navigation";
import ZoneForm from "@/components/forms/organizations/ZoneForm";

type ZoneRouteParams = {
  id?: string;
};

export default function ZoneDetailsPage() {
  const params = useParams<ZoneRouteParams>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return (
    <ZoneForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "unknown"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
