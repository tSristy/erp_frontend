import PurchaseInvoiceForm from "@/components/forms/inventory/PurchaseInvoiceForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function PurchaseInvoiceEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <PurchaseInvoiceForm mode="edit" id={id} />;
}
