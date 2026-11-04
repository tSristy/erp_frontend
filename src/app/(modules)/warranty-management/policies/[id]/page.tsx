import WarrantyPolicyForm from "@/components/forms/warranty-management/WarrantyPolicyForm";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string | string[] }>;
};

export default async function WarrantyPolicyDetailsPage({
  params,
  searchParams,
}: PageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const mode = query.mode === "view" ? "view" : "edit";
  return <WarrantyPolicyForm key={`${mode}:${id}`} mode={mode} id={id} />;
}
