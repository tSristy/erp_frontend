import VendorDetailForm from "@/components/forms/inventory/VendorDetailForm";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ mode?: string }>;
};

export default async function VendorDetailManagePage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const mode = resolvedSearchParams.mode === "view" ? "view" : "edit";

  return <VendorDetailForm key={`${mode}:${id}`} mode={mode} id={id} />;
}
