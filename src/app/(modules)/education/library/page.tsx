"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, CheckCircle2, Library, Plus, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { useEducationProfile } from "@/context/EducationProfileContext";
import {
  createLibraryBook,
  deleteLibraryBook,
  fetchLibraryBooks,
  fetchLibraryLoans,
  issueLibraryBook,
  returnLibraryBook,
} from "@/services/education/phase1c-service";
import { fetchStudents } from "@/services/education/students-service";
import type { LibraryBookRecord, LibraryLoanRecord } from "@/types/education/phase1c";
import type { StudentRecord } from "@/types/education/students";

export default function EducationLibraryPage() {
  const { labels } = useEducationProfile();
  const [books, setBooks] = useState<LibraryBookRecord[]>([]);
  const [loans, setLoans] = useState<LibraryLoanRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);

  const [code, setCode] = useState("");
  const [isbn, setIsbn] = useState("");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("");
  const [totalCopies, setTotalCopies] = useState(5);
  const [dailyFine, setDailyFine] = useState(10);

  const [issueBookId, setIssueBookId] = useState("");
  const [issueStudentId, setIssueStudentId] = useState("");
  const [issueDueDate, setIssueDueDate] = useState(() => new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10));

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [b, l, st] = await Promise.all([
        fetchLibraryBooks(),
        fetchLibraryLoans(),
        fetchStudents(false),
      ]);
      setBooks(b);
      setLoans(l);
      setStudents(st);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load library data.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchLibraryBooks(), fetchLibraryLoans(), fetchStudents(false)])
      .then(([b, l, st]) => {
        if (cancelled) return;
        setBooks(b);
        setLoans(l);
        setStudents(st);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load library.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const bookMap = new Map(books.map((b) => [b.id, `${b.code} · ${b.title}`]));

  const handleAddBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await createLibraryBook({
        code: code.trim(),
        isbn: isbn.trim() || undefined,
        title: title.trim(),
        author: author.trim() || undefined,
        category: category.trim() || undefined,
        totalCopies: Number(totalCopies) || 1,
        dailyFineAmount: Number(dailyFine) || 10,
      });
      setCode("");
      setIsbn("");
      setTitle("");
      setAuthor("");
      setNotice("Book added to library catalogue.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add book.");
    }
  };

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const st = students.find((s) => String(s.id) === issueStudentId);
    try {
      await issueLibraryBook({
        bookId: Number(issueBookId),
        borrowerType: "STUDENT",
        borrowerId: Number(issueStudentId),
        borrowerName: st ? `${st.studentCode} · ${st.fullName}` : `Student #${issueStudentId}`,
        dueDate: issueDueDate,
      });
      setNotice("Book issued and available copy count updated.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to issue book.");
    }
  };

  const handleReturn = async (loan: LibraryLoanRecord) => {
    setError(null);
    setNotice(null);
    try {
      const updated = await returnLibraryBook(loan.id);
      setNotice(
        Number(updated.fineAmount) > 0
          ? `Book returned with overdue fine ${updated.fineAmount} (ERP GL: ${updated.erpJournalNo || updated.erpSyncStatus}).`
          : `Loan ${updated.loanNo} returned on time (no fine).`
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to return book.");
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
              <Library size={22} className="text-indigo-600" />
              Library Management (Phase 1C)
            </h1>
            <p className="text-xs text-text-secondary">
              Book catalogue, copy tracking, issue/return desk & automated overdue fine posting to ERP Finance
            </p>
          </div>
        </div>
        <button type="button" onClick={() => void loadAll()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border-dim bg-bg-card text-sm font-medium">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      {/* Add Book + Issue Book */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleAddBook} className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-text-primary flex items-center gap-1.5">
            <BookOpen size={15} className="text-accent-blue" /> Add Book to Catalogue
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            <input value={code} onChange={(e) => setCode(e.target.value)} required placeholder="Catalog Code * (e.g. MED-001)" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <input value={isbn} onChange={(e) => setIsbn(e.target.value)} placeholder="ISBN" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Book Title * (e.g. Gray's Anatomy)" className="col-span-2 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Author" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category (e.g. Anatomy)" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <input type="number" min={1} value={totalCopies} onChange={(e) => setTotalCopies(Number(e.target.value))} placeholder="Copies" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <input type="number" min={0} value={dailyFine} onChange={(e) => setDailyFine(Number(e.target.value))} placeholder="Fine / Day" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold">
            <Plus size={15} /> Add Book
          </button>
        </form>

        <form onSubmit={handleIssue} className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-text-primary">Issue Book to {labels.studentLabel}</h2>
          <div className="space-y-2.5">
            <select value={issueBookId} onChange={(e) => setIssueBookId(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">-- Select Available Book --</option>
              {books.filter((b) => b.availableCopies > 0).map((b) => (
                <option key={b.id} value={b.id}>{b.code} · {b.title} ({b.availableCopies}/{b.totalCopies} avail)</option>
              ))}
            </select>
            <select value={issueStudentId} onChange={(e) => setIssueStudentId(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">-- Select {labels.studentLabel} --</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.studentCode} · {s.fullName}</option>)}
            </select>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Due Date *</label>
              <input type="date" value={issueDueDate} onChange={(e) => setIssueDueDate(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
          </div>
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700">
            Issue Book
          </button>
        </form>
      </div>

      {/* Catalogue & Active Loans */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-bg-surface border-b border-border-dim text-xs font-bold uppercase text-text-secondary">
            Catalogue ({books.length})
          </div>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-border-dim">
              {books.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{b.title}</div>
                    <div className="text-xs text-text-secondary">{b.code} · {b.author || "—"} · Fine {b.dailyFineAmount}/day</div>
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-bold">
                    {b.availableCopies}/{b.totalCopies}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => void deleteLibraryBook(b.id).then(loadAll)} className="erp-delete-icon-button">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-bg-surface border-b border-border-dim text-xs font-bold uppercase text-text-secondary">
            Loans & Returns ({loans.length})
          </div>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-border-dim">
              {loans.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{bookMap.get(l.bookId) || `Book #${l.bookId}`}</div>
                    <div className="text-xs text-text-secondary">{l.loanNo} · {l.borrowerName} · Due {l.dueDate}</div>
                    {Number(l.fineAmount) > 0 && (
                      <div className="text-[11px] text-amber-800 font-mono">
                        Fine: {l.fineAmount} ({l.erpJournalNo || l.erpSyncStatus})
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {l.status === "ISSUED" ? (
                      <button type="button" onClick={() => void handleReturn(l)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-accent-blue text-white text-xs font-semibold">
                        <RotateCcw size={12} /> Return
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-emerald-700">{l.status}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
