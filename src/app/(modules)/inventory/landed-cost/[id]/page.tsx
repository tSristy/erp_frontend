import LandedCostForm from "@/components/forms/inventory/LandedCostForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function LandedCostEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <LandedCostForm mode="edit" id={id} />;
}
