"use client";

import React from 'react';
import Link from 'next/link';
import { Package, Warehouse, BarChart2, ArrowLeft, Settings } from 'lucide-react';

export default function InventoryLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-bg-surface">
      {/* Inventory Specific Sidebar */}
      <aside className="w-64 border-r border-border-dim bg-white flex flex-col">
        <div className="p-6 flex items-center justify-between border-b border-border-dim">
          <div className="flex items-center gap-2">
            <Package className="text-accent-blue" size={24} />
            <span className="font-bold text-text-primary">Inventory</span>
          </div>
          <Link href="/control-center" title="Back to Launcher">
            <ArrowLeft size={18} className="text-text-secondary hover:text-accent-blue transition-colors" />
          </Link>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          <div className="text-[10px] font-bold text-text-muted uppercase px-4 mb-2 tracking-widest">Management</div>
          <Link href="/modules/inventory" className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm bg-accent-blue/10 text-accent-blue font-medium">
            <Warehouse size={18} />
            Stock Items
          </Link>
          <Link href="/modules/inventory/units" className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm text-text-secondary hover:bg-bg-hover transition-all">
            <Package size={18} />
            Business Units
          </Link>
          
          <div className="text-[10px] font-bold text-text-muted uppercase px-4 mt-6 mb-2 tracking-widest">Analytics</div>
          <Link href="/modules/inventory/reports" className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm text-text-secondary hover:bg-bg-hover transition-all">
            <BarChart2 size={18} />
            Stock Reports
          </Link>
        </nav>

        <div className="p-4 border-t border-border-dim">
          <button className="flex items-center gap-3 px-4 py-2.5 w-full text-sm text-text-secondary hover:bg-bg-hover rounded-lg transition-all">
            <Settings size={18} />
            Settings
          </button>
        </div>
      </aside>

      {/* Content Area */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}