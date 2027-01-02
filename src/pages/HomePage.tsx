import { FormEvent, useEffect, useState } from 'react';
import { ArrowRight, Briefcase, Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { HilltopsAd } from '../components/HilltopsAd.tsx';
import { JobCard } from '../components/JobCard.tsx';
import { SeoHead } from '../components/SeoHead.tsx';
import { SkeletonCard } from '../components/SkeletonCard.tsx';
import { api, extractApiError } from '../lib/api.ts';
import type { Category, PublicJob } from '../types/index.ts';

export function HomePage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredJobs, setFeaturedJobs] = useState<PublicJob[]>([]);
  const [recentJobs, setRecentJobs] = useState<PublicJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);

    Promise.all([
      api.get<{ success: boolean; data: Category[] }>('/categories'),
      api.get<{ success: boolean; data: { items: PublicJob[] } }>('/jobs?featured=true&limit=3'),
      api.get<{ success: boolean; data: { items: PublicJob[] } }>('/jobs?limit=6'),
    ])
      .then(([catRes, featRes, recRes]) => {
        if (!mounted) return;
        setCategories(catRes.data.data || []);
        setFeaturedJobs(featRes.data.data.items || []);
        setRecentJobs(recRes.data.data.items || []);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(extractApiError(err, 'Não foi possível carregar as oportunidades.'));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (trimmed) {
      navigate(`/vagas?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/vagas');
    }
  }

  return (
    <>
      <SeoHead
        title="Tuavaga.site – Oportunidades de Emprego em Moçambique"
        description="Descobre vagas de emprego, estágios e oportunidades profissionais em Moçambique no portal Tuavaga.site."
      />

      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-[#EAF3FF]/60 to-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-sm font-semibold text-[#1769D2] tracking-tight">
                Portal de Oportunidades Profissionais em Moçambique
              </p>

              <h1 className="mt-3 font-display text-[clamp(2.15rem,4vw,3.35rem)] font-extrabold leading-[1.1] tracking-tight text-[#12345A] text-balance">
                Encontra a oportunidade certa para o teu futuro.
              </h1>

              <p className="mt-4 text-base sm:text-lg text-[#64748B] leading-relaxed max-w-xl">
                Descobre vagas de emprego, estágios e oportunidades profissionais em Moçambique.
              </p>

              <form
                onSubmit={handleSearchSubmit}
                className="mt-8 flex flex-col sm:flex-row gap-3 max-w-2xl"
                role="search"
                aria-label="Pesquisar oportunidades"
              >
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Pesquisar por cargo, área ou instituição..."
                    aria-label="Pesquisar por cargo, área ou instituição"
                    className="h-12 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-[#12345A] placeholder:text-[#64748B] focus:border-[#1769D2] focus:outline-none focus:ring-2 focus:ring-[#1769D2]/20"
                  />
                </div>
                <button
                  type="submit"
                  className="h-12 inline-flex items-center justify-center gap-2 rounded-lg bg-[#1769D2] px-6 text-sm font-semibold text-white hover:bg-[#12345A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Explorar oportunidades
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#64748B]">
                <span>Acesso livre sem necessidade de registo</span>
                <span aria-hidden="true">·</span>
                <span>Candidatura directa nas entidades empregadoras</span>
                <span aria-hidden="true">·</span>
                <span>Cobertura nacional em todas as províncias</span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="h-full min-h-[260px] lg:min-h-[380px] rounded-xl overflow-hidden border border-slate-200 bg-[#EAF3FF]">
                <img
                  src="/src/assets/images/hero_mozambique_workspace_1796806691229.jpg"
                  alt="Profissionais moçambicanos em ambiente corporativo moderno"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Anúncio Hilltops — após hero, alta visibilidade */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-6">
        <HilltopsAd />
      </div>

      {/* Categorias Profissionais */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#12345A] tracking-tight">
              Categorias profissionais
            </h2>
            <p className="mt-1.5 text-sm text-[#64748B]">
              Explora oportunidades organizadas pelos principais sectores de actividade em Moçambique.
            </p>
          </div>
          <Link
            to="/vagas"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1769D2] hover:text-[#12345A] whitespace-nowrap shrink-0"
          >
            Ver todas as áreas
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/vagas?categoria=${encodeURIComponent(cat.slug)}`}
              className="group rounded-xl border border-slate-200 bg-white p-5 hover:border-[#1769D2] hover:bg-[#EAF3FF]/30 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-base font-bold text-[#12345A] group-hover:text-[#1769D2] transition-colors">
                  {cat.name}
                </h3>
                <span className="text-xs font-mono font-medium text-[#64748B] tabular-nums shrink-0">
                  {cat.jobCount}
                </span>
              </div>
              {cat.description && (
                <p className="mt-2 text-xs text-[#64748B] line-clamp-2 leading-relaxed">
                  {cat.description}
                </p>
              )}
            </Link>
          ))}
        </div>
      </section>

      {/* Vagas em Destaque */}
      {(loading || featuredJobs.length > 0) && (
        <section className="bg-[#EAF3FF]/45 border-y border-slate-200 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#12345A] tracking-tight">
                  Vagas em destaque
                </h2>
                <p className="mt-1.5 text-sm text-[#64748B]">
                  Oportunidades seleccionadas com prioridade de recrutamento.
                </p>
              </div>
              <Link
                to="/vagas"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1769D2] hover:text-[#12345A] whitespace-nowrap shrink-0"
              >
                Explorar listagem completa
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {loading
                ? Array.from({ length: 3 }).map((_, idx) => <SkeletonCard key={idx} />)
                : featuredJobs.map((job) => <JobCard key={job.id} job={job} />)}
            </div>
          </div>
        </section>
      )}

      {/* Oportunidades Recentes */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
        {/* Anúncio Hilltops — entre destaque e recentes */}
        <HilltopsAd />
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#12345A] tracking-tight">
              Oportunidades recentes
            </h2>
            <p className="mt-1.5 text-sm text-[#64748B]">
              As publicações mais recentes verificadas e disponibilizadas no portal.
            </p>
          </div>
          <Link
            to="/vagas"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1769D2] hover:text-[#12345A] whitespace-nowrap shrink-0"
          >
            Ver todas as vagas
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {error && (
          <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <SkeletonCard key={idx} />
            ))}
          </div>
        ) : recentJobs.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentJobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50/70 p-10 text-center">
            <Briefcase className="mx-auto h-9 w-9 text-[#64748B]" aria-hidden="true" />
            <h3 className="mt-3 font-display text-lg font-bold text-[#12345A]">
              Ainda não existem oportunidades publicadas
            </h3>
            <p className="mt-1.5 text-sm text-[#64748B] max-w-md mx-auto">
              As vagas publicadas pela equipa administrativa do Tuavaga.site aparecerão automaticamente nesta secção assim que forem disponibilizadas.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/vagas"
                className="inline-flex items-center justify-center rounded-lg bg-[#1769D2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#12345A] transition-colors"
              >
                Ir para a página de vagas
              </Link>
              <Link
                to="/sobre"
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#12345A] hover:bg-slate-50 transition-colors"
              >
                Saber como funciona
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Como funciona */}
      <section className="border-t border-slate-200 bg-slate-50/70 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#12345A] tracking-tight">
              Como funciona o Tuavaga.site
            </h2>
            <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
              Sem criação de contas obrigatórias nem formulários demorados. Um processo directo entre o candidato e a entidade recrutadora.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="border-t border-slate-300 pt-5">
              <span className="font-mono text-xs font-semibold text-[#1769D2]">01.</span>
              <h3 className="mt-2 font-display text-lg font-bold text-[#12345A]">
                Pesquisa e filtra por província
              </h3>
              <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
                Encontra oportunidades em Maputo, Sofala, Nampula, Tete, Cabo Delgado ou regimes remotos filtrando por área profissional e tipo de vaga.
              </p>
            </div>

            <div className="border-t border-slate-300 pt-5">
              <span className="font-mono text-xs font-semibold text-[#1769D2]">02.</span>
              <h3 className="mt-2 font-display text-lg font-bold text-[#12345A]">
                Consulta todos os requisitos
              </h3>
              <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
                Revisa responsabilidades, perfil pretendido, documentos necessários e prazo limite de submissão antes de iniciar a candidatura.
              </p>
            </div>

            <div className="border-t border-slate-300 pt-5">
              <span className="font-mono text-xs font-semibold text-[#1769D2]">03.</span>
              <h3 className="mt-2 font-display text-lg font-bold text-[#12345A]">
                Candidata-te no canal oficial
              </h3>
              <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
                Clica em Candidatar-se agora para aceder directamente ao portal ou endereço oficial indicado pela instituição empregadora.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-16">
        <div className="rounded-2xl bg-[#12345A] px-6 py-12 sm:px-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              Pronto para dar o próximo passo na tua carreira profissional?
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-300">
              Consulta todas as oportunidades activas publicadas para Moçambique e filtra conforme o teu perfil.
            </p>
          </div>
          <Link
            to="/vagas"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#16A36A] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#148c5b] transition-colors whitespace-nowrap shrink-0"
          >
            Explorar todas as vagas
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}
