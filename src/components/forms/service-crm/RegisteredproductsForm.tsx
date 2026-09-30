"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PackageCheck, Save, Settings2, Undo2 } from "lucide-react";
import type { RegisteredProductFormData } from "@/types/service-crm/registered-product";
import { createRegisteredProduct, getRegisteredProductById, updateRegisteredProduct } from "@/services/service-crm/registered-product-service";
import { fetchProductOptions } from "@/services/inventory/product-service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";

const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses = "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

type RegisteredProductsFormProps = {
  mode?: "create" | "edit";
  id?: string | null;
};

type SelectOption = {
  value: string;
  label: string;
};

export default function RegisteredproductsForm({
  mode = "create",
  id = null,
}: RegisteredProductsFormProps) {
  const router = useRouter();
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState({
    productId: "",
    customerId: "",
    serialNumber: "",
    purchaseDate: "",
    warrantyExpiryDate: "",
    status: "ACTIVE",
  });
  const [productOptions, setProductOptions] = useState<SelectOption[]>([]);
  const [customerOptions, setCustomerOptions] = useState<SelectOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingRecord, setLoadingRecord] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadOptions() {
      try {
        const [products, partners] = await Promise.all([
          fetchProductOptions(),
          fetchBusinessPartnerOptions(),
        ]);

        if (!cancelled) {
          setProductOptions(products);
          setCustomerOptions(partners);
        }
      } catch (err) {
        console.error("Failed to load registered product options", err);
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
        const record = await getRegisteredProductById(id);

        if (!cancelled) {
          setFormData({
            productId:
              (record.productId ?? record.product?.id) == null
                ? ""
                : String(record.productId ?? record.product?.id),
            customerId:
              (record.customerId ?? record.customer?.id) == null
                ? ""
                : String(record.customerId ?? record.customer?.id),
            serialNumber: record.serialNumber || "",
            purchaseDate: record.purchaseDate || "",
            warrantyExpiryDate: record.warrantyExpiryDate || "",
            status: record.status || "ACTIVE",
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load registered product.",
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

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    setFormData((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSave = async () => {
    if (!formData.serialNumber.trim()) {
      setError("Serial Number is required");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const payload: RegisteredProductFormData = {
        productId: formData.productId ? Number(formData.productId) : null,
        customerId: formData.customerId ? Number(formData.customerId) : null,
        serialNumber: formData.serialNumber,
        purchaseDate: formData.purchaseDate,
        warrantyExpiryDate: formData.warrantyExpiryDate,
        status: formData.status as RegisteredProductFormData["status"],
      };

      if (isEditMode && id) {
        await updateRegisteredProduct(id, payload);
      } else {
        await createRegisteredProduct(payload);
      }

      router.push("/service-crm/registeredproducts");
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save registered product.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {isEditMode ? "Edit Registered Product" : "Register Product"}
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Service CRM · Registered Product
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/service-crm/registeredproducts")}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50"
          >
            <Undo2 size={16} />
            Discard
          </button>

          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={isSubmitting || loadingRecord}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {isSubmitting ? "Saving..." : isEditMode ? "Update now" : "Save now"}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {error}
        </div>
      )}

      {loadingRecord ? (
        <div className="py-20 text-center text-sm text-slate-400">
          Loading registered product...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
              <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <PackageCheck size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                    Product Registration
                  </h3>
                  <p className="text-xs text-slate-500">
                    Link a product to its customer, serial number and warranty dates.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <SelectField
                  label="Customer"
                  name="customerId"
                  value={formData.customerId}
                  onChange={handleChange}
                  disabled={loadingOptions}
                  placeholder="Select Customer..."
                  searchable
                  options={customerOptions}
                />
                <SelectField
                  label="Product"
                  name="productId"
                  value={formData.productId}
                  onChange={handleChange}
                  disabled={loadingOptions}
                  placeholder="Select Product..."
                  searchable
                  options={productOptions}
                />

                <div className="md:col-span-2">
                  <label className={labelClasses}>Serial Number / VIN</label>
                  <input
                    type="text"
                    name="serialNumber"
                    value={formData.serialNumber}
                    onChange={handleChange}
                    className={inputClasses}
                    placeholder="Enter serial number..."
                  />
                </div>

                <div>
                  <label className={labelClasses}>Purchase Date</label>
                  <input
                    type="date"
                    name="purchaseDate"
                    value={formData.purchaseDate}
                    onChange={handleChange}
                    className={inputClasses}
                  />
                </div>

                <div>
                  <label className={labelClasses}>Warranty Expiry Date</label>
                  <input
                    type="date"
                    name="warrantyExpiryDate"
                    value={formData.warrantyExpiryDate}
                    onChange={handleChange}
                    className={inputClasses}
                  />
                </div>
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4">
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
              <div className="mb-3 flex items-center gap-2">
                <Settings2 size={18} className="text-accent-blue" />
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Record Setup
                </h3>
              </div>

              <p className="mb-5 text-xs leading-relaxed text-slate-500">
                Maintain the lifecycle status of this registered product.
              </p>

              <label className={labelClasses}>Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className={inputClasses}
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="REPLACED">Replaced</option>
                <option value="RETIRED">Retired</option>
              </select>
            </section>
          </aside>
        </div>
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
