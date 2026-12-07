import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthUser } from '../../hooks/useAuthUser';

export function AdminRoute() {
  const user = useAuthUser();
  const location = useLocation();

  if (user?.role !== 'ADMIN') {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
