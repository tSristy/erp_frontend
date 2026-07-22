import InteractionsForm from "@/components/forms/sales-crm/InteractionsForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function InteractionsEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <InteractionsForm mode="edit" id={id} />;
}
