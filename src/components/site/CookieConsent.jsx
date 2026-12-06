import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const CONSENT_KEY = 'luxurystay:consent';

export function getConsent() {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function CookieConsent() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!getConsent()) setOpen(true);
  }, []);

  const choose = (level) => {
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify({ level, updatedAt: new Date().toISOString() }));
    } catch { /* storage unavailable — banner simply closes */ }
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div className="cookie-consent" role="region" aria-label="Cookie consent">
      <div className="cookie-consent__body">
        <p className="cookie-consent__text">
          LuxuryStay uses essential cookies to keep the site working and your bookings secure. We do not
          run third-party advertising or tracking without your permission. See our{' '}
          <Link to="/privacy" className="link-underline">Privacy Policy</Link> for details.
        </p>
        <div className="cookie-consent__actions">
          <button type="button" className="btn btn--sm" onClick={() => choose('all')}>Accept all</button>
          <button type="button" className="btn btn--sm btn--outline" onClick={() => choose('necessary')}>Necessary only</button>
        </div>
      </div>
    </div>
  );
}