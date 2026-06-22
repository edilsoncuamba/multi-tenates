import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function ProtectedRoute({ children, requireSuperAdmin = false }) {
  const { isAuthenticated, loading, usuario } = useAuth();

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        minHeight: '100vh' 
      }}>
        <p>A carregar...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireSuperAdmin && usuario?.role !== 'SUPERADMIN') {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default ProtectedRoute;
