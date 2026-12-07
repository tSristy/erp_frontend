"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  AlertCircle,
  Clock,
  Users,
  User,
  Plus,
  Edit2,
  Trash2,
  Store,
  Sparkles,
  RefreshCw,
  X,
  UtensilsCrossed,
  Layers,
  ChevronDown,
  QrCode,
} from "lucide-react";
import { api } from "@/utils/api.service";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import {
  fetchRestaurantTables,
  createRestaurantTable,
  updateRestaurantTable,
  deleteRestaurantTable,
  seedDefaultTables,
} from "@/services/restaurant-pos/restaurant-table-service";
import type {
  RestaurantTableRecord,
  RestaurantTableStatus,
} from "@/types/restaurant-pos/restaurant-table";
import type { RestaurantPosSessionStatus } from "@/types/restaurant-pos/restaurant-session";
import RestaurantShiftDayBar from "@/components/restaurant-pos/RestaurantShiftDayBar";
import TableQrModal from "@/components/restaurant-pos/TableQrModal";

interface OutletOption {
  value: string;
  label: string;
  meta?: string;
}

const DEFAULT_SECTIONS = [
  "Main Dining",
  "Window",
  "Family Booth",
  "Outdoor Patio",
  "Rooftop",
  "AC Hall",
  "VIP Lounge",
];

function TablesLoading() {
  return (
    <div className="py-24 text-center">
      <RefreshCw size={28} className="mx-auto mb-3 animate-spin text-accent-blue" />
      <p className="text-sm font-semibold text-slate-500">Loading tables from database...</p>
    </div>
  );
}

function TablesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [outlets, setOutlets] = useState<OutletOption[]>([]);
  const [selectedOutlet, setSelectedOutlet] = useState<string>("");
  const [tables, setTables] = useState<RestaurantTableRecord[]>([]);
  const [loadingOutlets, setLoadingOutlets] = useState(true);
  const [loadingTables, setLoadingTables] = useState(false);
  const [selectedSection, setSelectedSection] = useState<string>("ALL");
  const [error, setError] = useState<string>("");
  const [sessionStatus, setSessionStatus] = useState<RestaurantPosSessionStatus | null>(null);
  const [qrTable, setQrTable] = useState<RestaurantTableRecord | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<RestaurantTableRecord | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [formData, setFormData] = useState({
    tableNumber: "",
    name: "",
    capacity: 4,
    section: "Main Dining",
    status: "AVAILABLE" as RestaurantTableStatus,
    displayOrder: 0,
  });

  // 1. Load Outlets on initial mount
  useEffect(() => {
    let cancelled = false;

    async function loadOutlets() {
      try {
        setLoadingOutlets(true);
        const options = await fetchWarehouseOptions();
        if (!cancelled) {
          setOutlets(options);

          // Check URL query param first, or localStorage, or default to first outlet
          const paramOutlet = searchParams.get("warehouseId");
          const savedOutlet = typeof window !== "undefined" ? localStorage.getItem("restaurant_pos_outlet") : null;

          let initialOutlet = "";
          if (paramOutlet && options.some((o) => o.value === paramOutlet)) {
            initialOutlet = paramOutlet;
          } else if (savedOutlet && options.some((o) => o.value === savedOutlet)) {
            initialOutlet = savedOutlet;
          } else if (options.length > 0) {
            initialOutlet = options[0].value;
          }

          setSelectedOutlet(initialOutlet);
        }
      } catch (err) {
        console.error("Failed to load outlets", err);
        if (!cancelled) setError("Failed to load restaurant outlets.");
      } finally {
        if (!cancelled) setLoadingOutlets(false);
      }
    }

    void loadOutlets();
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  // 2. Fetch tables and active orders whenever selectedOutlet changes
  const loadFloorPlan = async (outletId: string) => {
    if (!outletId) {
      setTables([]);
      return;
    }

    try {
      setLoadingTables(true);
      setError("");

      // Save user preference
      if (typeof window !== "undefined") {
        localStorage.setItem("restaurant_pos_outlet", outletId);
      }

      // Parallel fetch: DB tables for this outlet + active orders for this outlet
      const [tableList, ordersRes] = await Promise.all([
        fetchRestaurantTables(outletId),
        api.get(`/api/v1/pos/restaurant/orders?warehouseId=${encodeURIComponent(outletId)}`),
      ]);

      const allOrders = ordersRes.success && Array.isArray(ordersRes.data) ? ordersRes.data : [];
      const activeOrders = allOrders.filter(
        (o: any) => o.status === "NEW" || o.status === "KOT_SENT" || o.status === "SERVED",
      );

      // Enrich tables with live occupancy & active order details
      const enriched = tableList.map((tbl) => {
        const matchingOrder = activeOrders.find(
          (ord: any) =>
            String(ord.tableNumber).trim().toLowerCase() === String(tbl.tableNumber).trim().toLowerCase(),
        );

        if (matchingOrder) {
          return {
            ...tbl,
            status: "OCCUPIED" as RestaurantTableStatus,
            activeOrder: matchingOrder,
          };
        }

        return {
          ...tbl,
          activeOrder: null,
        };
      });

      setTables(enriched);
    } catch (err) {
      console.error("Failed to load floor plan", err);
      setError("Failed to load tables for the selected outlet.");
    } finally {
      setLoadingTables(false);
    }
  };

  useEffect(() => {
    if (selectedOutlet) {
      void loadFloorPlan(selectedOutlet);
    }
  }, [selectedOutlet]);

  // Section list extracted dynamically from tables
  const sections = useMemo(() => {
    const list = Array.from(
      new Set(tables.map((t) => (t.section && t.section.trim() ? t.section.trim() : "Main Dining"))),
    );
    return ["ALL", ...list];
  }, [tables]);

  // Filtered tables by selected section
  const filteredTables = useMemo(() => {
    if (selectedSection === "ALL") return tables;
    return tables.filter(
      (t) => (t.section && t.section.trim() ? t.section.trim() : "Main Dining") === selectedSection,
    );
  }, [tables, selectedSection]);

  // Summary Metrics
  const metrics = useMemo(() => {
    const total = tables.length;
    const occupied = tables.filter((t) => t.status === "OCCUPIED").length;
    const reserved = tables.filter((t) => t.status === "RESERVED").length;
    const available = tables.filter((t) => t.status === "AVAILABLE").length;
    return { total, occupied, reserved, available };
  }, [tables]);

  // Table Click -> Navigate to Terminal
  const handleTableClick = (table: RestaurantTableRecord) => {
    if (table.status === "OUT_OF_SERVICE") return;

    if (table.activeOrder) {
      router.push(`/restaurant-pos/terminal?orderId=${table.activeOrder.id}&warehouseId=${selectedOutlet}`);
      return;
    }

    if (sessionStatus && !sessionStatus.dayOpen) {
      setError(
        "Business Day is currently CLOSED for this outlet. Please click '1. Day Open' and '2. Shift Open' in the control bar above before starting new table orders.",
      );
      return;
    }

    if (sessionStatus && !sessionStatus.shiftOpen) {
      setError(
        "No Cashier Shift is currently OPEN for this outlet. Please click '2. Shift Open' in the control bar above before starting new table orders.",
      );
      return;
    }

    router.push(`/restaurant-pos/terminal?table=${encodeURIComponent(table.tableNumber)}&warehouseId=${selectedOutlet}`);
  };

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingTable(null);
    setFormData({
      tableNumber: `T-${String(tables.length + 1).padStart(2, "0")}`,
      name: "",
      capacity: 4,
      section: selectedSection !== "ALL" ? selectedSection : "Main Dining",
      status: "AVAILABLE",
      displayOrder: tables.length + 1,
    });
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (e: React.MouseEvent, table: RestaurantTableRecord) => {
    e.stopPropagation();
    setEditingTable(table);
    setFormData({
      tableNumber: table.tableNumber,
      name: table.name || "",
      capacity: table.capacity || 4,
      section: table.section || "Main Dining",
      status: table.status || "AVAILABLE",
      displayOrder: table.displayOrder || 0,
    });
    setIsModalOpen(true);
  };

  // Delete Table
  const handleDeleteTable = async (e: React.MouseEvent, table: RestaurantTableRecord) => {
    e.stopPropagation();
    if (table.activeOrder) {
      alert(`Cannot delete table ${table.tableNumber} while it has an active order.`);
      return;
    }

    if (!confirm(`Are you sure you want to remove table "${table.tableNumber}"?`)) {
      return;
    }

    try {
      await deleteRestaurantTable(table.id, selectedOutlet);
      void loadFloorPlan(selectedOutlet);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete table");
    }
  };

  // Save (Create or Update) Table
  const handleSaveTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.tableNumber.trim()) {
      alert("Table number is required.");
      return;
    }

    if (!selectedOutlet) {
      alert("Please select an outlet first.");
      return;
    }

    try {
      setIsSaving(true);
      if (editingTable) {
        await updateRestaurantTable(editingTable.id, {
          tableNumber: formData.tableNumber.trim(),
          name: formData.name.trim(),
          capacity: Number(formData.capacity),
          section: formData.section.trim(),
          status: formData.status,
          displayOrder: Number(formData.displayOrder),
          warehouseId: selectedOutlet,
        });
      } else {
        await createRestaurantTable({
          tableNumber: formData.tableNumber.trim(),
          name: formData.name.trim(),
          capacity: Number(formData.capacity),
          section: formData.section.trim(),
          status: formData.status,
          displayOrder: Number(formData.displayOrder),
          warehouseId: selectedOutlet,
        });
      }

      setIsModalOpen(false);
      void loadFloorPlan(selectedOutlet);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to save table");
    } finally {
      setIsSaving(false);
    }
  };

  // Quick Seed Default Floor Plan
  const handleSeedDefaults = async () => {
    if (!selectedOutlet) return;
    if (!confirm("This will generate sample tables (T-01 to T-08) for this outlet. Proceed?")) {
      return;
    }

    try {
      setIsSeeding(true);
      await seedDefaultTables(selectedOutlet);
      void loadFloorPlan(selectedOutlet);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to generate default tables");
    } finally {
      setIsSeeding(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "AVAILABLE":
        return "bg-emerald-50/70 border-emerald-200 hover:bg-emerald-100/70 hover:border-emerald-300 shadow-emerald-900/5";
      case "OCCUPIED":
        return "bg-rose-50/80 border-rose-200 hover:bg-rose-100/80 hover:border-rose-300 shadow-rose-900/5";
      case "RESERVED":
        return "bg-amber-50/80 border-amber-200 hover:bg-amber-100/80 hover:border-amber-300 shadow-amber-900/5";
      case "OUT_OF_SERVICE":
        return "bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed";
      default:
        return "bg-slate-50 border-slate-200";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "AVAILABLE":
        return <CheckCircle2 size={16} className="text-emerald-600" />;
      case "OCCUPIED":
        return <AlertCircle size={16} className="text-rose-600" />;
      case "RESERVED":
        return <Clock size={16} className="text-amber-600" />;
      default:
        return null;
    }
  };

  const activeOutletObj = outlets.find((o) => o.value === selectedOutlet);

  return (
    <div className="min-h-screen bg-slate-50/70 p-6 md:p-8 font-sans">
      {/* Top Header & Outlet Selector */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-blue-50 p-2 text-accent-blue">
              <UtensilsCrossed size={20} />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Restaurant Floor Plan</h1>
          </div>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Real-time table occupancy and order management mapped by outlet.
          </p>
        </div>

        {/* Outlet Switcher & Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-1.5 shadow-sm">
            <Store size={16} className="text-slate-400" />
            <span className="text-xs font-semibold text-slate-500">Outlet:</span>
            <div className="relative">
              <select
                value={selectedOutlet}
                onChange={(e) => setSelectedOutlet(e.target.value)}
                disabled={loadingOutlets}
                className="appearance-none bg-transparent pr-7 text-xs font-bold text-slate-800 outline-none cursor-pointer"
              >
                {outlets.map((outlet) => (
                  <option key={outlet.value} value={outlet.value}>
                    {outlet.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>
          </div>

          <button
            onClick={() => void loadFloorPlan(selectedOutlet)}
            disabled={loadingTables || !selectedOutlet}
            title="Refresh floor plan"
            className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm transition-all hover:bg-slate-50 active:scale-95 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loadingTables ? "animate-spin text-accent-blue" : ""} />
          </button>

          <button
            type="button"
            onClick={() =>
              router.push(
                `/restaurant-pos/qr-menu?warehouseId=${encodeURIComponent(selectedOutlet)}`,
              )
            }
            disabled={!selectedOutlet}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-800 shadow-sm transition-all hover:bg-slate-50 active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <QrCode size={15} className="text-orange-500" />
            <span>QR Digital Menu</span>
          </button>

          <button
            onClick={handleOpenCreate}
            disabled={!selectedOutlet}
            className="flex items-center gap-1.5 rounded-xl bg-accent-blue px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm shadow-accent-blue/20 transition-all hover:bg-blue-700 active:scale-95 disabled:opacity-50"
          >
            <Plus size={16} />
            <span>Add Table</span>
          </button>
        </div>
      </div>

      {/* Day Open -> Shift Open -> Shift Close -> Day Close Control Bar */}
      {selectedOutlet && (
        <RestaurantShiftDayBar
          warehouseId={selectedOutlet}
          warehouseName={activeOutletObj?.label}
          onSessionChange={(st) => {
            setSessionStatus(st);
            if (st.dayOpen && st.shiftOpen && error.includes("OPEN")) {
              setError("");
            }
          }}
        />
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 p-4 text-xs font-semibold text-red-600 shadow-sm">
          {error}
        </div>
      )}

      {/* Metrics Bar & Status Legend */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Tables</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-800">{metrics.total}</span>
            <span className="text-xs font-medium text-slate-400">{activeOutletObj?.label || "Outlet"}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            <div className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>Available</span>
          </div>
          <div className="mt-1 text-2xl font-black text-emerald-800">{metrics.available}</div>
        </div>

        <div className="rounded-2xl border border-rose-100 bg-rose-50/50 p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-700">
            <div className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
            <span>Occupied</span>
          </div>
          <div className="mt-1 text-2xl font-black text-rose-800">{metrics.occupied}</div>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-700">
            <div className="h-2 w-2 rounded-full bg-amber-500" />
            <span>Reserved</span>
          </div>
          <div className="mt-1 text-2xl font-black text-amber-800">{metrics.reserved}</div>
        </div>
      </div>

      {/* Floor Sections Filter */}
      {sections.length > 1 && (
        <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-1">
          <Layers size={14} className="text-slate-400 ml-1 mr-1" />
          {sections.map((sec) => (
            <button
              key={sec}
              onClick={() => setSelectedSection(sec)}
              className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                selectedSection === sec
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              {sec === "ALL" ? "All Sections" : sec}
            </button>
          ))}
        </div>
      )}

      {/* Main Floor Plan Grid */}
      {loadingTables ? (
        <TablesLoading />
      ) : filteredTables.length === 0 ? (
        /* Empty State */
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-accent-blue">
            <UtensilsCrossed size={32} />
          </div>
          <h3 className="text-base font-bold text-slate-900">No tables configured for this outlet</h3>
          <p className="mx-auto mt-1 max-w-sm text-xs font-medium text-slate-500">
            {activeOutletObj?.label
              ? `Configure tables and floor seating for ${activeOutletObj.label} to start taking dining orders.`
              : "Please select an outlet and configure your tables."}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={handleOpenCreate}
              className="flex items-center gap-2 rounded-xl bg-accent-blue px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-blue-700"
            >
              <Plus size={16} />
              Add Custom Table
            </button>

            <button
              onClick={() => void handleSeedDefaults()}
              disabled={isSeeding || !selectedOutlet}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
            >
              <Sparkles size={16} className="text-amber-500" />
              {isSeeding ? "Generating..." : "Generate Default Floor Plan (T1 - T8)"}
            </button>
          </div>
        </div>
      ) : (
        /* Floor Plan Cards Grid */
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5">
          {filteredTables.map((table) => {
            const isOccupied = table.status === "OCCUPIED";

            return (
              <div
                key={table.id}
                onClick={() => handleTableClick(table)}
                className={`group relative flex h-36 flex-col justify-between rounded-3xl border-2 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer ${getStatusColor(
                  table.status,
                )}`}
              >
                {/* Top Action Icons & Status Icon */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setQrTable(table);
                      }}
                      title="Table QR Code & Self-Ordering Standee"
                      className="rounded-lg bg-white/90 p-1 text-slate-700 shadow-sm hover:text-orange-600"
                    >
                      <QrCode size={12} />
                    </button>
                    <button
                      onClick={(e) => handleOpenEdit(e, table)}
                      title="Edit table"
                      className="rounded-lg bg-white/90 p-1 text-slate-600 shadow-sm hover:text-accent-blue"
                    >
                      <Edit2 size={12} />
                    </button>
                    <button
                      onClick={(e) => void handleDeleteTable(e, table)}
                      title="Delete table"
                      className="rounded-lg bg-white/90 p-1 text-slate-600 shadow-sm hover:text-red-600"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>

                  <div className="ml-auto flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setQrTable(table);
                      }}
                      title="Show Table QR Code"
                      className="rounded-lg bg-white/80 p-1 text-slate-500 hover:bg-white hover:text-slate-900 shadow-2xs"
                    >
                      <QrCode size={13} />
                    </button>
                    {getStatusIcon(table.status)}
                  </div>
                </div>

                {/* Table Title & Info */}
                <div className="text-center">
                  <div className="text-lg font-black tracking-tight text-slate-900">{table.tableNumber}</div>
                  <div className="text-[11px] font-semibold text-slate-500 truncate max-w-[120px] mx-auto">
                    {table.name || table.section || "Dining"}
                  </div>
                  {isOccupied && table.activeOrder?.waiterName && (
                    <div className="mt-1 flex items-center justify-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50/90 rounded-md px-1.5 py-0.5 truncate max-w-[130px] mx-auto border border-blue-100 shadow-xs">
                      <User size={10} className="text-blue-500 shrink-0" />
                      <span className="truncate">{table.activeOrder.waiterName}</span>
                    </div>
                  )}
                </div>

                {/* Bottom Row: Capacity & Active Bill */}
                <div className="flex items-center justify-between text-slate-500 pt-1">
                  <div className="flex items-center gap-1 text-[11px] font-bold">
                    <Users size={12} className="text-slate-400" />
                    <span>{table.capacity}</span>
                  </div>

                  {isOccupied && table.activeOrder ? (
                    <div className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                      ৳{Number(table.activeOrder.totalAmount || 0).toLocaleString()}
                    </div>
                  ) : (
                    <span className="text-[10px] font-bold uppercase text-slate-400">
                      {table.status}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Add / Edit Table */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingTable ? "Edit Table" : "Add Table to Floor Plan"}
                </h3>
                <p className="text-xs text-slate-500">
                  Outlet: <strong className="text-slate-700">{activeOutletObj?.label}</strong>
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveTable(e)} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Table Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. T-01"
                    value={formData.tableNumber}
                    onChange={(e) => setFormData({ ...formData, tableNumber: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold outline-none focus:border-accent-blue focus:ring-2 focus:ring-accent-blue/10"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Seats (Capacity)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    required
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold outline-none focus:border-accent-blue focus:ring-2 focus:ring-accent-blue/10"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Table Name / Label (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Window Corner or VIP Booth"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue focus:ring-2 focus:ring-accent-blue/10"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Floor / Section
                  </label>
                  <input
                    list="section-options"
                    type="text"
                    placeholder="e.g. Main Dining"
                    value={formData.section}
                    onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue focus:ring-2 focus:ring-accent-blue/10"
                  />
                  <datalist id="section-options">
                    {DEFAULT_SECTIONS.map((sec) => (
                      <option key={sec} value={sec} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value as RestaurantTableStatus,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue focus:ring-2 focus:ring-accent-blue/10 bg-white"
                  >
                    <option value="AVAILABLE">Available</option>
                    <option value="RESERVED">Reserved</option>
                    <option value="OUT_OF_SERVICE">Out of Service</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Display Order
                </label>
                <input
                  type="number"
                  value={formData.displayOrder}
                  onChange={(e) => setFormData({ ...formData, displayOrder: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-accent-blue focus:ring-2 focus:ring-accent-blue/10"
                />
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-xl bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
                >
                  {isSaving ? "Saving..." : editingTable ? "Update Table" : "Save Table"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal: Table QR Code Standee */}
      <TableQrModal
        table={qrTable}
        outletId={selectedOutlet}
        outletName={activeOutletObj?.label || "Restaurant Outlet"}
        onClose={() => setQrTable(null)}
      />
    </div>
  );
}

export default function TablesPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-slate-50/70 p-6 md:p-8 font-sans">
          <TablesLoading />
        </div>
      }
    >
      <TablesContent />
    </React.Suspense>
  );
}
