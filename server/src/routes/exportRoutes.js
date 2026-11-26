import { Router } from 'express';
import { exportMatchPDF } from '../controllers/exportController.js';

const router = Router();

router.get('/matches/:matchCode/pdf', exportMatchPDF);

export default router;
