import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppHeader from '../components/AppHeader';
import { fetchDrafts } from '../api';
import { getScenarioLabel } from '../constants';
import { formatMoney } from '../utils/validation';

function formatDateTime(value) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString();
  } catch {
    return String(value);
  }
}

function statusClass(status) {
  switch (status) {
    case 'validated':
      return 'border-emerald-300 bg-emerald-50 text-emerald-900';
    case 'validation_failed':
      return 'border-red-300 bg-red-50 text-red-800';
    case 'draft':
    default:
      return 'border-slate-300 bg-slate-50 text-slate-700';
  }
}

function statusLabel(status) {
  switch (status) {
    case 'draft':
      return 'Draft';
    case 'validated':
      return 'Validated — ready to submit';
    case 'validation_failed':
      return 'Validation failed';
    default:
      return status || '—';
  }
}

export default function DraftsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [invoices, setInvoices] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDrafts({
        q,
        status: status || undefined,
        page,
        limit: 20,
      });
      setInvoices(data.invoices || []);
      setPagination(
        data.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 }
      );
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Failed to load drafts'
      );
    } finally {
      setLoading(false);
    }
  }, [q, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  const onSearch = (e) => {
    e.preventDefault();
    setPage(1);
    if (page === 1) load();
  };

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f0f4f8_0%,#ffffff_28%,#f8fafc_100%)]">
      <AppHeader />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Draft invoices</h2>
            <p className="text-xs text-slate-500">
              Review saved drafts, validate with FBR, then submit. Submitted
              invoices appear on the Dashboard.
            </p>
          </div>
          <Link
            to="/"
            className="rounded border border-teal-700 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-100"
          >
            + New invoice
          </Link>
        </div>

        <form
          onSubmit={onSearch}
          className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4"
        >
          <label className="min-w-[180px] flex-1 text-xs font-semibold text-slate-600">
            Search
            <input
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buyer, ref no, scenario…"
            />
          </label>
          <label className="text-xs font-semibold text-slate-600">
            Status
            <select
              className="mt-1 block rounded border border-slate-300 px-3 py-2 text-sm"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All drafts / pending</option>
              <option value="draft">Draft only</option>
              <option value="validated">Validated (ready to submit)</option>
              <option value="validation_failed">Validation failed</option>
            </select>
          </label>
          <button
            type="submit"
            className="rounded bg-teal-800 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-900"
          >
            Search
          </button>
          <button
            type="button"
            onClick={load}
            className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Refresh
          </button>
        </form>

        {error ? (
          <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        ) : null}

        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-800">
              {loading
                ? 'Loading…'
                : `${pagination.total} invoice${pagination.total === 1 ? '' : 's'}`}
            </h3>
          </div>

          {loading && invoices.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">Loading drafts…</p>
          ) : null}

          {!loading && invoices.length === 0 ? (
            <div className="space-y-2 p-6 text-center text-sm text-slate-600">
              <p>No draft invoices yet.</p>
              <Link to="/" className="font-semibold text-teal-800 underline">
                Create a new invoice
              </Link>
            </div>
          ) : null}

          {invoices.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Date</th>
                    <th className="px-3 py-2 font-semibold">Buyer</th>
                    <th className="px-3 py-2 font-semibold">Scenario</th>
                    <th className="px-3 py-2 font-semibold">Total</th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                    <th className="px-3 py-2 font-semibold">Updated</th>
                    <th className="px-3 py-2 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr
                      key={inv._id || inv.localInvoiceId}
                      className="border-b border-slate-100 last:border-0"
                    >
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                        {inv.invoiceDate || '—'}
                      </td>
                      <td className="max-w-[200px] truncate px-3 py-2">
                        {inv.buyerBusinessName || '—'}
                      </td>
                      <td
                        className="max-w-[180px] truncate px-3 py-2 text-xs text-slate-700"
                        title={getScenarioLabel(inv.scenarioId)}
                      >
                        {getScenarioLabel(inv.scenarioId)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                        {formatMoney(inv.totals?.totalValues)}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-semibold ${statusClass(
                            inv.status
                          )}`}
                        >
                          {statusLabel(inv.status)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-500">
                        {formatDateTime(inv.updatedAt || inv.validatedAt)}
                      </td>
                      <td className="px-3 py-2">
                        <Link
                          to={`/drafts/${inv._id || inv.localInvoiceId}`}
                          className="inline-flex rounded bg-teal-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-900"
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {pagination.totalPages > 1 ? (
            <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded border border-slate-300 px-3 py-1 font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-slate-500">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded border border-slate-300 px-3 py-1 font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          ) : null}
        </section>
      </main>
    </div>
  );
}
