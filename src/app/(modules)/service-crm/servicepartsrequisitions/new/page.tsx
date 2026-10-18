import React, { Suspense } from "react";
import ServicepartsrequisitionsForm from "@/components/forms/service-crm/ServicepartsrequisitionsForm";

export default function ServicepartsrequisitionsNewPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-sm text-slate-400">
          Loading parts requisition form...
        </div>
      }
    >
      <ServicepartsrequisitionsForm mode="create" id={null} />
    </Suspense>
  );
}
