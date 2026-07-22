"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Package, Plus, Save, Trash2, Undo2, AlertCircle, X } from "lucide-react";
import type { RetailTransactionFormData, RetailTransactionDetailFormData, RetailTransactionPaymentFormData, RetailFieldConfig } from "@/types/retail-pos/retail";
import { emptyRetailFormData, findRetailFormData, saveRetailTransaction, getMockTransactions, createRetailDetail, createRetailPayment, retailSelectOptions, validateReturnQuantity } from "@/services/retail-pos/retail-service";

type ManageMode = "create" | "edit" | "view";

const statusOptions = [
  { value: "PENDING", label: "Pending" },
  { value: "COMPLETED", label: "Completed" },
  { value: "VOIDED", label: "Voided" },
];

const headerFields: RetailFieldConfig[] = [
  { key: "transactionNo", label: "Return No", type: "text" },
  { key: "transactionDate", label: "Return Date", type: "date" },
  { key: "referenceTransactionId", label: "Reference POS Sale", type: "select", options: retailSelectOptions.referenceTransactions },
  { key: "customer", label: "Customer", type: "select", options: retailSelectOptions.customers },
  { key: "walkInCustomerName", label: "Walk-in Name", type: "text" },
  { key: "walkInCustomerPhone", label: "Walk-in Phone", type: "text" },
  { key: "warehouse", label: "Return Warehouse", type: "select", options: retailSelectOptions.warehouses },
  { key: "status", label: "Status", type: "select", options: statusOptions },
];

const lineFields: RetailFieldConfig[] = [
  { key: "product", label: "Product", type: "select", options: retailSelectOptions.products },
  { key: "quantity", label: "Return Qty", type: "number" },
  { key: "unitPrice", label: "Unit Price", type: "number" },
  { key: "lineTotal", label: "Refund Line Total", type: "number" },
];

const paymentFields: RetailFieldConfig[] = [
  { key: "paymentMode", label: "Refund Mode", type: "select", options: retailSelectOptions.paymentModes },
  { key: "amount", label: "Refund Amount", type: "number" },
  { key: "referenceNumber", label: "Ref Number (Card/MFS)", type: "text" },
];

export default function PosReturnManagePage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mode = (searchParams.get("mode") ?? "create") as ManageMode;
  const id = searchParams.get("id");

  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<RetailTransactionFormData>(emptyRetailFormData("RETURN"));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode === "create") {
      setFormData(emptyRetailFormData("RETURN"));
      return;
    }
    setFormData(findRetailFormData(id));
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View POS Return";
    if (isEditMode) return "Edit POS Return";
    return "Create New POS Return";
  }, [isEditMode, isViewMode]);

  const updateForm = <K extends keyof RetailTransactionFormData>(key: K, value: RetailTransactionFormData[K]) => {
    if (key === "referenceTransactionId" && value) {
       const salesData = getMockTransactions().find(t => t.transactionNo === value);
       if (salesData) {
         setFormData((prev) => ({
           ...prev,
           [key]: value,
           customer: salesData.customer,
           walkInCustomerName: salesData.walkInCustomerName,
           walkInCustomerPhone: salesData.walkInCustomerPhone,
           warehouse: salesData.warehouse,
           discountAmount: salesData.discountAmount,
           details: salesData.details.map(d => ({ ...d, id: Date.now() + Math.random() })),
           payments: salesData.payments.map(p => ({ ...p, id: Date.now() + Math.random() })),
           totalAmount: salesData.totalAmount
         }));
         return;
       }
    }
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const updateDetail = <K extends keyof RetailTransactionDetailFormData>(
    detailId: number,
    key: K,
    value: RetailTransactionDetailFormData[K],
  ) => {
    setFormData((prev) => {
      const details = prev.details.map((detail) => {
        if (detail.id !== detailId) return detail;
        const updated = { ...detail, [key]: value };
        if (key === "quantity" || key === "unitPrice") {
          const qty = Number(updated.quantity ?? 0);
          const price = Number(updated.unitPrice ?? 0);
          const totalDisc = updated.discounts?.reduce((s,d)=>s+Number(d.discountAmount||0),0) || 0;
          return { ...updated, lineTotal: (qty * price) - totalDisc };
        }
        return updated;
      });

      const totalAmount = details.reduce((sum, d) => sum + Number(d.lineTotal ?? 0), 0) - Number(prev.discountAmount ?? 0);
      return { ...prev, details, totalAmount };
    });
  };

  const addDiscount = (detailId: number) => {
    setFormData((prev) => {
      const details = prev.details.map((detail) => {
        if (detail.id !== detailId) return detail;
        const currentDiscounts = detail.discounts || [];
        return { ...detail, discounts: [...currentDiscounts, { id: Date.now(), discountName: "", discountAmount: 0 }] };
      });
      return { ...prev, details };
    });
  };

  const removeDiscount = (detailId: number, discountId: number) => {
    setFormData((prev) => {
      const details = prev.details.map((detail) => {
        if (detail.id !== detailId) return detail;
        const discounts = (detail.discounts || []).filter(d => d.id !== discountId);
        const totalDisc = discounts.reduce((s,d) => s + Number(d.discountAmount||0), 0);
        const qty = Number(detail.quantity ?? 0);
        const price = Number(detail.unitPrice ?? 0);
        return { ...detail, discounts, lineTotal: (qty * price) - totalDisc };
      });
      const totalAmount = details.reduce((sum, d) => sum + Number(d.lineTotal ?? 0), 0) - Number(prev.discountAmount ?? 0);
      return { ...prev, details, totalAmount };
    });
  };

  const updateDiscount = (detailId: number, discountId: number, key: string, value: any) => {
    setFormData((prev) => {
      const details = prev.details.map((detail) => {
        if (detail.id !== detailId) return detail;
        const discounts = (detail.discounts || []).map(d => d.id === discountId ? { ...d, [key]: value } : d);
        const totalDisc = discounts.reduce((s,d) => s + Number(d.discountAmount||0), 0);
        const qty = Number(detail.quantity ?? 0);
        const price = Number(detail.unitPrice ?? 0);
        return { ...detail, discounts, lineTotal: (qty * price) - totalDisc };
      });
      const totalAmount = details.reduce((sum, d) => sum + Number(d.lineTotal ?? 0), 0) - Number(prev.discountAmount ?? 0);
      return { ...prev, details, totalAmount };
    });
  };

  const updateGlobalDiscount = (value: number) => {
    setFormData((prev) => {
      const detailsTotal = prev.details.reduce((sum, d) => sum + Number(d.lineTotal ?? 0), 0);
      return { ...prev, discountAmount: value, totalAmount: detailsTotal - value };
    });
  };

  const updatePayment = <K extends keyof RetailTransactionPaymentFormData>(
    paymentId: number,
    key: K,
    value: RetailTransactionPaymentFormData[K],
  ) => {
    setFormData((prev) => {
      const payments = prev.payments.map((p) => (p.id === paymentId ? { ...p, [key]: value } : p));
      return { ...prev, payments };
    });
  };

  const addDetail = () => setFormData((prev) => ({ ...prev, details: [...prev.details, createRetailDetail(Date.now())] }));
  const removeDetail = (id: number) => setFormData((prev) => {
    const details = prev.details.filter((d) => d.id !== id);
    return { ...prev, details: details.length ? details : [createRetailDetail(1)] };
  });

  const addPayment = () => setFormData((prev) => ({ ...prev, payments: [...prev.payments, createRetailPayment(Date.now())] }));
  const removePayment = (id: number) => setFormData((prev) => {
    const payments = prev.payments.filter((p) => p.id !== id);
    return { ...prev, payments: payments.length ? payments : [createRetailPayment(1)] };
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewMode) return router.back();

    // Validate quantities against reference order
    if (formData.referenceTransactionId) {
      const validationError = validateReturnQuantity(formData.referenceTransactionId, formData.details);
      if (validationError) {
        setError(validationError);
        return;
      }
    } else {
        setError("You must select a reference POS Sale to perform a return.");
        return;
    }

    setError(null);
    saveRetailTransaction(formData);
    router.push("/retail-pos/posreturn");
  };

  const totalPayment = formData.payments.reduce((sum, p) => sum + Number(p.amount ?? 0), 0);

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-50">
            <Undo2 size={16} /> Back
          </button>
          {!isViewMode && (
            <button type="submit" className="flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2 text-xs font-bold uppercase text-white hover:bg-red-700">
              <Save size={16} /> Save Return
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-lg bg-red-50 p-4 text-sm font-semibold text-red-600 border border-red-100">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <FormSection title="Return Header" fields={headerFields} formData={formData} disabled={isViewMode} onChange={updateForm} />
          <ListSection title="Returned Items" fields={lineFields} data={formData.details} disabled={isViewMode} onAdd={addDetail} onRemove={removeDetail} onChange={updateDetail} 
            onDiscountAdd={addDiscount} onDiscountRemove={removeDiscount} onDiscountChange={updateDiscount} />
          <ListSection title="Refunds Issued" fields={paymentFields} data={formData.payments} disabled={isViewMode} onAdd={addPayment} onRemove={removePayment} onChange={updatePayment} />
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h3 className="mb-6 text-sm font-bold uppercase text-slate-800">Return Summary</h3>
            <div className="space-y-3 text-xs text-slate-500">
              <div className="flex justify-between p-4 bg-slate-50 rounded-xl"><span className="font-bold">Refund Subtotal</span><span className="font-bold text-slate-700">{formData.details.reduce((s,d)=>s+Number(d.lineTotal||0),0)}</span></div>
              <div className="flex justify-between items-center p-4 bg-slate-50 rounded-xl">
                 <span className="font-bold">Global Discount</span>
                 <input type="number" value={formData.discountAmount ?? ""} onChange={(e) => updateGlobalDiscount(Number(e.target.value))} disabled={isViewMode} className="w-24 rounded-lg border border-slate-200 px-2 py-1 text-right text-sm outline-none" />
              </div>
              <div className="flex justify-between p-4 bg-slate-50 rounded-xl border border-slate-200"><span className="font-bold">Total Refund Due</span><span className="font-black text-lg text-red-600">{formData.totalAmount}</span></div>
              <div className="flex justify-between p-4 bg-slate-50 rounded-xl mt-4"><span className="font-bold">Total Refund Issued</span><span className="font-black text-red-600">{totalPayment}</span></div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function FormSection({ title, fields, formData, disabled, onChange }: any) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
      <h3 className="mb-6 text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
      <div className="grid grid-cols-2 gap-6">
        {fields.map((field: any) => {
           if ((field.key === "walkInCustomerName" || field.key === "walkInCustomerPhone") && formData.customer !== "1") return null;
           return (
              <Field key={field.key} field={field} value={formData[field.key]} disabled={disabled} onChange={(v: any) => onChange(field.key, v)} />
           );
        })}
      </div>
    </div>
  );
}

function ListSection({ title, fields, data, disabled, onAdd, onRemove, onChange, onDiscountAdd, onDiscountRemove, onDiscountChange }: any) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
      <div className="mb-6 flex justify-between items-center">
        <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
        {!disabled && <button type="button" onClick={onAdd} className="bg-slate-800 text-white px-3 py-1.5 rounded text-xs font-bold uppercase"><Plus size={14} className="inline mr-1" />Add</button>}
      </div>
      <div className="space-y-4">
        {data.map((item: any, idx: number) => (
          <div key={item.id} className="p-4 bg-slate-50 rounded-xl">
            <div className="flex justify-between mb-4 text-xs font-bold uppercase text-slate-500">
              <span>Item #{idx + 1}</span>
              {!disabled && data.length > 1 && <button type="button" onClick={() => onRemove(item.id)} className="text-red-500"><Trash2 size={16} /></button>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {fields.map((f: any) => <Field key={f.key} field={f} value={item[f.key]} disabled={disabled} onChange={(v: any) => onChange(item.id, f.key, v)} />)}
            </div>
            {title === "Returned Items" && (
               <div className="mt-4 pt-4 border-t border-slate-200">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] font-bold uppercase text-slate-500">Refund Discounts</span>
                    {!disabled && <button type="button" onClick={() => onDiscountAdd(item.id)} className="text-accent-blue text-[10px] font-bold uppercase">+ Add Discount</button>}
                  </div>
                  {item.discounts?.map((disc: any) => (
                    <div key={disc.id} className="flex gap-2 items-center mb-2">
                       <input disabled={disabled} placeholder="Discount Name (e.g. Coupon)" value={disc.discountName} onChange={(e) => onDiscountChange(item.id, disc.id, "discountName", e.target.value)} className="w-1/2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none" />
                       <input disabled={disabled} type="number" placeholder="Amount" value={disc.discountAmount ?? ""} onChange={(e) => onDiscountChange(item.id, disc.id, "discountAmount", Number(e.target.value))} className="w-1/3 rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none" />
                       {!disabled && <button type="button" onClick={() => onDiscountRemove(item.id, disc.id)} className="text-red-500 p-1"><X size={14} /></button>}
                    </div>
                  ))}
               </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Field({ field, value, disabled, onChange }: any) {
  const inputClasses = "w-full rounded-xl border border-slate-200 px-4 py-2 text-sm disabled:bg-slate-50";
  return (
    <div>
      <label className="block mb-1 text-[11px] font-bold uppercase text-slate-500">{field.label}</label>
      {field.type === "select" ? (
        <select disabled={disabled} value={value || ""} onChange={(e) => onChange(e.target.value)} className={inputClasses}>
          <option value="">Select...</option>
          {field.options?.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : (
        <input type={field.type} disabled={disabled} value={value ?? ""} onChange={(e) => onChange(field.type === "number" ? Number(e.target.value) : e.target.value)} className={inputClasses} />
      )}
    </div>
  );
}
