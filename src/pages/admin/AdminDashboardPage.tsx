import { useEffect, useState } from 'react';
import { BarChart3, Eye, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '../../components/SeoHead.tsx';
import { api, extractApiError } from '../../lib/api.ts';
import { formatDatePt } from '../../lib/formatters.ts';
import { getJobStatusLabel } from '../../shared/constants.ts';
import type { DashboardAnalytics } from '../../types/index.ts';

function SimpleBarChart({
  title,
  items,
  barColor,
}: {
  title: string;
  items: Array<{ label: string; count: number }>;
  barColor: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <h2 className="font-display text-base font-bold text-[#12345A]">{title}</h2>
      <div className="mt-5 space-y-3.5">
        {items.map((item) => {
          const pct = Math.round((item.count / max) * 100);
          return (
            <div key={item.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#12345A] truncate pr-3">{item.label}</span>
                <span className="font-mono text-[#64748B] tabular-nums shrink-0">{item.count}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${pct}%`, backgroundColor: barColor }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const [data, setData] = useState<DashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    api
      .get<{ success: boolean; data: DashboardAnalytics }>('/analytics/dashboard')
      .then((res) => {
        if (mounted) setData(res.data.data);
      })
      .catch((err) => {
        if (mounted) setError(extractApiError(err, 'Erro ao carregar estatísticas.'));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <>
      <SeoHead
        title="Dashboard – Administração Tuavaga.site"
        description="Painel de resumo e estatísticas de oportunidades no Tuavaga.site."
      />

      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#12345A]">
              Visão Geral
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Acompanha o estado das oportunidades publicadas e o alcance no portal.
            </p>
          </div>
          <Link
            to="/admin/vagas/nova"
            className="inline-flex items-center gap-2 rounded-lg bg-[#1769D2] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#12345A] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nova oportunidade
          </Link>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error}
          </div>
        )}

        {/* KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Total de vagas', value: data?.totals.totalJobs ?? 0, accent: 'text-[#12345A]' },
            { label: 'Publicadas', value: data?.totals.publishedJobs ?? 0, accent: 'text-[#16A36A]' },
            { label: 'Rascunhos', value: data?.totals.draftJobs ?? 0, accent: 'text-amber-700' },
            { label: 'Encerradas', value: data?.totals.closedJobs ?? 0, accent: 'text-[#64748B]' },
            { label: 'Visualizações', value: data?.totals.totalViews ?? 0, accent: 'text-[#1769D2]' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-[#64748B]">{stat.label}</p>
              <p className={`mt-2 font-display text-3xl font-bold tabular-nums ${stat.accent}`}>
                {loading ? '—' : stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Gráficos simples quando existirem dados suficientes */}
        {!loading && data && (data.charts.byCategory.length > 0 || data.charts.byProvince.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {data.charts.byCategory.length > 0 && (
              <SimpleBarChart
                title="Oportunidades por categoria"
                items={data.charts.byCategory}
                barColor="#1769D2"
              />
            )}
            {data.charts.byProvince.length > 0 && (
              <SimpleBarChart
                title="Oportunidades por província"
                items={data.charts.byProvince}
                barColor="#16A36A"
              />
            )}
          </div>
        )}

        {/* Tabelas: Vagas recentes & Mais visualizadas */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#12345A]">
                Oportunidades recentes
              </h2>
              <Link to="/admin/vagas" className="text-xs font-semibold text-[#1769D2] hover:underline">
                Gerir todas
              </Link>
            </div>

            {loading ? (
              <div className="p-6 text-sm text-[#64748B]">A carregar...</div>
            ) : data && data.recentJobs.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {data.recentJobs.map((job) => (
                  <div key={job.id} className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50">
                    <div className="min-w-0">
                      <Link
                        to={`/admin/vagas/${job.id}/editar`}
                        className="text-sm font-semibold text-[#12345A] hover:text-[#1769D2] truncate block"
                      >
                        {job.title}
                      </Link>
                      <p className="text-xs text-[#64748B] truncate">
                        {job.organization} · {job.province}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-medium text-[#12345A]">
                        {getJobStatusLabel(job.status)}
                      </span>
                      <p className="text-xs text-[#64748B] tabular-nums">
                        {formatDatePt(job.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-sm text-[#64748B]">
                Ainda não criaste nenhuma oportunidade. Clica em &ldquo;Nova oportunidade&rdquo; para começar.
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#12345A]">
                Vagas mais visualizadas
              </h2>
              <BarChart3 className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
            </div>

            {loading ? (
              <div className="p-6 text-sm text-[#64748B]">A carregar...</div>
            ) : data && data.topViewedJobs.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {data.topViewedJobs.map((job) => (
                  <div key={job.id} className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50">
                    <div className="min-w-0">
                      <Link
                        to={`/admin/vagas/${job.id}/editar`}
                        className="text-sm font-semibold text-[#12345A] hover:text-[#1769D2] truncate block"
                      >
                        {job.title}
                      </Link>
                      <p className="text-xs text-[#64748B] truncate">
                        {job.organization} · {job.categoryName}
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-sm font-mono font-semibold text-[#1769D2] tabular-nums shrink-0">
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      {job.viewsCount}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-sm text-[#64748B]">
                As estatísticas de visualização aparecerão quando as vagas publicadas forem visitadas no portal.
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
