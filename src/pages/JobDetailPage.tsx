import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  MapPin,
  Share2,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { HilltopsAd } from '../components/HilltopsAd.tsx';
import { JobCard } from '../components/JobCard.tsx';
import { JobImage } from '../components/JobImage.tsx';
import { SeoHead } from '../components/SeoHead.tsx';
import { api, extractApiError } from '../lib/api.ts';
import {
  buildFacebookShareUrl,
  buildWhatsappShareUrl,
  formatDatePt,
} from '../lib/formatters.ts';
import { trackApplyClick, trackJobView, trackShare } from '../lib/analytics.ts';
import { getOpportunityTypeLabel, getWorkModeLabel } from '../shared/constants.ts';
import type { PublicJob } from '../types/index.ts';

function renderMultilineParagraphs(text: string) {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <div className="space-y-2.5 text-sm sm:text-base text-slate-700 leading-relaxed">
      {lines.map((line, i) => (
        <p key={i}>{line}</p>
      ))}
    </div>
  );
}

export function JobDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [job, setJob] = useState<PublicJob | null>(null);
  const [related, setRelated] = useState<PublicJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let mounted = true;
    setLoading(true);
    setError(null);

    api
      .get<{ success: boolean; data: { job: PublicJob; related: PublicJob[] } }>(
        `/jobs/${encodeURIComponent(slug)}`
      )
      .then((res) => {
        if (!mounted) return;
        setJob(res.data.data.job);
        setRelated(res.data.data.related || []);
        // Evento de visualização de vaga para GA4
        trackJobView({
          slug: res.data.data.job.slug,
          title: res.data.data.job.title,
          organization: res.data.data.job.organization,
          category: res.data.data.job.category.name,
          province: res.data.data.job.province,
        });
      })
      .catch((err) => {
        if (!mounted) return;
        setError(extractApiError(err, 'Oportunidade não encontrada.'));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

  const jsonLd = useMemo(() => {
    if (!job) return null;
    const pageUrl = typeof window !== 'undefined'
      ? `${window.location.origin}/vagas/${job.slug}`
      : `https://tuavaga.site/vagas/${job.slug}`;
    return {
      '@context': 'https://schema.org',
      '@type': 'JobPosting',
      title: job.title,
      description: job.description,
      url: pageUrl,
      identifier: {
        '@type': 'PropertyValue',
        name: job.organization,
        value: job.slug,
      },
      ...(job.imageUrl ? { image: job.imageUrl } : {}),
      ...(job.publishedAt ? { datePosted: job.publishedAt } : {}),
      ...(job.applicationDeadline ? { validThrough: job.applicationDeadline } : {}),
      employmentType: job.opportunityType,
      hiringOrganization: {
        '@type': 'Organization',
        name: job.organization,
      },
      jobLocation: {
        '@type': 'Place',
        address: {
          '@type': 'PostalAddress',
          addressLocality: job.location,
          addressRegion: job.province,
          addressCountry: 'MZ',
        },
      },
    };
  }, [job]);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      if (job) trackShare({ slug: job.slug, title: job.title }, 'copy');
    } catch {
      // Clipboard API unavailable
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 animate-pulse space-y-6">
        <div className="h-4 w-32 rounded bg-slate-200" />
        <div className="h-64 w-full rounded-xl bg-slate-200" />
        <div className="h-8 w-2/3 rounded bg-slate-200" />
        <div className="h-4 w-1/3 rounded bg-slate-200" />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-20 text-center">
        <SeoHead
          title="Oportunidade não encontrada – Tuavaga.site"
          description="A oportunidade solicitada não está disponível."
        />
        <h1 className="font-display text-2xl font-bold text-[#12345A]">
          Oportunidade indisponível
        </h1>
        <p className="mt-2 text-sm text-[#64748B]">
          {error || 'Esta vaga pode ter sido removida ou o endereço está incorrecto.'}
        </p>
        <Link
          to="/vagas"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#1769D2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#12345A]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar às vagas
        </Link>
      </div>
    );
  }

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  return (
    <>
      <SeoHead
        title={`${job.title} — ${job.organization} | Tuavaga.site`}
        description={`${job.title} na ${job.organization} em ${job.location}, ${job.province}. Consulta os requisitos e candidata-te no Tuavaga.site.`}
        image={job.imageUrl}
        type="article"
        jsonLd={jsonLd}
      />

      <div className="bg-[#EAF3FF]/45 border-b border-slate-200">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8">
          <Link
            to="/vagas"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1769D2] hover:text-[#12345A]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar às oportunidades
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#64748B]">
            <Link to={`/vagas?categoria=${encodeURIComponent(job.category.slug)}`} className="text-[#1769D2] hover:underline">
              {job.category.name}
            </Link>
            <span aria-hidden="true">·</span>
            <span>{getOpportunityTypeLabel(job.opportunityType)}</span>
            <span aria-hidden="true">·</span>
            <span>{getWorkModeLabel(job.workMode)}</span>
            {job.publishedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Publicado em {formatDatePt(job.publishedAt)}</span>
              </>
            )}
          </div>

          <h1 className="mt-3 font-display text-2xl sm:text-4xl font-extrabold text-[#12345A] tracking-tight text-balance">
            {job.title}
          </h1>

          <p className="mt-2 text-lg font-semibold text-slate-700">{job.organization}</p>

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#64748B]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#1769D2]" aria-hidden="true" />
              {job.location}, {job.province}
            </span>
            {job.applicationDeadline && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-4 w-4 text-[#1769D2]" aria-hidden="true" />
                Prazo: {formatDatePt(job.applicationDeadline)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
        {/* Anúncio Hilltops — logo acima do conteúdo da vaga */}
        <HilltopsAd />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Conteúdo principal */}
          <div className="lg:col-span-8 space-y-8">
            <div className="aspect-[16/9] w-full overflow-hidden rounded-xl border border-slate-200 bg-[#EAF3FF]">
              <JobImage
                src={job.imageUrl}
                alt={`${job.title} — ${job.organization}`}
                organization={job.organization}
                className="h-full w-full"
              />
            </div>

            <section className="space-y-3">
              <h2 className="font-display text-xl font-bold text-[#12345A]">
                Descrição da oportunidade
              </h2>
              {renderMultilineParagraphs(job.description)}
            </section>

            <section className="border-t border-slate-200 pt-7 space-y-3">
              <h2 className="font-display text-xl font-bold text-[#12345A]">
                Responsabilidades principais
              </h2>
              {renderMultilineParagraphs(job.responsibilities)}
            </section>

            <section className="border-t border-slate-200 pt-7 space-y-3">
              <h2 className="font-display text-xl font-bold text-[#12345A]">
                Requisitos e perfil pretendido
              </h2>
              {renderMultilineParagraphs(job.requirements)}
            </section>

            {job.requiredDocuments && (
              <section className="border-t border-slate-200 pt-7 space-y-3">
                <h2 className="font-display text-xl font-bold text-[#12345A]">
                  Documentos necessários
                </h2>
                {renderMultilineParagraphs(job.requiredDocuments)}
              </section>
            )}
          </div>

          {/* Barra lateral de candidatura e partilha */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 lg:sticky lg:top-24">
              <div>
                <h3 className="font-display text-base font-bold text-[#12345A]">
                  Resumo da vaga
                </h3>
                <dl className="mt-4 space-y-3 text-sm border-t border-slate-100 pt-4">
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#64748B]">Entidade</dt>
                    <dd className="font-medium text-[#12345A] text-right">{job.organization}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#64748B]">Província</dt>
                    <dd className="font-medium text-[#12345A] text-right">{job.province}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#64748B]">Regime</dt>
                    <dd className="font-medium text-[#12345A] text-right">{getWorkModeLabel(job.workMode)}</dd>
                  </div>
                  {job.salary && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#64748B]">Remuneração</dt>
                      <dd className="font-medium text-[#12345A] text-right tabular-nums">{job.salary}</dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#64748B]">Prazo limite</dt>
                    <dd className="font-medium text-[#12345A] text-right tabular-nums">
                      {job.applicationDeadline ? formatDatePt(job.applicationDeadline) : 'Sem prazo definido'}
                    </dd>
                  </div>
                </dl>
              </div>

              {job.canApply ? (
                <a
                  href={job.applicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackApplyClick({ slug: job.slug, title: job.title, organization: job.organization })}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#16A36A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#148c5b] transition-colors"
                >
                  Candidatar-se agora
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                    <div>
                      <p className="font-semibold">
                        {job.isClosed ? 'Oportunidade encerrada' : 'Prazo de candidatura expirado'}
                      </p>
                      <p className="mt-1 text-xs text-amber-800">
                        Esta oportunidade já não aceita novas candidaturas.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="border-t border-slate-100 pt-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#64748B]">
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Partilhar oportunidade
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <a
                    href={buildWhatsappShareUrl(job.title, job.organization, currentUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackShare({ slug: job.slug, title: job.title }, 'whatsapp')}
                    className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-[#12345A] hover:bg-[#EAF3FF] hover:border-[#1769D2]/40 transition-colors"
                  >
                    WhatsApp
                  </a>
                  <a
                    href={buildFacebookShareUrl(currentUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackShare({ slug: job.slug, title: job.title }, 'facebook')}
                    className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-[#12345A] hover:bg-[#EAF3FF] hover:border-[#1769D2]/40 transition-colors"
                  >
                    Facebook
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-[#12345A] hover:bg-[#EAF3FF] hover:border-[#1769D2]/40 transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#16A36A]" aria-hidden="true" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copiar
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* Oportunidades relacionadas */}
        {related.length > 0 && (
          <section className="mt-16 border-t border-slate-200 pt-12">
            {/* Anúncio Hilltops — antes das vagas relacionadas */}
            <HilltopsAd />
            <h2 className="font-display text-2xl font-bold text-[#12345A]">
              Oportunidades relacionadas
            </h2>
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((item) => (
                <JobCard key={item.id} job={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
