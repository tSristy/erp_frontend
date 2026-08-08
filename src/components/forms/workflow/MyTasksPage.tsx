"use client";

import React, { useState, useEffect } from "react";
import { Loader2, CheckCircle, XCircle, Clock } from "lucide-react";
import { fetchMyTasks, approveTask, rejectTask, WorkflowTaskData } from "@/services/workflow/workflow-service";

export default function MyTasksPage() {
  const [tasks, setTasks] = useState<WorkflowTaskData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<WorkflowTaskData | null>(null);
  const [remarks, setRemarks] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const loadData = () => {
    setLoading(true);
    fetchMyTasks()
      .then(setTasks)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleApprove = async () => {
    if (!selectedTask) return;
    setIsProcessing(true);
    try {
      await approveTask(selectedTask.id, remarks);
      setSelectedTask(null);
      setRemarks("");
      loadData();
    } catch (err) {
      console.error(err);
      alert("Failed to approve task.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedTask) return;
    if (!remarks.trim()) {
      alert("Remarks are required for rejection.");
      return;
    }
    setIsProcessing(true);
    try {
      await rejectTask(selectedTask.id, remarks);
      setSelectedTask(null);
      setRemarks("");
      loadData();
    } catch (err) {
      console.error(err);
      alert("Failed to reject task.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="p-8 font-sans bg-slate-50 min-h-screen">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-3">
            <Clock className="text-indigo-600" />
            My Pending Tasks
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Review and action your pending workflow approvals.
          </p>
        </div>

        <div className="flex gap-6">
          <div className="w-1/2">
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              {loading ? (
                <div className="flex h-64 items-center justify-center">
                  <Loader2 className="animate-spin text-indigo-600" size={32} />
                </div>
              ) : tasks.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center p-8 text-center text-slate-500">
                  <CheckCircle size={48} className="mb-4 text-green-400" />
                  <p className="text-lg font-medium">All caught up!</p>
                  <p className="text-sm">You have no pending tasks to approve.</p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {tasks.map((task) => (
                    <li 
                      key={task.id} 
                      className={`cursor-pointer hover:bg-slate-50 p-4 transition-colors ${selectedTask?.id === task.id ? 'bg-indigo-50/50 border-l-4 border-indigo-500' : 'border-l-4 border-transparent'}`}
                      onClick={() => setSelectedTask(task)}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{task.entityName} - {task.documentNo}</p>
                          <p className="text-xs text-slate-500 mt-1">Step {task.stepNo}: {task.stepName}</p>
                        </div>
                        <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700">
                          {task.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-3 text-right">
                        Started: {task.startedAt ? new Date(task.startedAt).toLocaleString() : 'N/A'}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="w-1/2">
            {selectedTask ? (
              <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6 sticky top-8">
                <h2 className="text-lg font-bold text-slate-900 mb-6 border-b border-slate-100 pb-4">
                  Action Required: {selectedTask.documentNo}
                </h2>
                
                <div className="space-y-4 mb-8">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Entity / Document</label>
                    <p className="text-sm font-medium text-slate-900 mt-1">{selectedTask.entityName} ({selectedTask.documentNo})</p>
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Current Step</label>
                    <p className="text-sm font-medium text-slate-900 mt-1">Step {selectedTask.stepNo}: {selectedTask.stepName}</p>
                  </div>
                </div>

                <div className="mb-6">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 block">Remarks</label>
                  <textarea
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    rows={4}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
                    placeholder="Enter approval/rejection remarks..."
                  ></textarea>
                </div>

                <div className="flex gap-4">
                  <button
                    onClick={handleApprove}
                    disabled={isProcessing}
                    className="flex-1 flex justify-center items-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-bold text-white transition-all hover:bg-green-700 disabled:opacity-50"
                  >
                    {isProcessing ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle size={16} />}
                    Approve
                  </button>
                  <button
                    onClick={handleReject}
                    disabled={isProcessing}
                    className="flex-1 flex justify-center items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition-all hover:bg-red-700 disabled:opacity-50"
                  >
                    {isProcessing ? <Loader2 className="animate-spin" size={16} /> : <XCircle size={16} />}
                    Reject
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 shadow-sm h-full flex flex-col items-center justify-center p-8 text-slate-400">
                <Clock size={48} className="mb-4 opacity-50" />
                <p>Select a task from the list to view details and take action.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
