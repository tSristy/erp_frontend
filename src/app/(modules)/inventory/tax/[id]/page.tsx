import TaxForm from "@/components/forms/inventory/TaxForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function TaxEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <TaxForm mode="edit" id={id} />;
}
