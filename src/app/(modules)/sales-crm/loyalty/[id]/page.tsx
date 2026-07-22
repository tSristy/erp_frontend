import LoyaltyForm from "@/components/forms/sales-crm/LoyaltyForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function LoyaltyEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <LoyaltyForm mode="edit" id={id} />;
}
