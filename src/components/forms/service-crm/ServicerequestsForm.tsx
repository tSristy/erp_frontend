"use client";

import SearchableSelect from "@/components/ui/SearchableSelect";
import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Settings2, Undo2, Wrench, UserPlus, MapPin, Car, Receipt } from "lucide-react";
import type { ServiceRequestFormData } from "@/types/service-crm/service-request";
import type { RegisteredProductRecord } from "@/types/service-crm/registered-product";
import { createServiceRequest, getServiceRequestById, updateServiceRequest, generateServiceRequestBill } from "@/services/service-crm/service-request-service";
import { fetchRegisteredProducts, createRegisteredProduct } from "@/services/service-crm/registered-product-service";
import { fetchBusinessPartnerOptions, createBusinessPartner } from "@/services/inventory/business-partner-service";
import { fetchProductOptions, getProductById } from "@/services/inventory/product-service";

const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses = "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

type ServiceRequestsFormProps = {
  mode?: "create" | "edit" | "view";
  id?: string | null;
};

type SelectOption = {
  value: string;
  label: string;
  sku?: string;
};

function formatVariantOptions(variants: any[]): SelectOption[] {
  return (variants || []).map((v: any) => {
    let attrLabel = "";
    try {
      if (v.attributesJson && v.attributesJson !== "null") {
        const parsed = typeof v.attributesJson === "string" ? JSON.parse(v.attributesJson) : v.attributesJson;
        if (parsed && typeof parsed === "object" && Object.keys(parsed).length > 0) {
          attrLabel = Object.entries(parsed)
            .filter(([, val]) => val !== null && val !== undefined && val !== "")
            .map(([k, val]) => `${k}: ${val}`)
            .join(", ");
        } else if (parsed && typeof parsed !== "object" && String(parsed) !== "null") {
          attrLabel = String(parsed);
        }
      }
    } catch {
      if (v.attributesJson && v.attributesJson !== "null") {
        attrLabel = String(v.attributesJson);
      }
    }
    const label = attrLabel ? `${v.sku || v.id} (${attrLabel})` : v.sku || String(v.id);
    return {
      value: String(v.id),
      label,
      sku: v.sku || "",
    };
  });
}

export default function ServicerequestsForm({
  mode = "create",
  id = null,
}: ServiceRequestsFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode !== "create";

  const [formData, setFormData] = useState({
    customerId: "",
    productId: "",
    variantId: "",
    variantSku: "",
    registeredProductId: "",
    issueDescription: "",
    priority: "MEDIUM",
    status: "OPEN",
    resolutionNotes: "",
    serviceLocationType: "IN_SHOP",
    serviceAddress: "",
    registrationNumber: "",
    odometerReading: "",
    nextServiceMileage: "",
    fuelLevel: "N/A",
    intakeConditionNotes: "",
    warrantyCovered: false,
    salesInvoiceId: "",
    salesInvoiceNo: "",
  });
  const [isGeneratingBill, setIsGeneratingBill] = useState(false);

  const [quickCreate, setQuickCreate] = useState({
    enabled: false,
    customerName: "",
    customerPhone: "",
    productSerialNumber: "",
    productName: "",
    productBrand: "",
  });

  const [customerOptions, setCustomerOptions] = useState<SelectOption[]>([]);
  const [productOptions, setProductOptions] = useState<SelectOption[]>([]);
  const [allRegisteredProducts, setAllRegisteredProducts] = useState<RegisteredProductRecord[]>([]);
  const [variantsMap, setVariantsMap] = useState<Record<string, SelectOption[]>>({});
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingRecord, setLoadingRecord] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadVariantsForProduct = async (productId: string): Promise<SelectOption[]> => {
    if (!productId) return [];
    try {
      const prod = await getProductById(productId);
      const opts = prod?.variants && prod.variants.length > 0 ? formatVariantOptions(prod.variants) : [];
      setVariantsMap((prev) => ({ ...prev, [productId]: opts }));
      return opts;
    } catch (err) {
      console.error("Failed to load variants for product", productId, err);
      return [];
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function loadOptions() {
      try {
        const [customers, products, regProducts] = await Promise.all([
          fetchBusinessPartnerOptions("CUSTOMER"),
          fetchProductOptions(),
          fetchRegisteredProducts(),
        ]);
        if (!cancelled) {
          setCustomerOptions(customers);
          setProductOptions(products);
          setAllRegisteredProducts(regProducts);
        }
      } catch (err) {
        console.error("Failed to load options", err);
      } finally {
        if (!cancelled) setLoadingOptions(false);
      }
    }

    void loadOptions();

    return () => {
      cancelled = true;
    };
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
          const custId =
            (record.customerId ?? record.customer?.id) == null
              ? ""
              : String(record.customerId ?? record.customer?.id);
          const prodId =
            (record.productId ?? record.product?.id) == null
              ? ""
              : String(record.productId ?? record.product?.id);
          const varId =
            (record.variantId ?? record.variant?.id) == null
              ? ""
              : String(record.variantId ?? record.variant?.id);
          const varSku = record.variantSku ?? record.variant?.sku ?? "";
          const rpId =
            (record.registeredProductId ?? record.registeredProduct?.id) == null
              ? ""
              : String(record.registeredProductId ?? record.registeredProduct?.id);

          if (prodId) {
            await loadVariantsForProduct(prodId);
          }

          setFormData({
            customerId: custId,
            productId: prodId,
            variantId: varId,
            variantSku: varSku,
            registeredProductId: rpId,
            issueDescription: record.issueDescription || "",
            priority: record.priority || "MEDIUM",
            status: record.status || "OPEN",
            resolutionNotes: record.resolutionNotes || "",
            serviceLocationType: record.serviceLocationType || "IN_SHOP",
            serviceAddress: record.serviceAddress || "",
            registrationNumber: record.registrationNumber || "",
            odometerReading: record.odometerReading != null ? String(record.odometerReading) : "",
            nextServiceMileage: record.nextServiceMileage != null ? String(record.nextServiceMileage) : "",
            fuelLevel: record.fuelLevel || "N/A",
            intakeConditionNotes: record.intakeConditionNotes || "",
            warrantyCovered: Boolean(record.warrantyCovered),
            salesInvoiceId: record.salesInvoiceId != null ? String(record.salesInvoiceId) : "",
            salesInvoiceNo: record.salesInvoiceNo || "",
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load service request.",
          );
        }
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    }

    void loadRecord();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode]);

  const filteredProducts = useMemo(
    () =>
      formData.customerId
        ? allRegisteredProducts.filter(
            (product) =>
              String(product.customerId) === String(formData.customerId),
          )
        : allRegisteredProducts,
    [allRegisteredProducts, formData.customerId],
  );

  const productVariants = variantsMap[formData.productId] || [];
  const currentVariant = String(formData.variantId || "");
  const shouldShowVariant = productVariants.length > 0 || Boolean(currentVariant);

  const variantOptions = [...productVariants];
  if (currentVariant && !variantOptions.some((o) => o.value === currentVariant)) {
    variantOptions.unshift({
      value: currentVariant,
      label: formData.variantSku ? `${formData.variantSku} (Variant #${currentVariant})` : `Variant #${currentVariant}`,
      sku: formData.variantSku || "",
    });
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleCustomerChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newCustomerId = e.target.value;
    setFormData((prev) => ({
      ...prev,
      customerId: newCustomerId,
      registeredProductId: "",
    }));
  };

  const handleProductChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newProductId = e.target.value;
    setFormData((prev) => ({
      ...prev,
      productId: newProductId,
      variantId: "",
      variantSku: "",
    }));
    if (newProductId) {
      await loadVariantsForProduct(newProductId);
    }
  };

  const handleVariantChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newVariantId = e.target.value;
    const matched = variantOptions.find((v) => v.value === newVariantId);
    setFormData((prev) => ({
      ...prev,
      variantId: newVariantId,
      variantSku: matched?.sku || "",
    }));
  };

  const handleRegisteredProductChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const rpId = e.target.value;
    const foundRp = allRegisteredProducts.find((p) => String(p.id) === rpId);
    if (foundRp) {
      const rpProdId =
        (foundRp.productId ?? foundRp.product?.id) == null
          ? ""
          : String(foundRp.productId ?? foundRp.product?.id);
      const rpVarId =
        (foundRp.variantId ?? foundRp.variant?.id) == null
          ? ""
          : String(foundRp.variantId ?? foundRp.variant?.id);
      const rpVarSku = foundRp.variantSku ?? foundRp.variant?.sku ?? "";
      const rpCustId =
        (foundRp.customerId ?? foundRp.customer?.id) == null
          ? ""
          : String(foundRp.customerId ?? foundRp.customer?.id);

      if (rpProdId) {
        await loadVariantsForProduct(rpProdId);
      }

      const todayStr = new Date().toISOString().split("T")[0];
      const isUnderWarranty = Boolean(
        foundRp.warrantyExpiryDate && foundRp.warrantyExpiryDate >= todayStr,
      );

      setFormData((prev) => ({
        ...prev,
        registeredProductId: rpId,
        customerId: prev.customerId || rpCustId,
        productId: rpProdId || prev.productId,
        variantId: rpVarId || prev.variantId,
        variantSku: rpVarSku || prev.variantSku,
        registrationNumber: prev.registrationNumber || foundRp.serialNumber || "",
        warrantyCovered: isUnderWarranty,
      }));
    } else {
      setFormData((prev) => ({ ...prev, registeredProductId: rpId }));
    }
  };

  const handleQuickCreateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuickCreate((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSave = async () => {
    if (isViewMode) return;

    if (!formData.issueDescription.trim()) {
      setError("Issue Description is required");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      let finalCustomerId = formData.customerId ? Number(formData.customerId) : null;
      let finalRegisteredProductId = formData.registeredProductId
        ? Number(formData.registeredProductId)
        : null;

      if (quickCreate.enabled) {
        if (
          !quickCreate.customerName.trim() ||
          !quickCreate.productSerialNumber.trim()
        ) {
          throw new Error(
            "Customer Name and Product Serial Number are required for quick create.",
          );
        }

        const bpResult = await createBusinessPartner({
          name: quickCreate.customerName,
          phone: quickCreate.customerPhone,
          partnerType: "CUSTOMER",
          active: true,
        } as any);
        finalCustomerId = Number(bpResult.id);

        const rpResult = await createRegisteredProduct({
          customerId: finalCustomerId,
          serialNumber: quickCreate.productSerialNumber,
          productName: quickCreate.productName,
          brand: quickCreate.productBrand,
          purchaseDate: new Date().toISOString().split("T")[0],
          status: "ACTIVE",
          attributes: {},
        } as any);
        finalRegisteredProductId = Number(rpResult.id);
      }

      const pId = formData.productId ? Number(formData.productId) : null;
      const vId = formData.variantId ? Number(formData.variantId) : null;

      const payload: ServiceRequestFormData = {
        registeredProductId: finalRegisteredProductId,
        registeredProduct: finalRegisteredProductId
          ? { id: finalRegisteredProductId }
          : null,
        customerId: finalCustomerId,
        customer: finalCustomerId ? { id: finalCustomerId } : null,
        productId: pId,
        product: pId ? { id: pId } : null,
        variantId: vId,
        variant: vId ? { id: vId } : null,
        variantSku: formData.variantSku || undefined,
        issueDescription: formData.issueDescription,
        priority: formData.priority as any,
        status: formData.status as any,
        resolutionNotes: formData.resolutionNotes,
        serviceLocationType: formData.serviceLocationType as any,
        serviceAddress: formData.serviceAddress,
        registrationNumber: formData.registrationNumber || undefined,
        odometerReading: formData.odometerReading ? Number(formData.odometerReading) : null,
        nextServiceMileage: formData.nextServiceMileage ? Number(formData.nextServiceMileage) : null,
        fuelLevel: formData.fuelLevel || undefined,
        intakeConditionNotes: formData.intakeConditionNotes || undefined,
        warrantyCovered: formData.warrantyCovered,
      };

      if (isEditMode && id) {
        await updateServiceRequest(id, payload);
      } else {
        await createServiceRequest(payload);
      }

      router.push("/service-crm/servicerequests");
      router.refresh();
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "Failed to save service request.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGenerateBill = async () => {
    if (!id) return;
    setIsGeneratingBill(true);
    setError("");
    try {
      const invoice = await generateServiceRequestBill(id);
      if (invoice?.id) {
        router.push(`/sales/sales-invoice/${invoice.id}?mode=edit`);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate customer bill.",
      );
    } finally {
      setIsGeneratingBill(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 flex items-center justify-between bg-slate-50/80 py-10 backdrop-blur-md">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {isViewMode ? "View Service Request" : isEditMode ? "Edit Service Request" : "Create Service Request"}
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Service CRM · Service Request
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/service-crm/servicerequests")}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-200"
          >
            <Undo2 size={16} /> {isViewMode ? "Back" : "Discard"}
          </button>
          {id && (
            formData.salesInvoiceId ? (
              <button
                type="button"
                onClick={() => router.push(`/sales/sales-invoice/${formData.salesInvoiceId}?mode=view`)}
                className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold uppercase text-emerald-700 hover:bg-emerald-100"
              >
                <Receipt size={16} /> View Bill ({formData.salesInvoiceNo || `#${formData.salesInvoiceId}`})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleGenerateBill()}
                disabled={isGeneratingBill || loadingRecord}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold uppercase text-white hover:bg-emerald-700 disabled:opacity-70"
              >
                {isGeneratingBill ? <Loader2 size={16} className="animate-spin" /> : <Receipt size={16} />}
                {isGeneratingBill ? "Generating Bill..." : "Generate Customer Bill"}
              </button>
            )
          )}
          {!isViewMode && (
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={isSubmitting || loadingRecord}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white hover:bg-blue-700 disabled:opacity-70"
          >
            {isSubmitting ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {isSubmitting ? "Saving..." : isEditMode ? "Update now" : "Save now"}
          </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {error}
        </div>
      )}

      {loadingRecord ? (
        <div className="py-20 text-center text-sm text-slate-400">
          Loading service request...
        </div>
      ) : (
        <fieldset disabled={isViewMode} className="min-w-0">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
              <div className="mb-8 flex items-center justify-between border-b border-slate-50 pb-4">
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                    <Wrench size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                      Service Information
                    </h3>
                    <p className="text-xs text-slate-500">
                      Select the customer, product and variant, then record the issue.
                    </p>
                  </div>
                </div>
                {!isEditMode && (
                  <button
                    type="button"
                    onClick={() =>
                      setQuickCreate((p) => ({ ...p, enabled: !p.enabled }))
                    }
                    className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold uppercase transition-all ${
                      quickCreate.enabled
                        ? "bg-amber-100 text-amber-700"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <UserPlus size={14} />
                    {quickCreate.enabled
                      ? "Cancel Quick Create"
                      : "Quick Walk-In"}
                  </button>
                )}
              </div>

              {quickCreate.enabled ? (
                <div className="mb-8 rounded-xl border border-amber-200 bg-amber-50 p-5">
                  <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-amber-800">
                    Quick Create: Walk-In Customer & Product
                  </h4>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1 text-xs font-bold text-amber-800">
                        Customer Name *
                      </label>
                      <input
                        type="text"
                        name="customerName"
                        value={quickCreate.customerName}
                        onChange={handleQuickCreateChange}
                        className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400"
                        placeholder="e.g. John Doe"
                      />
                    </div>
                    <div>
                      <label className="mb-1 text-xs font-bold text-amber-800">
                        Phone
                      </label>
                      <input
                        type="text"
                        name="customerPhone"
                        value={quickCreate.customerPhone}
                        onChange={handleQuickCreateChange}
                        className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400"
                        placeholder="e.g. 017..."
                      />
                    </div>
                    <div>
                      <label className="mb-1 text-xs font-bold text-amber-800">
                        Serial Number *
                      </label>
                      <input
                        type="text"
                        name="productSerialNumber"
                        value={quickCreate.productSerialNumber}
                        onChange={handleQuickCreateChange}
                        className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400"
                        placeholder="Device Serial No"
                      />
                    </div>
                    <div className="col-span-2 md:col-span-1">
                      <label className="mb-1 text-xs font-bold text-amber-800">
                        Product Name / Model
                      </label>
                      <input
                        type="text"
                        name="productName"
                        value={quickCreate.productName}
                        onChange={handleQuickCreateChange}
                        className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400"
                        placeholder="e.g. Fridge Model XYZ"
                      />
                    </div>
                    <div>
                      <label className="mb-1 text-xs font-bold text-amber-800">
                        Brand
                      </label>
                      <input
                        type="text"
                        name="productBrand"
                        value={quickCreate.productBrand}
                        onChange={handleQuickCreateChange}
                        className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400"
                        placeholder="e.g. LG"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-2">
                  <SelectField
                    label="Customer"
                    name="customerId"
                    value={formData.customerId}
                    onChange={handleCustomerChange}
                    disabled={loadingOptions}
                    placeholder="Select Customer..."
                    searchable
                    options={customerOptions}
                  />

                  <SelectField
                    label="Product"
                    name="productId"
                    value={formData.productId}
                    onChange={handleProductChange}
                    disabled={loadingOptions}
                    placeholder="Select Product..."
                    searchable
                    options={productOptions}
                  />

                  {shouldShowVariant && (
                    <div className="md:col-span-2">
                      <SelectField
                        label="Variant"
                        name="variantId"
                        value={formData.variantId}
                        onChange={handleVariantChange}
                        placeholder="Select Variant..."
                        searchable={false}
                        options={variantOptions}
                      />
                    </div>
                  )}

                  <div className="md:col-span-2">
                    <SelectField
                      label="Registered Product / Serial Number (Optional)"
                      name="registeredProductId"
                      value={formData.registeredProductId}
                      onChange={handleRegisteredProductChange}
                      placeholder="Select Registered Product / Serial No..."
                      searchable={false}
                      options={filteredProducts.map((p) => ({
                        value: String(p.id),
                        label: `${p.serialNumber || "No SN"} - ${p.productName || (p.productId ? "Product #" + p.productId : "Appliance")}${p.variantSku ? ` (${p.variantSku})` : ""}`,
                      }))}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-6">
                <div>
                  <label className={labelClasses}>Issue Description *</label>
                  <textarea
                    name="issueDescription"
                    value={formData.issueDescription}
                    onChange={handleChange}
                    rows={4}
                    className={inputClasses}
                    placeholder="Describe the issue in detail..."
                  />
                </div>
                <div>
                  <label className={labelClasses}>Resolution Notes</label>
                  <textarea
                    name="resolutionNotes"
                    value={formData.resolutionNotes}
                    onChange={handleChange}
                    rows={3}
                    className={inputClasses}
                    placeholder="Notes on how the issue was resolved..."
                  />
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
              <div className="mb-6 flex items-center gap-2 border-b border-slate-50 pb-4">
                <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                  <Car size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                    Vehicle / Asset Check-In (Car & Equipment Service)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Record registration/VIN, odometer mileage, fuel level and walk-around inspection notes.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className={labelClasses}>Registration Plate / VIN / Serial</label>
                  <input
                    type="text"
                    name="registrationNumber"
                    value={formData.registrationNumber}
                    onChange={handleChange}
                    className={inputClasses}
                    placeholder="e.g. DHA-METRO-GA-12-3456 or VIN"
                  />
                </div>

                <div>
                  <label className={labelClasses}>Fuel Level at Intake</label>
                  <select
                    name="fuelLevel"
                    value={formData.fuelLevel}
                    onChange={handleChange}
                    className={inputClasses}
                  >
                    <option value="N/A">N/A (Non-Vehicle)</option>
                    <option value="EMPTY">Empty / Reserve</option>
                    <option value="QUARTER">1/4 Tank</option>
                    <option value="HALF">1/2 Tank</option>
                    <option value="THREE_QUARTERS">3/4 Tank</option>
                    <option value="FULL">Full Tank</option>
                  </select>
                </div>

                <div>
                  <label className={labelClasses}>Current Mileage / Odometer (km)</label>
                  <input
                    type="number"
                    min="0"
                    name="odometerReading"
                    value={formData.odometerReading}
                    onChange={handleChange}
                    className={inputClasses}
                    placeholder="e.g. 45200"
                  />
                </div>

                <div>
                  <label className={labelClasses}>Next Service Due Mileage (km)</label>
                  <input
                    type="number"
                    min="0"
                    name="nextServiceMileage"
                    value={formData.nextServiceMileage}
                    onChange={handleChange}
                    className={inputClasses}
                    placeholder="e.g. 50000"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={labelClasses}>Walk-Around / Intake Condition Notes</label>
                  <textarea
                    name="intakeConditionNotes"
                    value={formData.intakeConditionNotes}
                    onChange={handleChange}
                    rows={2}
                    className={inputClasses}
                    placeholder="Scratches, dents, spare tire, floor mats, valuables declared at drop-off..."
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                    <div>
                      <p className="text-xs font-bold uppercase text-slate-700">
                        Warranty Covered Service
                      </p>
                      <p className="text-[11px] text-slate-500">
                        When enabled, generating the customer bill applies 100% warranty coverage discount.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={formData.warrantyCovered}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, warrantyCovered: e.target.checked }))
                      }
                      className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue"
                    />
                  </label>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
              <div className="mb-6 flex items-center gap-2 border-b border-slate-50 pb-4">
                <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
                  <MapPin size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                    Service Location
                  </h3>
                  <p className="text-xs text-slate-500">
                    Where will this service take place?
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className={labelClasses}>Location Type</label>
                  <select
                    name="serviceLocationType"
                    value={formData.serviceLocationType}
                    onChange={handleChange}
                    className={inputClasses}
                  >
                    <option value="IN_SHOP">In Shop</option>
                    <option value="ON_SITE">On Site</option>
                    <option value="REMOTE">Remote</option>
                  </select>
                </div>

                <div>
                  <label className={labelClasses}>Service Address</label>
                  <input
                    type="text"
                    name="serviceAddress"
                    value={formData.serviceAddress}
                    onChange={handleChange}
                    className={inputClasses}
                    placeholder="Enter service location address..."
                  />
                </div>
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4">
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <Settings2 size={18} className="text-accent-blue" />
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Request Setup
                </h3>
              </div>
              <p className="mb-5 text-xs leading-relaxed text-slate-500">
                Set priority and workflow status for this request.
              </p>
              <div className="space-y-5">
                <div>
                  <label className={labelClasses}>Priority</label>
                  <select
                    name="priority"
                    value={formData.priority}
                    onChange={handleChange}
                    className={inputClasses}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>
                <div>
                  <label className={labelClasses}>Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className={inputClasses}
                  >
                    <option value="OPEN">Open</option>
                    <option value="PENDING_ESTIMATE">Pending Estimate</option>
                    <option value="WAITING_APPROVAL">Waiting Approval</option>
                    <option value="APPROVED">Approved</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="WAITING_PARTS">Waiting Parts</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="READY_FOR_DELIVERY">Ready for Delivery</option>
                    <option value="DELIVERED">Delivered</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </div>
              </div>
            </section>
          </aside>
        </div>
        </fieldset>
      )}
    </div>
  );
}

type SelectFieldProps = {
  label: string;
  name: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  disabled?: boolean;
  placeholder: string;
  options: SelectOption[];
  searchable?: boolean;
};

function SelectField({
  label,
  name,
  value,
  onChange,
  disabled,
  placeholder,
  options,
  searchable,
}: SelectFieldProps) {
  return (
    <div>
      <label className={labelClasses}>{label}</label>
      {searchable ? (
        <SearchableSelect
          name={name}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className={inputClasses}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </SearchableSelect>
      ) : (
        <select
          name={name}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className={inputClasses}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
