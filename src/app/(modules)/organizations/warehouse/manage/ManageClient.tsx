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
  accountOptions,
  branchRecords,
  warehouseCategories,
  warehouseRecords,
  warehouseTypes,
  type ManageMode,
  type WarehouseRecord,
} from "../../_data/entities";

const initialState: WarehouseRecord = {
  id: 0,
  code: "",
  name: "",
  shortName: "",
  type: "",
  warehouseCategory: "",
  displayOrder: "",
  active: true,
  defaultWarehouse: false,
  allowNegativeStock: false,
  batchManaged: false,
  serialManaged: false,
  binManaged: true,
  quarantineEnabled: false,
  contactPerson: "",
  email: "",
  phone: "",
  country: "",
  city: "",
  zipCode: "",
  address: "",
  latitude: "",
  longitude: "",
  effectiveFrom: "",
  effectiveTo: "",
  remarks: "",
  branch: "",
  inventoryAccount: "",
  cogsAccount: "",
  salesRevenueAccount: "",
  salesReturnAccount: "",
  wipAccount: "",
};

export default function WarehouseManageClient({
  mode,
  recordId,
}: {
  mode: ManageMode;
  recordId: number | null;
}) {
  const isViewMode = mode === "view";
  const branchOptions = branchRecords.map((branch) => branch.name);

  const selectedRecord = useMemo(
    () => warehouseRecords.find((record) => record.id === recordId),
    [recordId]
  );

  const [formData, setFormData] = useState<WarehouseRecord>(() =>
    selectedRecord ? { ...selectedRecord } : { ...initialState }
  );

  const updateField = <K extends keyof WarehouseRecord>(
    key: K,
    value: WarehouseRecord[K]
  ) => {
    setFormData((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    console.log(`Saving warehouse form in ${mode} mode`, formData);
  };

  const title =
    mode === "create" ? "Create Warehouse" : mode === "edit" ? "Edit Warehouse" : "View Warehouse";

  return (
    <FormShell
      formId="organization-warehouse-form"
      title={title}
      subtitle="Organization warehouse profile management"
      onSubmit={handleSubmit}
      showSave={!isViewMode}
      sidebar={
        <>
          <SidebarCard title="Warehouse Controls">
            <ToggleField title="Active" description="Use this warehouse in active inventory workflows." checked={formData.active} onChange={(checked) => updateField("active", checked)} accent="emerald" disabled={isViewMode} />
            <ToggleField title="Default Warehouse" description="Treat this as the default warehouse for stock operations." checked={formData.defaultWarehouse} onChange={(checked) => updateField("defaultWarehouse", checked)} disabled={isViewMode} />
            <ToggleField title="Allow Negative Stock" description="Permit transactions when stock falls below zero." checked={formData.allowNegativeStock} onChange={(checked) => updateField("allowNegativeStock", checked)} accent="red" disabled={isViewMode} />
            <ToggleField title="Quarantine Enabled" description="Activate quarantine handling inside this warehouse." checked={formData.quarantineEnabled} onChange={(checked) => updateField("quarantineEnabled", checked)} accent="red" disabled={isViewMode} />
          </SidebarCard>

          <SidebarCard title="Inventory Handling">
            <ToggleField title="Batch Managed" description="Track batches for stock movements." checked={formData.batchManaged} onChange={(checked) => updateField("batchManaged", checked)} disabled={isViewMode} />
            <ToggleField title="Serial Managed" description="Track serial numbers for items in this warehouse." checked={formData.serialManaged} onChange={(checked) => updateField("serialManaged", checked)} disabled={isViewMode} />
            <ToggleField title="Bin Managed" description="Enable bin-level storage management." checked={formData.binManaged} onChange={(checked) => updateField("binManaged", checked)} disabled={isViewMode} />
          </SidebarCard>

          <SidebarCard title="Quick View">
            <MetaItem label="Mode" value={mode.toUpperCase()} />
            <MetaItem label="Record ID" value={formData.id ? String(formData.id) : "New"} />
            <MetaItem label="Branch" value={formData.branch || "Not selected"} />
            <MetaItem label="Locations" value="Managed after warehouse save" />
          </SidebarCard>
        </>
      }
    >
      <FormSection title="Warehouse Profile" description="Core identity and classification fields.">
        <FieldGrid>
          <TextField label="Code" value={formData.code} onChange={(value) => updateField("code", value)} placeholder="WH-001" disabled={isViewMode} />
          <SelectField label="Branch" value={formData.branch} onChange={(value) => updateField("branch", value)} options={branchOptions} placeholder="Select branch" disabled={isViewMode} />
          <TextField label="Name" value={formData.name} onChange={(value) => updateField("name", value)} placeholder="Central Warehouse" disabled={isViewMode} />
          <TextField label="Short Name" value={formData.shortName} onChange={(value) => updateField("shortName", value)} placeholder="CWH" disabled={isViewMode} />
          <SelectField label="Warehouse Type" value={formData.type} onChange={(value) => updateField("type", value)} options={warehouseTypes} placeholder="Select type" disabled={isViewMode} />
          <SelectField label="Warehouse Category" value={formData.warehouseCategory} onChange={(value) => updateField("warehouseCategory", value)} options={warehouseCategories} placeholder="Select category" disabled={isViewMode} />
          <TextField label="Display Order" type="number" value={formData.displayOrder} onChange={(value) => updateField("displayOrder", value)} placeholder="1" disabled={isViewMode} />
        </FieldGrid>
      </FormSection>

      <FormSection title="Contact and Address" description="Operational contact, address, and coordinates.">
        <FieldGrid>
          <TextField label="Contact Person" value={formData.contactPerson} onChange={(value) => updateField("contactPerson", value)} placeholder="Warehouse Manager" disabled={isViewMode} />
          <TextField label="Email" type="email" value={formData.email} onChange={(value) => updateField("email", value)} placeholder="warehouse@company.com" disabled={isViewMode} />
          <TextField label="Phone" type="tel" value={formData.phone} onChange={(value) => updateField("phone", value)} placeholder="+880 2 000000" disabled={isViewMode} />
          <TextField label="Country" value={formData.country} onChange={(value) => updateField("country", value)} placeholder="Bangladesh" disabled={isViewMode} />
          <TextField label="City" value={formData.city} onChange={(value) => updateField("city", value)} placeholder="Dhaka" disabled={isViewMode} />
          <TextField label="Zip Code" value={formData.zipCode} onChange={(value) => updateField("zipCode", value)} placeholder="1207" disabled={isViewMode} />
          <TextField label="Latitude" type="number" value={formData.latitude} onChange={(value) => updateField("latitude", value)} placeholder="23.8103" disabled={isViewMode} />
          <TextField label="Longitude" type="number" value={formData.longitude} onChange={(value) => updateField("longitude", value)} placeholder="90.4125" disabled={isViewMode} />
          <FullWidthField>
            <TextAreaField label="Address" value={formData.address} onChange={(value) => updateField("address", value)} placeholder="Warehouse address" disabled={isViewMode} />
          </FullWidthField>
        </FieldGrid>
      </FormSection>

      <FormSection title="Dates and Accounting" description="Effective dates, remarks, and account mappings.">
        <FieldGrid>
          <TextField label="Effective From" type="date" value={formData.effectiveFrom} onChange={(value) => updateField("effectiveFrom", value)} disabled={isViewMode} />
          <TextField label="Effective To" type="date" value={formData.effectiveTo} onChange={(value) => updateField("effectiveTo", value)} disabled={isViewMode} />
          <SelectField label="Inventory Account" value={formData.inventoryAccount} onChange={(value) => updateField("inventoryAccount", value)} options={accountOptions} placeholder="Select inventory account" disabled={isViewMode} />
          <SelectField label="COGS Account" value={formData.cogsAccount} onChange={(value) => updateField("cogsAccount", value)} options={accountOptions} placeholder="Select COGS account" disabled={isViewMode} />
          <SelectField label="Sales Revenue Account" value={formData.salesRevenueAccount} onChange={(value) => updateField("salesRevenueAccount", value)} options={accountOptions} placeholder="Select revenue account" disabled={isViewMode} />
          <SelectField label="Sales Return Account" value={formData.salesReturnAccount} onChange={(value) => updateField("salesReturnAccount", value)} options={accountOptions} placeholder="Select sales return account" disabled={isViewMode} />
          <SelectField label="WIP Account" value={formData.wipAccount} onChange={(value) => updateField("wipAccount", value)} options={accountOptions} placeholder="Select WIP account" disabled={isViewMode} />
          <div />
          <FullWidthField>
            <TextAreaField label="Remarks" value={formData.remarks} onChange={(value) => updateField("remarks", value)} placeholder="Additional warehouse notes" disabled={isViewMode} />
          </FullWidthField>
        </FieldGrid>
      </FormSection>
    </FormShell>
  );
}
