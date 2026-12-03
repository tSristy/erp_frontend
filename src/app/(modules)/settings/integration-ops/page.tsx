"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, RefreshCw, RotateCcw } from "lucide-react";
import { api } from "@/utils/api.service";

interface OutboxEventRecord {
  id: number;
  sourceModule: string;
  targetSystem: string;
  eventType: string;
  aggregateType: string;
  aggregateId: string;
  businessRef?: string;
  idempotencyKey: string;
  correlationId?: string;
  status: "PENDING" | "PROCESSING" | "SYNCED" | "FAILED" | "DEAD_LETTER";
  retryCount: number;
  maxRetries: number;
  externalRef?: string;
  lastError?: string;
  createdAt?: string;
}

interface HealthSummary {
  pending: number;
  failed: number;
  deadLetter: number;
  synced: number;
  checkedAt?: string;
}

export default function IntegrationOpsPage() {
  const [events, setEvents] = useState<OutboxEventRecord[]>([]);
  const [health, setHealth] = useState<HealthSummary>({ pending: 0, failed: 0, deadLetter: 0, synced: 0 });
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [outboxRes, healthRes] = await Promise.all([
        api.get("/api/v1/integration-ops/outbox", {
          params: statusFilter ? { status: statusFilter } : {},
          silent: true,
        }),
        api.get("/api/v1/integration-ops/health", { silent: true }),
      ]);

      if (outboxRes.success && Array.isArray(outboxRes.data)) {
        setEvents(outboxRes.data as OutboxEventRecord[]);
      } else {
        setError(outboxRes.message || "Failed to load integration outbox.");
      }

      if (healthRes.success && healthRes.data && typeof healthRes.data === "object") {
        setHealth(healthRes.data as HealthSummary);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get("/api/v1/integration-ops/outbox", {
        params: statusFilter ? { status: statusFilter } : {},
        silent: true,
      }),
      api.get("/api/v1/integration-ops/health", { silent: true }),
    ]).then(([outboxRes, healthRes]) => {
      if (cancelled) return;
      if (outboxRes.success && Array.isArray(outboxRes.data)) {
        setEvents(outboxRes.data as OutboxEventRecord[]);
        setError(null);
      } else {
        setError(outboxRes.message || "Failed to load integration outbox.");
      }

      if (healthRes.success && healthRes.data && typeof healthRes.data === "object") {
        setHealth(healthRes.data as HealthSummary);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [statusFilter]);

  const handleReplay = async (id: number) => {
    const res = await api.post(`/api/v1/integration-ops/outbox/${id}/replay`, {});
    if (!res.success) {
      setError(res.message || "Failed to replay event.");
      return;
    }
    await loadData();
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Integration Operations & Outbox</h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Monitor cross-module ERP postings, idempotency keys, failures, and safe replays (shared by Education & Hospital)
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-border-dim bg-bg-card px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
            <option value="DEAD_LETTER">Dead Letter</option>
            <option value="SYNCED">Synced</option>
          </select>
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border-dim bg-bg-card text-sm font-medium hover:border-accent-blue"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* Health Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-bg-card border border-border-dim rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-text-secondary uppercase">Pending</p>
            <p className="text-2xl font-bold text-text-primary mt-1">{health.pending}</p>
          </div>
          <Clock size={22} className="text-amber-500" />
        </div>
        <div className="bg-bg-card border border-border-dim rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-text-secondary uppercase">Failed (Retrying)</p>
            <p className="text-2xl font-bold text-orange-600 mt-1">{health.failed}</p>
          </div>
          <AlertTriangle size={22} className="text-orange-500" />
        </div>
        <div className="bg-bg-card border border-border-dim rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-text-secondary uppercase">Dead Letter</p>
            <p className="text-2xl font-bold text-red-600 mt-1">{health.deadLetter}</p>
          </div>
          <AlertTriangle size={22} className="text-red-500" />
        </div>
        <div className="bg-bg-card border border-border-dim rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-text-secondary uppercase">Synced</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{health.synced}</p>
          </div>
          <CheckCircle2 size={22} className="text-emerald-500" />
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* Outbox Table */}
      <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
            <tr>
              <th className="px-4 py-3 text-left">Source → Target</th>
              <th className="px-4 py-3 text-left">Event & Ref</th>
              <th className="px-4 py-3 text-left">Idempotency Key</th>
              <th className="px-4 py-3 text-left">Status / Retries</th>
              <th className="px-4 py-3 text-left">Last Error</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-dim">
            {events.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-text-secondary">
                  No outbox events recorded.
                </td>
              </tr>
            ) : (
              events.map((ev) => (
                <tr key={ev.id} className="hover:bg-bg-hover/50">
                  <td className="px-4 py-3 font-medium">
                    {ev.sourceModule} → {ev.targetSystem}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{ev.eventType}</div>
                    <div className="text-xs text-text-secondary">
                      {ev.businessRef || `${ev.aggregateType}#${ev.aggregateId}`}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{ev.idempotencyKey}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-bg-surface border border-border-dim">
                      {ev.status} ({ev.retryCount}/{ev.maxRetries})
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-red-600 max-w-xs truncate">
                    {ev.lastError || "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {ev.status !== "SYNCED" && (
                      <button
                        type="button"
                        onClick={() => void handleReplay(ev.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border-dim text-xs font-semibold hover:border-accent-blue hover:text-accent-blue"
                      >
                        <RotateCcw size={13} /> Replay
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
