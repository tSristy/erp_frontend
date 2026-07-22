import LeadsForm from "@/components/forms/sales-crm/LeadsForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function LeadsEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <LeadsForm mode="edit" id={id} />;
}
