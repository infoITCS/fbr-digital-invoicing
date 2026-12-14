import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppHeader from '../components/AppHeader';
import DateRangeFilters from '../components/DateRangeFilters';
import ViewModeToggle from '../components/ViewModeToggle';
import { fetchDashboard } from '../api';
import { getScenarioLabel } from '../constants';
import { formatMoney } from '../utils/validation';
import { getStatusBadgeClass, getStatusLabel } from '../utils/statusLabels';

function formatDateTime(value) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString();
  } catch {
    return String(value);
  }
}

function StatCard({ label, value, emphasize }) {
  return (
    <div
      className={`rounded-xl border px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${
        emphasize
          ? 'border-teal-200 bg-gradient-to-br from-teal-50 to-white'
          : 'border-slate-200/80 bg-white'
      }`}
    >
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p
        className={`mt-1.5 font-mono text-lg tracking-tight ${
          emphasize ? 'font-bold text-teal-900' : 'font-semibold text-slate-900'
        }`}
      >
        {value}
      </p>
    </div>
  );
}

const STATUS_OPTIONS = [
  { value: '', label: 'Sent to FBR' },
  { value: 'draft', label: 'Drafts' },
  { value: 'validated', label: 'Ready to send' },
  { value: 'validation_failed', label: 'Needs correction' },
  { value: 'submission_pending', label: 'Sending' },
  { value: 'submission_unknown', label: 'Unclear — do not resend' },
  { value: 'submitted', label: 'Sent to FBR (only)' },
  { value: '__all__', label: 'All invoices' },
];

const fieldClass =
  'mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100';

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [unknownSubmissions, setUnknownSubmissions] = useState([]);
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

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list =
        status === '__all__'
          ? 'all'
          : status && status !== 'submitted'
            ? 'all'
            : 'submitted';
      const statusParam =
        status === '__all__' ? '' : status === '' ? '' : status;

      const data = await fetchDashboard({
        q,
        status: statusParam,
        dateField,
        dateFrom,
        dateTo,
        timeFrom,
        timeTo,
        page,
        limit: 20,
        list,
      });
      setStats(data.stats || null);
      setInvoices(data.invoices || []);
      setUnknownSubmissions(data.unknownSubmissions || []);
      setPagination(
        data.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 }
      );
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Failed to load dashboard'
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

  return (
    <div className="min-h-screen bg-[linear-gradient(165deg,#e8f2f0_0%,#f8fafc_32%,#ffffff_100%)]">
      <AppHeader />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-800">
              Records
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Invoice dashboard
            </h2>
            <p className="mt-1 max-w-xl text-sm text-slate-600">
              All submitted invoices are kept for every month. Filter by period
              or leave empty for all time.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="rounded-md border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
            >
              {loading ? 'Refreshing…' : 'Refresh'}
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-md bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-900"
            >
              <span className="text-base leading-none">+</span> New invoice
            </Link>
          </div>
        </div>

        {error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        ) : null}

        {stats ? (
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <StatCard
              label="Submitted to FBR"
              value={stats.submittedCount}
              emphasize
            />
            <StatCard
              label="Sales before tax"
              value={formatMoney(stats.totalSalesExcludingST)}
            />
            <StatCard
              label="Total sales tax"
              value={formatMoney(stats.totalSalesTax)}
            />
            <StatCard
              label="Total invoice value"
              value={formatMoney(stats.totalInvoiceValue)}
            />
            <StatCard label="Drafts" value={stats.byStatus?.draft ?? 0} />
            <StatCard
              label="Ready to send"
              value={stats.byStatus?.validated ?? 0}
            />
            <StatCard
              label="Needs correction"
              value={stats.byStatus?.validation_failed ?? 0}
            />
            <StatCard
              label="Unclear sends"
              value={stats.submissionUnknownCount ?? 0}
            />
          </section>
        ) : null}

        {unknownSubmissions.length > 0 ? (
          <section className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-950">
            <p className="font-semibold">
              {unknownSubmissions.length} invoice(s) need FBR confirmation
            </p>
            <p className="mt-1 text-xs text-amber-900/80">
              Do not send these again until you confirm with FBR. Open details
              to review what was saved.
            </p>
          </section>
        ) : null}

        <form
          onSubmit={onSearch}
          className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
        >
          <div className="border-b border-slate-100 bg-slate-50/80 px-5 py-3">
            <h3 className="text-sm font-bold text-slate-800">Find invoices</h3>
          </div>
          <div className="space-y-4 p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex flex-col text-xs font-semibold text-slate-600">
                Search
                <input
                  className={fieldClass}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="FBR number, your reference, or buyer name"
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
                  {STATUS_OPTIONS.map((o) => (
                    <option key={o.value || 'default'} value={o.value}>
                      {o.label}
                    </option>
                  ))}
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
              showSubmittedField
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
            </div>
          </div>
        </form>

        <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Invoices</h3>
              <p className="text-[11px] text-slate-500">
                {pagination.total} result{pagination.total === 1 ? '' : 's'} ·
                Page {pagination.page} of {pagination.totalPages}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <ViewModeToggle mode={viewMode} onChange={setViewMode} />
              <Link
                to="/drafts"
                className="text-xs font-semibold text-teal-800 hover:underline"
              >
                View drafts →
              </Link>
            </div>
          </div>

          {loading && !invoices.length ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">
              Loading…
            </p>
          ) : invoices.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-medium text-slate-700">
                No invoices match these filters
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
          ) : viewMode === 'table' ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] uppercase tracking-wide text-slate-500">
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">
                      Sr.
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">
                      FBR number
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">
                      Reference
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">
                      Date
                    </th>
                    <th className="px-4 py-3 font-semibold">Buyer</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">
                      Tax rate
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">
                      Sales tax
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">
                      Total
                    </th>
                    <th className="px-4 py-3 font-semibold">Scenario</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">
                      Sent at
                    </th>
                    <th className="px-4 py-3 font-semibold text-right">Open</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv, index) => {
                    const id = inv.localInvoiceId || inv._id;
                    const srNo =
                      (pagination.page - 1) * (pagination.limit || 20) +
                      index +
                      1;
                    return (
                      <tr key={id} className="transition hover:bg-teal-50/40">
                        <td className="px-4 py-3.5 font-mono text-xs text-slate-500">
                          {srNo}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-900">
                          {inv.fbrInvoiceNumber || (
                            <span className="font-sans font-normal text-slate-400">
                              Pending
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                          {inv.invoiceRefNo || '—'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-700">
                          {inv.invoiceDate || '—'}
                        </td>
                        <td className="max-w-[180px] px-4 py-3.5">
                          <p
                            className="truncate font-medium text-slate-900"
                            title={inv.buyerBusinessName || ''}
                          >
                            {inv.buyerBusinessName || '—'}
                          </p>
                          {inv.buyerNTNCNIC ? (
                            <p className="font-mono text-[11px] text-slate-500">
                              {inv.buyerNTNCNIC}
                            </p>
                          ) : null}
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
                        <td
                          className="max-w-[160px] truncate px-4 py-3.5 text-xs text-slate-600"
                          title={getScenarioLabel(inv.scenarioId)}
                        >
                          {getScenarioLabel(inv.scenarioId)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
                              inv.status
                            )}`}
                          >
                            {getStatusLabel(inv.status)}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                          {formatDateTime(inv.submittedAt)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <Link
                            to={`/invoices/${id}`}
                            className="inline-flex rounded-md border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-100"
                          >
                            Open
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
              {invoices.map((inv, index) => {
                const id = inv.localInvoiceId || inv._id;
                const srNo =
                  (pagination.page - 1) * (pagination.limit || 20) + index + 1;
                return (
                  <article
                    key={id}
                    className="flex flex-col rounded-xl border border-slate-200 bg-gradient-to-b from-white to-slate-50/80 p-4 shadow-sm transition hover:border-teal-200 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-slate-400">
                        #{srNo}
                      </span>
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
                          inv.status
                        )}`}
                      >
                        {getStatusLabel(inv.status)}
                      </span>
                    </div>
                    <h4
                      className="mt-2 truncate text-sm font-bold text-slate-900"
                      title={inv.buyerBusinessName || ''}
                    >
                      {inv.buyerBusinessName || 'Untitled buyer'}
                    </h4>
                    {inv.buyerNTNCNIC ? (
                      <p className="font-mono text-[11px] text-slate-500">
                        {inv.buyerNTNCNIC}
                      </p>
                    ) : null}
                    <p className="mt-1 font-mono text-xs text-slate-500">
                      {inv.invoiceDate || '—'}
                    </p>
                    <div className="mt-2 space-y-1 text-xs text-slate-600">
                      <p>
                        <span className="font-semibold text-slate-500">
                          FBR:{' '}
                        </span>
                        <span className="font-mono">
                          {inv.fbrInvoiceNumber || 'Pending'}
                        </span>
                      </p>
                      <p>
                        <span className="font-semibold text-slate-500">
                          Ref:{' '}
                        </span>
                        <span className="font-mono">
                          {inv.invoiceRefNo || '—'}
                        </span>
                      </p>
                      <p
                        className="line-clamp-2"
                        title={getScenarioLabel(inv.scenarioId)}
                      >
                        {getScenarioLabel(inv.scenarioId)}
                      </p>
                    </div>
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
                      Sent {formatDateTime(inv.submittedAt)}
                    </p>
                    <div className="mt-auto pt-3">
                      <Link
                        to={`/invoices/${id}`}
                        className="inline-flex w-full items-center justify-center rounded-md border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100"
                      >
                        Open details
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {pagination.totalPages > 1 ? (
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-sm">
              <button
                type="button"
                disabled={page <= 1 || loading}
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
                disabled={page >= pagination.totalPages || loading}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          ) : null}
        </section>
      </main>

      <footer className="border-t border-slate-200/80 py-5 text-center text-xs text-slate-500">
        FBR number appears only after a successful send. Your reference is the
        number you entered on the form.
      </footer>
    </div>
  );
}
