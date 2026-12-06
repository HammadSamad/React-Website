import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import Icon from '../../components/common/Icon.jsx';
import { authApi } from '../../lib/api.js';
export default function VerifyEmail() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState(params.get('email') || '');
  const [otp, setOtp] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [verified, setVerified] = useState(false);

  const verify = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const result = await authApi.verifyEmail(email, otp);
      setMessage(result.message);
      setVerified(true);
      setError('');
      // Auto-redirect to login with email pre-filled after short delay
      setTimeout(() => {
        navigate(`/login?email=${encodeURIComponent(email)}&verified=1`, { replace: true });
      }, 1500);
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };
  const resend = async () => {
    if (resendBusy || !email) return;
    setResendBusy(true);
    try { const result = await authApi.resendVerification(email); setMessage(result.message); setError(''); }
    catch (e) { setError(e.message); }
    setResendBusy(false);
  };
  return (
    <div className="login">
      <div className="login__form-side on-light" style={{ gridColumn: '1 / -1' }}>
        <div className="login__form-wrap">
          <Link to="/" className="login__brand" style={{ color: 'var(--ink-text)' }}>LuxuryStay</Link>
          <h1 className="login__title" style={{ marginTop: '2rem' }}>Verify your email</h1>
          <p className="text-muted">Enter the six-digit code sent to your inbox before signing in.</p>
          <form className="login__form" onSubmit={verify}>
            <label className="field"><span className="field-label">Email</span><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
            <label className="field"><span className="field-label">Verification code</span><input className="input" inputMode="numeric" maxLength="6" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="6-digit code" required /></label>
            {error && <p className="login__error"><Icon name="info" size={15} /> {error}</p>}
            {message && <p className="profile-form__saved"><Icon name="circleCheck" size={16} /> {message}</p>}
            <button className="btn btn--block" disabled={!/^\d{6}$/.test(otp) || busy}>{busy ? 'Verifying…' : 'Verify email'} <Icon name="check" size={16} /></button>
          </form>
          {verified ? (
            <p className="text-muted" style={{ marginTop: '0.75rem', textAlign: 'center' }}>Redirecting to sign in…</p>
          ) : (
            <button className="login__forgot" onClick={resend} disabled={resendBusy || !email}>{resendBusy ? 'Sending…' : 'Send a new code'}</button>
          )}
          <p className="login__alt"><Link to="/login">Back to sign in</Link></p>
        </div>
      </div>
    </div>
  );
}