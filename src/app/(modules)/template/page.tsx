


// THIS WILL BE THE MAIN FUNCTION OR CLASS THAT WI
// LL BE USED TO CREATE OR DUBPLICE OTHER PAGES.



// ==================================================================================
// ==================================================================================
// ==================================================================================
// ==================================================================================
// ==================================================================================
// ==================================================================================
// ==================================================================================
// ==================================================================================




"use client";

import React, { useState, useEffect } from 'react';
import { Plus, Search, Filter, X, ChevronDown } from 'lucide-react';
import { DataTable, Column } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import type { UserData } from "@/types/identity-access/user";
import { fetchUsers } from "@/services/identity-access/user-service";

export default function TemplatePage() {
  const [data, setData] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;

  // Mock Permissions
  const permissions = ["user-create", "user-edit", "user-view", "user-delete"];
  const canCreate = permissions.includes("user-create");
  const canEdit = permissions.includes("user-edit");
  const canDelete = permissions.includes("user-delete");

  const columns: Column<UserData>[] = [
    {
      header: "User Details ↓",
      key: "name",
      render: (user) => (
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-[10px] font-black text-slate-600">
            {user.name.charAt(0)}
          </div>
          <div className="flex flex-col">
            <span className="font-semibold leading-tight text-slate-900">
              {user.name}
            </span>
            <span className="text-[11px] text-slate-500">{user.email}</span>
          </div>
        </div>
      ),
    },
    {
      header: "Username",
      key: "username",
      render: (user) => (
        <span className="font-mono text-[13px] italic text-slate-500">
          @{user.username}
        </span>
      ),
    },
    {
      header: "Contact",
      key: "Mobile",
      className: "text-slate-500",
    },
    {
      header: "Status",
      key: "status",
      render: (user) => (
        <Badge variant={user.status === "Active" ? "success" : "neutral"}>
          {user.status}
        </Badge>
      ),
    },
  ];

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      try {
        setLoading(true);

        const result = await fetchUsers({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm,
        });

        if (!cancelled) {
          setData(result.data);
          setTotalItems(result.total);
        }
      } catch (error) {
        console.error(error);

        if (!cancelled) {
          setData([]);
          setTotalItems(0);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadUsers();

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm]);

  return (
    <div className="p-10 bg-white min-h-screen font-sans">
      <div className="flex items-center justify-between mb-10">
        <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">User Management</h1>
         <p className="text-xs font-medium text-slate-500">Identity & Access Management</p>
        </div>
         
        {canCreate && (
          <button className="flex items-center gap-2 bg-accent-blue text-white px-5 py-2 rounded-lg text-xs font-bold uppercase hover:bg-blue-700 transition-all shadow-sm shadow-accent-blue/10">
            <Plus size={16} strokeWidth={3} /> Add New
          </button>
        )}
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
          placeholder="Search by name, email or username..."
          className="w-full max-w-lg pl-12 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-accent-blue outline-none transition-all shadow-sm"
        />
      </div>

      <div className="flex items-center gap-2 mb-8">
        <button className="p-2 border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 transition-colors"><Filter size={18} /></button>
        <div className="flex items-center gap-2 bg-accent-blue text-white px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wide">
          Active <X size={14} className="cursor-pointer" />
        </div>
        {['Role', 'Department'].map(f => (
          <button key={f} className="flex items-center gap-2 px-4 py-1.5 border border-slate-200 rounded-full text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors">
            {f} <ChevronDown size={14} />
          </button>
        ))}
      </div>

      {loading ? (
        <div className='py-5 '>

          <div className="w-full h-1 bg-gray-200 overflow-hidden z-50">
      <div className="h-full bg-blue-100 animate-linear-loading"></div>
    </div>
          
          <div className="py-20 text-center text-slate-400 text-sm animate-pulse">Synchronizing with server...</div>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={data}
          currentPage={currentPage}
          totalPages={Math.ceil(totalItems / itemsPerPage)}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onEdit={canEdit ? (u) => console.log('Edit', u) : undefined}
          onDelete={canDelete ? (u) => console.log('Delete', u) : undefined}
          onView={(u) => console.log('View', u)}
        />
      )}
    </div>
  );
}




