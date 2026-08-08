"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Save, Plus, Trash2 } from "lucide-react";
import { getPaymentVoucherById, createPaymentVoucher } from "@/services/finance/payment-voucher-service";
import { getUnpaidPurchaseInvoices } from "@/services/inventory/purchase-invoice-service";
import { fetchBusinessPartners } from "@/services/inventory/inventory-service";
import { fetchBankAccounts } from "@/services/finance/bank-account-service";
import { Input } from "@/components/ui/Input";
import type { FinanceFormMode } from "@/types/finance/finance";

export default function PaymentVoucherForm({ mode = "create", id }: { mode?: FinanceFormMode; id?: string }) {
  const router = useRouter();

  const [formData, setFormData] = useState<any>({
    voucherNo: "",
    voucherDate: new Date().toISOString().split('T')[0],
    totalAmount: 0,
    referenceNo: "",
    paymentMethod: "CASH",
    vendor: { id: null },
    bankAccount: { id: null },
    details: [],
  });

  const [vendors, setVendors] = useState<any[]>([]);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [unpaidInvoices, setUnpaidInvoices] = useState<any[]>([]);
  
  const [allocationMode, setAllocationMode] = useState<"FIFO" | "MANUAL">("FIFO");
  const [loading, setLoading] = useState(mode !== "create");

  useEffect(() => {
    loadLookups();
    if (mode !== "create" && id) {
      loadData();
    }
  }, [mode, id]);

  const loadLookups = async () => {
    try {
      const vendorRes = await fetchBusinessPartners({ limit: 1000, type: "COMPANY" }); 
      setVendors(vendorRes.data);
      const bankRes = await fetchBankAccounts({ limit: 1000 });
      setBankAccounts(bankRes.data);
    } catch (e) {
      console.error("Failed to load lookups", e);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await getPaymentVoucherById(id as string);
      setFormData(data);
      if (data.details && data.details.length > 0) {
        setAllocationMode("MANUAL");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleVendorChange = async (vendorId: string) => {
    setFormData({ ...formData, vendor: { id: vendorId }, details: [] });
    if (vendorId) {
      try {
        const invoices = await getUnpaidPurchaseInvoices(vendorId);
        setUnpaidInvoices(invoices);
      } catch (e) {
        console.error("Failed to load unpaid invoices", e);
        setUnpaidInvoices([]);
      }
    } else {
      setUnpaidInvoices([]);
    }
  };

  const addDetailRow = () => {
    setFormData({
      ...formData,
      details: [...formData.details, { purchaseInvoice: { id: "" }, allocatedAmount: 0 }],
    });
  };

  const removeDetailRow = (index: number) => {
    const newDetails = [...formData.details];
    newDetails.splice(index, 1);
    setFormData({ ...formData, details: newDetails });
  };

  const updateDetailRow = (index: number, field: string, value: any) => {
    const newDetails = [...formData.details];
    if (field === 'purchaseInvoiceId') {
      newDetails[index].purchaseInvoice = { id: value };
    } else {
      newDetails[index][field] = value;
    }
    
    if (allocationMode === "MANUAL") {
        const total = newDetails.reduce((sum, row) => sum + (Number(row.allocatedAmount) || 0), 0);
        setFormData({ ...formData, details: newDetails, totalAmount: total });
    } else {
        setFormData({ ...formData, details: newDetails });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...formData };
      if (allocationMode === "FIFO") {
        payload.details = null; 
      }
      
      if (mode === "create") {
        await createPaymentVoucher(payload);
      } else {
        // update logic if applicable
      }
      router.push(`/finance/payment-voucher`);
    } catch (error) {
      console.error(error);
    }
  };

  const labelClasses = "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";
  const simpleInputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500";

  return (
    <div className="min-h-screen bg-slate-50/50 p-10 font-sans">
      <div className="mx-auto max-w-5xl">
        <button
          onClick={() => router.back()}
          className="mb-8 flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft size={16} /> Back to Payment Vouchers
        </button>

        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {mode === "create" ? "Create" : mode === "edit" ? "Edit" : "View"} Payment Voucher
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h2 className="mb-6 text-sm font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-4">
              General Information
            </h2>
            
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Input
                label="Voucher No"
                placeholder="Auto-generated if left blank"
                value={formData.voucherNo || ""}
                onChange={(e) => setFormData({ ...formData, voucherNo: e.target.value })}
                disabled={mode === "view"}
              />
              <Input
                label="Date"
                type="date"
                value={formData.voucherDate || ""}
                onChange={(e) => setFormData({ ...formData, voucherDate: e.target.value })}
                disabled={mode === "view"}
                required
              />
              
              <div>
                <label className={labelClasses}>Vendor</label>
                <select
                  className={simpleInputClasses}
                  value={formData.vendor?.id || ""}
                  onChange={(e) => handleVendorChange(e.target.value)}
                  disabled={mode === "view"}
                  required
                >
                  <option value="">Select Vendor</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClasses}>Bank Account</label>
                <select
                  className={simpleInputClasses}
                  value={formData.bankAccount?.id || ""}
                  onChange={(e) => setFormData({ ...formData, bankAccount: { id: e.target.value } })}
                  disabled={mode === "view"}
                  required
                >
                  <option value="">Select Bank Account</option>
                  {bankAccounts.map((b) => (
                    <option key={b.id} value={b.id}>{b.bankName} - {b.accountNumber}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClasses}>Payment Method</label>
                <select
                  className={simpleInputClasses}
                  value={formData.paymentMethod || "CASH"}
                  onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                  disabled={mode === "view"}
                >
                  <option value="CASH">Cash</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CHECK">Check</option>
                </select>
              </div>

              <Input
                label="Reference No (e.g. Check No)"
                value={formData.referenceNo || ""}
                onChange={(e) => setFormData({ ...formData, referenceNo: e.target.value })}
                disabled={mode === "view"}
              />
              
              <Input
                label="Total Amount"
                type="number"
                step="0.01"
                value={formData.totalAmount || ""}
                onChange={(e) => {
                    setFormData({ ...formData, totalAmount: e.target.value });
                    if (mode !== "view") setAllocationMode("FIFO");
                }}
                disabled={mode === "view" || allocationMode === "MANUAL"}
                required
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                Invoice Allocation
              </h2>
              {mode !== "view" && (
                  <div className="flex bg-slate-100 p-1 rounded-lg">
                      <button 
                        type="button"
                        onClick={() => {
                            setAllocationMode("FIFO");
                            setFormData({...formData, details: []});
                        }}
                        className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${allocationMode === "FIFO" ? "bg-white text-accent-blue shadow-sm" : "text-slate-500"}`}
                      >
                          Auto FIFO
                      </button>
                      <button 
                        type="button"
                        onClick={() => setAllocationMode("MANUAL")}
                        className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${allocationMode === "MANUAL" ? "bg-white text-accent-blue shadow-sm" : "text-slate-500"}`}
                      >
                          Manual
                      </button>
                  </div>
              )}
            </div>

            {allocationMode === "FIFO" ? (
                <div className="text-sm text-slate-500 p-4 bg-slate-50 rounded-xl border border-slate-100 text-center">
                    The total amount will be automatically allocated to the oldest unpaid invoices first.
                </div>
            ) : (
                <div className="space-y-4">
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-sm text-slate-600">
                      <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Purchase Invoice</th>
                          <th className="px-4 py-3">Unpaid Balance</th>
                          <th className="px-4 py-3">Allocated Amount</th>
                          {mode !== "view" && <th className="px-4 py-3 text-right">Action</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {formData.details.map((detail: any, index: number) => {
                          const inv = unpaidInvoices.find(i => i.id == detail.purchaseInvoice?.id);
                          const balance = inv ? (inv.totalAmount - (inv.paidAmount || 0)) : 0;
                          return (
                          <tr key={index}>
                            <td className="px-4 py-3">
                              <select
                                className={simpleInputClasses}
                                value={detail.purchaseInvoice?.id || ""}
                                onChange={(e) => updateDetailRow(index, "purchaseInvoiceId", e.target.value)}
                                disabled={mode === "view"}
                              >
                                <option value="">Select Invoice</option>
                                {unpaidInvoices.map((inv) => (
                                  <option key={inv.id} value={inv.id}>
                                    {inv.invoiceNo} (Due: {inv.dueDate})
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-3">
                                <div className="px-4 py-2 bg-slate-50 rounded-lg text-slate-700 font-medium">
                                    {balance.toFixed(2)}
                                </div>
                            </td>
                            <td className="px-4 py-3">
                              <Input
                                type="number"
                                step="0.01"
                                value={detail.allocatedAmount || ""}
                                onChange={(e) => updateDetailRow(index, "allocatedAmount", e.target.value)}
                                disabled={mode === "view"}
                                max={balance}
                              />
                            </td>
                            {mode !== "view" && (
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => removeDetailRow(index)}
                                  className="text-red-400 hover:text-red-600"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </td>
                            )}
                          </tr>
                        )})}
                        {formData.details.length === 0 && mode !== "view" && (
                          <tr>
                            <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                              No invoices allocated. Click below to add.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {mode !== "view" && (
                    <button
                      type="button"
                      onClick={addDetailRow}
                      className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 hover:text-accent-blue"
                    >
                      <Plus size={16} /> Add Invoice
                    </button>
                  )}
                </div>
            )}
          </div>

          {mode !== "view" && (
            <div className="flex items-center justify-end gap-4">
              <button
                type="button"
                onClick={() => router.back()}
                className="rounded-xl border border-slate-200 px-6 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex items-center gap-2 rounded-xl bg-accent-blue px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-accent-blue/20 hover:bg-blue-700 hover:shadow-lg hover:shadow-accent-blue/30 transition-all"
              >
                <Save size={16} /> Save Voucher
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
