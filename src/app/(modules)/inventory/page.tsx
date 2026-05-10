import React from 'react';
import { Plus, Search, Filter, Package } from 'lucide-react';

export default function InventoryPage() {
  return (
    <div className="p-8">
      {/* Header with Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Stock Items</h1>
          <p className="text-sm text-text-secondary">Manage your inventory products and VAT categories.</p>
        </div>
        
        <button className="flex items-center justify-center gap-2 bg-accent-blue text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-accent-blue/20 hover:bg-blue-700 transition-all">
          <Plus size={18} />
          Add New Item
        </button>
      </div>

      {/* Table Section */}
      <div className="bg-white border border-border-dim rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-border-dim flex items-center justify-between bg-bg-surface/30">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={16} />
            <input 
              type="text" 
              placeholder="Search by name or SKU..." 
              className="w-full pl-10 pr-4 py-2 bg-white border border-border-dim rounded-lg text-sm outline-none focus:border-accent-blue transition-all"
            />
          </div>
          <button className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-text-secondary border border-border-dim rounded-lg hover:bg-white transition-all">
            <Filter size={16} />
            Filters
          </button>
        </div>

        <div className="p-20 text-center">
           <Package size={48} className="mx-auto text-text-muted mb-4 opacity-20" />
           <p className="text-text-secondary font-medium">No items found in your inventory.</p>
           <p className="text-xs text-text-muted mt-1">Start by adding your first product.</p>
        </div>
      </div>
    </div>
  );
}