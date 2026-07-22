import OpportunitiesForm from "@/components/forms/sales-crm/OpportunitiesForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function OpportunitiesEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <OpportunitiesForm mode="edit" id={id} />;
}
