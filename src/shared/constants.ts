export const MOZAMBIQUE_PROVINCES = [
  'Cidade de Maputo',
  'Província de Maputo',
  'Gaza',
  'Inhambane',
  'Sofala',
  'Manica',
  'Tete',
  'Zambézia',
  'Nampula',
  'Cabo Delgado',
  'Niassa',
  'Nacional / Remoto',
] as const;

export type MozambiqueProvince = (typeof MOZAMBIQUE_PROVINCES)[number];

export const OPPORTUNITY_TYPES = [
  { value: 'EMPREGO', label: 'Emprego' },
  { value: 'ESTAGIO', label: 'Estágio' },
  { value: 'BOLSA', label: 'Bolsa de Estudo / Formação' },
  { value: 'CONSULTORIA', label: 'Consultoria' },
  { value: 'VOLUNTARIADO', label: 'Voluntariado' },
] as const;

export type OpportunityType = (typeof OPPORTUNITY_TYPES)[number]['value'];

export const WORK_MODES = [
  { value: 'PRESENCIAL', label: 'Presencial' },
  { value: 'REMOTO', label: 'Remoto' },
  { value: 'HIBRIDO', label: 'Híbrido' },
] as const;

export type WorkMode = (typeof WORK_MODES)[number]['value'];

export const JOB_STATUSES = [
  { value: 'DRAFT', label: 'Rascunho' },
  { value: 'PUBLISHED', label: 'Publicada' },
  { value: 'CLOSED', label: 'Encerrada' },
  { value: 'ARCHIVED', label: 'Arquivada' },
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number]['value'];

export const INITIAL_CATEGORIES = [
  {
    name: 'Administração e Gestão',
    slug: 'administracao-e-gestao',
    description: 'Cargos executivos, gestão operacional, secretariado e administração empresarial.',
  },
  {
    name: 'Engenharia',
    slug: 'engenharia',
    description: 'Engenharia mecânica, eléctrica, minas, energia, processos e projectos industriais.',
  },
  {
    name: 'Tecnologia e Informática',
    slug: 'tecnologia-e-informatica',
    description: 'Desenvolvimento de software, sistemas, redes, dados e suporte técnico.',
  },
  {
    name: 'Saúde',
    slug: 'saude',
    description: 'Medicina, enfermagem, farmácia, saúde pública e gestão hospitalar.',
  },
  {
    name: 'Educação',
    slug: 'educacao',
    description: 'Docência, coordenação pedagógica, investigação e formação técnica.',
  },
  {
    name: 'Contabilidade e Finanças',
    slug: 'contabilidade-e-financas',
    description: 'Contabilidade, auditoria, tesouraria, banca e gestão financeira.',
  },
  {
    name: 'Marketing e Comunicação',
    slug: 'marketing-e-comunicacao',
    description: 'Comunicação institucional, marketing digital, relações públicas e design.',
  },
  {
    name: 'Recursos Humanos',
    slug: 'recursos-humanos',
    description: 'Recrutamento, gestão de talento, formação corporativa e administração de pessoal.',
  },
  {
    name: 'Agricultura',
    slug: 'agricultura',
    description: 'Agronomia, desenvolvimento rural, agro-negócio e segurança alimentar.',
  },
  {
    name: 'Construção Civil',
    slug: 'construcao-civil',
    description: 'Obras públicas, arquitectura, fiscalização de obras e topografia.',
  },
  {
    name: 'Logística',
    slug: 'logistica',
    description: 'Cadeia de abastecimento, compras, armazéns, transportes e despacho aduaneiro.',
  },
  {
    name: 'Outras áreas',
    slug: 'outras-areas',
    description: 'Outras oportunidades profissionais, consultorias e serviços especializados.',
  },
] as const;

export function getOpportunityTypeLabel(value: string): string {
  return OPPORTUNITY_TYPES.find((t) => t.value === value)?.label ?? value;
}

export function getWorkModeLabel(value: string): string {
  return WORK_MODES.find((m) => m.value === value)?.label ?? value;
}

export function getJobStatusLabel(value: string): string {
  return JOB_STATUSES.find((s) => s.value === value)?.label ?? value;
}
