import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Icon from '../../components/common/Icon.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import { img } from '../../lib/images.js';
export default function Signup() {
  const { signup } = useAuth();
  const { notify } = useData();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setError(''); };
  const setName = (e) => { setForm((f) => ({ ...f, name: e.target.value.replace(/[^A-Za-z\s]/g, '') })); setError(''); };
  const setPhone = (e) => { setForm((f) => ({ ...f, phone: e.target.value.replace(/[^\d\s().+\-/]/g, '').slice(0, 20) })); setError(''); };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (form.name.length < 4) return setError('Full name must contain at least 4 letters.');
    if (form.password.length < 8) return setError('Please choose a password of at least 8 characters.');
    if (form.password !== form.confirm) return setError('Those passwords do not match.');

    const nameRegex = /^(?=(?:[^A-Za-z]*[A-Za-z]){4})[A-Za-z]+(?:\s+[A-Za-z]+)*$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^(?=(?:\D*\d){11,15}\D*$)[\d\s.+\-\/]*$/;
    if (!nameRegex.test(form.name)) return setError('Full name must contain at least 4 letters — numbers and special characters are not allowed.');
    if (!emailRegex.test(form.email)) return setError('Please enter a valid email address.');
    if (!phoneRegex.test(form.phone)) return setError('Phone number must be 11 to 15 digits.');

    setBusy(true);
    const res = await signup({ name: form.name, email: form.email, phone: form.phone, password: form.password });
    setBusy(false);
    if (res.ok) {
      notify('Your verification code has been sent.');
      navigate(`/verify-email?email=${encodeURIComponent(form.email)}`, { replace: true });
    } else {
      setError(res.error || 'We could not create your account.');
    }
  };

  return (
    <div className="login">
      {/* Visual side */}
      <div className="login__visual grain">
        <div
          className="login__bg"
          style={{ backgroundImage: `url(${img.suiteView(1400, 70)})` }}
        />
        <div className="login__scrim" />
        <motion.div
          className="login__visual-inner"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <Link to="/" className="login__brand">LuxuryStay</Link>
          <div className="login__visual-copy">
            <p className="eyebrow" style={{ color: 'var(--brass-bright)' }}>Guest Membership</p>
            <h1 className="login__headline">Begin your <span className="serif-italic">stay with us.</span></h1>
            <p className="login__sub">Create an account to reserve suites, manage your bookings, and receive the small courtesies the house is known for.</p>
          </div>
          <Link to="/" className="login__back"><Icon name="arrowLeft" size={15} /> Back to website</Link>
        </motion.div>
      </div>

      {/* Form side */}
      <div className="login__form-side on-light">
        <motion.div
          className="login__form-wrap"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        >
          <h2 className="login__title">Create your account</h2>
          <p className="text-muted">Join LuxuryStay — it only takes a moment.</p>

          <form onSubmit={submit} className="login__form">
            <label className="field">
              <span className="field-label">Full name</span>
              <input className="input" type="text" required autoComplete="name" pattern="^(?=(?:[^A-Za-z]*[A-Za-z]){4})[A-Za-z]+(?:\s+[A-Za-z]+)*$" title="Full name must contain at least 4 letters (no numbers or special characters)"
                value={form.name} onChange={setName} placeholder="Jane Doe" />
            </label>
            <label className="field">
              <span className="field-label">Email</span>
              <input className="input" type="email" name="email" required autoComplete="email" pattern="^[^\s@]+@[^\s@]+\.[^\s@]+$" title="Please enter a valid email address"
                value={form.email} onChange={set('email')} placeholder="you@email.com" />
            </label>
            <label className="field"><span className="field-label">Phone</span><input className="input" name="tel" required autoComplete="tel" inputMode="tel" maxLength="20" pattern="^(?=(?:\D*\d){11,15}\D*$)[\d\s.+\-\/]*$" title="Phone number must contain 11 to 15 digits" value={form.phone} onChange={setPhone} placeholder="e.g. +65 9128 4567" /></label>
            <label className="field">
              <span className="field-label">Password</span>
              <div className="login__password">
                <input className="input" type={show ? 'text' : 'password'} name="new-password" required autoComplete="new-password" pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$" title="Password must be at least 8 characters, with one uppercase, one lowercase, one number and one special character"
                  value={form.password} onChange={set('password')} placeholder="At least 8 characters" />
                <button type="button" className="login__peek" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
                  <Icon name="eye" size={16} />
                </button>
              </div>
            </label>
            <label className="field">
              <span className="field-label">Confirm password</span>
              <div className="login__password">
                <input className="input" type={showConfirm ? 'text' : 'password'} required autoComplete="new-password" pattern={form.password ? `^${form.password.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$` : undefined} title="Passwords must match"
                  value={form.confirm} onChange={set('confirm')} placeholder="Re-enter your password" />
                <button type="button" className="login__peek" onClick={() => setShowConfirm((s) => !s)} aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}>
                  <Icon name="eye" size={16} />
                </button>
              </div>
            </label>

            {error && (
              <motion.p className="login__error" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
                <Icon name="info" size={15} /> {error}
              </motion.p>
            )}

            <button className="btn btn--block" type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Create account'} <Icon name={busy ? 'loader' : 'arrowRight'} size={16} /></button>
          </form>

          <p className="login__alt">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
