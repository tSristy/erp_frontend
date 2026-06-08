"use client";

import { useParams, useSearchParams } from "next/navigation";
import UserForm from "@/components/forms/identity-access/UserForm";

type UserRouteParams = {
  id?: string;
};

export default function UserDetailsPage() {
  const params = useParams<UserRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <UserForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
