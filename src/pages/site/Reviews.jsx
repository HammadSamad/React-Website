import { useCallback, useEffect, useMemo, useState } from 'react';
import PageHero from '../../components/site/PageHero.jsx';
import Reveal from '../../components/common/Reveal.jsx';
import Stars from '../../components/common/Stars.jsx';
import Icon from '../../components/common/Icon.jsx';
import Select from '../../components/common/Select.jsx';
import { feedbackApi } from '../../lib/api.js';
import { testimonials } from '../../data/hotel.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
const CATEGORIES = ['Overall', 'Service', 'Room', 'Dining', 'Spa', 'Amenities'];
const initials = (n = '') => n.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
const fmt = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso.includes('T') ? iso : iso + 'T00:00:00');
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
};
const BLANK = { rating: 5, name: '', category: 'Overall', comment: '' };

export default function Reviews() {
  const { user } = useAuth();
  const { reservations } = useData();
  const [reviews, setReviews] = useState([]);
  const [form, setForm] = useState(BLANK);
  const [hover, setHover] = useState(0);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Check if user is eligible to review: logged in as guest with completed stays
  const guestId = user?.guestId?._id || user?.guestId?.id || user?.guestId;
  const hasCompletedStay = useMemo(() => {
    if (!guestId) return false;
    return reservations.some((r) => {
      const rGuestId = r.guestId?._id || r.guestId?.id || r.guestId;
      return String(rGuestId) === String(guestId) && (r.bookingStatus || r.status) === 'checked-out';
    });
  }, [guestId, reservations]);

  const isEligible = !!user && user.role === 'guest' && hasCompletedStay;

  const loadReviews = useCallback(() => {
    feedbackApi.publicReviews()
      .then((data) => { setReviews(Array.isArray(data) ? data : []); })
      .catch(() => setReviews([]));
  }, []);

  useEffect(() => {
    let active = true;
    feedbackApi.publicReviews()
      .then((data) => { if (active) setReviews(Array.isArray(data) ? data : []); })
      .catch(() => { if (active) setReviews([]); });
    return () => { active = false; };
  }, []);

  const nameOf = (f) => f.name || 'Guest';

  const total = reviews.length;
  const avg = useMemo(() => (total ? reviews.reduce((s, f) => s + f.rating, 0) / total : 0), [reviews, total]);
  const dist = useMemo(() => {
    const d = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const f of reviews) d[f.rating] = (d[f.rating] || 0) + 1;
    return d;
  }, [reviews]);

  const [limit, setLimit] = useState(9);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    if (!form.comment.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      await feedbackApi.submitReview({
        name: form.name.trim(),
        rating: form.rating,
        message: form.comment.trim(),
        category: form.category,
      });
      loadReviews();
      setForm(BLANK);
      setSent(true);
      setTimeout(() => setSent(false), 4000);
    } catch (err) {
      setError(err?.message || 'Your review could not be submitted — please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="reviews-page">
      <PageHero
        eyebrow="Guest Voices"
        title="Reviews"
        lead="The measure of a house is how its guests remember it. Here is what ours say — unedited — alongside an invitation to share your own stay."
        crumbs={[{ label: 'Reviews' }]}
      />

      {/* Summary + editorial testimonials */}
      <section className="section on-light">
        <div className="container container--wide">
          <Reveal className="rv-summary">
            <div className="rv-score">
              <span className="rv-score__num">{avg.toFixed(1)}</span>
              <Stars value={Math.round(avg)} size={20} />
              <span className="rv-score__count">Based on {total} guest {total === 1 ? 'review' : 'reviews'}</span>
            </div>
            <div className="rv-dist">
              {[5, 4, 3, 2, 1].map((r) => {
                const n = dist[r] || 0;
                const pct = total ? Math.round((n / total) * 100) : 0;
                return (
                  <div className="rv-dist__row" key={r}>
                    <span className="rv-dist__label">{r} <Icon name="star" size={12} style={{ color: 'var(--brass)' }} /></span>
                    <div className="rv-bar"><div className="rv-bar__fill" style={{ width: `${pct}%` }} /></div>
                    <span className="rv-dist__n">{n}</span>
                  </div>
                );
              })}
            </div>
          </Reveal>

          <Reveal className="sec-head sec-head--center" style={{ margin: '4.5rem 0 3rem' }}>
            <p className="eyebrow eyebrow--muted"><span className="rule" style={{ width: 40 }} /> In their words <span className="rule" style={{ width: 40 }} /></p>
            <h2 className="sec-head__title">Guests who return</h2>
          </Reveal>
          <div className="tst-grid">
            {testimonials.map((t, i) => (
              <Reveal key={t.name} delay={i * 0.1} className="tst-card">
                <Stars value={t.rating} />
                <p className="tst-card__quote">“{t.quote}”</p>
                <div className="tst-card__by">
                  <span className="tst-card__name">{t.name}</span>
                  <span className="tst-card__role">{t.role}</span>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Live reviews wall + submission form */}
      <section className="section rv-wall">
        <div className="container container--wide on-dark">
          <div className="rv-wall-grid">
            <div className="rv-wall-main">
              <Reveal className="sec-head" style={{ marginBottom: '2.5rem' }}>
                <p className="eyebrow"><span className="rule" style={{ width: 40 }} /> Recent stays</p>
                <h2 className="sec-head__title">What guests are saying</h2>
              </Reveal>
              <div className="rv-list">
                {reviews.slice(0, limit).map((f, i) => (
                  <Reveal as="article" className="rv-card" key={f._id || f.id} delay={(i % 3) * 0.08}>
                    <div className="rv-card__top">
                      <span className="rv-card__avatar">{initials(nameOf(f))}</span>
                      <div className="rv-card__id">
                        <div className="rv-card__name">{nameOf(f)}</div>
                        <div className="rv-card__meta">{f.category || 'Overall'} · {fmt((f.feedbackDate || '').split('T')[0])}</div>
                      </div>
                    </div>
                    <Stars value={f.rating} size={13} />
                    <p className="rv-card__comment">“{f.feedbackMessage}”</p>
                  </Reveal>
                ))}
                {total === 0 && (
                  <p className="rv-empty">Be the first to share your stay with us.</p>
                )}
                {total > limit && (
                  <button className="btn btn--outline" style={{ marginTop: '1.5rem' }} onClick={() => setLimit((n) => n + 9)}>Load more reviews</button>
                )}
              </div>
            </div>

            <aside className="rv-form-card">
              <h3 className="rv-form-card__title">Share your experience</h3>
              {isEligible ? (
                <>
                  <p className="rv-form-card__sub">Recently stayed with us? We would love to hear how it went.</p>
                  <form onSubmit={submit} className="rv-form">
                    <div className="field">
                      <span className="field-label">Your rating</span>
                      <div className="rv-stars-pick" role="radiogroup" aria-label="Your rating">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            type="button"
                            key={n}
                            className="rv-stars-pick__btn"
                            aria-label={`${n} star${n > 1 ? 's' : ''}`}
                            aria-checked={form.rating === n}
                            role="radio"
                            onMouseEnter={() => setHover(n)}
                            onMouseLeave={() => setHover(0)}
                            onClick={() => setForm((f) => ({ ...f, rating: n }))}
                          >
                            <Icon name="star" size={26} style={{ color: (hover || form.rating) >= n ? 'var(--brass)' : 'var(--forest-line-2)' }} />
                          </button>
                        ))}
                      </div>
                    </div>
                    <label className="field">
                      <span className="field-label">Name</span>
                      <input className="input" value={form.name} onChange={set('name')} placeholder="Your name (optional)" />
                    </label>
                    <label className="field">
                      <span className="field-label">Category</span>
                      <Select
                        variant="dark"
                        label="Category"
                        value={form.category}
                        onChange={set('category')}
                        options={CATEGORIES}
                      />
                    </label>
                    <label className="field">
                      <span className="field-label">Your review</span>
                      <textarea className="textarea" rows={4} required value={form.comment} onChange={set('comment')} placeholder="Tell us about your stay…" />
                    </label>
                    {error && <p className="rv-form-card__error">{error}</p>}
                    <button className="btn btn--block" type="submit" disabled={sent || submitting}>
                      {sent ? (<><Icon name="check" size={16} /> Thank you</>) : (submitting ? (<>Submitting…</>) : (<>Submit review <Icon name="arrowRight" size={16} /></>))}
                    </button>
                  </form>
                </>
              ) : (
                <>
                  {!user ? (
                    <p className="rv-form-card__sub">
                      <a href="/login" className="link-underline">Sign in</a> to share your experience after your stay.
                    </p>
                  ) : user.role !== 'guest' ? (
                    <p className="rv-form-card__sub">Guest reviews are reserved for registered guests who have completed a stay.</p>
                  ) : !hasCompletedStay ? (
                    <p className="rv-form-card__sub">
                      You can submit a review after your first completed stay. <a href="/account" className="link-underline">View your bookings</a>.
                    </p>
                  ) : (
                    <p className="rv-form-card__sub">Thank you for staying with us. The review form will appear here.</p>
                  )}
                </>
              )}
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}