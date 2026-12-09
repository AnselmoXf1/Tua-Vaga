import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Edit,
  Eye,
  FileText,
  Lock,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { JobImage } from '../../components/JobImage.tsx';
import { SeoHead } from '../../components/SeoHead.tsx';
import { api, extractApiError } from '../../lib/api.ts';
import { formatDatePt } from '../../lib/formatters.ts';
import { getJobStatusLabel, JOB_STATUSES, type JobStatus } from '../../shared/constants.ts';
import type { AdminJob, Pagination } from '../../types/index.ts';

function StatusLabel({ status }: { status: JobStatus }) {
  const styles: Record<JobStatus, string> = {
    PUBLISHED: 'text-[#16A36A]',
    DRAFT: 'text-amber-700',
    CLOSED: 'text-slate-600',
    ARCHIVED: 'text-slate-400',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${styles[status]}`}>
      {status === 'PUBLISHED' && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
      {status === 'DRAFT' && <FileText className="h-3.5 w-3.5" aria-hidden="true" />}
      {status === 'CLOSED' && <Lock className="h-3.5 w-3.5" aria-hidden="true" />}
      {status === 'ARCHIVED' && <Archive className="h-3.5 w-3.5" aria-hidden="true" />}
      {getJobStatusLabel(status)}
    </span>
  );
}

export function AdminJobsPage() {
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminJob | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadJobs = useCallback(() => {
    setLoading(true);
    setError(null);
    api
      .get<{ success: boolean; data: { items: AdminJob[]; pagination: Pagination } }>('/admin/jobs', {
        params: {
          search: search || undefined,
          status: statusFilter || undefined,
          page,
          limit: 20,
        },
      })
      .then((res) => {
        setJobs(res.data.data.items || []);
        setPagination(res.data.data.pagination);
      })
      .catch((err) => {
        setError(extractApiError(err, 'Erro ao carregar as oportunidades.'));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [search, statusFilter, page]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function handleStatusChange(job: AdminJob, nextStatus: JobStatus) {
    setBusyId(job.id);
    setError(null);
    setFeedback(null);
    try {
      await api.patch(`/admin/jobs/${job.id}/status`, { status: nextStatus });
      setFeedback(`Estado da vaga "${job.title}" actualizado para ${getJobStatusLabel(nextStatus)}.`);
      loadJobs();
    } catch (err) {
      setError(extractApiError(err, 'Não foi possível alterar o estado da oportunidade.'));
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setError(null);
    setFeedback(null);
    try {
      await api.delete(`/admin/jobs/${deleteTarget.id}`);
      setFeedback(`Oportunidade "${deleteTarget.title}" eliminada com sucesso.`);
      setDeleteTarget(null);
      loadJobs();
    } catch (err) {
      setError(extractApiError(err, 'Não foi possível eliminar a oportunidade.'));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <SeoHead
        title="Gerir Oportunidades – Administração Tuavaga.site"
        description="Gestão completa de vagas de emprego e oportunidades."
      />

      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#12345A]">
              Gestão de Oportunidades
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Cria, publica, encerra ou edita todas as vagas do portal.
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

        {/* Filtros */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <form onSubmit={handleSearch} className="flex flex-1 gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Pesquisar por título ou instituição..."
                className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm focus:border-[#1769D2] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-[#12345A] hover:bg-slate-50 cursor-pointer"
            >
              Filtrar
            </button>
          </form>

          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            aria-label="Filtrar por estado"
            className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#12345A] focus:border-[#1769D2] focus:outline-none"
          >
            <option value="">Todos os estados</option>
            {JOB_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {feedback && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            {feedback}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {/* Tabela */}
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-[#64748B]">
                  <th className="py-3 px-4">Oportunidade</th>
                  <th className="py-3 px-4">Categoria</th>
                  <th className="py-3 px-4">Localização</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4">Publicação</th>
                  <th className="py-3 px-4 text-right">Vistas</th>
                  <th className="py-3 px-4 text-right">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[#64748B]">
                      A carregar oportunidades...
                    </td>
                  </tr>
                ) : jobs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-[#64748B]">
                      Nenhuma oportunidade encontrada com estes filtros.
                    </td>
                  </tr>
                ) : (
                  jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-14 rounded-md overflow-hidden border border-slate-200 shrink-0 bg-[#EAF3FF]">
                            <JobImage
                              src={job.imageUrl}
                              alt={job.title}
                              organization={job.organization}
                              className="h-full w-full"
                            />
                          </div>
                          <div className="min-w-0 max-w-xs">
                            <p className="font-semibold text-[#12345A] truncate">{job.title}</p>
                            <p className="text-xs text-[#64748B] truncate">{job.organization}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {job.category.name}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {job.location}, {job.province}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusLabel status={job.status} />
                      </td>
                      <td className="py-3 px-4 text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                        {formatDatePt(job.publishedAt || job.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-[#12345A] tabular-nums">
                        {job.viewsCount}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {(job.status === 'PUBLISHED' || job.status === 'CLOSED') && (
                            <Link
                              to={`/vagas/${job.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Visualizar no portal"
                              className="p-1.5 rounded-md text-[#64748B] hover:text-[#1769D2] hover:bg-[#EAF3FF]"
                            >
                              <Eye className="h-4 w-4" />
                            </Link>
                          )}
                          <Link
                            to={`/admin/vagas/${job.id}/editar`}
                            title="Editar"
                            className="p-1.5 rounded-md text-[#64748B] hover:text-[#1769D2] hover:bg-[#EAF3FF]"
                          >
                            <Edit className="h-4 w-4" />
                          </Link>

                          {job.status !== 'PUBLISHED' ? (
                            <button
                              type="button"
                              disabled={busyId === job.id}
                              onClick={() => handleStatusChange(job, 'PUBLISHED')}
                              className="px-2 py-1 rounded text-xs font-medium text-[#16A36A] hover:bg-emerald-50 cursor-pointer"
                            >
                              Publicar
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === job.id}
                              onClick={() => handleStatusChange(job, 'DRAFT')}
                              className="px-2 py-1 rounded text-xs font-medium text-amber-700 hover:bg-amber-50 cursor-pointer"
                            >
                              Despublicar
                            </button>
                          )}

                          {job.status !== 'CLOSED' && (
                            <button
                              type="button"
                              disabled={busyId === job.id}
                              onClick={() => handleStatusChange(job, 'CLOSED')}
                              className="px-2 py-1 rounded text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                              Encerrar
                            </button>
                          )}

                          {job.status !== 'ARCHIVED' && (
                            <button
                              type="button"
                              disabled={busyId === job.id}
                              onClick={() => handleStatusChange(job, 'ARCHIVED')}
                              className="px-2 py-1 rounded text-xs font-medium text-slate-500 hover:bg-slate-100 cursor-pointer"
                            >
                              Arquivar
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={busyId === job.id}
                            onClick={() => setDeleteTarget(job)}
                            title="Eliminar"
                            className="p-1.5 rounded-md text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-[#64748B]">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 rounded border border-slate-300 bg-white text-[#12345A] disabled:opacity-40 cursor-pointer"
              >
                Anterior
              </button>
              <span className="tabular-nums">
                Página {pagination.page} de {pagination.totalPages} ({pagination.total} registos)
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded border border-slate-300 bg-white text-[#12345A] disabled:opacity-40 cursor-pointer"
              >
                Seguinte
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modal de confirmação antes de eliminar */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#12345A]">
              Confirmar eliminação
            </h2>
            <p className="text-sm text-[#64748B]">
              Tens a certeza que pretendes eliminar permanentemente a oportunidade{' '}
              <strong className="text-[#12345A]">{deleteTarget.title}</strong> ({deleteTarget.organization})? Esta acção não pode ser desfeita.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-[#12345A] hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={confirmDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
              >
                {busyId === deleteTarget.id ? 'A eliminar...' : 'Eliminar definitivamente'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
