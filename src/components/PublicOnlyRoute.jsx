import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/* Blocks already-authenticated visitors from reaching auth-only pages
   (login/signup). Guests go to /account, staff to /dashboard. */
export default function PublicOnlyRoute({ children }) {
  const { user } = useAuth();
  if (user) {
    const home = user.role === 'guest' ? '/account' : '/dashboard';
    return <Navigate to={home} replace />;
  }
  return children;
}