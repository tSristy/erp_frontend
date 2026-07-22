import ServiceestimatesForm from "@/components/forms/service-crm/ServiceestimatesForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ServiceestimatesEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <ServiceestimatesForm mode="edit" id={id} />;
}
