import React from "react";
import WorkCenterForm from "@/components/forms/production/WorkCenterForm";

export default async function ManageWorkCenterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isCreate = id === "new";
  return <WorkCenterForm mode={isCreate ? "create" : "edit"} id={isCreate ? null : id} />;
}
