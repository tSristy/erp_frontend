"use client";

import { useParams, useSearchParams } from "next/navigation";
import MobileAttendanceForm from "@/components/forms/hr/MobileAttendanceForm";

type HrRouteParams = {
  id?: string;
};

export default function MobileAttendanceDetailsPage() {
  const params = useParams<HrRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <MobileAttendanceForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
