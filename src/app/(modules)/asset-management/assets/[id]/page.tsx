import FixedAssetForm from "@/components/forms/asset-management/FixedAssetForm";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string | string[] }>;
};

export default async function FixedAssetDetailsPage({ params, searchParams }: PageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const mode = query.mode === "view" ? "view" : "edit";
  return <FixedAssetForm key={mode + ":" + id} mode={mode} id={id} />;
}
