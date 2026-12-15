import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AppHeader from '../components/AppHeader';
import ConfirmModal from '../components/ConfirmModal';
import ResponsePanel from '../components/ResponsePanel';
import {
  deleteInvoice,
  getErrorPayload,
  getInvoice,
  submitInvoice,
  validateInvoice,
} from '../api';
import { getScenarioLabel } from '../constants';
import { isInvoiceEditable } from '../utils/invoiceForm';
import { MSG, humanizeApiError } from '../utils/userMessages';
import { formatMoney } from '../utils/validation';

function formatDateTime(value) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString();
  } catch {
    return String(value);
  }
}

function Section({ title, children }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white">
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-800">
          {title}
        </h2>
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function FieldGrid({ rows }) {
  return (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            {label}
          </dt>
          <dd className="mt-0.5 break-words text-sm text-slate-900">
            {value === '' || value == null ? '—' : String(value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default function DraftReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);
  const [resultMessage, setResultMessage] = useState('');
  const [resultError, setResultError] = useState(null);
  const [fbrResponse, setFbrResponse] = useState(null);
  const [fbrHttpStatus, setFbrHttpStatus] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getInvoice(id);
      setInvoice(data.invoice);
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Failed to load invoice'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const status = invoice?.status;
  const locked =
    status === 'submitted' ||
    status === 'submission_pending' ||
    status === 'submission_unknown';
  const canEdit = invoice && isInvoiceEditable(status);
  const canValidate = busy == null && invoice && !locked;
  const canSubmit = busy == null && status === 'validated';
  const canDelete = canEdit && busy == null;

  const askDelete = () => {
    if (!canDelete) return;
    setShowDeleteModal(true);
  };

  const cancelDelete = () => {
    if (busy === 'delete') return;
    setShowDeleteModal(false);
  };

  const confirmDelete = async () => {
    if (!invoice?._id || !canDelete) return;

    setBusy('delete');
    setError('');
    try {
      await deleteInvoice(invoice._id || invoice.localInvoiceId || id);
      setShowDeleteModal(false);
      navigate('/drafts', { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Failed to delete draft'
      );
      setBusy(null);
    }
  };

  const handleValidate = async () => {
    if (!invoice?._id) return;
    setBusy('validate');
    setResultError(null);
    setResultMessage('Checking this invoice with FBR…');
    try {
      const data = await validateInvoice(invoice._id, {});
      const failed = data.invoice?.status === 'validation_failed';
      setInvoice(data.invoice);
      setFbrResponse(data.fbrResponse ?? null);
      setFbrHttpStatus(data.fbrHttpStatus ?? null);
      setResultMessage(failed ? MSG.validateFail : MSG.validateOk);
      setResultError(failed ? { message: MSG.validateFail } : null);
    } catch (err) {
      const payload = getErrorPayload(err);
      const msg = humanizeApiError(payload, 'validate');
      if (payload.invoice) setInvoice(payload.invoice);
      setFbrResponse(payload.fbrResponse ?? null);
      setFbrHttpStatus(payload.fbrHttpStatus ?? null);
      setResultMessage(msg);
      setResultError({
        ...(payload.error || {}),
        message: msg,
      });
    } finally {
      setBusy(null);
    }
  };

  const handleSubmit = async () => {
    if (!invoice?._id) return;
    if (status !== 'validated') {
      setResultMessage(MSG.notValidated);
      setResultError({ message: MSG.notValidated });
      return;
    }
    setBusy('submit');
    setResultError(null);
    setResultMessage('Submitting to FBR…');
    try {
      const data = await submitInvoice(invoice._id);
      const ok = data.invoice?.status === 'submitted';
      if (ok) {
        setInvoice(data.invoice);
        setFbrResponse(data.fbrResponse ?? null);
        setFbrHttpStatus(data.fbrHttpStatus ?? null);
        setResultMessage(MSG.submitOk(data.invoice?.fbrInvoiceNumber));
        setResultError(null);
      } else {
        if (data.invoice) setInvoice(data.invoice);
        setFbrResponse(data.fbrResponse ?? null);
        setFbrHttpStatus(data.fbrHttpStatus ?? null);
        setResultMessage(MSG.submitUnconfirmed);
        setResultError({ message: MSG.submitUnconfirmed });
      }
    } catch (err) {
      const payload = getErrorPayload(err);
      const msg = humanizeApiError(payload, 'submit');
      if (payload.invoice) setInvoice(payload.invoice);
      setFbrResponse(payload.fbrResponse ?? null);
      setFbrHttpStatus(payload.fbrHttpStatus ?? null);
      setResultMessage(msg);
      setResultError({
        ...(payload.error || {}),
        message: msg,
        uncertain:
          Boolean(payload.error?.uncertain) ||
          payload.invoice?.status === 'submission_unknown',
      });
    } finally {
      setBusy(null);
    }
  };

  const totals = invoice?.totals || {};

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f0f4f8_0%,#ffffff_28%,#f8fafc_100%)]">
      <AppHeader statusLabel={status} />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Review draft</h2>
            <p className="text-xs text-slate-500">
              Check the invoice, edit if needed, validate with FBR, then submit.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/drafts"
              className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              ← Back to drafts
            </Link>
            {canEdit ? (
              <Link
                to={`/edit/${invoice._id || invoice.localInvoiceId || id}`}
                className="rounded border border-slate-700 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-50"
              >
                Edit draft
              </Link>
            ) : null}
            {canDelete ? (
              <button
                type="button"
                onClick={askDelete}
                disabled={busy != null}
                className="rounded border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-50"
              >
                {busy === 'delete' ? 'Deleting…' : 'Delete'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={load}
              disabled={loading || busy != null}
              className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
            >
              Refresh
            </button>
          </div>
        </div>

        {error ? (
          <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        ) : null}

        {loading && !invoice ? (
          <p className="text-sm text-slate-500">Loading invoice…</p>
        ) : null}

        {invoice ? (
          <>
            <Section title="Actions">
              <p className="mb-3 text-xs text-slate-500">
                Steps: 1) Review or Edit → 2) Validate with FBR → 3) Submit to
                FBR. Submit stays disabled until validation succeeds. Edit only
                changes your saved draft; it does not send anything to FBR.
              </p>
              <div className="flex flex-wrap gap-2">
                {canEdit ? (
                  <Link
                    to={`/edit/${invoice._id || invoice.localInvoiceId || id}`}
                    className="rounded border border-slate-700 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                  >
                    Edit draft
                  </Link>
                ) : null}
                {canDelete ? (
                  <button
                    type="button"
                    onClick={askDelete}
                    disabled={busy != null}
                    className="rounded border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-800 hover:bg-red-100 disabled:opacity-50"
                  >
                    {busy === 'delete' ? 'Deleting…' : 'Delete draft'}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={handleValidate}
                  disabled={!canValidate}
                  className="rounded border border-teal-700 bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy === 'validate' ? 'Validating…' : 'Validate with FBR'}
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!canSubmit}
                  className="rounded bg-teal-800 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy === 'submit' ? 'Submitting…' : 'Submit to FBR'}
                </button>
                {status === 'submitted' ? (
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="rounded border border-emerald-600 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-100"
                  >
                    View on Dashboard
                  </button>
                ) : null}
              </div>
              {locked && status !== 'submitted' ? (
                <p className="mt-3 text-xs text-amber-800">
                  This invoice is locked ({status}). Do not validate or submit
                  again until it is resolved.
                </p>
              ) : null}
            </Section>

            <ResponsePanel
              invoiceId={invoice._id || invoice.localInvoiceId}
              status={status}
              fbrInvoiceNumber={invoice.fbrInvoiceNumber}
              qrCodeData={invoice.qrCodeData}
              message={resultMessage}
              error={resultError}
              fbrResponse={
                fbrResponse ||
                invoice.submissionResponse ||
                invoice.validationResponse
              }
              fbrHttpStatus={
                fbrHttpStatus ??
                invoice.submissionHttpStatus ??
                invoice.validationHttpStatus
              }
            />

            <Section title="Invoice header">
              <FieldGrid
                rows={[
                  ['Invoice Type', invoice.invoiceType],
                  ['Invoice Date', invoice.invoiceDate],
                  ['Scenario', getScenarioLabel(invoice.scenarioId)],
                  ['Invoice Reference Number', invoice.invoiceRefNo || '—'],
                  ['Local Invoice ID', invoice.localInvoiceId || invoice._id],
                  [
                    'FBR Invoice Number',
                    invoice.fbrInvoiceNumberDisplay ||
                      invoice.fbrInvoiceNumber ||
                      'Not returned by FBR',
                  ],
                  ['Status', status],
                  ['Validated at', formatDateTime(invoice.validatedAt)],
                  ['Submitted at', formatDateTime(invoice.submittedAt)],
                ]}
              />
            </Section>

            <Section title="Seller">
              <FieldGrid
                rows={[
                  ['NTN/CNIC', invoice.sellerNTNCNIC],
                  ['Business Name', invoice.sellerBusinessName],
                  ['Province', invoice.sellerProvince],
                  ['Address', invoice.sellerAddress],
                ]}
              />
            </Section>

            <Section title="Buyer">
              <FieldGrid
                rows={[
                  ['NTN/CNIC', invoice.buyerNTNCNIC],
                  ['Business Name', invoice.buyerBusinessName],
                  ['Province', invoice.buyerProvince],
                  ['Address', invoice.buyerAddress],
                  ['Registration Type', invoice.buyerRegistrationType],
                ]}
              />
            </Section>

            <Section title="Items">
              {(invoice.items || []).length === 0 ? (
                <p className="text-sm text-slate-500">No items.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-2 py-2">#</th>
                        <th className="px-2 py-2">HS Code</th>
                        <th className="px-2 py-2">Description</th>
                        <th className="px-2 py-2">Qty</th>
                        <th className="px-2 py-2">Rate</th>
                        <th className="px-2 py-2">Value excl. ST</th>
                        <th className="px-2 py-2">Sales tax</th>
                        <th className="px-2 py-2">Line total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoice.items.map((item, index) => (
                        <tr
                          key={index}
                          className="border-b border-slate-100 last:border-0"
                        >
                          <td className="px-2 py-2 text-xs">{index + 1}</td>
                          <td className="px-2 py-2 font-mono text-xs">
                            {item.hsCode || '—'}
                          </td>
                          <td className="max-w-[200px] truncate px-2 py-2">
                            {item.productDescription || '—'}
                          </td>
                          <td className="px-2 py-2 font-mono text-xs">
                            {item.quantity ?? '—'}
                          </td>
                          <td className="px-2 py-2 text-xs">{item.rate || '—'}</td>
                          <td className="px-2 py-2 font-mono text-xs">
                            {formatMoney(item.valueSalesExcludingST)}
                          </td>
                          <td className="px-2 py-2 font-mono text-xs">
                            {formatMoney(item.salesTaxApplicable)}
                          </td>
                          <td className="px-2 py-2 font-mono text-xs font-semibold">
                            {formatMoney(item.totalValues)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Section>

            <Section title="Totals">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  ['Excl. ST', totals.valueSalesExcludingST],
                  ['Sales tax', totals.salesTaxApplicable],
                  ['Further tax', totals.furtherTax],
                  ['Extra tax', totals.extraTax],
                  ['Discount', totals.discount],
                  ['Total', totals.totalValues],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded border border-slate-200 bg-slate-50 px-3 py-2"
                  >
                    <p className="text-[10px] font-semibold uppercase text-slate-500">
                      {label}
                    </p>
                    <p className="font-mono text-sm font-semibold text-slate-900">
                      {formatMoney(value)}
                    </p>
                  </div>
                ))}
              </div>
            </Section>
          </>
        ) : null}
      </main>

      <ConfirmModal
        open={showDeleteModal}
        title="Delete this draft?"
        message={`Delete draft for "${
          invoice?.buyerBusinessName || 'this buyer'
        }"? This only removes it from Drafts. It does not change anything already sent to FBR.`}
        confirmLabel="Delete draft"
        cancelLabel="Keep draft"
        busy={busy === 'delete'}
        danger
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
    </div>
  );
}
