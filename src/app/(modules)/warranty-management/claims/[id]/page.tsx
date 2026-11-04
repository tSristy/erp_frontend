import WarrantyClaimForm from "@/components/forms/warranty-management/WarrantyClaimForm";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string | string[] }>;
};

export default async function WarrantyClaimDetailsPage({
  params,
  searchParams,
}: PageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const mode = query.mode === "view" ? "view" : "edit";
  return <WarrantyClaimForm key={`${mode}:${id}`} mode={mode} id={id} />;
}
