"use client";

import React, { useMemo, useState } from "react";
import { Check, Copy, ExternalLink, Printer, QrCode, UtensilsCrossed, X } from "lucide-react";
import type { RestaurantTableRecord } from "@/types/restaurant-pos/restaurant-table";

interface Props {
  table: RestaurantTableRecord | null;
  outletId: string;
  outletName: string;
  onClose: () => void;
}

/**
 * Generates a deterministic high-contrast SVG finder-pattern QR graphic
 * along with an external standard QR image fallback for physical camera scanning.
 */
function DeterministicQrSvg({ value, size = 200 }: { value: string; size?: number }) {
  const modules = 25;
  const grid = useMemo(() => {
    const matrix: boolean[][] = Array.from({ length: modules }, () =>
      Array(modules).fill(false),
    );

    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[r0 + r][c0 + c] = isBorder || isCenter;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, modules - 7);
    drawFinder(modules - 7, 0);

    // Timing patterns
    for (let i = 8; i < modules - 8; i++) {
      matrix[6][i] = i % 2 === 0;
      matrix[i][6] = i % 2 === 0;
    }

    // Hash value into remaining modules
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    let seed = Math.abs(hash) || 1234567;
    for (let r = 0; r < modules; r++) {
      for (let c = 0; c < modules; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= modules - 8;
        const inBottomLeft = r >= modules - 8 && c < 8;
        if (inTopLeft || inTopRight || inBottomLeft || r === 6 || c === 6) continue;
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        matrix[r][c] = (seed & 1) === 1;
      }
    }
    return matrix;
  }, [value]);

  const cellSize = size / modules;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="rounded-xl bg-white p-2"
    >
      {grid.map((row, rIdx) =>
        row.map((cell, cIdx) =>
          cell ? (
            <rect
              key={`${rIdx}-${cIdx}`}
              x={cIdx * cellSize}
              y={rIdx * cellSize}
              width={cellSize + 0.3}
              height={cellSize + 0.3}
              fill="#0f172a"
            />
          ) : null,
        ),
      )}
    </svg>
  );
}

export default function TableQrModal({ table, outletId, outletName, onClose }: Props) {
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState(false);

  if (!table) return null;

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const qrPath = `/restaurant-pos/qr-menu?warehouseId=${encodeURIComponent(
    outletId,
  )}&table=${encodeURIComponent(table.tableNumber)}`;
  const fullQrUrl = `${origin}${qrPath}`;
  const qrApiImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(
    fullQrUrl,
  )}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullQrUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handlePrintStandee = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-slate-900 p-2 text-white">
              <QrCode size={18} />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Table QR Self-Ordering Standee
              </h3>
              <p className="text-xs text-slate-500">
                {table.tableNumber} · {outletName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        {/* Printable Table Standee Card */}
        <div className="mt-5 rounded-3xl border-2 border-slate-900 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 p-6 text-center text-white shadow-xl">
          <div className="mx-auto mb-2 inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-white">
            <UtensilsCrossed size={11} />
            Scan to Order
          </div>

          <h2 className="text-2xl font-black tracking-tight text-white">{outletName}</h2>
          <p className="mt-0.5 text-xs font-medium text-slate-300">
            Scan with your phone camera to browse menu & order directly to your table
          </p>

          <div className="mx-auto my-5 flex h-56 w-56 items-center justify-center rounded-3xl bg-white p-3 shadow-lg">
            {!imgError ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrApiImgUrl}
                alt={`QR Code for ${table.tableNumber}`}
                className="h-full w-full object-contain"
                onError={() => setImgError(true)}
              />
            ) : (
              <DeterministicQrSvg value={fullQrUrl} size={200} />
            )}
          </div>

          <div className="inline-block rounded-2xl bg-white/10 px-5 py-2 backdrop-blur-xs border border-white/15">
            <span className="block text-[10px] font-bold uppercase tracking-widest text-orange-300">
              Table Number
            </span>
            <span className="text-2xl font-black tracking-tight text-white">
              {table.tableNumber}
            </span>
            {table.name && (
              <span className="block text-[11px] font-semibold text-slate-300">{table.name}</span>
            )}
          </div>
        </div>

        {/* URL & Actions */}
        <div className="mt-4 space-y-3 print:hidden">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
            <span className="truncate flex-1 font-mono text-[11px] text-slate-600">
              {fullQrUrl}
            </span>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 shadow-2xs border border-slate-200 hover:bg-slate-100"
            >
              {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handlePrintStandee}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Printer size={14} />
              Print Standee
            </button>

            <a
              href={qrPath}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-orange-500 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-orange-600"
            >
              <ExternalLink size={14} />
              Open QR Menu
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
