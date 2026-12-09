import { FormEvent, useState } from 'react';
import { CheckCircle2, Mail, MessageSquare } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { SeoHead } from '../components/SeoHead.tsx';
import { api, extractApiError } from '../lib/api.ts';
import type { SiteSettings } from '../types/index.ts';

export function ContactPage() {
  const outletContext = useOutletContext<{ settings?: SiteSettings | null } | undefined>();
  const settings = outletContext?.settings;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await api.post('/contact', { name, email, subject, message });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(extractApiError(err, 'Não foi possível enviar a tua mensagem.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <SeoHead
        title="Contactos – Tuavaga.site"
        description="Entra em contacto com a equipa do Tuavaga.site para divulgação institucional de oportunidades ou esclarecimentos."
      />

      <div className="bg-[#EAF3FF]/50 border-b border-slate-200">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#12345A] tracking-tight">
            Contactos
          </h1>
          <p className="mt-2 text-base text-[#64748B] max-w-2xl">
            Tens alguma questão sobre uma oportunidade publicada ou pretendes solicitar a divulgação de uma vaga da tua instituição? Fala connosco.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-[#12345A]">
              Canais directos
            </h2>

            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-[#1769D2] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-[#64748B]">Email institucional</p>
                <p className="text-sm font-semibold text-[#12345A]">
                  {settings?.contactEmail || 'Info.bluevisionsolutions@gmail.com'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MessageSquare className="h-5 w-5 text-[#16A36A] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-[#64748B]">Contacto / WhatsApp</p>
                <p className="text-sm font-semibold text-[#12345A] tabular-nums">
                  {settings?.whatsapp || '878157366'}
                </p>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 text-xs text-[#64748B] leading-relaxed">
              Nota: O Tuavaga.site não recebe currículos por email. As candidaturas às vagas devem ser feitas exclusivamente através do botão Candidatar-se agora na página de cada oportunidade.
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="font-display text-lg font-bold text-[#12345A]">
              Enviar mensagem
            </h2>

            {sent ? (
              <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-6 space-y-3">
                <div className="flex items-center gap-2 text-[#16A36A] font-semibold text-sm">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  Mensagem enviada com sucesso
                </div>
                <p className="text-sm text-emerald-900">
                  Recebemos o teu contacto e responderemos para o endereço indicado assim que possível.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="text-xs font-semibold text-[#1769D2] hover:underline cursor-pointer"
                >
                  Enviar nova mensagem
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-medium text-[#12345A] mb-1.5">
                      Nome completo
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-medium text-[#12345A] mb-1.5">
                      Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-subject" className="block text-xs font-medium text-[#12345A] mb-1.5">
                    Assunto
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-xs font-medium text-[#12345A] mb-1.5">
                    Mensagem
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-[#1769D2] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center rounded-lg bg-[#1769D2] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#12345A] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {submitting ? 'A enviar...' : 'Enviar mensagem'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
