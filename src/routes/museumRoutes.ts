import { Router } from 'express';
import { obterMuseu, atualizarMuseu } from '../controllers/museumController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get('/', obterMuseu);
router.put('/', authenticate, authorizeRoles('Administrador'), atualizarMuseu);

export default router;
