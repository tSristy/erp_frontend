import AssetDepreciationForm from "@/components/forms/asset-management/AssetDepreciationForm";

export default async function ViewDepreciationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AssetDepreciationForm key={id} mode="view" id={id} />;
}
