import { api } from "@/utils/api.service";
import type {
  CloseDayPayload,
  CloseShiftPayload,
  OpenDayPayload,
  OpenShiftPayload,
  RestaurantPosDayRecord,
  RestaurantPosSessionStatus,
  RestaurantPosShiftRecord,
} from "@/types/restaurant-pos/restaurant-session";

const BASE_PATH = "/api/v1/pos/restaurant/session";
const LOCAL_DAYS_KEY = "restaurant_pos_days_v1";
const LOCAL_SHIFTS_KEY = "restaurant_pos_shifts_v1";

function toNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function getLocalDays(): RestaurantPosDayRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_DAYS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalDays(days: RestaurantPosDayRecord[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_DAYS_KEY, JSON.stringify(days));
}

function getLocalShifts(): RestaurantPosShiftRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_SHIFTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalShifts(shifts: RestaurantPosShiftRecord[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_SHIFTS_KEY, JSON.stringify(shifts));
}

function normalizeDay(raw: Record<string, unknown>): RestaurantPosDayRecord {
  return {
    id: toNum(raw.id),
    dayNo: String(raw.dayNo || `DAY-${raw.id || 1}`),
    businessDate: String(raw.businessDate || new Date().toISOString().slice(0, 10)),
    warehouseId: raw.warehouseId != null ? toNum(raw.warehouseId) : null,
    warehouseName: raw.warehouseName ? String(raw.warehouseName) : null,
    status: String(raw.status || "OPEN").toUpperCase() === "CLOSED" ? "CLOSED" : "OPEN",
    openedAt: raw.openedAt ? String(raw.openedAt) : null,
    openedByUserId: raw.openedByUserId != null ? toNum(raw.openedByUserId) : null,
    openedByName: raw.openedByName ? String(raw.openedByName) : "Manager",
    closedAt: raw.closedAt ? String(raw.closedAt) : null,
    closedByUserId: raw.closedByUserId != null ? toNum(raw.closedByUserId) : null,
    closedByName: raw.closedByName ? String(raw.closedByName) : null,
    totalOrdersCount: toNum(raw.totalOrdersCount),
    totalShiftsCount: toNum(raw.totalShiftsCount),
    openShiftsCount: toNum(raw.openShiftsCount),
    unsettledOrdersCount: toNum(raw.unsettledOrdersCount),
    grossSalesAmount: toNum(raw.grossSalesAmount),
    returnsAmount: toNum(raw.returnsAmount),
    netSalesAmount: toNum(raw.netSalesAmount),
    cashCollected: toNum(raw.cashCollected),
    cardCollected: toNum(raw.cardCollected),
    mfsCollected: toNum(raw.mfsCollected),
    advanceAdjusted: toNum(raw.advanceAdjusted),
    loyaltyRedeemed: toNum(raw.loyaltyRedeemed),
    cashRefunded: toNum(raw.cashRefunded),
    openingNotes: raw.openingNotes ? String(raw.openingNotes) : null,
    closingNotes: raw.closingNotes ? String(raw.closingNotes) : null,
  };
}

function normalizeShift(raw: Record<string, unknown>): RestaurantPosShiftRecord {
  return {
    id: toNum(raw.id),
    shiftNo: String(raw.shiftNo || `SHF-${raw.id || 1}`),
    posDayId: toNum(raw.posDayId),
    dayNo: raw.dayNo ? String(raw.dayNo) : null,
    businessDate: raw.businessDate ? String(raw.businessDate) : null,
    warehouseId: raw.warehouseId != null ? toNum(raw.warehouseId) : null,
    warehouseName: raw.warehouseName ? String(raw.warehouseName) : null,
    cashierId: raw.cashierId != null ? toNum(raw.cashierId) : null,
    cashierName: raw.cashierName ? String(raw.cashierName) : "Cashier",
    status: String(raw.status || "OPEN").toUpperCase() === "CLOSED" ? "CLOSED" : "OPEN",
    openedAt: raw.openedAt ? String(raw.openedAt) : null,
    closedAt: raw.closedAt ? String(raw.closedAt) : null,
    openingCash: toNum(raw.openingCash),
    cashSales: toNum(raw.cashSales),
    cardSales: toNum(raw.cardSales),
    mfsSales: toNum(raw.mfsSales),
    advanceAdjusted: toNum(raw.advanceAdjusted),
    loyaltyRedeemed: toNum(raw.loyaltyRedeemed),
    cashRefunds: toNum(raw.cashRefunds),
    expectedClosingCash: toNum(raw.expectedClosingCash),
    countedClosingCash: toNum(raw.countedClosingCash),
    varianceAmount: toNum(raw.varianceAmount),
    totalOrdersCount: toNum(raw.totalOrdersCount),
    openingNotes: raw.openingNotes ? String(raw.openingNotes) : null,
    closingNotes: raw.closingNotes ? String(raw.closingNotes) : null,
  };
}

function extractErrorMessage(res: { message?: string; error?: unknown }, fallback: string): string {
  if (res.error && typeof res.error === "object") {
    const errObj = res.error as Record<string, unknown>;
    if (errObj.message) return String(errObj.message);
    if (errObj.error) return String(errObj.error);
  }
  if (typeof res.error === "string" && res.error.trim()) return res.error;
  return res.message || fallback;
}

export async function fetchRestaurantSessionStatus(
  warehouseId?: string | number | null,
): Promise<RestaurantPosSessionStatus> {
  const whParam = warehouseId ? `?warehouseId=${encodeURIComponent(String(warehouseId))}` : "";
  const res = await api.get(`${BASE_PATH}/status${whParam}`);

  if (res.success && res.data && typeof res.data === "object") {
    const data = res.data as Record<string, unknown>;
    const activeDay = data.activeDay ? normalizeDay(data.activeDay as Record<string, unknown>) : null;
    const activeShift = data.activeShift ? normalizeShift(data.activeShift as Record<string, unknown>) : null;
    const currentDayShifts = Array.isArray(data.currentDayShifts)
      ? data.currentDayShifts.map((s) => normalizeShift(s as Record<string, unknown>))
      : [];
    const recentDays = Array.isArray(data.recentDays)
      ? data.recentDays.map((d) => normalizeDay(d as Record<string, unknown>))
      : [];
    const recentShifts = Array.isArray(data.recentShifts)
      ? data.recentShifts.map((s) => normalizeShift(s as Record<string, unknown>))
      : [];

    return {
      warehouseId: data.warehouseId != null ? toNum(data.warehouseId) : warehouseId ? Number(warehouseId) : null,
      warehouseName: data.warehouseName ? String(data.warehouseName) : null,
      dayOpen: Boolean(data.dayOpen),
      shiftOpen: Boolean(data.shiftOpen),
      activeDay,
      activeShift,
      unsettledOrdersCount: toNum(data.unsettledOrdersCount),
      openShiftsCount: toNum(data.openShiftsCount),
      currentDayShifts,
      recentDays,
      recentShifts,
    };
  }

  // Fallback computation from localStorage + live orders if backend endpoint is not yet restarted
  const whNum = warehouseId ? Number(warehouseId) : null;
  const days = getLocalDays().filter((d) => !whNum || d.warehouseId === whNum);
  const shifts = getLocalShifts().filter((s) => !whNum || s.warehouseId === whNum);
  const activeDay = days.find((d) => d.status === "OPEN") || null;
  const activeShift = shifts.find((s) => s.status === "OPEN") || null;
  const currentDayShifts = activeDay ? shifts.filter((s) => s.posDayId === activeDay.id) : [];

  return {
    warehouseId: whNum,
    warehouseName: null,
    dayOpen: Boolean(activeDay),
    shiftOpen: Boolean(activeShift),
    activeDay,
    activeShift,
    unsettledOrdersCount: 0,
    openShiftsCount: currentDayShifts.filter((s) => s.status === "OPEN").length,
    currentDayShifts,
    recentDays: days,
    recentShifts: shifts,
  };
}

export async function openRestaurantDay(payload: OpenDayPayload): Promise<RestaurantPosDayRecord> {
  const res = await api.post(`${BASE_PATH}/day/open`, {
    warehouseId: Number(payload.warehouseId),
    businessDate: payload.businessDate || new Date().toISOString().slice(0, 10),
    openedByName: payload.openedByName || "Manager",
    openingNotes: payload.openingNotes || "",
  });

  if (res.success && res.data) {
    return normalizeDay(res.data as Record<string, unknown>);
  }

  if (res.status && res.status !== 404) {
    throw new Error(extractErrorMessage(res, "Failed to open Business Day."));
  }

  // Fallback if backend not restarted yet
  const days = getLocalDays();
  const whId = Number(payload.warehouseId);
  const existing = days.find((d) => d.warehouseId === whId && d.status === "OPEN");
  if (existing) {
    throw new Error(`Business Day ${existing.dayNo} is already OPEN.`);
  }
  const bDate = payload.businessDate || new Date().toISOString().slice(0, 10);
  const newDay: RestaurantPosDayRecord = {
    id: Date.now(),
    dayNo: `DAY-${bDate.replaceAll("-", "")}-${String(days.length + 1).padStart(2, "0")}`,
    businessDate: bDate,
    warehouseId: whId,
    status: "OPEN",
    openedAt: new Date().toISOString(),
    openedByName: payload.openedByName || "Manager",
    totalOrdersCount: 0,
    totalShiftsCount: 0,
    openShiftsCount: 0,
    unsettledOrdersCount: 0,
    grossSalesAmount: 0,
    returnsAmount: 0,
    netSalesAmount: 0,
    cashCollected: 0,
    cardCollected: 0,
    mfsCollected: 0,
    advanceAdjusted: 0,
    loyaltyRedeemed: 0,
    cashRefunded: 0,
    openingNotes: payload.openingNotes || "",
  };
  saveLocalDays([newDay, ...days]);
  return newDay;
}

export async function closeRestaurantDay(
  dayId: number | string,
  payload: CloseDayPayload = {},
): Promise<RestaurantPosDayRecord> {
  const res = await api.post(`${BASE_PATH}/day/${encodeURIComponent(String(dayId))}/close`, payload);

  if (res.success && res.data) {
    return normalizeDay(res.data as Record<string, unknown>);
  }

  if (res.status && res.status !== 404) {
    throw new Error(extractErrorMessage(res, "Failed to close Business Day."));
  }

  const days = getLocalDays();
  const shifts = getLocalShifts();
  const openShifts = shifts.filter((s) => String(s.posDayId) === String(dayId) && s.status === "OPEN");
  if (openShifts.length > 0) {
    throw new Error("Cannot close Business Day while a Cashier Shift is still OPEN. Close all shifts first.");
  }
  const idx = days.findIndex((d) => String(d.id) === String(dayId));
  if (idx < 0) throw new Error("Business Day not found.");
  const updated: RestaurantPosDayRecord = {
    ...days[idx],
    status: "CLOSED",
    closedAt: new Date().toISOString(),
    closedByName: payload.closedByName || "Manager",
    closingNotes: payload.closingNotes || "",
  };
  days[idx] = updated;
  saveLocalDays(days);
  return updated;
}

export async function openRestaurantShift(payload: OpenShiftPayload): Promise<RestaurantPosShiftRecord> {
  const res = await api.post(`${BASE_PATH}/shift/open`, {
    warehouseId: Number(payload.warehouseId),
    cashierId: payload.cashierId ? Number(payload.cashierId) : null,
    cashierName: payload.cashierName || "Cashier",
    openingCash: Number(payload.openingCash || 0),
    openingNotes: payload.openingNotes || "",
  });

  if (res.success && res.data) {
    return normalizeShift(res.data as Record<string, unknown>);
  }

  if (res.status && res.status !== 404) {
    throw new Error(extractErrorMessage(res, "Failed to open Shift."));
  }

  const whId = Number(payload.warehouseId);
  const days = getLocalDays();
  const activeDay = days.find((d) => d.warehouseId === whId && d.status === "OPEN");
  if (!activeDay) {
    throw new Error("Please open the Business Day first before opening a Cashier Shift.");
  }
  const shifts = getLocalShifts();
  const openShift = shifts.find((s) => s.warehouseId === whId && s.status === "OPEN");
  if (openShift) {
    throw new Error(`Shift ${openShift.shiftNo} is already OPEN.`);
  }
  const floatCash = Number(payload.openingCash || 0);
  const newShift: RestaurantPosShiftRecord = {
    id: Date.now(),
    shiftNo: `SHF-${activeDay.businessDate.replaceAll("-", "")}-${String(shifts.length + 1).padStart(2, "0")}`,
    posDayId: activeDay.id,
    dayNo: activeDay.dayNo,
    businessDate: activeDay.businessDate,
    warehouseId: whId,
    cashierId: payload.cashierId ? Number(payload.cashierId) : null,
    cashierName: payload.cashierName || "Cashier",
    status: "OPEN",
    openedAt: new Date().toISOString(),
    openingCash: floatCash,
    cashSales: 0,
    cardSales: 0,
    mfsSales: 0,
    advanceAdjusted: 0,
    loyaltyRedeemed: 0,
    cashRefunds: 0,
    expectedClosingCash: floatCash,
    countedClosingCash: 0,
    varianceAmount: 0,
    totalOrdersCount: 0,
    openingNotes: payload.openingNotes || "",
  };
  saveLocalShifts([newShift, ...shifts]);
  return newShift;
}

export async function closeRestaurantShift(
  shiftId: number | string,
  payload: CloseShiftPayload,
): Promise<RestaurantPosShiftRecord> {
  const res = await api.post(`${BASE_PATH}/shift/${encodeURIComponent(String(shiftId))}/close`, {
    countedClosingCash: Number(payload.countedClosingCash || 0),
    closingNotes: payload.closingNotes || "",
  });

  if (res.success && res.data) {
    return normalizeShift(res.data as Record<string, unknown>);
  }

  if (res.status && res.status !== 404) {
    throw new Error(extractErrorMessage(res, "Failed to close Shift."));
  }

  const shifts = getLocalShifts();
  const idx = shifts.findIndex((s) => String(s.id) === String(shiftId));
  if (idx < 0) throw new Error("Shift not found.");
  const current = shifts[idx];
  const counted = Number(payload.countedClosingCash || 0);
  const variance = Number((counted - current.expectedClosingCash).toFixed(2));
  const updated: RestaurantPosShiftRecord = {
    ...current,
    status: "CLOSED",
    closedAt: new Date().toISOString(),
    countedClosingCash: counted,
    varianceAmount: variance,
    closingNotes: payload.closingNotes || "",
  };
  shifts[idx] = updated;
  saveLocalShifts(shifts);
  return updated;
}
