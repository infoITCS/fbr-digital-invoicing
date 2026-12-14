/**
 * Date / time range filters for Drafts + Dashboard.
 * Default is all time — previous and future months stay available.
 */

function pad(n) {
  return String(n).padStart(2, '0');
}

function toYmd(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function startOfMonth(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function endOfMonth(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}

export const DATE_FIELD_OPTIONS = [
  { value: 'invoiceDate', label: 'Invoice date' },
  { value: 'createdAt', label: 'Saved / created time' },
  { value: 'updatedAt', label: 'Last updated time' },
  { value: 'submittedAt', label: 'Submitted to FBR time' },
  { value: 'validatedAt', label: 'Validated time' },
];

export const MONTH_PRESETS = [
  { id: 'all', label: 'All time' },
  { id: 'this_month', label: 'This month' },
  { id: 'last_month', label: 'Last month' },
  { id: 'next_month', label: 'Next month' },
  { id: 'last_3_months', label: 'Last 3 months' },
  { id: 'this_year', label: 'This year' },
];

export function rangeForPreset(presetId) {
  const now = new Date();
  if (presetId === 'all' || !presetId) {
    return { dateFrom: '', dateTo: '', timeFrom: '', timeTo: '' };
  }
  if (presetId === 'this_month') {
    return {
      dateFrom: toYmd(startOfMonth(now)),
      dateTo: toYmd(endOfMonth(now)),
      timeFrom: '',
      timeTo: '',
    };
  }
  if (presetId === 'last_month') {
    const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return {
      dateFrom: toYmd(startOfMonth(d)),
      dateTo: toYmd(endOfMonth(d)),
      timeFrom: '',
      timeTo: '',
    };
  }
  if (presetId === 'next_month') {
    const d = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return {
      dateFrom: toYmd(startOfMonth(d)),
      dateTo: toYmd(endOfMonth(d)),
      timeFrom: '',
      timeTo: '',
    };
  }
  if (presetId === 'last_3_months') {
    const from = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    return {
      dateFrom: toYmd(startOfMonth(from)),
      dateTo: toYmd(endOfMonth(now)),
      timeFrom: '',
      timeTo: '',
    };
  }
  if (presetId === 'this_year') {
    return {
      dateFrom: `${now.getFullYear()}-01-01`,
      dateTo: `${now.getFullYear()}-12-31`,
      timeFrom: '',
      timeTo: '',
    };
  }
  return { dateFrom: '', dateTo: '', timeFrom: '', timeTo: '' };
}

const inputClass =
  'mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100';

export default function DateRangeFilters({
  dateField,
  dateFrom,
  dateTo,
  timeFrom,
  timeTo,
  preset = 'all',
  onChange,
  showSubmittedField = true,
}) {
  const fieldOptions = showSubmittedField
    ? DATE_FIELD_OPTIONS
    : DATE_FIELD_OPTIONS.filter(
        (o) => o.value !== 'submittedAt' && o.value !== 'validatedAt'
      );

  const applyPreset = (id) => {
    const range = rangeForPreset(id);
    onChange({
      preset: id,
      ...range,
    });
  };

  const timeEnabled = dateField !== 'invoiceDate';
  const hasCustomRange = Boolean(dateFrom || dateTo || timeFrom || timeTo);

  return (
    <div className="space-y-3 border-t border-slate-100 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Period
        </p>
        <p className="text-[11px] text-slate-400">
          Empty = all months kept in the system
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {MONTH_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => applyPreset(p.id)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              preset === p.id
                ? 'bg-teal-800 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <details
        className="group rounded-lg border border-slate-200 bg-slate-50/80 open:bg-white"
        open={preset === 'custom' || hasCustomRange}
      >
        <summary className="cursor-pointer list-none px-3 py-2.5 text-xs font-semibold text-teal-900 marker:content-none [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-2">
            <span className="text-teal-700 transition group-open:rotate-90">
              ▸
            </span>
            Custom date &amp; time range
            {hasCustomRange ? (
              <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-900">
                Active
              </span>
            ) : null}
          </span>
        </summary>

        <div className="grid grid-cols-1 gap-3 border-t border-slate-200 p-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="flex flex-col text-xs font-semibold text-slate-600">
            Filter by
            <select
              className={inputClass}
              value={dateField}
              onChange={(e) =>
                onChange({ dateField: e.target.value, preset: 'custom' })
              }
            >
              {fieldOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col text-xs font-semibold text-slate-600">
            From date
            <input
              type="date"
              className={inputClass}
              value={dateFrom}
              onChange={(e) =>
                onChange({ dateFrom: e.target.value, preset: 'custom' })
              }
            />
          </label>

          <label className="flex flex-col text-xs font-semibold text-slate-600">
            To date
            <input
              type="date"
              className={inputClass}
              value={dateTo}
              onChange={(e) =>
                onChange({ dateTo: e.target.value, preset: 'custom' })
              }
            />
          </label>

          <label className="flex flex-col text-xs font-semibold text-slate-600">
            From time
            <input
              type="time"
              disabled={!timeEnabled}
              className={`${inputClass} disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400`}
              value={timeFrom}
              onChange={(e) =>
                onChange({ timeFrom: e.target.value, preset: 'custom' })
              }
            />
          </label>

          <label className="flex flex-col text-xs font-semibold text-slate-600">
            To time
            <input
              type="time"
              disabled={!timeEnabled}
              className={`${inputClass} disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400`}
              value={timeTo}
              onChange={(e) =>
                onChange({ timeTo: e.target.value, preset: 'custom' })
              }
            />
          </label>
        </div>
      </details>
    </div>
  );
}
