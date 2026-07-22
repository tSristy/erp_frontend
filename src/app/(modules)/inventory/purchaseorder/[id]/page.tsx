import PurchaseOrderForm from "@/components/forms/inventory/PurchaseOrderForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function PurchaseOrderEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <PurchaseOrderForm mode="edit" id={id} />;
}
