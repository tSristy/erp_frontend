"use client";

import { useParams, useSearchParams } from "next/navigation";
import BiometricDeviceForm from "@/components/forms/hr/BiometricDeviceForm";

type HrRouteParams = {
  id?: string;
};

export default function BiometricDeviceDetailsPage() {
  const params = useParams<HrRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <BiometricDeviceForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
