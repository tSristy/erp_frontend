import CostHeadForm from "@/components/forms/inventory/CostHeadForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function CostHeadEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <CostHeadForm mode="edit" id={id} />;
}
