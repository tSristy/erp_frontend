import AssetTransferForm from "@/components/forms/asset-management/AssetTransferForm";

export default async function ViewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AssetTransferForm key={id} mode="view" id={id} />;
}
