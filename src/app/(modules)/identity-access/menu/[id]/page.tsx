"use client";

import { useParams, useSearchParams } from "next/navigation";
import MenuForm from "@/components/forms/identity-access/MenuForm";

type MenuRouteParams = {
  id?: string;
};

export default function MenuDetailsPage() {
  const params = useParams<MenuRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <MenuForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
