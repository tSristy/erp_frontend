import SalesInvoiceForm from "@/components/forms/sales/SalesInvoiceForm";

type SalesInvoiceDetailsPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
};

export default async function SalesInvoiceDetailsPage({
  params,
  searchParams,
}: SalesInvoiceDetailsPageProps) {
  const { id } = await params;
  const { mode } = await searchParams;

  return (
    <SalesInvoiceForm
      key={`${mode === "view" ? "view" : "edit"}:${id}`}
      mode={mode === "view" ? "view" : "edit"}
      id={id}
    />
  );
}
