import { useMemo, useState } from 'react';
import DashHeader from '../../components/dash/DashHeader.jsx';
import Modal from '../../components/common/Modal.jsx';
import Icon from '../../components/common/Icon.jsx';
import Reveal from '../../components/common/Reveal.jsx';
import { useData } from '../../context/DataContext.jsx';
import { contactApi } from '../../lib/api.js';
const initials = (n = '') => n.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
};

export default function ContactPage() {
  const { contacts, notify, refreshAll } = useData();
  const [filter, setFilter] = useState('all');
  const [replyingId, setReplyingId] = useState(null);
  const [replyText, setReplyText] = useState('');

  const counts = useMemo(() => {
    const c = { all: contacts.length, new: 0, resolved: 0 };
    for (const m of contacts) {
      if (m.status === 'new') c.new++;
      if (m.status === 'resolved') c.resolved++;
    }
    return c;
  }, [contacts]);

  const filtered = useMemo(() => contacts.filter((m) => {
    if (filter === 'all') return true;
    return m.status === filter;
  }), [contacts, filter]);

  const openReply = (m) => { setReplyText(m.reply || ''); setReplyingId(m._id || m.id); };
  const activeReply = replyingId ? contacts.find((m) => (m._id || m.id) === replyingId) : null;
  const sendReply = async () => {
    if (!replyText.trim()) return;
    try {
      const replyDate = new Date().toISOString().split('T')[0];
      await contactApi.update(replyingId, { reply: replyText.trim(), repliedAt: replyDate, status: 'resolved' });
      refreshAll();
      setReplyingId(null);
      notify('Reply sent');
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const toggleResolved = (m) => {
    const id = m._id || m.id;
    const next = m.status === 'resolved' ? 'new' : 'resolved';
    contactApi.update(id, { status: next }).then(() => {
      refreshAll();
    }).catch((e) => notify(e.message || 'Status could not be updated.', 'error'));
  };

  const remove = async (id) => {
    try {
      await contactApi.delete(id);
      refreshAll();
      notify('Message deleted.');
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  return (
    <>
      <DashHeader title="Contact" subtitle="Website enquiries and messages from the concierge form." />

      <div className="dash-toolbar">
        <div className="seg">
          {['all', 'new', 'resolved'].map((f) => (
            <button key={f} className={`seg__btn ${filter === f ? 'is-active' : ''}`} onClick={() => setFilter(f)}>
              {f === 'all' ? 'All' : f === 'new' ? 'New' : 'Resolved'}<span className="seg__count">{counts[f] || 0}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="fb-grid">
        {filtered.map((m) => {
          const isResolved = m.status === 'resolved';
          return (
            <article className={`fb-card ${isResolved ? 'is-resolved' : ''}`} key={m._id || m.id}>
              <div className="fb-card__top">
                <span className="cell-avatar">{initials(m.name)}</span>
                <div className="fb-card__id">
                  <div className="fb-card__name">{m.name}</div>
                  <div className="fb-card__meta">{m.email}{m.phone ? ` · ${m.phone}` : ''} · {fmtDate(m.contactDate)}</div>
                </div>
                {m.subject && <span className="fb-card__cat">{m.subject}</span>}
              </div>
              <p className="fb-card__comment">"{m.message}"</p>
              {m.reply && (
                <div className="fb-card__reply">
                  <span className="fb-card__reply-label"><Icon name="reply" size={13} /> Response sent</span>
                  <p>{m.reply}</p>
                </div>
              )}
              <div className="fb-card__actions">
                <button className="btn btn--sm btn--outline" onClick={() => openReply(m)}>
                  <Icon name="reply" size={14} /> {m.reply ? 'Edit reply' : 'Reply'}
                </button>
                <button className={`fb-resolve ${isResolved ? 'is-on' : ''}`} onClick={() => toggleResolved(m)}>
                  <Icon name={isResolved ? 'circleCheck' : 'check'} size={14} /> {isResolved ? 'Resolved' : 'Mark resolved'}
                </button>
                <button className="btn btn--sm btn--outline" onClick={() => remove(m._id || m.id)}>
                  <Icon name="trash" size={14} /> Delete
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {filtered.length === 0 && <div className="dash-empty"><Icon name="mail" size={30} /><p>No contact messages match this filter.</p></div>}

      <Modal
        open={!!activeReply}
        onClose={() => setReplyingId(null)}
        title="Reply to enquiry"
        subtitle={activeReply ? `${activeReply.name} — ${activeReply.email}` : ''}
        footer={<>
          <button className="btn btn--outline" onClick={() => setReplyingId(null)}>Cancel</button>
          <button className="btn" onClick={sendReply} disabled={!replyText.trim()}><Icon name="reply" size={15} /> Send reply</button>
        </>}
      >
        {activeReply && (
          <>
            <div className="fb-reply-quote">
              <p>"{activeReply.message}"</p>
            </div>
            <label className="field">
              <span className="field-label">Your response</span>
              <textarea className="textarea" rows={5} value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Address the enquiry and confirm next steps…" />
            </label>
          </>
        )}
      </Modal>
    </>
  );
}
