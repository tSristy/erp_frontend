import AssetDisposalForm from "@/components/forms/asset-management/AssetDisposalForm";

export default async function ViewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AssetDisposalForm key={id} mode="view" id={id} />;
}
