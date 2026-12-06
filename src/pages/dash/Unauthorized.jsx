import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon.jsx';

export default function Unauthorized() {
  return (
    <div className="panel" style={{ textAlign: 'center', padding: 'clamp(2.5rem, 6vw, 4.5rem)' }}>
      <span className="dash-eyebrow" style={{ display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
        <Icon name="ban" size={16} /> Access restricted
      </span>
      <h1 className="panel__title" style={{ fontSize: 'clamp(1.4rem, 3vw, 1.9rem)', marginBottom: '0.75rem' }}>
        This page isn’t available for your role
      </h1>
      <p style={{ color: 'var(--sage)', maxWidth: '46ch', margin: '0 auto 1.5rem' }}>
        Your staff role doesn’t have permission to view this section. If you think this is a mistake, ask an administrator to update your module permissions.
      </p>
      <div className="dash-header__actions" style={{ justifyContent: 'center' }}>
        <Link className="btn btn--outline" to="/dashboard"><Icon name="arrowLeft" size={15} /> Back to overview</Link>
        <Link className="btn btn--outline" to="/" ><Icon name="arrowUpRight" size={15} /> View website</Link>
      </div>
    </div>
  );
}