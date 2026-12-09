import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, ImagePlus, Trash2, Upload } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { JobImage } from '../../components/JobImage.tsx';
import { SeoHead } from '../../components/SeoHead.tsx';
import { api, extractApiError } from '../../lib/api.ts';
import { toDateInputValue } from '../../lib/formatters.ts';
import {
  JOB_STATUSES,
  MOZAMBIQUE_PROVINCES,
  OPPORTUNITY_TYPES,
  WORK_MODES,
  type JobStatus,
  type OpportunityType,
  type WorkMode,
} from '../../shared/constants.ts';
import type { AdminJob, Category } from '../../types/index.ts';

export function AdminJobFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // All 17 required fields
  const [title, setTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [applicationUrl, setApplicationUrl] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [province, setProvince] = useState<string>(MOZAMBIQUE_PROVINCES[0]);
  const [location, setLocation] = useState('');
  const [opportunityType, setOpportunityType] = useState<OpportunityType>('EMPREGO');
  const [workMode, setWorkMode] = useState<WorkMode>('PRESENCIAL');
  const [salary, setSalary] = useState('');
  const [requirements, setRequirements] = useState('');
  const [responsibilities, setResponsibilities] = useState('');
  const [requiredDocuments, setRequiredDocuments] = useState('');
  const [applicationDeadline, setApplicationDeadline] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [status, setStatus] = useState<JobStatus>('DRAFT');

  useEffect(() => {
    api
      .get<{ success: boolean; data: Category[] }>('/admin/categories')
      .then((res) => {
        const list = res.data.data || [];
        setCategories(list);
        if (!isEdit && list.length > 0) {
          setCategoryId((prev) => prev || list[0].id);
        }
      })
      .catch(() => {
        // Error handled on submit if missing
      });
  }, [isEdit]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .get<{ success: boolean; data: AdminJob }>(`/admin/jobs/${id}`)
      .then((res) => {
        const job = res.data.data;
        setTitle(job.title);
        setOrganization(job.organization);
        setDescription(job.description);
        setImageUrl(job.imageUrl || '');
        setApplicationUrl(job.applicationUrl);
        setCategoryId(job.category.id);
        setProvince(job.province);
        setLocation(job.location);
        setOpportunityType(job.opportunityType);
        setWorkMode(job.workMode);
        setSalary(job.salary || '');
        setRequirements(job.requirements);
        setResponsibilities(job.responsibilities);
        setRequiredDocuments(job.requiredDocuments || '');
        setApplicationDeadline(toDateInputValue(job.applicationDeadline));
        setIsFeatured(job.isFeatured);
        setStatus(job.status);
      })
      .catch((err) => {
        setError(extractApiError(err, 'Não foi possível carregar os dados da oportunidade.'));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id]);

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Formato inválido. Carrega apenas imagens JPG, PNG ou WebP.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('A imagem não pode ultrapassar 5 MB.');
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await api.post<{ success: boolean; data: { url: string } }>('/uploads', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImageUrl(res.data.data.url);
    } catch (err) {
      setError(extractApiError(err, 'Erro ao carregar a imagem.'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function submitWithStatus(overrideStatus?: JobStatus) {
    setError(null);
    const targetStatus = overrideStatus || status;

    if (!title.trim() || !organization.trim() || !applicationUrl.trim()) {
      setError('Preenche o título, a instituição e o link oficial de candidatura.');
      return;
    }

    setSubmitting(true);
    const payload = {
      title: title.trim(),
      organization: organization.trim(),
      description: description.trim(),
      imageUrl: imageUrl.trim() || null,
      applicationUrl: applicationUrl.trim(),
      categoryId,
      province,
      location: location.trim(),
      opportunityType,
      workMode,
      salary: salary.trim() || null,
      requirements: requirements.trim(),
      responsibilities: responsibilities.trim(),
      requiredDocuments: requiredDocuments.trim() || null,
      applicationDeadline: applicationDeadline.trim() || null,
      isFeatured,
      status: targetStatus,
    };

    try {
      if (isEdit && id) {
        await api.put(`/admin/jobs/${id}`, payload);
      } else {
        await api.post('/admin/jobs', payload);
      }
      navigate('/admin/vagas', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Erro ao guardar a oportunidade. Verifica os campos.'));
    } finally {
      setSubmitting(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    submitWithStatus();
  }

  if (loading) {
    return (
      <div className="p-8 text-sm text-[#64748B]">
        A carregar formulário da oportunidade...
      </div>
    );
  }

  return (
    <>
      <SeoHead
        title={`${isEdit ? 'Editar' : 'Nova'} Oportunidade – Administração Tuavaga.site`}
        description="Publicação e edição de oportunidades profissionais."
      />

      <div className="max-w-4xl space-y-6">
        <div>
          <Link
            to="/admin/vagas"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1769D2] hover:text-[#12345A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Voltar às oportunidades
          </Link>
          <h1 className="mt-2 font-display text-2xl font-bold text-[#12345A]">
            {isEdit ? 'Editar oportunidade' : 'Publicar nova oportunidade'}
          </h1>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="space-y-6">
          {/* Bloco 1: Identificação */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#12345A] border-b border-slate-100 pb-3">
              Informação principal
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="job-title" className="block text-xs font-medium text-[#12345A] mb-1.5">
                  1. Título da oportunidade *
                </label>
                <input
                  id="job-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: Engenheiro de Software Sénior"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="job-org" className="block text-xs font-medium text-[#12345A] mb-1.5">
                  2. Instituição / Empresa *
                </label>
                <input
                  id="job-org"
                  type="text"
                  required
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Ex.: Banco Comercial de Moçambique"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="job-desc" className="block text-xs font-medium text-[#12345A] mb-1.5">
                3. Descrição completa *
              </label>
              <textarea
                id="job-desc"
                rows={5}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreve o enquadramento da vaga, missão e objectivos da função..."
                className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-[#1769D2] focus:outline-none"
              />
            </div>

            {/* 4. Imagem ou logótipo */}
            <div className="space-y-3">
              <label className="block text-xs font-medium text-[#12345A]">
                4. Imagem de capa ou logótipo
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-4 aspect-[16/9] rounded-lg overflow-hidden border border-slate-200 bg-[#EAF3FF]">
                  <JobImage
                    src={imageUrl || null}
                    alt={title || 'Pré-visualização da imagem'}
                    organization={organization || 'Tuavaga.site'}
                    className="h-full w-full"
                  />
                </div>
                <div className="sm:col-span-8 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#12345A] hover:bg-slate-50 cursor-pointer">
                      {uploading ? (
                        <>
                          <Upload className="h-4 w-4 animate-bounce" />
                          A carregar imagem...
                        </>
                      ) : (
                        <>
                          <ImagePlus className="h-4 w-4 text-[#1769D2]" />
                          Carregar imagem (JPG, PNG, WebP)
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleImageUpload}
                        disabled={uploading}
                        className="sr-only"
                      />
                    </label>
                    {imageUrl && (
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remover
                      </button>
                    )}
                  </div>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Ou cola um URL de imagem https://..."
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs focus:border-[#1769D2] focus:outline-none"
                  />
                  <p className="text-[11px] text-[#64748B]">
                    Tamanho máximo: 5 MB. Enviado de forma segura para o Neon Storage / servidor de imagens.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="job-app-url" className="block text-xs font-medium text-[#12345A] mb-1.5">
                5. Link oficial de candidatura *
              </label>
              <input
                id="job-app-url"
                type="url"
                required
                value={applicationUrl}
                onChange={(e) => setApplicationUrl(e.target.value)}
                placeholder="https://empresa.co.mz/carreiras/vaga"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#1769D2] focus:outline-none"
              />
            </div>
          </div>

          {/* Bloco 2: Classificação e Localização */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#12345A] border-b border-slate-100 pb-3">
              Classificação e localização
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="job-category" className="block text-xs font-medium text-[#12345A] mb-1.5">
                  6. Categoria *
                </label>
                <select
                  id="job-category"
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="job-province" className="block text-xs font-medium text-[#12345A] mb-1.5">
                  7. Província *
                </label>
                <select
                  id="job-province"
                  required
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                >
                  {MOZAMBIQUE_PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="job-location" className="block text-xs font-medium text-[#12345A] mb-1.5">
                  8. Localização (Cidade/Distrito) *
                </label>
                <input
                  id="job-location"
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Ex.: Polana Cimento, Maputo"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="job-type" className="block text-xs font-medium text-[#12345A] mb-1.5">
                  9. Tipo de oportunidade *
                </label>
                <select
                  id="job-type"
                  value={opportunityType}
                  onChange={(e) => setOpportunityType(e.target.value as OpportunityType)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                >
                  {OPPORTUNITY_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="job-mode" className="block text-xs font-medium text-[#12345A] mb-1.5">
                  10. Regime de trabalho *
                </label>
                <select
                  id="job-mode"
                  value={workMode}
                  onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                >
                  {WORK_MODES.map((w) => (
                    <option key={w.value} value={w.value}>
                      {w.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="job-salary" className="block text-xs font-medium text-[#12345A] mb-1.5">
                  11. Salário (opcional)
                </label>
                <input
                  id="job-salary"
                  type="text"
                  value={salary}
                  onChange={(e) => setSalary(e.target.value)}
                  placeholder="Ex.: 45.000 MZN – 65.000 MZN"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Bloco 3: Requisitos e Responsabilidades */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#12345A] border-b border-slate-100 pb-3">
              Perfil, responsabilidades e prazos
            </h2>

            <div>
              <label htmlFor="job-req" className="block text-xs font-medium text-[#12345A] mb-1.5">
                12. Requisitos *
              </label>
              <textarea
                id="job-req"
                rows={4}
                required
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="Lista as qualificações académicas, experiência e competências exigidas..."
                className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-[#1769D2] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="job-resp" className="block text-xs font-medium text-[#12345A] mb-1.5">
                13. Responsabilidades *
              </label>
              <textarea
                id="job-resp"
                rows={4}
                required
                value={responsibilities}
                onChange={(e) => setResponsibilities(e.target.value)}
                placeholder="Indica as principais tarefas e responsabilidades do cargo..."
                className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-[#1769D2] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="job-docs" className="block text-xs font-medium text-[#12345A] mb-1.5">
                14. Documentos necessários (opcional)
              </label>
              <textarea
                id="job-docs"
                rows={3}
                value={requiredDocuments}
                onChange={(e) => setRequiredDocuments(e.target.value)}
                placeholder="Ex.: Curriculum Vitae actualizado, Carta de apresentação, Certificados..."
                className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-[#1769D2] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end pt-2">
              <div>
                <label htmlFor="job-deadline" className="block text-xs font-medium text-[#12345A] mb-1.5">
                  15. Data de encerramento
                </label>
                <input
                  id="job-deadline"
                  type="date"
                  value={applicationDeadline}
                  onChange={(e) => setApplicationDeadline(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="job-status" className="block text-xs font-medium text-[#12345A] mb-1.5">
                  17. Estado da publicação
                </label>
                <select
                  id="job-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as JobStatus)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-[#1769D2] focus:outline-none"
                >
                  {JOB_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2.5 h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-[#1769D2]"
                />
                <span className="text-xs font-semibold text-[#12345A]">
                  16. Vaga em destaque
                </span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <Link
              to="/admin/vagas"
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-[#12345A] hover:bg-slate-50"
            >
              Cancelar
            </Link>
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitWithStatus('DRAFT')}
              className="rounded-lg border border-[#1769D2] bg-white px-5 py-2.5 text-sm font-semibold text-[#1769D2] hover:bg-[#EAF3FF] disabled:opacity-50 cursor-pointer"
            >
              Guardar como rascunho
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitWithStatus('PUBLISHED')}
              className="rounded-lg bg-[#1769D2] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#12345A] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'A guardar...' : isEdit ? 'Guardar e publicar' : 'Publicar imediatamente'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
