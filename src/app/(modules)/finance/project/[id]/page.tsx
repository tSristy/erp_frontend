import ProjectForm from "@/components/forms/finance/ProjectForm";

export default function EditProjectPage({ params }: { params: { id: string } }) {
  return <ProjectForm mode="edit" id={params.id} />;
}
