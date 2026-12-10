import { Router } from 'express';
import {
  criarEncomenda,
  minhasEncomendas,
  listarEncomendas,
  atualizarEstadoEncomenda,
} from '../controllers/encomendaController.js';
import { requireVisitorSession } from '../middlewares/visitorMiddleware.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.post('/', requireVisitorSession, criarEncomenda);
router.get('/minhas', requireVisitorSession, minhasEncomendas);
router.get('/', authenticate, authorizeRoles('Administrador', 'Gestor'), listarEncomendas);
router.patch('/:id/estado', authenticate, authorizeRoles('Administrador', 'Gestor'), atualizarEstadoEncomenda);

export default router;
