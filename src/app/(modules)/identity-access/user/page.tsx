"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Filter, X, ChevronDown } from 'lucide-react';
import { fetchUsers } from '@/services/identity-access/iam-service';
import { DataTable, Column } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';

interface UserData {
  id: number;
  name: string;
  email: string;
  username: string;
  Mobile: string;
  status: 'Active' | 'Inactive';
}



export default function UserListPage() {
  const router = useRouter();
  const [data, setData] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const requestSequence = useRef(0);
  const itemsPerPage = 10;

  const columns: Column<UserData>[] = [
    {
      header: "User Details",
      key: "name",
      render: (user) => (
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-[10px] font-black text-slate-600">
            {(user.name || user.username || "U").charAt(0).toUpperCase()}
          </div>
          <div className="flex flex-col">
            <span className="font-semibold leading-tight text-slate-900">
              {user.name || user.username || "—"}
            </span>
            <span className="text-[11px] text-slate-500">
              {user.email || "No email"}
            </span>
          </div>
        </div>
      ),
    },
    {
      header: "Username",
      key: "username",
      render: (user) => (
        <span className="font-mono text-[13px] italic text-slate-500">
          @{user.username || "—"}
        </span>
      ),
    },
    {
      header: "Contact",
      key: "mobile",
      render: (user) => (
        <span className="text-slate-500">{user.mobile || "—"}</span>
      ),
    },
    {
      header: "Roles",
      key: "roles",
      render: (user) => (
        <span className="text-xs text-slate-500">
          {user.roles.length ? user.roles.slice(0, 2).join(", ") : "—"}
          {user.roles.length > 2 ? ` +${user.roles.length - 2}` : ""}
        </span>
      ),
    },
    {
      header: "Status",
      key: "status",
      render: (user) => (
        <Badge
          variant={
            user.status === "Active"
              ? "success"
              : user.status === "Locked"
                ? "error"
                : "neutral"
          }
        >
          {user.status}
        </Badge>
      ),
    },
  ];

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSequence.current;

    try {
      setLoading(true);
<<<<<<< HEAD
      try {
        const result = await fetchUsers({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm,
        });
        setData(result.data);
        setTotalItems(result.total);
      } catch (error) {
        console.error("Failed to fetch users", error);
        setData([]);
        setTotalItems(0);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchData, 400); // debounce search
    return () => clearTimeout(timer);
=======
      setErrorMessage("");

      const result = await fetchUsers({
        page: currentPage,
        limit: itemsPerPage,
        search: searchTerm,
      });

      if (requestId !== requestSequence.current) return;
      setData(result.data);
      setTotalItems(result.total);
    } catch (error) {
      if (requestId !== requestSequence.current) return;
      console.error("Failed to fetch users:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to fetch users.",
      );
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
>>>>>>> 641819ba947cca2b2e4feee6daaee924169dc0e0
  }, [currentPage, searchTerm]);

  useEffect(() => {
    void loadRecords();
    return () => {
      requestSequence.current += 1;
    };
  }, [loadRecords]);

  const goToManage = (
    mode: "create" | "edit" | "view",
    id?: string | number,
  ) => {
    if (mode === "create") {
      router.push("/identity-access/user/new");
      return;
    }

    if (id === undefined || id === null || String(id).trim() === "") return;
    const encodedId = encodeURIComponent(String(id));
    router.push(
      `/identity-access/user/${encodedId}${mode === "view" ? "?mode=view" : ""}`,
    );
  };

  const handleDelete = async (user: UserData) => {
    if (!user.id || !confirm(`Delete user "${user.username}"?`)) return;

    try {
      setErrorMessage("");
      await deleteUser(user.id);

      if (data.length === 1 && currentPage > 1) {
        setCurrentPage((page) => Math.max(1, page - 1));
      } else {
        await loadRecords();
      }
    } catch (error) {
      console.error("Failed to delete user:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to delete user.",
      );
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            User Management
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Identity and access user accounts
          </p>
        </div>

        <button
          type="button"
          onClick={() => goToManage("create")}
          className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
        >
          <Plus size={16} strokeWidth={3} /> Add New User
        </button>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      <div className="relative mb-6">
        <Search
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          size={18}
        />
        <input
          type="text"
          value={searchTerm}
          onChange={(event) => {
            setSearchTerm(event.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search by name, email, username, or mobile..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue"
        />
      </div>

      <div className="mb-8 flex items-center gap-2">
        <button className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50">
          <Filter size={18} />
        </button>
        <div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-white">
          API Connected <X size={14} className="cursor-pointer" />
        </div>
        {["Role", "Status"].map((filter) => (
          <button
            key={filter}
            className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
          >
            {filter} <ChevronDown size={14} />
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Synchronizing with server...
          </div>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={data}
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onEdit={(user) => goToManage("edit", user.id)}
          onDelete={handleDelete}
          onView={(user) => goToManage("view", user.id)}
        />
      )}
    </div>
  );
}
