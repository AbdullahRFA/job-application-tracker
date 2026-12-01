'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flexRender, SortingState } from '@tanstack/react-table';
import {
  LegacyColumnDef as ColumnDef,
  getCoreRowModel,
  getSortedRowModel,
  useLegacyTable as useReactTable,
} from '@tanstack/react-table/legacy';
import {
  ArrowUpDown,
  Download,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { CountdownBadge } from '@/components/CountdownBadge';
import { ApplicationModal } from '@/components/ApplicationModal';
import { api, getApiErrorMessage } from '@/lib/api';
import { Application, ApplicationStatus, CompanyTier } from '@/types';

const TIER_LABELS: Record<CompanyTier, string> = {
  TIER_1: 'Tier 1',
  TIER_2: 'Tier 2',
  TIER_3: 'Tier 3',
};

const STATUS_OPTIONS: { value: ApplicationStatus; label: string }[] = [
  { value: 'NOT_APPLIED_YET', label: 'Not applied yet' },
  { value: 'APPLIED', label: 'Applied' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'INTERVIEW_SCHEDULED', label: 'Interview Scheduled' },
  { value: 'OFFER_RECEIVED', label: 'Offer Received' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'WITHDRAWN', label: 'Withdrawn' },
];

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [tierFilter, setTierFilter] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<Application | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const fetchApplications = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = { limit: '100' };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (tierFilter) params.tier = tierFilter;
      if (overdueOnly) params.overdue = 'true';

      const res = await api.get('/applications', { params });
      setApplications(res.data.data.items);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load applications'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, tierFilter, overdueOnly]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchApplications();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchApplications]);

  const handleStatusChange = async (id: string, status: ApplicationStatus) => {
    try {
      await api.patch(`/applications/${id}`, { status });
      setApplications((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
      setNotice('Status updated.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update status'));
    }
  };

  const handleDelete = async (app: Application) => {
    if (!window.confirm(`Delete application for ${app.companyName} (${app.jobRole})?`)) return;
    try {
      await api.delete(`/applications/${app.id}`);
      setApplications((prev) => prev.filter((a) => a.id !== app.id));
      setNotice('Application deleted.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete application'));
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/applications/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'job-applications.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to export CSV'));
    }
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const csvText = await file.text();
      const res = await api.post('/applications/import', { csv: csvText });
      setNotice(res.data.message);
      fetchApplications();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to import CSV'));
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const columns = useMemo<ColumnDef<Application>[]>(
    () => [
      {
        accessorKey: 'companyName',
        header: 'Company & Role',
        cell: ({ row }) => {
          const app = row.original;
          return (
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-900">{app.companyName}</span>
                {app.jobPostLink && (
                  <a
                    href={app.jobPostLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open job post for ${app.companyName}`}
                    className="text-indigo-600 hover:text-indigo-800"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
              <p className="text-xs text-slate-600">{app.jobRole}</p>
              {app.hrContact && <p className="text-xs text-slate-400">HR: {app.hrContact}</p>}
              {app.approxJoiningDate && (
                <p className="text-xs text-slate-400">
                  Est. Joining: {new Date(app.approxJoiningDate).toLocaleDateString()}
                </p>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'tier',
        header: 'Tier',
        cell: ({ row }) => (
          <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
            {TIER_LABELS[row.original.tier]}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <select
            aria-label={`Status for ${row.original.companyName}`}
            value={row.original.status}
            onChange={(e) =>
              handleStatusChange(row.original.id, e.target.value as ApplicationStatus)
            }
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ),
      },
      {
        accessorKey: 'deadline',
        header: 'Deadline & Countdown',
        cell: ({ row }) => (
          <div className="space-y-1">
            <CountdownBadge deadline={row.original.deadline} status={row.original.status} />
            <p className="text-xs text-slate-500">
              {new Date(row.original.deadline).toLocaleString()}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'action',
        header: 'Next Action',
        cell: ({ row }) => (
          <span className="text-xs text-slate-700">{row.original.action || '—'}</span>
        ),
      },
      {
        accessorKey: 'updatedAt',
        header: 'Last Modified',
        cell: ({ row }) => (
          <span className="text-xs text-slate-500">
            {new Date(row.original.updatedAt).toLocaleDateString()}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={`Edit ${row.original.companyName}`}
              onClick={() => {
                setEditingApp(row.original);
                setModalOpen(true);
              }}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-indigo-600"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={`Delete ${row.original.companyName}`}
              onClick={() => handleDelete(row.original)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ),
      },
    ],
    []
  );

  const table = useReactTable({
    data: applications,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Job Applications</h1>
            <p className="text-sm text-slate-600">
              Manage your applications, live countdowns, HR contacts, and next actions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleImportCsv}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4" />
              Import CSV
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingApp(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add Application
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            {notice}
          </div>
        )}

        <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              aria-label="Search company or job role"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company or role..."
              className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by tier"
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Tiers</option>
            <option value="TIER_1">Tier 1</option>
            <option value="TIER_2">Tier 2</option>
            <option value="TIER_3">Tier 3</option>
          </select>

          <label className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => setOverdueOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            Overdue deadlines only
          </label>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="px-4 py-3">
                      {header.isPlaceholder ? null : (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 hover:text-slate-900"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {header.column.getCanSort() && <ArrowUpDown className="h-3 w-3" />}
                        </button>
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-8 text-center text-slate-500">
                    Loading applications...
                  </td>
                </tr>
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-8 text-center text-slate-500">
                    No applications found. Click &ldquo;Add Application&rdquo; to create your first record.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/60">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3 align-top">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ApplicationModal
        open={modalOpen}
        initial={editingApp}
        onClose={() => setModalOpen(false)}
        onSaved={fetchApplications}
      />
    </AppShell>
  );
}
