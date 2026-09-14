import InternalOrderForm from "@/components/forms/finance/InternalOrderForm";

export default async function EditInternalOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InternalOrderForm mode="edit" id={id} />;
}
