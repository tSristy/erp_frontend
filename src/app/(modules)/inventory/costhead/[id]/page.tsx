import CostHeadForm from "@/components/forms/inventory/CostHeadForm";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ mode?: string }>;
};

export default async function CostHeadManagePage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const mode = resolvedSearchParams.mode === "view" ? "view" : "edit";

  return <CostHeadForm key={`${mode}:${id}`} mode={mode} id={id} />;
}
