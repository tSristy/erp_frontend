import SalesQuotationForm from "@/components/forms/sales/SalesQuotationForm";

type SalesQuotationDetailsPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
};

export default async function SalesQuotationDetailsPage({
  params,
  searchParams,
}: SalesQuotationDetailsPageProps) {
  const { id } = await params;
  const { mode } = await searchParams;

  return (
    <SalesQuotationForm
      key={`${mode === "view" ? "view" : "edit"}:${id}`}
      mode={mode === "view" ? "view" : "edit"}
      id={id}
    />
  );
}
