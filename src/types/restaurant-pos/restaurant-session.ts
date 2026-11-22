export interface RestaurantPosDayRecord {
  id: number;
  dayNo: string;
  businessDate: string;
  warehouseId?: number | null;
  warehouseName?: string | null;
  status: "OPEN" | "CLOSED";
  openedAt?: string | null;
  openedByUserId?: number | null;
  openedByName?: string | null;
  closedAt?: string | null;
  closedByUserId?: number | null;
  closedByName?: string | null;
  totalOrdersCount: number;
  totalShiftsCount: number;
  openShiftsCount: number;
  unsettledOrdersCount: number;
  grossSalesAmount: number;
  returnsAmount: number;
  netSalesAmount: number;
  cashCollected: number;
  cardCollected: number;
  mfsCollected: number;
  advanceAdjusted: number;
  loyaltyRedeemed: number;
  cashRefunded: number;
  openingNotes?: string | null;
  closingNotes?: string | null;
}

export interface RestaurantPosShiftRecord {
  id: number;
  shiftNo: string;
  posDayId: number;
  dayNo?: string | null;
  businessDate?: string | null;
  warehouseId?: number | null;
  warehouseName?: string | null;
  cashierId?: number | null;
  cashierName?: string | null;
  status: "OPEN" | "CLOSED";
  openedAt?: string | null;
  closedAt?: string | null;
  openingCash: number;
  cashSales: number;
  cardSales: number;
  mfsSales: number;
  advanceAdjusted: number;
  loyaltyRedeemed: number;
  cashRefunds: number;
  expectedClosingCash: number;
  countedClosingCash: number;
  varianceAmount: number;
  totalOrdersCount: number;
  openingNotes?: string | null;
  closingNotes?: string | null;
}

export interface RestaurantPosSessionStatus {
  warehouseId?: number | null;
  warehouseName?: string | null;
  dayOpen: boolean;
  shiftOpen: boolean;
  activeDay?: RestaurantPosDayRecord | null;
  activeShift?: RestaurantPosShiftRecord | null;
  unsettledOrdersCount: number;
  openShiftsCount: number;
  currentDayShifts: RestaurantPosShiftRecord[];
  recentDays: RestaurantPosDayRecord[];
  recentShifts: RestaurantPosShiftRecord[];
}

export interface OpenDayPayload {
  warehouseId: number | string;
  businessDate?: string;
  openedByName?: string;
  openingNotes?: string;
}

export interface CloseDayPayload {
  closedByName?: string;
  closingNotes?: string;
  forceClose?: boolean;
}

export interface OpenShiftPayload {
  warehouseId: number | string;
  cashierId?: number | string | null;
  cashierName?: string;
  openingCash: number;
  openingNotes?: string;
}

export interface CloseShiftPayload {
  countedClosingCash: number;
  closingNotes?: string;
}
