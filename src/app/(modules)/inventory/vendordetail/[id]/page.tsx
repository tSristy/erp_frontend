import VendorDetailForm from "@/components/forms/inventory/VendorDetailForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function VendorDetailEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <VendorDetailForm mode="edit" id={id} />;
}
