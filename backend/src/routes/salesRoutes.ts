import { Router } from 'express';
import {
  getKPIsController,
  getSalesTrendController,
  getProductSummaryController,
  getSKUPerformanceController,
  getGeographySummaryController,
  getFiltersMetadataController
} from '../controllers/salesController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Apply auth middleware to all analytics endpoints
router.use(authMiddleware as any);

router.get('/kpis', getKPIsController);
router.get('/sales-trend', getSalesTrendController);
router.get('/products/summary', getProductSummaryController);
router.get('/products/skus', getSKUPerformanceController);
router.get('/geography', getGeographySummaryController);
router.get('/filters', getFiltersMetadataController);

export default router;
