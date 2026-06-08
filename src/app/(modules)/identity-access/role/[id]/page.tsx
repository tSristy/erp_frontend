"use client";

import { useParams, useSearchParams } from "next/navigation";
import RoleForm from "@/components/forms/identity-access/RoleForm";

type RoleRouteParams = {
  id?: string;
};

export default function RoleDetailsPage() {
  const params = useParams<RoleRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <RoleForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
