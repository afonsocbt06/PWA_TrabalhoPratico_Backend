import { Router } from 'express';
import { submeterSatisfacao, minhaSatisfacao, listarSatisfacoes } from '../controllers/satisfacaoController.js';
import { requireVisitorSession } from '../middlewares/visitorMiddleware.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.post('/', requireVisitorSession, submeterSatisfacao);
router.get('/minha', requireVisitorSession, minhaSatisfacao);
router.get('/', authenticate, authorizeRoles('Administrador', 'Gestor'), listarSatisfacoes);

export default router;
