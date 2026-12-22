import { Router } from 'express';
import * as analyticsController from '../controllers/analyticsController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/', analyticsController.getAnalytics);
router.get('/export/csv', analyticsController.exportCsv);
router.get('/export/pdf', analyticsController.exportPdf);

export default router;
