import ServicepartsrequisitionsForm from "@/components/forms/service-crm/ServicepartsrequisitionsForm";

type ViewPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ViewPage({ params }: ViewPageProps) {
  const { id } = await params;
  return <ServicepartsrequisitionsForm mode="view" id={id} />;
}
