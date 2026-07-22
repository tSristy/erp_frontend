import SalesQuotationForm from "@/components/forms/sales/SalesQuotationForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function SalesQuotationEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <SalesQuotationForm mode="edit" id={id} />;
}
