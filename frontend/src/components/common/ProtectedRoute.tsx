import { Navigate, Outlet, useLocation } from "react-router-dom";

import useAuth from "../../hooks/useAuth";
import Loader from "./Loader";

interface ProtectedRouteProps {
  permission?: string;
}

export default function ProtectedRoute({
  permission,
}: ProtectedRouteProps) {
  const {
    isAuthenticated,
    isLoading,
    hasPermission,
  } = useAuth();

  const location = useLocation();

  if (isLoading) {
    return (
      <Loader
        label="Verificando permisos..."
        fullScreen
      />
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  // Comprobar que el usuario tenga la función solicitada
  if (permission && !hasPermission(permission)) {
    return (
      <Navigate
        to="/unauthorized"
        replace
      />
    );
  }

  return <Outlet />;
}
