import { useEffect, useState } from 'react';
import { BarChart3, Eye, Plus, AlertCircle, Download, CheckCircle, XCircle, Edit3, TrendingUp, TrendingDown, Minus } from 'lucide-react';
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

function LineChart({
  title,
  data,
}: {
  title: string;
  data: Array<{ date: string; views: number }>;
}) {
  if (data.length === 0) return null;
  
  const max = Math.max(1, ...data.map((d) => d.views));
  const points = data.map((d, i) => {
    const x = (i / (data.length - 1)) * 100;
    const y = 100 - (d.views / max) * 90;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <h2 className="font-display text-base font-bold text-[#12345A] mb-4">{title}</h2>
      <div className="relative h-48">
        <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="none">
          <polyline
            fill="none"
            stroke="#1769D2"
            strokeWidth="2"
            points={points}
            vectorEffect="non-scaling-stroke"
          />
          {data.map((d, i) => {
            const x = (i / (data.length - 1)) * 100;
            const y = 100 - (d.views / max) * 90;
            return (
              <circle
                key={d.date}
                cx={x}
                cy={y}
                r="1.5"
                fill="#1769D2"
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>
        <div className="absolute inset-x-0 -bottom-6 flex justify-between text-[10px] text-[#64748B]">
          <span>{data[0]?.date}</span>
          <span>{data[data.length - 1]?.date}</span>
        </div>
      </div>
    </div>
  );
}

function TrendIndicator({ current, previous }: { current: number; previous: number }) {
  if (previous === 0) return null;
  const change = current - previous;
  const pct = Math.round(Math.abs(change / previous) * 100);
  
  if (change > 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-600">
        <TrendingUp className="h-3 w-3" />
        +{pct}%
      </span>
    );
  } else if (change < 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600">
        <TrendingDown className="h-3 w-3" />
        {pct}%
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#64748B]">
      <Minus className="h-3 w-3" />
      0%
    </span>
  );
}

export function AdminDashboardPage() {
  const [data, setData] = useState<DashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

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

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.get('/analytics/export-csv', { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'text/csv; charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tuavaga-vagas-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(extractApiError(err, 'Erro ao exportar CSV.'));
    } finally {
      setExporting(false);
    }
  };

  const handleQuickAction = async (jobId: string, action: 'publish' | 'close') => {
    if (!confirm(`Tens certeza que queres ${action === 'publish' ? 'publicar' : 'encerrar'} esta vaga?`)) return;
    
    try {
      await api.patch(`/admin/jobs/${jobId}/status`, { status: action === 'publish' ? 'PUBLISHED' : 'CLOSED' });
      // Recarrega os dados
      const res = await api.get<{ success: boolean; data: DashboardAnalytics }>('/analytics/dashboard');
      setData(res.data.data);
    } catch (err) {
      alert(extractApiError(err, 'Erro ao actualizar vaga.'));
    }
  };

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
          <div className="flex items-center gap-3">
            <button
              onClick={handleExportCsv}
              disabled={exporting || loading}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#12345A] hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {exporting ? 'A exportar...' : 'Exportar CSV'}
            </button>
            <Link
              to="/admin/vagas/nova"
              className="inline-flex items-center gap-2 rounded-lg bg-[#1769D2] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#12345A] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nova oportunidade
            </Link>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error}
          </div>
        )}

        {/* Alerta de vagas a expirar */}
        {!loading && data && data.expiring.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-amber-900 text-sm">
                  {data.expiring.length} {data.expiring.length === 1 ? 'vaga prestes' : 'vagas prestes'} a expirar
                </h3>
                <p className="mt-1 text-xs text-amber-800">
                  As seguintes oportunidades têm prazo de candidatura nos próximos 3 dias:
                </p>
                <ul className="mt-3 space-y-2">
                  {data.expiring.map((job) => (
                    <li key={job.id} className="flex items-center justify-between gap-3 text-xs">
                      <Link
                        to={`/admin/vagas/${job.id}/editar`}
                        className="font-medium text-amber-900 hover:text-amber-700 hover:underline truncate"
                      >
                        {job.title}
                      </Link>
                      <span className="text-amber-700 tabular-nums shrink-0">
                        {formatDatePt(job.applicationDeadline)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* KPI Grid expandido */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total de vagas', value: data?.totals.totalJobs ?? 0, accent: 'text-[#12345A]' },
            { label: 'Publicadas', value: data?.totals.publishedJobs ?? 0, accent: 'text-[#16A36A]' },
            { label: 'Rascunhos', value: data?.totals.draftJobs ?? 0, accent: 'text-amber-700' },
            { label: 'Encerradas', value: data?.totals.closedJobs ?? 0, accent: 'text-[#64748B]' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-[#64748B]">{stat.label}</p>
              <p className={`mt-2 font-display text-3xl font-bold tabular-nums ${stat.accent}`}>
                {loading ? '—' : stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Visualizações com tendências */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-[#64748B]">Visualizações totais</p>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#1769D2]">
              {loading ? '—' : data?.totals.totalViews ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-[#64748B]">Hoje vs Ontem</p>
            <div className="mt-2 flex items-baseline gap-2">
              <p className="font-display text-3xl font-bold tabular-nums text-[#1769D2]">
                {loading ? '—' : data?.trends.viewsToday ?? 0}
              </p>
              {!loading && data && (
                <TrendIndicator current={data.trends.viewsToday} previous={data.trends.viewsYesterday} />
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-[#64748B]">Esta semana vs Semana passada</p>
            <div className="mt-2 flex items-baseline gap-2">
              <p className="font-display text-3xl font-bold tabular-nums text-[#1769D2]">
                {loading ? '—' : data?.trends.viewsThisWeek ?? 0}
              </p>
              {!loading && data && (
                <TrendIndicator current={data.trends.viewsThisWeek} previous={data.trends.viewsLastWeek} />
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-[#64748B]">Subscritores push</p>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#1769D2]">
              {loading ? '—' : data?.pushSubscriptions ?? 0}
            </p>
          </div>
        </div>

        {/* Métricas adicionais */}
        {!loading && data && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-[#64748B]">Tempo médio no ar</p>
              <p className="mt-2 font-display text-2xl font-bold text-[#12345A]">
                {data.avgDaysOnAir != null ? `${data.avgDaysOnAir} dias` : 'N/A'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-[#64748B]">Vagas expiradas sem encerrar</p>
              <p className="mt-2 font-display text-2xl font-bold text-amber-700">
                {data.expiredWithoutClose}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-[#64748B]">Prestes a expirar (≤3 dias)</p>
              <p className="mt-2 font-display text-2xl font-bold text-amber-700">
                {data.expiring.length}
              </p>
            </div>
          </div>
        )}

        {/* Gráficos */}
        {!loading && data && (
          <>
            {/* Timeline de visualizações */}
            {data.charts.viewsTimeline.length > 0 && (
              <LineChart title="Visualizações (últimos 14 dias)" data={data.charts.viewsTimeline} />
            )}

            {/* Gráficos de barras */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {data.charts.byCategory.length > 0 && (
                <SimpleBarChart
                  title="Por categoria"
                  items={data.charts.byCategory}
                  barColor="#1769D2"
                />
              )}
              {data.charts.byProvince.length > 0 && (
                <SimpleBarChart
                  title="Por província"
                  items={data.charts.byProvince}
                  barColor="#16A36A"
                />
              )}
              {data.charts.byType.length > 0 && (
                <SimpleBarChart
                  title="Por tipo de oportunidade"
                  items={data.charts.byType}
                  barColor="#F59E0B"
                />
              )}
            </div>
          </>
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
                  <div key={job.id} className="px-6 py-3.5 hover:bg-slate-50 group">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/admin/vagas/${job.id}/editar`}
                          className="text-sm font-semibold text-[#12345A] hover:text-[#1769D2] truncate block"
                        >
                          {job.title}
                        </Link>
                        <p className="text-xs text-[#64748B] truncate">
                          {job.organization} · {job.province}
                        </p>
                        {job.applicationDeadline && (
                          <p className="text-xs text-amber-700 mt-0.5">
                            Prazo: {formatDatePt(job.applicationDeadline)}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-medium text-[#12345A]">
                          {getJobStatusLabel(job.status)}
                        </span>
                        <p className="text-xs text-[#64748B] tabular-nums">
                          {formatDatePt(job.createdAt)}
                        </p>
                        {/* Acções rápidas */}
                        <div className="mt-2 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Link
                            to={`/admin/vagas/${job.id}/editar`}
                            className="text-[#1769D2] hover:text-[#12345A]"
                            title="Editar"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Link>
                          {job.status === 'DRAFT' && (
                            <button
                              onClick={() => handleQuickAction(job.id, 'publish')}
                              className="text-[#16A36A] hover:text-green-700"
                              title="Publicar"
                            >
                              <CheckCircle className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {job.status === 'PUBLISHED' && (
                            <button
                              onClick={() => handleQuickAction(job.id, 'close')}
                              className="text-[#64748B] hover:text-red-600"
                              title="Encerrar"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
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
