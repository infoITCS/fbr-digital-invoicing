/**
 * Table / Cards switch for Drafts and Dashboard lists.
 */
export default function ViewModeToggle({ mode, onChange }) {
  return (
    <div
      className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5"
      role="group"
      aria-label="View mode"
    >
      <button
        type="button"
        onClick={() => onChange('table')}
        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
          mode === 'table'
            ? 'bg-white text-teal-900 shadow-sm'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        Table
      </button>
      <button
        type="button"
        onClick={() => onChange('cards')}
        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
          mode === 'cards'
            ? 'bg-white text-teal-900 shadow-sm'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        Cards
      </button>
    </div>
  );
}
