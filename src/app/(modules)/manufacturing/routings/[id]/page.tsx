import React from "react";
import RoutingForm from "@/components/forms/production/RoutingForm";

export default async function ManageRoutingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isCreate = id === "new";
  return <RoutingForm mode={isCreate ? "create" : "edit"} id={isCreate ? null : id} />;
}
