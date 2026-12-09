import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './components/AdminLayout.tsx';
import { PublicLayout } from './components/PublicLayout.tsx';
import { AdminAuthProvider } from './context/AdminAuthContext.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { JobDetailPage } from './pages/JobDetailPage.tsx';
import { JobsListPage } from './pages/JobsListPage.tsx';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage.tsx';
import { TermsPage } from './pages/TermsPage.tsx';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage.tsx';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.tsx';
import { AdminJobFormPage } from './pages/admin/AdminJobFormPage.tsx';
import { AdminJobsPage } from './pages/admin/AdminJobsPage.tsx';
import { AdminLoginPage } from './pages/admin/AdminLoginPage.tsx';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage.tsx';

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-4">
      <h1 className="font-display text-3xl font-extrabold text-[#12345A]">
        Página não encontrada
      </h1>
      <p className="text-sm text-[#64748B]">
        O endereço solicitado não existe no portal Tuavaga.site.
      </p>
      <Link
        to="/"
        className="inline-flex items-center justify-center rounded-lg bg-[#1769D2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#12345A]"
      >
        Voltar ao início
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AdminAuthProvider>
        <Routes>
          {/* Rotas Públicas */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/vagas" element={<JobsListPage />} />
            <Route path="/vagas/:slug" element={<JobDetailPage />} />
            <Route path="/sobre" element={<AboutPage />} />
            <Route path="/contactos" element={<ContactPage />} />
            <Route path="/politica-de-privacidade" element={<PrivacyPolicyPage />} />
            <Route path="/termos-de-utilizacao" element={<TermsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Rotas Administrativas */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="vagas" element={<AdminJobsPage />} />
            <Route path="vagas/nova" element={<AdminJobFormPage />} />
            <Route path="vagas/:id/editar" element={<AdminJobFormPage />} />
            <Route path="categorias" element={<AdminCategoriesPage />} />
            <Route path="configuracoes" element={<AdminSettingsPage />} />
          </Route>
        </Routes>
      </AdminAuthProvider>
    </BrowserRouter>
  );
}
