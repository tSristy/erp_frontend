"use client";

import React, { useState, useRef, useEffect } from 'react';
import { MoreVertical, Edit2, Eye, Trash2, ChevronLeft, ChevronRight, Printer, FileText } from 'lucide-react';

export interface Column<T> {
  header: React.ReactNode;
  key: keyof T | string;
  render?: (item: T) => React.ReactNode;
  className?: string;
}

export interface DataTableExtraAction<T> {
  label: string;
  icon?: React.ReactNode;
  onClick: (item: T) => void;
  show?: (item: T) => boolean;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems: number;
  itemsPerPage: number;
  onEdit?: (item: T) => void;
  canEditRow?: (item: T) => boolean;
  onView?: (item: T) => void;
  onDelete?: (item: T) => void;
  canDeleteRow?: (item: T) => boolean;
  showDeleteIcon?: boolean;
  onPrint?: (item: T) => void;
  onMushak?: (item: T) => void;
  onPost?: (item: T) => void;
  canPostRow?: (item: T) => boolean;
  extraActions?: DataTableExtraAction<T>[];
  footerRow?: Record<string, React.ReactNode>;
  footerLabel?: string;
}

export function DataTable<T extends { id: string | number }>({ 
  columns, data, currentPage, totalPages, onPageChange, totalItems, itemsPerPage, onEdit, canEditRow, onView, onDelete, canDeleteRow, showDeleteIcon = false, onPrint, onMushak, onPost, canPostRow, extraActions, footerRow, footerLabel = "Total" 
}: DataTableProps<T>) {
  const [openMenuId, setOpenMenuId] = useState<string | number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const hasDropdownActions = Boolean(onView || (onDelete && !showDeleteIcon) || onPrint || onMushak || onPost || (extraActions && extraActions.length > 0));
  const hasRowActions = Boolean(onEdit || (onDelete && showDeleteIcon) || hasDropdownActions);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpenMenuId(null);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div className="w-full border border-slate-100 rounded-2xl bg-white shadow-sm">
      <div className="overflow-x-auto overflow-visible pb-24">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="w-10 px-4 py-4 text-center "></th>
              {columns.map((col, idx) => (
                <th key={idx} className={`px-4 py-4 text-[12px] font-bold text-slate-500 uppercase tracking-wider ${col.className}`}>{col.header}</th>
              ))}
              {hasRowActions && (
                <th className="px-4 py-4 text-right text-[12px] font-bold text-slate-500 uppercase tracking-wider">
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {data.map((item, index) => {
              const rowCanEdit = Boolean(onEdit && (!canEditRow || canEditRow(item)));
              const rowCanDelete = Boolean(onDelete && (!canDeleteRow || canDeleteRow(item)));
              const rowCanPost = Boolean(onPost && (!canPostRow || canPostRow(item)));
              const visibleExtraActions = (extraActions ?? []).filter((action) => !action.show || action.show(item));
              const rowHasDropdown = Boolean(onView || (rowCanDelete && !showDeleteIcon) || onPrint || onMushak || rowCanPost || visibleExtraActions.length > 0);

              return (
              <tr key={(item as any).id || `row-${index}`} className="group hover:bg-slate-50/50 transition-colors">
                <td className="px-4 py-4 text-center text-xs text-slate-500">{(currentPage - 1) * itemsPerPage + index + 1}</td>
                {columns.map((col, idx) => (
                  <td key={idx} className={`px-4 py-4 text-sm ${col.className}`}>
                    {col.render ? col.render(item) : (item[col.key as keyof T] as React.ReactNode)}
                  </td>
                ))}
                {hasRowActions && (
                  <td className="px-4 py-4 text-right relative">
                    <div className="flex items-center justify-end gap-1">
                      {rowCanEdit && onEdit && <button onClick={() => onEdit(item)} className="p-2 text-slate-400 hover:text-accent-blue rounded-lg hover:cursor-pointer"><Edit2 size={16} /></button>}
                      {rowCanDelete && onDelete && showDeleteIcon && (
                        <button
                          type="button"
                          onClick={() => onDelete(item)}
                          title="Delete"
                          aria-label="Delete"
                          className="erp-delete-icon-button"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                      {rowHasDropdown && (
                        <button onClick={() => setOpenMenuId(openMenuId === item.id ? null : item.id)} className={`p-2 hover:cursor-pointer rounded-lg ${openMenuId === item.id ? 'bg-slate-100 text-slate-900' : 'text-slate-400 hover:text-slate-900'}`}><MoreVertical size={18} /></button>
                      )}
                    </div>
                    {rowHasDropdown && openMenuId === item.id && (
                      <div ref={menuRef} className="absolute right-4 mt-2 w-44 bg-white border border-slate-200 rounded-xl shadow-xl z-50 py-1 text-left animate-in fade-in zoom-in-95 duration-100">
                        {onView && <button onClick={() => onView(item)} className="w-full px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 hover:cursor-pointer"><Eye size={14} className="text-slate-400" /> Details</button>}
                        {rowCanPost && onPost && <button onClick={() => { setOpenMenuId(null); onPost(item); }} className="w-full px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 hover:cursor-pointer"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400"><path d="M5 12l5 5l10 -10"></path></svg> Post</button>}
                        {visibleExtraActions.map((action, actionIdx) => (
                          <button
                            key={`${action.label}-${actionIdx}`}
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              action.onClick(item);
                            }}
                            className={`w-full px-4 py-2.5 text-xs font-semibold hover:bg-slate-50 flex items-center gap-2 hover:cursor-pointer ${action.className ?? "text-slate-700"}`}
                          >
                            {action.icon}
                            {action.label}
                          </button>
                        ))}
                        {onPrint && <button onClick={() => onPrint(item)} className="w-full px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 hover:cursor-pointer"><Printer size={14} className="text-slate-400" /> Print</button>}
                        {onMushak && <button onClick={() => onMushak(item)} className="w-full px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 hover:cursor-pointer"><FileText size={14} className="text-slate-400" /> Mushak 6.3</button>}
                        {rowCanDelete && onDelete && !showDeleteIcon && <button onClick={() => onDelete(item)} className="w-full px-4 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2 hover:cursor-pointer"><Trash2 size={14} /> Delete</button>}
                      </div>
                    )}
                  </td>
                )}
              </tr>
              );
            })}
          </tbody>
          {footerRow && (
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50/90 font-bold text-slate-900">
                <td className="px-4 py-3.5 text-center text-xs uppercase tracking-wider text-slate-600">
                  Σ
                </td>
                {columns.map((col, idx) => {
                  const colKey = String(col.key);
                  const hasFooterVal = Object.prototype.hasOwnProperty.call(footerRow, colKey);
                  return (
                    <td key={idx} className={`px-4 py-3.5 text-sm tabular-nums ${col.className || ""}`}>
                      {hasFooterVal
                        ? footerRow[colKey]
                        : idx === 0
                          ? <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">{footerLabel}</span>
                          : null}
                    </td>
                  );
                })}
                {hasRowActions && <td className="px-4 py-3.5" />}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-6 text-xs font-bold text-slate-500 px-4 uppercase tracking-wider">
        <span>Rows per page: {itemsPerPage}</span>
        <div className="flex items-center gap-6">
          <span className="tabular-nums">
            {totalItems === 0
              ? "0 of 0"
              : `${(currentPage - 1) * itemsPerPage + 1}-${Math.min(currentPage * itemsPerPage, totalItems)} of ${totalItems}`}
          </span>
          <div className="flex items-center gap-1">
            <button disabled={currentPage === 1} onClick={() => onPageChange(currentPage - 1)} className="p-1.5 hover:text-slate-900 disabled:opacity-30"><ChevronLeft size={16} /></button>
            <button className="w-6 h-6 flex items-center justify-center bg-slate-900 text-white rounded-md">{currentPage}</button>
            <button disabled={currentPage === totalPages} onClick={() => onPageChange(currentPage + 1)} className="p-1.5 hover:text-slate-900 disabled:opacity-30"><ChevronRight size={16} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
