import ManageWorkflowdefinitionsPage from "@/components/forms/workflow/ManageWorkflowdefinitionsPage";

export default function Page({ params }: { params: { id: string } }) {
  return <ManageWorkflowdefinitionsPage mode="edit" id={params.id} />;
}
