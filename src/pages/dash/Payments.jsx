import { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DashHeader from '../../components/dash/DashHeader.jsx';
import StatCard from '../../components/dash/StatCard.jsx';
import StatusBadge from '../../components/dash/StatusBadge.jsx';
import Modal from '../../components/common/Modal.jsx';
import Icon from '../../components/common/Icon.jsx';
import { SkeletonTable, SkeletonKpiGrid, Pagination } from '../../components/common/Skeleton.jsx';
import { useData } from '../../context/DataContext.jsx';
import { paymentsApi } from '../../lib/api.js';
import { money, paymentMethods, paymentMethodById } from '../../data/hotel.js';
import { useDebouncedValue } from '../../lib/useDebounced.js';
const TABS = [
  { key: 'all', label: 'All' },
  { key: 'paid', label: 'Collected' },
  { key: 'pending', label: 'Pending' },
  { key: 'failed', label: 'Failed' },
  { key: 'refunded', label: 'Refunded' },
];
const fmt = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
};

const PAGE_SIZE = 25;

export default function Payments() {
  const { invoices, guests, payments, notify, refreshAll } = useData();
  const [q, setQ] = useState('');
  const debouncedQ = useDebouncedValue(q);
  const [tab, setTab] = useState('all');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ guestId: '', invoiceId: '', amount: '', method: 'cash', transactionId: '' });
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [confirmPaid, setConfirmPaid] = useState(null);
  const [confirmFailed, setConfirmFailed] = useState(null);
  const [confirmRefund, setConfirmRefund] = useState(null);
  const [refundForm, setRefundForm] = useState({ amount: '', notes: '' });
  const [collecting, setCollecting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ amount: '', method: 'cash', transactionId: '' });
  const [editingPaymentMethod, setEditingPaymentMethod] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (payments.length > 0 || invoices.length > 0 || guests.length > 0) {
      setLoading(false);
    }
  }, [payments, invoices, guests]);

  const gById = useMemo(() => {
    const m = {};
    for (const g of guests) m[g._id || g.id] = g;
    return m;
  }, [guests]);

  const nameOf = (p) => {
    const g = p.guestId;
    if (g?.guestName) return g.guestName;
    if (g?.name) return g.name;
    return gById[p.guestId]?.guestName || gById[p.guestId]?.name || 'Guest';
  };
  const invLabel = (p) => {
    const id = p.invoiceId?._id || p.invoiceId;
    return id ? `#${String(id).slice(-6).toUpperCase()}` : '—';
  };

  const filtered = useMemo(() => payments.filter((p) => {
    if (tab !== 'all' && p.paymentStatus !== tab) return false;
    if (!debouncedQ) return true;
    const hay = `${nameOf(p)} ${invLabel(p)} ${paymentMethodById[p.paymentMethod]?.label || p.paymentMethod || ''}`.toLowerCase();
    return hay.includes(debouncedQ.toLowerCase());
  }), [payments, tab, debouncedQ]);

  const paginatedFiltered = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE) || 1;

  const collected = useMemo(() => payments.filter((p) => p.paymentStatus === 'paid').reduce((s, p) => s + (p.amount || 0), 0), [payments]);
  const pending = useMemo(() => payments.filter((p) => p.paymentStatus === 'pending').reduce((s, p) => s + (p.amount || 0), 0), [payments]);
  const counts = useMemo(() => {
    const c = { all: payments.length };
    for (const p of payments) c[p.paymentStatus] = (c[p.paymentStatus] || 0) + 1;
    return c;
  }, [payments]);

  const guestInvoices = useMemo(() => {
    if (!form.guestId) return [];
    const gid = form.guestId;
    return invoices.filter((i) => String(i.guestId?._id || i.guestId) === String(gid));
  }, [form.guestId, invoices]);

  // Compute due amount for the selected invoice (total - paid - pending)
  const selectedInvoice = useMemo(() => {
    if (!form.invoiceId) return null;
    return invoices.find((i) => (i._id || i.id) === form.invoiceId);
  }, [form.invoiceId, invoices]);

  const invoiceDue = useMemo(() => {
    if (!selectedInvoice) return 0;
    const total = Number(selectedInvoice.totalAmount || 0);
    // Sum paid payments for this invoice
    const paid = payments
      .filter((p) => String(p.invoiceId?._id || p.invoiceId) === String(selectedInvoice._id || selectedInvoice.id) && p.paymentStatus === 'paid')
      .reduce((s, p) => s + Math.max(0, Number(p.amount || 0) - Number(p.refundedAmount || 0)), 0);
    // Sum pending payments for this invoice
    const pendingTotal = payments
      .filter((p) => String(p.invoiceId?._id || p.invoiceId) === String(selectedInvoice._id || selectedInvoice.id) && p.paymentStatus === 'pending')
      .reduce((s, p) => s + Number(p.amount || 0), 0);
    return Math.max(0, Math.round((total - paid - pendingTotal) * 100) / 100);
  }, [selectedInvoice, payments]);

  const selectGuest = (gid) => {
    const firstInv = invoices.find((i) => String(i.guestId?._id || i.guestId) === String(gid));
    setForm({ guestId: gid, invoiceId: firstInv?._id || firstInv?.id || '', amount: firstInv ? Number(firstInv.totalAmount || 0) : '', method: 'cash', transactionId: '' });
  };
  const selectInvoice = (iid) => {
    const inv = invoices.find((i) => (i._id || i.id) === iid);
    setForm((f) => ({ ...f, invoiceId: iid, amount: inv ? Number(inv.totalAmount || 0) : f.amount }));
  };

  const canSave = form.invoiceId && Number(form.amount) > 0 && form.method && Number(form.amount) <= invoiceDue + 0.001;

  const submit = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    try {
      const isBankTransfer = form.method === 'bank_transfer';
      await paymentsApi.create({
        invoiceId: form.invoiceId,
        guestId: form.guestId,
        amount: Number(form.amount),
        paymentMethod: form.method,
        paymentStatus: isBankTransfer ? 'pending' : 'paid',
        transactionId: form.transactionId,
      });
      notify(
        isBankTransfer
          ? `Bank transfer of ${money(Number(form.amount))} recorded — awaiting confirmation.`
          : `Payment recorded and invoice settled`
      );
      setCreating(false);
      setForm({ guestId: '', invoiceId: '', amount: '', method: 'cash', transactionId: '' });
      await refreshAll();
    } catch (e) {
      notify(e.message || 'The payment could not be recorded.', 'error');
    }
    setSaving(false);
  };

  const collectStripe = async () => {
    if (!form.invoiceId || !form.guestId || Number(form.amount) <= 0) return notify('Choose a guest, invoice, and amount first.', 'error');
    if (Number(form.amount) > invoiceDue + 0.001) return notify(`Amount exceeds invoice balance of ${money(invoiceDue)}.`, 'error');
    setCollecting(true);
    try {
      const { url } = await paymentsApi.stripeCheckout({
        guestId: form.guestId,
        invoiceId: form.invoiceId,
        amount: Number(form.amount),
      });
      if (!url) throw new Error('Stripe returned no checkout URL.');
      window.open(url, '_blank', 'noopener,noreferrer');
      setCreating(false);
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setCollecting(false);
    }
  };

  const markPaid = async () => {
    const id = confirmPaid;
    if (!id) return;
    setBusyId(id);
    try {
      await paymentsApi.markPaid(id);
      notify('Payment marked as collected');
      setConfirmPaid(null);
      await refreshAll();
    } catch (e) {
      notify(e.message || 'Could not mark the payment as collected.', 'error');
    }
    setBusyId(null);
  };

  const markFailed = async () => {
    const id = confirmFailed;
    if (!id) return;
    setBusyId(id);
    try {
      await paymentsApi.update(id, { paymentStatus: 'failed' });
      notify('Payment marked as failed');
      setConfirmFailed(null);
      await refreshAll();
    } catch (e) {
      notify(e.message || 'Could not mark the payment as failed.', 'error');
    }
    setBusyId(null);
  };

  const openRefund = (p) => {
    const paid = Number(p.amount || 0);
    const refunded = Number(p.refundedAmount || 0);
    const refundable = paid - refunded;
    setRefundForm({ amount: String(refundable), notes: '' });
    setConfirmRefund(p._id || p.id);
  };

  const doRefund = async () => {
    const id = confirmRefund;
    if (!id) return;
    const amount = Number(refundForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) return notify('Enter a valid refund amount.', 'error');
    setBusyId(id);
    try {
      await paymentsApi.refund(id, { amount, notes: refundForm.notes });
      notify('Payment refunded');
      setConfirmRefund(null);
      setRefundForm({ amount: '', notes: '' });
      await refreshAll();
    } catch (e) {
      notify(e.message || 'Could not refund the payment.', 'error');
    }
    setBusyId(null);
  };

  const doDelete = async () => {
    setBusyId(confirmDelete);
    try {
      await paymentsApi.delete(confirmDelete);
      notify('Payment removed');
      setConfirmDelete(null);
      await refreshAll();
    } catch (e) {
      notify(e.message || 'Could not delete the payment.', 'error');
    }
    setBusyId(null);
  };

  const openEdit = (p) => {
    setEditForm({
      amount: p.amount || '',
      method: p.paymentMethod || 'cash',
      transactionId: p.transactionId || '',
    });
    setEditingId(p._id || p.id);
    // Store original payment method to prevent changing card payments
    setEditingPaymentMethod(p.paymentMethod);
  };

  const saveEdit = async () => {
    if (!editingId) return;
    try {
      await paymentsApi.update(editingId, {
        amount: Number(editForm.amount),
        paymentMethod: editForm.method,
        transactionId: editForm.transactionId,
      });
      setEditingId(null);
      setEditForm({ amount: '', method: 'cash', transactionId: '' });
      refreshAll();
      notify('Payment updated');
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  return (
    <>
      <DashHeader title="Payments" subtitle="Record, collect, refund, and track settlements.">
        <button className="btn btn--sm" onClick={() => setCreating(true)}><Icon name="plus" size={15} /> Record payment</button>
      </DashHeader>

      {loading ? (
        <SkeletonKpiGrid count={3} />
      ) : (
        <div className="kpi-grid">
          <StatCard label="Collected" value={collected} prefix="$" icon="circleCheck" />
          <StatCard label="Pending" value={pending} prefix="$" icon="clock" />
          <StatCard label="Payments" value={payments.length} icon="creditCard" />
        </div>
      )}

      <div className="dash-toolbar">
        <div className="dash-search">
          <Icon name="search" size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search guest, invoice, or method…" />
        </div>
        <div className="seg">
          {TABS.map((t) => (
            <button key={t.key} className={`seg__btn ${tab === t.key ? 'is-active' : ''}`} onClick={() => setTab(t.key)}>
              {t.label}<span className="seg__count">{counts[t.key] || 0}</span>
            </button>
          ))}
        </div>
      </div>

      <section className="panel panel--flush">
        <div className="dash-table-wrap">
          {loading ? (
            <SkeletonTable rows={6} columns={9} />
          ) : (
            <table className="dash-table">
<thead>
                <tr><th>Payment</th><th>Invoice</th><th>Guest</th><th className="num">Amount</th><th className="num">Refundable</th><th>Method</th><th>Status</th><th>Date</th><th></th></tr>
              </thead>
              <tbody>
                {paginatedFiltered.map((p) => {
                const id = p._id || p.id;
                const isBusy = busyId === id;
                const refundable = p.paymentStatus === 'paid' || p.paymentStatus === 'refunded'
                  ? Math.max(0, Number(p.amount || 0) - Number(p.refundedAmount || 0))
                  : 0;
                return (
                  <tr key={id}>
                    <td className="td-strong">#{(id || '').slice(-6).toUpperCase()}</td>
                    <td>{invLabel(p)}</td>
                    <td>{nameOf(p)}</td>
                    <td className="num td-strong">{money(p.amount || 0)}</td>
                    <td className="num">{refundable > 0 ? money(refundable) : '—'}</td>
                    <td>{paymentMethodById[p.paymentMethod]?.label || p.paymentMethod || '—'}</td>
                    <td><StatusBadge status={p.paymentStatus} /></td>
                    <td className="td-mut">{fmt(p.paymentDate || p.createdAt)}</td>
                    <td>
                      <div className="row-actions">
                        {p.paymentStatus === 'pending' && (
                          <>
                            <button className="icon-btn" title="Mark as collected" aria-label="Mark as collected" disabled={isBusy} onClick={() => setConfirmPaid(id)}><Icon name={isBusy ? 'loader' : 'check'} size={15} /></button>
                            <button className="icon-btn icon-btn--danger" title="Mark as failed" aria-label="Mark as failed" disabled={isBusy} onClick={() => setConfirmFailed(id)}><Icon name="ban" size={15} /></button>
                          </>
                        )}
                        {p.paymentStatus === 'paid' && (
                          <button className="icon-btn" title="Refund payment" aria-label="Refund payment" disabled={isBusy} onClick={() => openRefund(p)}><Icon name="refresh" size={15} /></button>
                        )}
                        <button className="icon-btn" title="Edit payment" aria-label="Edit payment" onClick={() => openEdit(p)}><Icon name="edit" size={15} /></button>
                        <button className="icon-btn icon-btn--danger" title="Delete payment" aria-label="Delete payment" disabled={isBusy} onClick={() => setConfirmDelete(id)}><Icon name="trash" size={15} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            {filtered.length === 0 && (
              <tr><td colSpan={9} className="dash-empty"><Icon name="creditCard" size={30} /><p>No payments match your view.</p></td></tr>
            )}
            </tbody>
          </table>
          )}
        </div>
        {totalPages > 1 && (
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
            pageSize={PAGE_SIZE}
            aria-label="Payments pagination"
          />
        )}
      </section>

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Record payment"
        subtitle="Settle an invoice. The invoice is marked paid automatically."
        footer={<>
          <button className="btn btn--outline" onClick={() => setCreating(false)} disabled={saving}>Cancel</button>
          <button className="btn" onClick={submit} disabled={!canSave || saving}><Icon name={saving ? 'loader' : 'check'} size={15} /> {saving ? 'Saving…' : `Save payment · ${money(Number(form.amount || 0))}`}</button>
        </>}
      >
        <label className="field">
          <span className="field-label">Guest *</span>
          <select className="select" value={form.guestId} onChange={(e) => selectGuest(e.target.value)}>
            <option value="" disabled>Select guest…</option>
            {guests.map((g) => <option key={g._id || g.id} value={g._id || g.id}>{g.guestName || g.name}</option>)}
          </select>
        </label>
        <label className="field" style={{ marginTop: '1rem' }}>
          <span className="field-label">Invoice *</span>
          <select className="select" value={form.invoiceId} onChange={(e) => selectInvoice(e.target.value)} disabled={!form.guestId}>
            <option value="" disabled>{form.guestId ? 'Select invoice…' : 'Choose a guest first'}</option>
            {guestInvoices.map((i) => (
              <option key={i._id || i.id} value={i._id || i.id}>#{String(i._id || i.id).slice(-6).toUpperCase()} · {money(i.totalAmount || 0)} · {i.paymentStatus}</option>
            ))}
          </select>
        </label>
        <div className="form-grid form-grid--2" style={{ marginTop: '1rem' }}>
          <label className="field"><span className="field-label">Amount *</span>
            <input className="input" type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} max={invoiceDue} />
            {invoiceDue > 0 && <small style={{ color: 'var(--ink-soft, #6b7280)' }}>Maximum: {money(invoiceDue)} (invoice balance)</small>}
            {form.invoiceId && Number(form.amount) > invoiceDue + 0.001 && (
              <span className="field-error">Amount exceeds invoice balance of {money(invoiceDue)}</span>
            )}
          </label>
          <label className="field"><span className="field-label">Method</span>
            <select className="select" value={form.method} onChange={(e) => setForm((f) => ({ ...f, method: e.target.value }))}>
              {paymentMethods.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select></label>
        </div>
        {form.method === 'card' && (
          <div style={{ marginTop: '1rem' }}>
            <button className="btn btn--block" onClick={collectStripe} disabled={collecting}>
              <Icon name="creditCard" size={15} /> {collecting ? 'Opening Stripe…' : 'Collect via Stripe'}
            </button>
            <p style={{ margin: '0.5rem 0 0', color: 'var(--ink-soft, #6b7280)', fontSize: '0.85rem' }}>
              Opens a secure Stripe payment page in a new tab. The payment is recorded automatically when the guest completes it.
            </p>
          </div>
        )}
        <label className="field" style={{ marginTop: '1rem' }}><span className="field-label">Transaction ID</span>
          <input className="input" value={form.transactionId} onChange={(e) => setForm((f) => ({ ...f, transactionId: e.target.value }))} placeholder="Optional reference" /></label>
      </Modal>

      <Modal
        open={!!confirmPaid}
        onClose={() => setConfirmPaid(null)}
        title="Mark payment as collected?"
        subtitle="Confirms the guest has settled this payment."
        footer={<>
          <button className="btn btn--outline" onClick={() => setConfirmPaid(null)} disabled={busyId === confirmPaid}>Cancel</button>
          <button className="btn" onClick={markPaid} disabled={busyId === confirmPaid}><Icon name={busyId === confirmPaid ? 'loader' : 'check'} size={15} /> Mark collected</button>
        </>}
      >
        <p style={{ margin: 0, color: 'var(--ink-soft, #6b7280)', fontSize: '0.95rem' }}>This marks the payment as collected. You can refund it later if needed.</p>
      </Modal>

      <Modal
        open={!!confirmFailed}
        onClose={() => setConfirmFailed(null)}
        title="Mark payment as failed?"
        subtitle="The payment could not be collected (e.g., bounced check, expired transfer)."
        footer={<>
          <button className="btn btn--outline" onClick={() => setConfirmFailed(null)} disabled={busyId === confirmFailed}>Keep payment</button>
          <button className="btn btn--danger" onClick={markFailed} disabled={busyId === confirmFailed}><Icon name={busyId === confirmFailed ? 'loader' : 'x'} size={15} /> Mark failed</button>
        </>}
      >
        <p style={{ margin: 0, color: 'var(--ink-soft, #6b7280)', fontSize: '0.95rem' }}>This marks the payment as failed. The invoice will remain open and can be paid again.</p>
      </Modal>

      <Modal
        open={!!confirmRefund}
        onClose={() => { setConfirmRefund(null); setRefundForm({ amount: '', notes: '' }); }}
        title="Refund payment?"
        subtitle="Refunds the amount back to the guest."
        footer={<>
          <button className="btn btn--outline" onClick={() => { setConfirmRefund(null); setRefundForm({ amount: '', notes: '' }); }} disabled={busyId === confirmRefund}>Cancel</button>
          <button className="btn btn--danger" onClick={doRefund} disabled={busyId === confirmRefund}><Icon name={busyId === confirmRefund ? 'loader' : 'refresh'} size={15} /> Refund payment</button>
        </>}
      >
        <label className="field"><span className="field-label">Amount to refund *</span>
          <input className="input" type="number" min="0.01" step="0.01" value={refundForm.amount} onChange={(e) => setRefundForm((f) => ({ ...f, amount: e.target.value }))} placeholder="0.00" /></label>
        <label className="field" style={{ marginTop: '1rem' }}><span className="field-label">Notes (optional)</span>
          <textarea className="textarea" rows={3} value={refundForm.notes} onChange={(e) => setRefundForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Reason for refund..." /></label>
      </Modal>

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete payment?"
        subtitle="This removes the payment record and reopens the invoice."
        footer={<>
          <button className="btn btn--outline" onClick={() => setConfirmDelete(null)} disabled={busyId === confirmDelete}>Keep payment</button>
          <button className="btn btn--danger" onClick={doDelete} disabled={busyId === confirmDelete}><Icon name={busyId === confirmDelete ? 'loader' : 'trash'} size={15} /> Delete payment</button>
        </>}
      >
        <p style={{ margin: 0, color: 'var(--ink-soft, #6b7280)', fontSize: '0.95rem' }}>Are you sure you want to delete this payment? The linked invoice will be marked as pending again unless another payment covers it.</p>
      </Modal>

      <Modal
        open={!!editingId}
        onClose={() => { setEditingId(null); setEditingPaymentMethod(null); setEditForm({ amount: '', method: 'cash', transactionId: '' }); }}
        title="Edit payment"
        subtitle="Update amount, method, or transaction reference."
        footer={<>
          <button className="btn btn--outline" onClick={() => { setEditingId(null); setEditingPaymentMethod(null); setEditForm({ amount: '', method: 'cash', transactionId: '' }); }}>Cancel</button>
          <button className="btn" onClick={saveEdit} disabled={!editForm.amount || Number(editForm.amount) <= 0}>Save changes</button>
        </>}
      >
        <label className="field"><span className="field-label">Amount *</span>
          <input className="input" type="number" min="0" step="0.01" value={editForm.amount} onChange={(e) => setEditForm((f) => ({ ...f, amount: e.target.value }))} placeholder="0.00" /></label>
        <label className="field"><span className="field-label">Method</span>
          <select className="select" value={editForm.method} onChange={(e) => setEditForm((f) => ({ ...f, method: e.target.value }))} disabled={editingPaymentMethod === 'card'}>
            {paymentMethods.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
          {editingPaymentMethod === 'card' && (
            <small style={{ color: 'var(--ink-soft, #6b7280)', display: 'block', marginTop: '0.25rem' }}>
              Card payment method cannot be changed — refund and create a new payment instead.
            </small>
          )}
        </label>
        <label className="field" style={{ marginTop: '1rem' }}><span className="field-label">Transaction ID</span>
          <input className="input" value={editForm.transactionId} onChange={(e) => setEditForm((f) => ({ ...f, transactionId: e.target.value }))} placeholder="Optional reference" /></label>
      </Modal>
    </>
  );
}