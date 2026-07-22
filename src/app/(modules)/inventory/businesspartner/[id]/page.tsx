import BusinessPartnerForm from "@/components/forms/inventory/BusinessPartnerForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function BusinessPartnerEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <BusinessPartnerForm mode="edit" id={id} />;
}
