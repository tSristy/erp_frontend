import WarrantyReplacementForm from "@/components/forms/warranty-management/WarrantyReplacementForm";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string | string[] }>;
};

export default async function WarrantyReplacementDetailsPage({
  params,
  searchParams,
}: PageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const mode = query.mode === "view" ? "view" : "edit";
  return <WarrantyReplacementForm key={`${mode}:${id}`} mode={mode} id={id} />;
}
