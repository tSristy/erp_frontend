import LandedCostForm from "@/components/forms/inventory/LandedCostForm";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ mode?: string }>;
};

export default async function LandedCostManagePage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const mode = resolvedSearchParams.mode === "view" ? "view" : "edit";

  return <LandedCostForm key={`${mode}:${id}`} mode={mode} id={id} />;
}
