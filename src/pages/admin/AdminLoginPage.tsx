import { FormEvent, useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Logo } from '../../components/Logo.tsx';
import { SeoHead } from '../../components/SeoHead.tsx';
import { useAdminAuth } from '../../context/AdminAuthContext.tsx';
import { extractApiError } from '../../lib/api.ts';

export function AdminLoginPage() {
  const { admin, loading, needsSetup, login, setupFirstAdmin } = useAdminAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('Administrador Tuavaga');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loading && admin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Preenche o email e a palavra-passe.');
      return;
    }

    if (needsSetup && password.length < 8) {
      setError('A palavra-passe inicial deve ter pelo menos 8 caracteres.');
      return;
    }

    setSubmitting(true);
    try {
      if (needsSetup) {
        await setupFirstAdmin(name.trim(), email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Não foi possível iniciar sessão. Verifica as credenciais.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <SeoHead
        title="Acesso Administrativo – Tuavaga.site"
        description="Área privada de gestão de oportunidades do portal Tuavaga.site."
      />

      <div className="min-h-screen bg-[#EAF3FF]/45 flex flex-col justify-center px-4 py-12">
        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="flex justify-center">
            <Link to="/">
              <Logo variant="dark" />
            </Link>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-[#1769D2]">
              {needsSetup ? (
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Lock className="h-5 w-5" aria-hidden="true" />
              )}
              <span className="text-xs font-semibold tracking-tight">
                {needsSetup ? 'Configuração Inicial Única' : 'Painel Privado de Administração'}
              </span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-bold text-[#12345A]">
              {needsSetup ? 'Definir conta de administrador' : 'Iniciar sessão'}
            </h1>
            <p className="mt-1.5 text-sm text-[#64748B]">
              {needsSetup
                ? 'Nenhum administrador foi configurado ainda. Define abaixo as credenciais do único administrador da plataforma.'
                : 'Acesso reservado à equipa responsável pela publicação de oportunidades no Tuavaga.site.'}
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {needsSetup && (
                <div>
                  <label htmlFor="admin-name" className="block text-xs font-medium text-[#12345A] mb-1.5">
                    Nome do administrador
                  </label>
                  <input
                    id="admin-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm text-[#12345A] focus:border-[#1769D2] focus:outline-none focus:ring-2 focus:ring-[#1769D2]/20"
                  />
                </div>
              )}

              <div>
                <label htmlFor="admin-email" className="block text-xs font-medium text-[#12345A] mb-1.5">
                  Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@tuavaga.site"
                  className="h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm text-[#12345A] focus:border-[#1769D2] focus:outline-none focus:ring-2 focus:ring-[#1769D2]/20"
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-xs font-medium text-[#12345A] mb-1.5">
                  Palavra-passe
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={needsSetup ? 'new-password' : 'current-password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-11 w-full rounded-lg border border-slate-300 pl-3.5 pr-11 text-sm text-[#12345A] focus:border-[#1769D2] focus:outline-none focus:ring-2 focus:ring-[#1769D2]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#64748B] hover:text-[#12345A] cursor-pointer"
                    aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {needsSetup && (
                  <p className="mt-1 text-xs text-[#64748B]">
                    Mínimo de 8 caracteres. Esta configuração bloqueia automaticamente após a criação.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting || loading}
                className="w-full h-11 rounded-lg bg-[#1769D2] text-sm font-semibold text-white hover:bg-[#12345A] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {submitting
                  ? 'A processar...'
                  : needsSetup
                    ? 'Criar administrador e entrar'
                    : 'Entrar no painel'}
              </button>
            </form>
          </div>

          <div className="text-center">
            <Link to="/" className="text-xs font-medium text-[#64748B] hover:text-[#1769D2]">
              ← Voltar ao portal público Tuavaga.site
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
