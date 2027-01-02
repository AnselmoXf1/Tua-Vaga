import { FormEvent, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { HilltopsAd } from '../components/HilltopsAd.tsx';
import { JobCard } from '../components/JobCard.tsx';
import { SeoHead } from '../components/SeoHead.tsx';
import { SkeletonCard } from '../components/SkeletonCard.tsx';
import { api, extractApiError } from '../lib/api.ts';
import { trackSearch } from '../lib/analytics.ts';
import { MOZAMBIQUE_PROVINCES, OPPORTUNITY_TYPES } from '../shared/constants.ts';
import type { Category, Pagination, PublicJob } from '../types/index.ts';

export function JobsListPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get('search') || '';
  const province = searchParams.get('provincia') || '';
  const category = searchParams.get('categoria') || '';
  const opportunityType = searchParams.get('tipo') || '';
  const sort = searchParams.get('ordem') || 'recentes';
  const page = Math.max(1, Number(searchParams.get('pagina') || 1));

  const [searchInput, setSearchInput] = useState(search);
  const [categories, setCategories] = useState<Category[]>([]);
  const [jobs, setJobs] = useState<PublicJob[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    api
      .get<{ success: boolean; data: Category[] }>('/categories')
      .then((res) => setCategories(res.data.data || []))
      .catch(() => {
        // Categories fallback handled quietly
      });
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);

    api
      .get<{
        success: boolean;
        data: { items: PublicJob[]; pagination: Pagination };
      }>('/jobs', {
        params: {
          search: search || undefined,
          province: province || undefined,
          category: category || undefined,
          opportunityType: opportunityType || undefined,
          sort,
          page,
          limit: 12,
        },
      })
      .then((res) => {
        if (!mounted) return;
        setJobs(res.data.data.items || []);
        setPagination(res.data.data.pagination);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(extractApiError(err, 'Erro ao carregar a lista de vagas.'));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [search, province, category, opportunityType, sort, page]);

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== 'pagina') {
      next.delete('pagina');
    }
    setSearchParams(next);
  }

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const term = searchInput.trim();
    if (term) trackSearch(term);
    updateParam('search', term);
  }

  function clearFilters() {
    setSearchInput('');
    setSearchParams({});
  }

  const hasActiveFilters = Boolean(search || province || category || opportunityType || sort !== 'recentes');

  return (
    <>
      <SeoHead
        title="Vagas de Emprego e Oportunidades em Moçambique – Tuavaga.site"
        description="Pesquisa e filtra vagas de emprego, estágios, bolsas e consultorias por província e área profissional em Moçambique."
      />

      <div className="bg-[#EAF3FF]/50 border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#12345A] tracking-tight">
            Oportunidades em Moçambique
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#64748B] max-w-2xl">
            Pesquisa por título ou instituição e combina filtros de província, categoria e tipo de oportunidade.
          </p>

          {/* Barra de pesquisa e filtros */}
          <form onSubmit={handleSearchSubmit} className="mt-6 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Pesquisar por título, cargo ou instituição..."
                  aria-label="Pesquisar por título, cargo ou instituição"
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-[#12345A] placeholder:text-[#64748B] focus:border-[#1769D2] focus:outline-none focus:ring-2 focus:ring-[#1769D2]/20"
                />
              </div>
              <button
                type="submit"
                className="h-11 rounded-lg bg-[#1769D2] px-6 text-sm font-semibold text-white hover:bg-[#12345A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Pesquisar
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label htmlFor="filter-province" className="block text-xs font-medium text-[#64748B] mb-1">
                  Província
                </label>
                <select
                  id="filter-province"
                  value={province}
                  onChange={(e) => updateParam('provincia', e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#12345A] focus:border-[#1769D2] focus:outline-none"
                >
                  <option value="">Todas as províncias</option>
                  {MOZAMBIQUE_PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="filter-category" className="block text-xs font-medium text-[#64748B] mb-1">
                  Categoria
                </label>
                <select
                  id="filter-category"
                  value={category}
                  onChange={(e) => updateParam('categoria', e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#12345A] focus:border-[#1769D2] focus:outline-none"
                >
                  <option value="">Todas as categorias</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="filter-type" className="block text-xs font-medium text-[#64748B] mb-1">
                  Tipo de oportunidade
                </label>
                <select
                  id="filter-type"
                  value={opportunityType}
                  onChange={(e) => updateParam('tipo', e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#12345A] focus:border-[#1769D2] focus:outline-none"
                >
                  <option value="">Todos os tipos</option>
                  {OPPORTUNITY_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="filter-sort" className="block text-xs font-medium text-[#64748B] mb-1">
                  Ordenar por
                </label>
                <select
                  id="filter-sort"
                  value={sort}
                  onChange={(e) => updateParam('ordem', e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#12345A] focus:border-[#1769D2] focus:outline-none"
                >
                  <option value="recentes">Mais recentes</option>
                  <option value="antigas">Mais antigas</option>
                  <option value="prazo">Prazo de candidatura</option>
                </select>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Resultados */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
        {/* Anúncio Hilltops — topo dos resultados, primeira coisa vista */}
        <HilltopsAd />

        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="flex items-center gap-2 text-sm text-[#64748B]">
            <SlidersHorizontal className="h-4 w-4 text-[#1769D2]" aria-hidden="true" />
            <span className="tabular-nums">
              {loading
                ? 'A procurar oportunidades...'
                : `${pagination.total} oportunidade(s) encontrada(s)`}
            </span>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1769D2] hover:text-[#12345A] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Limpar filtros
            </button>
          )}
        </div>

        {error && (
          <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-red-800">{error}</p>
            <button
              type="button"
              onClick={() => updateParam('pagina', String(page))}
              className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {loading ? (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <SkeletonCard key={idx} />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="mt-10 rounded-xl border border-slate-200 bg-slate-50/70 p-12 text-center">
            <h2 className="font-display text-xl font-bold text-[#12345A]">
              Nenhuma oportunidade encontrada
            </h2>
            <p className="mt-2 text-sm text-[#64748B] max-w-md mx-auto">
              Não encontrámos vagas correspondentes aos critérios seleccionados. Experimenta remover alguns filtros ou pesquisar por outro termo.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-6 inline-flex items-center justify-center rounded-lg bg-[#1769D2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#12345A] transition-colors cursor-pointer"
              >
                Mostrar todas as vagas
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <nav
                className="mt-12 flex items-center justify-between border-t border-slate-200 pt-6"
                aria-label="Paginação de resultados"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => updateParam('pagina', String(page - 1))}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#12345A] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Anterior
                </button>

                <span className="text-sm text-[#64748B] tabular-nums">
                  Página {pagination.page} de {pagination.totalPages}
                </span>

                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => updateParam('pagina', String(page + 1))}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#12345A] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Seguinte
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </>
  );
}
