import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { LoadingAnimation } from '../components/ui/Feedback.jsx';

/** Requires sign-in; optionally restricts to roles. The server enforces the same rules again. */
export function RequireAuth({ roles }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <LoadingAnimation label="Checking your session" />;
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname + loc.search }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={user.role === 'customer' ? '/account' : '/admin'} replace />;
  return <Outlet />;
}

export function GuestOnly() {
  const { user, ready } = useAuth();
  if (!ready) return <LoadingAnimation />;
  if (user) return <Navigate to={user.role === 'customer' ? '/account' : '/admin'} replace />;
  return <Outlet />;
}
