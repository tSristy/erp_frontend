"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";
import NumericInput from "@/components/ui/NumericInput";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, PackageCheck, Plus, RotateCcw, Save, Trash2, Undo2, UserRound, Warehouse } from "lucide-react";
import { calculateLineVat } from "@/utils/vat-calculator";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { fetchLocationOptions } from "@/services/organizations/location-service";
import type { RetailReturnDependencies, RetailTransactionDetailFormData, RetailTransactionFormData, RetailTransactionPaymentFormData } from "@/types/retail-pos/retail-transaction";
import { WALK_IN_CUSTOMER, createRetailPayment, createRetailReturn, createRetailReturnFromSale, emptyRetailReturnFormData, fetchRetailReturnDependencies, getRetailReturnById, getRetailSaleReferenceById, hydrateRetailReturnFromReference, retailPaymentModeOptions, updateRetailReturn } from "@/services/retail-pos/retail-transaction-service";

type ManageMode = "create" | "edit" | "view";

type PosreturnFormProps = {
  mode: ManageMode;
  id: string | null;
};

const emptyDependencies: RetailReturnDependencies = {
  referenceSales: [],
};

function cloneEmptyFormData(): RetailTransactionFormData {
  return {
    ...emptyRetailReturnFormData,
    details: [],
    payments: [createRetailPayment(1)],
  };
}

function roundRefundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function synchronizeReturnTotals(
  formData: RetailTransactionFormData,
): RetailTransactionFormData {
  let subTotal = 0;
  let vatTotal = 0;

  const details = formData.details.map((detail) => {
    const qty = Math.max(0, Number(detail.quantity) || 0);
    const price = Math.max(0, Number(detail.unitPrice) || 0);
    const rate = Number(detail.vatRate || 0);
    const inclusive = Boolean(detail.isVatInclusive);
    const vatRes = calculateLineVat(qty, price, 0, rate, inclusive);
    subTotal += vatRes.baseAmount;
    vatTotal += vatRes.vatTotal;
    return {
      ...detail,
      vatTotal: vatRes.vatTotal,
      lineTotal: vatRes.lineTotal,
    };
  });
  const totalAmount = roundRefundCurrency(subTotal + vatTotal);

  return {
    ...formData,
    details,
    subTotal: roundRefundCurrency(subTotal),
    vatTotal: roundRefundCurrency(vatTotal),
    totalAmount,
    discountAmount: 0,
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

export default function PosreturnForm({ mode, id }: PosreturnFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<RetailTransactionFormData>(
    cloneEmptyFormData(),
  );
  const [dependencies, setDependencies] = useState<RetailReturnDependencies>(
    emptyDependencies,
  );
  const [warehouseOptions, setWarehouseOptions] = useState<InventorySelectOption[]>([]);
  const [locationOptions, setLocationOptions] = useState<InventorySelectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingReference, setLoadingReference] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadForm() {
      try {
        setLoading(true);
        setErrorMessage("");

        const dependenciesPromise = fetchRetailReturnDependencies();
        const recordPromise = mode === "create"
          ? Promise.resolve(cloneEmptyFormData())
          : getRetailReturnById(id || "");

        const [loadedDependencies, loadedRecord, whOpts, locOpts] = await Promise.all([
          dependenciesPromise,
          recordPromise,
          fetchWarehouseOptions().catch(() => []),
          fetchLocationOptions().catch(() => []),
        ]);

        if (cancelled) return;
        setDependencies(loadedDependencies);
        setWarehouseOptions(whOpts);
        setLocationOptions(locOpts);

        let hydratedRecord = loadedRecord;
        if (mode !== "create" && loadedRecord.referenceTransactionId) {
          try {
            const referenceSale = await getRetailSaleReferenceById(
              loadedRecord.referenceTransactionId,
              loadedRecord.id,
            );
            hydratedRecord = hydrateRetailReturnFromReference(
              loadedRecord,
              referenceSale,
            );
          } catch (referenceError) {
            console.error(referenceError);
            setErrorMessage(
              referenceError instanceof Error
                ? referenceError.message
                : "Failed to load the original POS Sale.",
            );
          }
        }

        if (!cancelled) {
          setFormData(synchronizeReturnTotals(hydratedRecord));
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Failed to load the POS Return form.",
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
    if (isViewMode) return "View POS Return";
    if (isEditMode) return "Edit POS Return";
    return "Create POS Return";
  }, [isEditMode, isViewMode]);

  const refundPaid = formData.payments.reduce(
    (sum, payment) => sum + Math.max(0, Number(payment.amount) || 0),
    0,
  );
  const refundBalance = Math.abs(roundRefundCurrency(formData.totalAmount - refundPaid));
  const returnDateError =
    formData.referenceTransactionDate &&
    formData.transactionDate &&
    formData.transactionDate < formData.referenceTransactionDate
      ? `Return date cannot be earlier than the original sale date (${formData.referenceTransactionDate}).`
      : "";
  const enabledReferenceCount = dependencies.referenceSales.filter(
    (option) => !option.disabled,
  ).length;

  async function selectReferenceSale(referenceId: string) {
    if (!referenceId) {
      setFormData(cloneEmptyFormData());
      return;
    }

    try {
      setLoadingReference(true);
      setErrorMessage("");
      const sale = await getRetailSaleReferenceById(referenceId);
      const returnData = createRetailReturnFromSale(sale);
      setFormData(synchronizeReturnTotals(returnData));
    } catch (error) {
      console.error(error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to load the selected POS Sale.",
      );
    } finally {
      setLoadingReference(false);
    }
  }

  function updateDetailQuantity(detailId: number, quantity: number) {
    setFormData((previous) =>
      synchronizeReturnTotals({
        ...previous,
        details: previous.details.map((detail) =>
          detail.id === detailId ? { ...detail, quantity } : detail,
        ),
      }),
    );
  }

  function addPayment() {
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
    setFormData((previous) => ({
      ...previous,
      payments: previous.payments.map((payment) =>
        payment.id === paymentId ? { ...payment, [key]: value } : payment,
      ),
    }));
  }

  function removePayment(paymentId: number) {
    setFormData((previous) => {
      const filtered = previous.payments.filter(
        (payment) => payment.id !== paymentId,
      );
      return {
        ...previous,
        payments: filtered.length
          ? filtered
          : [createRetailPayment(Date.now())],
      };
    });
  }

  function setFullRefund(paymentId: number) {
    setFormData((previous) => {
      const otherRefunds = previous.payments.reduce(
        (sum, payment) =>
          payment.id === paymentId ? sum : sum + Math.max(0, Number(payment.amount) || 0),
        0,
      );
      const remainingRefund = roundRefundCurrency(
        Math.max(0, previous.totalAmount - otherRefunds),
      );
      return {
        ...previous,
        payments: previous.payments.map((payment) =>
          payment.id === paymentId
            ? { ...payment, amount: remainingRefund }
            : payment,
        ),
      };
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isViewMode || saving) return;

    try {
      setSaving(true);
      setErrorMessage("");

      if (returnDateError) {
        setErrorMessage(returnDateError);
        return;
      }

      const isBinManagedWh = Boolean(
        warehouseOptions.find((w) => String(w.value) === String(formData.warehouse))?.binManaged,
      );
      if (isBinManagedWh && !formData.location) {
        setErrorMessage("Return Bin / Location is required for this bin-managed warehouse.");
        return;
      }

      if (isEditMode) {
        await updateRetailReturn(id || "", formData);
      } else {
        await createRetailReturn(formData);
      }

      router.push("/retail-pos/posreturn");
      router.refresh();
    } catch (error) {
      console.error("Failed to save POS return:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to save POS return.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 px-10 py-10 font-sans">
        <div className="h-1 w-full overflow-hidden bg-slate-200">
          <div className="h-full animate-linear-loading bg-red-200" />
        </div>
        <div className="py-24 text-center text-sm font-medium text-slate-400">
          Loading POS Return data from the backend...
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="min-h-screen bg-slate-50 px-6 pb-28 font-sans lg:px-10"
    >
      <div className="sticky top-0 z-10 mx-auto flex items-center justify-between bg-slate-50 py-8">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-red-600 p-3 text-white">
            <RotateCcw size={22} />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              {pageTitle}
            </h1>
            <p className="text-xs font-medium text-slate-500">
              {isViewMode
                ? "Review a completed retail return transaction."
                : "Create a return from a real POS Sale and its backend detail IDs."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/retail-pos/posreturn")}
            className="flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold uppercase text-slate-500 transition-colors hover:bg-white"
          >
            <Undo2 size={16} /> Back
          </button>
          {!isViewMode && (
            <button
              type="submit"
              disabled={saving || loadingReference}
              className="flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save size={16} />
              {saving ? "Saving..." : isEditMode ? "Update Return" : "Complete Return"}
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

        {mode === "create" && enabledReferenceCount === 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
            No eligible POS Sales transaction is available for return. Complete a POS Sale first.
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="mb-7 flex items-center gap-3 border-b border-slate-100 pb-5">
            <PackageCheck size={20} className="text-red-600" />
            <div>
              <h2 className="text-sm font-bold uppercase text-slate-800">
                Return Information
              </h2>
              <p className="text-xs text-slate-500">
                The original sale controls the customer, warehouse, products and refundable values.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            <Field label="Return No">
              <input
                value={formData.transactionNo || "Generated by backend"}
                disabled
                className="field-input"
              />
            </Field>

            <Field label="Return Date" required>
              <input
                type="date"
                value={formData.transactionDate}
                min={formData.referenceTransactionDate || undefined}
                disabled={isViewMode}
                onChange={(event) =>
                  setFormData((previous) => ({
                    ...previous,
                    transactionDate: event.target.value,
                  }))
                }
                className={`field-input ${returnDateError ? "border-red-400" : ""}`}
              />
              {returnDateError ? (
                <p className="mt-1.5 text-xs font-medium text-red-600">{returnDateError}</p>
              ) : formData.referenceTransactionDate ? (
                <p className="mt-1.5 text-xs text-slate-400">
                  Original sale date: {formData.referenceTransactionDate}
                </p>
              ) : null}
            </Field>

            <div className="md:col-span-2">
              <Field label="Reference POS Sale" required>
                <SearchableSelect
                  value={formData.referenceTransactionId || ""}
                  disabled={isViewMode || isEditMode || loadingReference}
                  onChange={(event) => selectReferenceSale(event.target.value)}
                  className="field-input"
                >
                  <option value="">
                    {loadingReference ? "Loading selected sale..." : "Select completed POS Sale"}
                  </option>
                  {dependencies.referenceSales.map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                      disabled={option.disabled}
                    >
                      {option.label}{option.meta ? ` · ${option.meta}` : ""}
                    </option>
                  ))}
                </SearchableSelect>
              </Field>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase text-slate-500">
                <UserRound size={16} /> Customer
              </div>
              <p className="font-semibold text-slate-900">
                {formData.customerName ||
                  formData.walkInCustomerName ||
                  (formData.customer !== WALK_IN_CUSTOMER && formData.customer
                    ? `Customer ID ${formData.customer}`
                    : "Walk-in Customer")}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {[
                  formData.customerCode ? `Code: ${formData.customerCode}` : "",
                  formData.customer !== WALK_IN_CUSTOMER && formData.customer
                    ? `Customer ID: ${formData.customer}`
                    : "",
                  formData.walkInCustomerPhone
                    ? `Phone: ${formData.walkInCustomerPhone}`
                    : "",
                ]
                  .filter(Boolean)
                  .join(" · ") || "Walk-in customer"}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase text-slate-500">
                <Warehouse size={16} /> Return Warehouse
              </div>
              <p className="font-semibold text-slate-900">
                {formData.warehouseName ||
                  (formData.warehouse
                    ? `Warehouse ID ${formData.warehouse}`
                    : "Warehouse unavailable")}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {[
                  formData.warehouseCode
                    ? `Code: ${formData.warehouseCode}`
                    : "",
                  formData.warehouse
                    ? `Warehouse ID: ${formData.warehouse}`
                    : "",
                ]
                  .filter(Boolean)
                  .join(" · ") || "Warehouse reference unavailable"}
              </p>
              {formData.warehouse && (
                <div className="mt-3">
                  <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                    Return Bin / Location
                    {warehouseOptions.find((w) => String(w.value) === String(formData.warehouse))?.binManaged && (
                      <span className="ml-1 text-red-500">*</span>
                    )}
                  </label>
                  <select
                    disabled={isViewMode}
                    value={formData.location || ""}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, location: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-red-500 disabled:bg-slate-100"
                  >
                    <option value="">Select Return Bin / Location...</option>
                    {locationOptions
                      .filter(
                        (loc) =>
                          !loc.warehouseId || String(loc.warehouseId) === String(formData.warehouse),
                      )
                      .map((loc) => (
                        <option key={loc.value} value={loc.value}>
                          {loc.label}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="mb-7 flex items-center justify-between border-b border-slate-100 pb-5">
            <div>
              <h2 className="text-sm font-bold uppercase text-slate-800">
                Return Items
              </h2>
              <p className="text-xs text-slate-500">
                Enter return quantities only against the original backend sale details.
              </p>
            </div>
            <span className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-600">
              {formData.details.filter((detail) => Number(detail.quantity) > 0).length} selected
            </span>
          </div>

          {formData.details.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-14 text-center text-sm text-slate-500">
              Select a reference POS Sale to load its original items.
            </div>
          ) : (
            <div className="space-y-4">
              {formData.details.map((detail, index) => (
                <ReturnLine
                  key={detail.id}
                  detail={detail}
                  index={index}
                  disabled={isViewMode}
                  onQuantityChange={(quantity) =>
                    updateDetailQuantity(detail.id, quantity)
                  }
                />
              ))}
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm lg:col-span-2">
            <div className="mb-7 flex items-center justify-between border-b border-slate-100 pb-5">
              <div className="flex items-center gap-3">
                <CreditCard size={20} className="text-red-600" />
                <div>
                  <h2 className="text-sm font-bold uppercase text-slate-800">
                    Refund Payments
                  </h2>
                  <p className="text-xs text-slate-500">
                    Refund payment total must equal the POS Return total.
                  </p>
                </div>
              </div>
              {!isViewMode && (
                <button
                  type="button"
                  onClick={addPayment}
                  className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2 text-xs font-bold uppercase text-red-600 hover:bg-red-100"
                >
                  <Plus size={15} /> Add Refund
                </button>
              )}
            </div>

            <div className="space-y-4">
              {formData.payments.map((payment, index) => (
                <div
                  key={payment.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-5"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-500">
                      Refund {index + 1}
                    </span>
                    {!isViewMode && formData.payments.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePayment(payment.id)}
                        className="erp-delete-icon-button"
                        aria-label={`Remove refund ${index + 1}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <Field label="Refund Mode" required>
                      <select
                        value={payment.paymentMode}
                        disabled={isViewMode}
                        onChange={(event) =>
                          updatePayment(payment.id, "paymentMode", event.target.value)
                        }
                        className="field-input"
                      >
                        {retailPaymentModeOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Refund Amount" required>
                      <div className="flex gap-2">
                        <NumericInput
                          min={0}
                          value={payment.amount}
                          disabled={isViewMode}
                          allowDecimal
                          maxDecimals={2}
                          onValueChange={(value) =>
                            updatePayment(
                              payment.id,
                              "amount",
                              roundRefundCurrency(value),
                            )
                          }
                          className="field-input"
                        />
                        {!isViewMode && (
                          <button
                            type="button"
                            onClick={() => setFullRefund(payment.id)}
                            className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-[10px] font-bold uppercase text-slate-600 hover:bg-slate-50"
                          >
                            Full Refund
                          </button>
                        )}
                      </div>
                    </Field>

                    <Field label="Reference Number">
                      <input
                        value={payment.referenceNumber}
                        disabled={isViewMode}
                        onChange={(event) =>
                          updatePayment(
                            payment.id,
                            "referenceNumber",
                            event.target.value,
                          )
                        }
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
            <h2 className="mb-6 text-sm font-bold uppercase text-slate-800">
              Return Summary
            </h2>
            <div className="space-y-4 text-sm">
              <SummaryRow
                label="Return Subtotal (Excl. VAT)"
                value={formatCurrency(formData.subTotal ?? 0)}
              />
              <SummaryRow
                label="Return VAT"
                value={formatCurrency(formData.vatTotal ?? 0)}
              />
              <SummaryRow
                label="Return Total"
                value={formatCurrency(formData.totalAmount)}
                strong
              />
              <SummaryRow label="Refunded" value={formatCurrency(refundPaid)} />
              <SummaryRow
                label="Balance"
                value={formatCurrency(refundBalance)}
                danger={refundBalance > 0.009}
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
          border-color: rgb(220 38 38);
          box-shadow: 0 0 0 3px rgb(254 226 226 / 0.8);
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

function ReturnLine({
  detail,
  index,
  disabled,
  onQuantityChange,
}: {
  detail: RetailTransactionDetailFormData;
  index: number;
  disabled: boolean;
  onQuantityChange: (quantity: number) => void;
}) {
  const availableQuantity =
    detail.availableQuantity ?? detail.soldQuantity ?? 0;
  const overLimit = Number(detail.quantity) > availableQuantity;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-slate-900">
            {detail.productName || `Original Sale Item ${index + 1}`}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {[
              detail.productSku,
              detail.variantSku ? `Variant: ${detail.variantSku}` : (detail.variantId ? `Variant #${detail.variantId}` : ""),
              `Detail ID ${detail.sourceDetailId ?? "unavailable"}`
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <span className="rounded-lg bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm">
          {formatCurrency(detail.lineTotal)}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
        <ReadOnlyValue label="Sold Qty" value={String(detail.soldQuantity ?? 0)} />
        <ReadOnlyValue
          label="Already Returned"
          value={String(detail.alreadyReturnedQuantity ?? 0)}
        />
        <ReadOnlyValue
          label="Available Qty"
          value={String(availableQuantity)}
        />
        <Field label="Return Qty">
          <NumericInput
            min={0}
            value={detail.quantity}
            disabled={disabled || availableQuantity <= 0}
            allowDecimal
            maxDecimals={6}
            onValueChange={onQuantityChange}
            className={`field-input ${overLimit ? "border-red-400" : ""}`}
          />
        </Field>
        <ReadOnlyValue
          label="Refund Unit Value"
          value={formatCurrency(detail.unitPrice)}
        />
      </div>

      {overLimit && (
        <p className="mt-3 text-xs font-semibold text-red-600">
          Return quantity cannot exceed {availableQuantity}.
        </p>
      )}
    </div>
  );
}

function ReadOnlyValue({ label, value }: { label: string; value: string; }) {
  return (
    <div>
      <label className="mb-2 block text-xs font-bold uppercase text-slate-500">
        {label}
      </label>
      <div className="field-input bg-slate-50 text-slate-600">{value}</div>
    </div>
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
      <label className="mb-2 block text-xs font-bold uppercase text-slate-500">
        {label}
        {required ? <span className="text-red-500"> *</span> : null}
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
    <div
      className={`flex items-center justify-between rounded-xl px-4 py-3 ${strong ? "bg-slate-900 text-white" : "bg-slate-50"
        }`}
    >
      <span
        className={`font-semibold ${strong ? "text-white" : "text-slate-500"}`}
      >
        {label}
      </span>
      <span
        className={`${strong ? "text-lg font-black text-white" : "font-bold"} ${danger ? "text-red-600" : "text-slate-900"
          }`}
      >
        {value}
      </span>
    </div>
  );
}
