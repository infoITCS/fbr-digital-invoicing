import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppHeader from '../components/AppHeader';
import ConfirmModal from '../components/ConfirmModal';
import DateRangeFilters from '../components/DateRangeFilters';
import ViewModeToggle from '../components/ViewModeToggle';
import { deleteInvoice, fetchDrafts } from '../api';
import { getScenarioLabel } from '../constants';
import { isInvoiceEditable } from '../utils/invoiceForm';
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
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    case 'validation_failed':
      return 'border-red-200 bg-red-50 text-red-800';
    case 'draft':
    default:
      return 'border-slate-200 bg-slate-100 text-slate-700';
  }
}

function statusLabel(status) {
  switch (status) {
    case 'draft':
      return 'Draft';
    case 'validated':
      return 'Ready to submit';
    case 'validation_failed':
      return 'Needs fix';
    default:
      return status || '—';
  }
}

const fieldClass =
  'mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100';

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
  const [dateField, setDateField] = useState('invoiceDate');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [timeFrom, setTimeFrom] = useState('');
  const [timeTo, setTimeTo] = useState('');
  const [datePreset, setDatePreset] = useState('all');
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState('table');
  const [deletingId, setDeletingId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDrafts({
        q,
        status: status || undefined,
        dateField,
        dateFrom,
        dateTo,
        timeFrom,
        timeTo,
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
  }, [q, status, dateField, dateFrom, dateTo, timeFrom, timeTo, page]);

  useEffect(() => {
    load();
  }, [load]);

  const onSearch = (e) => {
    e.preventDefault();
    setPage(1);
    if (page === 1) load();
  };

  const clearFilters = () => {
    setQ('');
    setStatus('');
    setDateField('invoiceDate');
    setDateFrom('');
    setDateTo('');
    setTimeFrom('');
    setTimeTo('');
    setDatePreset('all');
    setPage(1);
  };

  const askDelete = (inv) => {
    const id = inv._id || inv.localInvoiceId;
    if (!id || !isInvoiceEditable(inv.status)) return;
    setPendingDelete(inv);
  };

  const cancelDelete = () => {
    if (deletingId) return;
    setPendingDelete(null);
  };

  const confirmDelete = async () => {
    const inv = pendingDelete;
    if (!inv) return;
    const id = inv._id || inv.localInvoiceId;
    if (!id) return;

    setDeletingId(id);
    setError('');
    try {
      await deleteInvoice(id);
      setPendingDelete(null);
      await load();
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Failed to delete draft'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[linear-gradient(165deg,#e8f2f0_0%,#f8fafc_32%,#ffffff_100%)]">
      <AppHeader />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-800">
              Work queue
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Draft invoices
            </h2>
            <p className="mt-1 max-w-xl text-sm text-slate-600">
              Review, edit, and validate before sending to FBR. Submitted
              invoices stay on the Dashboard.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-md bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-900"
          >
            <span className="text-base leading-none">+</span> New invoice
          </Link>
        </div>

        <form
          onSubmit={onSearch}
          className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
        >
          <div className="border-b border-slate-100 bg-slate-50/80 px-5 py-3">
            <h3 className="text-sm font-bold text-slate-800">Find drafts</h3>
          </div>
          <div className="space-y-4 p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="flex flex-col text-xs font-semibold text-slate-600 sm:col-span-2">
                Search
                <input
                  className={fieldClass}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buyer, reference, scenario…"
                />
              </label>
              <label className="flex flex-col text-xs font-semibold text-slate-600">
                Status
                <select
                  className={fieldClass}
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All drafts / pending</option>
                  <option value="draft">Draft only</option>
                  <option value="validated">Ready to submit</option>
                  <option value="validation_failed">Needs fix</option>
                </select>
              </label>
            </div>

            <DateRangeFilters
              dateField={dateField}
              dateFrom={dateFrom}
              dateTo={dateTo}
              timeFrom={timeFrom}
              timeTo={timeTo}
              preset={datePreset}
              showSubmittedField={false}
              onChange={(patch) => {
                if (patch.dateField != null) setDateField(patch.dateField);
                if (patch.dateFrom != null) setDateFrom(patch.dateFrom);
                if (patch.dateTo != null) setDateTo(patch.dateTo);
                if (patch.timeFrom != null) setTimeFrom(patch.timeFrom);
                if (patch.timeTo != null) setTimeTo(patch.timeTo);
                if (patch.preset != null) setDatePreset(patch.preset);
                setPage(1);
              }}
            />

            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              <button
                type="submit"
                className="rounded-md bg-teal-800 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-900"
              >
                Apply filters
              </button>
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={load}
                className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Refresh
              </button>
            </div>
          </div>
        </form>

        {error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        ) : null}

        <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {loading
                  ? 'Loading…'
                  : `${pagination.total} draft${pagination.total === 1 ? '' : 's'}`}
              </h3>
              <p className="text-[11px] text-slate-500">
                Page {pagination.page} of {pagination.totalPages}
              </p>
            </div>
            <ViewModeToggle mode={viewMode} onChange={setViewMode} />
          </div>

          {loading && invoices.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">
              Loading drafts…
            </p>
          ) : null}

          {!loading && invoices.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-medium text-slate-700">
                No drafts match these filters
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Clear filters or create a new invoice.
              </p>
              <Link
                to="/"
                className="mt-4 inline-flex rounded-md bg-teal-800 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-900"
              >
                Create invoice
              </Link>
            </div>
          ) : null}

          {invoices.length > 0 && viewMode === 'table' ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] uppercase tracking-wide text-slate-500">
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">
                      Sr.
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">
                      Date
                    </th>
                    <th className="px-4 py-3 font-semibold">Buyer</th>
                    <th className="px-4 py-3 font-semibold">Scenario</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">
                      Tax rate
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">
                      Sales tax
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">
                      Total
                    </th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">
                      Updated
                    </th>
                    <th className="px-4 py-3 font-semibold text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv, index) => {
                    const id = inv._id || inv.localInvoiceId;
                    const sr =
                      (pagination.page - 1) * (pagination.limit || 20) +
                      index +
                      1;
                    return (
                      <tr
                        key={id}
                        className="transition hover:bg-teal-50/40"
                      >
                        <td className="px-4 py-3.5 font-mono text-xs text-slate-500">
                          {sr}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-slate-700">
                          {inv.invoiceDate || '—'}
                        </td>
                        <td className="max-w-[200px] px-4 py-3.5">
                          <p
                            className="truncate font-medium text-slate-900"
                            title={inv.buyerBusinessName || ''}
                          >
                            {inv.buyerBusinessName || '—'}
                          </p>
                        </td>
                        <td
                          className="max-w-[200px] truncate px-4 py-3.5 text-xs text-slate-600"
                          title={getScenarioLabel(inv.scenarioId)}
                        >
                          {getScenarioLabel(inv.scenarioId)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                            {inv.taxRatesLabel ||
                              (inv.taxRates || []).join(', ') ||
                              '—'}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-slate-700">
                          {formatMoney(
                            inv.salesTaxApplicable ??
                              inv.totals?.salesTaxApplicable
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-bold text-slate-900">
                          {formatMoney(inv.totals?.totalValues)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusClass(
                              inv.status
                            )}`}
                          >
                            {statusLabel(inv.status)}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                          {formatDateTime(inv.updatedAt || inv.validatedAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <Link
                              to={`/drafts/${id}`}
                              className="inline-flex rounded-md bg-teal-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-900"
                            >
                              Review
                            </Link>
                            {isInvoiceEditable(inv.status) ? (
                              <>
                                <Link
                                  to={`/edit/${id}`}
                                  className="inline-flex rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                  Edit
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => askDelete(inv)}
                                  disabled={Boolean(deletingId)}
                                  className="inline-flex rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-50"
                                >
                                  {deletingId === id ? 'Deleting…' : 'Delete'}
                                </button>
                              </>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}

          {invoices.length > 0 && viewMode === 'cards' ? (
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
              {invoices.map((inv, index) => {
                const id = inv._id || inv.localInvoiceId;
                const sr =
                  (pagination.page - 1) * (pagination.limit || 20) + index + 1;
                return (
                  <article
                    key={id}
                    className="flex flex-col rounded-xl border border-slate-200 bg-gradient-to-b from-white to-slate-50/80 p-4 shadow-sm transition hover:border-teal-200 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-slate-400">
                        #{sr}
                      </span>
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusClass(
                          inv.status
                        )}`}
                      >
                        {statusLabel(inv.status)}
                      </span>
                    </div>
                    <h4
                      className="mt-2 truncate text-sm font-bold text-slate-900"
                      title={inv.buyerBusinessName || ''}
                    >
                      {inv.buyerBusinessName || 'Untitled buyer'}
                    </h4>
                    <p className="mt-0.5 font-mono text-xs text-slate-500">
                      {inv.invoiceDate || '—'}
                    </p>
                    <p
                      className="mt-2 line-clamp-2 text-xs text-slate-600"
                      title={getScenarioLabel(inv.scenarioId)}
                    >
                      {getScenarioLabel(inv.scenarioId)}
                    </p>
                    <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-slate-100 bg-white p-2.5">
                      <div>
                        <p className="text-[10px] font-semibold uppercase text-slate-400">
                          Rate
                        </p>
                        <p className="mt-0.5 font-mono text-xs font-semibold text-slate-800">
                          {inv.taxRatesLabel ||
                            (inv.taxRates || []).join(', ') ||
                            '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase text-slate-400">
                          Tax
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-slate-800">
                          {formatMoney(
                            inv.salesTaxApplicable ??
                              inv.totals?.salesTaxApplicable
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase text-slate-400">
                          Total
                        </p>
                        <p className="mt-0.5 font-mono text-xs font-bold text-teal-900">
                          {formatMoney(inv.totals?.totalValues)}
                        </p>
                      </div>
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400">
                      Updated {formatDateTime(inv.updatedAt || inv.validatedAt)}
                    </p>
                    <div className="mt-auto flex flex-wrap gap-2 pt-3">
                      <Link
                        to={`/drafts/${id}`}
                        className="inline-flex flex-1 items-center justify-center rounded-md bg-teal-800 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-900"
                      >
                        Review
                      </Link>
                      {isInvoiceEditable(inv.status) ? (
                        <>
                          <Link
                            to={`/edit/${id}`}
                            className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => askDelete(inv)}
                            disabled={Boolean(deletingId)}
                            className="inline-flex items-center justify-center rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-50"
                          >
                            {deletingId === id ? 'Deleting…' : 'Delete'}
                          </button>
                        </>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : null}

          {pagination.totalPages > 1 ? (
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-sm">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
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
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          ) : null}
        </section>
      </main>

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete this draft?"
        message={`Delete draft for "${
          pendingDelete?.buyerBusinessName || 'this buyer'
        }"? This only removes it from Drafts. It does not change anything already sent to FBR.`}
        confirmLabel="Delete draft"
        cancelLabel="Keep draft"
        busy={Boolean(deletingId)}
        danger
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
    </div>
  );
}
