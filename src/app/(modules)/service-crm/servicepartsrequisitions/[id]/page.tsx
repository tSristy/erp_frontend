import ServicepartsrequisitionsForm from "@/components/forms/service-crm/ServicepartsrequisitionsForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ServicepartsrequisitionsEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <ServicepartsrequisitionsForm mode="edit" id={id} />;
}
