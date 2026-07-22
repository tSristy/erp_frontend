import BillofmaterialsForm from "@/components/forms/manufacturing/BillofmaterialsForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function BillofmaterialsEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <BillofmaterialsForm mode="edit" id={id} />;
}
