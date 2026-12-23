import { NextFunction, Request, Response } from 'express';
import { AUTH_COOKIE_NAME, AuthenticatedRequest } from '../middlewares/auth.ts';
import { AppError } from '../middlewares/errorHandler.ts';
import * as analyticsService from '../services/analyticsService.ts';
import * as authService from '../services/authService.ts';
import * as categoryService from '../services/categoryService.ts';
import * as jobService from '../services/jobService.ts';
import * as settingsService from '../services/settingsService.ts';
import * as uploadService from '../services/uploadService.ts';
import * as pushService from '../services/pushService.ts';
import { env } from '../config/env.ts';
import {
  categorySchema,
  contactMessageSchema,
  jobInputSchema,
  jobStatusUpdateSchema,
  loginSchema,
  settingsSchema,
  setupAdminSchema,
} from '../validators/schemas.ts';
import type { JobStatus, OpportunityType, WorkMode } from '../../src/shared/constants.ts';

// --- AUTH CONTROLLERS ---
export async function authStatusController(_req: Request, res: Response, next: NextFunction) {
  try {
    const status = await authService.getAuthStatus();
    res.json({ success: true, data: status });
  } catch (err) {
    next(err);
  }
}

export async function setupAdminController(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = setupAdminSchema.parse(req.body);
    const { admin, token } = await authService.setupFirstAdmin(parsed);
    res.cookie(AUTH_COOKIE_NAME, token, authService.getAuthCookieOptions(req));
    res.status(201).json({ success: true, data: { admin, token } });
  } catch (err) {
    next(err);
  }
}

export async function loginController(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = loginSchema.parse(req.body);
    const { admin, token } = await authService.loginAdmin(parsed);
    res.cookie(AUTH_COOKIE_NAME, token, authService.getAuthCookieOptions(req));
    res.json({ success: true, data: { admin, token } });
  } catch (err) {
    next(err);
  }
}

export function logoutController(req: Request, res: Response) {
  const opts = authService.getAuthCookieOptions(req);
  res.clearCookie(AUTH_COOKIE_NAME, { ...opts, maxAge: 0 });
  res.json({ success: true, message: 'Sessão encerrada com sucesso.' });
}

export function meController(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: { admin: req.admin } });
}

// --- PUBLIC JOBS CONTROLLERS ---
export async function listPublicJobsController(req: Request, res: Response, next: NextFunction) {
  try {
    const sortParam = req.query.sort as string | undefined;
    const sort: 'recentes' | 'antigas' | 'prazo' =
      sortParam === 'antigas' || sortParam === 'prazo' ? sortParam : 'recentes';

    const result = await jobService.listPublicJobs({
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      province: typeof req.query.province === 'string' ? req.query.province : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      opportunityType:
        typeof req.query.opportunityType === 'string' ? req.query.opportunityType : undefined,
      workMode: typeof req.query.workMode === 'string' ? req.query.workMode : undefined,
      featured: req.query.featured === 'true',
      sort,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 12,
    });

    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getPublicJobBySlugController(req: Request, res: Response, next: NextFunction) {
  try {
    const slug = String(req.params.slug || '');
    const ip = req.ip || req.socket.remoteAddress || 'anon';
    const ua = req.get('user-agent') || 'ua';
    const result = await jobService.getPublicJobBySlug(slug, `${ip}:${ua}`);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

// --- ADMIN JOBS CONTROLLERS ---
export async function listAdminJobsController(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await jobService.listAdminJobs({
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      categoryId: typeof req.query.categoryId === 'string' ? req.query.categoryId : undefined,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 20,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getAdminJobByIdController(req: Request, res: Response, next: NextFunction) {
  try {
    const job = await jobService.getAdminJobById(String(req.params.id));
    res.json({ success: true, data: job });
  } catch (err) {
    next(err);
  }
}

export async function createJobController(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = jobInputSchema.parse(req.body);
    const job = await jobService.createJob({
      ...parsed,
      opportunityType: parsed.opportunityType as OpportunityType,
      workMode: parsed.workMode as WorkMode,
      status: parsed.status as JobStatus,
    });
    res.status(201).json({ success: true, data: job });
  } catch (err) {
    next(err);
  }
}

export async function updateJobController(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = jobInputSchema.parse(req.body);
    const job = await jobService.updateJob(String(req.params.id), {
      ...parsed,
      opportunityType: parsed.opportunityType as OpportunityType,
      workMode: parsed.workMode as WorkMode,
      status: parsed.status as JobStatus,
    });
    res.json({ success: true, data: job });
  } catch (err) {
    next(err);
  }
}

export async function updateJobStatusController(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = jobStatusUpdateSchema.parse(req.body);
    const job = await jobService.updateJobStatus(String(req.params.id), parsed.status as JobStatus);
    res.json({ success: true, data: job });
  } catch (err) {
    next(err);
  }
}

export async function deleteJobController(req: Request, res: Response, next: NextFunction) {
  try {
    await jobService.deleteJob(String(req.params.id));
    res.json({ success: true, message: 'Oportunidade eliminada com sucesso.' });
  } catch (err) {
    next(err);
  }
}

// --- CATEGORIES CONTROLLERS ---
export async function listPublicCategoriesController(_req: Request, res: Response, next: NextFunction) {
  try {
    const categories = await categoryService.listPublicCategories();
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
}

export async function listAdminCategoriesController(_req: Request, res: Response, next: NextFunction) {
  try {
    const categories = await categoryService.listAdminCategories();
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
}

export async function createCategoryController(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = categorySchema.parse(req.body);
    const category = await categoryService.createCategory(parsed);
    res.status(201).json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
}

export async function updateCategoryController(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = categorySchema.parse(req.body);
    const category = await categoryService.updateCategory(String(req.params.id), parsed);
    res.json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
}

export async function deleteCategoryController(req: Request, res: Response, next: NextFunction) {
  try {
    await categoryService.deleteCategory(String(req.params.id));
    res.json({ success: true, message: 'Categoria eliminada com sucesso.' });
  } catch (err) {
    next(err);
  }
}

// --- UPLOADS CONTROLLER ---
export async function uploadImageController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      throw new AppError('Nenhum ficheiro de imagem foi enviado.', 400, 'NO_FILE');
    }
    const result = await uploadService.uploadImageAsset(req.file);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

// --- ANALYTICS CONTROLLER ---
export async function analyticsDashboardController(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await analyticsService.getDashboardAnalytics();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function exportCsvController(_req: Request, res: Response, next: NextFunction) {
  try {
    const csv = await analyticsService.getJobsCsv();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="tuavaga-vagas-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

// --- SETTINGS & CONTACT CONTROLLERS ---
export async function getPublicSettingsController(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await settingsService.getSiteSettings();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateSettingsController(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = settingsSchema.parse(req.body);
    const data = await settingsService.updateSiteSettings(parsed);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function submitContactController(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = contactMessageSchema.parse(req.body);
    const saved = await settingsService.saveContactMessage(parsed);
    res.status(201).json({
      success: true,
      data: saved,
      message: 'Mensagem recebida com sucesso. A nossa equipa responderá em breve.',
    });
  } catch (err) {
    next(err);
  }
}

// --- WEB PUSH CONTROLLERS ---

export function getVapidPublicKeyController(_req: Request, res: Response) {
  if (!env.vapidPublicKey) {
    res.status(503).json({ success: false, error: 'Push notifications não configuradas.' });
    return;
  }
  res.json({ success: true, data: { publicKey: env.vapidPublicKey } });
}

export async function subscribePushController(req: Request, res: Response, next: NextFunction) {
  try {
    const { endpoint, keys } = req.body as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      throw new AppError('Dados de subscrição inválidos.', 400, 'INVALID_SUBSCRIPTION');
    }
    await pushService.saveSubscription({ endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } });
    res.status(201).json({ success: true });
  } catch (err) {
    next(err);
  }
}

export async function unsubscribePushController(req: Request, res: Response, next: NextFunction) {
  try {
    const { endpoint } = req.body as { endpoint?: string };
    if (!endpoint) throw new AppError('Endpoint em falta.', 400, 'MISSING_ENDPOINT');
    await pushService.removeSubscription(endpoint);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}
