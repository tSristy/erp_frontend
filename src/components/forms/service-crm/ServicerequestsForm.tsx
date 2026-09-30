"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Settings2, Undo2, Wrench, UserPlus, MapPin } from "lucide-react";
import type { ServiceRequestFormData } from "@/types/service-crm/service-request";
import type { RegisteredProductRecord } from "@/types/service-crm/registered-product";
import { createServiceRequest, getServiceRequestById, updateServiceRequest } from "@/services/service-crm/service-request-service";
import { fetchRegisteredProducts } from "@/services/service-crm/registered-product-service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";

const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses = "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

type ServiceRequestsFormProps = {
  mode?: "create" | "edit";
  id?: string | null;
};

export default function ServicerequestsForm({
  mode = "create",
  id = null,
}: ServiceRequestsFormProps) {
  const router = useRouter();
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState({
    registeredProductId: "",
    customerId: "",
    issueDescription: "",
    priority: "MEDIUM",
    status: "OPEN",
    resolutionNotes: "",
    assignedTechnicianId: "",
    serviceLocationType: "IN_SHOP",
    serviceAddress: "",
  });

  const [quickCreate, setQuickCreate] = useState({
    enabled: false,
    customerName: "",
    customerPhone: "",
    productSerialNumber: "",
    productName: "",
    productBrand: "",
  });

  const [customerOptions, setCustomerOptions] = useState<
    { value: string; label: string; }[]
  >([]);
  const [allRegisteredProducts, setAllRegisteredProducts] = useState<
    RegisteredProductRecord[]
  >([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingRecord, setLoadingRecord] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadOptions() {
      try {
        const [partners, products] = await Promise.all([
          fetchBusinessPartnerOptions(),
          fetchRegisteredProducts(),
        ]);
        if (!cancelled) {
          setCustomerOptions(partners);
          setAllRegisteredProducts(products);
        }
      } catch (err) {
        console.error("Failed to load options", err);
      } finally {
        if (!cancelled) setLoadingOptions(false);
      }
    }
    void loadOptions();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadRecord() {
      if (!isEditMode || !id) {
        setLoadingRecord(false);
        return;
      }
      try {
        setLoadingRecord(true);
        const record = await getServiceRequestById(id);
        if (!cancelled) {
          setFormData({
<<<<<<< HEAD
            registeredProductId:
              (record.registeredProductId ?? record.registeredProduct?.id) == null
                ? ""
                : String(
                  record.registeredProductId ?? record.registeredProduct?.id,
                ),
            customerId:
              (record.customerId ?? record.customer?.id) == null
                ? ""
                : String(record.customerId ?? record.customer?.id),
=======
            registeredProductId: (record.registeredProductId ?? record.registeredProduct?.id) == null ? "" : String(record.registeredProductId ?? record.registeredProduct?.id),
            customerId: (record.customerId ?? record.customer?.id) == null ? "" : String(record.customerId ?? record.customer?.id),
>>>>>>> b428d9b5d6a4ed22c6b2af839a7e39c598e1d27e
            issueDescription: record.issueDescription || "",
            priority: record.priority || "MEDIUM",
            status: record.status || "OPEN",
            resolutionNotes: record.resolutionNotes || "",
            assignedTechnicianId: record.assignedTechnicianId == null ? "" : String(record.assignedTechnicianId),
            serviceLocationType: record.serviceLocationType || "IN_SHOP",
            serviceAddress: record.serviceAddress || "",
          });
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load service request.");
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    }
    void loadRecord();
    return () => { cancelled = true; };
  }, [id, isEditMode]);

  const filteredProducts = useMemo(
<<<<<<< HEAD
    () =>
      formData.customerId
        ? allRegisteredProducts.filter(
          (product) =>
            String(product.customerId) === String(formData.customerId),
        )
        : allRegisteredProducts,
    [allRegisteredProducts, formData.customerId],
=======
    () => formData.customerId ? allRegisteredProducts.filter((p) => String(p.customerId) === String(formData.customerId)) : allRegisteredProducts,
    [allRegisteredProducts, formData.customerId]
>>>>>>> b428d9b5d6a4ed22c6b2af839a7e39c598e1d27e
  );

  useEffect(() => {
    if (formData.customerId && formData.registeredProductId && !loadingRecord && !quickCreate.enabled) {
      const valid = filteredProducts.some((p) => String(p.id) === String(formData.registeredProductId));
      if (!valid) {
        setFormData((prev) => ({ ...prev, registeredProductId: "" }));
      }
    }
  }, [filteredProducts, formData.customerId, formData.registeredProductId, loadingRecord, quickCreate.enabled]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleQuickCreateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuickCreate((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSave = async () => {
    if (!formData.issueDescription.trim()) {
      setError("Issue Description is required");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      let finalCustomerId = formData.customerId ? Number(formData.customerId) : null;
      let finalRegisteredProductId = formData.registeredProductId ? Number(formData.registeredProductId) : null;

      if (quickCreate.enabled) {
        if (!quickCreate.customerName.trim() || !quickCreate.productSerialNumber.trim()) {
          throw new Error("Customer Name and Product Serial Number are required for quick create.");
        }
        
        // 1. Create Business Partner
        const bpResult = await createBusinessPartner({
          name: quickCreate.customerName,
          phone: quickCreate.customerPhone,
          partnerType: "CUSTOMER",
          active: true,
        });
        finalCustomerId = Number(bpResult.id);

        // 2. Create Registered Product
        const rpResult = await createRegisteredProduct({
          customerId: finalCustomerId,
          serialNumber: quickCreate.productSerialNumber,
          productName: quickCreate.productName,
          brand: quickCreate.productBrand,
          purchaseDate: new Date().toISOString().split("T")[0],
          status: "ACTIVE",
          attributes: {}
        } as any);
        finalRegisteredProductId = Number(rpResult.id);
      }

      const payload: ServiceRequestFormData = {
        registeredProductId: finalRegisteredProductId,
        customerId: finalCustomerId,
        issueDescription: formData.issueDescription,
        priority: formData.priority as any,
        status: formData.status as any,
        resolutionNotes: formData.resolutionNotes,
        assignedTechnicianId: formData.assignedTechnicianId ? Number(formData.assignedTechnicianId) : null,
        serviceLocationType: formData.serviceLocationType as any,
        serviceAddress: formData.serviceAddress,
      };

      if (isEditMode && id) {
        await updateServiceRequest(id, payload);
      } else {
        await createServiceRequest(payload);
      }

      router.push("/service-crm/servicerequests");
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Failed to save service request.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 flex items-center justify-between bg-slate-50/80 backdrop-blur-md py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {isEditMode ? "Edit Service Request" : "Create Service Request"}
          </h1>
          <p className="text-xs font-medium text-slate-500">Service CRM · Service Request</p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.push("/service-crm/servicerequests")} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-200">
            <Undo2 size={16} /> Discard
          </button>
          <button type="button" onClick={() => void handleSave()} disabled={isSubmitting || loadingRecord} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white hover:bg-blue-700 disabled:opacity-70">
            {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {isSubmitting ? "Saving..." : isEditMode ? "Update now" : "Save now"}
          </button>
        </div>
      </div>

      {error && <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{error}</div>}

      {loadingRecord ? (
        <div className="py-20 text-center text-sm text-slate-400">Loading service request...</div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-8">
            <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
              <div className="mb-8 flex items-center justify-between border-b border-slate-50 pb-4">
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><Wrench size={18} /></div>
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Service Information</h3>
                    <p className="text-xs text-slate-500">Select the customer and product, then record the issue.</p>
                  </div>
                </div>
                {!isEditMode && (
                  <button
                    type="button"
                    onClick={() => setQuickCreate((p) => ({ ...p, enabled: !p.enabled }))}
                    className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold uppercase transition-all ${quickCreate.enabled ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                  >
                    <UserPlus size={14} />
                    {quickCreate.enabled ? "Cancel Quick Create" : "Quick Walk-In"}
                  </button>
                )}
              </div>

              {quickCreate.enabled ? (
                <div className="mb-8 rounded-xl border border-amber-200 bg-amber-50 p-5">
                  <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-amber-800">Quick Create: Walk-In Customer & Product</h4>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1 text-xs font-bold text-amber-800">Customer Name *</label>
                      <input type="text" name="customerName" value={quickCreate.customerName} onChange={handleQuickCreateChange} className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400" placeholder="e.g. John Doe" />
                    </div>
                    <div>
                      <label className="mb-1 text-xs font-bold text-amber-800">Phone</label>
                      <input type="text" name="customerPhone" value={quickCreate.customerPhone} onChange={handleQuickCreateChange} className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400" placeholder="e.g. 017..." />
                    </div>
                    <div>
                      <label className="mb-1 text-xs font-bold text-amber-800">Serial Number *</label>
                      <input type="text" name="productSerialNumber" value={quickCreate.productSerialNumber} onChange={handleQuickCreateChange} className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400" placeholder="Device Serial No" />
                    </div>
                    <div className="col-span-2 md:col-span-1">
                      <label className="mb-1 text-xs font-bold text-amber-800">Product Name / Model</label>
                      <input type="text" name="productName" value={quickCreate.productName} onChange={handleQuickCreateChange} className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400" placeholder="e.g. Fridge Model XYZ" />
                    </div>
                    <div>
                      <label className="mb-1 text-xs font-bold text-amber-800">Brand</label>
                      <input type="text" name="productBrand" value={quickCreate.productBrand} onChange={handleQuickCreateChange} className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400" placeholder="e.g. LG" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 mb-6">
                  <div>
                    <label className={labelClasses}>Customer</label>
                    <SearchableSelect
                      options={customerOptions}
                      value={formData.customerId}
                      onChange={(val) => setFormData((p) => ({ ...p, customerId: val }))}
                      placeholder="Search Customer..."
                      disabled={loadingOptions}
                    />
                  </div>
                  <div>
                    <label className={labelClasses}>Registered Product</label>
                    <SearchableSelect
                      options={filteredProducts.map(p => ({ value: String(p.id), label: `${p.serialNumber} - ${p.brand || "Unknown"} ${p.productName || (p.productId ? "Product ID " + p.productId : "Appliance")}` }))}
                      value={formData.registeredProductId}
                      onChange={(val) => setFormData((p) => ({ ...p, registeredProductId: val }))}
                      placeholder="Search Product..."
                      disabled={loadingOptions || (!formData.customerId && allRegisteredProducts.length > 0)}
                    />
                    {!formData.customerId && <span className="mt-1 block text-[10px] text-slate-400">Please select a customer first</span>}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-6">
                <div>
                  <label className={labelClasses}>Issue Description *</label>
                  <textarea name="issueDescription" value={formData.issueDescription} onChange={handleChange} rows={4} className={inputClasses} placeholder="Describe the issue in detail..." />
                </div>
                <div>
                  <label className={labelClasses}>Resolution Notes</label>
                  <textarea name="resolutionNotes" value={formData.resolutionNotes} onChange={handleChange} rows={3} className={inputClasses} placeholder="Notes on how the issue was resolved..." />
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
               <div className="mb-6 flex items-center gap-2 border-b border-slate-50 pb-4">
                <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600"><MapPin size={18} /></div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Service Location</h3>
                  <p className="text-xs text-slate-500">Where will this service take place?</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
<<<<<<< HEAD
                  <label className={labelClasses}>Customer</label>
                  <SearchableSelect
                    name="customerId"
                    value={formData.customerId}
                    onChange={handleChange}
                    disabled={loadingOptions}
                    className={inputClasses}
                  >
                    <option value="">Select Customer...</option>
                    {customerOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </SearchableSelect>
                </div>

                <div>
                  <label className={labelClasses}>Registered Product</label>
                  <SearchableSelect
                    name="registeredProductId"
                    value={formData.registeredProductId}
                    onChange={handleChange}
                    disabled={
                      loadingOptions ||
                      (!formData.customerId && allRegisteredProducts.length > 0)
                    }
                    className={inputClasses}
                  >
                    <option value="">Select Product...</option>
                    {filteredProducts.map((product) => (
                      <option key={product.id} value={String(product.id)}>
                        {product.serialNumber} (Product ID: {product.productId})
                      </option>
                    ))}
                  </SearchableSelect>

                  {!formData.customerId && (
                    <span className="mt-1 block text-[10px] text-slate-400">
                      Please select a customer first
                    </span>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className={labelClasses}>Issue Description</label>
                  <textarea
                    name="issueDescription"
                    value={formData.issueDescription}
                    onChange={handleChange}
                    rows={4}
                    className={inputClasses}
                    placeholder="Describe the issue in detail..."
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={labelClasses}>Resolution Notes</label>
                  <textarea
                    name="resolutionNotes"
                    value={formData.resolutionNotes}
                    onChange={handleChange}
                    rows={4}
                    className={inputClasses}
                    placeholder="Notes on how the issue was resolved..."
                  />
                </div>
=======
                  <label className={labelClasses}>Location Type</label>
                  <select name="serviceLocationType" value={formData.serviceLocationType} onChange={handleChange} className={inputClasses}>
                    <option value="IN_SHOP">In-Shop (Brought to Center)</option>
                    <option value="ON_SITE">On-Site (Customer Location)</option>
                    <option value="REMOTE">Remote Support (Phone/Online)</option>
                  </select>
                </div>
                {formData.serviceLocationType === "ON_SITE" && (
                  <div>
                    <label className={labelClasses}>Service Address</label>
                    <textarea name="serviceAddress" value={formData.serviceAddress} onChange={handleChange} rows={2} className={inputClasses} placeholder="Enter the exact address for the technician..." />
                  </div>
                )}
>>>>>>> b428d9b5d6a4ed22c6b2af839a7e39c598e1d27e
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4">
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <Settings2 size={18} className="text-accent-blue" />
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Request Setup</h3>
              </div>
              <p className="mb-5 text-xs leading-relaxed text-slate-500">Set priority, workflow status and technician assignment.</p>
              <div className="space-y-5">
                <div>
                  <label className={labelClasses}>Priority</label>
                  <select name="priority" value={formData.priority} onChange={handleChange} className={inputClasses}>
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>
                <div>
                  <label className={labelClasses}>Status</label>
                  <select name="status" value={formData.status} onChange={handleChange} className={inputClasses}>
                    <option value="OPEN">Open</option>
                    <option value="DIAGNOSIS">Diagnosis</option>
                    <option value="PENDING_ESTIMATE">Pending Estimate</option>
                    <option value="WAITING_APPROVAL">Waiting Approval</option>
                    <option value="APPROVED">Approved</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="WAITING_PARTS">Waiting Parts</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </div>
                <div>
                  <label className={labelClasses}>Assigned Technician ID</label>
                  <input type="number" name="assignedTechnicianId" value={formData.assignedTechnicianId} onChange={handleChange} className={inputClasses} placeholder="Technician ID" />
                </div>
              </div>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}
