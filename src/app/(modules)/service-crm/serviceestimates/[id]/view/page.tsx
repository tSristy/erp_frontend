import ServiceestimatesForm from "@/components/forms/service-crm/ServiceestimatesForm";

type ViewPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ViewPage({ params }: ViewPageProps) {
  const { id } = await params;
  return <ServiceestimatesForm mode="view" id={id} />;
}
