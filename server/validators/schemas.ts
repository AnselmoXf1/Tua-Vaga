import { z } from 'zod';
import {
  MOZAMBIQUE_PROVINCES,
  OPPORTUNITY_TYPES,
  WORK_MODES,
  JOB_STATUSES,
} from '../../src/shared/constants.ts';
import { isValidHttpUrl, isValidImageReference } from '../utils/sanitize.ts';

const opportunityTypeValues = OPPORTUNITY_TYPES.map((t) => t.value) as [string, ...string[]];
const workModeValues = WORK_MODES.map((w) => w.value) as [string, ...string[]];
const jobStatusValues = JOB_STATUSES.map((s) => s.value) as [string, ...string[]];

export const loginSchema = z.object({
  email: z.string().trim().email('Indica um endereço de email válido.').max(150),
  password: z.string().min(6, 'A palavra-passe deve ter pelo menos 6 caracteres.').max(128),
});

export const setupAdminSchema = z.object({
  name: z.string().trim().min(2, 'Indica o nome do administrador.').max(100),
  email: z.string().trim().email('Indica um endereço de email válido.').max(150),
  password: z
    .string()
    .min(8, 'A palavra-passe inicial deve ter pelo menos 8 caracteres.')
    .max(128),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'O nome da categoria deve ter pelo menos 2 caracteres.').max(80),
  description: z.string().trim().max(300).optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

export const jobInputSchema = z.object({
  title: z.string().trim().min(3, 'O título deve ter pelo menos 3 caracteres.').max(160),
  organization: z.string().trim().min(2, 'Indica o nome da instituição ou empresa.').max(140),
  description: z.string().trim().min(20, 'A descrição completa deve ter pelo menos 20 caracteres.').max(12000),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .refine((val) => !val || isValidImageReference(val), {
      message: 'A imagem deve ser um URL http(s) válido ou um ficheiro carregado.',
    }),
  applicationUrl: z
    .string()
    .trim()
    .min(1, 'O link de candidatura é obrigatório.')
    .max(500)
    .refine((val) => isValidHttpUrl(val), {
      message: 'O link de candidatura deve começar por http:// ou https://.',
    }),
  categoryId: z.string().trim().min(1, 'Selecciona uma categoria profissional.'),
  province: z.enum(MOZAMBIQUE_PROVINCES as unknown as [string, ...string[]], {
    error: 'Selecciona uma província válida de Moçambique.',
  }),
  location: z.string().trim().min(2, 'Indica a localização específica (cidade/distrito).').max(120),
  opportunityType: z.enum(opportunityTypeValues).default('EMPREGO'),
  workMode: z.enum(workModeValues).default('PRESENCIAL'),
  salary: z.string().trim().max(120).optional().nullable(),
  requirements: z.string().trim().min(5, 'Indica os requisitos da oportunidade.').max(8000),
  responsibilities: z.string().trim().min(5, 'Indica as responsabilidades principais.').max(8000),
  requiredDocuments: z.string().trim().max(4000).optional().nullable(),
  applicationDeadline: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine(
      (val) => {
        if (!val) return true;
        return !Number.isNaN(Date.parse(val));
      },
      { message: 'Data de encerramento inválida.' }
    ),
  isFeatured: z.boolean().default(false),
  status: z.enum(jobStatusValues).default('DRAFT'),
});

export const jobStatusUpdateSchema = z.object({
  status: z.enum(jobStatusValues),
});

export const settingsSchema = z.object({
  siteName: z.string().trim().min(2, 'Indica o nome do portal.').max(80),
  logoUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .refine((val) => !val || isValidImageReference(val), {
      message: 'URL do logótipo inválido.',
    }),
  contactEmail: z.string().trim().email('Email de contacto inválido.').max(150),
  whatsapp: z.string().trim().min(6, 'Número de WhatsApp inválido.').max(40),
  socialLinks: z
    .object({
      facebook: z.string().trim().max(300).optional().or(z.literal('')),
      linkedin: z.string().trim().max(300).optional().or(z.literal('')),
      instagram: z.string().trim().max(300).optional().or(z.literal('')),
    })
    .default({}),
});

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2, 'Indica o teu nome.').max(100),
  email: z.string().trim().email('Indica um email válido.').max(150),
  subject: z.string().trim().min(3, 'Indica o assunto.').max(160),
  message: z.string().trim().min(10, 'A mensagem deve ter pelo menos 10 caracteres.').max(3000),
});
