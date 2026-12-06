import { useMemo, useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import SmartImage from '../../components/common/SmartImage.jsx';
import Icon from '../../components/common/Icon.jsx';
import Modal from '../../components/common/Modal.jsx';
import Select from '../../components/common/Select.jsx';
import { useData } from '../../context/DataContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { authApi, reservationsApi, myBillingApi, roomsApi } from '../../lib/api.js';
import { nights, money, todayISO, paymentMethodById } from '../../data/hotel.js';
import { validateField, validateForm, bookingStep1Fields, bookingStep2Fields } from '../../lib/validation.js';
const STEPS = ['Your stay', 'Your details', 'Payment', 'Review', 'Confirmed'];

// Use centralized paymentMethods, add Stripe-specific option for booking UI
const PAY_METHODS = [
  { ...paymentMethodById.card, id: 'stripe', label: 'Pay with Stripe', hint: 'Instant, secure online card payment — Visa, Mastercard, Amex' },
  paymentMethodById.bank_transfer,
  paymentMethodById.cash,
];
const payLabel = (id) => (PAY_METHODS.find((m) => m.id === id) || {}).label || id;

const isHardUnavailable = (r) => r && (r.roomStatus === 'maintenance' || r.roomStatus === 'cleaning');

function ImgOrFallback({ url, alt, fallback, style }) {
  const [broken, setBroken] = useState(false);
  return url && !broken
    ? <img src={url} alt={alt} style={style} onError={() => setBroken(true)} />
    : fallback;
}

function addDays(iso, n) {
  if (!iso || iso.length < 10) return iso || '';
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  d.setDate(d.getDate() + n);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
const prettyDate = (iso) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

const roomId = (r) => (r && (r._id || r.id)) || '';

const slide = {
  enter: (dir) => ({ opacity: 0, x: dir > 0 ? 40 : -40 }),
  center: { opacity: 1, x: 0 },
  exit: (dir) => ({ opacity: 0, x: dir > 0 ? -40 : 40 }),
};

export default function Booking() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { addGuest, updateGuest, guests, rooms, settings, notify, refreshAll } = useData();
  const { user, isAuthed, signup, login } = useAuth();

  // Live "today" so the arrival minimum always tracks the current date.
  const [today, setToday] = useState(() => todayISO());
  useEffect(() => {
    const id = setInterval(() => setToday(todayISO()), 60000);
    return () => clearInterval(id);
  }, []);

  const roomOptions = useMemo(
    () => [...rooms].sort((a, b) => (a.floor - b.floor) || (a.roomNumber - b.roomNumber)),
    [rooms]
  );

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  // Set when the room tier the guest selected (or deep-linked to) is not
  // bookable for the chosen dates. Rendered as an inline, announced notice above
  // the room grid so the Continue button is never muted without an explanation.
  const [tierNotice, setTierNotice] = useState('');
  const [stay, setStay] = useState(() => {
    const pIn = params.get('checkIn');
    const pOut = params.get('checkOut');
    const cIn = pIn && pIn >= today ? pIn : today;
    const cOut = pOut && pOut >= addDays(cIn, 1) ? pOut : addDays(cIn, 1);
    const pType = params.get('type') || '';
    const initial = roomOptions.find((r) => roomId(r) === pType) || roomOptions.find((r) => r.roomStatus === 'available') || roomOptions[0] || {};
    return {
      typeId: roomId(initial),
      checkIn: cIn,
      checkOut: cOut,
      guests: Math.min(Math.max(1, Number(params.get('guests')) || 2), initial.maxGuests || 6),
    };
  });
  const [guest, setGuest] = useState(() => ({
    name: isAuthed && user.role === 'guest' ? user.name || '' : '',
    email: isAuthed && user.role === 'guest' ? user.email || '' : '',
    phone: '',
    country: '',
    requests: '',
    password: '',
    confirmPassword: '',
  }));

  // Current room type (computed early for validation)
  const type = roomOptions.find((r) => roomId(r) === stay.typeId) || roomOptions[0] || {};

  // Room availability state (needed early for validation)
  const [dateUnavailable, setDateUnavailable] = useState(() => new Set());
  const availReq = useRef(0);

  // Validation helpers (computed early for useCallback dependencies)
  const checkInInvalid = !stay.checkIn || stay.checkIn < today;
  const checkOutInvalid = !stay.checkIn || !stay.checkOut || stay.checkOut <= stay.checkIn;
  const bookableRoom = (r) => !isHardUnavailable(r) && !dateUnavailable.has(roomId(r));
  const stayValid = !checkInInvalid && !checkOutInvalid && stay.guests <= (type.maxGuests || 2) && bookableRoom(type);
  const guestValid = guest.name.trim() && /\S+@\S+\.\S+/.test(guest.email) && (!isAuthed ? (guest.password && guest.password === guest.confirmPassword && guest.password.length >= 8) : true);

  const [confirmed, setConfirmed] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('stripe');
  const [transfer, setTransfer] = useState({ holder: '', bank: '', ref: '' });

  // Validation state
  const [stayErrors, setStayErrors] = useState({});
  const [guestErrors, setGuestErrors] = useState({});
  const [touchedStay, setTouchedStay] = useState({});
  const [touchedGuest, setTouchedGuest] = useState({});

  const validateStayField = (name, value) => {
    const error = validateField(name, value, { ...stay, today, maxGuests: type.maxGuests });
    setStayErrors(prev => ({ ...prev, [name]: error }));
    return error;
  };

  const validateGuestField = (name, value) => {
    const error = validateField(name, value, guest);
    setGuestErrors(prev => ({ ...prev, [name]: error }));
    return error;
  };

  const handleStayBlur = (name) => (e) => {
    setTouchedStay(prev => ({ ...prev, [name]: true }));
    validateStayField(name, e.target.value);
  };

  const handleGuestBlur = (name) => (e) => {
    setTouchedGuest(prev => ({ ...prev, [name]: true }));
    validateGuestField(name, e.target.value);
  };

  const handleStayChange = (name) => (e) => {
    const value = e.target.value;
    setStay(prev => ({ ...prev, [name]: value }));
    if (touchedStay[name]) {
      validateStayField(name, value);
    }
  };

  const handleGuestChange = (name) => (e) => {
    const value = e.target.value;
    setGuest(prev => ({ ...prev, [name]: value }));
    if (touchedGuest[name]) {
      validateGuestField(name, value);
    }
  };

  const checkStepValid = (stepNum) => {
    if (stepNum === 0) {
      const stayWithContext = { ...stay, today, maxGuests: type.maxGuests };
      const { isValid, errors } = validateForm(stayWithContext, bookingStep1Fields);
      setStayErrors(errors);
      setTouchedStay({ checkIn: true, checkOut: true, guests: true });
      return isValid && stayValid;
    }
    if (stepNum === 1) {
      const fields = isAuthed ? bookingStep2Fields.filter(f => !['password', 'confirmPassword'].includes(f)) : bookingStep2Fields;
      const { isValid, errors } = validateForm(guest, fields);
      setGuestErrors(errors);
      const touched = fields.reduce((acc, f) => ({ ...acc, [f]: true }), {});
      setTouchedGuest(touched);
      return isValid && guestValid;
    }
    if (stepNum === 2) {
      return paymentValid;
    }
    return true;
  };

  useEffect(() => {
    const { checkIn, checkOut } = stay;
    const id = ++availReq.current;
    if (!(checkIn && checkOut && checkOut > checkIn)) { setDateUnavailable(new Set()); return; }
    roomsApi.available(checkIn, checkOut)
      .then((list) => {
        if (availReq.current !== id) return;
        setDateUnavailable(new Set(
          list
            .filter((r) => r && r.available === false && !isHardUnavailable(r))
            .map((r) => roomId(r))
            .filter(Boolean)
        ));
      })
      .catch(() => { if (availReq.current === id) setDateUnavailable(new Set()); });
  }, [stay.checkIn, stay.checkOut]);

  // Inline email verification for first-time (anonymous) bookings: the account
  // is created, then the guest enters the emailed code so a session can be
  // established before the reservation is created.
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [verifyMessage, setVerifyMessage] = useState('');
  const [confirming, setConfirming] = useState(false);
  const pendingVerify = useRef(null);
  const idempotencyKeyRef = useRef(null);

  const openVerify = (email, password) => new Promise((resolve) => {
    pendingVerify.current = { email, password, resolve };
    setVerifyCode('');
    setVerifyError('');
    setVerifyMessage('');
    setVerifyOpen(true);
  });

  const submitVerifyCode = async () => {
    const pending = pendingVerify.current;
    if (!pending) return;
    try {
      await authApi.verifyEmail(pending.email, verifyCode);
      const loginResult = await login(pending.email, pending.password);
      if (!loginResult.ok) {
        setVerifyError(loginResult.error || 'Sign-in failed after verification.');
        return;
      }
      setVerifyOpen(false);
      pending.resolve(true);
    } catch (e) {
      setVerifyError(e.message);
    }
  };

  const resendVerifyCode = async () => {
    const pending = pendingVerify.current;
    if (!pending) return;
    try {
      const result = await authApi.resendVerification(pending.email);
      setVerifyMessage(result.message);
      setVerifyError('');
    } catch (e) {
      setVerifyError(e.message);
    }
  };

  const cancelVerify = () => {
    if (pendingVerify.current) { pendingVerify.current.resolve(false); pendingVerify.current = null; }
    if (guest.email) navigate(`/verify-email?email=${guest.email}`);
    setVerifyOpen(false);
  };

  useEffect(() => {
    if (!roomOptions.length) return;
    const current = roomOptions.find((r) => roomId(r) === stay.typeId);
    const currentBookable = current && !isHardUnavailable(current) && !dateUnavailable.has(roomId(current));
    if (current && !currentBookable) {
      // Do NOT silently swap a deep-linked/selected tier for a cheaper tier.
      // Keep the choice visible and explain why Continue is disabled so the
      // guest can pick a room that actually works for their dates.
      setTierNotice(`"${current.roomType || (current.roomType || current.roomName)}" is not available for your selected dates. Please choose another room type.`);
      setStay((s) => (s.guests <= (current.maxGuests || 2) ? s : { ...s, guests: current.maxGuests || 2 }));
      return;
    }
    setTierNotice('');
    const chosen = current || (roomOptions.find((r) => !isHardUnavailable(r) && !dateUnavailable.has(roomId(r))) || roomOptions[0]);
    setStay((s) => {
      const nextGuests = Math.min(s.guests, chosen.maxGuests || 2);
      if (s.typeId === roomId(chosen) && s.guests === nextGuests) return s;
      return { ...s, typeId: roomId(chosen), guests: nextGuests };
    });
  }, [roomOptions, dateUnavailable, stay.typeId]);
  const roomPrice = type.roomPrice || 0;

  const step0Valid = stayValid && stay.checkIn && stay.checkOut && stay.checkOut > stay.checkIn;

  const nightCount = Math.max(1, nights(stay.checkIn, stay.checkOut));
  const roomTotal = roomPrice * nightCount;
  const tax = Math.round(roomTotal * (settings.taxPercentage / 100));
  const total = roomTotal + tax;

  const go = (next) => { setDir(next > step ? 1 : -1); setStep(next); if (next === 0) idempotencyKeyRef.current = null; window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const transferValid = paymentMethod !== 'bank_transfer' || (
    transfer.bank.trim() &&
    transfer.ref.trim()
  );
  const paymentValid = transferValid;

  const confirm = async () => {
    if (confirming) return;
    const chosen = roomOptions.find((r) => roomId(r) === stay.typeId);
    if (!chosen) {
      notify('That room is no longer available. Please choose another room.', 'error');
      return;
    }
    if (dateUnavailable.has(roomId(chosen))) {
      notify('This room is not available for the selected dates.', 'error');
      return;
    }
    if (isHardUnavailable(chosen)) {
      notify('That room is no longer available. Please choose another room.', 'error');
      return;
    }

    setConfirming(true);
    let stripeUrl = null;
    try {
      if (!isAuthed) {
        const password = guest.password;
        const res = await signup({ name: guest.name, email: guest.email, password, phone: guest.phone });
        if (!res.ok) {
          if (res.code === 409) {
            navigate(`/verify-email?email=${guest.email}`);
            setVerifyOpen(true);
            return;
          }
          notify('Could not create an account for booking. Are you already registered? Please log in.', 'error');
          return;
        }
        // Verify the emailed code, then sign in so the backend can resolve the
        // guest from the session when the reservation is created below.
        const verified = await openVerify(guest.email, password);
        if (!verified) return;
      }

      // Generate idempotency key for this booking attempt (persists across retries)
      if (!idempotencyKeyRef.current) {
        const array = new Uint8Array(16);
        crypto.getRandomValues(array);
        idempotencyKeyRef.current = Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
      }

      const res = await reservationsApi.create({
        roomId: roomId(chosen),
        checkInDate: stay.checkIn,
        checkOutDate: stay.checkOut,
        numberOfGuests: Number(stay.guests),
        specialRequest: guest.requests,
      }, idempotencyKeyRef.current);

      // An invoice is generated server-side with the booking; use its exact
      // total for payment so amounts always line up.
      const invoice = res.invoice;
      const invoiceReady = invoice?._id && typeof invoice._id === 'string';

      // A reservation already exists on the server once we are here. A payment
      // failure below must NOT return to the form (the Confirm button would be
      // re-enabled and a retry would duplicate the booking). Keep the
      // confirmation screen and let the guest pay from there instead.
      if (invoiceReady && paymentMethod === 'stripe') {
        try {
          const { url } = await myBillingApi.stripeCheckout({ invoiceId: invoice._id, amount: Number(invoice.totalAmount || total) });
          if (!url) throw new Error('Stripe returned no checkout URL');
          // Open the hosted checkout in a new tab. window.open returns null when
          // a popup blocker kicks in — if blocked, don't store the URL (it may
          // expire or be single-use). Instead, direct the user to Billing to
          // start a fresh checkout session.
          const win = window.open(url, '_blank');
          if (!win) {
            notify('Your reservation is confirmed — the payment popup was blocked. Please complete payment from the Billing page.', 'warn');
            stripeUrl = null;
          } else {
            stripeUrl = url;
          }
        } catch (e) {
          notify('Your reservation is confirmed, but Stripe checkout could not be opened. Use the "Pay now" link on the next screen or pay later from Billing.', 'warn');
        }
      }

      if (invoiceReady && (paymentMethod === 'bank_transfer' || paymentMethod === 'cash')) {
        try {
          await myBillingApi.pay({
            invoiceId: invoice._id,
            amount: Number(invoice.totalAmount || total),
            paymentMethod,
            transactionId: paymentMethod === 'bank_transfer' && transfer.ref.trim() ? transfer.ref.trim() : undefined,
            paymentNotes: paymentMethod === 'bank_transfer' ? `${transfer.bank || 'Bank transfer'} · ${transfer.holder || ''}`.trim() : undefined,
          });
        } catch (e) {
          notify('Your reservation is confirmed, but the payment could not be recorded yet — you can settle it later from Billing.', 'warn');
        }
      }

      // Refresh reservations/invoices immediately so the new booking (and any
      // payment) shows up on the account page without a manual reload.
      await refreshAll();

      // Reset guest form data after successful booking (keep name/email for authed users)
      setGuest((prev) => ({
        ...prev,
        phone: '',
        country: '',
        requests: '',
        ...(isAuthed && user.role === 'guest' ? { name: user.name || '', email: user.email || '' } : { name: '', email: '' }),
      }));

      setConfirmed({
        code: res.reservation?.confirmationCode || res.confirmationCode || 'Confirmed',
        method: invoiceReady ? paymentMethod : null,
        invoiceId: invoice?._id || null,
        stripeUrl,
      });
      // Reset idempotency key for next booking
      idempotencyKeyRef.current = null;
      go(4);
    } catch (e) {
      notify(e.message || 'Failed to book reservation', 'error');
    } finally {
      // Every exit path (signup failure, verify failure, errors) must release
      // the confirming lock so the button is never stuck disabled.
      setConfirming(false);
    }
  };

  return (
    <div className="booking-page on-light">
      <div className="booking-head">
        <div className="container">
          <Link to="/" className="booking-logo">LuxuryStay</Link>
          <nav aria-label="Booking progress" className="stepper-nav">
            <ol className="stepper" role="list">
              {STEPS.map((s, i) => (
                <li key={s} className={`stepper__item ${i === step ? 'is-active' : ''} ${i < step ? 'is-done' : ''}`}>
                  <span className="stepper__dot" aria-hidden="true">{i < step ? <Icon name="check" size={13} /> : i + 1}</span>
                  <span className="stepper__label">{s}</span>
                  {i === step && <span className="sr-only">Current step</span>}
                  {i < step && <span className="sr-only">Completed</span>}
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </div>

      <div className="container booking-body">
        <div className="booking-main">
          <AnimatePresence mode="sync" custom={dir}>
            {/* STEP 1 — stay */}
            {step === 0 && (
              <motion.div key="s0" custom={dir} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
                <h1 className="booking-h1">Choose your room</h1>
                <p className="text-muted booking-sub">Select a room, then tell us when you'll arrive.</p>
                {tierNotice && (
                  <p className="booking-tier__notice" role="status" style={{ marginTop: '0.75rem', padding: '0.75rem 1rem', background: '#fff3cd', border: '1px solid #ffc107', borderRadius: 4, color: '#856404' }}>
                    <strong>Notice: </strong> {tierNotice}
                  </p>
                )}

                <div className="booking-types">
                  {roomOptions.map((t) => {
                    const isDateTaken = dateUnavailable.has(roomId(t));
                    const avail = !isHardUnavailable(t) && !isDateTaken;
                    const selected = stay.typeId === roomId(t);
                    return (
                      <button
                        key={roomId(t)}
                        className={`booking-type ${selected ? 'is-selected' : ''} ${!avail ? 'is-unavailable' : ''}`}
                        disabled={!avail}
                        onClick={() => setStay((s) => ({ ...s, typeId: roomId(t), guests: Math.min(s.guests, t.maxGuests) }))}
                        aria-pressed={selected}
                        aria-disabled={!avail}
                        aria-label={`Room ${t.roomNumber}, ${t.roomType}, floor ${t.floor}, ${t.roomPrice} per night, ${avail ? 'available' : 'unavailable'}, ${selected ? 'selected' : ''}`}
                      >
                        <span className="booking-type__media">
                          <div className="smart-img" data-loaded="true">
                            <ImgOrFallback
                              url={t.images?.[0]?.url}
                              alt={`Photo of Room ${t.roomNumber}`}
                              fallback={<span className="booking-type__media--fallback"><Icon name="bed" size={24} /></span>}
                            />
                          </div>
                        </span>
                        <span className="booking-type__info">
                          <span className="booking-type__tier">Room {t.roomNumber} · Floor {t.floor}</span>
                          <span className="booking-type__name">{t.roomType}</span>
                          <span className="booking-type__meta">
                            {avail ? `Up to ${t.maxGuests} guests` : <em className="booking-type__tag">{isDateTaken ? 'This room is not available for the selected dates.' : 'Not available'}</em>}
                          </span>
                        </span>
                        <span className="booking-type__price">${t.roomPrice}<small>/night</small></span>
                        {selected && <span className="booking-type__check" aria-hidden="true"><Icon name="check" size={14} /></span>}
                      </button>
                    );
                  })}
                </div>

                <div className="booking-when">
                  <label className="field">
                    <span className="field-label">Arrival</span>
                    <input className={`input ${(touchedStay.checkIn && stayErrors.checkIn) || (checkInInvalid && stay.checkIn) ? 'is-invalid' : ''}`} type="date" min={today} value={stay.checkIn}
                      onChange={handleStayChange('checkIn')}
                      onBlur={handleStayBlur('checkIn')}
                      aria-invalid={(touchedStay.checkIn && stayErrors.checkIn) || (checkInInvalid && stay.checkIn) ? 'true' : 'false'}
                      aria-describedby={(touchedStay.checkIn && stayErrors.checkIn) ? 'checkin-error' : (checkInInvalid && stay.checkIn ? 'checkin-error' : undefined)} />
                    {(touchedStay.checkIn && stayErrors.checkIn) && <span id="checkin-error" className="field-error" role="alert">{stayErrors.checkIn}</span>}
                    {checkInInvalid && stay.checkIn && !stayErrors.checkIn && <span id="checkin-error" className="field-error" role="alert">Arrival must be today or a later date.</span>}
                  </label>
                  <label className="field">
                    <span className="field-label">Departure</span>
                    <input className={`input ${(touchedStay.checkOut && stayErrors.checkOut) || (checkOutInvalid && stay.checkOut) ? 'is-invalid' : ''}`} type="date" min={addDays(stay.checkIn, 1)} value={stay.checkOut}
                      onChange={handleStayChange('checkOut')}
                      onBlur={handleStayBlur('checkOut')}
                      aria-invalid={(touchedStay.checkOut && stayErrors.checkOut) || (checkOutInvalid && stay.checkOut) ? 'true' : 'false'}
                      aria-describedby={(touchedStay.checkOut && stayErrors.checkOut) ? 'checkout-error' : (checkOutInvalid && stay.checkOut ? 'checkout-error' : undefined)} />
                    {(touchedStay.checkOut && stayErrors.checkOut) && <span id="checkout-error" className="field-error" role="alert">{stayErrors.checkOut}</span>}
                    {checkOutInvalid && stay.checkOut && !stayErrors.checkOut && <span id="checkout-error" className="field-error" role="alert">Departure must be at least one day after arrival.</span>}
                  </label>
                  <label className="field">
                    <span className="field-label" id="guests-label">Guests</span>
                    <Select
                      label="Guests"
                      value={stay.guests}
                      onChange={(v) => setStay((s) => ({ ...s, guests: v }))}
                      onBlur={() => { setTouchedStay(prev => ({ ...prev, guests: true })); validateStayField('guests', stay.guests); }}
                      options={Array.from({ length: type.maxGuests }, (_, i) => i + 1).map((n) => ({ value: n, label: `${n} ${n === 1 ? 'guest' : 'guests'}` }))}
                      aria-labelledby="guests-label"
                      aria-invalid={touchedStay.guests && stayErrors.guests ? 'true' : 'false'}
                    />
                    {touchedStay.guests && stayErrors.guests && <span id="guests-error" className="field-error" role="alert">{stayErrors.guests}</span>}
                  </label>
                </div>
              </motion.div>
            )}

            {/* STEP 2 — details */}
            {step === 1 && (
              <motion.div key="s1" custom={dir} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
                <h1 className="booking-h1">Your details</h1>
                <p className="text-muted booking-sub">We'll use these to prepare your arrival.</p>
                <form id="form-step-1" className="booking-form" onSubmit={(e) => { e.preventDefault(); if (checkStepValid(1)) go(2); }}>
                  <div className="form-grid">
                    <label className="field">
                      <span className="field-label" id="name-label">Full name</span>
                      <input className={`input ${touchedGuest.name && guestErrors.name ? 'is-invalid' : ''}`} required pattern="^[a-zA-Z\s]{2,50}$" title="Please enter a valid full name (letters only)" value={guest.name} onChange={handleGuestChange('name')} onBlur={handleGuestBlur('name')} placeholder="e.g. Eleanor Whitfield" aria-labelledby="name-label" aria-invalid={touchedGuest.name && guestErrors.name ? 'true' : 'false'} aria-describedby={touchedGuest.name && guestErrors.name ? 'name-error' : undefined} />
                      {touchedGuest.name && guestErrors.name && <span id="name-error" className="field-error" role="alert">{guestErrors.name}</span>}
                    </label>
                    <label className="field">
                      <span className="field-label" id="email-label">Email</span>
                      <input className={`input ${touchedGuest.email && guestErrors.email ? 'is-invalid' : ''}`} type="email" required pattern="^[^\s@]+@[^\s@]+\.[^\s@]+$" title="Please enter a valid email address" value={guest.email} onChange={handleGuestChange('email')} onBlur={handleGuestBlur('email')} placeholder="you@email.com" aria-labelledby="email-label" aria-invalid={touchedGuest.email && guestErrors.email ? 'true' : 'false'} aria-describedby={touchedGuest.email && guestErrors.email ? 'email-error' : undefined} />
                      {touchedGuest.email && guestErrors.email && <span id="email-error" className="field-error" role="alert">{guestErrors.email}</span>}
                    </label>
                  </div>
                  <div className="form-grid">
                    <label className="field">
                      <span className="field-label" id="phone-label">Phone</span>
                      <input className={`input ${touchedGuest.phone && guestErrors.phone ? 'is-invalid' : ''}`} required pattern="^(?=(?:\D*\d){11,15}\D*$)[\d\s.+\-\/]*$" title="Phone number must contain 11 to 15 digits" value={guest.phone} onChange={handleGuestChange('phone')} onBlur={handleGuestBlur('phone')} placeholder="+65 …" aria-labelledby="phone-label" aria-invalid={touchedGuest.phone && guestErrors.phone ? 'true' : 'false'} aria-describedby={touchedGuest.phone && guestErrors.phone ? 'phone-error' : undefined} />
                      {touchedGuest.phone && guestErrors.phone && <span id="phone-error" className="field-error" role="alert">{guestErrors.phone}</span>}
                    </label>
                    <label className="field">
                      <span className="field-label" id="country-label">Country</span>
                      <input className={`input ${touchedGuest.country && guestErrors.country ? 'is-invalid' : ''}`} required pattern="^[a-zA-Z\s]{2,50}$" title="Please enter a valid country name" value={guest.country} onChange={handleGuestChange('country')} onBlur={handleGuestBlur('country')} placeholder="Country of residence" aria-labelledby="country-label" aria-invalid={touchedGuest.country && guestErrors.country ? 'true' : 'false'} aria-describedby={touchedGuest.country && guestErrors.country ? 'country-error' : undefined} />
                      {touchedGuest.country && guestErrors.country && <span id="country-error" className="field-error" role="alert">{guestErrors.country}</span>}
                    </label>
                  </div>
                  {!isAuthed && (
                    <div className="form-grid">
                      <label className="field">
                        <span className="field-label" id="password-label">Password</span>
                        <input className={`input ${touchedGuest.password && guestErrors.password ? 'is-invalid' : ''}`} type="password" required minLength="8" title="Password must be at least 8 characters" value={guest.password} onChange={handleGuestChange('password')} onBlur={handleGuestBlur('password')} placeholder="At least 8 characters" aria-labelledby="password-label" aria-invalid={touchedGuest.password && guestErrors.password ? 'true' : 'false'} aria-describedby={touchedGuest.password && guestErrors.password ? 'password-error' : undefined} />
                        {touchedGuest.password && guestErrors.password && <span id="password-error" className="field-error" role="alert">{guestErrors.password}</span>}
                      </label>
                      <label className="field">
                        <span className="field-label" id="confirm-password-label">Confirm password</span>
                        <input className={`input ${touchedGuest.confirmPassword && guestErrors.confirmPassword ? 'is-invalid' : ''}`} type="password" required minLength="8" title="Passwords must match" value={guest.confirmPassword} onChange={handleGuestChange('confirmPassword')} onBlur={handleGuestBlur('confirmPassword')} placeholder="Re-enter password" aria-labelledby="confirm-password-label" aria-invalid={touchedGuest.confirmPassword && guestErrors.confirmPassword ? 'true' : 'false'} aria-describedby={touchedGuest.confirmPassword && guestErrors.confirmPassword ? 'confirm-password-error' : undefined} />
                        {touchedGuest.confirmPassword && guestErrors.confirmPassword && <span id="confirm-password-error" className="field-error" role="alert">{guestErrors.confirmPassword}</span>}
                      </label>
                    </div>
                  )}
                  <label className="field">
                    <span className="field-label" id="requests-label">Special requests <span className="field-optional">optional</span></span>
                    <textarea className="textarea" rows={3} value={guest.requests} onChange={(e) => setGuest((g) => ({ ...g, requests: e.target.value }))} placeholder="Dietary needs, celebrations, preferred floor…" aria-labelledby="requests-label" />
                  </label>
                </form>
              </motion.div>
            )}

            {/* STEP 2 — payment */}
            {step === 2 && (
              <motion.div key="s2" custom={dir} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
                <h1 className="booking-h1">Secure payment</h1>
                <p className="text-muted booking-sub">Choose how you'd like to settle your booking.</p>

                <div className="booking-pay" role="radiogroup" aria-label="Payment method">
                  {PAY_METHODS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={paymentMethod === m.id}
                      className={`booking-pay__option ${paymentMethod === m.id ? 'is-selected' : ''}`}
                      onClick={() => setPaymentMethod(m.id)}
                    >
                      <span className="booking-pay__icon" aria-hidden="true"><Icon name={m.icon} size={20} /></span>
                      <span className="booking-pay__info">
                        <span className="booking-pay__label">{m.label}</span>
                        <span className="booking-pay__hint">{m.hint}</span>
                      </span>
                      {paymentMethod === m.id && <span className="booking-type__check" aria-hidden="true"><Icon name="check" size={14} /></span>}
                    </button>
                  ))}
                </div>

                {paymentMethod === 'stripe' && (
                  <div className="booking-pay__form">
                    <div className="booking-pay__details">
                      <p>You'll be redirected to a secure <strong>Stripe</strong> checkout when you confirm. Pay instantly by card — Visa, Mastercard, American Express.</p>
                    </div>
                    <p className="booking-pay__note">
                      <Icon name="shield" size={14} /> After confirming, the secure Stripe checkout opens in a new tab. Your card details never touch our servers.
                    </p>
                  </div>
                )}
                {paymentMethod === 'bank_transfer' && (
                  <div className="booking-pay__form">
                    <div className="booking-pay__details">
                      <p>Transfer to LuxuryStay Hospitality Ltd · IBAN SG11 0136 4028 12 5487 · SWIFT LSHOSGSG</p>
                    </div>
                    <label className="field">
                      <span className="field-label">Account holder name</span>
                      <input className="input" value={transfer.holder} onChange={(e) => setTransfer((t) => ({ ...t, holder: e.target.value }))} placeholder="Name on the account" />
                    </label>
                    <label className="field">
                      <span className="field-label">Bank name</span>
                      <input className="input" value={transfer.bank} onChange={(e) => setTransfer((t) => ({ ...t, bank: e.target.value }))} placeholder="e.g. Standard Bank" />
                    </label>
                    <label className="field">
                      <span className="field-label">Transfer reference</span>
                      <input className="input" value={transfer.ref} onChange={(e) => setTransfer((t) => ({ ...t, ref: e.target.value }))} placeholder="Reference or payment note" />
                    </label>
                  </div>
                )}
                {paymentMethod === 'cash' && (
                  <p className="booking-pay__note">
                    <Icon name="banknote" size={14} /> Settle your bill in person at check-in or check-out. No payment details are needed now.
                  </p>
                )}
                {!paymentValid && (
                  <p className="field-error">Please complete the {payLabel(paymentMethod).toLowerCase()} details before continuing.</p>
                )}
              </motion.div>
            )}

            {/* STEP 3 — review */}
            {step === 3 && (
              <motion.div key="s3" custom={dir} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
                <h1 className="booking-h1">Review your reservation</h1>
                <p className="text-muted booking-sub">A moment to confirm everything looks right.</p>
                <div className="booking-review">
                  <div className="review-row"><span>Guest</span><strong>{guest.name || '—'}</strong></div>
                  <div className="review-row"><span>Email</span><strong>{guest.email || '—'}</strong></div>
                  <div className="review-row"><span>Suite</span><strong>{type.roomNumber ? `Room ${type.roomNumber} · ${type.roomType}` : type.roomType} · Floor {type.floor}</strong></div>
                  <div className="review-row"><span>Arrival</span><strong>{prettyDate(stay.checkIn)}</strong></div>
                  <div className="review-row"><span>Departure</span><strong>{prettyDate(stay.checkOut)}</strong></div>
                  <div className="review-row"><span>Guests</span><strong>{stay.guests}</strong></div>
                  <div className="review-row"><span>Payment</span><strong>{payLabel(paymentMethod)}</strong></div>
                  {guest.requests && <div className="review-row"><span>Requests</span><strong>{guest.requests}</strong></div>}
                </div>
              </motion.div>
            )}

            {/* STEP 4 — confirmed */}
            {step === 4 && confirmed && (
              <motion.div key="s4" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="booking-done">
                <motion.span className="booking-done__seal" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.15, type: 'spring', stiffness: 200, damping: 14 }}>
                  <Icon name="check" size={34} />
                </motion.span>
                <h1 className="booking-h1">You're confirmed.</h1>
                <p className="lead" style={{ maxWidth: 520 }}>
                  Thank you, {guest.name.split(' ')[0] || 'and welcome'}. A confirmation is on its way to {guest.email}. We look forward to welcoming you.
                </p>
                <div className="booking-code">
                  <span>Confirmation</span>
                  <strong>{confirmed.code}</strong>
                </div>
                {confirmed.invoiceId && (
                  <div className="booking-pay__note" style={{ maxWidth: 440, textAlign: 'center', justifyContent: 'center' }}>
                    <Icon name="creditCard" size={14} />
                    {confirmed.method === 'stripe' && confirmed.stripeUrl
                      ? <>A payment page was opened in a new tab. <a href={confirmed.stripeUrl} target="_blank" rel="noopener noreferrer">Pay now</a> to complete checkout, or </>
                      : confirmed.method === 'stripe'
                        ? <>Complete checkout to secure your stay — </>
                        : <>Your {payLabel(confirmed.method)} payment will be recorded — </>
                    }
                    <Link to={`/billing?invoice=${confirmed.invoiceId}`}>pay later from Billing</Link>.
                  </div>
                )}
                <div className="booking-done__actions">
                  <Link to="/" className="btn">Return home</Link>
                  {isAuthed && user?.role === 'guest' && <Link to="/notifications" className="btn btn--outline">View notifications</Link>}
                  <Link to="/rooms" className="btn btn--outline">Browse more suites</Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Nav buttons */}
          {step < 4 && (
            <div className="booking-nav">
              {step > 0 ? (
                <button className="btn btn--ghost" onClick={() => go(step - 1)}><Icon name="arrowLeft" size={16} /> Back</button>
              ) : (
                <button className="btn btn--ghost" onClick={() => navigate(-1)}><Icon name="arrowLeft" size={16} /> Cancel</button>
              )}
              {step < 3 && (
                <button className="btn" form={step === 1 ? 'form-step-1' : undefined} type={step === 1 ? 'submit' : 'button'} disabled={step === 0 ? !step0Valid : step === 2 ? !paymentValid : false} onClick={step === 0 || step === 2 ? () => { if (checkStepValid(step)) go(step + 1); } : undefined}>
                  Continue <Icon name="arrowRight" size={16} />
                </button>
              )}
              {step === 3 && (
                <button className="btn" disabled={!paymentValid || confirming} onClick={confirm}>{confirming ? 'Confirming…' : 'Confirm reservation'} <Icon name={confirming ? 'loader' : 'arrowRight'} size={16} /></button>
              )}
            </div>
          )}
        </div>

        {/* Sticky summary */}
        {step < 4 && (
          <aside className="booking-summary">
            <div className="summary-card">
              <div className="smart-img" data-loaded="true" style={{ width: '100%', height: '240px' }}>
                <ImgOrFallback
                  url={type.images?.[0]?.url}
                  alt={type.roomType}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  fallback={<span className="booking-type__media--fallback"><Icon name="bed" size={28} /></span>}
                />
              </div>
              <div className="summary-card__body">
                <span className="booking-type__tier">{type.roomNumber ? `Room ${type.roomNumber} · Floor ${type.floor}` : `Floor ${type.floor}`}</span>
                <h3 className="summary-card__name">{type.roomType}</h3>
                <ul className="summary-card__meta">
                  <li><Icon name="calendar" size={15} /> {prettyDate(stay.checkIn)} → {prettyDate(stay.checkOut)}</li>
                  <li><Icon name="moon" size={15} /> {nightCount} {nightCount === 1 ? 'night' : 'nights'}</li>
                  <li><Icon name="users" size={15} /> {stay.guests} {stay.guests === 1 ? 'guest' : 'guests'}</li>
                </ul>
                <div className="rule" style={{ margin: '1.1rem 0' }} />
                <div className="summary-line"><span>{money(roomPrice)} × {nightCount} nights</span><span>{money(roomTotal)}</span></div>
                <div className="summary-line"><span>Taxes &amp; service ({settings.taxPercentage}%)</span><span>{money(tax)}</span></div>
                <div className="summary-line summary-line--total"><span>Total</span><span>{money(total)}</span></div>
                <p className="summary-note"><Icon name="shield" size={13} /> Free cancellation up to 48h before arrival</p>
                <div className="summary-pay">
                  <span className="summary-pay__label">Pay by</span>
                  <div className="summary-pay__methods">
                    {PAY_METHODS.map((m) => (
                      <span className={`summary-pay__chip ${paymentMethod === m.id ? 'is-selected' : ''}`} key={m.id}><Icon name={m.icon} size={13} /> {m.label}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* First-time booking: verify the emailed code before continuing */}
      <Modal
        open={verifyOpen}
        onClose={cancelVerify}
        title="Verify your email"
        subtitle={`Enter the six-digit code we sent to ${guest.email || 'your inbox'} to confirm your booking.`}
        footer={<>
          <button className="btn btn--outline" onClick={cancelVerify}>Cancel</button>
          <button className="btn" disabled={!/^\d{6}$/.test(verifyCode)} onClick={submitVerifyCode}>Verify &amp; continue <Icon name="arrowRight" size={16} /></button>
        </>}
      >
        <label className="field">
          <span className="field-label">Verification code</span>
          <input className="input" inputMode="numeric" maxLength="6" value={verifyCode} onChange={(e) => { setVerifyCode(e.target.value.replace(/\D/g, '')); setVerifyError(''); }} placeholder="6-digit code" />
        </label>
        {verifyError && <p className="field-error"><Icon name="info" size={14} /> {verifyError}</p>}
        {verifyMessage && <p className="verify-saved"><Icon name="circleCheck" size={16} /> {verifyMessage}</p>}
        <button type="button" className="verify-resend" onClick={resendVerifyCode}>Send a new code</button>
      </Modal>
    </div>
  );
}
