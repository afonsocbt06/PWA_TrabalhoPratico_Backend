import { Router } from 'express';
import { obterMetricasDashboard } from '../controllers/dashboardController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get('/', authenticate, authorizeRoles('Administrador', 'Gestor'), obterMetricasDashboard);

export default router;
