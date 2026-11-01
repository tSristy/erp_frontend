import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import ManageWorkflowdefinitionsPage from "@/components/forms/workflow/ManageWorkflowdefinitionsPage";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center bg-white"><Loader2 className="animate-spin text-accent-blue" size={32} /></div>}>
      <ManageWorkflowdefinitionsPage mode="edit" id={id} />
    </Suspense>
  );
}
