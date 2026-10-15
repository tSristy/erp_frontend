import ServiceordersForm from "@/components/forms/service-crm/ServiceordersForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditServiceOrderPage({ params }: EditPageProps) {
  const { id } = await params;
  return <ServiceordersForm mode="edit" id={id} />;
}
