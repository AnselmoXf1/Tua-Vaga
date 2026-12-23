import { Router } from 'express';
import multer from 'multer';
import * as ctrl from '../../controllers/apiControllers.ts';
import { requireAdmin } from '../../middlewares/auth.ts';
import { authLimiter, publicApiLimiter, uploadLimiter } from '../../middlewares/rateLimit.ts';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 1,
  },
});

// Health check (usado pelo Render) — antes do rate limiter
router.get('/health', (_req, res) => {
  res.status(200).json({ ok: true });
});

router.use(publicApiLimiter);

// Auth routes
router.get('/auth/status', ctrl.authStatusController);
router.post('/auth/setup', authLimiter, ctrl.setupAdminController);
router.post('/auth/login', authLimiter, ctrl.loginController);
router.post('/auth/logout', ctrl.logoutController);
router.get('/auth/me', requireAdmin, ctrl.meController);

// Public routes
router.get('/jobs', ctrl.listPublicJobsController);
router.get('/jobs/:slug', ctrl.getPublicJobBySlugController);
router.get('/categories', ctrl.listPublicCategoriesController);
router.get('/settings', ctrl.getPublicSettingsController);
router.post('/contact', authLimiter, ctrl.submitContactController);

// Protected admin routes
router.get('/admin/jobs', requireAdmin, ctrl.listAdminJobsController);
router.get('/admin/jobs/:id', requireAdmin, ctrl.getAdminJobByIdController);
router.post('/admin/jobs', requireAdmin, ctrl.createJobController);
router.put('/admin/jobs/:id', requireAdmin, ctrl.updateJobController);
router.patch('/admin/jobs/:id/status', requireAdmin, ctrl.updateJobStatusController);
router.delete('/admin/jobs/:id', requireAdmin, ctrl.deleteJobController);

router.get('/admin/categories', requireAdmin, ctrl.listAdminCategoriesController);
router.post('/admin/categories', requireAdmin, ctrl.createCategoryController);
router.put('/admin/categories/:id', requireAdmin, ctrl.updateCategoryController);
router.delete('/admin/categories/:id', requireAdmin, ctrl.deleteCategoryController);

router.post('/uploads', requireAdmin, uploadLimiter, upload.single('image'), ctrl.uploadImageController);
router.get('/analytics/dashboard', requireAdmin, ctrl.analyticsDashboardController);
router.get('/analytics/export-csv', requireAdmin, ctrl.exportCsvController);
router.put('/admin/settings', requireAdmin, ctrl.updateSettingsController);

// Web Push
router.get('/push/vapid-public-key', ctrl.getVapidPublicKeyController);
router.post('/push/subscribe', ctrl.subscribePushController);
router.delete('/push/subscribe', ctrl.unsubscribePushController);

export default router;
