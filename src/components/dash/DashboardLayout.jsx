import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Icon from '../common/Icon.jsx';
import RouteFallback from '../common/RouteFallback.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import { MODULE_BY_ROUTE } from '../../data/hotel.js';
import { useNow } from '../../lib/useNow.js';
const NAV = [
  { to: '/dashboard', label: 'Overview', icon: 'dashboard', end: true },
  { to: '/dashboard/reservations', label: 'Reservations', icon: 'calendar', roles: ['admin', 'manager', 'receptionist'] },
  { to: '/dashboard/checkinout', label: 'Check-in / out', icon: 'key', roles: ['admin', 'manager', 'receptionist'] },
  { to: '/dashboard/rooms', label: 'Rooms', icon: 'door', roles: ['admin', 'manager', 'receptionist'] },
  { to: '/dashboard/guests', label: 'Guests', icon: 'users', roles: ['admin', 'manager', 'receptionist'] },
  { to: '/dashboard/housekeeping', label: 'Housekeeping', icon: 'broom', roles: ['admin', 'manager', 'receptionist', 'housekeeping', 'maintenance'] },
  { to: '/dashboard/services', label: 'Services', icon: 'sparkles', roles: ['admin', 'manager', 'receptionist', 'housekeeping'] },
  { to: '/dashboard/billing', label: 'Billing', icon: 'receipt', roles: ['admin', 'manager', 'receptionist'] },
  { to: '/dashboard/payments', label: 'Payments', icon: 'creditCard', roles: ['admin', 'manager', 'receptionist'] },
  { to: '/dashboard/feedback', label: 'Feedback', icon: 'chat', roles: ['admin', 'manager'] },
  { to: '/dashboard/contact', label: 'Contact', icon: 'mail', roles: ['admin', 'manager'] },
  { to: '/dashboard/reports', label: 'Reports', icon: 'chart', roles: ['admin', 'manager'] },
  { to: '/dashboard/staff', label: 'Staff', icon: 'shield', roles: ['admin', 'manager'] },
  { to: '/dashboard/notifications', label: 'Notifications', icon: 'bell', roles: ['admin', 'manager', 'receptionist', 'housekeeping', 'maintenance'] },
  { to: '/dashboard/settings', label: 'System', icon: 'settings', roles: ['admin'] },
];

const initials = (name = '') => name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
const greeting = (h) => (h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening');

// Leaf component: only this re-renders on the 30s clock tick, so the dashboard
// <Outlet/> subtree is no longer re-rendered every tick.
function LiveGreeting({ name }) {
  const now = useNow();
  const longDate = now.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <>
      <span className="dash-top__hi">{greeting(now.getHours())}, {name}</span>
      <span className="dash-top__date">{longDate}</span>
    </>
  );
}

function timeAgo(value) {
  const ts = value instanceof Date ? value.getTime()
    : typeof value === 'number' ? value
    : value ? new Date(value).getTime() : 0;
  if (!ts) return '—';
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { notifications, markNotificationRead, markAllNotificationsRead, clearNotifications, rolePolicies, loadErrors, clearLoadErrors } = useData();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const bellRef = useRef(null);
  const staffNotifications = useMemo(() => notifications.filter((n) => {
    const aud = String(n.audience ?? '');
    return aud !== 'guest' && !aud.startsWith('guest:');
  }), [notifications]);
  const unread = useMemo(() => staffNotifications.filter((n) => !(n.isRead ?? n.read)).length, [staffNotifications]);

  const isUnread = (n) => !(n.isRead ?? n.read);

  useEffect(() => {
    setOpen(false);
    setNotifOpen(false);
    const root = document.scrollingElement || document.documentElement;
    try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch { /* older engines: direct assignment is always instant */ }
    if (root.scrollTop !== 0) root.scrollTop = 0;
  }, [location.pathname]);

  // Close the notifications panel on outside-click / Escape.
  useEffect(() => {
    if (!notifOpen) return;
    const onDown = (e) => { if (bellRef.current && !bellRef.current.contains(e.target)) setNotifOpen(false); };
    const onKey = (e) => e.key === 'Escape' && setNotifOpen(false);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey); };
  }, [notifOpen]);

  // Close the mobile sidebar with Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const links = NAV.filter((n) => {
    if (!n.roles) return true;
    const moduleKey = MODULE_BY_ROUTE[n.to];
    const policy = moduleKey && rolePolicies?.[user?.role] ? rolePolicies[user.role][moduleKey] : undefined;
    return policy !== undefined ? policy : n.roles.includes(user?.role);
  });

  const doLogout = () => { logout(); navigate('/'); };

  const Sidebar = (
    <>
      <div className="dash-side__head">
        <Link to="/dashboard" className="dash-side__brand">
          LuxuryStay <span>Console</span>
        </Link>
      </div>
      <nav className="dash-nav">
        {links.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `dash-nav__link ${isActive ? 'is-active' : ''}`}>
            <Icon name={n.icon} size={18} />
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="dash-side__foot">
        <div className="dash-user">
          <span className="dash-user__avatar">{initials(user?.name)}</span>
          <div className="dash-user__meta">
            <span className="dash-user__name">{user?.name}</span>
            <span className="dash-user__role">{user?.roleLabel}</span>
          </div>
        </div>
        <button className="dash-logout" onClick={doLogout} aria-label="Sign out"><Icon name="logout" size={18} /></button>
      </div>
    </>
  );

  return (
    <div className="dash">
      <a href="#dash-content" className="skip-link">Skip to content</a>
      {/* Desktop sidebar */}
      <aside className="dash-side">{Sidebar}</aside>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="dash-side__overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside
              className="dash-side dash-side--mobile"
              initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              {Sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main */}
      <div className="dash-main">
        <header className="dash-top">
          <button className="dash-top__burger" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" size={20} /></button>
          <div className="dash-top__greet">
            <LiveGreeting name={user?.name?.split(' ')[0]} />
          </div>
          <div className="dash-top__actions">
            <Link to="/" className="dash-top__site"><Icon name="arrowUpRight" size={15} /> View website</Link>
            <div className="dash-bell" ref={bellRef}>
              <button className="dash-top__bell" onClick={() => setNotifOpen((o) => !o)} aria-label="Notifications" aria-expanded={notifOpen}>
                <Icon name="bell" size={18} />
                {unread > 0 && <span className="dash-top__badge" />}
              </button>
              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    className="notif-panel"
                    initial={{ opacity: 0, y: -8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    role="dialog"
                    aria-label="Notifications"
                  >
                    <div className="notif-panel__head">
                      <div>
                        <h3 className="notif-panel__title">Notifications</h3>
                        <span className="notif-panel__sub">{unread > 0 ? `${unread} unread` : 'All caught up'}</span>
                      </div>
                      {unread > 0 && (
                        <button className="notif-panel__action" onClick={() => markAllNotificationsRead('staff')}>Mark all read</button>
                      )}
                    </div>
                    <div className="notif-list">
                      {staffNotifications.length === 0 && (
                        <div className="notif-empty"><Icon name="bell" size={24} /><p>No notifications yet.</p></div>
                      )}
                      {staffNotifications.slice(0, 5).map((n) => (
                        <button
                          key={n._id || n.id}
                          className={`notif-item ${isUnread(n) ? 'is-unread' : ''}`}
                          onClick={() => markNotificationRead(n._id || n.id)}
                        >
                          <span className="notif-item__icon"><Icon name={n.icon || 'bell'} size={16} /></span>
                          <span className="notif-item__main">
                            <span className="notif-item__title">{n.title}</span>
                            {n.body && <span className="notif-item__body">{n.body}</span>}
                            <span className="notif-item__time">{timeAgo(n.ts)}</span>
                          </span>
                          {isUnread(n) && <span className="notif-item__dot" />}
                        </button>
                      ))}
                    </div>
                    {staffNotifications.length > 0 && (
                      <div className="notif-panel__foot">
                        <Link className="notif-panel__action" to="/dashboard/notifications">View all</Link>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>
        <main className="dash-content" id="dash-content">
          {loadErrors.length > 0 && (
            <div className="dash-alert" role="alert">
              <Icon name="ban" size={16} />
              <span>Some dashboard data could not be loaded ({loadErrors.join(', ')}). Showing what we could fetch.</span>
              <button className="dash-alert__close" onClick={clearLoadErrors} aria-label="Dismiss"><Icon name="close" size={14} /></button>
            </div>
          )}
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <Suspense fallback={<RouteFallback />}>
              <Outlet />
            </Suspense>
          </motion.div>
        </main>
      </div>
    </div>
  );
}
