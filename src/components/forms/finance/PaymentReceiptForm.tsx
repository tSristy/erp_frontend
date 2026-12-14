"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Plus, ReceiptText, Save, Send, Settings2, Trash2, Undo2, XCircle } from "lucide-react";
import { createPaymentReceipt, fetchNextReceiptNo, getPaymentReceiptById, updatePaymentReceipt, updatePaymentReceiptStatus } from "@/services/finance/payment-receipt-service";
import { getUnpaidSalesInvoices } from "@/services/sales/sales-invoice-service";
import { fetchBusinessPartners } from "@/services/inventory/business-partner-service";
import { fetchBankAccounts } from "@/services/finance/bank-account-service";
import type { FinanceFormMode } from "@/types/finance/finance";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";
const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

type AllocationMode = "FIFO" | "MANUAL";

export default function PaymentReceiptForm({
  mode = "create",
  id,
}: {
  mode?: FinanceFormMode;
  id?: string;
}) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<any>({
    receiptNo: "",
    receiptDate: new Date().toISOString().split("T")[0],
    totalAmount: 0,
    referenceNo: "",
    paymentMethod: "CASH",
    customer: { id: null },
    walkInCustomerName: "",
    walkInCustomerPhone: "",
    bankAccount: { id: null },
    details: [],
  });
  const [customers, setCustomers] = useState<any[]>([]);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [unpaidInvoices, setUnpaidInvoices] = useState<any[]>([]);
  const [allocationMode, setAllocationMode] =
    useState<AllocationMode>("FIFO");
  const [loading, setLoading] = useState(mode !== "create");
  const [saving, setSaving] = useState(false);
  const [posting, setPosting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [invoiceLookupError, setInvoiceLookupError] = useState("");

  async function loadUnpaidInvoices(customerId: string | number) {
    if (!customerId) {
      setUnpaidInvoices([]);
      setInvoiceLookupError("");
      return;
    }

    try {
      setInvoiceLookupError("");
      const response = await getUnpaidSalesInvoices(customerId);
      const invoices = Array.isArray(response)
        ? response
        : response?.content || response?.data || [];
      setUnpaidInvoices(invoices);
    } catch (error) {
      setUnpaidInvoices([]);
      setInvoiceLookupError(
        error instanceof Error
          ? error.message
          : "Unable to load unpaid sales invoices.",
      );
    }
  }

  useEffect(() => {
    async function loadLookups() {
      try {
        const [customerResult, bankResult] = await Promise.all([
          fetchBusinessPartners({ page: 1, limit: 1000 }),
          fetchBankAccounts({ limit: 1000 }),
        ]);
        setCustomers(
          customerResult.data.filter(
            (partner) =>
              partner.active !== false &&
              String(partner.role || "").toUpperCase() === "CUSTOMER",
          ),
        );
        setBankAccounts(bankResult.data);
      } catch (error) {
        console.error("Failed to load payment receipt lookups:", error);
      }
    }

    void loadLookups();
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      if (mode === "create" || !id) {
        setLoading(false);
        const nextNo = await fetchNextReceiptNo();
        if (!cancelled && nextNo) {
          setFormData((previous: any) =>
            previous.receiptNo ? previous : { ...previous, receiptNo: nextNo },
          );
        }
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const data = await getPaymentReceiptById(id);
        if (cancelled) return;
        setFormData(data);

        if (data.details?.length > 0) {
          setAllocationMode("MANUAL");
          if (data.customer?.id) {
            await loadUnpaidInvoices(data.customer.id);
          }
        }

      } catch (error) {
        if (cancelled) return;
        console.error("Failed to load payment receipt:", error);
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Failed to load payment receipt.",
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadData();
    return () => {
      cancelled = true;
    };
  }, [id, mode]);

  const handleCustomerChange = async (customerId: string) => {
    setFormData((previous: any) => ({
      ...previous,
      customer: { id: customerId || null },
      details: [],
    }));
    setUnpaidInvoices([]);
    setInvoiceLookupError("");

    if (!customerId) {
      setAllocationMode("FIFO");
      return;
    }

    if (customerId && allocationMode === "MANUAL") {
      await loadUnpaidInvoices(customerId);
    }
  };

  const switchAllocationMode = (nextMode: AllocationMode) => {
    setAllocationMode(nextMode);

    if (nextMode === "FIFO") {
      setFormData((previous: any) => ({ ...previous, details: [] }));
      setUnpaidInvoices([]);
      setInvoiceLookupError("");
      return;
    }

    const customerId = formData.customer?.id;
    if (customerId) {
      void loadUnpaidInvoices(customerId);
    }
  };

  const addDetailRow = () => {
    setFormData((previous: any) => ({
      ...previous,
      details: [
        ...(previous.details || []),
        { salesInvoice: { id: "" }, allocatedAmount: 0, vdsAmount: 0, vdsCertificateNo: "", tdsAmount: 0, tdsCertificateNo: "" },
      ],
    }));
  };

  const removeDetailRow = (index: number) => {
    setFormData((previous: any) => {
      const details = (previous.details || []).filter(
        (_: any, current: number) => current !== index,
      );
      const totalAmount = details.reduce(
        (sum: number, row: any) => sum + (Number(row.allocatedAmount) || 0),
        0,
      );
      const totalVdsAmount = details.reduce(
        (sum: number, row: any) => sum + (Number(row.vdsAmount) || 0),
        0,
      );
      const totalTdsAmount = details.reduce(
        (sum: number, row: any) => sum + (Number(row.tdsAmount) || 0),
        0,
      );
      const totalSettledAmount = totalAmount + totalVdsAmount + totalTdsAmount;

      return {
        ...previous,
        details,
        ...(allocationMode === "MANUAL" ? { totalAmount, totalVdsAmount, totalTdsAmount, totalSettledAmount } : {}),
      };
    });
  };

  const updateDetailRow = (index: number, field: string, value: any) => {
    setFormData((previous: any) => {
      const details = [...(previous.details || [])];
      const current = { ...details[index] };

      if (field === "salesInvoiceId") {
        current.salesInvoice = { id: value };
      } else {
        current[field] = value;
      }

      details[index] = current;
      const totalAmount = details.reduce(
        (sum: number, row: any) => sum + (Number(row.allocatedAmount) || 0),
        0,
      );
      const totalVdsAmount = details.reduce(
        (sum: number, row: any) => sum + (Number(row.vdsAmount) || 0),
        0,
      );
      const totalTdsAmount = details.reduce(
        (sum: number, row: any) => sum + (Number(row.tdsAmount) || 0),
        0,
      );
      const totalSettledAmount = totalAmount + totalVdsAmount + totalTdsAmount;

      return {
        ...previous,
        details,
        ...(allocationMode === "MANUAL" ? { totalAmount, totalVdsAmount, totalTdsAmount, totalSettledAmount } : {}),
      };
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }


    try {
      setSaving(true);
      setErrorMessage("");

      const receiptNo = String(formData.receiptNo || "").trim();

      const custId = formData.customer?.id || null;
      const payload = {
        ...formData,
        receiptNo: receiptNo || null,
        customer: custId ? { id: custId } : null,
        walkInCustomerName: !custId ? (formData.walkInCustomerName || "Walk-in Customer") : (formData.walkInCustomerName || null),
        walkInCustomerPhone: formData.walkInCustomerPhone || null,
        totalAmount: Number(formData.totalAmount) || 0,
        details: allocationMode === "FIFO" ? null : formData.details,
      };

      if (mode === "create") {
        await createPaymentReceipt(payload);
      } else if (isEditMode && id) {
        await updatePaymentReceipt(id, payload);
      } else {
        throw new Error("Payment receipt id is missing.");
      }

      router.push("/finance/payment-receipt");
      router.refresh();
    } catch (error) {
      console.error("Failed to save payment receipt:", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to save payment receipt.",
      );
    } finally {
      setSaving(false);
    }
  };

  const isDraft = !formData.status || String(formData.status).toUpperCase() === "DRAFT";
  const isPosted = String(formData.status || "").toUpperCase() === "POSTED";
  const canPost = Boolean(id && mode !== "create" && isDraft);
  const canCancel = Boolean(id && mode !== "create" && isPosted);

  const handlePostReceipt = async () => {
    if (!id || !isDraft) return;
    const label = formData.receiptNo || `#${id}`;
    if (
      !confirm(
        `Post payment receipt ${label}? This will allocate the payment to sales invoices and create GL accounting entries.`,
      )
    ) {
      return;
    }

    try {
      setPosting(true);
      setErrorMessage("");
      const posted = await updatePaymentReceiptStatus(id, "POSTED");
      setFormData(posted);
      router.push("/finance/payment-receipt");
      router.refresh();
    } catch (error) {
      console.error("Failed to post payment receipt:", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to post payment receipt.",
      );
    } finally {
      setPosting(false);
    }
  };

  const handleCancelReceipt = async () => {
    if (!id || !isPosted) return;
    const label = formData.receiptNo || `#${id}`;
    if (
      !confirm(
        `Cancel & reverse payment receipt ${label}? This will reverse its GL journal entry and restore the unpaid balance on linked sales invoice(s).`,
      )
    ) {
      return;
    }

    try {
      setPosting(true);
      setErrorMessage("");
      const cancelled = await updatePaymentReceiptStatus(id, "CANCELLED");
      setFormData(cancelled);
      router.push("/finance/payment-receipt");
      router.refresh();
    } catch (error) {
      console.error("Failed to cancel payment receipt:", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to cancel payment receipt.",
      );
    } finally {
      setPosting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-10 font-sans">
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Loading payment receipt...
          </div>
        </div>
      </div>
    );
  }

  const pageTitle = isViewMode
    ? "View Payment Receipt"
    : isEditMode
      ? "Edit Payment Receipt"
      : "Create New Payment Receipt";

  return (
    <form
      onSubmit={handleSubmit}
      className="min-h-screen bg-white px-10 pb-36 font-sans"
    >
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {pageTitle}
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Finance Management · Customer Payment Receipt
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {canPost && (
            <button
              type="button"
              onClick={() => void handlePostReceipt()}
              disabled={saving || posting}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <Send size={15} />
              {posting ? "Posting..." : "Post Receipt"}
            </button>
          )}

          {canCancel && (
            <button
              type="button"
              onClick={() => void handleCancelReceipt()}
              disabled={saving || posting}
              className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-5 py-2 text-xs font-bold uppercase text-red-700 shadow-sm transition-all hover:bg-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <XCircle size={15} />
              {posting ? "Reversing..." : "Cancel & Reverse"}
            </button>
          )}

          {!isViewMode && isDraft && (
            <button
              type="submit"
              disabled={saving || posting}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <Save size={16} />
              {saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <ReceiptText size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Receipt Information
                </h3>
                <p className="text-xs text-slate-500">
                  Capture customer, receipt date and payment reference details.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Receipt No</label>
                <input
                  className={inputClasses}
                  placeholder="Auto-generated (e.g. RCPT-00001)"
                  value={formData.receiptNo || ""}
                  onChange={(event) =>
                    setFormData({ ...formData, receiptNo: event.target.value })
                  }
                  disabled={isViewMode || saving}
                />
              </div>

              <div>
                <label className={labelClasses}>Receipt Date *</label>
                <input
                  type="date"
                  className={inputClasses}
                  value={formData.receiptDate || ""}
                  onChange={(event) =>
                    setFormData({ ...formData, receiptDate: event.target.value })
                  }
                  disabled={isViewMode || saving}
                  required
                />
              </div>

              <div>
                <label className={labelClasses}>Customer</label>
                <SearchableSelect
                  className={inputClasses}
                  value={formData.customer?.id || ""}
                  onChange={(event) => void handleCustomerChange(event.target.value)}
                  disabled={isViewMode || saving}
                >
                  <option value="">Walk-in Customer (Standalone Advance)</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                    </option>
                  ))}
                </SearchableSelect>
              </div>

              {!formData.customer?.id && (
                <>
                  <div>
                    <label className={labelClasses}>Walk-in Customer Name</label>
                    <input
                      className={inputClasses}
                      placeholder="Customer name"
                      value={formData.walkInCustomerName || ""}
                      onChange={(event) =>
                        setFormData({ ...formData, walkInCustomerName: event.target.value })
                      }
                      disabled={isViewMode || saving}
                    />
                  </div>
                  <div>
                    <label className={labelClasses}>Walk-in Mobile No.</label>
                    <input
                      className={inputClasses}
                      placeholder="01XXXXXXXXX"
                      value={formData.walkInCustomerPhone || ""}
                      onChange={(event) =>
                        setFormData({ ...formData, walkInCustomerPhone: event.target.value })
                      }
                      disabled={isViewMode || saving}
                    />
                  </div>
                </>
              )}

              <div>
                <label className={labelClasses}>Bank Account *</label>
                <SearchableSelect
                  className={inputClasses}
                  value={formData.bankAccount?.id || ""}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      bankAccount: { id: event.target.value },
                    })
                  }
                  disabled={isViewMode || saving}
                  required
                >
                  <option value="">Select Bank Account</option>
                  {bankAccounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.bankName} - {account.accountNumber}
                    </option>
                  ))}
                </SearchableSelect>
              </div>

              <div>
                <label className={labelClasses}>Payment Method</label>
                <select
                  className={inputClasses}
                  value={formData.paymentMethod || "CASH"}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      paymentMethod: event.target.value,
                    })
                  }
                  disabled={isViewMode || saving}
                >
                  <option value="CASH">Cash</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CHECK">Check</option>
                </select>
              </div>

              <div>
                <label className={labelClasses}>Reference No</label>
                <input
                  className={inputClasses}
                  placeholder="Check / transfer reference"
                  value={formData.referenceNo || ""}
                  onChange={(event) =>
                    setFormData({ ...formData, referenceNo: event.target.value })
                  }
                  disabled={isViewMode || saving}
                />
              </div>

              <div>
                <label className={labelClasses}>Total Amount *</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className={inputClasses}
                  value={formData.totalAmount || ""}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      totalAmount: event.target.value,
                    })
                  }
                  disabled={
                    isViewMode || saving || allocationMode === "MANUAL"
                  }
                  required
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center justify-between gap-4 border-b border-slate-50 pb-4">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <CreditCard size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                    Invoice Allocation
                  </h3>
                  <p className="text-xs text-slate-500">
                    Allocate this receipt automatically or against selected sales invoices.
                  </p>
                </div>
              </div>

              {!isViewMode && allocationMode === "MANUAL" && (
                <button
                  type="button"
                  onClick={addDetailRow}
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold uppercase text-slate-600 transition-all hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
                >
                  <Plus size={15} />
                  Add Invoice
                </button>
              )}
            </div>

            {allocationMode === "MANUAL" && invoiceLookupError && (
              <div className="mb-4 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-700">
                {invoiceLookupError}
              </div>
            )}

            {allocationMode === "FIFO" ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/40 px-6 py-10 text-center">
                <CreditCard className="mx-auto mb-3 text-slate-300" size={28} />
                <p className="text-sm font-semibold text-slate-500">
                  Automatic FIFO allocation enabled
                </p>
                <p className="mx-auto mt-1 max-w-lg text-xs leading-relaxed text-slate-400">
                  The backend will allocate the receipt amount against the oldest unpaid sales invoices first.
                </p>
              </div>
            ) : formData.details?.length ? (
              <div className="space-y-4">
                {formData.details.map((detail: any, index: number) => {
                  const invoice = unpaidInvoices.find(
                    (item) => item.id == detail.salesInvoice?.id,
                  );
                  const balance = invoice
                    ? Number(invoice.totalAmount || 0) -
                    Number(invoice.paidAmount || 0)
                    : 0;

                  return (
                    <div
                      key={detail.id || index}
                      className="rounded-2xl border border-slate-100 bg-slate-50/40 p-5"
                    >
                      <div className="mb-5 flex items-center justify-between">
                        <h4 className="text-xs font-black uppercase tracking-tight text-slate-700">
                          Allocation Line {index + 1}
                        </h4>
                        {!isViewMode && (
                          <button
                            type="button"
                            onClick={() => removeDetailRow(index)}
                            disabled={saving}
                            aria-label={`Delete allocation line ${index + 1}`}
                            title="Delete allocation line"
                            className="erp-delete-icon-button"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        <div>
                          <label className={labelClasses}>Sales Invoice</label>
                          <SearchableSelect
                            className={inputClasses}
                            value={detail.salesInvoice?.id || ""}
                            onChange={(event) =>
                              updateDetailRow(
                                index,
                                "salesInvoiceId",
                                event.target.value,
                              )
                            }
                            disabled={isViewMode || saving}
                          >
                            <option value="">Select Invoice</option>
                            {detail.salesInvoice?.id &&
                              !unpaidInvoices.some(
                                (item) => item.id == detail.salesInvoice?.id,
                              ) && (
                                <option value={detail.salesInvoice.id}>
                                  {detail.salesInvoice.invoiceNo ||
                                    `Invoice #${detail.salesInvoice.id}`}
                                </option>
                              )}
                            {unpaidInvoices.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.invoiceNo} (Due: {item.dueDate})
                              </option>
                            ))}
                          </SearchableSelect>
                        </div>

                        <div>
                          <label className={labelClasses}>Unpaid Balance</label>
                          <div className="flex min-h-[42px] items-center rounded-xl border border-slate-100 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700">
                            ৳ {balance.toFixed(2)}
                          </div>
                        </div>

                        <div>
                          <label className={labelClasses}>Cash / Bank Received *</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            className={inputClasses}
                            placeholder="0.00"
                            value={detail.allocatedAmount ?? ""}
                            onChange={(event) =>
                              updateDetailRow(
                                index,
                                "allocatedAmount",
                                event.target.value,
                              )
                            }
                            disabled={isViewMode || saving}
                          />
                        </div>

                        <div>
                          <label className={labelClasses}>VDS Deducted by Customer</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            className={inputClasses}
                            placeholder="0.00"
                            value={detail.vdsAmount ?? ""}
                            onChange={(event) =>
                              updateDetailRow(
                                index,
                                "vdsAmount",
                                event.target.value,
                              )
                            }
                            disabled={isViewMode || saving}
                          />
                        </div>

                        <div>
                          <label className={labelClasses}>Mushak-6.6 Certificate No.</label>
                          <input
                            type="text"
                            className={inputClasses}
                            placeholder="e.g. M6.6-2024-001"
                            value={detail.vdsCertificateNo || ""}
                            onChange={(event) =>
                              updateDetailRow(
                                index,
                                "vdsCertificateNo",
                                event.target.value,
                              )
                            }
                            disabled={isViewMode || saving}
                          />
                        </div>

                        <div>
                          <label className={labelClasses}>TDS / AIT Deducted</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            className={inputClasses}
                            placeholder="0.00"
                            value={detail.tdsAmount ?? ""}
                            onChange={(event) =>
                              updateDetailRow(
                                index,
                                "tdsAmount",
                                event.target.value,
                              )
                            }
                            disabled={isViewMode || saving}
                          />
                        </div>

                        <div>
                          <label className={labelClasses}>TDS Certificate / Challan Ref</label>
                          <input
                            type="text"
                            className={inputClasses}
                            placeholder="Challan / Ref No."
                            value={detail.tdsCertificateNo || ""}
                            onChange={(event) =>
                              updateDetailRow(
                                index,
                                "tdsCertificateNo",
                                event.target.value,
                              )
                            }
                            disabled={isViewMode || saving}
                          />
                        </div>

                        <div>
                          <label className={labelClasses}>Total Settled on Invoice</label>
                          <div className="flex min-h-[42px] items-center rounded-xl border border-blue-100 bg-blue-50/50 px-4 py-2.5 text-sm font-bold text-accent-blue">
                            ৳ {(
                              (Number(detail.allocatedAmount) || 0) +
                              (Number(detail.vdsAmount) || 0) +
                              (Number(detail.tdsAmount) || 0)
                            ).toFixed(2)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/40 px-6 py-10 text-center">
                <ReceiptText className="mx-auto mb-3 text-slate-300" size={28} />
                <p className="text-sm font-semibold text-slate-500">
                  No invoice allocations added.
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Use Add Invoice to create a manual allocation line.
                </p>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Settings2 size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Payment Setup
              </h3>
            </div>

            <div className="space-y-5">
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Allocation Method
                </p>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => switchAllocationMode("FIFO")}
                    disabled={isViewMode || saving}
                    className={`rounded-lg px-3 py-2 text-xs font-bold transition-all disabled:cursor-not-allowed ${allocationMode === "FIFO"
                      ? "bg-white text-accent-blue shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                      }`}
                  >
                    Auto FIFO
                  </button>
                  <button
                    type="button"
                    onClick={() => switchAllocationMode("MANUAL")}
                    disabled={isViewMode || saving}
                    className={`rounded-lg px-3 py-2 text-xs font-bold transition-all disabled:cursor-not-allowed ${allocationMode === "MANUAL"
                      ? "bg-white text-accent-blue shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                      }`}
                  >
                    Manual
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Bank / Cash Received
                </p>
                <p className="mt-1 text-xl font-semibold text-slate-900">
                  ৳ {Number(formData.totalAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>

              {Number(formData.totalVdsAmount || 0) > 0 && (
                <div className="rounded-xl border border-purple-100 bg-purple-50/50 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
                    VDS Deducted by Customer
                  </p>
                  <p className="mt-1 text-sm font-bold text-purple-900">
                    ৳ {Number(formData.totalVdsAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
              )}

              {Number(formData.totalTdsAmount || 0) > 0 && (
                <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                    TDS / AIT Deducted by Customer
                  </p>
                  <p className="mt-1 text-sm font-bold text-amber-900">
                    ৳ {Number(formData.totalTdsAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-accent-blue">
                  Total Cleared on Invoices
                </p>
                <p className="mt-1 text-lg font-bold text-blue-900">
                  ৳ {Number(
                    (Number(formData.totalAmount) || 0) +
                    (Number(formData.totalVdsAmount) || 0) +
                    (Number(formData.totalTdsAmount) || 0)
                  ).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Allocation Lines
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {allocationMode === "MANUAL"
                    ? formData.details?.length || 0
                    : "Automatic"}
                </p>
              </div>

              <p className="text-xs leading-relaxed text-slate-500">
                {allocationMode === "FIFO"
                  ? "FIFO sends no manual detail rows; allocation is handled by the backend."
                  : "Manual mode calculates the receipt total from the allocation rows."}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
}
