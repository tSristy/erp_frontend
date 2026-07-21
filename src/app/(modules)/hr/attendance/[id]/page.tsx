"use client";

import { useParams, useSearchParams } from "next/navigation";
import AttendanceForm from "@/components/forms/hr/AttendanceForm";

type HrRouteParams = {
  id?: string;
};

export default function AttendanceDetailsPage() {
  const params = useParams<HrRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <AttendanceForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
