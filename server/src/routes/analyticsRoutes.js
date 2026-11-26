import { Router } from 'express';
import { getMatchAnalytics } from '../controllers/analyticsController.js';

const router = Router();

router.get('/matches/:matchCode', getMatchAnalytics);

export default router;
