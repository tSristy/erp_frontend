import AssetCategoryForm from "@/components/forms/asset-management/AssetCategoryForm";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string | string[] }>;
};

export default async function AssetCategoryDetailsPage({ params, searchParams }: PageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const mode = query.mode === "view" ? "view" : "edit";
  return <AssetCategoryForm key={mode + ":" + id} mode={mode} id={id} />;
}
