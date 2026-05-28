import { Center, Spinner } from '@chakra-ui/react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext';

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <Center h="100vh">
        <Spinner color="brand.500" size="xl" thickness="3px" />
      </Center>
    );
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export function AdminRoute() {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <Center h="100vh">
        <Spinner color="brand.500" size="xl" thickness="3px" />
      </Center>
    );
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'ADMIN') return <Navigate to="/" replace />;
  return <Outlet />;
}
