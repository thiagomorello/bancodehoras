import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { AdminRoute, ProtectedRoute } from './auth/ProtectedRoute';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Lancamentos } from './pages/Lancamentos';
import { NovoLancamento } from './pages/NovoLancamento';
import { ColaboradorView } from './pages/ColaboradorView';
import { Aprovacoes } from './pages/admin/Aprovacoes';
import { AjusteHoras } from './pages/admin/AjusteHoras';
import { Clientes } from './pages/admin/Clientes';
import { Usuarios } from './pages/admin/Usuarios';
import { RelatorioDetalhado } from './pages/relatorios/Detalhado';
import { RelatorioResumido } from './pages/relatorios/Resumido';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="lancamentos" element={<Lancamentos />} />
              <Route path="lancamentos/novo" element={<NovoLancamento />} />
              <Route path="colaborador/:id" element={<ColaboradorView />} />
              <Route path="relatorios/detalhado" element={<RelatorioDetalhado />} />
              <Route element={<AdminRoute />}>
                <Route path="admin/aprovacoes" element={<Aprovacoes />} />
                <Route path="admin/ajuste" element={<AjusteHoras />} />
                <Route path="admin/clientes" element={<Clientes />} />
                <Route path="admin/usuarios" element={<Usuarios />} />
                <Route path="relatorios/resumido" element={<RelatorioResumido />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
