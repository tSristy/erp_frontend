"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  Package,
  Plus,
  Save,
  ShoppingCart,
  Trash2,
  Undo2,
  UserRound,
  Warehouse,
  X,
} from "lucide-react";
import type {
  RetailDiscountFormData,
  RetailSalesDependencies,
  RetailTransactionDetailFormData,
  RetailTransactionFormData,
  RetailTransactionPaymentFormData,
} from "@/types/retail-pos/retail-transaction";
import {
  WALK_IN_CUSTOMER,
  calculateRetailLineTotal,
  calculateRetailSalesTotals,
  createRetailDetail,
  createRetailDiscount,
  createRetailPayment,
  createRetailSale,
  emptyRetailSalesFormData,
  fetchRetailSalesDependencies,
  getRetailTransactionById,
  retailPaymentModeOptions,
  updateRetailSale,
} from "@/services/retail-pos/retail-transaction-service";

type ManageMode = "create" | "edit" | "view";

type PossalesFormProps = {
  mode: ManageMode;
  id: string | null;
};

const emptyDependencies: RetailSalesDependencies = {
  products: [],
  customers: [],
  warehouses: [],
};

function cloneEmptyFormData(): RetailTransactionFormData {
  return {
    ...emptyRetailSalesFormData,
    details: [createRetailDetail(1)],
    payments: [createRetailPayment(1)],
  };
}

function synchronizeTotals(formData: RetailTransactionFormData): RetailTransactionFormData {
  const details = formData.details.map((detail) => ({
    ...detail,
    lineTotal: calculateRetailLineTotal(detail),
  }));
  const totals = calculateRetailSalesTotals({ ...formData, details });

  return {
    ...formData,
    details,
    subTotal: totals.subtotal,
    totalAmount: totals.total,
    amountPaid: totals.paid,
    amountDue: totals.due,
  };
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export default function PossalesForm({ mode, id }: PossalesFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<RetailTransactionFormData>(cloneEmptyFormData());
  const [dependencies, setDependencies] = useState<RetailSalesDependencies>(emptyDependencies);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [financialPreviewMode, setFinancialPreviewMode] = useState(mode === "create");

  useEffect(() => {
    let cancelled = false;

    async function loadForm() {
      try {
        setLoading(true);
        setLoadFailed(false);
        setErrorMessage("");

        const dependenciesPromise = fetchRetailSalesDependencies();
        const recordPromise = mode === "create"
          ? Promise.resolve(cloneEmptyFormData())
          : getRetailTransactionById(id || "");

        const [loadedDependencies, loadedRecord] = await Promise.all([
          dependenciesPromise,
          recordPromise,
        ]);

        if (cancelled) return;
        setDependencies(loadedDependencies);
        setFinancialPreviewMode(mode === "create");
        setFormData(mode === "create" ? synchronizeTotals(loadedRecord) : loadedRecord);
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setLoadFailed(true);
          setErrorMessage(
            error instanceof Error ? error.message : "Failed to load the POS Sales form.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadForm();

    return () => {
      cancelled = true;
    };
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View POS Sale";
    if (isEditMode) return "Edit POS Sale";
    return "Create POS Sale";
  }, [isEditMode, isViewMode]);

  const previewTotals = calculateRetailSalesTotals(formData);
  const totals = financialPreviewMode
    ? previewTotals
    : {
        subtotal: formData.subTotal,
        globalDiscount: formData.discountAmount,
        total: formData.totalAmount,
        paid: formData.amountPaid,
        due: formData.amountDue,
      };
  const enabledProductCount = dependencies.products.filter((option) => !option.disabled).length;

  function updateForm<K extends keyof RetailTransactionFormData>(
    key: K,
    value: RetailTransactionFormData[K],
  ) {
    if (key === "discountAmount") {
      setFinancialPreviewMode(true);
      setFormData((previous) => synchronizeTotals({ ...previous, [key]: value }));
      return;
    }

    setFormData((previous) => ({ ...previous, [key]: value }));
  }

  function updateDetail<K extends keyof RetailTransactionDetailFormData>(
    detailId: number,
    key: K,
    value: RetailTransactionDetailFormData[K],
  ) {
    setFinancialPreviewMode(true);
    setFormData((previous) => {
      const details = previous.details.map((detail) => {
        if (detail.id !== detailId) return detail;

        if (key === "product") {
          const productValue = String(value ?? "");
          const option = dependencies.products.find((product) => product.value === productValue);
          return {
            ...detail,
            product: productValue,
            productName: option?.label,
            productSku: option?.sku,
            unitPrice: detail.unitPrice > 0 ? detail.unitPrice : option?.price ?? 0,
          };
        }

        return { ...detail, [key]: value };
      });

      return synchronizeTotals({ ...previous, details });
    });
  }

  function addDetail() {
    setFinancialPreviewMode(true);
    setFormData((previous) => ({
      ...previous,
      details: [...previous.details, createRetailDetail(Date.now())],
    }));
  }

  function removeDetail(detailId: number) {
    setFinancialPreviewMode(true);
    setFormData((previous) => {
      const filtered = previous.details.filter((detail) => detail.id !== detailId);
      return synchronizeTotals({
        ...previous,
        details: filtered.length ? filtered : [createRetailDetail(Date.now())],
      });
    });
  }

  function addDiscount(detailId: number) {
    setFinancialPreviewMode(true);
    setFormData((previous) => {
      const details = previous.details.map((detail) =>
        detail.id === detailId
          ? {
              ...detail,
              discounts: [...detail.discounts, createRetailDiscount(Date.now())],
            }
          : detail,
      );
      return synchronizeTotals({ ...previous, details });
    });
  }

  function updateDiscount<K extends keyof RetailDiscountFormData>(
    detailId: number,
    discountId: number,
    key: K,
    value: RetailDiscountFormData[K],
  ) {
    setFinancialPreviewMode(true);
    setFormData((previous) => {
      const details = previous.details.map((detail) => {
        if (detail.id !== detailId) return detail;
        return {
          ...detail,
          discounts: detail.discounts.map((discount) =>
            discount.id === discountId ? { ...discount, [key]: value } : discount,
          ),
        };
      });
      return synchronizeTotals({ ...previous, details });
    });
  }

  function removeDiscount(detailId: number, discountId: number) {
    setFinancialPreviewMode(true);
    setFormData((previous) => {
      const details = previous.details.map((detail) =>
        detail.id === detailId
          ? {
              ...detail,
              discounts: detail.discounts.filter((discount) => discount.id !== discountId),
            }
          : detail,
      );
      return synchronizeTotals({ ...previous, details });
    });
  }

  function addPayment() {
    setFinancialPreviewMode(true);
    setFormData((previous) => ({
      ...previous,
      payments: [...previous.payments, createRetailPayment(Date.now())],
    }));
  }

  function updatePayment<K extends keyof RetailTransactionPaymentFormData>(
    paymentId: number,
    key: K,
    value: RetailTransactionPaymentFormData[K],
  ) {
    if (key === "amount") setFinancialPreviewMode(true);
    setFormData((previous) => {
      const next = {
        ...previous,
        payments: previous.payments.map((payment) =>
          payment.id === paymentId ? { ...payment, [key]: value } : payment,
        ),
      };
      return key === "amount" ? synchronizeTotals(next) : next;
    });
  }

  function removePayment(paymentId: number) {
    setFinancialPreviewMode(true);
    setFormData((previous) => {
      const filtered = previous.payments.filter((payment) => payment.id !== paymentId);
      return synchronizeTotals({
        ...previous,
        payments: filtered.length ? filtered : [createRetailPayment(Date.now())],
      });
    });
  }

  function setFullPayment(paymentId: number) {
    setFinancialPreviewMode(true);
    setFormData((previous) => {
      const previewTotal = calculateRetailSalesTotals(previous).total;
      return synchronizeTotals({
        ...previous,
        payments: previous.payments.map((payment) =>
          payment.id === paymentId ? { ...payment, amount: previewTotal } : payment,
        ),
      });
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isViewMode || saving) return;

    try {
      setSaving(true);
      setErrorMessage("");

      if (isEditMode) {
        await updateRetailSale(id || "", formData);
      } else {
        await createRetailSale(formData);
      }

      router.push("/retail-pos/possales");
      router.refresh();
    } catch (error) {
      console.error("Failed to save POS sale:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to save POS sale.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 px-10 py-10 font-sans">
        <div className="h-1 w-full overflow-hidden bg-slate-200">
          <div className="h-full animate-linear-loading bg-blue-200" />
        </div>
        <div className="py-24 text-center text-sm font-medium text-slate-400">
          Loading POS Sales data from the backend...
        </div>
      </div>
    );
  }

  if (loadFailed && mode !== "create") {
    return (
      <div className="min-h-screen bg-slate-50 px-6 py-10 font-sans lg:px-10">
        <div className="mx-auto max-w-4xl rounded-2xl border border-red-100 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-semibold text-slate-900">Unable to load POS Sale</h1>
          <p className="mt-3 text-sm leading-6 text-red-600">{errorMessage}</p>
          <button
            type="button"
            onClick={() => router.push("/retail-pos/possales")}
            className="mt-6 flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white"
          >
            <Undo2 size={16} /> Back to POS Sales
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-slate-50 px-6 pb-28 font-sans lg:px-10">
      <div className="sticky top-0 z-10 mx-auto flex items-center justify-between bg-slate-50 py-8">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-accent-blue p-3 text-white">
            <ShoppingCart size={22} />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
            <p className="text-xs font-medium text-slate-500">
              {isViewMode
                ? "Review a completed retail sales transaction."
                : "Create and complete a retail sale using backend Product, Customer and Warehouse records."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/retail-pos/possales")}
            className="flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold uppercase text-slate-500 transition-colors hover:bg-white"
          >
            <Undo2 size={16} /> Back
          </button>
          {!isViewMode && (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save size={16} /> {saving ? "Saving..." : isEditMode ? "Update Sale" : "Complete Sale"}
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-6">
        {errorMessage && (
          <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
            {errorMessage}
          </div>
        )}

        {enabledProductCount === 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
            No active saleable inventory Product is available. Update Product master data and enable Saleable before creating a POS sale.
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="mb-7 flex items-center gap-3 border-b border-slate-100 pb-5">
            <UserRound size={20} className="text-accent-blue" />
            <div>
              <h2 className="text-sm font-bold uppercase text-slate-800">Transaction Header</h2>
              <p className="text-xs text-slate-500">Transaction number and final status are controlled by the backend.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Field label="Transaction No">
              <input
                value={formData.transactionNo}
                placeholder="Auto Generated"
                disabled
                className="field-input"
              />
            </Field>

            <Field label="Transaction Date" required>
              <input
                type="date"
                value={formData.transactionDate}
                disabled={isViewMode}
                onChange={(event) => updateForm("transactionDate", event.target.value)}
                className="field-input"
              />
            </Field>

            <Field label="Customer" required>
              <select
                value={formData.customer}
                disabled={isViewMode}
                onChange={(event) => updateForm("customer", event.target.value)}
                className="field-input"
              >
                {dependencies.customers.map((option) => (
                  <option key={option.value} value={option.value} disabled={option.disabled}>
                    {option.label}{option.meta ? ` — ${option.meta}` : ""}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Warehouse" required>
              <div className="relative">
                <Warehouse className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <select
                  value={formData.warehouse}
                  disabled={isViewMode}
                  onChange={(event) => updateForm("warehouse", event.target.value)}
                  className="field-input pl-10"
                >
                  <option value="">Select backend Warehouse...</option>
                  {dependencies.warehouses.map((option) => (
                    <option key={option.value} value={option.value} disabled={option.disabled}>
                      {option.label}{option.meta ? ` — ${option.meta}` : ""}
                    </option>
                  ))}
                </select>
              </div>
            </Field>

            {formData.customer === WALK_IN_CUSTOMER && (
              <>
                <Field label="Walk-in Customer Name">
                  <input
                    value={formData.walkInCustomerName}
                    disabled={isViewMode}
                    onChange={(event) => updateForm("walkInCustomerName", event.target.value)}
                    placeholder="Customer name"
                    className="field-input"
                  />
                </Field>
                <Field label="Walk-in Customer Phone">
                  <input
                    value={formData.walkInCustomerPhone}
                    disabled={isViewMode}
                    onChange={(event) => updateForm("walkInCustomerPhone", event.target.value)}
                    placeholder="Mobile number"
                    className="field-input"
                  />
                </Field>
              </>
            )}

            <Field label="Transaction Type">
              <input value="SALES" disabled className="field-input" />
            </Field>

            <Field label="Status">
              <input
                value={mode === "create" ? "auto generated" : formData.status}
                disabled
                className="field-input"
              />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="mb-7 flex items-center justify-between border-b border-slate-100 pb-5">
            <div className="flex items-center gap-3">
              <Package size={20} className="text-accent-blue" />
              <div>
                <h2 className="text-sm font-bold uppercase text-slate-800">Sales Items</h2>
                <p className="text-xs text-slate-500">Only active, inventory and saleable Products can be selected.</p>
              </div>
            </div>
            {!isViewMode && (
              <button
                type="button"
                onClick={addDetail}
                className="flex items-center gap-2 rounded-lg bg-blue-50 px-4 py-2 text-xs font-bold uppercase text-accent-blue hover:bg-blue-100"
              >
                <Plus size={15} /> Add Line
              </button>
            )}
          </div>

          <div className="space-y-5">
            {formData.details.map((detail, index) => (
              <div key={detail.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-5">
                <div className="mb-5 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">Sales Line {index + 1}</span>
                  {!isViewMode && formData.details.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeDetail(detail.id)}
                      className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                      aria-label={`Remove sales line ${index + 1}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-4">
                  <div className="md:col-span-2">
                    <Field label="Product" required>
                      <select
                        value={detail.product}
                        disabled={isViewMode}
                        onChange={(event) => updateDetail(detail.id, "product", event.target.value)}
                        className="field-input"
                      >
                        <option value="">Select backend Product...</option>
                        {dependencies.products.map((option) => (
                          <option key={option.value} value={option.value} disabled={option.disabled}>
                            {option.label}{option.meta ? ` — ${option.meta}` : ""}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>

                  <Field label="Quantity" required>
                    <input
                      type="number"
                      min="0.000001"
                      step="any"
                      value={detail.quantity}
                      disabled={isViewMode}
                      onChange={(event) => updateDetail(detail.id, "quantity", Number(event.target.value))}
                      className="field-input"
                    />
                  </Field>

                  <Field label="Unit Price" required>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={detail.unitPrice}
                      disabled={isViewMode}
                      onChange={(event) => updateDetail(detail.id, "unitPrice", Number(event.target.value))}
                      className="field-input"
                    />
                  </Field>
                </div>

                <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-slate-500">Line Discounts</span>
                    {!isViewMode && (
                      <button
                        type="button"
                        onClick={() => addDiscount(detail.id)}
                        className="text-[11px] font-bold uppercase text-accent-blue"
                      >
                        + Add Discount
                      </button>
                    )}
                  </div>

                  {detail.discounts.length === 0 ? (
                    <p className="text-xs text-slate-400">No line discount.</p>
                  ) : (
                    <div className="space-y-3">
                      {detail.discounts.map((discount) => (
                        <div key={discount.id} className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_180px_40px]">
                          <input
                            value={discount.discountName}
                            disabled={isViewMode}
                            onChange={(event) =>
                              updateDiscount(detail.id, discount.id, "discountName", event.target.value)
                            }
                            placeholder="Discount name"
                            className="field-input"
                          />
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={discount.discountAmount}
                            disabled={isViewMode}
                            onChange={(event) =>
                              updateDiscount(detail.id, discount.id, "discountAmount", Number(event.target.value))
                            }
                            placeholder="Amount"
                            className="field-input"
                          />
                          {!isViewMode && (
                            <button
                              type="button"
                              onClick={() => removeDiscount(detail.id, discount.id)}
                              className="flex items-center justify-center rounded-lg text-red-500 hover:bg-red-50"
                              aria-label="Remove discount"
                            >
                              <X size={16} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex justify-end">
                  <div className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm">
                    Line Total: {formatCurrency(financialPreviewMode ? calculateRetailLineTotal(detail) : detail.lineTotal)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm lg:col-span-2">
            <div className="mb-7 flex items-center justify-between border-b border-slate-100 pb-5">
              <div className="flex items-center gap-3">
                <CreditCard size={20} className="text-accent-blue" />
                <div>
                  <h2 className="text-sm font-bold uppercase text-slate-800">Payments</h2>
                  <p className="text-xs text-slate-500">Payment total must equal the completed sale total.</p>
                </div>
              </div>
              {!isViewMode && (
                <button
                  type="button"
                  onClick={addPayment}
                  className="flex items-center gap-2 rounded-lg bg-blue-50 px-4 py-2 text-xs font-bold uppercase text-accent-blue hover:bg-blue-100"
                >
                  <Plus size={15} /> Add Payment
                </button>
              )}
            </div>

            <div className="space-y-4">
              {formData.payments.map((payment, index) => (
                <div key={payment.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-500">Payment {index + 1}</span>
                    {!isViewMode && formData.payments.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePayment(payment.id)}
                        className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                        aria-label={`Remove payment ${index + 1}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <Field label="Payment Mode" required>
                      <select
                        value={payment.paymentMode}
                        disabled={isViewMode}
                        onChange={(event) => updatePayment(payment.id, "paymentMode", event.target.value)}
                        className="field-input"
                      >
                        {retailPaymentModeOptions.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Amount" required>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={payment.amount}
                          disabled={isViewMode}
                          onChange={(event) => updatePayment(payment.id, "amount", Number(event.target.value))}
                          className="field-input"
                        />
                        {!isViewMode && (
                          <button
                            type="button"
                            onClick={() => setFullPayment(payment.id)}
                            className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-[10px] font-bold uppercase text-slate-600 hover:bg-slate-50"
                          >
                            Full Amount
                          </button>
                        )}
                      </div>
                    </Field>

                    <Field label="Reference Number">
                      <input
                        value={payment.referenceNumber}
                        disabled={isViewMode}
                        onChange={(event) => updatePayment(payment.id, "referenceNumber", event.target.value)}
                        placeholder="Card/MFS reference"
                        className="field-input"
                      />
                    </Field>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <aside className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <h2 className="mb-6 text-sm font-bold uppercase text-slate-800">Sales Summary</h2>
            <div className="space-y-4 text-sm">
              <SummaryRow label="Subtotal" value={formatCurrency(totals.subtotal)} />
              <div>
                <label className="mb-2 block text-xs font-bold uppercase text-slate-500">Global Discount</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.discountAmount}
                  disabled={isViewMode}
                  onChange={(event) => updateForm("discountAmount", Number(event.target.value))}
                  className="field-input text-right"
                />
              </div>
              <div className="border-t border-slate-200 pt-4">
                <SummaryRow label="Net Total" value={formatCurrency(totals.total)} strong />
              </div>
              <SummaryRow label="Paid" value={formatCurrency(totals.paid)} />
              <SummaryRow
                label="Balance"
                value={formatCurrency(totals.due)}
                danger={totals.due > 0.009}
              />
            </div>
          </aside>
        </div>
      </div>

      <style jsx>{`
        :global(.field-input) {
          width: 100%;
          border-radius: 0.75rem;
          border: 1px solid rgb(226 232 240);
          background: white;
          padding: 0.7rem 0.9rem;
          font-size: 0.875rem;
          color: rgb(15 23 42);
          outline: none;
          transition: border-color 150ms ease, box-shadow 150ms ease;
        }
        :global(.field-input:focus) {
          border-color: rgb(37 99 235);
          box-shadow: 0 0 0 3px rgb(219 234 254 / 0.7);
        }
        :global(.field-input:disabled) {
          cursor: not-allowed;
          background: rgb(248 250 252);
          color: rgb(100 116 139);
        }
      `}</style>
    </form>
  );
}

function Field({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-[11px] font-bold uppercase text-slate-500">
        {label}{required ? <span className="text-red-500"> *</span> : null}
      </label>
      {children}
    </div>
  );
}

function SummaryRow({
  label,
  value,
  strong = false,
  danger = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
  danger?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between rounded-xl px-4 py-3 ${strong ? "bg-slate-900 text-white" : "bg-slate-50"}`}>
      <span className={`font-semibold ${strong ? "text-white" : "text-slate-500"}`}>{label}</span>
      <span className={`${strong ? "text-lg font-black text-white" : "font-bold"} ${danger ? "text-red-600" : "text-slate-900"}`}>
        {value}
      </span>
    </div>
  );
}
