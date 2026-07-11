import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import StudentRequestPage from './pages/StudentRequestPage';
import CoordinatorDashboard from './pages/CoordinatorDashboard';
import LabInchargeDashboard from './pages/LabInchargeDashboard';
import IssuedMaterialsPage from './pages/IssuedMaterialsPage';
import MaterialManagementPage from './pages/MaterialManagementPage';
import UserManagementPage from './pages/UserManagementPage';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <div className="spinner" />
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/login" replace />;
  return children;
};

const AppRoutes = () => {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={user.role === 'coordinator' ? '/coordinator' : '/incharge'} replace /> : <LoginPage />} />
      <Route path="/request" element={<StudentRequestPage />} />
      <Route path="/coordinator" element={
        <ProtectedRoute allowedRoles={['coordinator']}>
          <CoordinatorDashboard />
        </ProtectedRoute>
      } />
      <Route path="/users" element={
        <ProtectedRoute allowedRoles={['coordinator']}>
          <UserManagementPage />
        </ProtectedRoute>
      } />
      <Route path="/incharge" element={
        <ProtectedRoute allowedRoles={['lab_incharge']}>
          <LabInchargeDashboard />
        </ProtectedRoute>
      } />
      <Route path="/issued" element={
        <ProtectedRoute allowedRoles={['lab_incharge']}>
          <IssuedMaterialsPage />
        </ProtectedRoute>
      } />
      <Route path="/materials" element={
        <ProtectedRoute allowedRoles={['lab_incharge']}>
          <MaterialManagementPage />
        </ProtectedRoute>
      } />
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
