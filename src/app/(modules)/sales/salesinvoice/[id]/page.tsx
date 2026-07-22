import SalesInvoiceForm from "@/components/forms/sales/SalesInvoiceForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function SalesInvoiceEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <SalesInvoiceForm mode="edit" id={id} />;
}
