import React from 'react';
import Link from 'next/link';
import { 
  Plus, 
  Package, 
  AlertTriangle, 
  TrendingUp, 
  ShoppingCart, 
  ArrowRightLeft, 
  ArrowDownToLine, 
  Clock, 
  Activity
} from 'lucide-react';

export default function InventoryDashboard() {
  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
      
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
             <h1 className="text-xl tracking-wide font-bold text-slate-900 uppercase">Inventory Overview</h1>
            <p className="text-xs font-medium text-slate-500">Real-time insights and quick actions for your supply chain.</p>
          </div>
          
          {/* <div className="flex items-center gap-3">
            <Link href="/inventory/product" className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
          >
              <Plus size={16} strokeWidth={3} />
              Add Product
            </Link>
          </div> */}
        </div>

        {/* KPI Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-slate-50 rounded-2xl p-6 shadow-xs relative overflow-hidden group hover:shadow-md transition-shadow">
            <div className="absolute top-0 right-0 p-4 opacity-2 group-hover:opacity-5 transition-opacity">
              <Package size={80} />
            </div>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Package size={24} strokeWidth={2} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Total Products</h3>
            </div>
            <p className="text-4xl font-bold text-right text-text-secondary">1,248</p>
            <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1 mt-2">
              <TrendingUp size={14} /> +12% this month
            </p>
          </div>

          <div className="bg-slate-50 rounded-2xl p-6 shadow-xs relative overflow-hidden group hover:shadow-md transition-shadow">
             <div className="absolute top-0 right-0 p-4 opacity-2 group-hover:opacity-5 transition-opacity">
              <AlertTriangle size={80} />
            </div>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <AlertTriangle size={24} strokeWidth={2} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Low Stock Alerts</h3>
            </div>
            <p className="text-4xl font-bold text-right text-text-secondary">24</p>
            <p className="text-xs font-semibold text-rose-600 flex items-center gap-1 mt-2">
              Requires immediate reorder
            </p>
          </div>

          <div className="bg-slate-50 rounded-2xl p-6 shadow-xs relative overflow-hidden group hover:shadow-md transition-shadow">
            <div className="absolute top-0 right-0 p-4 opacity-2 group-hover:opacity-5 transition-opacity">
              <TrendingUp size={80} />
            </div>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <TrendingUp size={24} strokeWidth={2} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Total Stock Value</h3>
            </div>
            <p className="text-4xl font-bold text-right text-text-secondary">৳8.4M</p>
            <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1 mt-2">
              Across 3 warehouses
            </p>
          </div>

          <div className="bg-slate-50 rounded-2xl p-6 shadow-xs relative overflow-hidden group hover:shadow-md transition-shadow">
            <div className="absolute top-0 right-0 p-4 opacity-2 group-hover:opacity-5 transition-opacity">
              <ShoppingCart size={80} />
            </div>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <ShoppingCart size={24} strokeWidth={2} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Pending POs</h3>
            </div>
            <p className="text-4xl font-bold text-right text-text-secondary">12</p>
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1 mt-2">
              <Clock size={14} /> Awaiting delivery
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2"><Activity size={20} className="text-slate-400"/> Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link href="/inventory/purchaseorder" className="bg-white hover:bg-blue-50 border border-slate-200 hover:border-none hover:shadow-lg hover:shadow-blue-500/10 rounded-2xl p-4 flex flex-col items-center justify-center gap-3 transition-all group">
              <div className="w-12 h-12 rounded-full bg-slate-50 group-hover:bg-blue-300 text-slate-500 group-hover:text-white flex items-center justify-center transition-colors">
                <ShoppingCart size={22} />
              </div>
              <span className="text-sm font-semibold tracking-wider text-slate-600 group-hover:text-blue-400">Purchase Orders</span>
            </Link>
            
            <Link href="/inventory/goodsreceipt" className="bg-white hover:bg-blue-50 border border-slate-200 hover:border-none hover:shadow-lg hover:shadow-blue-500/10 rounded-2xl p-4 flex flex-col items-center justify-center gap-3 transition-all group">
              <div className="w-12 h-12 rounded-full bg-slate-50 group-hover:bg-blue-300 text-slate-500 group-hover:text-white flex items-center justify-center transition-colors">
                <ArrowDownToLine size={22} />
              </div>
              <span className="text-sm font-semibold tracking-wider text-slate-600 group-hover:text-blue-400">Receive Goods</span>
            </Link>

            <Link href="/inventory/stocktransferpage" className="bg-white hover:bg-blue-50 border border-slate-200 hover:border-none hover:shadow-lg hover:shadow-blue-500/10 rounded-2xl p-4 flex flex-col items-center justify-center gap-3 transition-all group">
              <div className="w-12 h-12 rounded-full bg-slate-50 group-hover:bg-blue-300 text-slate-500 group-hover:text-white flex items-center justify-center transition-colors">
                <ArrowRightLeft size={22} />
              </div>
              <span className="text-sm font-semibold tracking-wider text-slate-600 group-hover:text-blue-400">Stock Transfer</span>
            </Link>

            <Link href="/inventory/reports" className="bg-white hover:bg-blue-50 border border-slate-200 hover:border-none hover:shadow-lg hover:shadow-blue-500/10 rounded-2xl p-4 flex flex-col items-center justify-center gap-3 transition-all group">
              <div className="w-12 h-12 rounded-full bg-slate-50 group-hover:bg-blue-300 text-slate-500 group-hover:text-white flex items-center justify-center transition-colors">
                <TrendingUp size={22} />
              </div>
              <span className="text-sm font-semibold tracking-wider text-slate-600 group-hover:text-blue-400">View Reports</span>
            </Link>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Recent Movements */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">Recent Movements</h1>
              <Link href="/inventory/reports" className="text-xs font-bold text-blue-600 hover:text-blue-700">View All</Link>
            </div>
            <div className="divide-y divide-slate-50">
              {[
                { type: 'Goods Receipt', id: 'GRN-2023-089', qty: '+500', item: 'Premium Coffee Beans', time: '2 hours ago', color: 'text-emerald-600', bg: 'bg-emerald-50' },
                { type: 'Stock Transfer', id: 'TRF-2023-012', qty: '-50', item: 'Espresso Machines', time: '4 hours ago', color: 'text-amber-600', bg: 'bg-amber-50' },
                { type: 'Sales Issue', id: 'INV-2023-441', qty: '-120', item: 'Paper Cups (Large)', time: '5 hours ago', color: 'text-blue-600', bg: 'bg-blue-50' },
                { type: 'Purchase Order', id: 'PO-2023-112', qty: 'Draft', item: 'Dairy Supplies', time: 'Yesterday', color: 'text-slate-600', bg: 'bg-slate-100' },
              ].map((movement, idx) => (
                <div key={idx} className="p-4 px-6 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full ${movement.bg} ${movement.color} flex items-center justify-center`}>
                      <ArrowRightLeft size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{movement.item}</p>
                      <p className="text-xs font-medium text-slate-500 mt-0.5">{movement.type} • {movement.id}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-extrabold ${movement.qty.startsWith('+') ? 'text-emerald-600' : movement.qty.startsWith('-') ? 'text-amber-600' : 'text-slate-600'}`}>{movement.qty}</p>
                    <p className="text-xs font-medium text-slate-400 mt-0.5">{movement.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Alerts Sidebar */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <AlertTriangle size={18} className="text-rose-500" /> Action Required
              </h2>
            </div>
            <div className="p-6 space-y-4">
              {[
                { title: 'Low Stock: Paper Bags', desc: 'Current stock is 45 (Min: 100).', action: 'Create PO' },
                { title: 'Pending Approval', desc: 'PO-2023-112 requires your approval.', action: 'Review' },
                { title: 'Delayed Shipment', desc: 'Vendor XYZ delivery is 2 days late.', action: 'Contact' }
              ].map((alert, idx) => (
                <div key={idx} className="bg-rose-50/50 border border-rose-100 rounded-xl p-4">
                  <h4 className="text-sm font-bold text-rose-900">{alert.title}</h4>
                  <p className="text-xs font-medium text-rose-700 mt-1">{alert.desc}</p>
                  <button className="mt-3 text-xs font-bold bg-white text-rose-600 px-3 py-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 transition-colors shadow-sm hover:cursor-pointer">
                    {alert.action}
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}