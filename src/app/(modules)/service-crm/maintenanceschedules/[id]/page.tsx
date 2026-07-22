import MaintenanceschedulesForm from "@/components/forms/service-crm/MaintenanceschedulesForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function MaintenanceschedulesEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <MaintenanceschedulesForm mode="edit" id={id} />;
}
