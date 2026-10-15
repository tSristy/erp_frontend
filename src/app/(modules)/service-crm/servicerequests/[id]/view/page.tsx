import ServicerequestsForm from "@/components/forms/service-crm/ServicerequestsForm";

type ViewPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ViewPage({ params }: ViewPageProps) {
  const { id } = await params;
  return <ServicerequestsForm mode="view" id={id} />;
}
