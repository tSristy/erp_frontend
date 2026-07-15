"use client";

import { useParams, useSearchParams } from "next/navigation";
import LeaveTypeForm from "@/components/forms/hr/LeaveTypeForm";

export default function LeaveTypeDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return <LeaveTypeForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
