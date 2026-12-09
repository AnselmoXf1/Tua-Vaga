import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Edit, Plus, Trash2 } from 'lucide-react';
import { SeoHead } from '../../components/SeoHead.tsx';
import { api, extractApiError } from '../../lib/api.ts';
import type { Category } from '../../types/index.ts';

export function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const loadCategories = useCallback(() => {
    setLoading(true);
    api
      .get<{ success: boolean; data: Category[] }>('/admin/categories')
      .then((res) => setCategories(res.data.data || []))
      .catch((err) => setError(extractApiError(err, 'Erro ao carregar categorias.')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  function resetForm() {
    setEditingId(null);
    setName('');
    setDescription('');
    setIsActive(true);
  }

  function startEdit(cat: Category) {
    setEditingId(cat.id);
    setName(cat.name);
    setDescription(cat.description || '');
    setIsActive(cat.isActive);
    setError(null);
    setFeedback(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);

    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        isActive,
      };
      if (editingId) {
        await api.put(`/admin/categories/${editingId}`, payload);
        setFeedback('Categoria actualizada com sucesso.');
      } else {
        await api.post('/admin/categories', payload);
        setFeedback('Nova categoria criada com sucesso.');
      }
      resetForm();
      loadCategories();
    } catch (err) {
      setError(extractApiError(err, 'Não foi possível guardar a categoria.'));
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setError(null);
    setFeedback(null);
    try {
      await api.delete(`/admin/categories/${deleteTarget.id}`);
      setFeedback(`Categoria "${deleteTarget.name}" eliminada.`);
      setDeleteTarget(null);
      loadCategories();
    } catch (err) {
      setError(extractApiError(err, 'Não foi possível eliminar a categoria.'));
      setDeleteTarget(null);
    }
  }

  return (
    <>
      <SeoHead
        title="Gerir Categorias – Administração Tuavaga.site"
        description="Gestão das categorias profissionais do Tuavaga.site."
      />

      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#12345A]">
            Categorias Profissionais
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Adiciona, edita ou desactiva áreas profissionais. Categorias associadas a vagas não podem ser eliminadas sem reatribuição.
          </p>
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Formulário */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <h2 className="font-display text-base font-bold text-[#12345A]">
              {editingId ? 'Editar categoria' : 'Nova categoria'}
            </h2>

            <div>
              <label htmlFor="cat-name" className="block text-xs font-medium text-[#12345A] mb-1.5">
                Nome da categoria *
              </label>
              <input
                id="cat-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Energia e Recursos Naturais"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#1769D2] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cat-desc" className="block text-xs font-medium text-[#12345A] mb-1.5">
                Descrição
              </label>
              <textarea
                id="cat-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-[#1769D2] focus:outline-none"
              />
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-[#1769D2]"
              />
              <span className="text-xs font-medium text-[#12345A]">Categoria activa no portal</span>
            </label>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1769D2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#12345A] disabled:opacity-50 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                {saving ? 'A guardar...' : editingId ? 'Actualizar' : 'Criar categoria'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-[#12345A] hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          {/* Tabela */}
          <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-[#64748B]">
                    <th className="py-3 px-4">Nome</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4 text-right">Vagas</th>
                    <th className="py-3 px-4 text-right">Acções</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-[#64748B]">
                        A carregar categorias...
                      </td>
                    </tr>
                  ) : (
                    categories.map((cat) => (
                      <tr key={cat.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#12345A]">{cat.name}</p>
                          {cat.description && (
                            <p className="text-xs text-[#64748B] line-clamp-1">{cat.description}</p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium">
                          {cat.isActive ? (
                            <span className="text-[#16A36A]">Activa</span>
                          ) : (
                            <span className="text-[#64748B]">Inactiva</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                          {cat.jobCount}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEdit(cat)}
                              title="Editar"
                              className="p-1.5 rounded-md text-[#64748B] hover:text-[#1769D2] hover:bg-[#EAF3FF] cursor-pointer"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(cat)}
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
          </div>
        </div>
      </div>

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#12345A]">
              Eliminar categoria
            </h2>
            <p className="text-sm text-[#64748B]">
              Confirmas a eliminação da categoria <strong className="text-[#12345A]">{deleteTarget.name}</strong>?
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
                onClick={confirmDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
