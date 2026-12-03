"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bell, CheckCircle2, RefreshCw, Send, Trash2 } from "lucide-react";
import { useEducationProfile } from "@/context/EducationProfileContext";
import {
  archiveNotice,
  fetchNotices,
  fetchNotificationLogs,
  publishNotice,
} from "@/services/education/phase1c-service";
import { fetchCohorts, fetchPrograms } from "@/services/education/academic-structure-service";
import type { AcademicNoticeRecord, NotificationLogRecord } from "@/types/education/phase1c";
import type { AcademicProgramRecord, StudentCohortRecord } from "@/types/education/academic-structure";

export default function EducationNoticesPage() {
  const { labels } = useEducationProfile();
  const [notices, setNotices] = useState<AcademicNoticeRecord[]>([]);
  const [logs, setLogs] = useState<NotificationLogRecord[]>([]);
  const [programs, setPrograms] = useState<AcademicProgramRecord[]>([]);
  const [cohorts, setCohorts] = useState<StudentCohortRecord[]>([]);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [targetAudience, setTargetAudience] = useState("ALL");
  const [targetProgramId, setTargetProgramId] = useState("");
  const [targetCohortId, setTargetCohortId] = useState("");
  const [priority, setPriority] = useState<"NORMAL" | "IMPORTANT" | "URGENT">("NORMAL");
  const [channels, setChannels] = useState("IN_APP,EMAIL,SMS");

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [n, l, p, c] = await Promise.all([
        fetchNotices(),
        fetchNotificationLogs("EDUCATION"),
        fetchPrograms(),
        fetchCohorts(),
      ]);
      setNotices(n);
      setLogs(l);
      setPrograms(p);
      setCohorts(c);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load notices.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchNotices(), fetchNotificationLogs("EDUCATION"), fetchPrograms(), fetchCohorts()])
      .then(([n, l, p, c]) => {
        if (cancelled) return;
        setNotices(n);
        setLogs(l);
        setPrograms(p);
        setCohorts(c);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load notices.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    try {
      const created = await publishNotice({
        title: title.trim(),
        content: content.trim(),
        targetAudience,
        targetProgramId: targetProgramId ? Number(targetProgramId) : null,
        targetCohortId: targetCohortId ? Number(targetCohortId) : null,
        priority,
        channels,
      });
      setTitle("");
      setContent("");
      setStatusMsg(`Notice ${created.noticeNo} published and dispatched via ${created.channels}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish notice.");
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/education" className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
              <Bell size={22} className="text-accent-blue" />
              Targeted Academic Notices & Notifications
            </h1>
            <p className="text-xs text-text-secondary">
              Broadcast notices by {labels.programLabel}, {labels.cohortLabel}, {labels.instructorLabel}, or {labels.guardianLabel} with SMS/Email/In-App delivery logs
            </p>
          </div>
        </div>
        <button type="button" onClick={() => void loadAll()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border-dim bg-bg-card text-sm font-medium">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {statusMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 size={16} /> {statusMsg}
        </div>
      )}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      <form onSubmit={handlePublish} className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Notice Title *" className="md:col-span-2 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <select value={targetAudience} onChange={(e) => setTargetAudience(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="ALL">All Students & Staff</option>
            <option value="PROGRAM">Specific {labels.programLabel}</option>
            <option value="COHORT">Specific {labels.cohortLabel}</option>
            <option value="FACULTY">{labels.instructorLabel} Only</option>
            <option value="GUARDIAN">{labels.guardianLabel}s Only</option>
          </select>
          <select value={priority} onChange={(e) => setPriority(e.target.value as "NORMAL" | "IMPORTANT" | "URGENT")} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="NORMAL">Normal</option>
            <option value="IMPORTANT">Important</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {targetAudience === "PROGRAM" && (
            <select value={targetProgramId} onChange={(e) => setTargetProgramId(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">-- Select {labels.programLabel} --</option>
              {programs.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
            </select>
          )}
          {targetAudience === "COHORT" && (
            <select value={targetCohortId} onChange={(e) => setTargetCohortId(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">-- Select {labels.cohortLabel} --</option>
              {cohorts.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.name}</option>)}
            </select>
          )}
          <input value={channels} onChange={(e) => setChannels(e.target.value)} placeholder="Channels (IN_APP,EMAIL,SMS)" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
        </div>

        <textarea rows={3} value={content} onChange={(e) => setContent(e.target.value)} required placeholder="Notice message body *" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />

        <div className="flex justify-end">
          <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
            <Send size={15} /> Publish & Dispatch
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-xs font-bold uppercase text-text-secondary">Published Notices ({notices.length})</h2>
          {notices.length === 0 ? (
            <div className="bg-bg-card border border-border-dim rounded-2xl p-8 text-center text-sm text-text-secondary">No notices published yet.</div>
          ) : (
            notices.map((n) => (
              <div key={n.id} className="bg-bg-card border border-border-dim rounded-2xl p-4 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono text-text-secondary">{n.noticeNo}</span>
                    <h3 className="text-sm font-bold text-text-primary">{n.title}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-bg-surface border border-border-dim">
                      {n.targetAudience} · {n.priority}
                    </span>
                    <button type="button" onClick={() => void archiveNotice(n.id).then(loadAll)} className="text-red-500 hover:text-red-700">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-text-secondary whitespace-pre-wrap">{n.content}</p>
                <div className="text-[11px] text-text-muted">Channels: {n.channels}</div>
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-5 bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-bg-surface border-b border-border-dim text-xs font-bold uppercase text-text-secondary">
            SMS / Email / In-App Delivery Log ({logs.length})
          </div>
          <div className="divide-y divide-border-dim max-h-[480px] overflow-auto">
            {logs.length === 0 ? (
              <div className="p-6 text-center text-xs text-text-secondary">No notification deliveries logged yet.</div>
            ) : (
              logs.map((l) => (
                <div key={l.id} className="px-4 py-2.5 text-xs flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold">{l.channel} · {l.subject}</div>
                    <div className="text-text-secondary">{l.recipientAddress || l.recipientId}</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full font-semibold ${l.status === "SENT" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                    {l.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
