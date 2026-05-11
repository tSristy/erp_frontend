"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  FieldGrid,
  FormSection,
  FormShell,
  FullWidthField,
  MetaItem,
  SelectField,
  SidebarCard,
  TextAreaField,
  TextField,
  ToggleField,
} from "../../_components/FormScaffold";
import {
  branchRecords,
  companyRecords,
  type BranchRecord,
  type ManageMode,
} from "../../_data/entities";

const initialState: BranchRecord = {
  id: 0,
  code: "",
  name: "",
  shortName: "",
  branchType: "",
  email: "",
  phone: "",
  country: "",
  city: "",
  zipCode: "",
  address: "",
  active: true,
  headOffice: false,
  company: "",
};

export default function BranchManageClient({
  mode,
  recordId,
}: {
  mode: ManageMode;
  recordId: number | null;
}) {
  const isViewMode = mode === "view";
  const companyOptions = companyRecords.map((company) => company.name);

  const selectedRecord = useMemo(
    () => branchRecords.find((record) => record.id === recordId),
    [recordId]
  );

  const [formData, setFormData] = useState<BranchRecord>(() =>
    selectedRecord ? { ...selectedRecord } : { ...initialState }
  );

  const updateField = <K extends keyof BranchRecord>(
    key: K,
    value: BranchRecord[K]
  ) => {
    setFormData((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    console.log(`Saving branch form in ${mode} mode`, formData);
  };

  const title =
    mode === "create" ? "Create Branch" : mode === "edit" ? "Edit Branch" : "View Branch";

  return (
    <FormShell
      formId="organization-branch-form"
      title={title}
      subtitle="Organization branch profile management"
      onSubmit={handleSubmit}
      showSave={!isViewMode}
      sidebar={
        <>
          <SidebarCard title="Branch Flags">
            <ToggleField title="Active" description="Keep this branch available in daily operations." checked={formData.active} onChange={(checked) => updateField("active", checked)} accent="emerald" disabled={isViewMode} />
            <ToggleField title="Head Office" description="Mark this branch as the head office for the selected company." checked={formData.headOffice} onChange={(checked) => updateField("headOffice", checked)} disabled={isViewMode} />
          </SidebarCard>

          <SidebarCard title="Assignment">
            <MetaItem label="Mode" value={mode.toUpperCase()} />
            <MetaItem label="Record ID" value={formData.id ? String(formData.id) : "New"} />
            <MetaItem label="Company" value={formData.company || "Not selected"} />
          </SidebarCard>
        </>
      }
    >
      <FormSection title="Branch Profile" description="Primary identity and company ownership fields.">
        <FieldGrid>
          <TextField label="Code" value={formData.code} onChange={(value) => updateField("code", value)} placeholder="BR-001" disabled={isViewMode} />
          <SelectField label="Company" value={formData.company} onChange={(value) => updateField("company", value)} options={companyOptions} placeholder="Select company" disabled={isViewMode} />
          <TextField label="Name" value={formData.name} onChange={(value) => updateField("name", value)} placeholder="Dhaka Branch" disabled={isViewMode} />
          <TextField label="Short Name" value={formData.shortName} onChange={(value) => updateField("shortName", value)} placeholder="DHK" disabled={isViewMode} />
          <TextField label="Branch Type" value={formData.branchType} onChange={(value) => updateField("branchType", value)} placeholder="Regional Office" disabled={isViewMode} />
          <TextField label="Email" type="email" value={formData.email} onChange={(value) => updateField("email", value)} placeholder="branch@company.com" disabled={isViewMode} />
          <TextField label="Phone" type="tel" value={formData.phone} onChange={(value) => updateField("phone", value)} placeholder="+880 2 000000" disabled={isViewMode} />
        </FieldGrid>
      </FormSection>

      <FormSection title="Branch Address" description="Location fields explicitly mentioned for branches.">
        <FieldGrid>
          <TextField label="Country" value={formData.country} onChange={(value) => updateField("country", value)} placeholder="Bangladesh" disabled={isViewMode} />
          <TextField label="City" value={formData.city} onChange={(value) => updateField("city", value)} placeholder="Dhaka" disabled={isViewMode} />
          <TextField label="Zip Code" value={formData.zipCode} onChange={(value) => updateField("zipCode", value)} placeholder="1207" disabled={isViewMode} />
          <div />
          <FullWidthField>
            <TextAreaField label="Address" value={formData.address} onChange={(value) => updateField("address", value)} placeholder="Branch address" disabled={isViewMode} />
          </FullWidthField>
        </FieldGrid>
      </FormSection>
    </FormShell>
  );
}
