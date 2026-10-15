import MaintenanceschedulesForm from "@/components/forms/service-crm/MaintenanceschedulesForm";

type ViewPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ViewPage({ params }: ViewPageProps) {
  const { id } = await params;
  return <MaintenanceschedulesForm mode="view" id={id} />;
}
