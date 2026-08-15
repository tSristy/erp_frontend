import InternalOrderForm from "@/components/forms/finance/InternalOrderForm";

export default function EditInternalOrderPage({ params }: { params: { id: string } }) {
  return <InternalOrderForm mode="edit" id={params.id} />;
}
