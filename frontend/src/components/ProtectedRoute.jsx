import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Redirect unauthenticated users to /login while waiting for session restoration
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="page-center">
        <p className="status-text">Checking session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default ProtectedRoute;
