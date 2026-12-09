import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, ImagePlus } from 'lucide-react';
import { SeoHead } from '../../components/SeoHead.tsx';
import { api, extractApiError } from '../../lib/api.ts';
import type { SiteSettings } from '../../types/index.ts';

export function AdminSettingsPage() {
  const [siteName, setSiteName] = useState('Tuavaga.site');
  const [logoUrl, setLogoUrl] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [facebook, setFacebook] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [instagram, setInstagram] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api
      .get<{ success: boolean; data: SiteSettings }>('/settings')
      .then((res) => {
        const s = res.data.data;
        setSiteName(s.siteName);
        setLogoUrl(s.logoUrl || '');
        setContactEmail(s.contactEmail);
        setWhatsapp(s.whatsapp);
        setFacebook(s.socialLinks?.facebook || '');
        setLinkedin(s.socialLinks?.linkedin || '');
        setInstagram(s.socialLinks?.instagram || '');
      })
      .catch((err) => setError(extractApiError(err, 'Erro ao carregar configurações.')))
      .finally(() => setLoading(false));
  }, []);

  async function handleLogoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await api.post<{ success: boolean; data: { url: string } }>('/uploads', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setLogoUrl(res.data.data.url);
    } catch (err) {
      setError(extractApiError(err, 'Erro ao carregar logótipo.'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await api.put('/admin/settings', {
        siteName,
        logoUrl: logoUrl.trim() || null,
        contactEmail,
        whatsapp,
        socialLinks: {
          facebook,
          linkedin,
          instagram,
        },
      });
      setSaved(true);
    } catch (err) {
      setError(extractApiError(err, 'Não foi possível guardar as configurações.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <SeoHead
        title="Configurações – Administração Tuavaga.site"
        description="Configurações institucionais e contactos do portal Tuavaga.site."
      />

      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#12345A]">
            Configurações do Portal
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Define os dados institucionais apresentados no rodapé e na página de contactos.
          </p>
        </div>

        {saved && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#16A36A]" />
            Configurações guardadas com sucesso.
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-6 text-sm text-[#64748B]">A carregar configurações...</div>
        ) : (
          <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="set-name" className="block text-xs font-medium text-[#12345A] mb-1.5">
                  Nome do portal
                </label>
                <input
                  id="set-name"
                  type="text"
                  required
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="set-email" className="block text-xs font-medium text-[#12345A] mb-1.5">
                  Email de contacto
                </label>
                <input
                  id="set-email"
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="set-whatsapp" className="block text-xs font-medium text-[#12345A] mb-1.5">
                  Número WhatsApp
                </label>
                <input
                  id="set-whatsapp"
                  type="text"
                  required
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#12345A] mb-1.5">
                  Logótipo personalizado (opcional)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="URL do logótipo"
                    className="h-10 flex-1 rounded-lg border border-slate-300 px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                  />
                  <label className="inline-flex items-center gap-1.5 h-10 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-[#12345A] hover:bg-slate-50 cursor-pointer shrink-0">
                    <ImagePlus className="h-4 w-4 text-[#1769D2]" />
                    {uploading ? '...' : 'Enviar'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleLogoUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-3">
              <h2 className="font-display text-sm font-bold text-[#12345A]">Redes sociais</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="set-fb" className="block text-xs text-[#64748B] mb-1">
                    Facebook
                  </label>
                  <input
                    id="set-fb"
                    type="url"
                    value={facebook}
                    onChange={(e) => setFacebook(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="set-li" className="block text-xs text-[#64748B] mb-1">
                    LinkedIn
                  </label>
                  <input
                    id="set-li"
                    type="url"
                    value={linkedin}
                    onChange={(e) => setLinkedin(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="set-ig" className="block text-xs text-[#64748B] mb-1">
                    Instagram
                  </label>
                  <input
                    id="set-ig"
                    type="url"
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#1769D2] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#12345A] disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'A guardar...' : 'Guardar alterações'}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
