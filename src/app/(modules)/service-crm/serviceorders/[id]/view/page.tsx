import ServiceordersForm from "@/components/forms/service-crm/ServiceordersForm";

type ViewPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ViewPage({ params }: ViewPageProps) {
  const { id } = await params;
  return <ServiceordersForm mode="view" id={id} />;
}
