import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Fila from './pages/Fila';
import Historico from './pages/Historico';
import Relatorios from './pages/Relatorios';
import GerarLink from './pages/GerarLink';
import GerirCardapio from './pages/GerirCardapio';
import Categorias from './pages/Categorias';
import Dashboard from './pages/Dashboard';
import Perfil from './pages/Perfil';
import Marketing from './pages/Marketing';
import Lanchonetes from './pages/superadmin/Lanchonetes';
import SaaSDashboard from './pages/superadmin/SaaSDashboard';
import SaaSUsuarios from './pages/superadmin/SaaSUsuarios';
import SaaSFinanceiro from './pages/superadmin/SaaSFinanceiro';
import SaaSSistema from './pages/superadmin/SaaSSistema';
import SaaSPlanos from './pages/superadmin/SaaSPlanos';
import Bloqueado from './pages/Bloqueado';
import { useAuth } from './context/AuthContext';

function RootRoute() {
  const { usuario } = useAuth();
  if (usuario?.role === 'SUPERADMIN') {
    return <Navigate to="/superadmin/dashboard" replace />;
  }
  return <Fila />;
}

function App() {
  return (
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true
      }}
    >
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/bloqueado" element={<Bloqueado />} />
          
          <Route path="/" element={
            <ProtectedRoute>
              <RootRoute />
            </ProtectedRoute>
          } />
          
          <Route path="/gerar-link" element={
            <ProtectedRoute>
              <GerarLink />
            </ProtectedRoute>
          } />
          
          <Route path="/cardapio" element={
            <ProtectedRoute>
              <GerirCardapio />
            </ProtectedRoute>
          } />

          <Route path="/categorias" element={
            <ProtectedRoute>
              <Categorias />
            </ProtectedRoute>
          } />

          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />

          <Route path="/perfil" element={
            <ProtectedRoute>
              <Perfil />
            </ProtectedRoute>
          } />
          
          <Route path="/historico" element={
            <ProtectedRoute>
              <Historico />
            </ProtectedRoute>
          } />
          
          <Route path="/relatorios" element={
            <ProtectedRoute>
              <Relatorios />
            </ProtectedRoute>
          } />

          <Route path="/marketing" element={
            <ProtectedRoute>
              <Marketing />
            </ProtectedRoute>
          } />

          {/* Rotas SuperAdmin */}
          <Route path="/superadmin/dashboard" element={
            <ProtectedRoute requireSuperAdmin={true}>
              <SaaSDashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/superadmin/lanchonetes" element={
            <ProtectedRoute requireSuperAdmin={true}>
              <Lanchonetes />
            </ProtectedRoute>
          } />
          
          <Route path="/superadmin/usuarios" element={
            <ProtectedRoute requireSuperAdmin={true}>
              <SaaSUsuarios />
            </ProtectedRoute>
          } />
          
          <Route path="/superadmin/financeiro" element={
            <ProtectedRoute requireSuperAdmin={true}>
              <SaaSFinanceiro />
            </ProtectedRoute>
          } />
          
          <Route path="/superadmin/sistema" element={
            <ProtectedRoute requireSuperAdmin={true}>
              <SaaSSistema />
            </ProtectedRoute>
          } />
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
