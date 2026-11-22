"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Clock,
  DollarSign,
  History,
  Lock,
  Play,
  RefreshCw,
  ShieldAlert,
  Sun,
  UserCheck,
  Wallet,
  X,
} from "lucide-react";
import {
  closeRestaurantDay,
  closeRestaurantShift,
  fetchRestaurantSessionStatus,
  openRestaurantDay,
  openRestaurantShift,
} from "@/services/restaurant-pos/restaurant-session-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import type { RestaurantPosSessionStatus } from "@/types/restaurant-pos/restaurant-session";

interface Props {
  warehouseId?: string | number | null;
  warehouseName?: string;
  onSessionChange?: (status: RestaurantPosSessionStatus) => void;
  compact?: boolean;
}

function fmtMoney(val: number | undefined | null): string {
  const n = Number(val ?? 0);
  return `৳${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtDateTime(val?: string | null): string {
  if (!val) return "—";
  try {
    return new Date(val).toLocaleString(undefined, {
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return val;
  }
}

export default function RestaurantShiftDayBar({
  warehouseId,
  warehouseName,
  onSessionChange,
  compact = false,
}: Props) {
  const [status, setStatus] = useState<RestaurantPosSessionStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState<{ value: string; label: string }[]>([]);
  const [error, setError] = useState<string>("");

  // Modals: "OPEN_DAY" | "OPEN_SHIFT" | "CLOSE_SHIFT" | "CLOSE_DAY" | "HISTORY" | null
  const [activeModal, setActiveModal] = useState<
    "OPEN_DAY" | "OPEN_SHIFT" | "CLOSE_SHIFT" | "CLOSE_DAY" | "HISTORY" | null
  >(null);
  const [submitting, setSubmitting] = useState(false);

  // Open Day Form
  const [businessDate, setBusinessDate] = useState<string>(
    () => new Date().toISOString().slice(0, 10),
  );
  const [openedByName, setOpenedByName] = useState<string>("Restaurant Manager");
  const [dayOpeningNotes, setDayOpeningNotes] = useState<string>("");

  // Open Shift Form
  const [cashierId, setCashierId] = useState<string>("");
  const [cashierName, setCashierName] = useState<string>("");
  const [openingCash, setOpeningCash] = useState<string>("5000");
  const [shiftOpeningNotes, setShiftOpeningNotes] = useState<string>("");

  // Close Shift Form
  const [countedClosingCash, setCountedClosingCash] = useState<string>("");
  const [shiftClosingNotes, setShiftClosingNotes] = useState<string>("");

  // Close Day Form
  const [closedByName, setClosedByName] = useState<string>("Restaurant Manager");
  const [dayClosingNotes, setDayClosingNotes] = useState<string>("");
  const [forceCloseDay, setForceCloseDay] = useState<boolean>(false);

  const onSessionChangeRef = useRef(onSessionChange);
  useEffect(() => {
    onSessionChangeRef.current = onSessionChange;
  }, [onSessionChange]);

  const loadStatus = useCallback(async () => {
    if (!warehouseId) return;
    try {
      setLoading(true);
      const data = await fetchRestaurantSessionStatus(warehouseId);
      setStatus(data);
      onSessionChangeRef.current?.(data);
    } catch (err) {
      console.error("Failed to fetch POS session status:", err);
    } finally {
      setLoading(false);
    }
  }, [warehouseId]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    fetchEmployeeOptions()
      .then((list) => {
        if (Array.isArray(list)) {
          setEmployees(list.map((e) => ({ value: String(e.value), label: e.label })));
        }
      })
      .catch(() => {});
  }, []);

  const handleOpenDaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!warehouseId) {
      setError("Please select an Outlet first.");
      return;
    }
    try {
      setSubmitting(true);
      setError("");
      await openRestaurantDay({
        warehouseId,
        businessDate,
        openedByName: openedByName.trim() || "Restaurant Manager",
        openingNotes: dayOpeningNotes.trim(),
      });
      setActiveModal(null);
      await loadStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to open Business Day.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenShiftSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!warehouseId) {
      setError("Please select an Outlet first.");
      return;
    }
    try {
      setSubmitting(true);
      setError("");
      const selectedEmp = employees.find((emp) => emp.value === cashierId);
      await openRestaurantShift({
        warehouseId,
        cashierId: cashierId ? Number(cashierId) : null,
        cashierName: selectedEmp?.label || cashierName.trim() || "Cashier",
        openingCash: Number(openingCash || 0),
        openingNotes: shiftOpeningNotes.trim(),
      });
      setActiveModal(null);
      await loadStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to open Cashier Shift.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseShiftSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!status?.activeShift) return;
    try {
      setSubmitting(true);
      setError("");
      await closeRestaurantShift(status.activeShift.id, {
        countedClosingCash: Number(countedClosingCash || 0),
        closingNotes: shiftClosingNotes.trim(),
      });
      setActiveModal(null);
      await loadStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to close Cashier Shift.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseDaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!status?.activeDay) return;
    try {
      setSubmitting(true);
      setError("");
      await closeRestaurantDay(status.activeDay.id, {
        closedByName: closedByName.trim() || "Restaurant Manager",
        closingNotes: dayClosingNotes.trim(),
        forceClose: forceCloseDay,
      });
      setActiveModal(null);
      await loadStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to close Business Day.");
    } finally {
      setSubmitting(false);
    }
  };

  const openCloseShiftModal = () => {
    setError("");
    const expected = status?.activeShift?.expectedClosingCash ?? 0;
    setCountedClosingCash(String(expected));
    setShiftClosingNotes("");
    setActiveModal("CLOSE_SHIFT");
  };

  const openCloseDayModal = () => {
    setError("");
    setDayClosingNotes("");
    setForceCloseDay(false);
    setActiveModal("CLOSE_DAY");
  };

  const activeDay = status?.activeDay;
  const activeShift = status?.activeShift;
  const dayOpen = Boolean(status?.dayOpen && activeDay);
  const shiftOpen = Boolean(status?.shiftOpen && activeShift);
  const outletLabel = warehouseName || status?.warehouseName || (warehouseId ? `Outlet #${warehouseId}` : "Outlet");

  const expectedDrawerCash = activeShift?.expectedClosingCash ?? 0;
  const liveVariance = Number((Number(countedClosingCash || 0) - expectedDrawerCash).toFixed(2));

  return (
    <>
      <div
        className={`rounded-3xl border shadow-sm transition-all ${
          compact ? "p-3.5" : "p-5 mb-6"
        } ${
          dayOpen && shiftOpen
            ? "border-emerald-200/80 bg-gradient-to-r from-emerald-50/70 via-white to-blue-50/40"
            : dayOpen && !shiftOpen
              ? "border-amber-200 bg-gradient-to-r from-amber-50/80 via-white to-amber-50/30"
              : "border-rose-200 bg-gradient-to-r from-rose-50/80 via-white to-slate-50"
        }`}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: Business Day & Shift Status Badges */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Step 1: Business Day Pill */}
            <div
              className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-2 ${
                dayOpen
                  ? "border-emerald-200 bg-white text-emerald-900"
                  : "border-rose-200 bg-rose-100/70 text-rose-900"
              }`}
            >
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                  dayOpen ? "bg-emerald-100 text-emerald-700" : "bg-rose-200 text-rose-700"
                }`}
              >
                <Sun size={16} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Business Day
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                      dayOpen ? "bg-emerald-100 text-emerald-700" : "bg-rose-200 text-rose-800"
                    }`}
                  >
                    {dayOpen ? "OPEN" : "CLOSED"}
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-800">
                  {dayOpen && activeDay
                    ? `${activeDay.businessDate} (${activeDay.dayNo})`
                    : `No Active Day for ${outletLabel}`}
                </div>
              </div>
            </div>

            {/* Step 2: Cashier Shift Pill */}
            <div
              className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-2 ${
                shiftOpen
                  ? "border-blue-200 bg-white text-blue-900"
                  : "border-amber-200 bg-amber-50/80 text-amber-900"
              }`}
            >
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                  shiftOpen ? "bg-blue-100 text-blue-700" : "bg-amber-200/70 text-amber-800"
                }`}
              >
                <Wallet size={16} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Cashier Shift
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                      shiftOpen ? "bg-blue-100 text-blue-700" : "bg-amber-200 text-amber-800"
                    }`}
                  >
                    {shiftOpen ? "OPEN" : "CLOSED"}
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-800">
                  {shiftOpen && activeShift
                    ? `${activeShift.shiftNo} · ${activeShift.cashierName || "Cashier"}`
                    : dayOpen
                      ? "Open a Shift to start taking orders"
                      : "Waiting for Day Open"}
                </div>
              </div>
            </div>

            {/* Live Drawer Balance Pill when Shift is Open */}
            {shiftOpen && activeShift && !compact && (
              <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white px-4 py-2 text-xs">
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400">
                    Opening Float
                  </span>
                  <span className="font-black text-slate-700">
                    {fmtMoney(activeShift.openingCash)}
                  </span>
                </div>
                <div className="h-6 w-px bg-slate-200" />
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400">
                    Shift Cash Sales
                  </span>
                  <span className="font-black text-emerald-600">
                    +{fmtMoney(activeShift.cashSales)}
                  </span>
                </div>
                <div className="h-6 w-px bg-slate-200" />
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400">
                    Expected Drawer Cash
                  </span>
                  <span className="font-black text-slate-900">
                    {fmtMoney(activeShift.expectedClosingCash)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right: Action Buttons (Day Open -> Shift Open -> Shift Close -> Day Close) */}
          <div className="flex flex-wrap items-center gap-2.5">
            {!dayOpen && (
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setBusinessDate(new Date().toISOString().slice(0, 10));
                  setActiveModal("OPEN_DAY");
                }}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-all hover:bg-emerald-700 cursor-pointer"
              >
                <Play size={14} />
                1. Day Open
              </button>
            )}

            {dayOpen && !shiftOpen && (
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setOpeningCash("5000");
                  setActiveModal("OPEN_SHIFT");
                }}
                className="flex items-center gap-2 rounded-xl bg-accent-blue px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-all hover:bg-blue-700 cursor-pointer"
              >
                <Wallet size={14} />
                2. Shift Open
              </button>
            )}

            {dayOpen && shiftOpen && (
              <button
                type="button"
                onClick={openCloseShiftModal}
                className="flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-all hover:bg-amber-700 cursor-pointer"
              >
                <Lock size={14} />
                3. Shift Close (X-Report)
              </button>
            )}

            {dayOpen && (
              <button
                type="button"
                onClick={openCloseDayModal}
                disabled={shiftOpen}
                title={
                  shiftOpen
                    ? "Close the active Cashier Shift first before running Day Close"
                    : "Close Business Day (End-of-Day Z-Report)"
                }
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all ${
                  shiftOpen
                    ? "border border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed"
                    : "bg-slate-900 text-white shadow-sm hover:bg-slate-800 cursor-pointer"
                }`}
              >
                <CalendarCheck size={14} />
                4. Day Close (Z-Report)
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setError("");
                void loadStatus();
                setActiveModal("HISTORY");
              }}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50 cursor-pointer"
              title="View Shift & Day History (X/Z Reports)"
            >
              <History size={15} />
              <span>Register</span>
            </button>

            <button
              type="button"
              onClick={() => void loadStatus()}
              disabled={loading}
              className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 hover:bg-slate-50"
              title="Refresh Session Status"
            >
              <RefreshCw size={14} className={loading ? "animate-spin text-accent-blue" : ""} />
            </button>
          </div>
        </div>
      </div>

      {/* MODAL 1: DAY OPEN */}
      {activeModal === "OPEN_DAY" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl bg-emerald-100 p-2 text-emerald-700">
                  <Sun size={20} />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Open Business Day</h3>
                  <p className="text-xs text-slate-500">Outlet: {outletLabel}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={(e) => void handleOpenDaySubmit(e)} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Business Date *
                </label>
                <input
                  type="date"
                  required
                  value={businessDate}
                  onChange={(e) => setBusinessDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Opened By (Manager) *
                </label>
                <input
                  type="text"
                  required
                  value={openedByName}
                  onChange={(e) => setOpenedByName(e.target.value)}
                  placeholder="Manager name"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Opening Remarks (Optional)
                </label>
                <textarea
                  rows={2}
                  value={dayOpeningNotes}
                  onChange={(e) => setDayOpeningNotes(e.target.value)}
                  placeholder="Any notes for today's service..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="rounded-xl px-4 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold uppercase text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Play size={14} />
                  {submitting ? "Opening..." : "Confirm Day Open"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: SHIFT OPEN */}
      {activeModal === "OPEN_SHIFT" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl bg-blue-100 p-2 text-blue-700">
                  <Wallet size={20} />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Open Cashier Shift</h3>
                  <p className="text-xs text-slate-500">
                    Business Day: <strong>{activeDay?.businessDate}</strong> ({activeDay?.dayNo})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={(e) => void handleOpenShiftSubmit(e)} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Select Cashier (Employee)
                </label>
                <select
                  value={cashierId}
                  onChange={(e) => {
                    setCashierId(e.target.value);
                    const found = employees.find((emp) => emp.value === e.target.value);
                    if (found) setCashierName(found.label);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-accent-blue"
                >
                  <option value="">-- Select Cashier or Enter Name Below --</option>
                  {employees.map((emp) => (
                    <option key={emp.value} value={emp.value}>
                      {emp.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Cashier Name *
                </label>
                <input
                  type="text"
                  required
                  value={cashierName}
                  onChange={(e) => setCashierName(e.target.value)}
                  placeholder="e.g. Morning Cashier / Rahim"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-accent-blue"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Opening Cash Float in Drawer (৳) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={openingCash}
                  onChange={(e) => setOpeningCash(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-base font-black text-slate-900 outline-none focus:border-accent-blue"
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  Starting petty/change cash placed in the till drawer at shift start.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Shift Opening Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={shiftOpeningNotes}
                  onChange={(e) => setShiftOpeningNotes(e.target.value)}
                  placeholder="Morning / Evening shift handover remarks..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="rounded-xl px-4 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-1.5 rounded-xl bg-accent-blue px-5 py-2.5 text-xs font-bold uppercase text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
                >
                  <UserCheck size={14} />
                  {submitting ? "Opening..." : "Confirm Shift Open"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: SHIFT CLOSE (X-REPORT & CASH DRAWER RECONCILIATION) */}
      {activeModal === "CLOSE_SHIFT" && activeShift && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl bg-amber-100 p-2 text-amber-700">
                  <Lock size={20} />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Close Cashier Shift (X-Report)
                  </h3>
                  <p className="text-xs text-slate-500">
                    {activeShift.shiftNo} · Cashier: <strong>{activeShift.cashierName}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            {/* Cash Drawer Reconciliation Card */}
            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
              <div className="text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2">
                Cash Drawer Calculation
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Opening Cash Float:</span>
                <span className="font-bold text-slate-900">{fmtMoney(activeShift.openingCash)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>+ Cash Sales Collected:</span>
                <span className="font-bold">+{fmtMoney(activeShift.cashSales)}</span>
              </div>
              <div className="flex justify-between text-rose-600">
                <span>- Cash Refunds Paid Out:</span>
                <span className="font-bold">-{fmtMoney(activeShift.cashRefunds)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-black text-slate-900">
                <span>Expected Cash in Drawer:</span>
                <span>{fmtMoney(activeShift.expectedClosingCash)}</span>
              </div>
            </div>

            {/* Other Payment Modes Summary */}
            <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-slate-100 bg-white p-3">
                <span className="block text-[10px] font-bold uppercase text-slate-400">
                  Card Sales
                </span>
                <span className="font-black text-slate-800">{fmtMoney(activeShift.cardSales)}</span>
              </div>
              <div className="rounded-xl border border-slate-100 bg-white p-3">
                <span className="block text-[10px] font-bold uppercase text-slate-400">
                  MFS (bKash/Nagad)
                </span>
                <span className="font-black text-slate-800">{fmtMoney(activeShift.mfsSales)}</span>
              </div>
              <div className="rounded-xl border border-slate-100 bg-white p-3">
                <span className="block text-[10px] font-bold uppercase text-slate-400">
                  Advance Adjusted
                </span>
                <span className="font-black text-slate-800">
                  {fmtMoney(activeShift.advanceAdjusted)}
                </span>
              </div>
              <div className="rounded-xl border border-slate-100 bg-white p-3">
                <span className="block text-[10px] font-bold uppercase text-slate-400">
                  Loyalty Redeemed
                </span>
                <span className="font-black text-slate-800">
                  {fmtMoney(activeShift.loyaltyRedeemed)}
                </span>
              </div>
            </div>

            <form onSubmit={(e) => void handleCloseShiftSubmit(e)} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                  Physical Counted Cash in Drawer (৳) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={countedClosingCash}
                  onChange={(e) => setCountedClosingCash(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-lg font-black text-slate-900 outline-none focus:border-amber-600"
                />
              </div>

              {/* Live Variance Indicator */}
              <div
                className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-xs font-bold ${
                  Math.abs(liveVariance) < 0.01
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : liveVariance > 0
                      ? "border-blue-200 bg-blue-50 text-blue-800"
                      : "border-rose-200 bg-rose-50 text-rose-800"
                }`}
              >
                <span>
                  {Math.abs(liveVariance) < 0.01
                    ? "Drawer Balanced (Exact Match)"
                    : liveVariance > 0
                      ? "Cash Over (Surplus)"
                      : "Cash Short (Deficit)"}
                </span>
                <span className="text-sm font-black">
                  {liveVariance > 0 ? `+${fmtMoney(liveVariance)}` : fmtMoney(liveVariance)}
                </span>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Closing / Handover Notes
                </label>
                <textarea
                  rows={2}
                  value={shiftClosingNotes}
                  onChange={(e) => setShiftClosingNotes(e.target.value)}
                  placeholder="Notes on cash handover or variance explanation..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-amber-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="rounded-xl px-4 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-1.5 rounded-xl bg-amber-600 px-5 py-2.5 text-xs font-bold uppercase text-white shadow-sm hover:bg-amber-700 disabled:opacity-60"
                >
                  <Lock size={14} />
                  {submitting ? "Closing Shift..." : "Confirm Shift Close"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: DAY CLOSE (END OF DAY Z-REPORT) */}
      {activeModal === "CLOSE_DAY" && activeDay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl bg-slate-900 p-2 text-white">
                  <CalendarCheck size={20} />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Close Business Day (EOD Z-Report)
                  </h3>
                  <p className="text-xs text-slate-500">
                    {activeDay.dayNo} · Date: <strong>{activeDay.businessDate}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            {/* Pre-Close Checklist */}
            <div className="mt-4 space-y-2">
              <div
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
                  status.openShiftsCount === 0
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-rose-200 bg-rose-50 text-rose-800"
                }`}
              >
                <span className="flex items-center gap-2">
                  {status.openShiftsCount === 0 ? (
                    <CheckCircle2 size={15} />
                  ) : (
                    <ShieldAlert size={15} />
                  )}
                  All Cashier Shifts Closed
                </span>
                <span>{status.openShiftsCount} Open</span>
              </div>

              <div
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
                  status.unsettledOrdersCount === 0
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                <span className="flex items-center gap-2">
                  {status.unsettledOrdersCount === 0 ? (
                    <CheckCircle2 size={15} />
                  ) : (
                    <AlertTriangle size={15} />
                  )}
                  Active / Unsettled Table Orders
                </span>
                <span>{status.unsettledOrdersCount} Active</span>
              </div>
            </div>

            {/* Z-Report Summary */}
            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
              <div className="text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1">
                End-of-Day Z-Report Summary
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Shifts Operated:</span>
                <span className="font-bold text-slate-900">{activeDay.totalShiftsCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Orders:</span>
                <span className="font-bold text-slate-900">{activeDay.totalOrdersCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Gross Sales (Paid):</span>
                <span className="font-bold text-emerald-700">
                  {fmtMoney(activeDay.grossSalesAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Returns / Refunds:</span>
                <span className="font-bold text-rose-600">-{fmtMoney(activeDay.returnsAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-black text-slate-900">
                <span>Net Sales:</span>
                <span>{fmtMoney(activeDay.netSalesAmount)}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 text-[11px]">
                <div>
                  <span className="text-slate-400 block">Cash</span>
                  <span className="font-bold text-slate-800">
                    {fmtMoney(activeDay.cashCollected)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Card</span>
                  <span className="font-bold text-slate-800">
                    {fmtMoney(activeDay.cardCollected)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">MFS</span>
                  <span className="font-bold text-slate-800">
                    {fmtMoney(activeDay.mfsCollected)}
                  </span>
                </div>
              </div>
            </div>

            <form onSubmit={(e) => void handleCloseDaySubmit(e)} className="mt-5 space-y-4">
              {status.unsettledOrdersCount > 0 && (
                <label className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={forceCloseDay}
                    onChange={(e) => setForceCloseDay(e.target.checked)}
                    className="mt-0.5 rounded"
                  />
                  <span>
                    Carry over / allow closing with{" "}
                    <strong>{status.unsettledOrdersCount} unsettled order(s)</strong> still on the
                    floor.
                  </span>
                </label>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Closed By (Manager) *
                </label>
                <input
                  type="text"
                  required
                  value={closedByName}
                  onChange={(e) => setClosedByName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  End-of-Day Closing Remarks
                </label>
                <textarea
                  rows={2}
                  value={dayClosingNotes}
                  onChange={(e) => setDayClosingNotes(e.target.value)}
                  placeholder="EOD reconciliation notes..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="rounded-xl px-4 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || status.openShiftsCount > 0}
                  className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold uppercase text-white shadow-sm hover:bg-slate-800 disabled:opacity-50"
                >
                  <CalendarCheck size={14} />
                  {submitting ? "Closing Day..." : "Confirm Day Close (Z-Report)"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: SHIFT & DAY HISTORY REGISTER */}
      {activeModal === "HISTORY" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-4xl rounded-3xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  Shift (X-Report) & Business Day (Z-Report) Register
                </h3>
                <p className="text-xs text-slate-500">
                  Historical log of all opened/closed days and cashier shifts for {outletLabel}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 space-y-6">
              {/* Shifts Table */}
              <div>
                <h4 className="mb-2.5 flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-600">
                  <Clock size={14} className="text-accent-blue" />
                  Recent Cashier Shifts (X-Reports)
                </h4>
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2.5">Shift No</th>
                        <th className="px-3 py-2.5">Business Date</th>
                        <th className="px-3 py-2.5">Cashier</th>
                        <th className="px-3 py-2.5">Opened / Closed</th>
                        <th className="px-3 py-2.5 text-right">Opening Float</th>
                        <th className="px-3 py-2.5 text-right">Cash Sales</th>
                        <th className="px-3 py-2.5 text-right">Expected Cash</th>
                        <th className="px-3 py-2.5 text-right">Counted Cash</th>
                        <th className="px-3 py-2.5 text-right">Variance</th>
                        <th className="px-3 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(status?.recentShifts || []).length === 0 ? (
                        <tr>
                          <td colSpan={10} className="px-4 py-6 text-center text-slate-400">
                            No shifts recorded yet.
                          </td>
                        </tr>
                      ) : (
                        (status?.recentShifts || []).map((sh) => (
                          <tr key={sh.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-2.5 font-bold text-slate-900">{sh.shiftNo}</td>
                            <td className="px-3 py-2.5 text-slate-600">{sh.businessDate || "—"}</td>
                            <td className="px-3 py-2.5 font-semibold text-slate-700">
                              {sh.cashierName || "—"}
                            </td>
                            <td className="px-3 py-2.5 text-[11px] text-slate-500">
                              {fmtDateTime(sh.openedAt)} → {fmtDateTime(sh.closedAt)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold">
                              {fmtMoney(sh.openingCash)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold text-emerald-700">
                              {fmtMoney(sh.cashSales)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-bold">
                              {fmtMoney(sh.expectedClosingCash)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-bold">
                              {sh.status === "CLOSED" ? fmtMoney(sh.countedClosingCash) : "—"}
                            </td>
                            <td
                              className={`px-3 py-2.5 text-right font-bold ${
                                sh.varianceAmount < 0
                                  ? "text-rose-600"
                                  : sh.varianceAmount > 0
                                    ? "text-blue-600"
                                    : "text-emerald-600"
                              }`}
                            >
                              {sh.status === "CLOSED" ? fmtMoney(sh.varianceAmount) : "—"}
                            </td>
                            <td className="px-3 py-2.5">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                                  sh.status === "OPEN"
                                    ? "bg-blue-100 text-blue-700"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {sh.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Business Days Table */}
              <div>
                <h4 className="mb-2.5 flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-600">
                  <DollarSign size={14} className="text-emerald-600" />
                  Recent Business Days (Z-Reports)
                </h4>
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2.5">Day No</th>
                        <th className="px-3 py-2.5">Business Date</th>
                        <th className="px-3 py-2.5">Opened / Closed By</th>
                        <th className="px-3 py-2.5 text-right">Shifts</th>
                        <th className="px-3 py-2.5 text-right">Orders</th>
                        <th className="px-3 py-2.5 text-right">Gross Sales</th>
                        <th className="px-3 py-2.5 text-right">Returns</th>
                        <th className="px-3 py-2.5 text-right">Net Sales</th>
                        <th className="px-3 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(status?.recentDays || []).length === 0 ? (
                        <tr>
                          <td colSpan={9} className="px-4 py-6 text-center text-slate-400">
                            No business days recorded yet.
                          </td>
                        </tr>
                      ) : (
                        (status?.recentDays || []).map((d) => (
                          <tr key={d.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-2.5 font-bold text-slate-900">{d.dayNo}</td>
                            <td className="px-3 py-2.5 font-semibold text-slate-700">
                              {d.businessDate}
                            </td>
                            <td className="px-3 py-2.5 text-[11px] text-slate-500">
                              {d.openedByName || "Manager"}
                              {d.closedByName ? ` → ${d.closedByName}` : ""}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold">
                              {d.totalShiftsCount}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold">
                              {d.totalOrdersCount}
                            </td>
                            <td className="px-3 py-2.5 text-right font-bold text-emerald-700">
                              {fmtMoney(d.grossSalesAmount)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold text-rose-600">
                              {fmtMoney(d.returnsAmount)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-black text-slate-900">
                              {fmtMoney(d.netSalesAmount)}
                            </td>
                            <td className="px-3 py-2.5">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                                  d.status === "OPEN"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {d.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
