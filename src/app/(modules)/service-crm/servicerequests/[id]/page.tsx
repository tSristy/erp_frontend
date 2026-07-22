import ServicerequestsForm from "@/components/forms/service-crm/ServicerequestsForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ServicerequestsEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <ServicerequestsForm mode="edit" id={id} />;
}
