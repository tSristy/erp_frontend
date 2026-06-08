"use client";

import { useParams, useSearchParams } from "next/navigation";
import PermissionForm from "@/components/forms/identity-access/PermissionForm";

type PermissionRouteParams = {
  id?: string;
};

export default function PermissionDetailsPage() {
  const params = useParams<PermissionRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <PermissionForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
