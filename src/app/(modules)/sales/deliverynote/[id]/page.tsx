import DeliveryNoteForm from "@/components/forms/sales/DeliveryNoteForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function DeliveryNoteEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <DeliveryNoteForm mode="edit" id={id} />;
}
